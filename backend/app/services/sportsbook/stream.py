"""Live odds over the Sportsbook WebSocket stream.

A background thread keeps one connection open (spec: "Live odds stream"):

    POST /v1/stream/token  -> one-time token, valid 5 min, usable once
    wss://<stream host>/v1/stream?token=st_…  -> {"type":"hello", heartbeatMs, …}
    {"op":"subscribe","id":"1","sports":["4"]}  -> market + snapshot per open market

Every book is complete (not a delta), so we just keep the latest one per
market; seq only increases and gaps are normal. If nothing arrives for
SPORTSBOOK_STALE_SECONDS (heartbeats come every 10 s) the stream counts as
down and the feed stops trusting these books. Reconnect = new token, connect,
subscribe again; the snapshots restore every book.
"""
import asyncio
import json
import logging
import threading
import time
from collections import defaultdict
from typing import Callable, Optional

from websockets.asyncio.client import connect
from websockets.exceptions import ConnectionClosed, InvalidStatus

from app.services.sportsbook.client import SportsbookClient, SportsbookError

logger = logging.getLogger(__name__)

# Closed markets are dropped from memory this long after they close
CLOSED_KEEP_SECONDS = 30 * 60
MAX_SPORTS_PER_CONNECTION = 20


class BookStore:
    """Latest market definitions and books, shared by the stream thread and
    the request threads."""

    def __init__(self) -> None:
        self.lock = threading.Lock()
        self.markets: dict[str, dict] = {}          # marketId -> market definition
        self.books: dict[str, dict] = {}            # marketId -> latest complete book
        self.received: dict[str, float] = {}        # marketId -> monotonic time of the book
        self.by_event: dict[str, set[str]] = defaultdict(set)
        self.connected = False
        self.last_message_at = 0.0
        self.connected_since: Optional[float] = None
        self.hello: dict = {}
        self.subscribed_sports: list[str] = []
        self.last_error: str = ""

    # ---- writes ---------------------------------------------------------

    def touch(self) -> None:
        self.last_message_at = time.monotonic()

    def set_market(self, market: dict) -> None:
        mid = str(market.get("marketId") or "")
        if not mid:
            return
        with self.lock:
            self.markets[mid] = market
            if market.get("eventId") is not None:
                self.by_event[str(market["eventId"])].add(mid)

    def set_book(self, book: dict) -> bool:
        """Keep the book unless we already hold a newer one. True if kept."""
        mid = str(book.get("marketId") or "")
        if not mid:
            return False
        with self.lock:
            held = self.books.get(mid)
            if held is not None and (book.get("seq") or 0) < (held.get("seq") or 0):
                return False
            self.books[mid] = book
            self.received[mid] = time.monotonic()
            if book.get("eventId") is not None:
                self.by_event[str(book["eventId"])].add(mid)
            return True

    def reset_books(self) -> None:
        """Forget every book on a new connection: the subscribe snapshots
        restore the open ones, and a market that closed while we were away
        must not linger as OPEN."""
        with self.lock:
            self.books.clear()
            self.received.clear()

    def prune(self) -> None:
        cutoff = time.monotonic() - CLOSED_KEEP_SECONDS
        with self.lock:
            gone = [m for m, b in self.books.items()
                    if b.get("status") == "CLOSED" and self.received.get(m, 0) < cutoff]
            for mid in gone:
                book = self.books.pop(mid, None)
                self.received.pop(mid, None)
                self.markets.pop(mid, None)
                if book and book.get("eventId") is not None:
                    self.by_event.get(str(book["eventId"]), set()).discard(mid)

    # ---- reads ----------------------------------------------------------

    def healthy(self, stale_seconds: float) -> bool:
        return self.connected and (time.monotonic() - self.last_message_at) < stale_seconds

    def event_market_defs(self, event_id: str) -> list[dict]:
        with self.lock:
            return [self.markets[m] for m in self.by_event.get(str(event_id), ()) if m in self.markets]

    def get_books(self, market_ids: list[str]) -> dict[str, dict]:
        with self.lock:
            return {m: self.books[m] for m in market_ids if m in self.books}

    def snapshot_stats(self) -> dict:
        age = time.monotonic() - self.last_message_at if self.last_message_at else None
        return {
            "connected": self.connected,
            "last_message_age_s": round(age, 1) if age is not None else None,
            "connected_for_s": round(time.monotonic() - self.connected_since, 0) if self.connected_since else None,
            "markets": len(self.markets),
            "books": len(self.books),
            "subscribed_sports": self.subscribed_sports,
            "heartbeat_ms": self.hello.get("heartbeatMs"),
            "last_error": self.last_error or None,
        }


def stream_endpoint(url: str) -> str:
    """wss://host or wss://host/v1/stream -> wss://host/v1/stream"""
    url = url.rstrip("/")
    return url if url.endswith("/v1/stream") else url + "/v1/stream"


class StreamWorker(threading.Thread):
    def __init__(self, client: SportsbookClient, stream_url: str, store: BookStore,
                 sports: Callable[[], list[str]], on_result: Callable[[dict], None],
                 stale_seconds: float = 30) -> None:
        super().__init__(name="sportsbook-stream", daemon=True)
        self.client = client
        self.url = stream_endpoint(stream_url)
        self.store = store
        self.sports = sports
        self.on_result = on_result
        self.stale_seconds = stale_seconds
        self._stop = threading.Event()
        self._op_id = 0

    def stop(self) -> None:
        self._stop.set()

    def run(self) -> None:
        asyncio.run(self._main())

    async def _main(self) -> None:
        backoff = 1.0
        while not self._stop.is_set():
            wait = backoff
            try:
                await self._session()
                backoff = 1.0
                wait = 0.5
            except InvalidStatus as exc:
                status = exc.response.status_code
                self.store.last_error = f"connect rejected: HTTP {status}"
                logger.error("Sportsbook stream connect rejected: HTTP %s", status)
                # 401 bad/used token: try again with a new one. 403 (IP/suspended)
                # and 429 (too many connections) need someone to act: back off.
                wait = 5 if status == 401 else 60
            except ConnectionClosed as exc:
                code = exc.rcvd.code if exc.rcvd else None
                self.store.last_error = f"closed: {code} {exc.rcvd.reason if exc.rcvd else ''}".strip()
                logger.warning("Sportsbook stream closed (%s)", code)
                # 1001 restart / 4008 too slow: straight back. 4003 access revoked: wait.
                wait = {1001: 0.5, 4008: 0.5, 4029: 10, 4003: 60}.get(code, backoff)
            except SportsbookError as exc:
                self.store.last_error = f"token: {exc}"
                logger.error("Sportsbook stream token failed: %s", exc)
                wait = 60 if exc.status == 403 else backoff
            except Exception as exc:  # network errors, timeouts
                self.store.last_error = f"{type(exc).__name__}: {exc}"
                logger.warning("Sportsbook stream error: %s", exc)
            finally:
                self.store.connected = False
                self.store.connected_since = None
            backoff = min(backoff * 2, 60)
            await asyncio.sleep(wait)

    def _next_id(self) -> str:
        self._op_id += 1
        return str(self._op_id)

    async def _session(self) -> None:
        token = await asyncio.to_thread(self.client.stream_token)
        async with connect(f"{self.url}?token={token}", open_timeout=15, ping_interval=None,
                           max_size=16 * 1024 * 1024, close_timeout=5) as ws:
            sports = [str(s) for s in (await asyncio.to_thread(self.sports))][:MAX_SPORTS_PER_CONNECTION]
            if sports:
                await ws.send(json.dumps({"op": "subscribe", "id": self._next_id(), "sports": sports}))
            self.store.subscribed_sports = sports
            self.store.reset_books()
            self.store.connected = True
            self.store.connected_since = time.monotonic()
            self.store.touch()
            self.store.last_error = ""
            logger.info("Sportsbook stream connected, subscribed to sports %s", sports)

            last_prune = time.monotonic()
            while not self._stop.is_set():
                try:
                    raw = await asyncio.wait_for(ws.recv(), timeout=self.stale_seconds)
                except asyncio.TimeoutError:
                    logger.warning("Sportsbook stream silent for %ss, reconnecting", self.stale_seconds)
                    self.store.last_error = "heartbeat missing"
                    return
                self.store.touch()
                self._handle(raw)
                if time.monotonic() - last_prune > 300:
                    self.store.prune()
                    last_prune = time.monotonic()

    def _handle(self, raw) -> None:
        try:
            msg = json.loads(raw)
        except ValueError:
            return
        kind = msg.get("type")
        # Payload may be wrapped in "data" or sit at the top level
        data = msg.get("data") if isinstance(msg.get("data"), dict) else msg
        if kind == "market":
            self.store.set_market(data)
        elif kind in ("snapshot", "book"):
            self.store.set_book(data)
        elif kind == "result":
            try:
                self.on_result(data)
            except Exception:
                logger.exception("Sportsbook result handler failed")
        elif kind == "hello":
            self.store.hello = data
        elif kind == "error":
            logger.warning("Sportsbook stream error message: %s", data)
            self.store.last_error = f"{data.get('code')}: {data.get('message')}"
        elif kind in ("subscribed", "unsubscribed"):
            logger.info("Sportsbook stream %s: %s", kind, data)
        # heartbeat / pong: the touch() above is all they are for

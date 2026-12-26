"""The client's Sportsbook Data API as a MarketFeed.

Activated with EXCHANGE_PROVIDER=sportsbook (see .env.example for SPORTSBOOK_*).
Spec: docs/SPORTSBOOK_DATA_API.md

How the data flows (spec section 3, "Typical integration"):
  * GET /v1/sports and /v1/events build the fixture list, refreshed every
    SPORTSBOOK_CATALOGUE_SECONDS.
  * The WebSocket stream (app.services.sportsbook.stream) is subscribed to every
    sport we show and keeps the latest market definition and book per market.
  * While the stream is healthy, prices come from it. When it is not, prices
    are fetched over REST (GET /v1/events/{id}/markets, POST /v1/markets/books).
    If that fails too, markets are shown SUSPENDED: never a bet on an old price.
  * Results settle bets (app.services.sportsbook.settlement).

Shapes match MockFeed exactly (see feed.py) so neither frontend changes. Feed ids
are strings; ours are ints, so only events with numeric ids are listed (every
id in the spec's examples is numeric).

Market status as the frontends and betting.py read it:
  OPEN          bets accepted
  BALL_RUNNING  ballRunning is true: ball in play, no bets
  SUSPENDED     SUSPENDED/INACTIVE at the source, or the data is not fresh
  CLOSED        closed at the source
"""
import json
import logging
import threading
import time
from datetime import datetime
from typing import Any, Callable, Optional

from app.core.config import settings
from app.services.exchange.feed import MarketFeed
from app.services.exchange.sport_ids import OTHER_ID, menu_sport, sport_name
from app.services.sportsbook.client import SportsbookClient, SportsbookError
from app.services.sportsbook.stream import BookStore, StreamWorker

logger = logging.getLogger(__name__)

SOURCE = "sportsbook"
# REST fallback caches (seconds)
MARKETS_TTL = 30          # market definitions of one event
REST_BOOKS_TTL = 1.0      # a book fetched over REST (collapses the bet re-check)
STATUS_TTL = 10
# Without the stream, how many events' markets one listing call may look up
LIST_LOOKUPS_PER_CALL = 10


def _int_id(value: Any) -> Optional[int]:
    try:
        return int(str(value))
    except (TypeError, ValueError):
        return None


def _num(value: Any) -> Any:
    """85.0 -> 85, 1.96 -> 1.96"""
    if isinstance(value, float) and value.is_integer():
        return int(value)
    return value


class _TTL:
    """A tiny thread-safe cache: key -> (stored at, value)."""

    def __init__(self) -> None:
        self.lock = threading.Lock()
        self.items: dict[Any, tuple[float, Any]] = {}

    def get(self, key: Any, ttl: float) -> Any:
        with self.lock:
            hit = self.items.get(key)
        if hit and time.monotonic() - hit[0] < ttl:
            return hit[1]
        return None

    def stale(self, key: Any) -> Any:
        with self.lock:
            hit = self.items.get(key)
        return hit[1] if hit else None

    def put(self, key: Any, value: Any) -> Any:
        with self.lock:
            self.items[key] = (time.monotonic(), value)
        return value

    def drop(self, key: Any) -> None:
        with self.lock:
            self.items.pop(key, None)

    def fetch(self, key: Any, ttl: float, load: Callable[[], Any]) -> Any:
        """Cached value, else load(); on failure the last good value, if any."""
        hit = self.get(key, ttl)
        if hit is not None:
            return hit
        try:
            return self.put(key, load())
        except SportsbookError:
            old = self.stale(key)
            if old is not None:
                logger.warning("Sportsbook: serving stale %s after a failed refresh", key)
                return old
            raise


class SportsbookFeed(MarketFeed):
    def __init__(self) -> None:
        self.client = SportsbookClient(
            settings.SPORTSBOOK_API_URL,
            settings.SPORTSBOOK_API_KEY,
            settings.SPORTSBOOK_API_SECRET,
            timeout=settings.SPORTSBOOK_TIMEOUT,
            max_rps=settings.SPORTSBOOK_MAX_RPS,
        )
        self.store = BookStore()
        self.cache = _TTL()
        self.stream: Optional[StreamWorker] = None
        self.settlement = None

        if settings.SPORTSBOOK_AUTO_SETTLE:
            from app.services.sportsbook.settlement import SettlementWorker
            self.settlement = SettlementWorker(self.client, self.runner_names,
                                               settings.SPORTSBOOK_RECONCILE_MINUTES)
            self.settlement.start()

        if settings.SPORTSBOOK_STREAM_ENABLED and settings.SPORTSBOOK_STREAM_URL:
            self.stream = StreamWorker(
                self.client, settings.SPORTSBOOK_STREAM_URL, self.store,
                sports=self._stream_sports,
                on_result=self.settlement.submit if self.settlement else (lambda r: None),
                stale_seconds=settings.SPORTSBOOK_STALE_SECONDS,
            )
            self.stream.start()
        elif settings.SPORTSBOOK_STREAM_ENABLED:
            logger.warning("SPORTSBOOK_STREAM_URL is not set: prices will be polled over REST")

    # ---- freshness ------------------------------------------------------

    def _stream_ok(self) -> bool:
        return self.stream is not None and self.store.healthy(settings.SPORTSBOOK_STALE_SECONDS)

    def _stream_sports(self) -> list[str]:
        wanted = [s.strip() for s in settings.SPORTSBOOK_STREAM_SPORTS.split(",") if s.strip()]
        if wanted:
            return wanted
        return [str(s["sportId"]) for s in self._sports_raw()]

    # ---- catalogue (REST, cached) ---------------------------------------

    def _sports_raw(self) -> list[dict]:
        return self.cache.fetch("sports", settings.SPORTSBOOK_CATALOGUE_SECONDS, self.client.sports)

    def _events_raw(self) -> list[dict]:
        def load() -> list[dict]:
            events = self.client.events(limit=1000)
            usable = [e for e in events if _int_id(e.get("eventId")) is not None]
            if len(usable) < len(events):
                logger.warning("Sportsbook: %d events skipped (non-numeric eventId)", len(events) - len(usable))
            return usable
        return self.cache.fetch("events", settings.SPORTSBOOK_CATALOGUE_SECONDS, load)

    def _event_raw(self, event_id: int) -> Optional[dict]:
        eid = str(event_id)
        found = next((e for e in self._events_raw() if str(e.get("eventId")) == eid), None)
        if found is None:
            # Maybe it was added since the last refresh: look once more, at most every 10 s
            if self.cache.get(("miss", eid), 10) is None:
                self.cache.put(("miss", eid), True)
                self.cache.drop("events")
                found = next((e for e in self._events_raw() if str(e.get("eventId")) == eid), None)
        return found

    def _market_defs(self, event_id: str) -> list[dict]:
        if self._stream_ok():
            defs = self.store.event_market_defs(event_id)
            if defs:
                return defs
        return self.cache.fetch(("markets", event_id), MARKETS_TTL,
                                lambda: self.client.event_markets(event_id))

    def _books(self, market_ids: list[str]) -> tuple[dict[str, dict], bool]:
        """Latest book per market, and whether they are fresh enough to bet on."""
        if not market_ids:
            return {}, True
        if self._stream_ok():
            books = self.store.get_books(market_ids)
            missing = [m for m in market_ids if m not in books]
            if not missing:
                return books, True
        else:
            books, missing = {}, list(market_ids)

        need = [m for m in missing if self.cache.get(("book", m), REST_BOOKS_TTL) is None]
        if need:
            try:
                for b in self.client.books(need):
                    # Kept out of the stream's store: it must never pass for a streamed book
                    self.cache.put(("book", str(b.get("marketId"))), b)
            except SportsbookError as exc:
                logger.warning("Sportsbook: books fetch failed (%s); markets shown suspended", exc)
                return books, False
        for m in missing:
            b = self.cache.get(("book", m), REST_BOOKS_TTL)
            if b is not None:
                books[m] = b
        return books, True

    # ---- mapping --------------------------------------------------------

    @staticmethod
    def _status(defn: dict, book: Optional[dict], fresh: bool) -> str:
        if book is None or not fresh:
            return "SUSPENDED"
        status = str(book.get("status") or defn.get("status") or "SUSPENDED").upper()
        if status == "CLOSED":
            return "CLOSED"
        if status != "OPEN":
            return "SUSPENDED"
        if book.get("ballRunning"):
            return "BALL_RUNNING"
        return "OPEN"

    @staticmethod
    def _ordered_runners(defn: dict) -> list[dict]:
        return sorted(defn.get("runners") or [], key=lambda r: (r.get("sortPriority") or 0))

    @staticmethod
    def _book_runner(book: Optional[dict], selection_id: Any) -> dict:
        if not book:
            return {}
        return next((r for r in book.get("runners") or []
                     if str(r.get("selectionId")) == str(selection_id)), {})

    @staticmethod
    def _levels(levels: Optional[list], best_high: bool, depth: int = 3) -> list[dict]:
        out = [{"price": _num(l.get("price")), "size": _num(l.get("size") or 0)}
               for l in (levels or []) if l.get("price")]
        out.sort(key=lambda l: l["price"], reverse=best_high)
        return out[:depth]

    def _match_odds(self, defn: dict, book: Optional[dict], fresh: bool) -> dict:
        runners = []
        for r in self._ordered_runners(defn):
            br = self._book_runner(book, r.get("selectionId"))
            active = str(br.get("status") or "ACTIVE").upper() == "ACTIVE"
            runners.append({
                "name": r.get("name") or f"Selection {r.get('selectionId')}",
                "selection_id": str(r.get("selectionId")),
                "back": self._levels(br.get("back"), best_high=True) if active else [],
                "lay": self._levels(br.get("lay"), best_high=False) if active else [],
            })
        return {
            "id": str(defn["marketId"]),
            "name": defn.get("name") or "Match Odds",
            "status": self._status(defn, book, fresh),
            "min": settings.SPORTSBOOK_MATCH_ODDS_MIN,
            "max": settings.SPORTSBOOK_MATCH_ODDS_MAX,
            "runners": runners,
        }

    def _bookmaker(self, defn: dict, book: Optional[dict], fresh: bool) -> dict:
        def best(levels: Optional[list], best_high: bool):
            lv = self._levels(levels, best_high, depth=1)
            return lv[0]["price"] if lv else 0

        runners = []
        for r in self._ordered_runners(defn):
            br = self._book_runner(book, r.get("selectionId"))
            active = str(br.get("status") or "ACTIVE").upper() == "ACTIVE"
            runners.append({
                "name": r.get("name") or f"Selection {r.get('selectionId')}",
                "selection_id": str(r.get("selectionId")),
                # Rates as the exchange shows them (85 = 1.85 decimal)
                "back": best(br.get("back"), True) if active else 0,
                "lay": best(br.get("lay"), False) if active else 0,
            })
        return {
            "id": str(defn["marketId"]),
            "name": defn.get("name") or "Bookmaker",
            "status": self._status(defn, book, fresh),
            "min": settings.SPORTSBOOK_BOOKMAKER_MIN,
            "max": settings.SPORTSBOOK_BOOKMAKER_MAX,
            "runners": runners,
        }

    def _fancy(self, defn: dict, book: Optional[dict], fresh: bool) -> dict:
        """Session line: back is YES, lay is NO; each level has line (runs) and
        price (rate, 100 = evens). Two-runner markets (odd/even) show both runners."""
        runners = self._ordered_runners(defn)
        line = {
            "id": str(defn["marketId"]),
            "name": defn.get("name") or "",
            "status": self._status(defn, book, fresh),
            "min": settings.SPORTSBOOK_FANCY_MIN,
            "max": settings.SPORTSBOOK_FANCY_MAX,
            "category": defn.get("category"),
        }
        if len(runners) == 2:
            a, b = (self._book_runner(book, r.get("selectionId")) for r in runners)
            pa = self._levels(a.get("back"), True, 1)
            pb = self._levels(b.get("back"), True, 1)
            line.update(type="oddeven",
                        no={"value": pa[0]["price"] if pa else 0, "rate": (runners[0].get("name") or "").upper()},
                        yes={"value": pb[0]["price"] if pb else 0, "rate": (runners[1].get("name") or "").upper()})
            return line

        br = self._book_runner(book, runners[0].get("selectionId")) if runners else {}
        back = (br.get("back") or [{}])[0]
        lay = (br.get("lay") or [{}])[0]
        line.update(type="session",
                    no={"value": _num(lay.get("line") or 0), "rate": _num(lay.get("price") or 0)},
                    yes={"value": _num(back.get("line") or 0), "rate": _num(back.get("price") or 0)})
        return line

    @staticmethod
    def _pick(defs: list[dict], category: str, market_type: Optional[str] = None) -> Optional[dict]:
        hits = [d for d in defs if str(d.get("category")).upper() == category
                and str(d.get("status") or "").upper() != "INACTIVE"]
        if market_type:
            exact = [d for d in hits if str(d.get("marketType")).upper() == market_type]
            if exact:
                return exact[0]
        return hits[0] if hits else None

    @staticmethod
    def _is_draw(name: str) -> bool:
        return "draw" in (name or "").lower()

    def _list_slots(self, mo: dict) -> list[Optional[dict]]:
        """[runner 1, the draw, runner 2] for the event list."""
        def slot(r: dict) -> Optional[dict]:
            if not r["back"] and not r["lay"]:
                return None
            return {"back": r["back"][0] if r["back"] else None, "lay": r["lay"][0] if r["lay"] else None}

        runners = mo["runners"]
        draw = next((r for r in runners if self._is_draw(r["name"])), None)
        teams = [r for r in runners if r is not draw]
        if not teams:
            return [None, None, None]
        return [slot(teams[0]), slot(draw) if draw else None, slot(teams[1]) if len(teams) > 1 else None]

    def _public(self, ev: dict, odds: Optional[list] = None) -> dict:
        sport_id = menu_sport(_int_id(ev.get("sportId")) or 0)
        return {
            "event_id": _int_id(ev["eventId"]),
            "sport_id": sport_id,
            "sport_name": sport_name(sport_id, ev.get("sportName") or ""),
            "name": ev.get("name") or "",
            "competition": ev.get("competitionName") or "",
            "open_date": ev.get("startTime") or "",
            "inplay": bool(ev.get("inPlay")),
            "badges": {
                "fancy": bool(ev.get("hasFancy")),
                "bookmaker": bool(ev.get("hasBookmaker")),
                "premium": False,
                "tv": False,
            },
            "exposure": 0,
            "odds": odds or [None, None, None],
            "source": SOURCE,
            "venue": ev.get("venue"),
            "country_code": ev.get("countryCode"),
        }

    # ---- MarketFeed -----------------------------------------------------

    def sports(self) -> list[dict]:
        try:
            sports = self._sports_raw()
            events = self._events_raw()
        except SportsbookError as exc:
            logger.error("Sportsbook sports unavailable: %s", exc)
            return []
        # Several of the feed's sports can share a menu (Rugby, Other)
        out: dict[int, dict] = {}
        for s in sports:
            feed_id = _int_id(s.get("sportId"))
            if feed_id is None:
                continue
            sid = menu_sport(feed_id)
            mine = [e for e in events if str(e.get("sportId")) == str(s["sportId"])]
            row = out.setdefault(sid, {
                "id": sid,
                "name": "Other" if sid == OTHER_ID else sport_name(sid, s.get("name") or ""),
                "event_count": 0,
                "inplay_count": 0,
            })
            row["event_count"] += len(mine)
            row["inplay_count"] += sum(1 for e in mine if e.get("inPlay"))
        return list(out.values())

    def events(self, sport_id: Optional[int] = None, inplay_only: bool = False) -> list[dict]:
        try:
            events = self._events_raw()
        except SportsbookError as exc:
            logger.error("Sportsbook events unavailable: %s", exc)
            return []
        events = [e for e in events
                  if (sport_id is None or menu_sport(_int_id(e.get("sportId")) or 0) == menu_sport(sport_id))
                  and (e.get("inPlay") or not inplay_only)]
        events.sort(key=lambda e: (not e.get("inPlay"), e.get("startTime") or ""))

        # Match odds for the list: definitions from the stream, else (a few per
        # call, in-play first) over REST; books in one batch.
        stream_ok = self._stream_ok()
        lookups = 0
        mo_defs: dict[str, dict] = {}
        for e in events:
            eid = str(e["eventId"])
            defs = self.store.event_market_defs(eid) if stream_ok else []
            if not defs:
                defs = self.cache.get(("markets", eid), MARKETS_TTL * 4) or []
            if not defs and lookups < LIST_LOOKUPS_PER_CALL:
                lookups += 1
                try:
                    defs = self._market_defs(eid)
                except SportsbookError:
                    defs = []
            mo = self._pick(defs, "MATCH_ODDS", "MATCH_ODDS")
            if mo:
                mo_defs[eid] = mo
        books, fresh = self._books([str(d["marketId"]) for d in mo_defs.values()])

        out = []
        for e in events:
            eid = str(e["eventId"])
            odds = None
            if eid in mo_defs:
                d = mo_defs[eid]
                odds = self._list_slots(self._match_odds(d, books.get(str(d["marketId"])), fresh))
            out.append(self._public(e, odds))
        return out

    def event(self, event_id: int) -> Optional[dict]:
        try:
            ev = self._event_raw(event_id)
        except SportsbookError as exc:
            logger.error("Sportsbook event %s unavailable: %s", event_id, exc)
            return None
        if ev is None:
            return None
        eid = str(ev["eventId"])
        try:
            defs = self._market_defs(eid)
        except SportsbookError as exc:
            logger.warning("Sportsbook markets of %s unavailable: %s", eid, exc)
            defs = []
        books, fresh = self._books([str(d["marketId"]) for d in defs])

        def book_of(d: dict) -> Optional[dict]:
            return books.get(str(d["marketId"]))

        mo_def = self._pick(defs, "MATCH_ODDS", "MATCH_ODDS")
        bm_def = self._pick(defs, "BOOKMAKER")
        match_odds = self._match_odds(mo_def, book_of(mo_def), fresh) if mo_def else None
        bookmaker = self._bookmaker(bm_def, book_of(bm_def), fresh) if bm_def else None
        fancy = [self._fancy(d, book_of(d), fresh) for d in defs
                 if str(d.get("category")).upper() in ("FANCY", "LINE")
                 and str(d.get("status") or "").upper() != "INACTIVE"]
        fancy = [f for f in fancy if f["status"] != "CLOSED"]

        detail = self._public(ev, self._list_slots(match_odds) if match_odds else None)
        name = detail["name"]
        home, _, away = name.partition(" v ")
        detail["inplay"] = detail["inplay"] or any((b or {}).get("inPlay") for b in books.values())
        detail["badges"]["fancy"] = detail["badges"]["fancy"] or bool(fancy)
        detail["badges"]["bookmaker"] = detail["badges"]["bookmaker"] or bool(bookmaker)
        detail.update({
            "home": home.strip() if away else name,
            "away": away.strip(),
            "score": None,  # the feed carries no scores
            "markets": {
                "match_odds": match_odds,
                "bookmaker": bookmaker,
                "fancy": fancy,
                "last_digit": None,
            },
            "data_fresh": fresh,
        })
        return detail

    def news(self, brand_name: str) -> list[str]:
        return [
            f"WELCOME TO {brand_name.upper()} — LIVE CRICKET, FOOTBALL & TENNIS MARKETS 24x7",
            "MATCH ODDS, BOOKMAKER AND FANCY MARKETS ON ALL LIVE CRICKET MATCHES",
        ]

    # ---- settlement support ---------------------------------------------

    def remember_market(self, db, event_id: int, market_type: str, market: dict) -> None:
        from app.models.exchange import FeedMarket

        runners = [{"selection_id": r.get("selection_id"), "name": r.get("name")}
                   for r in market.get("runners", [])]
        row = db.get(FeedMarket, str(market["id"]))
        if row is None:
            row = FeedMarket(market_id=str(market["id"]), provider=SOURCE)
            db.add(row)
        row.event_id = event_id
        row.market_type = market_type
        row.runners = json.dumps(runners)
        row.updated_at = datetime.utcnow()
        db.commit()

    def runner_names(self, market_id: str) -> dict[str, str]:
        """selectionId -> runner name, from the stream's definitions (fallback
        for markets with no FeedMarket row)."""
        with self.store.lock:
            defn = self.store.markets.get(str(market_id))
        if not defn:
            return {}
        return {str(r.get("selectionId")): r.get("name") for r in defn.get("runners") or []}

    # ---- health ---------------------------------------------------------

    def health(self) -> dict:
        try:
            upstream = self.cache.fetch("status", STATUS_TTL, self.client.status)
            upstream_error = None
        except SportsbookError as exc:
            upstream, upstream_error = None, str(exc)
        return {
            "provider": SOURCE,
            "api_url": self.client.base_url,
            "api_key": self.client.api_key[:8] + "…",
            "stream_enabled": self.stream is not None,
            "stream_healthy": self._stream_ok(),
            "stream": self.store.snapshot_stats(),
            "auto_settle": self.settlement is not None,
            "settlement": self.settlement.stats() if self.settlement else None,
            "upstream_status": upstream,
            "upstream_error": upstream_error,
        }

"""Signed REST client for the Sportsbook Data API.

Every /v1 call carries four headers (spec section 2):

    X-Api-Key    our API key (ak_test_… / ak_live_…)
    X-Timestamp  unix seconds, within ±30 s of their clock (keep NTP on)
    X-Nonce      new random value per request, never reused
    X-Signature  hex HMAC-SHA256, keyed with our secret, of
                 timestamp \\n METHOD \\n path_with_query \\n sha256_hex(body)

path_with_query is exactly the request target we send, so the query string is
built here once and the same bytes are both signed and sent.
"""
import hashlib
import hmac
import json
import logging
import threading
import time
import uuid
from typing import Any, Optional
from urllib.parse import quote, urlencode

import httpx

logger = logging.getLogger(__name__)

EMPTY_SHA256 = hashlib.sha256(b"").hexdigest()


class SportsbookError(Exception):
    """A call the API refused or that never got an answer.

    status is the HTTP status (0 when there was no response); code is the
    API's error code, e.g. AUTH_FAILED, IP_NOT_ALLOWED, NOT_ENTITLED,
    NOT_FOUND, RATE_LIMITED.
    """

    def __init__(self, status: int, code: str, message: str = "") -> None:
        self.status = status
        self.code = code
        self.message = message
        super().__init__(f"{status} {code}{': ' + message if message else ''}")


def sign(secret: str, timestamp: str, method: str, path_with_query: str, body: bytes) -> str:
    body_hash = hashlib.sha256(body).hexdigest() if body else EMPTY_SHA256
    to_sign = f"{timestamp}\n{method.upper()}\n{path_with_query}\n{body_hash}"
    return hmac.new(secret.encode(), to_sign.encode(), hashlib.sha256).hexdigest()


def _query(params: Optional[dict]) -> str:
    if not params:
        return ""
    clean = []
    for k, v in params.items():
        if v is None:
            continue
        if isinstance(v, bool):
            v = "true" if v else "false"
        clean.append((k, str(v)))
    return urlencode(clean, quote_via=quote)


class _RateLimiter:
    """Keeps us under the per-key request rate (theirs: 20/s)."""

    def __init__(self, per_second: float) -> None:
        self.interval = 1.0 / per_second if per_second > 0 else 0.0
        self.next_at = 0.0
        self.lock = threading.Lock()

    def wait(self) -> None:
        if not self.interval:
            return
        with self.lock:
            now = time.monotonic()
            at = max(now, self.next_at)
            self.next_at = at + self.interval
        if at > now:
            time.sleep(at - now)


class SportsbookClient:
    def __init__(self, base_url: str, api_key: str, secret: str,
                 timeout: float = 10.0, max_rps: float = 15.0) -> None:
        if not base_url or not api_key or not secret:
            raise RuntimeError(
                "SPORTSBOOK_API_URL, SPORTSBOOK_API_KEY and SPORTSBOOK_API_SECRET "
                "must be set when EXCHANGE_PROVIDER=sportsbook"
            )
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key
        self._secret = secret
        self._limiter = _RateLimiter(max_rps)
        # One pooled client: connections are reused (keep-alive), as they ask
        self._http = httpx.Client(timeout=timeout, headers={"Accept": "application/json"})

    def __repr__(self) -> str:  # never print the secret
        return f"SportsbookClient({self.base_url!r}, key={self.api_key[:8]}…)"

    def headers(self, method: str, path_with_query: str, body: bytes = b"") -> dict:
        ts = str(int(time.time()))
        h = {
            "X-Api-Key": self.api_key,
            "X-Timestamp": ts,
            "X-Nonce": uuid.uuid4().hex,
            "X-Signature": sign(self._secret, ts, method, path_with_query, body),
        }
        if body:
            h["Content-Type"] = "application/json"
        return h

    def request(self, method: str, path: str, params: Optional[dict] = None, body: Any = None) -> Any:
        method = method.upper()
        qs = _query(params)
        target = path + ("?" + qs if qs else "")
        raw = b"" if body is None else json.dumps(body, separators=(",", ":")).encode()

        for attempt in (1, 2):
            self._limiter.wait()
            try:
                resp = self._http.request(method, self.base_url + target, content=raw or None,
                                          headers=self.headers(method, target, raw))
            except httpx.HTTPError as exc:
                raise SportsbookError(0, "NETWORK", str(exc)) from exc
            # One polite retry when we were throttled
            if resp.status_code == 429 and attempt == 1:
                time.sleep(1.0)
                continue
            break

        if resp.status_code >= 400:
            code, message = _error_of(resp)
            if resp.status_code != 404:
                logger.warning("Sportsbook %s %s -> %s %s %s", method, target, resp.status_code, code, message)
            raise SportsbookError(resp.status_code, code, message)
        try:
            return resp.json()
        except ValueError as exc:
            raise SportsbookError(resp.status_code, "BAD_RESPONSE", resp.text[:200]) from exc

    def get(self, path: str, **params) -> Any:
        return self.request("GET", path, params=params)

    # ---- REST reference -------------------------------------------------

    def ping(self) -> dict:
        return self.get("/v1/ping")

    def sports(self) -> list[dict]:
        return self.get("/v1/sports").get("data", [])

    def competitions(self, sport_id: str) -> list[dict]:
        return self.get("/v1/competitions", sportId=sport_id).get("data", [])

    def events(self, sport_id: Optional[str] = None, competition_id: Optional[str] = None,
               in_play: Optional[bool] = None, limit: int = 1000) -> list[dict]:
        return self.get("/v1/events", sportId=sport_id, competitionId=competition_id,
                        inPlay=in_play, limit=limit).get("data", [])

    def event_markets(self, event_id: str, include_inactive: bool = False) -> list[dict]:
        params = {"includeInactive": True} if include_inactive else {}
        return self.get(f"/v1/events/{quote(str(event_id), safe='')}/markets", **params).get("data", [])

    def book(self, market_id: str) -> dict:
        return self.get(f"/v1/markets/{quote(str(market_id), safe='')}/book").get("data", {})

    def books(self, market_ids: list[str]) -> list[dict]:
        """Snapshots of any number of markets, 50 per call (their maximum)."""
        out: list[dict] = []
        ids = list(dict.fromkeys(str(m) for m in market_ids))
        for i in range(0, len(ids), 50):
            res = self.request("POST", "/v1/markets/books", body={"marketIds": ids[i:i + 50]})
            out.extend(res.get("data", []))
        return out

    def results(self, from_: Optional[str] = None, to: Optional[str] = None,
                sport_id: Optional[str] = None, limit: int = 5000) -> list[dict]:
        return self.get("/v1/results", **{"from": from_, "to": to, "sportId": sport_id,
                                          "limit": limit}).get("data", [])

    def result(self, market_id: str) -> Optional[dict]:
        try:
            return self.get(f"/v1/markets/{quote(str(market_id), safe='')}/result").get("data")
        except SportsbookError as exc:
            if exc.status == 404:
                return None
            raise

    def stream_token(self) -> str:
        return self.request("POST", "/v1/stream/token").get("data", {})["token"]

    def status(self) -> dict:
        return self.get("/v1/status").get("data", {})


def _error_of(resp: httpx.Response) -> tuple[str, str]:
    """The API's error code and message, whichever envelope it uses."""
    try:
        body = resp.json()
    except ValueError:
        return f"HTTP_{resp.status_code}", resp.text[:200]
    err = body.get("error") if isinstance(body, dict) else None
    if isinstance(err, dict):
        return str(err.get("code") or f"HTTP_{resp.status_code}"), str(err.get("message") or "")
    if isinstance(err, str):
        return err, str(body.get("message") or "")
    if isinstance(body, dict) and body.get("code"):
        return str(body["code"]), str(body.get("message") or "")
    return f"HTTP_{resp.status_code}", str(body)[:200]

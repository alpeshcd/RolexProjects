"""Signed REST client for the Casino API with a transfer wallet.

Same signing as the Sportsbook Data API (see `sportsbook/client.py`): API key,
timestamp, nonce and an HMAC-SHA256 over timestamp, method, path and body.
Server-to-server only; the player's browser only ever sees a `launchUrl`.

See CASINO_API_INTEGRATION.md
"""
import json
import logging
import time
import uuid
from typing import Any, Optional
from urllib.parse import quote

import httpx

from app.core.config import settings
from app.services.sportsbook.client import _error_of, _query, _RateLimiter, sign

logger = logging.getLogger(__name__)

GAMES_PAGE = 500  # their maximum


class CasinoApiError(Exception):
    """A call the API refused, or that never got an answer.

    status  HTTP status, 0 when there was no answer
    code    the API's error code, e.g. PLAYER_HAS_OPEN_SESSION
    data    the session the answer carried, when it had one
    """

    def __init__(self, status: int, code: str, message: str = "", data: Optional[dict] = None) -> None:
        self.status = status
        self.code = code
        self.message = message
        self.data = data
        super().__init__(f"{status} {code}{': ' + message if message else ''}")

    @property
    def uncertain(self) -> bool:
        """The call may or may not have been carried out."""
        return self.status == 0 or self.status >= 500 or self.code in ("BAD_RESPONSE", "SESSION_OPENING")


class CasinoApiClient:
    def __init__(self, base_url: str, api_key: str, secret: str, timeout: float = 15.0, max_rps: float = 15.0) -> None:
        if not base_url or not api_key or not secret:
            raise RuntimeError(
                "CASINO_API_URL, CASINO_API_KEY and CASINO_API_SECRET must be set when CASINO_PROVIDER=transfer"
            )
        self.base_url = base_url.strip().rstrip("/").removesuffix("/v1")  # the paths below carry it
        self.api_key = api_key
        self._secret = secret
        self._limiter = _RateLimiter(max_rps)
        self._http = httpx.Client(timeout=timeout, headers={"Accept": "application/json"})

    def __repr__(self) -> str:  # never print the secret
        return f"CasinoApiClient({self.base_url!r}, key={self.api_key[:8]}…)"

    def _headers(self, method: str, target: str, body: bytes) -> dict:
        ts = str(int(time.time()))
        headers = {
            "X-Api-Key": self.api_key,
            "X-Timestamp": ts,
            "X-Nonce": uuid.uuid4().hex,
            "X-Signature": sign(self._secret, ts, method, target, body),
        }
        if body:
            headers["Content-Type"] = "application/json"
        return headers

    def request(self, method: str, path: str, params: Optional[dict] = None, body: Any = None) -> dict:
        qs = _query(params)
        target = path + ("?" + qs if qs else "")
        raw = b"" if body is None else json.dumps(body, separators=(",", ":")).encode()
        for attempt in (1, 2):
            self._limiter.wait()
            try:
                resp = self._http.request(method, self.base_url + target, content=raw or None,
                                          headers=self._headers(method, target, raw))
            except httpx.HTTPError as exc:
                raise CasinoApiError(0, "NETWORK", f"{type(exc).__name__}: {exc}") from exc
            if resp.status_code == 429 and attempt == 1:
                time.sleep(1.0)
                continue
            break

        try:
            answer = resp.json()
        except ValueError:
            answer = None
        if resp.status_code >= 400:
            code, message = _error_of(resp)
            data = answer.get("data") if isinstance(answer, dict) else None
            logger.warning("Casino API %s %s -> %s %s %s", method, path, resp.status_code, code, message)
            raise CasinoApiError(resp.status_code, code, message, data if isinstance(data, dict) else None)
        if not isinstance(answer, dict):
            raise CasinoApiError(resp.status_code, "BAD_RESPONSE", resp.text[:200])
        return answer

    def _session(self, method: str, path: str, body: Any = None) -> dict:
        data = self.request(method, path, body=body).get("data")
        if not isinstance(data, dict) or not data.get("sessionId"):
            raise CasinoApiError(200, "BAD_RESPONSE", "no session in the answer")
        return data

    # ---- REST reference -------------------------------------------------

    def ping(self) -> dict:
        return self.request("GET", "/v1/ping")

    def providers(self) -> list[dict]:
        return self.request("GET", "/v1/casino/providers").get("data") or []

    def games(self) -> list[dict]:
        """The whole catalogue, page by page."""
        out: dict[str, dict] = {}
        offset = 0
        while True:
            res = self.request("GET", "/v1/casino/games", params={"limit": GAMES_PAGE, "offset": offset})
            page = res.get("data") or []
            for game in page:
                if game.get("gameId"):
                    out.setdefault(str(game["gameId"]), game)
            offset += len(page)
            if not page or offset >= int(res.get("total") or 0):
                return list(out.values())

    def open_session(self, body: dict) -> dict:
        return self._session("POST", "/v1/casino/sessions", body)

    def sessions(self, player_id: str, limit: int = 200) -> list[dict]:
        return self.request("GET", "/v1/casino/sessions",
                            params={"playerId": player_id, "limit": limit}).get("data") or []

    def session(self, session_id: str) -> dict:
        return self._session("GET", f"/v1/casino/sessions/{quote(session_id, safe='')}")

    def close_session(self, session_id: str) -> dict:
        return self._session("POST", f"/v1/casino/sessions/{quote(session_id, safe='')}/close")

    def launch_url(self, session_id: str, body: dict) -> dict:
        return self._session("POST", f"/v1/casino/sessions/{quote(session_id, safe='')}/launch-url", body)

    def webhook_test(self) -> dict:
        return self.request("POST", "/v1/casino/webhook/test").get("data") or {}


_client: Optional[CasinoApiClient] = None


def get_client() -> CasinoApiClient:
    global _client
    if _client is None:
        _client = CasinoApiClient(settings.CASINO_API_URL, settings.CASINO_API_KEY, settings.CASINO_API_SECRET,
                                  settings.CASINO_API_TIMEOUT, settings.CASINO_API_MAX_RPS)
    return _client

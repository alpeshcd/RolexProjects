"""Betfair Exchange API feed.

Activated by setting EXCHANGE_PROVIDER=betfair in the backend .env file.
Also requires BETFAIR_USERNAME, BETFAIR_PASSWORD, and BETFAIR_APP_KEY.

Authentication flow:
  1. POST username + password to identitysso.betfair.com → get session token
  2. Use session token + app key in X-Authentication / X-Application headers
  3. Auto-refresh token when it expires

The shapes returned here MUST match the shapes MockFeed returns — same keys,
same nesting — so the Mastan portal frontend never needs to change.
"""
import logging
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from typing import Any, Callable, Optional

import httpx

from app.core.config import settings
from app.services.exchange.feed import MarketFeed
from app.services.exchange.mock_feed import MockFeed
from app.services.exchange.sport_ids import (
    MENU_SPORTS, OTHER_ID, POLITICS_ID, RACING, menu_sport, sport_name,
)

logger = logging.getLogger(__name__)

# ── Betfair endpoints (fixed, no need for client to provide) ─────────────
LOGIN_URL = "https://identitysso.betfair.com/api/login"
KEEPALIVE_URL = "https://identitysso.betfair.com/api/keepAlive"
API_URL = "https://api.betfair.com/exchange/betting/json-rpc/v1"

# Session token lifetime: refresh every 3 hours (Betfair tokens last ~4-8h)
TOKEN_REFRESH_SECONDS = 3 * 3600

# Every visitor's page polls the lists, so Betfair's answers are shared (seconds)
SPORTS_TTL = 3600
LIST_TTL = 60
ALL_TTL = 15
INPLAY_TTL = 5
PRICE_TTL = 2
# How long the last good answer stands in when a refresh fails
LIST_KEEP = 900
PRICE_KEEP = 15

MAX_PER_SPORT = 150
# Prices on a list: the first rows of one sport, and of the all-sports list
# (which only the menus, the ticker and search read)
PRICED_ROWS = 80
PRICED_ROWS_ALL = 40
# Betfair's data limits: books per call at three price levels, markets per call
BOOKS_PER_CALL = 40
MARKETS_PER_CALL = 1000

# A Test match is listed under the day it began
LISTED_FROM = timedelta(days=-6)
LISTED_TO = timedelta(days=30)
RACES_FROM = timedelta(minutes=-10)
RACES_TO = timedelta(hours=24)

# Races share their meeting's event, so ours are numbered after their market:
# "1.253123456" is event 1253123456. Betfair's own event ids are far smaller.
RACE_ID_MIN = 1_000_000_000


def _race_id(market_id: str) -> int:
    return int(market_id.replace(".", "", 1))


def _race_market(event_id: int) -> str:
    digits = str(event_id)
    return f"{digits[0]}.{digits[1:]}"


def _is_match(name: str) -> bool:
    """Two sides, not a tournament's winner market ("Indian Premier League")."""
    return " v " in name or " @ " in name


def _is_draw(name: str) -> bool:
    return name.strip().lower() in ("the draw", "draw")


def _main_market(markets: list[dict]) -> Optional[dict]:
    """Match odds. Some sports file theirs under another type, so then by name:
    the shortest, as "Match Odds and Both Teams To Score" is another market."""
    by_type = next((m for m in markets if (m.get("description") or {}).get("marketType") == "MATCH_ODDS"), None)
    by_name = [m for m in markets if "match odds" in m.get("marketName", "").lower()]
    return by_type or min(by_name, key=lambda m: len(m["marketName"]), default=None)


class _Shared:
    """key -> value, loaded by one caller at a time while the others wait."""

    def __init__(self) -> None:
        self._guard = threading.Lock()
        self._locks: dict[Any, threading.Lock] = {}
        self._items: dict[Any, tuple[float, Any]] = {}

    def fetch(self, key: Any, ttl: float, keep: float, load: Callable[[], Any]) -> Any:
        with self._guard:
            lock = self._locks.setdefault(key, threading.Lock())
        with lock:
            at, value = self._items.get(key, (None, None))
            age = time.monotonic() - at if at is not None else None
            if age is not None and age < ttl:
                return value
            try:
                value = load()
            except Exception:
                if age is None or age > keep:
                    raise
                logger.warning("Betfair: serving %s from %.0fs ago after a failed refresh", key, age)
                return value
            self._items[key] = (time.monotonic(), value)
            return value


class BetfairFeed(MarketFeed):
    """Connects to the Betfair Exchange API for live market data, with automatic mock fallback on geo-restriction/errors."""

    def __init__(self) -> None:
        self.username = settings.BETFAIR_USERNAME
        self.password = settings.BETFAIR_PASSWORD
        self.app_key = settings.BETFAIR_APP_KEY
        self.proxy = settings.BETFAIR_PROXY or None
        self._mock = MockFeed()

        if not self.username or not self.password or not self.app_key:
            raise RuntimeError(
                "BETFAIR_USERNAME, BETFAIR_PASSWORD, and BETFAIR_APP_KEY must "
                "be set when EXCHANGE_PROVIDER=betfair"
            )

        self._session_token: str = ""
        self._token_obtained_at: float = 0
        self._session_lock = threading.Lock()
        self._shared = _Shared()

    def _client(self) -> httpx.Client:
        """Create httpx Client with optional proxy support."""
        if self.proxy:
            return httpx.Client(proxy=self.proxy, timeout=15.0)
        return httpx.Client(timeout=15.0)

    # ── Authentication ───────────────────────────────────────────────────

    def _login(self) -> str:
        """Authenticate with Betfair and return a session token."""
        headers = {
            "X-Application": self.app_key,
            "Content-Type": "application/x-www-form-urlencoded",
            "Accept": "application/json",
        }
        data = {
            "username": self.username,
            "password": self.password,
        }
        try:
            with self._client() as client:
                resp = client.post(LOGIN_URL, headers=headers, data=data)
                if resp.status_code == 403 and "Restricted" in resp.text:
                    raise RuntimeError(
                        "Betfair API is geo-restricted from your current IP (India). "
                        "Betfair requires access from an allowed region (e.g. UK/EU). "
                        "Please use a VPN or configure BETFAIR_PROXY in .env (e.g. http://proxy-host:port)."
                    )
                resp.raise_for_status()
                body = resp.json()
                if body.get("status") != "SUCCESS":
                    error = body.get("error", "UNKNOWN")
                    raise RuntimeError(f"Betfair login failed: {error}")
                token = body["token"]
                logger.info("Betfair login successful, token obtained")
                return token
        except httpx.HTTPStatusError as exc:
            logger.error("Betfair login HTTP error %s: %s",
                         exc.response.status_code, exc.response.text[:200])
            raise
        except Exception as exc:
            logger.error("Betfair login failed: %s", exc)
            raise

    def _ensure_session(self) -> None:
        """Get or refresh the session token if needed."""
        with self._session_lock:
            now = time.time()
            if self._session_token and (now - self._token_obtained_at) < TOKEN_REFRESH_SECONDS:
                return  # Token is still fresh
            self._session_token = self._login()
            self._token_obtained_at = now

    def _api_headers(self) -> dict:
        """Return headers required for Betfair API calls."""
        self._ensure_session()
        return {
            "X-Application": self.app_key,
            "X-Authentication": self._session_token,
            "Content-Type": "application/json",
            "Accept": "application/json",
        }

    # ── API call helper ──────────────────────────────────────────────────

    def _call(self, method: str, params: dict) -> list | dict:
        """Make a JSON-RPC call to the Betfair API."""
        payload = {
            "jsonrpc": "2.0",
            "method": f"SportsAPING/v1.0/{method}",
            "params": params,
            "id": 1,
        }
        try:
            with self._client() as client:
                headers = self._api_headers()
                resp = client.post(
                    API_URL,
                    headers=headers,
                    json=payload,
                )
                resp.raise_for_status()
                body = resp.json()

                if "error" in body:
                    error = body["error"]
                    # Token expired — retry once with fresh login
                    if "INVALID_SESSION" in str(error) or "NO_SESSION" in str(error):
                        logger.warning("Betfair session expired, re-authenticating...")
                        with self._session_lock:
                            # Another call may have logged in again already
                            if self._session_token == headers["X-Authentication"]:
                                self._session_token = ""
                        resp = client.post(
                            API_URL,
                            headers=self._api_headers(),
                            json=payload,
                        )
                        resp.raise_for_status()
                        body = resp.json()
                        if "error" in body:
                            raise RuntimeError(f"Betfair API error after re-auth: {body['error']}")
                    else:
                        raise RuntimeError(f"Betfair API error: {error}")

                return body.get("result", [])
        except httpx.HTTPStatusError as exc:
            logger.error("Betfair API %s HTTP %s: %s",
                         method, exc.response.status_code, exc.response.text[:200])
            raise
        except Exception as exc:
            logger.error("Betfair API %s failed: %s", method, exc)
            raise

    def _books(self, market_ids: list[str]) -> list[dict]:
        """Best three prices each side, and the status, of these markets."""
        return self._call("listMarketBook", {
            "marketIds": market_ids,
            "priceProjection": {
                "priceData": ["EX_BEST_OFFERS"],
                "exBestOffersOverrides": {"bestPricesDepth": 3},
            },
        })

    # ── Data mapping helpers ─────────────────────────────────────────────

    @staticmethod
    def _iso(dt_str: str | None) -> str:
        """Normalize Betfair date string to ISO format."""
        if not dt_str:
            return datetime.now(timezone.utc).isoformat()
        return dt_str

    @staticmethod
    def _map_runner_prices(runner: dict) -> dict:
        """Convert Betfair runner exchange prices to our format."""
        ex = runner.get("ex", {})
        backs = ex.get("availableToBack", [])
        lays = ex.get("availableToLay", [])

        back_prices = [{"price": b["price"], "size": round(b["size"], 2)} for b in backs[:3]]
        lay_prices = [{"price": l["price"], "size": round(l["size"], 2)} for l in lays[:3]]

        return {
            "name": runner.get("runnerName", f"Runner {runner.get('selectionId', '?')}"),
            "selection_id": runner.get("selectionId"),
            "back": back_prices,
            "lay": lay_prices,
        }

    @staticmethod
    def _odds_slot(runner_prices: dict) -> dict | None:
        """Convert runner prices to the simple back/lay slot format for event listing."""
        backs = runner_prices.get("back", [])
        lays = runner_prices.get("lay", [])
        if not backs and not lays:
            return None
        return {
            "back": backs[0] if backs else None,
            "lay": lays[0] if lays else None,
        }

    @classmethod
    def _list_odds(cls, runners: list[dict]) -> list[Optional[dict]]:
        """[runner 1, the draw, runner 2]. Betfair lists the draw last."""
        teams = [r for r in runners if not _is_draw(r["name"])]
        draw = next((r for r in runners if _is_draw(r["name"])), None)
        return [cls._odds_slot(r) if r else None
                for r in (teams[0] if teams else None, draw, teams[1] if len(teams) > 1 else None)]

    def _priced_runners(self, catalogue: dict, book: dict) -> list[dict]:
        """Runners in the market's own order, without the withdrawn ones."""
        in_book = {r.get("selectionId"): r for r in book.get("runners", [])}
        out = []
        for r in sorted(catalogue.get("runners", []), key=lambda r: r.get("sortPriority", 0)):
            live = in_book.get(r["selectionId"])
            if live and live.get("status") != "REMOVED":
                out.append(self._map_runner_prices({**live, "runnerName": r.get("runnerName", "")}))
        return out

    # ── Lists shared by every visitor ────────────────────────────────────

    @staticmethod
    def _between(start: timedelta, end: timedelta) -> dict:
        now = datetime.now(timezone.utc)
        return {"from": (now + start).strftime("%Y-%m-%dT%H:%M:%SZ"), "to": (now + end).strftime("%Y-%m-%dT%H:%M:%SZ")}

    def _sport_ids(self) -> dict[int, list[str]]:
        """Betfair's sports by the menu they belong to."""
        def load() -> dict[int, list[str]]:
            out: dict[int, list[str]] = {}
            for item in self._call("listEventTypes", {"filter": {}}):
                feed_id = int(item["eventType"]["id"])
                out.setdefault(menu_sport(feed_id), []).append(str(feed_id))
            return out
        return self._shared.fetch("sports", SPORTS_TTL, 24 * 3600, load)

    def _inplay_ids(self) -> set[int]:
        def load() -> set[int]:
            return {int(i["event"]["id"]) for i in self._call("listEvents", {"filter": {"inPlayOnly": True}})}
        return self._shared.fetch("inplay", INPLAY_TTL, LIST_KEEP, load)

    def _row(self, menu_id: int, event: dict, open_date: str | None, market: Optional[dict] = None) -> dict:
        """One listed event. The market behind its prices travels as "_market"."""
        market = market or {}
        return {
            "event_id": int(event["id"]),
            "sport_id": menu_id,
            "sport_name": sport_name(menu_id, (market.get("eventType") or {}).get("name", "")),
            "name": event.get("name", "").strip(),
            "competition": (market.get("competition") or {}).get("name") or "Others",
            "open_date": self._iso(open_date),
            "inplay": False,
            "badges": {
                # Betfair doesn't flag these; cricket rows have always shown both
                "fancy": menu_id == 4 and bool(market),
                "bookmaker": menu_id == 4 and bool(market),
                "premium": False,
                "tv": False,
            },
            "exposure": 0,
            "odds": [None, None, None],
            "source": "betfair",
            "country_code": event.get("countryCode"),
            "_market": market or None,
        }

    def _load_races(self, menu_id: int, feed_ids: list[str]) -> list[dict]:
        """One row per race, named after its meeting, as the player site groups them."""
        markets = self._call("listMarketCatalogue", {
            "filter": {
                "eventTypeIds": feed_ids,
                "marketTypeCodes": ["WIN"],
                "marketStartTime": self._between(RACES_FROM, RACES_TO),
            },
            "sort": "FIRST_TO_START",
            "maxResults": str(MARKETS_PER_CALL),
            "marketProjection": ["EVENT", "MARKET_START_TIME"],
        })
        rows = []
        for m in markets:
            row = self._row(menu_id, m["event"], m.get("marketStartTime"))
            rows.append({**row, "event_id": _race_id(m["marketId"]), "competition": row["name"]})
        return rows

    def _load_matches(self, menu_id: int, feed_ids: list[str]) -> list[dict]:
        projection = ["COMPETITION", "EVENT", "EVENT_TYPE", "RUNNER_DESCRIPTION", "MARKET_START_TIME"]
        window = self._between(LISTED_FROM, LISTED_TO)
        markets = self._call("listMarketCatalogue", {
            "filter": {"eventTypeIds": feed_ids, "marketTypeCodes": ["MATCH_ODDS"], "marketStartTime": window},
            "sort": "FIRST_TO_START",
            "maxResults": str(MAX_PER_SPORT),
            "marketProjection": projection,
        })
        rows: dict[int, dict] = {}
        for m in markets:
            if _is_match(m["event"].get("name", "")):
                rows.setdefault(int(m["event"]["id"]), self._row(menu_id, m["event"], m.get("marketStartTime"), m))
        if rows:
            return list(rows.values())

        # No match odds of that type (ice hockey): take the matches themselves,
        # and find each one's market by name
        events = [i["event"] for i in self._call("listEvents", {"filter": {"eventTypeIds": feed_ids}})]
        if menu_id == POLITICS_ID:
            # Never two sides; the ones dated in the past are years old
            now = self._between(timedelta(0), timedelta(0))["from"]
            return [self._row(menu_id, e, e.get("openDate")) for e in events if (e.get("openDate") or "") > now]
        events = sorted(
            (e for e in events if _is_match(e.get("name", "")) and window["from"] < (e.get("openDate") or "") < window["to"]),
            key=lambda e: e["openDate"],
        )[:MAX_PER_SPORT]
        by_event: dict[str, list[dict]] = {}
        if events:
            for m in self._call("listMarketCatalogue", {
                "filter": {"eventIds": [e["id"] for e in events]},
                "maxResults": str(MARKETS_PER_CALL),
                "marketProjection": projection,
            }):
                by_event.setdefault(m["event"]["id"], []).append(m)
        return [self._row(menu_id, e, e.get("openDate"), _main_market(by_event.get(e["id"], []))) for e in events]

    def _listed(self, menu_id: int) -> list[dict]:
        feed_ids = self._sport_ids().get(menu_id)
        if not feed_ids:
            return []
        load = self._load_races if menu_id in RACING else self._load_matches
        return self._shared.fetch(("list", menu_id), LIST_TTL, LIST_KEEP, lambda: load(menu_id, feed_ids))

    def _all_listed(self) -> list[dict]:
        def listed(menu_id: int) -> list[dict]:
            try:
                return self._listed(menu_id)
            except Exception:
                logger.exception("Betfair: could not list sport %s", menu_id)
                return []

        def load() -> list[dict]:
            menus = list(self._sport_ids())
            with ThreadPoolExecutor(max_workers=4) as pool:
                return [row for rows in pool.map(listed, menus) for row in rows]
        return self._shared.fetch("all", ALL_TTL, LIST_KEEP, load)

    def _prices(self, key: Any, market_ids: list[str]) -> dict[str, dict]:
        """market id -> book, for one list. No prices beats old ones."""
        def load() -> dict[str, dict]:
            out: dict[str, dict] = {}
            for i in range(0, len(market_ids), BOOKS_PER_CALL):
                for b in self._books(market_ids[i:i + BOOKS_PER_CALL]):
                    out[b["marketId"]] = b
            return out
        try:
            return self._shared.fetch(("prices", key), PRICE_TTL, PRICE_KEEP, load)
        except Exception:
            logger.exception("Failed to batch-fetch market odds from Betfair")
            return {}

    # ── MarketFeed interface ─────────────────────────────────────────────

    def sports(self) -> list[dict]:
        """Returns: [{id, name, event_count, inplay_count}, ...]"""
        try:
            rows, inplay, menus = self._all_listed(), self._inplay_ids(), self._sport_ids()
        except Exception:
            logger.warning("Betfair API unavailable or geo-restricted; falling back to mock sports feed.")
            return self._mock.sports()
        order = [*MENU_SPORTS, OTHER_ID]
        return [{
            "id": menu_id,
            "name": sport_name(menu_id, "Other"),
            "event_count": sum(1 for r in rows if r["sport_id"] == menu_id),
            "inplay_count": sum(1 for r in rows if r["sport_id"] == menu_id and r["event_id"] in inplay),
        } for menu_id in order if menu_id in menus]

    def events(self, sport_id: Optional[int] = None, inplay_only: bool = False) -> list[dict]:
        """Returns: [event, ...] with event_id, sport_id, name, odds, etc."""
        try:
            listed = self._all_listed() if sport_id is None else self._listed(menu_sport(sport_id))
            inplay = self._inplay_ids()
        except Exception:
            logger.warning("Betfair events unavailable or geo-restricted; falling back to mock events feed.")
            return self._mock.events(sport_id, inplay_only)

        # The listed rows are shared: change copies only
        rows = [{**r, "inplay": r["event_id"] in inplay} for r in listed]
        if inplay_only:
            rows = [r for r in rows if r["inplay"]]
        rows.sort(key=lambda r: (not r["inplay"], r["open_date"]))

        shown = PRICED_ROWS_ALL if sport_id is None and not inplay_only else PRICED_ROWS
        priced = [r for r in rows if r["_market"]][:shown]
        books = self._prices((sport_id, inplay_only), [r["_market"]["marketId"] for r in priced]) if priced else {}
        for r in priced:
            book = books.get(r["_market"]["marketId"])
            if book:
                r["odds"] = self._list_odds(self._priced_runners(r["_market"], book))
        for r in rows:
            del r["_market"]
        return rows

    def _race(self, event_id: int) -> Optional[dict]:
        """One race: its meeting's name, and the win market as match odds."""
        market_id = _race_market(event_id)
        found = self._call("listMarketCatalogue", {
            "filter": {"marketIds": [market_id]},
            "maxResults": "1",
            "marketProjection": ["EVENT", "EVENT_TYPE", "RUNNER_DESCRIPTION", "MARKET_START_TIME"],
        })
        if not found:
            return None
        market = found[0]
        detail = self._row(menu_sport(int(market["eventType"]["id"])), market["event"], market.get("marketStartTime"))
        del detail["_market"]
        books = self._books([market_id])
        book = books[0] if books else {}
        detail.update({
            "event_id": event_id,
            "competition": detail["name"],
            "inplay": bool(book.get("inplay")),
            "home": detail["name"],
            "away": "",
            "score": None,
            "markets": {
                "match_odds": {
                    "id": market_id,
                    "name": market.get("marketName") or "Win",
                    # Betting stops at the off
                    "status": "OPEN" if book.get("status") == "OPEN" and not book.get("inplay") else "SUSPENDED",
                    "min": 100,
                    "max": 5000,
                    "runners": self._priced_runners(market, book),
                },
                "bookmaker": None,
                "fancy": [],
                "last_digit": None,
            },
        })
        return detail

    def event(self, event_id: int) -> Optional[dict]:
        """Returns event detail with markets (match_odds, bookmaker, fancy, last_digit)."""
        try:
            if event_id >= RACE_ID_MIN:
                return self._race(event_id)

            # Get event details
            events_result = self._call("listEvents", {
                "filter": {"eventIds": [str(event_id)]}
            })
            if not events_result:
                return None

            ev = events_result[0].get("event", {})
            event_name = ev.get("name", "Unknown")
            open_date = self._iso(ev.get("openDate"))
            parts = event_name.split(" v ", 1)
            home = parts[0].strip() if len(parts) == 2 else event_name
            away = parts[1].strip() if len(parts) == 2 else ""

            # Get all markets for this event
            markets_cat = self._call("listMarketCatalogue", {
                "filter": {"eventIds": [str(event_id)]},
                "maxResults": "50",
                "marketProjection": [
                    "RUNNER_DESCRIPTION", "COMPETITION", "EVENT",
                    "EVENT_TYPE", "MARKET_DESCRIPTION",
                ],
            })

            sport_id = OTHER_ID
            event_sport_name = "Other"
            competition = ""
            inplay = False

            if markets_cat:
                event_type = markets_cat[0].get("eventType", {})
                sport_id = menu_sport(int(event_type.get("id", 0)))
                event_sport_name = sport_name(sport_id, event_type.get("name", ""))
                comp = markets_cat[0].get("competition", {})
                competition = comp.get("name", "")

            # Build detail response
            detail = {
                "event_id": event_id,
                "sport_id": sport_id,
                "sport_name": event_sport_name,
                "name": event_name,
                "home": home,
                "away": away,
                "competition": competition,
                "open_date": open_date,
                "inplay": inplay,
                "badges": {
                    "fancy": sport_id == 4,
                    "bookmaker": True,
                    "premium": False,
                    "tv": False,
                },
                "exposure": 0,
                "odds": [None, None, None],
                "source": "betfair",
                "score": None,
                "markets": {
                    "match_odds": None,
                    "bookmaker": None,
                    "fancy": [],
                    "last_digit": None,
                },
            }

            # Find Match Odds market
            match_odds_cat = _main_market(markets_cat)

            if match_odds_cat:
                market_id = match_odds_cat["marketId"]

                # Fetch live prices
                books = self._books([market_id])

                if books:
                    book = books[0]
                    detail["inplay"] = book.get("inplay", False)
                    status = "OPEN" if book.get("status") == "OPEN" else "SUSPENDED"
                    mapped_runners = self._priced_runners(match_odds_cat, book)

                    detail["markets"]["match_odds"] = {
                        "id": market_id,
                        "name": "Match Odds",
                        "status": status,
                        "min": 100,
                        "max": 200000,
                        "runners": mapped_runners,
                    }

                    # Also set top-level odds
                    detail["odds"] = self._list_odds(mapped_runners)

            # Find Bookmaker-style markets (Betfair doesn't have "bookmaker" market,
            # but we can map another market type or derive from match odds)
            # For now, generate bookmaker from match odds runners if available
            if detail["markets"]["match_odds"]:
                mo_runners = detail["markets"]["match_odds"]["runners"]
                bm_runners = []
                for r in mo_runners:
                    # 0 is a closed rate: a side nobody offers on the exchange
                    # has no real price, so no bet is taken on it here either
                    back_pct = round((r["back"][0]["price"] - 1) * 100) if r["back"] else 0
                    lay_pct = round((r["lay"][0]["price"] - 1) * 100) if r["lay"] else 0
                    bm_runners.append({
                        "name": r["name"],
                        "back": back_pct,
                        # Two over back, but never cheaper than the exchange's own
                        # lay: before a market fills up that can be far away
                        "lay": max(back_pct + 2, lay_pct) if back_pct and lay_pct else 0,
                    })
                detail["markets"]["bookmaker"] = {
                    "id": f"{event_id}-bm",
                    "name": "Bookmaker",
                    "status": detail["markets"]["match_odds"]["status"],
                    "min": 100,
                    "max": 500000,
                    "runners": bm_runners,
                }

            return detail

        except Exception:
            logger.warning("Betfair event %s unavailable or geo-restricted; falling back to mock event.", event_id)
            return self._mock.event(event_id)

    def news(self, brand_name: str) -> list[str]:
        """Returns news ticker strings."""
        return [
            f"WELCOME TO {brand_name.upper()} — LIVE CRICKET, FOOTBALL & TENNIS MARKETS 24x7",
            "POWERED BY BETFAIR EXCHANGE — REAL-TIME ODDS AND MARKET DATA",
        ]

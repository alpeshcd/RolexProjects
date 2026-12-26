"""What the player site is served for the casino page.

Same arrangement as the market feed (`app.services.exchange.feed`): one small
interface, a demo implementation that works offline, and a live one that calls
the client's platform. The dicts both return have the keys `user-site`'s
Casino page already renders, so the frontend does not change when the client's
credentials go in.

    CASINO_PROVIDER=mock   the built-in demo table list (default)
    CASINO_PROVIDER=live   GET /games and POST /launch-url on the platform
    CASINO_PROVIDER=transfer
                           the signed Casino API: thousands of games from many
                           studios, played with an amount taken from the balance
                           (`app.services.casino.transfer`)
"""
import logging
import secrets
import threading
import time
from abc import ABC, abstractmethod
from typing import Optional

from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.user import User
from app.services.casino import wallet
from app.services.casino.platform import CasinoPlatformError, get_platform
from app.services.casino.studio_client import CasinoApiError, get_client

logger = logging.getLogger(__name__)

# Keywords that put a platform game into one of the categories the player
# site's filter bar offers. The first match wins.
CATEGORY_KEYWORDS: list[tuple[str, tuple[str, ...]]] = [
    ("lightning", ("lightning",)),
    ("virtual", ("virtual",)),
    ("teen_patti", ("teenpatti", "teen patti", "teen-patti", "3 patti")),
    ("32_cards", ("32 card", "32card")),
    ("rummy", ("rummy",)),
    ("color_prediction", ("color prediction", "colour prediction", "color game")),
    ("prediction", ("prediction", "predict")),
    ("andar_bahar", ("andar", "bahar")),
    ("dragon_tiger", ("dragon tiger", "dragontiger", "dragon-tiger")),
    ("roulette", ("roulette",)),
    ("baccarat", ("baccarat", "punto")),
    ("blackjack", ("blackjack", "black jack", "21")),
    ("poker", ("poker", "hold'em", "holdem")),
    ("lucky7", ("lucky 7", "lucky7")),
    ("7_up_down", ("7 up", "7up")),
    ("sic_bo", ("sic bo", "sicbo")),
    ("craps", ("craps",)),
    ("dice", ("dice",)),
    ("hi_low", ("hi low", "hi-low", "hilow", "hilo", "hi lo")),
    ("lottery", ("lottery", "lotto", "keno")),
    ("aviator", ("aviator", "aviabet")),
    ("mines", ("mines",)),
    ("crash", ("crash", "skyward", "jetx")),
    ("instant", ("plinko", "chicken", "twist")),
    ("game_show", ("crazy time", "monopoly", "money heist", "ice fishing")),
    ("slots", ("slot",)),
]


def categorise(name: str, slug: str = "") -> str:
    """The player site's category for a platform game."""
    text = f"{name} {slug}".lower()
    for category, words in CATEGORY_KEYWORDS:
        if any(word in text for word in words):
            return category
    return "other"


def studio_category(category: str, name: str, kind: str = "") -> str:
    """The same, for a game the Casino API already puts in a broad category
    (slots / live / table / crash / instant / virtual / other)."""
    if category in ("slots", "virtual"):
        return category  # "Dragon Tiger Fortune" is a slot, not a dragon tiger table
    named = categorise(name, kind)
    if category == "crash":
        return named if named in ("aviator", "mines") else "crash"
    if category == "instant" and named == "other":
        return "instant"
    return named


class CasinoCatalog(ABC):
    """Tables the player site lists, and opening one."""

    @abstractmethod
    def tables(self) -> list[dict]: ...

    @abstractmethod
    def launch(self, db: Session, user: Optional[User], table_id: str) -> dict: ...

    def providers(self) -> list[str]:
        """The providers present in the current catalog, for the filter bar."""
        seen: list[str] = []
        for table in self.tables():
            provider = table.get("provider")
            if provider and provider not in seen:
                seen.append(provider)
        return seen


# ---- demo catalog ------------------------------------------------------

# Each id has its rules in user-site/public/casino-player.html. No pictures and
# no headcount: the player site draws a tile, and nobody is really seated here.
def _demo(table_id: str, name: str, category: str, provider: str, min_bet: float = 100.0, max_bet: float = 100000.0) -> dict:
    return {
        "id": table_id,
        "name": name,
        "category": category,
        "provider": provider,
        "image": "",
        "min_bet": min_bet,
        "max_bet": max_bet,
        "players_count": 0,
        "is_active": True,
    }


DEMO_TABLES: list[dict] = [
    _demo("aura-tp-1", "Teen Patti T20", "teen_patti", "Aura"),
    _demo("aura-amar-1", "Amar Akbar Anthony", "other", "Aura"),
    _demo("evo-roulette-1", "Roulette", "roulette", "Evolution", max_bet=200000.0),
    _demo("aura-queen-1", "Queen Race", "other", "Aura"),
    _demo("aura-dt-1", "Dragon Tiger", "dragon_tiger", "Aura", max_bet=250000.0),
    _demo("aura-war-1", "Casino War", "other", "Aura"),
    _demo("aura-matka-1", "Worli Matka", "other", "Aura"),
    _demo("aura-trio-1", "Trio", "other", "Aura"),
    _demo("aura-bollywood-1", "Bollywood Casino", "other", "Aura"),
    _demo("ezugi-ab-1", "Andar Bahar", "andar_bahar", "Ezugi", max_bet=150000.0),
    _demo("evo-bacc-1", "Baccarat", "baccarat", "Evolution", 200.0, 300000.0),
    _demo("ezugi-32cards-1", "32 Cards", "32_cards", "Ezugi"),
    _demo("aura-lucky7-1", "Lucky 7", "lucky7", "Aura", max_bet=150000.0),
    _demo("evo-bj-1", "Blackjack", "blackjack", "Evolution", 500.0, 500000.0),
    _demo("super-poker-1", "Poker", "poker", "Super Spade"),
    _demo("aura-hilow-1", "Hi Low", "hi_low", "Aura"),
    _demo("aura-tp-day-1", "Teen Patti 1 Day", "teen_patti", "Aura"),
    _demo("aura-tp-test-1", "Teen Patti Test", "teen_patti", "Aura"),
    _demo("aura-tp-muflis-1", "Muflis Teen Patti", "teen_patti", "Aura"),
    _demo("aura-dt-day-1", "Dragon Tiger 1 Day", "dragon_tiger", "Aura"),
]


class MockCatalog(CasinoCatalog):
    """The demo table list, and a self-hosted table page played with demo points."""

    def tables(self) -> list[dict]:
        return DEMO_TABLES

    def launch(self, db: Session, user: Optional[User], table_id: str) -> dict:
        table = next((t for t in DEMO_TABLES if t["id"] == table_id), None)
        if not table:
            raise CasinoPlatformError(f"Casino table '{table_id}' not found", code="NOT_FOUND", status=404)
        username = user.username if user else "demo_player"
        return {
            "table_id": table["id"],
            "table_name": table["name"],
            "launch_url": f"/casino-player.html?tableId={table['id']}",
            "token": f"session-{username}-{table['id']}",
            "provider": table["provider"],
        }


# ---- live catalog ------------------------------------------------------

class LiveCatalog(CasinoCatalog):
    """The client's platform: its games list, and its launch URLs."""

    def tables(self) -> list[dict]:
        games = get_platform().games()
        return [self._as_table(g) for g in games]

    @staticmethod
    def _as_table(game: dict) -> dict:
        name = str(game.get("name") or "").strip()
        slug = str(game.get("slug") or "")
        return {
            "id": str(game.get("id")),
            "name": name,
            "category": categorise(name, slug),
            "provider": settings.CASINO_PROVIDER_NAME,
            "image": game.get("thumbnail_url") or "",
            "min_bet": settings.CASINO_MIN_BET,
            "max_bet": settings.CASINO_MAX_BET,
            # The platform's games list carries no live headcount, so there is
            # nothing honest to show here; the card hides the badge at 0.
            "players_count": 0,
            "is_active": True,
            "slug": slug,
            "special_note": game.get("special_note"),
            "currency": game.get("currency"),
        }

    def launch(self, db: Session, user: Optional[User], table_id: str) -> dict:
        if not user:
            raise CasinoPlatformError(
                "Please sign in to open a live casino table",
                code="UNAUTHORIZED",
                status=401,
            )

        table = next((t for t in self.tables() if t["id"] == str(table_id)), None)
        if not table:
            raise CasinoPlatformError(f"Casino table '{table_id}' not found", code="NOT_FOUND", status=404)

        try:
            game_id = int(table["id"])
        except (TypeError, ValueError):
            game_id = None

        # We mint the session token ourselves so the wallet calls the platform
        # makes later map straight back to this client.
        token = secrets.token_urlsafe(32)
        data = get_platform().launch_url(
            player_id=user.username,
            name=user.full_name or user.username,
            currency=table.get("currency") or settings.CASINO_CURRENCY,
            player_session_token=token,
            game_id=game_id,
            bet_limit={
                "min": f"{settings.CASINO_MIN_BET:.2f}",
                "max": f"{settings.CASINO_MAX_BET:.2f}",
            },
        )

        # The platform echoes the token it ended up using: ours, or one it
        # generated when we sent none.
        token = data.get("player_session_token") or token
        wallet.open_session(
            db,
            user,
            token=token,
            player_id=user.username,
            game_id=game_id,
            game_name=table["name"],
            currency=table.get("currency") or settings.CASINO_CURRENCY,
            launch_url=data["url"],
        )

        return {
            "table_id": table["id"],
            "table_name": table["name"],
            "launch_url": data["url"],
            "token": token,
            "provider": table["provider"],
        }


# ---- transfer-wallet catalog -------------------------------------------

class StudioCatalog(CasinoCatalog):
    """The signed Casino API's games. Opening one moves money, so it goes
    through `transfer.launch`, not `launch`."""

    RETRY_SECONDS = 60

    def __init__(self) -> None:
        self._tables: list[dict] = []
        self._by_id: dict[str, dict] = {}
        self._read_at = 0.0  # last good read
        self._tried_at = 0.0
        self._lock = threading.Lock()
        self.last_error: Optional[str] = None

    def _fresh(self) -> bool:
        now = time.monotonic()
        if self._tables and now - self._read_at < settings.CASINO_GAMES_CACHE_HOURS * 3600:
            return True
        # After a failed read the old list is served, and asked again in a minute
        return bool(self._tried_at) and now - self._tried_at < self.RETRY_SECONDS

    def tables(self) -> list[dict]:
        if not self._fresh():
            # One request reads the list; with an old one to show, nobody waits
            if self._lock.acquire(blocking=not self._tables):
                try:
                    if not self._fresh():
                        self._read()
                finally:
                    self._lock.release()
        if not self._tables:
            raise CasinoPlatformError(self.last_error or "The games list is empty", code="UNAVAILABLE", status=503)
        return self._tables

    def refresh(self) -> list[dict]:
        """Read the list again now, but not more than once a minute."""
        with self._lock:
            if time.monotonic() - self._tried_at >= self.RETRY_SECONDS or not self._tried_at:
                self._read()
        return self.tables()

    def _read(self) -> None:
        try:
            games = get_client().games()
        except CasinoApiError as exc:
            self.last_error = str(exc)
            logger.error("Casino games list could not be read: %s", exc)
            return
        finally:
            # Only now: until then, whoever has no list to show has to wait
            self._tried_at = time.monotonic()
        if not games:
            self.last_error = "The API returned no games"
            return
        tables = [self._as_table(g) for g in games]
        self._by_id = {t["id"]: t for t in tables}
        self._tables = tables
        self._read_at = time.monotonic()
        self.last_error = None
        logger.info("Casino games list: %s games", len(tables))

    @staticmethod
    def _as_table(game: dict) -> dict:
        name = str(game.get("name") or "").strip() or str(game["gameId"])
        return {
            "id": str(game["gameId"]),
            "name": name,
            "category": studio_category(str(game.get("category") or "other"), name, str(game.get("type") or "")),
            "provider": str(game.get("providerName") or game.get("providerId") or "Casino"),
            "image": game.get("image") or "",
            # The bet limits are inside each game; the API does not list them
            "min_bet": 0.0,
            "max_bet": 0.0,
            "players_count": 0,
            "is_active": True,
        }

    def table(self, table_id: str) -> dict:
        self.tables()
        table = self._by_id.get(str(table_id))
        if not table:
            raise CasinoPlatformError("This game is not available any more", code="NOT_FOUND", status=404)
        return table

    def launch(self, db: Session, user: Optional[User], table_id: str) -> dict:
        raise CasinoPlatformError("Enter the amount to take into the game", code="AMOUNT_REQUIRED", status=400)


_catalog: Optional[CasinoCatalog] = None
_catalog_lock = threading.Lock()


def get_catalog() -> CasinoCatalog:
    global _catalog
    if _catalog is None:
        with _catalog_lock:
            if _catalog is None:
                provider = (settings.CASINO_PROVIDER or "mock").lower()
                if provider == "mock":
                    _catalog = MockCatalog()
                elif provider == "live":
                    _catalog = LiveCatalog()
                elif provider == "transfer":
                    get_client()  # says which setting is missing
                    _catalog = StudioCatalog()
                else:
                    raise RuntimeError(f"Unknown CASINO_PROVIDER '{settings.CASINO_PROVIDER}'")
    return _catalog


def reset_catalog() -> None:
    """Drop the cached catalog, so a settings change is picked up."""
    global _catalog
    with _catalog_lock:
        _catalog = None

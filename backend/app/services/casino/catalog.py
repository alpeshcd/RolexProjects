"""What the player site is served for the casino page.

Same arrangement as the market feed (`app.services.exchange.feed`): one small
interface, a demo implementation that works offline, and a live one that calls
the client's platform. The dicts both return have the keys `user-site`'s
Casino page already renders, so the frontend does not change when the client's
credentials go in.

    CASINO_PROVIDER=mock   the built-in demo table list (default)
    CASINO_PROVIDER=live   GET /games and POST /launch-url on the platform
"""
import logging
import secrets
import threading
from abc import ABC, abstractmethod
from typing import Optional

from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.user import User
from app.services.casino import wallet
from app.services.casino.platform import CasinoPlatformError, get_platform

logger = logging.getLogger(__name__)

# Keywords that put a platform game into one of the categories the player
# site's filter bar offers.
CATEGORY_KEYWORDS: list[tuple[str, tuple[str, ...]]] = [
    ("teen_patti", ("teenpatti", "teen patti", "teen-patti", "3 patti", "32 card")),
    ("rummy", ("rummy",)),
    ("prediction", ("prediction", "predict")),
    ("andar_bahar", ("andar", "bahar")),
    ("dragon_tiger", ("dragon", "tiger")),
    ("roulette", ("roulette",)),
    ("baccarat", ("baccarat", "punto")),
    ("blackjack", ("blackjack", "black jack", "21")),
    ("poker", ("poker", "hold'em", "holdem")),
    ("lucky7", ("lucky 7", "lucky7", "7 up", "7up")),
    ("dice", ("sic bo", "sicbo", "dice", "craps")),
    ("instant", ("aviator", "aviabet", "crash", "mines", "plinko", "chicken", "skyward", "twist")),
]


def categorise(name: str, slug: str = "") -> str:
    """The player site's category for a platform game."""
    text = f"{name} {slug}".lower()
    for category, words in CATEGORY_KEYWORDS:
        if any(word in text for word in words):
            return category
    return "other"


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
    _demo("ezugi-32cards-1", "32 Cards", "teen_patti", "Ezugi"),
    _demo("aura-lucky7-1", "Lucky 7", "lucky7", "Aura", max_bet=150000.0),
    _demo("evo-bj-1", "Blackjack", "blackjack", "Evolution", 500.0, 500000.0),
    _demo("super-poker-1", "Poker", "poker", "Super Spade"),
    _demo("aura-hilow-1", "Hi Low", "other", "Aura"),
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
                else:
                    raise RuntimeError(f"Unknown CASINO_PROVIDER '{settings.CASINO_PROVIDER}'")
    return _catalog


def reset_catalog() -> None:
    """Drop the cached catalog, so a settings change is picked up."""
    global _catalog
    with _catalog_lock:
        _catalog = None

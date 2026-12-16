"""Market data source for the Mastan master panel.

Everything the panel and the player site show about sports, fixtures, odds and
scores comes through a MarketFeed. Bets are our own (app.services.exchange.betting). Today that is MockFeed; when the client shares the Mastan
exchange API, add a feed that calls it, return the same shapes, and point
EXCHANGE_PROVIDER at it. The panel frontend does not change.

Shapes (all plain dicts, JSON-ready):

sport:  {id, name, event_count, inplay_count}
event:  {event_id, sport_id, sport_name, name, competition, open_date (ISO),
         inplay, badges: {fancy, bookmaker, premium, tv}, exposure,
         odds: [slot, slot, slot],  # runner 1, the draw, runner 2
         source: "mock" | "betfair" | ...}  # "mock" = demo prices
slot:   {back: {price, size} | None, lay: {price, size} | None} | None
detail: event + {home, away, score | None, markets: {match_odds, bookmaker,
         fancy: [...], last_digit}}
"""
import threading
from abc import ABC, abstractmethod
from typing import Optional

from app.core.config import settings


class MarketFeed(ABC):
    @abstractmethod
    def sports(self) -> list[dict]: ...

    @abstractmethod
    def events(self, sport_id: Optional[int] = None, inplay_only: bool = False) -> list[dict]: ...

    @abstractmethod
    def event(self, event_id: int) -> Optional[dict]: ...

    @abstractmethod
    def news(self, brand_name: str) -> list[str]: ...

    def remember_market(self, db, event_id: int, market_type: str, market: dict) -> None:
        """Called after a bet is accepted on `market`. Feeds that settle bets
        themselves keep what they need for that here."""

    def health(self) -> dict:
        return {"provider": settings.EXCHANGE_PROVIDER}


_feed: Optional[MarketFeed] = None
_feed_lock = threading.Lock()


def get_feed() -> MarketFeed:
    global _feed
    if _feed is not None:
        return _feed
    # Built once: a live feed opens a stream connection when it starts
    with _feed_lock:
        if _feed is not None:
            return _feed
        if settings.EXCHANGE_PROVIDER == "mock":
            from app.services.exchange.mock_feed import MockFeed
            _feed = MockFeed()
        elif settings.EXCHANGE_PROVIDER == "mastan":
            from app.services.exchange.mastan_feed import MastanFeed
            _feed = MastanFeed()
        elif settings.EXCHANGE_PROVIDER == "betfair":
            from app.services.exchange.betfair_feed import BetfairFeed
            _feed = BetfairFeed()
        elif settings.EXCHANGE_PROVIDER == "sportsbook":
            from app.services.exchange.sportsbook_feed import SportsbookFeed
            _feed = SportsbookFeed()
        else:
            raise RuntimeError(f"Unknown EXCHANGE_PROVIDER '{settings.EXCHANGE_PROVIDER}'")
    return _feed

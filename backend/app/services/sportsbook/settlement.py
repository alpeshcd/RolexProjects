"""Settling bets from the Sportsbook feed's results.

Results reach us two ways (spec section 3 and the go-live checklist):
  * `result` messages on the stream, the moment a market is declared;
  * GET /v1/results, checked every SPORTSBOOK_RECONCILE_MINUTES in case a
    message was missed (and once shortly after start-up).

A result is {marketId, status: DECLARED | VOID | ROLLBACK, winnerId, …}.
winnerId is the winning selectionId; we map it to the runner name our bets
store (FeedMarket rows, written when a bet is placed).

Applying a result is idempotent and per portal, so a repeated message or the
reconciliation seeing it again changes nothing:
  DECLARED  settle the market's open bets with that winner
  VOID      settle them as void (stakes released, no balance change)
  ROLLBACK  undo the result we declared earlier; a new DECLARED may follow
A result an admin declared by hand from the panel is never changed here.
"""
import json
import logging
import queue
import threading
import time
from datetime import datetime, timedelta, timezone
from typing import Callable, Optional

from sqlalchemy import func

from app.core.database import SessionLocal
from app.models.exchange import Bet, FeedMarket, MarketResult
from app.models.portal import DomainPortal
from app.services.exchange.betting import VOID, BetRejected, settle_market, unsettle_market
from app.services.sportsbook.client import SportsbookClient, SportsbookError

logger = logging.getLogger(__name__)

DECLARED_BY = "SPORTSBOOK"
# Only markets with open bets placed within this window are looked up one by one
LOOKBACK_DAYS = 7
PER_MARKET_LOOKUPS = 50


def _iso(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def winner_name(db, market_id: str, winner_id, fallback: Callable[[str], dict]) -> Optional[str]:
    if winner_id is None:
        return None
    row = db.get(FeedMarket, market_id)
    names = {}
    if row:
        names = {str(r.get("selection_id")): r.get("name") for r in json.loads(row.runners or "[]")}
    if str(winner_id) not in names:
        names.update(fallback(market_id) or {})
    return names.get(str(winner_id))


def apply_result(db, result: dict, fallback_names: Callable[[str], dict] = lambda m: {}) -> list[str]:
    """Bring every portal's bets on this market in line with the result.
    Returns a log of what changed (empty when nothing did)."""
    market_id = str(result.get("marketId") or "")
    status = str(result.get("status") or "").upper()
    if not market_id or status not in ("DECLARED", "VOID", "ROLLBACK"):
        return []

    domains = [d for (d,) in db.query(Bet.domain).filter(Bet.market_id == market_id).distinct().all()]
    if not domains:
        return []  # nobody bet on it

    winner = None
    if status == "VOID":
        winner = VOID
    elif status == "DECLARED":
        winner = winner_name(db, market_id, result.get("winnerId"), fallback_names)
        if winner is None:
            logger.error("Sportsbook result for %s names winner %s, which is not a runner we know; "
                         "declare it by hand from the panel", market_id, result.get("winnerId"))
            return []

    done = []
    for domain in domains:
        portal = db.query(DomainPortal).filter(func.lower(DomainPortal.domain_url) == domain.lower()).first()
        if portal is None:
            continue
        existing = db.query(MarketResult).filter(MarketResult.domain_key == portal.domain_key,
                                                 MarketResult.market_id == market_id).first()
        if existing and existing.declared_by != DECLARED_BY:
            continue  # declared by hand: the admin's call stands
        try:
            if status == "ROLLBACK":
                if existing:
                    n = unsettle_market(db, portal, market_id, "feed rollback")
                    done.append(f"{portal.domain_key}: rolled back {market_id} ({n} bets reopened)")
                continue
            if existing and existing.winner != winner:  # a different winner after a rollback we missed
                unsettle_market(db, portal, market_id, "feed corrected result")
                existing = None
            has_open = db.query(Bet.id).filter(Bet.market_id == market_id, Bet.status == "open",
                                               func.lower(Bet.domain) == domain.lower()).first()
            if not has_open:
                continue
            # With the same result already declared, this settles bets that
            # were accepted just as it came in
            settle_market(db, portal, market_id, winner, DECLARED_BY, late_bets=True)
            done.append(f"{portal.domain_key}: {market_id} settled, winner {winner}"
                        + (" (late bets)" if existing else ""))
        except BetRejected as exc:
            db.rollback()
            logger.info("Sportsbook result %s on %s skipped: %s", market_id, portal.domain_key, exc)
        except Exception:
            db.rollback()
            logger.exception("Sportsbook result %s on %s failed", market_id, portal.domain_key)
    for line in done:
        logger.info("Sportsbook settlement: %s", line)
    return done


class SettlementWorker(threading.Thread):
    def __init__(self, client: SportsbookClient, fallback_names: Callable[[str], dict],
                 reconcile_minutes: int = 15) -> None:
        super().__init__(name="sportsbook-settlement", daemon=True)
        self.client = client
        self.fallback_names = fallback_names
        self.interval = max(1, reconcile_minutes) * 60
        self.inbox: "queue.Queue[dict]" = queue.Queue()
        self._stop = threading.Event()
        # First check shortly after start-up, then every interval
        self.next_reconcile = time.monotonic() + 30
        self.last_reconcile: Optional[str] = None
        self.last_error: Optional[str] = None
        self.applied = 0

    def submit(self, result: dict) -> None:
        """From the stream thread: hand over a result message."""
        self.inbox.put(result)

    def stop(self) -> None:
        self._stop.set()

    def stats(self) -> dict:
        return {"queued": self.inbox.qsize(), "applied": self.applied,
                "last_reconcile": self.last_reconcile, "last_error": self.last_error}

    def run(self) -> None:
        while not self._stop.is_set():
            try:
                result = self.inbox.get(timeout=1.0)
            except queue.Empty:
                result = None
            if result is not None:
                self._apply([result])
            if time.monotonic() >= self.next_reconcile:
                self.next_reconcile = time.monotonic() + self.interval
                try:
                    self.reconcile()
                    self.last_error = None
                except Exception as exc:
                    self.last_error = str(exc)
                    logger.exception("Sportsbook results reconciliation failed")

    def _apply(self, results: list[dict]) -> None:
        db = SessionLocal()
        try:
            for r in results:
                self.applied += len(apply_result(db, r, self.fallback_names))
        finally:
            db.close()

    def reconcile(self) -> None:
        """Compare what we hold with GET /v1/results; settle what was missed."""
        now = datetime.now(timezone.utc)
        db = SessionLocal()
        try:
            open_markets = {m for (m,) in db.query(Bet.market_id).filter(Bet.status == "open")
                            .filter(Bet.placed_at >= (now - timedelta(days=LOOKBACK_DAYS)).replace(tzinfo=None))
                            .distinct().all()}
            ours = {m for (m,) in db.query(MarketResult.market_id)
                    .filter(MarketResult.declared_by == DECLARED_BY)
                    .filter(MarketResult.declared_at >= (now - timedelta(days=2)).replace(tzinfo=None))
                    .distinct().all()}
        finally:
            db.close()
        if not open_markets and not ours:
            self.last_reconcile = _iso(now)
            return

        # The last 24 h in one call; the latest status per market wins
        latest: dict[str, dict] = {}
        for r in sorted(self.client.results(from_=_iso(now - timedelta(hours=24)), to=_iso(now)),
                        key=lambda r: r.get("resultAt") or ""):
            latest[str(r.get("marketId"))] = r
        todo = [r for m, r in latest.items() if m in open_markets or m in ours]

        # Older markets with open bets: ask one by one
        for m in list(open_markets - set(latest))[:PER_MARKET_LOOKUPS]:
            try:
                r = self.client.result(m)
            except SportsbookError as exc:
                logger.warning("Sportsbook result lookup %s failed: %s", m, exc)
                continue
            if r:
                todo.append(r)

        self._apply(todo)
        self.last_reconcile = _iso(now)

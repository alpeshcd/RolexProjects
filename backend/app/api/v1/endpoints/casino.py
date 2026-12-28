"""Live casino, as the player site and the panel use it.

The table list and the launch URL come from whichever catalog is configured
(`app.services.casino.catalog`): the built-in demo list, or the client's
platform via its Operator API. The shapes are the same either way, so the
player site's casino page does not change when the credentials go in.

The platform's own calls to us — balance, exposure, settlement, rollback —
are not here; they are the Operator wallet API in `casino_wallet.py`, mounted
outside /api/v1 at the base URL we hand the platform.
"""
import logging
from typing import List, Optional
from urllib.parse import urlsplit

from fastapi import APIRouter, Depends, Header, HTTPException, Query
from sqlalchemy.orm import Session

from app.api.deps import get_player, get_player_optional
from app.core.config import settings
from app.core.database import get_db
from app.models.user import User
from app.schemas.casino import (
    CasinoIntegrationStatus,
    CasinoLaunchRequest,
    CasinoLaunchResponse,
    CasinoLeaveRequest,
    CasinoPlayerWallet,
    CasinoPlaySession,
    CasinoTable,
)
from app.services.casino import transfer
from app.services.casino.catalog import MockCatalog, StudioCatalog, get_catalog
from app.services.casino.platform import CasinoPlatformError, get_platform
from app.services.exchange.accounts import is_demo_client

logger = logging.getLogger(__name__)

router = APIRouter()


@router.get("/providers", response_model=List[str])
def get_casino_providers():
    """The providers present in the current catalog, for the filter bar."""
    try:
        return get_catalog().providers()
    except CasinoPlatformError as exc:
        logger.warning("Casino providers unavailable: %s", exc)
        return []


@router.get("/tables", response_model=List[CasinoTable])
def get_casino_tables(
    provider: Optional[str] = Query(None, description="Filter by provider"),
    category: Optional[str] = Query(None, description="Filter by category"),
):
    """The live tables on offer, with the player site's filters applied."""
    try:
        tables = get_catalog().tables()
    except CasinoPlatformError as exc:
        # The casino page should say it is empty, not break the whole site.
        logger.error("Casino table list unavailable: %s", exc)
        raise HTTPException(status_code=503, detail="Live casino is temporarily unavailable")

    if provider and provider.upper() != "ALL":
        tables = [t for t in tables if (t.get("provider") or "").lower() == provider.lower()]
    if category and category.upper() != "ALL":
        tables = [t for t in tables if (t.get("category") or "").lower() == category.lower()]
    return tables


@router.post("/launch", response_model=CasinoLaunchResponse)
def launch_casino_table(
    req: CasinoLaunchRequest,
    origin: Optional[str] = Header(None),
    user: Optional[User] = Depends(get_player_optional),
    db: Session = Depends(get_db),
):
    """Open a table.

    On the live catalog this asks the platform for a launch URL, which creates
    the player there on the fly, and records the `player_session_token` the
    platform will quote back to us on every wallet call for this session.

    On the transfer-wallet catalog `amount` moves from the balance into the
    game, unless the player already has one open.
    """
    catalog = get_catalog()
    if user and is_demo_client(user) and not isinstance(catalog, MockCatalog):
        # Demo points are not money, so they never reach a real provider's wallet
        raise HTTPException(status_code=403, detail="Demo ID can't play live casino games. Please log in with your own ID")
    if isinstance(catalog, StudioCatalog):
        if not user:
            raise HTTPException(status_code=401, detail="Please log in to play this game")
        try:
            table = catalog.table(req.table_id)
            opened = transfer.launch(db, user.id, table, req.amount, req.platform, home_url(db, origin))
        except CasinoPlatformError as exc:
            logger.warning("Casino launch of %s for client %s: %s", req.table_id, user.id, exc)
            raise HTTPException(status_code=exc.status or 502, detail=str(exc))
        return CasinoLaunchResponse(table_id=table["id"], table_name=table["name"], provider=table["provider"], **opened)
    try:
        return CasinoLaunchResponse(**catalog.launch(db, user, req.table_id))
    except CasinoPlatformError as exc:
        status = exc.status if exc.status in (401, 404) else 502
        logger.error("Casino launch failed for table %s: %s", req.table_id, exc)
        raise HTTPException(status_code=status, detail=str(exc))


def home_url(db: Session, origin: Optional[str]) -> Optional[str]:
    """Where a game's own exit button goes: the lobby of the site the player
    is on, when that is one of our portals."""
    from app.services.exchange.accounts import find_portal

    site = urlsplit(origin or "")
    if site.scheme == "https" and site.hostname and find_portal(db, site.hostname):
        return f"https://{site.netloc}/casino"
    return settings.CASINO_RETURN_URL if settings.CASINO_RETURN_URL.startswith("https://") else None


def play_session(row) -> CasinoPlaySession:
    return CasinoPlaySession(
        reference=row.reference, game_id=row.game_id, game_name=row.game_name, amount=row.amount_in,
        status=row.status, amount_out=row.amount_out if row.credited_at else None,
    )


@router.get("/wallet", response_model=CasinoPlayerWallet)
def casino_player_wallet(user: Optional[User] = Depends(get_player_optional), db: Session = Depends(get_db)):
    """Whether a game needs an amount, and the money this player has in one."""
    if (settings.CASINO_PROVIDER or "").lower() != "transfer":
        return CasinoPlayerWallet(mode="direct")
    session = transfer.active_session(db, user.id) if user else None
    return CasinoPlayerWallet(
        mode="transfer",
        min_amount=settings.CASINO_BUYIN_MIN,
        max_amount=settings.CASINO_BUYIN_MAX,
        session=play_session(session) if session else None,
        in_review=[play_session(r) for r in transfer.sessions_in_review(db, user.id)] if user else [],
    )


@router.post("/leave", response_model=Optional[CasinoPlaySession])
def leave_casino_game(req: CasinoLeaveRequest, user: User = Depends(get_player), db: Session = Depends(get_db)):
    """The player left the game: what is in it goes back to the balance.

    null when there was nothing to close. A session that comes back `closing`
    or `review` is paid back later, by the webhook or the background check.
    """
    if (settings.CASINO_PROVIDER or "").lower() != "transfer":
        return None
    row = transfer.leave(db, user.id, req.reference)
    return play_session(row) if row else None


@router.get("/status", response_model=CasinoIntegrationStatus)
def casino_status():
    """How the casino link is configured, for the panel's settings screen.

    Reports whether the credentials are in place, never what they are.
    """
    if (settings.CASINO_PROVIDER or "").lower() == "transfer":
        catalog = get_catalog()
        try:
            games = len(catalog.tables())
        except CasinoPlatformError:
            games = 0
        return CasinoIntegrationStatus(
            provider="transfer",
            wallet_model="transfer",
            platform_configured=True,
            api_key_configured=True,
            wallet_base_path=f"{settings.API_V1_STR}/casino/webhook",
            games_cached=games,
            last_error=catalog.last_error,
        )
    platform = get_platform()
    games = 0
    if (settings.CASINO_PROVIDER or "").lower() == "live":
        try:
            games = len(platform.games())
        except CasinoPlatformError as exc:
            logger.warning("Casino status could not read the games list: %s", exc)
    else:
        games = len(get_catalog().tables())

    valid_until = platform.token_valid_until
    return CasinoIntegrationStatus(
        provider=(settings.CASINO_PROVIDER or "mock").lower(),
        wallet_model=(settings.CASINO_WALLET_MODEL or "exposure").lower(),
        platform_configured=platform.configured,
        api_key_configured=bool(settings.CASINO_OPERATOR_API_KEY),
        wallet_base_path=settings.CASINO_WALLET_BASE_PATH,
        games_cached=games,
        token_valid_until=valid_until.isoformat() + "Z" if valid_until else None,
        last_error=platform.last_error,
    )


@router.post("/games/refresh", response_model=List[CasinoTable])
def refresh_casino_games():
    """Re-read the platform's games list now, instead of waiting for the cache
    to lapse. The spec asks for this once or twice a day."""
    if isinstance(get_catalog(), StudioCatalog):
        try:
            return get_catalog().refresh()
        except CasinoPlatformError as exc:
            raise HTTPException(status_code=502, detail=str(exc))
    if (settings.CASINO_PROVIDER or "").lower() != "live":
        return get_catalog().tables()
    try:
        get_platform().games(refresh=True)
    except CasinoPlatformError as exc:
        raise HTTPException(status_code=502, detail=str(exc))
    return get_catalog().tables()

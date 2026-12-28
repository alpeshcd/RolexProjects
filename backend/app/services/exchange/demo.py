"""The play-money client behind "Login with Demo ID" on the player site.

One per portal, shared by everybody who presses the button. It is an ordinary
`users` row, so every player page works for it, marked by its `source`.
"""
import secrets
from datetime import datetime, timedelta

from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import CLIENT_ROLE
from app.core.config import settings
from app.core.security import get_password_hash
from app.models.exchange import Bet
from app.models.portal import DomainPortal
from app.models.user import User
from app.services.exchange.accounts import DEMO_SOURCE

# Nobody has to declare a market only the demo client bet on, so its bets are
# dropped after this long instead of holding its points for ever
OPEN_BET_DAYS = 3


def _find(db: Session, portal: DomainPortal) -> User | None:
    return db.query(User).filter(
        User.role == CLIENT_ROLE,
        User.source == DEMO_SOURCE,
        func.lower(User.domain) == portal.domain_url.lower(),
    ).first()


def _create(db: Session, portal: DomainPortal) -> User:
    username = f"DEMO_{portal.domain_key.upper()}"[:50]
    if db.query(User).filter(func.upper(User.username) == username).first():
        # A real client already took the name
        username = f"{username[:43]}_{secrets.token_hex(3).upper()}"
    user = User(
        username=username,
        full_name="Demo ID",
        # Only the demo button signs in here, so nobody knows this password
        hashed_password=get_password_hash(secrets.token_urlsafe(32)),
        role=CLIENT_ROLE,
        balance=settings.PLAYER_DEMO_POINTS,
        upline="",
        upline_share=0.0,
        domain=portal.domain_url,
        master="",
        site=portal.domain_key.capitalize(),
        deposit_count=0,
        source=DEMO_SOURCE,
        is_active=True,
        is_2fa_enabled=False,
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        # Two people pressed the button at once: use the row the other one made
        db.rollback()
        user = _find(db, portal)
        if not user:
            raise
    return user


def demo_client(db: Session, portal: DomainPortal) -> User:
    """This portal's demo client, ready to play."""
    user = _find(db, portal) or _create(db, portal)
    now = datetime.utcnow()
    db.query(Bet).filter(
        Bet.user_id == user.id, Bet.status == "open", Bet.placed_at < now - timedelta(days=OPEN_BET_DAYS)
    ).update({"status": "void", "pl": 0.0, "settled_at": now}, synchronize_session=False)
    if (user.balance or 0.0) < settings.PLAYER_DEMO_POINTS:
        user.balance = settings.PLAYER_DEMO_POINTS
    db.commit()
    db.refresh(user)
    return user

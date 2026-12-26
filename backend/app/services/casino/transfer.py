"""Game sessions on the transfer-wallet Casino API: the money side.

The player takes an amount into the game and gets back what is left when the
session ends. Nothing is sent to us while they play. So one buy-in moves the
balance exactly twice:

    debit   `amount_in`, in one transaction with a `casino_game_sessions` row,
            BEFORE the API is called
    credit  `amount_out`, once, whichever of these reports it first: the close
            answer, the webhook, a status read, or the background check

What keeps that safe:

* `reference` (our debit id) is sent with the open call. A retry with the same
  reference returns the same session, so a timeout never opens two.
* A call that got no answer is never treated as a refusal. The row stays
  `opening` and `refresh` asks the API what became of it. Only when the API has
  no such session, long after our signed request stopped being acceptable to
  it (they refuse anything over 30 s old), is the money given back.
* The credit claims the row with `UPDATE … WHERE credited_at IS NULL`, in the
  same transaction as the balance change. The transaction id is unique as well.
* One unfinished session per player, checked with the player's row locked.
"""
import logging
import threading
import time
import uuid
from datetime import datetime, timedelta
from decimal import Decimal, InvalidOperation
from typing import Optional

from sqlalchemy import or_, update
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import SessionLocal
from app.models.casino import CasinoGameSession
from app.models.user import User
from app.services.casino import wallet
from app.services.casino.platform import CasinoPlatformError
from app.services.casino.studio_client import CasinoApiError, get_client

logger = logging.getLogger(__name__)

ACTIVE = ("opening", "open", "closing")
FINAL = ("closed", "failed")
# Another request of the same player is opening the game right now
OPENING_SECONDS = 45


def _grace() -> timedelta:
    """How long an unanswered open call is left alone before "no such session"
    is believed: two attempts, plus the 30 s their clock check allows."""
    return timedelta(seconds=max(180, settings.CASINO_API_TIMEOUT * 3 + 60))


def _amount(value) -> Optional[Decimal]:
    """An amount from the API: a string with 2 decimals, or null."""
    if value is None or value == "":
        return None
    try:
        amount = Decimal(str(value))
    except InvalidOperation:
        raise ValueError(f"bad amount {value!r}")
    if not amount.is_finite() or amount < 0:
        raise ValueError(f"bad amount {value!r}")
    return round(amount, 2)


def _error(message: str, code: str, status: int) -> CasinoPlatformError:
    return CasinoPlatformError(message, code=code, status=status)


def _rupees(amount: float) -> str:
    return f"₹{amount:,.2f}"


def player_id_of(user_id: int) -> str:
    # Not the username: the studios have no need to know it
    return f"u-{user_id}"


# ---- reading -------------------------------------------------------------

def active_session(db: Session, user_id: int) -> Optional[CasinoGameSession]:
    return (
        db.query(CasinoGameSession)
        .filter(CasinoGameSession.user_id == user_id, CasinoGameSession.status.in_(ACTIVE),
                CasinoGameSession.credited_at.is_(None))
        .order_by(CasinoGameSession.id.desc())
        .populate_existing()
        .first()
    )


def sessions_in_review(db: Session, user_id: int) -> list[CasinoGameSession]:
    return (
        db.query(CasinoGameSession)
        .filter(CasinoGameSession.user_id == user_id, CasinoGameSession.status == "review",
                CasinoGameSession.credited_at.is_(None))
        .order_by(CasinoGameSession.id.desc())
        .all()
    )


def _row(db: Session, row_id: int) -> CasinoGameSession:
    return db.query(CasinoGameSession).filter(CasinoGameSession.id == row_id).populate_existing().one()


def _update(db: Session, row_id: int, **values) -> None:
    """Change an unfinished session; one that is already paid back stays as it is."""
    db.execute(update(CasinoGameSession)
               .where(CasinoGameSession.id == row_id, CasinoGameSession.credited_at.is_(None))
               .values(**values).execution_options(synchronize_session=False))
    db.commit()


# ---- moving money ----------------------------------------------------------

def _lock_user(db: Session, user_id: int) -> User:
    """The player's row, locked and freshly read.

    The no-op UPDATE takes the row lock on Postgres and the write lock on
    SQLite, which ignores SELECT … FOR UPDATE.
    """
    db.execute(update(User).where(User.id == user_id).values(balance=User.balance)
               .execution_options(synchronize_session=False))
    return db.query(User).filter(User.id == user_id).populate_existing().one()


def _debit(db: Session, user_id: int, game: dict, amount: float) -> CasinoGameSession:
    from app.services.exchange.betting import user_exposure

    user = _lock_user(db, user_id)
    if not user.is_active:
        db.rollback()
        raise _error("Your account is locked", "ACCOUNT_BLOCKED", 403)
    if active_session(db, user_id):
        db.rollback()
        raise _error("Your game is already opening. Please try again in a few seconds.", "BUSY", 409)
    free = round((user.balance or 0.0) - user_exposure(db, user), 2)
    if amount > free + 1e-9:
        db.rollback()
        raise _error(f"Insufficient balance (Available: {max(free, 0.0):,.2f})", "INSUFFICIENT_FUNDS", 400)

    now = datetime.utcnow()
    row = CasinoGameSession(
        reference=f"cg-{uuid.uuid4().hex}",
        user_id=user.id,
        player_id=player_id_of(user.id),
        username=user.username,
        domain=user.domain,
        game_id=game["id"],
        game_name=game["name"][:200],
        provider=game["provider"][:100],
        currency="INR",
        amount_in=amount,
        status="opening",
        created_at=now,
        checked_at=now,
    )
    db.add(row)
    user.balance = round((user.balance or 0.0) - amount, 2)
    wallet.write_statement(db, user, -amount, f"Casino / {row.provider} / {row.game_name} / Taken into game")
    wallet.log_transaction(db, transaction_id=f"{row.reference}-in", kind="DEBIT", user=user, player_id=row.player_id,
                           amount=-amount, balance_after=user.balance, version=wallet.next_version(),
                           request_id=row.reference, game_name=row.game_name[:100])
    db.commit()
    return row


def _credit(db: Session, row_id: int, amount_out: Decimal, status: str, reason: Optional[str]) -> bool:
    """Pay a finished session back. True only for the call that did it."""
    row = _row(db, row_id)
    amount = float(amount_out)
    user = _lock_user(db, row.user_id)
    claimed = db.execute(
        update(CasinoGameSession)
        .where(CasinoGameSession.id == row_id, CasinoGameSession.credited_at.is_(None))
        .values(credited_at=datetime.utcnow(), amount_out=amount, status=status, close_reason=reason)
        .execution_options(synchronize_session=False)
    ).rowcount
    if not claimed:
        db.rollback()
        return False
    user.balance = round((user.balance or 0.0) + amount, 2)
    if amount:
        what = "Refund, game did not start" if status == "failed" else "Returned from game"
        wallet.write_statement(db, user, amount, f"Casino / {row.provider} / {row.game_name} / {what}")
    wallet.log_transaction(db, transaction_id=f"{row.reference}-out", kind="CREDIT", user=user, player_id=row.player_id,
                           amount=amount, balance_after=user.balance, version=wallet.next_version(),
                           request_id=row.reference, sw_bet_transaction_id=f"{row.reference}-in",
                           game_name=(row.game_name or "")[:100])
    db.commit()
    logger.info("Casino session %s %s: %s in, %s out", row.reference, status, row.amount_in, amount)
    return True


def apply_remote(db: Session, row_id: int, data: dict) -> CasinoGameSession:
    """Bring our row in line with a session object from the API, crediting
    `amountOut` when the session is over. Safe to repeat."""
    row = _row(db, row_id)
    session_id = str(data.get("sessionId") or "")
    if (data.get("reference") != row.reference or data.get("playerId") not in (None, row.player_id)
            or (row.session_id and session_id != row.session_id)):
        raise ValueError(f"session {session_id} does not belong to {row.reference}")
    status = str(data.get("status") or "")
    amount_out = _amount(data.get("amountOut"))
    reason = str(data["closeReason"])[:30] if data.get("closeReason") else None

    if row.credited_at:
        if status in FINAL and amount_out is not None and float(amount_out) != row.amount_out:
            logger.error("Casino session %s was credited %s but the API now says %s",
                         row.reference, row.amount_out, amount_out)
        return row

    now = datetime.utcnow()
    changes: dict = {"session_id": session_id or None, "checked_at": now}
    if status in FINAL and amount_out is not None:
        _update(db, row_id, **changes)
        _credit(db, row_id, amount_out, status, reason)
        return _row(db, row_id)
    if status in FINAL:
        logger.error("Casino session %s is %s without an amountOut", row.reference, status)
        changes["status"] = "closing"
    elif status == "open":
        # Once the player has left, a late "open" does not put them back in
        changes["status"] = "closing" if row.close_requested_at else "open"
        changes["opened_at"] = row.opened_at or now
    elif status in ("opening", "closing", "review"):
        changes["status"] = status
        changes["close_reason"] = reason
    else:
        logger.error("Casino session %s has an unknown status %r", row.reference, status)
    _update(db, row_id, **changes)
    return _row(db, row_id)


def _note(db: Session, row_id: int, exc: Exception) -> None:
    _update(db, row_id, last_error=str(exc)[:300])


def refresh(db: Session, row_id: int) -> CasinoGameSession:
    """Ask the API what became of a session, and act on it."""
    row = _row(db, row_id)
    if row.credited_at:
        return row
    session_id, reference, player_id, age = row.session_id, row.reference, row.player_id, datetime.utcnow() - row.created_at
    _update(db, row_id, checked_at=datetime.utcnow())  # commits: nothing is held while we wait for the API
    client = get_client()
    try:
        if session_id:
            data = client.session(session_id)
        else:
            data = next((s for s in client.sessions(player_id) if s.get("reference") == reference), None)
            if data is None:
                if age > _grace():
                    row = _row(db, row_id)
                    logger.warning("Casino session %s was never opened; returning %s", reference, row.amount_in)
                    _credit(db, row_id, Decimal(str(row.amount_in)), "failed", "not_opened")
                return _row(db, row_id)
        row = apply_remote(db, row_id, data)
        if row.status == "open" and not db.query(User.is_active).filter(User.id == row.user_id).scalar():
            # Locked by the upline in the middle of a game
            _update(db, row_id, status="closing", close_requested_at=datetime.utcnow())
            row = _row(db, row_id)
        if data.get("status") == "open" and row.close_requested_at and not row.credited_at:
            row = apply_remote(db, row_id, client.close_session(row.session_id))
    except CasinoApiError as exc:
        db.rollback()
        _note(db, row_id, exc)
    return _row(db, row_id)


# ---- the player's actions ----------------------------------------------------

def check_amount(amount) -> float:
    try:
        value = Decimal(str(amount))
    except InvalidOperation:
        raise _error("Enter a valid amount", "BAD_AMOUNT", 400)
    if not value.is_finite() or value != round(value, 2):
        raise _error("Enter a valid amount", "BAD_AMOUNT", 400)
    low, high = settings.CASINO_BUYIN_MIN, settings.CASINO_BUYIN_MAX
    if not low <= value <= high:
        raise _error(f"Enter an amount from {_rupees(low)} to {_rupees(high)}", "BAD_AMOUNT", 400)
    return float(value)


def _settled_or_open(db: Session, user_id: int) -> Optional[CasinoGameSession]:
    """The player's open session, after letting one that is ending finish."""
    for attempt in range(5):
        row = active_session(db, user_id)
        if row is None or (row.status == "open" and not row.close_requested_at):
            return row
        if row.status == "opening" and datetime.utcnow() - row.created_at < timedelta(seconds=OPENING_SECONDS):
            break
        if attempt:
            time.sleep(1.0)
        row = refresh(db, row.id)
    row = active_session(db, user_id)
    if row is None or (row.status == "open" and not row.close_requested_at):
        return row
    raise _error(f"Your last game ({row.game_name}) is still being closed. Please try again in a minute.", "BUSY", 409)


def _launchable(row: CasinoGameSession, data: dict) -> dict:
    url = str(data.get("launchUrl") or "")
    if not url.startswith(("https://", "http://")):
        raise _error("The game did not open. Please try again.", "LAUNCH_FAILED", 502)
    return {"launch_url": url, "reference": row.reference, "amount": row.amount_in}


def launch(db: Session, user_id: int, game: dict, amount=None, platform: str = "web", home_url: Optional[str] = None) -> dict:
    """Open `game`. A player already in a game moves over with their balance;
    otherwise `amount` is taken from the balance for a new session."""
    options = {"gameId": game["id"], "platform": platform, "language": "en"}
    if home_url:
        options["homeUrl"] = home_url

    row = _settled_or_open(db, user_id)
    if row:
        switched = _switch(db, row, game, options)
        if switched:
            return switched
        # It ended meanwhile and its money is back in the balance
    if amount is None:
        raise _error("Enter the amount to take into the game", "AMOUNT_REQUIRED", 400)
    row = _debit(db, user_id, game, check_amount(amount))
    return _open(db, row, options)


def _switch(db: Session, row: CasinoGameSession, game: dict, options: dict) -> Optional[dict]:
    row_id, session_id = row.id, row.session_id
    db.commit()
    try:
        data = get_client().launch_url(session_id, options)
    except CasinoApiError as exc:
        _note(db, row_id, exc)
        if exc.data and exc.data.get("sessionId") == session_id:
            row = apply_remote(db, row_id, exc.data)
        elif exc.code in ("SESSION_NOT_OPEN", "NOT_FOUND"):
            row = refresh(db, row_id)
        else:
            row = _row(db, row_id)
        if exc.code == "SESSION_NOT_OPEN" and row.credited_at:
            return None
        raise _refused(exc, row)
    row = apply_remote(db, row_id, data)
    if row.status == "open":
        _update(db, row_id, game_id=game["id"], game_name=game["name"][:200], provider=game["provider"][:100])
        row = _row(db, row_id)
    return _launchable(row, data)


def _open(db: Session, row: CasinoGameSession, options: dict) -> dict:
    row_id, reference = row.id, row.reference
    body = {"playerId": row.player_id, "amount": f"{row.amount_in:.2f}", "reference": reference,
            "currency": row.currency, **options}
    db.commit()
    client = get_client()
    unanswered = False
    for attempt in (1, 2):
        try:
            data = client.open_session(body)
            break
        except CasinoApiError as exc:
            _note(db, row_id, exc)
            theirs = exc.data if exc.data and exc.data.get("reference") else None
            if theirs and theirs["reference"] == reference:
                row = apply_remote(db, row_id, theirs)
                raise _refused(exc, row)
            if exc.uncertain and attempt == 1:
                unanswered = True
                if exc.code == "SESSION_OPENING":
                    time.sleep(2.0)
                continue  # the same reference: at most one session comes of it
            if exc.uncertain or unanswered or exc.code == "REFERENCE_REUSED":
                logger.error("Casino session %s: no clear answer (%s); checking it in the background", reference, exc)
                raise _error(
                    f"The game did not answer. Your {_rupees(row.amount_in)} is safe: if the game has not opened, "
                    "it comes back to your balance in a few minutes.", "UNCERTAIN", 503)
            # A clear refusal: nothing was opened for this reference
            _credit(db, row_id, Decimal(str(row.amount_in)), "failed", exc.code.lower()[:30])
            if exc.code == "PLAYER_HAS_OPEN_SESSION" and theirs:
                _adopt(db, theirs)
            raise _refused(exc, _row(db, row_id))
    row = apply_remote(db, row_id, data)
    if row.credited_at:
        raise _error("The game did not start. Your money is back in your balance.", "LAUNCH_FAILED", 502)
    return _launchable(row, data)


def _adopt(db: Session, data: dict) -> None:
    """The API says the player is in a session we did not think was open."""
    row = db.query(CasinoGameSession).filter(CasinoGameSession.reference == str(data.get("reference"))).first()
    if row and not row.credited_at:
        apply_remote(db, row.id, data)
    else:
        logger.error("Casino session %s (reference %s) is open at the API but %s here: check it by hand",
                     data.get("sessionId"), data.get("reference"), "already paid back" if row else "unknown")


def _refused(exc: CasinoApiError, row: CasinoGameSession) -> CasinoPlatformError:
    """What to tell the player."""
    back = " Your money is back in your balance." if row.credited_at else ""
    if exc.code in ("GAME_NOT_FOUND", "NOT_FOUND"):
        return _error(f"This game is not available any more.{back}", exc.code, 404)
    if exc.code == "AMOUNT_TOO_HIGH":
        return _error(f"The amount is too high for this game.{back}", exc.code, 400)
    if exc.code == "PLAYER_HAS_OPEN_SESSION":
        return _error(f"You already have a game open. Please try again in a minute.{back}", exc.code, 409)
    if exc.code == "SESSION_OPENING":
        return _error("The game is still opening. Please try again in a few seconds.", exc.code, 409)
    return _error(f"The game could not be opened.{back} Please try again or pick another game.", exc.code, 502)


def leave(db: Session, user_id: int, reference: Optional[str] = None) -> Optional[CasinoGameSession]:
    """The player left: close the session and pay back what is in it.

    With `reference`, only that session is closed, so a late call from an old
    page cannot end a game that was opened after it.
    """
    row = active_session(db, user_id)
    if row is None or (reference and row.reference != reference):
        return None
    row_id, session_id = row.id, row.session_id
    # Remembered first: if the call below fails, the background check closes it
    _update(db, row_id, close_requested_at=row.close_requested_at or datetime.utcnow(),
            status="closing" if row.status == "open" else row.status)
    if not session_id:
        return refresh(db, row_id)
    try:
        return apply_remote(db, row_id, get_client().close_session(session_id))
    except CasinoApiError as exc:
        _note(db, row_id, exc)
        return refresh(db, row_id)


# ---- webhook -----------------------------------------------------------------

def apply_event(db: Session, data: dict) -> bool:
    """A session from a verified webhook. False when we have no such session."""
    row = db.query(CasinoGameSession).filter(CasinoGameSession.reference == str(data.get("reference") or "")).first()
    if row is None:
        return False
    apply_remote(db, row.id, data)
    return True


# ---- background check -----------------------------------------------------------

def _due(db: Session, limit: int = 100) -> list[int]:
    """Unfinished sessions worth asking about, the longest unasked first."""
    now = datetime.utcnow()
    s = CasinoGameSession

    def older(seconds: int):
        return s.checked_at < now - timedelta(seconds=seconds)

    rows = (
        db.query(s.id)
        .filter(s.credited_at.is_(None), or_(
            (s.status == "opening") & older(60),
            (s.status == "closing") & older(15),
            s.status.in_(("open", "review")) & older(300),
        ))
        .order_by(s.checked_at)
        .limit(limit)
        .all()
    )
    return [row_id for (row_id,) in rows]


def reconcile() -> int:
    """One pass over the unfinished sessions. Returns how many were checked."""
    with SessionLocal() as db:
        ids = _due(db)
    for row_id in ids:
        try:
            with SessionLocal() as db:
                refresh(db, row_id)
        except Exception:
            logger.exception("Casino session row %s could not be checked", row_id)
    return len(ids)


_started = False
_start_lock = threading.Lock()


def start_reconciler() -> None:
    """Check unfinished sessions for as long as the app runs, starting now."""
    global _started
    with _start_lock:
        if _started:
            return
        _started = True

    def run() -> None:
        while True:
            try:
                reconcile()
            except Exception:
                logger.exception("Casino session check failed")
            time.sleep(max(5, settings.CASINO_RECONCILE_SECONDS))

    threading.Thread(target=run, name="casino-reconcile", daemon=True).start()

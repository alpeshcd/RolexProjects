"""The Casino API's webhook: a game session has ended.

URL to give the partner, per environment:

    https://<our-host>/api/v1/casino/webhook

Signed with our own API secret: X-Signature is the hex HMAC-SHA256 of
X-Timestamp + "\\n" + the raw body. Anything unsigned, or more than 5 minutes
old, is refused. An answer other than 2xx is sent again for about 2 days, and
a repeated event never credits twice (see `services/casino/transfer.py`).
"""
import hashlib
import hmac
import json
import logging
import time

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.services.casino import transfer

logger = logging.getLogger(__name__)

router = APIRouter()

MAX_AGE_SECONDS = 300


async def verified_body(request: Request) -> bytes:
    """The raw body, once its key, age and signature check out."""
    raw = await request.body()
    if (settings.CASINO_PROVIDER or "").lower() != "transfer" or not settings.CASINO_API_SECRET:
        raise HTTPException(status_code=404, detail="Not found")
    stamp = request.headers.get("X-Timestamp", "")
    expected = hmac.new(settings.CASINO_API_SECRET.encode(), stamp.encode() + b"\n" + raw, hashlib.sha256).hexdigest()
    signature = request.headers.get("X-Signature", "")
    ok = hmac.compare_digest(expected.encode(), signature.encode())
    ok &= hmac.compare_digest(settings.CASINO_API_KEY.encode(), request.headers.get("X-Api-Key", "").encode())
    ok &= stamp.isdigit() and len(stamp) < 12 and abs(time.time() - int(stamp)) <= MAX_AGE_SECONDS
    if not ok:
        logger.warning("Casino webhook refused: bad key, signature or timestamp")
        raise HTTPException(status_code=401, detail="Bad signature")
    return raw


@router.post("/webhook")
def casino_webhook(raw: bytes = Depends(verified_body), db: Session = Depends(get_db)):
    try:
        event = json.loads(raw)
        kind, data = event.get("type"), event.get("data")
    except (ValueError, AttributeError):
        raise HTTPException(status_code=400, detail="Not a JSON event")
    if kind != "casino.session.closed":
        logger.info("Casino webhook %s received", kind)
        return {"ok": True}
    if not isinstance(data, dict):
        raise HTTPException(status_code=400, detail="No session in the event")
    try:
        known = transfer.apply_event(db, data)
    except ValueError as exc:
        logger.error("Casino webhook %s refused: %s", event.get("eventId"), exc)
        raise HTTPException(status_code=400, detail="Session does not match")
    if not known:
        logger.error("Casino webhook %s is for a session we do not have: %s", event.get("eventId"), data.get("sessionId"))
        raise HTTPException(status_code=404, detail="Unknown session")
    return {"ok": True}

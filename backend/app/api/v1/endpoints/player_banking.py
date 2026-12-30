"""Player site: deposit and withdrawal requests.

A player pays into one of the site's deposit accounts, then sends the payment's
UTR (and a screenshot if they like). A withdrawal is asked for to a bank
account the player saved. Both land as Pending requests in the Rolex Deposits
and Withdrawals pages, where staff approve them; only approving moves the
balance (see deposits.approve_deposit and withdrawals.approve_withdrawal).

The Demo ID plays with play money, so it can't ask for either.
"""
import os
import uuid
from datetime import datetime
from typing import List

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.deps import get_player
from app.api.v1.endpoints.accounts import QR_MAX_BYTES, _qr_image_extension
from app.core.config import settings
from app.core.database import get_db
from app.models.account import BankAccount
from app.models.dashboard import DashboardStat
from app.models.deposit import Deposit, UTREntry
from app.models.user import User
from app.models.withdrawal import WithdrawAccount, Withdrawal
from app.schemas.player import (
    DepositAccountRow,
    PlayerDepositRequest,
    PlayerDepositRow,
    PlayerWithdrawalRequest,
    PlayerWithdrawalRow,
    WithdrawAccountCreate,
    WithdrawAccountRow,
)
from app.services.exchange.accounts import is_demo_client
from app.services.exchange.betting import user_exposure

router = APIRouter()

MIN_WITHDRAWAL = 100.0
MAX_WITHDRAW_ACCOUNTS = 5
HISTORY_ROWS = 100
PROOF_DIR = "deposits"
PROOF_URL_PREFIX = f"/api/uploads/{PROOF_DIR}/"


def real_player(user: User = Depends(get_player)) -> User:
    if is_demo_client(user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="The Demo ID plays with play money, so it can't deposit or withdraw",
        )
    return user


def _own(query, model, user: User):
    """Rows of this player: the same username can exist on another domain."""
    return query.filter(
        model.username == user.username,
        func.lower(model.domain) == (user.domain or "").lower(),
    )


# ---- Deposits ------------------------------------------------------------

def deposit_accounts(db: Session, user: User) -> List[BankAccount]:
    active = db.query(BankAccount).filter(
        BankAccount.status == "Active",
        BankAccount.account_for.in_(["Deposit", "Both"]),
        BankAccount.is_only_withdrawal.isnot(True),
    )
    # The player's own master's accounts when it has any
    if user.master:
        mine = active.filter(BankAccount.user == user.master).order_by(BankAccount.id).all()
        if mine:
            return mine
    return active.order_by(BankAccount.id).all()


@router.get("/deposit-accounts", response_model=List[DepositAccountRow])
def list_deposit_accounts(user: User = Depends(get_player), db: Session = Depends(get_db)):
    return [
        DepositAccountRow(
            id=a.id,
            name=a.name,
            type=a.type or "UPI",
            account_number=a.account_number,
            ifsc_code=a.ifsc_code,
            bank_name=a.bank_name,
            qr_code_url=a.qr_code_url,
            min_amount=a.min_amount or 0.0,
            max_amount=a.max_amount or 0.0,
        )
        for a in deposit_accounts(db, user)
    ]


@router.post("/deposits/proof")
async def upload_deposit_proof(file: UploadFile = File(...), user: User = Depends(real_player)):
    """Store the payment screenshot; its URL is sent with the deposit request."""
    data = await file.read(QR_MAX_BYTES + 1)
    if len(data) > QR_MAX_BYTES:
        raise HTTPException(status_code=413, detail="The screenshot must be 2 MB or smaller")
    ext = _qr_image_extension(data)
    if not ext:
        raise HTTPException(status_code=400, detail="The screenshot must be a PNG, JPG, WEBP or GIF image")
    folder = os.path.join(settings.UPLOAD_DIR, PROOF_DIR)
    os.makedirs(folder, exist_ok=True)
    filename = f"{uuid.uuid4().hex}{ext}"
    with open(os.path.join(folder, filename), "wb") as fh:
        fh.write(data)
    return {"url": f"{PROOF_URL_PREFIX}{filename}"}


def deposit_row(d: Deposit) -> PlayerDepositRow:
    return PlayerDepositRow(
        id=d.id,
        deposit_id=d.deposit_id,
        utr_number=d.utr_number,
        amount=d.amount,
        status=d.status,
        account_name=d.account_name,
        date=d.date,
    )


@router.get("/deposits", response_model=List[PlayerDepositRow])
def my_deposits(user: User = Depends(get_player), db: Session = Depends(get_db)):
    rows = _own(db.query(Deposit), Deposit, user).order_by(Deposit.date.desc(), Deposit.id.desc()).limit(HISTORY_ROWS)
    return [deposit_row(d) for d in rows]


@router.post("/deposits", response_model=PlayerDepositRow, status_code=status.HTTP_201_CREATED)
def request_deposit(req: PlayerDepositRequest, user: User = Depends(real_player), db: Session = Depends(get_db)):
    account = next((a for a in deposit_accounts(db, user) if a.id == req.account_id), None)
    if not account:
        raise HTTPException(status_code=400, detail="This account isn't taking deposits now. Please pick another one.")
    if account.min_amount and req.amount < account.min_amount:
        raise HTTPException(status_code=400, detail=f"The minimum deposit to this account is ₹{account.min_amount:,.0f}")
    if account.max_amount and req.amount > account.max_amount:
        raise HTTPException(status_code=400, detail=f"The maximum deposit to this account is ₹{account.max_amount:,.0f}")

    utr = req.utr_number.strip().upper()
    if not utr.isalnum():
        raise HTTPException(status_code=400, detail="The UTR can only have letters and digits")
    used = db.query(Deposit).filter(Deposit.utr_number == utr, Deposit.status.in_(["Pending", "Approved"])).first()
    if used:
        raise HTTPException(status_code=400, detail="This UTR has already been sent")
    if req.proof_image_url and not req.proof_image_url.startswith(PROOF_URL_PREFIX):
        raise HTTPException(status_code=400, detail="Please upload the screenshot again")

    now = datetime.utcnow()
    deposit = Deposit(
        deposit_id=(db.query(func.max(Deposit.deposit_id)).scalar() or 46055811) + 1,
        site=user.site or "Mastan99",
        domain=user.domain or "mastan99.com",
        username=user.username,
        master=user.master or "MASTAN99M",
        added_by=user.username,
        account_id=account.id,
        account_name=account.name,
        amount=round(req.amount, 2),
        type="Client",
        utr_number=utr,
        status="Pending",
        proof_image_url=req.proof_image_url,
        date=now,
        created_at=now,
    )
    db.add(deposit)
    # The same UTR noted by staff from the bank statement
    entry = db.query(UTREntry).filter(UTREntry.utr_number == utr, UTREntry.status == "PENDING").first()
    if entry:
        entry.status = "MATCHED"
    db.commit()
    db.refresh(deposit)
    return deposit_row(deposit)


# ---- Withdrawals ---------------------------------------------------------

@router.get("/withdraw-accounts", response_model=List[WithdrawAccountRow])
def my_withdraw_accounts(user: User = Depends(get_player), db: Session = Depends(get_db)):
    return db.query(WithdrawAccount).filter(WithdrawAccount.user_id == user.id).order_by(WithdrawAccount.id).all()


@router.post("/withdraw-accounts", response_model=WithdrawAccountRow, status_code=status.HTTP_201_CREATED)
def add_withdraw_account(req: WithdrawAccountCreate, user: User = Depends(real_player), db: Session = Depends(get_db)):
    saved = db.query(WithdrawAccount).filter(WithdrawAccount.user_id == user.id)
    if saved.count() >= MAX_WITHDRAW_ACCOUNTS:
        raise HTTPException(status_code=400, detail=f"You can save up to {MAX_WITHDRAW_ACCOUNTS} accounts. Please delete one first.")
    account_no = req.account_no.strip()
    if saved.filter(WithdrawAccount.account_no == account_no).first():
        raise HTTPException(status_code=400, detail="This account is already saved")
    account = WithdrawAccount(
        user_id=user.id,
        username=user.username,
        account_name=" ".join(req.account_name.split()).upper(),
        account_no=account_no,
        ifsc_code=req.ifsc_code.strip().upper(),
        bank_name=" ".join(req.bank_name.split()),
    )
    db.add(account)
    db.commit()
    db.refresh(account)
    return account


@router.delete("/withdraw-accounts/{account_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_withdraw_account(account_id: int, user: User = Depends(get_player), db: Session = Depends(get_db)):
    account = db.query(WithdrawAccount).filter(WithdrawAccount.id == account_id, WithdrawAccount.user_id == user.id).first()
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    # Requests already made keep their own copy of the bank details
    db.delete(account)
    db.commit()


def withdrawal_row(w: Withdrawal) -> PlayerWithdrawalRow:
    return PlayerWithdrawalRow(
        id=w.id,
        withdrawal_id=w.withdrawal_id,
        amount=w.amount,
        status=w.status,
        account_name=w.account_name,
        account_no=w.account_no,
        bank_name=w.bank_name,
        reason=w.rejection_reason,
        date=w.date,
    )


@router.get("/withdrawals", response_model=List[PlayerWithdrawalRow])
def my_withdrawals(user: User = Depends(get_player), db: Session = Depends(get_db)):
    rows = _own(db.query(Withdrawal), Withdrawal, user).order_by(Withdrawal.date.desc(), Withdrawal.id.desc()).limit(HISTORY_ROWS)
    return [withdrawal_row(w) for w in rows]


@router.post("/withdrawals", response_model=PlayerWithdrawalRow, status_code=status.HTTP_201_CREATED)
def request_withdrawal(req: PlayerWithdrawalRequest, user: User = Depends(real_player), db: Session = Depends(get_db)):
    account = db.query(WithdrawAccount).filter(WithdrawAccount.id == req.account_id, WithdrawAccount.user_id == user.id).first()
    if not account:
        raise HTTPException(status_code=400, detail="Please pick one of your saved accounts")
    amount = round(req.amount, 2)
    if amount < MIN_WITHDRAWAL:
        raise HTTPException(status_code=400, detail=f"The minimum withdrawal is ₹{MIN_WITHDRAWAL:,.0f}")

    # Free balance: what open bets hold and what is already asked for stay put
    pending = _own(db.query(func.coalesce(func.sum(Withdrawal.amount), 0.0)), Withdrawal, user).filter(
        Withdrawal.status == "Pending"
    ).scalar()
    free = round((user.balance or 0.0) - user_exposure(db, user) - (pending or 0.0), 2)
    if amount > free:
        raise HTTPException(status_code=400, detail=f"You can withdraw up to ₹{max(free, 0):,.2f}")

    now = datetime.utcnow()
    withdrawal = Withdrawal(
        withdrawal_id=(db.query(func.max(Withdrawal.withdrawal_id)).scalar() or 17496012) + 1,
        site=user.site or "Mastan99",
        domain=user.domain or "mastan99.com",
        username=user.username,
        master=user.master or "MASTAN99M",
        added_by=user.username,
        account_name=account.account_name,
        account_no=account.account_no,
        ifsc_code=account.ifsc_code,
        bank_name=account.bank_name,
        amount=amount,
        type="Client",
        status="Pending",
        date=now,
        created_at=now,
    )
    db.add(withdrawal)
    dash = db.query(DashboardStat).first()
    if dash:
        dash.pending_withdrawals = (dash.pending_withdrawals or 0.0) + amount
        dash.pending_withdrawals_count = (dash.pending_withdrawals_count or 0) + 1
    db.commit()
    db.refresh(withdrawal)
    return withdrawal_row(withdrawal)

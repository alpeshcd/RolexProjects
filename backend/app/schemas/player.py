import re
from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator

from app.schemas.exchange import PanelPortal


class PlayerLoginRequest(BaseModel):
    host: str
    username: str
    password: str


class PlayerDemoLoginRequest(BaseModel):
    host: str


class PlayerAccount(BaseModel):
    id: int
    username: str
    full_name: Optional[str] = None
    balance: float
    exposure: float
    available: float
    master: Optional[str] = None
    is_demo: bool = False


class PlayerMe(BaseModel):
    account: PlayerAccount
    portal: PanelPortal


class PlayerLoginResponse(PlayerMe):
    access_token: str
    token_type: str = "bearer"


class PlayerPasswordChange(BaseModel):
    old_password: str
    new_password: str = Field(min_length=6, max_length=50)


class PlaceBetRequest(BaseModel):
    event_id: int
    market_type: Literal["match_odds", "bookmaker"]
    market_id: str = Field(max_length=50)
    selection: str = Field(max_length=100)
    side: Literal["back", "lay"]
    # Decimal odds; for Bookmaker the rate 45 is sent as 1.45
    odds: float = Field(gt=1)
    stake: int = Field(gt=0)


class BetRow(BaseModel):
    id: int
    client: str
    event_id: int
    event_name: str
    sport_name: Optional[str] = None
    market: str
    market_id: str
    market_name: str
    runner: str
    side: Literal["back", "lay"]
    rate: float
    run: Optional[float] = None
    stake: float
    pl: float
    liability: float
    status: str
    demo_odds: bool
    placed_at: datetime
    settled_at: Optional[datetime] = None


class PlaceBetResponse(BaseModel):
    bet: BetRow
    account: PlayerAccount


class PlayerStatementRow(BaseModel):
    id: int
    date: datetime
    type: Optional[str] = None
    description: Optional[str] = None
    credit: float
    debit: float
    balance: float


class PendingMarket(BaseModel):
    market_id: str
    market_type: str
    market_name: str
    event_id: int
    event_name: str
    sport_name: Optional[str] = None
    runners: list[str]
    bet_count: int
    total_stake: float
    book: dict[str, float]
    last_bet_at: datetime


class DeclareResult(BaseModel):
    market_id: str = Field(max_length=50)
    # A runner name, or "VOID" to cancel every bet on the market
    winner: str = Field(min_length=1, max_length=100)


class MarketResultRow(BaseModel):
    id: int
    market_id: str
    event_id: int
    event_name: str
    market_name: str
    winner: str
    bet_count: int
    declared_by: str
    declared_at: datetime

    class Config:
        from_attributes = True


# ---- Deposits and withdrawals requested from the player site ---------------

class DepositAccountRow(BaseModel):
    """An account the player can pay into: only what the player needs to pay."""
    id: int
    name: str
    type: str
    account_number: Optional[str] = None
    ifsc_code: Optional[str] = None
    bank_name: Optional[str] = None
    qr_code_url: Optional[str] = None
    min_amount: float
    max_amount: float


class PlayerDepositRequest(BaseModel):
    account_id: int
    amount: float = Field(gt=0)
    utr_number: str = Field(min_length=6, max_length=50)
    proof_image_url: Optional[str] = Field(None, max_length=255)


class PlayerDepositRow(BaseModel):
    id: int
    deposit_id: int
    utr_number: str
    amount: float
    status: str
    account_name: Optional[str] = None
    date: datetime


class WithdrawAccountCreate(BaseModel):
    account_name: str = Field(min_length=2, max_length=150)
    account_no: str = Field(max_length=30)
    ifsc_code: str = Field(max_length=11)
    bank_name: str = Field(min_length=2, max_length=100)

    @field_validator("account_no")
    @classmethod
    def account_digits(cls, v: str) -> str:
        v = v.strip()
        if not re.fullmatch(r"\d{6,30}", v):
            raise ValueError("Account number must be 6 to 30 digits")
        return v

    @field_validator("ifsc_code")
    @classmethod
    def ifsc_format(cls, v: str) -> str:
        v = v.strip().upper()
        if not re.fullmatch(r"[A-Z]{4}0[A-Z0-9]{6}", v):
            raise ValueError("IFSC code must be 11 characters, like SBIN0001234")
        return v


class WithdrawAccountRow(BaseModel):
    id: int
    account_name: str
    account_no: str
    ifsc_code: str
    bank_name: str

    class Config:
        from_attributes = True


class PlayerWithdrawalRequest(BaseModel):
    account_id: int
    amount: float = Field(gt=0)


class PlayerWithdrawalRow(BaseModel):
    id: int
    withdrawal_id: int
    amount: float
    status: str
    account_name: Optional[str] = None
    account_no: Optional[str] = None
    bank_name: Optional[str] = None
    reason: Optional[str] = None
    date: datetime

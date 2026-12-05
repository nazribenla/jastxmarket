"""Domain models for JASTX Dual-Ledger (Platform Custody + Wallet Delegation) & Unified OMS."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import Enum


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class FundingMode(str, Enum):
    PLATFORM_CUSTODY = "PLATFORM_CUSTODY"
    WALLET_DELEGATED = "WALLET_DELEGATED"


class DelegationStatus(str, Enum):
    NONE = "NONE"
    PENDING = "PENDING"
    ACTIVE = "ACTIVE"
    REVOKED = "REVOKED"


class AssetClass(str, Enum):
    US_EQUITY = "US_EQUITY"
    CRYPTO_PERP = "CRYPTO_PERP"


class ExecutionVenue(str, Enum):
    IBKR = "IBKR"
    BINANCE_FUTURES = "BINANCE_FUTURES"
    BYBIT_FUTURES = "BYBIT_FUTURES"
    OKX_FUTURES = "OKX_FUTURES"


class DepositStatus(str, Enum):
    PENDING = "PENDING"
    CONFIRMED = "CONFIRMED"
    FAILED = "FAILED"


class LedgerEntryType(str, Enum):
    DEPOSIT = "DEPOSIT"
    WITHDRAWAL = "WITHDRAWAL"
    MARGIN_LOCK = "MARGIN_LOCK"
    MARGIN_RELEASE = "MARGIN_RELEASE"
    REALIZED_PNL = "REALIZED_PNL"
    FEE = "FEE"


class OrderSide(str, Enum):
    BUY = "BUY"
    SELL = "SELL"


class OrderType(str, Enum):
    MARKET = "MARKET"
    LIMIT = "LIMIT"


class OrderStatus(str, Enum):
    NEW = "NEW"
    SUBMITTED = "SUBMITTED"
    FILLED = "FILLED"
    PARTIALLY_FILLED = "PARTIALLY_FILLED"
    CANCELED = "CANCELED"
    REJECTED = "REJECTED"


class PositionSide(str, Enum):
    LONG = "LONG"
    SHORT = "SHORT"


@dataclass
class Account:
    account_id: str
    user_id: str
    funding_mode: FundingMode
    currency: str = "USD"
    available_balance: float = 0.0
    frozen_margin: float = 0.0
    ai_used_margin: float = 0.0
    wallet_address: str | None = None
    wallet_chain_id: int | None = None
    delegation_status: DelegationStatus = DelegationStatus.NONE
    delegation_max_notional: float = 0.0
    delegation_expires_at: str | None = None
    created_at: str = field(default_factory=utc_now_iso)
    updated_at: str = field(default_factory=utc_now_iso)


@dataclass
class DepositRecord:
    deposit_id: str
    account_id: str
    user_id: str
    asset: str
    network: str
    tx_hash: str | None
    amount: float
    status: DepositStatus
    created_at: str
    confirmed_at: str | None = None


@dataclass
class LedgerEntry:
    entry_id: str
    account_id: str
    entry_type: LedgerEntryType
    amount: float
    balance_after: float
    frozen_after: float
    reference_id: str
    note: str
    created_at: str


@dataclass
class OrderRecord:
    order_id: str
    client_order_id: str
    account_id: str
    user_id: str
    funding_mode: FundingMode
    asset_class: AssetClass
    venue: ExecutionVenue
    symbol: str
    side: OrderSide
    order_type: OrderType
    quantity: float
    price: float | None
    leverage: float
    notional_usd: float
    required_margin: float
    status: OrderStatus
    filled_qty: float = 0.0
    avg_fill_price: float = 0.0
    venue_order_id: str | None = None
    is_ai_order: bool = False
    strategy_id: str | None = None
    reduce_only: bool = False
    reject_reason: str | None = None
    created_at: str = field(default_factory=utc_now_iso)
    updated_at: str = field(default_factory=utc_now_iso)


@dataclass
class PositionRecord:
    position_id: str
    account_id: str
    asset_class: AssetClass
    venue: ExecutionVenue
    symbol: str
    side: PositionSide
    quantity: float
    avg_entry_price: float
    leverage: float
    margin_used: float
    realized_pnl: float = 0.0
    updated_at: str = field(default_factory=utc_now_iso)


@dataclass
class AiBotPolicy:
    account_id: str
    enabled: bool = False
    max_single_order_usd: float = 5_000.0
    max_total_exposure_usd: float = 20_000.0
    max_daily_loss_usd: float = 1_000.0
    allowed_asset_classes: list[str] = field(
        default_factory=lambda: [AssetClass.US_EQUITY.value, AssetClass.CRYPTO_PERP.value]
    )
    allowed_symbols: list[str] = field(default_factory=list)
    kill_switch_triggered: bool = False
    updated_at: str = field(default_factory=utc_now_iso)

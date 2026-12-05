"""SQLite-backed ACID Dual-Ledger Store (Platform Custody + Wallet Delegation)."""

from __future__ import annotations

import json
import sqlite3
import threading
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Iterator

from jastx.ledger.models import (
    Account,
    AiBotPolicy,
    AssetClass,
    DelegationStatus,
    DepositRecord,
    DepositStatus,
    ExecutionVenue,
    FundingMode,
    LedgerEntry,
    LedgerEntryType,
    OrderRecord,
    OrderSide,
    OrderStatus,
    OrderType,
    PositionRecord,
    PositionSide,
    utc_now_iso,
)


def _round_money(val: float) -> float:
    return round(float(val), 6)


def _gen_id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:16]}"


class DualLedgerStore:
    """Thread-safe transactional store for dual-mode accounts, deposits, orders, and positions."""

    def __init__(self, db_path: str | Path) -> None:
        self.db_path = Path(db_path)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._lock = threading.RLock()
        self._init_schema()

    @contextmanager
    def _tx(self) -> Iterator[sqlite3.Connection]:
        with self._lock:
            conn = sqlite3.connect(str(self.db_path), timeout=30.0, isolation_level=None)
            conn.row_factory = sqlite3.Row
            try:
                conn.execute("PRAGMA journal_mode=WAL;")
                conn.execute("PRAGMA foreign_keys=ON;")
                conn.execute("BEGIN IMMEDIATE;")
                yield conn
                if conn.in_transaction:
                    conn.execute("COMMIT;")
            except Exception:
                if conn.in_transaction:
                    conn.execute("ROLLBACK;")
                raise
            finally:
                conn.close()

    def _init_schema(self) -> None:
        with self._lock:
            conn = sqlite3.connect(str(self.db_path), timeout=30.0)
            try:
                conn.execute("PRAGMA journal_mode=WAL;")
                conn.execute("PRAGMA foreign_keys=ON;")
                conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS accounts (
                    account_id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL,
                    funding_mode TEXT NOT NULL,
                    currency TEXT NOT NULL DEFAULT 'USD',
                    available_balance REAL NOT NULL DEFAULT 0.0,
                    frozen_margin REAL NOT NULL DEFAULT 0.0,
                    ai_used_margin REAL NOT NULL DEFAULT 0.0,
                    wallet_address TEXT,
                    wallet_chain_id INTEGER,
                    delegation_status TEXT NOT NULL DEFAULT 'NONE',
                    delegation_max_notional REAL NOT NULL DEFAULT 0.0,
                    delegation_expires_at TEXT,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_accounts_user ON accounts(user_id);

                CREATE TABLE IF NOT EXISTS deposits (
                    deposit_id TEXT PRIMARY KEY,
                    account_id TEXT NOT NULL REFERENCES accounts(account_id),
                    user_id TEXT NOT NULL,
                    asset TEXT NOT NULL,
                    network TEXT NOT NULL,
                    tx_hash TEXT,
                    amount REAL NOT NULL,
                    status TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    confirmed_at TEXT
                );
                CREATE INDEX IF NOT EXISTS idx_deposits_account ON deposits(account_id);

                CREATE TABLE IF NOT EXISTS ledger_entries (
                    entry_id TEXT PRIMARY KEY,
                    account_id TEXT NOT NULL REFERENCES accounts(account_id),
                    entry_type TEXT NOT NULL,
                    amount REAL NOT NULL,
                    balance_after REAL NOT NULL,
                    frozen_after REAL NOT NULL,
                    reference_id TEXT NOT NULL,
                    note TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_ledger_account_created
                    ON ledger_entries(account_id, created_at DESC);

                CREATE TABLE IF NOT EXISTS orders (
                    order_id TEXT PRIMARY KEY,
                    client_order_id TEXT NOT NULL UNIQUE,
                    account_id TEXT NOT NULL REFERENCES accounts(account_id),
                    user_id TEXT NOT NULL,
                    funding_mode TEXT NOT NULL,
                    asset_class TEXT NOT NULL,
                    venue TEXT NOT NULL,
                    symbol TEXT NOT NULL,
                    side TEXT NOT NULL,
                    order_type TEXT NOT NULL,
                    quantity REAL NOT NULL,
                    price REAL,
                    leverage REAL NOT NULL DEFAULT 1.0,
                    notional_usd REAL NOT NULL,
                    required_margin REAL NOT NULL,
                    status TEXT NOT NULL,
                    filled_qty REAL NOT NULL DEFAULT 0.0,
                    avg_fill_price REAL NOT NULL DEFAULT 0.0,
                    venue_order_id TEXT,
                    is_ai_order INTEGER NOT NULL DEFAULT 0,
                    strategy_id TEXT,
                    reduce_only INTEGER NOT NULL DEFAULT 0,
                    reject_reason TEXT,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_orders_account_created
                    ON orders(account_id, created_at DESC);

                CREATE TABLE IF NOT EXISTS positions (
                    position_id TEXT PRIMARY KEY,
                    account_id TEXT NOT NULL REFERENCES accounts(account_id),
                    asset_class TEXT NOT NULL,
                    venue TEXT NOT NULL,
                    symbol TEXT NOT NULL,
                    side TEXT NOT NULL,
                    quantity REAL NOT NULL,
                    avg_entry_price REAL NOT NULL,
                    leverage REAL NOT NULL DEFAULT 1.0,
                    margin_used REAL NOT NULL DEFAULT 0.0,
                    realized_pnl REAL NOT NULL DEFAULT 0.0,
                    updated_at TEXT NOT NULL,
                    UNIQUE(account_id, venue, symbol)
                );
                CREATE INDEX IF NOT EXISTS idx_positions_account ON positions(account_id);

                CREATE TABLE IF NOT EXISTS ai_bot_policies (
                    account_id TEXT PRIMARY KEY REFERENCES accounts(account_id),
                    enabled INTEGER NOT NULL DEFAULT 0,
                    max_single_order_usd REAL NOT NULL DEFAULT 5000.0,
                    max_total_exposure_usd REAL NOT NULL DEFAULT 20000.0,
                    max_daily_loss_usd REAL NOT NULL DEFAULT 1000.0,
                    allowed_asset_classes TEXT NOT NULL,
                    allowed_symbols TEXT NOT NULL,
                    kill_switch_triggered INTEGER NOT NULL DEFAULT 0,
                    updated_at TEXT NOT NULL
                );
                """
                )
            finally:
                conn.close()

    # ------------------------------------------------------------------
    # Row mappers
    # ------------------------------------------------------------------
    @staticmethod
    def _row_to_account(row: sqlite3.Row) -> Account:
        return Account(
            account_id=row["account_id"],
            user_id=row["user_id"],
            funding_mode=FundingMode(row["funding_mode"]),
            currency=row["currency"],
            available_balance=float(row["available_balance"]),
            frozen_margin=float(row["frozen_margin"]),
            ai_used_margin=float(row["ai_used_margin"]),
            wallet_address=row["wallet_address"],
            wallet_chain_id=row["wallet_chain_id"],
            delegation_status=DelegationStatus(row["delegation_status"]),
            delegation_max_notional=float(row["delegation_max_notional"]),
            delegation_expires_at=row["delegation_expires_at"],
            created_at=row["created_at"],
            updated_at=row["updated_at"],
        )

    @staticmethod
    def _row_to_deposit(row: sqlite3.Row) -> DepositRecord:
        return DepositRecord(
            deposit_id=row["deposit_id"],
            account_id=row["account_id"],
            user_id=row["user_id"],
            asset=row["asset"],
            network=row["network"],
            tx_hash=row["tx_hash"],
            amount=float(row["amount"]),
            status=DepositStatus(row["status"]),
            created_at=row["created_at"],
            confirmed_at=row["confirmed_at"],
        )

    @staticmethod
    def _row_to_ledger_entry(row: sqlite3.Row) -> LedgerEntry:
        return LedgerEntry(
            entry_id=row["entry_id"],
            account_id=row["account_id"],
            entry_type=LedgerEntryType(row["entry_type"]),
            amount=float(row["amount"]),
            balance_after=float(row["balance_after"]),
            frozen_after=float(row["frozen_after"]),
            reference_id=row["reference_id"],
            note=row["note"],
            created_at=row["created_at"],
        )

    @staticmethod
    def _row_to_order(row: sqlite3.Row) -> OrderRecord:
        return OrderRecord(
            order_id=row["order_id"],
            client_order_id=row["client_order_id"],
            account_id=row["account_id"],
            user_id=row["user_id"],
            funding_mode=FundingMode(row["funding_mode"]),
            asset_class=AssetClass(row["asset_class"]),
            venue=ExecutionVenue(row["venue"]),
            symbol=row["symbol"],
            side=OrderSide(row["side"]),
            order_type=OrderType(row["order_type"]),
            quantity=float(row["quantity"]),
            price=float(row["price"]) if row["price"] is not None else None,
            leverage=float(row["leverage"]),
            notional_usd=float(row["notional_usd"]),
            required_margin=float(row["required_margin"]),
            status=OrderStatus(row["status"]),
            filled_qty=float(row["filled_qty"]),
            avg_fill_price=float(row["avg_fill_price"]),
            venue_order_id=row["venue_order_id"],
            is_ai_order=bool(row["is_ai_order"]),
            strategy_id=row["strategy_id"],
            reduce_only=bool(row["reduce_only"]),
            reject_reason=row["reject_reason"],
            created_at=row["created_at"],
            updated_at=row["updated_at"],
        )

    @staticmethod
    def _row_to_position(row: sqlite3.Row) -> PositionRecord:
        return PositionRecord(
            position_id=row["position_id"],
            account_id=row["account_id"],
            asset_class=AssetClass(row["asset_class"]),
            venue=ExecutionVenue(row["venue"]),
            symbol=row["symbol"],
            side=PositionSide(row["side"]),
            quantity=float(row["quantity"]),
            avg_entry_price=float(row["avg_entry_price"]),
            leverage=float(row["leverage"]),
            margin_used=float(row["margin_used"]),
            realized_pnl=float(row["realized_pnl"]),
            updated_at=row["updated_at"],
        )

    @staticmethod
    def _row_to_ai_policy(row: sqlite3.Row) -> AiBotPolicy:
        return AiBotPolicy(
            account_id=row["account_id"],
            enabled=bool(row["enabled"]),
            max_single_order_usd=float(row["max_single_order_usd"]),
            max_total_exposure_usd=float(row["max_total_exposure_usd"]),
            max_daily_loss_usd=float(row["max_daily_loss_usd"]),
            allowed_asset_classes=json.loads(row["allowed_asset_classes"]),
            allowed_symbols=json.loads(row["allowed_symbols"]),
            kill_switch_triggered=bool(row["kill_switch_triggered"]),
            updated_at=row["updated_at"],
        )

    def _append_ledger_entry(
        self,
        conn: sqlite3.Connection,
        account_id: str,
        entry_type: LedgerEntryType,
        amount: float,
        balance_after: float,
        frozen_after: float,
        reference_id: str,
        note: str,
    ) -> LedgerEntry:
        entry = LedgerEntry(
            entry_id=_gen_id("ldg"),
            account_id=account_id,
            entry_type=entry_type,
            amount=_round_money(amount),
            balance_after=_round_money(balance_after),
            frozen_after=_round_money(frozen_after),
            reference_id=reference_id,
            note=note,
            created_at=utc_now_iso(),
        )
        conn.execute(
            """
            INSERT INTO ledger_entries (
                entry_id, account_id, entry_type, amount, balance_after,
                frozen_after, reference_id, note, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                entry.entry_id,
                entry.account_id,
                entry.entry_type.value,
                entry.amount,
                entry.balance_after,
                entry.frozen_after,
                entry.reference_id,
                entry.note,
                entry.created_at,
            ),
        )
        return entry

    # ------------------------------------------------------------------
    # Accounts (Platform Custody & Wallet Delegation)
    # ------------------------------------------------------------------
    def get_or_create_custody_account(self, user_id: str, currency: str = "USD") -> Account:
        uid = user_id.strip()
        if not uid:
            raise ValueError("user_id cannot be empty.")
        curr = currency.strip().upper()
        now = utc_now_iso()
        with self._tx() as conn:
            row = conn.execute(
                """
                SELECT * FROM accounts
                WHERE user_id = ? AND funding_mode = ? AND currency = ?
                """,
                (uid, FundingMode.PLATFORM_CUSTODY.value, curr),
            ).fetchone()
            if row:
                return self._row_to_account(row)

            account_id = _gen_id("acc_cus")
            conn.execute(
                """
                INSERT INTO accounts (
                    account_id, user_id, funding_mode, currency,
                    available_balance, frozen_margin, ai_used_margin,
                    delegation_status, delegation_max_notional,
                    created_at, updated_at
                ) VALUES (?, ?, ?, ?, 0.0, 0.0, 0.0, ?, 0.0, ?, ?)
                """,
                (
                    account_id,
                    uid,
                    FundingMode.PLATFORM_CUSTODY.value,
                    curr,
                    DelegationStatus.NONE.value,
                    now,
                    now,
                ),
            )
            self._ensure_default_ai_policy(conn, account_id, now)
            created = conn.execute("SELECT * FROM accounts WHERE account_id = ?", (account_id,)).fetchone()
            return self._row_to_account(created)

    def bind_wallet_account(
        self,
        user_id: str,
        wallet_address: str,
        chain_id: int,
        delegation_max_notional: float,
        delegation_expires_at: str | None = None,
    ) -> Account:
        uid = user_id.strip()
        addr = wallet_address.strip().lower()
        if not uid:
            raise ValueError("user_id cannot be empty.")
        if not addr.startswith("0x") or len(addr) != 42:
            raise ValueError("wallet_address must be a valid 42-character EVM 0x address.")
        if delegation_max_notional <= 0:
            raise ValueError("delegation_max_notional must be positive.")

        now = utc_now_iso()
        with self._tx() as conn:
            row = conn.execute(
                """
                SELECT * FROM accounts
                WHERE user_id = ? AND funding_mode = ? AND wallet_address = ?
                """,
                (uid, FundingMode.WALLET_DELEGATED.value, addr),
            ).fetchone()

            if row:
                conn.execute(
                    """
                    UPDATE accounts
                    SET wallet_chain_id = ?,
                        delegation_status = ?,
                        delegation_max_notional = ?,
                        delegation_expires_at = ?,
                        updated_at = ?
                    WHERE account_id = ?
                    """,
                    (
                        chain_id,
                        DelegationStatus.ACTIVE.value,
                        _round_money(delegation_max_notional),
                        delegation_expires_at,
                        now,
                        row["account_id"],
                    ),
                )
                updated = conn.execute(
                    "SELECT * FROM accounts WHERE account_id = ?", (row["account_id"],)
                ).fetchone()
                return self._row_to_account(updated)

            account_id = _gen_id("acc_wlt")
            conn.execute(
                """
                INSERT INTO accounts (
                    account_id, user_id, funding_mode, currency,
                    available_balance, frozen_margin, ai_used_margin,
                    wallet_address, wallet_chain_id, delegation_status,
                    delegation_max_notional, delegation_expires_at,
                    created_at, updated_at
                ) VALUES (?, ?, ?, 'USD', 0.0, 0.0, 0.0, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    account_id,
                    uid,
                    FundingMode.WALLET_DELEGATED.value,
                    addr,
                    chain_id,
                    DelegationStatus.ACTIVE.value,
                    _round_money(delegation_max_notional),
                    delegation_expires_at,
                    now,
                    now,
                ),
            )
            self._ensure_default_ai_policy(conn, account_id, now)
            created = conn.execute("SELECT * FROM accounts WHERE account_id = ?", (account_id,)).fetchone()
            return self._row_to_account(created)

    def revoke_wallet_delegation(self, account_id: str) -> Account:
        now = utc_now_iso()
        with self._tx() as conn:
            row = conn.execute("SELECT * FROM accounts WHERE account_id = ?", (account_id,)).fetchone()
            if not row:
                raise KeyError(f"Account not found: {account_id}")
            if row["funding_mode"] != FundingMode.WALLET_DELEGATED.value:
                raise ValueError("Only WALLET_DELEGATED accounts can revoke delegation.")
            conn.execute(
                """
                UPDATE accounts
                SET delegation_status = ?, updated_at = ?
                WHERE account_id = ?
                """,
                (DelegationStatus.REVOKED.value, now, account_id),
            )
            updated = conn.execute("SELECT * FROM accounts WHERE account_id = ?", (account_id,)).fetchone()
            return self._row_to_account(updated)

    def get_account(self, account_id: str) -> Account:
        with self._tx() as conn:
            row = conn.execute("SELECT * FROM accounts WHERE account_id = ?", (account_id,)).fetchone()
            if not row:
                raise KeyError(f"Account not found: {account_id}")
            return self._row_to_account(row)

    def list_user_accounts(self, user_id: str) -> list[Account]:
        with self._tx() as conn:
            rows = conn.execute(
                "SELECT * FROM accounts WHERE user_id = ? ORDER BY created_at ASC",
                (user_id.strip(),),
            ).fetchall()
            return [self._row_to_account(r) for r in rows]

    # ------------------------------------------------------------------
    # Platform Custody Deposits & Withdrawals
    # ------------------------------------------------------------------
    def create_deposit(
        self,
        account_id: str,
        amount: float,
        asset: str = "USDC",
        network: str = "ARB",
        tx_hash: str | None = None,
    ) -> DepositRecord:
        if amount <= 0:
            raise ValueError("Deposit amount must be positive.")
        now = utc_now_iso()
        with self._tx() as conn:
            acc = conn.execute("SELECT * FROM accounts WHERE account_id = ?", (account_id,)).fetchone()
            if not acc:
                raise KeyError(f"Account not found: {account_id}")
            if acc["funding_mode"] != FundingMode.PLATFORM_CUSTODY.value:
                raise ValueError("Deposits are only supported for PLATFORM_CUSTODY accounts.")

            deposit_id = _gen_id("dep")
            conn.execute(
                """
                INSERT INTO deposits (
                    deposit_id, account_id, user_id, asset, network,
                    tx_hash, amount, status, created_at, confirmed_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)
                """,
                (
                    deposit_id,
                    account_id,
                    acc["user_id"],
                    asset.strip().upper(),
                    network.strip().upper(),
                    tx_hash.strip() if tx_hash else None,
                    _round_money(amount),
                    DepositStatus.PENDING.value,
                    now,
                ),
            )
            row = conn.execute("SELECT * FROM deposits WHERE deposit_id = ?", (deposit_id,)).fetchone()
            return self._row_to_deposit(row)

    def find_deposit_by_tx_hash(self, account_id: str, tx_hash: str) -> DepositRecord | None:
        with self._tx() as conn:
            row = conn.execute(
                "SELECT * FROM deposits WHERE account_id = ? AND tx_hash = ? ORDER BY created_at DESC LIMIT 1",
                (account_id, tx_hash.strip()),
            ).fetchone()
            return self._row_to_deposit(row) if row else None

    def confirm_deposit(self, deposit_id: str) -> tuple[DepositRecord, Account]:
        now = utc_now_iso()
        with self._tx() as conn:
            dep_row = conn.execute("SELECT * FROM deposits WHERE deposit_id = ?", (deposit_id,)).fetchone()
            if not dep_row:
                raise KeyError(f"Deposit not found: {deposit_id}")

            acc_row = conn.execute(
                "SELECT * FROM accounts WHERE account_id = ?", (dep_row["account_id"],)
            ).fetchone()
            if not acc_row:
                raise KeyError(f"Account not found: {dep_row['account_id']}")

            # Idempotent if already confirmed
            if dep_row["status"] == DepositStatus.CONFIRMED.value:
                return self._row_to_deposit(dep_row), self._row_to_account(acc_row)
            if dep_row["status"] != DepositStatus.PENDING.value:
                raise ValueError(f"Deposit {deposit_id} cannot be confirmed from status {dep_row['status']}.")

            new_balance = _round_money(float(acc_row["available_balance"]) + float(dep_row["amount"]))
            frozen = float(acc_row["frozen_margin"])

            conn.execute(
                "UPDATE deposits SET status = ?, confirmed_at = ? WHERE deposit_id = ?",
                (DepositStatus.CONFIRMED.value, now, deposit_id),
            )
            conn.execute(
                "UPDATE accounts SET available_balance = ?, updated_at = ? WHERE account_id = ?",
                (new_balance, now, dep_row["account_id"]),
            )
            self._append_ledger_entry(
                conn=conn,
                account_id=dep_row["account_id"],
                entry_type=LedgerEntryType.DEPOSIT,
                amount=float(dep_row["amount"]),
                balance_after=new_balance,
                frozen_after=frozen,
                reference_id=deposit_id,
                note=f"Confirmed {dep_row['asset']} deposit via {dep_row['network']}",
            )
            updated_dep = conn.execute("SELECT * FROM deposits WHERE deposit_id = ?", (deposit_id,)).fetchone()
            updated_acc = conn.execute(
                "SELECT * FROM accounts WHERE account_id = ?", (dep_row["account_id"],)
            ).fetchone()
            return self._row_to_deposit(updated_dep), self._row_to_account(updated_acc)

    def withdraw(self, account_id: str, amount: float, destination: str) -> tuple[LedgerEntry, Account]:
        if amount <= 0:
            raise ValueError("Withdrawal amount must be positive.")
        dest = destination.strip()
        if not dest:
            raise ValueError("Withdrawal destination is required.")
        now = utc_now_iso()
        with self._tx() as conn:
            acc = conn.execute("SELECT * FROM accounts WHERE account_id = ?", (account_id,)).fetchone()
            if not acc:
                raise KeyError(f"Account not found: {account_id}")
            if acc["funding_mode"] != FundingMode.PLATFORM_CUSTODY.value:
                raise ValueError("Withdrawals are only supported for PLATFORM_CUSTODY accounts.")

            avail = float(acc["available_balance"])
            if avail < amount:
                raise ValueError(
                    f"Insufficient available balance: requested {amount:.2f}, available {avail:.2f}."
                )

            new_balance = _round_money(avail - amount)
            frozen = float(acc["frozen_margin"])
            ref_id = _gen_id("wdr")

            conn.execute(
                "UPDATE accounts SET available_balance = ?, updated_at = ? WHERE account_id = ?",
                (new_balance, now, account_id),
            )
            entry = self._append_ledger_entry(
                conn=conn,
                account_id=account_id,
                entry_type=LedgerEntryType.WITHDRAWAL,
                amount=-amount,
                balance_after=new_balance,
                frozen_after=frozen,
                reference_id=ref_id,
                note=f"Withdrawal to {dest}",
            )
            updated_acc = conn.execute("SELECT * FROM accounts WHERE account_id = ?", (account_id,)).fetchone()
            return entry, self._row_to_account(updated_acc)

    def list_ledger_entries(self, account_id: str, limit: int = 100) -> list[LedgerEntry]:
        with self._tx() as conn:
            rows = conn.execute(
                """
                SELECT * FROM ledger_entries
                WHERE account_id = ?
                ORDER BY created_at DESC
                LIMIT ?
                """,
                (account_id, limit),
            ).fetchall()
            return [self._row_to_ledger_entry(r) for r in rows]

    # ------------------------------------------------------------------
    # Margin Lock / Release & Settlement
    # ------------------------------------------------------------------
    def lock_margin(
        self,
        account_id: str,
        margin_amount: float,
        reference_id: str,
        is_ai_order: bool = False,
        note: str = "Order margin lock",
    ) -> Account:
        if margin_amount <= 0:
            return self.get_account(account_id)
        now = utc_now_iso()
        with self._tx() as conn:
            acc = conn.execute("SELECT * FROM accounts WHERE account_id = ?", (account_id,)).fetchone()
            if not acc:
                raise KeyError(f"Account not found: {account_id}")
            if acc["funding_mode"] != FundingMode.PLATFORM_CUSTODY.value:
                return self._row_to_account(acc)

            avail = float(acc["available_balance"])
            if avail < margin_amount:
                raise ValueError(
                    f"Insufficient available margin: required {margin_amount:.2f}, available {avail:.2f}."
                )

            new_avail = _round_money(avail - margin_amount)
            new_frozen = _round_money(float(acc["frozen_margin"]) + margin_amount)
            new_ai_used = _round_money(
                float(acc["ai_used_margin"]) + (margin_amount if is_ai_order else 0.0)
            )
            conn.execute(
                """
                UPDATE accounts
                SET available_balance = ?, frozen_margin = ?, ai_used_margin = ?, updated_at = ?
                WHERE account_id = ?
                """,
                (new_avail, new_frozen, new_ai_used, now, account_id),
            )
            self._append_ledger_entry(
                conn=conn,
                account_id=account_id,
                entry_type=LedgerEntryType.MARGIN_LOCK,
                amount=-margin_amount,
                balance_after=new_avail,
                frozen_after=new_frozen,
                reference_id=reference_id,
                note=note,
            )
            updated = conn.execute("SELECT * FROM accounts WHERE account_id = ?", (account_id,)).fetchone()
            return self._row_to_account(updated)

    def release_margin(
        self,
        account_id: str,
        margin_amount: float,
        reference_id: str,
        realized_pnl: float = 0.0,
        fee: float = 0.0,
        is_ai_order: bool = False,
        note: str = "Margin release",
    ) -> Account:
        now = utc_now_iso()
        with self._tx() as conn:
            acc = conn.execute("SELECT * FROM accounts WHERE account_id = ?", (account_id,)).fetchone()
            if not acc:
                raise KeyError(f"Account not found: {account_id}")
            if acc["funding_mode"] != FundingMode.PLATFORM_CUSTODY.value:
                return self._row_to_account(acc)

            release_amt = min(float(acc["frozen_margin"]), max(0.0, float(margin_amount)))
            new_frozen = _round_money(float(acc["frozen_margin"]) - release_amt)
            new_avail = _round_money(float(acc["available_balance"]) + release_amt)
            new_ai_used = _round_money(
                max(0.0, float(acc["ai_used_margin"]) - (release_amt if is_ai_order else 0.0))
            )

            if release_amt > 0:
                self._append_ledger_entry(
                    conn=conn,
                    account_id=account_id,
                    entry_type=LedgerEntryType.MARGIN_RELEASE,
                    amount=release_amt,
                    balance_after=new_avail,
                    frozen_after=new_frozen,
                    reference_id=reference_id,
                    note=note,
                )

            if abs(realized_pnl) > 1e-9:
                new_avail = _round_money(new_avail + realized_pnl)
                self._append_ledger_entry(
                    conn=conn,
                    account_id=account_id,
                    entry_type=LedgerEntryType.REALIZED_PNL,
                    amount=realized_pnl,
                    balance_after=new_avail,
                    frozen_after=new_frozen,
                    reference_id=reference_id,
                    note=f"Realized PnL for {reference_id}",
                )

            if fee > 0:
                new_avail = _round_money(new_avail - fee)
                self._append_ledger_entry(
                    conn=conn,
                    account_id=account_id,
                    entry_type=LedgerEntryType.FEE,
                    amount=-fee,
                    balance_after=new_avail,
                    frozen_after=new_frozen,
                    reference_id=reference_id,
                    note=f"Execution fee for {reference_id}",
                )

            conn.execute(
                """
                UPDATE accounts
                SET available_balance = ?, frozen_margin = ?, ai_used_margin = ?, updated_at = ?
                WHERE account_id = ?
                """,
                (new_avail, new_frozen, new_ai_used, now, account_id),
            )
            updated = conn.execute("SELECT * FROM accounts WHERE account_id = ?", (account_id,)).fetchone()
            return self._row_to_account(updated)

    # ------------------------------------------------------------------
    # Orders & Positions
    # ------------------------------------------------------------------
    def save_order(self, order: OrderRecord) -> OrderRecord:
        with self._tx() as conn:
            conn.execute(
                """
                INSERT INTO orders (
                    order_id, client_order_id, account_id, user_id, funding_mode,
                    asset_class, venue, symbol, side, order_type, quantity, price,
                    leverage, notional_usd, required_margin, status, filled_qty,
                    avg_fill_price, venue_order_id, is_ai_order, strategy_id,
                    reduce_only, reject_reason, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    order.order_id,
                    order.client_order_id,
                    order.account_id,
                    order.user_id,
                    order.funding_mode.value,
                    order.asset_class.value,
                    order.venue.value,
                    order.symbol,
                    order.side.value,
                    order.order_type.value,
                    order.quantity,
                    order.price,
                    order.leverage,
                    order.notional_usd,
                    order.required_margin,
                    order.status.value,
                    order.filled_qty,
                    order.avg_fill_price,
                    order.venue_order_id,
                    int(order.is_ai_order),
                    order.strategy_id,
                    int(order.reduce_only),
                    order.reject_reason,
                    order.created_at,
                    order.updated_at,
                ),
            )
        return order

    def update_order(self, order: OrderRecord) -> OrderRecord:
        order.updated_at = utc_now_iso()
        with self._tx() as conn:
            conn.execute(
                """
                UPDATE orders
                SET status = ?, filled_qty = ?, avg_fill_price = ?,
                    venue_order_id = ?, reject_reason = ?, updated_at = ?
                WHERE order_id = ?
                """,
                (
                    order.status.value,
                    order.filled_qty,
                    order.avg_fill_price,
                    order.venue_order_id,
                    order.reject_reason,
                    order.updated_at,
                    order.order_id,
                ),
            )
        return order

    def get_order(self, order_id: str) -> OrderRecord:
        with self._tx() as conn:
            row = conn.execute("SELECT * FROM orders WHERE order_id = ?", (order_id,)).fetchone()
            if not row:
                raise KeyError(f"Order not found: {order_id}")
            return self._row_to_order(row)

    def list_orders(self, account_id: str, limit: int = 100) -> list[OrderRecord]:
        with self._tx() as conn:
            rows = conn.execute(
                "SELECT * FROM orders WHERE account_id = ? ORDER BY created_at DESC LIMIT ?",
                (account_id, limit),
            ).fetchall()
            return [self._row_to_order(r) for r in rows]

    def get_position(self, account_id: str, venue: ExecutionVenue, symbol: str) -> PositionRecord | None:
        with self._tx() as conn:
            row = conn.execute(
                "SELECT * FROM positions WHERE account_id = ? AND venue = ? AND symbol = ?",
                (account_id, venue.value, symbol),
            ).fetchone()
            return self._row_to_position(row) if row else None

    def upsert_position(self, pos: PositionRecord) -> PositionRecord:
        pos.updated_at = utc_now_iso()
        with self._tx() as conn:
            if pos.quantity <= 1e-9:
                conn.execute(
                    "DELETE FROM positions WHERE account_id = ? AND venue = ? AND symbol = ?",
                    (pos.account_id, pos.venue.value, pos.symbol),
                )
                return pos

            conn.execute(
                """
                INSERT INTO positions (
                    position_id, account_id, asset_class, venue, symbol,
                    side, quantity, avg_entry_price, leverage, margin_used,
                    realized_pnl, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(account_id, venue, symbol) DO UPDATE SET
                    side = excluded.side,
                    quantity = excluded.quantity,
                    avg_entry_price = excluded.avg_entry_price,
                    leverage = excluded.leverage,
                    margin_used = excluded.margin_used,
                    realized_pnl = excluded.realized_pnl,
                    updated_at = excluded.updated_at
                """,
                (
                    pos.position_id,
                    pos.account_id,
                    pos.asset_class.value,
                    pos.venue.value,
                    pos.symbol,
                    pos.side.value,
                    pos.quantity,
                    pos.avg_entry_price,
                    pos.leverage,
                    pos.margin_used,
                    pos.realized_pnl,
                    pos.updated_at,
                ),
            )
        return pos

    def list_positions(self, account_id: str) -> list[PositionRecord]:
        with self._tx() as conn:
            rows = conn.execute(
                "SELECT * FROM positions WHERE account_id = ? AND quantity > 0 ORDER BY updated_at DESC",
                (account_id,),
            ).fetchall()
            return [self._row_to_position(r) for r in rows]

    # ------------------------------------------------------------------
    # AI Bot Policy & Daily PnL
    # ------------------------------------------------------------------
    def _ensure_default_ai_policy(self, conn: sqlite3.Connection, account_id: str, now: str) -> None:
        conn.execute(
            """
            INSERT OR IGNORE INTO ai_bot_policies (
                account_id, enabled, max_single_order_usd, max_total_exposure_usd,
                max_daily_loss_usd, allowed_asset_classes, allowed_symbols,
                kill_switch_triggered, updated_at
            ) VALUES (?, 0, 5000.0, 20000.0, 1000.0, ?, ?, 0, ?)
            """,
            (
                account_id,
                json.dumps([AssetClass.US_EQUITY.value, AssetClass.CRYPTO_PERP.value]),
                json.dumps([]),
                now,
            ),
        )

    def get_ai_policy(self, account_id: str) -> AiBotPolicy:
        with self._tx() as conn:
            row = conn.execute(
                "SELECT * FROM ai_bot_policies WHERE account_id = ?", (account_id,)
            ).fetchone()
            if not row:
                # Verify account exists first
                acc = conn.execute(
                    "SELECT account_id FROM accounts WHERE account_id = ?", (account_id,)
                ).fetchone()
                if not acc:
                    raise KeyError(f"Account not found: {account_id}")
                now = utc_now_iso()
                self._ensure_default_ai_policy(conn, account_id, now)
                row = conn.execute(
                    "SELECT * FROM ai_bot_policies WHERE account_id = ?", (account_id,)
                ).fetchone()
            return self._row_to_ai_policy(row)

    def upsert_ai_policy(self, policy: AiBotPolicy) -> AiBotPolicy:
        policy.updated_at = utc_now_iso()
        with self._tx() as conn:
            acc = conn.execute(
                "SELECT account_id FROM accounts WHERE account_id = ?", (policy.account_id,)
            ).fetchone()
            if not acc:
                raise KeyError(f"Account not found: {policy.account_id}")

            conn.execute(
                """
                INSERT INTO ai_bot_policies (
                    account_id, enabled, max_single_order_usd, max_total_exposure_usd,
                    max_daily_loss_usd, allowed_asset_classes, allowed_symbols,
                    kill_switch_triggered, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(account_id) DO UPDATE SET
                    enabled = excluded.enabled,
                    max_single_order_usd = excluded.max_single_order_usd,
                    max_total_exposure_usd = excluded.max_total_exposure_usd,
                    max_daily_loss_usd = excluded.max_daily_loss_usd,
                    allowed_asset_classes = excluded.allowed_asset_classes,
                    allowed_symbols = excluded.allowed_symbols,
                    kill_switch_triggered = excluded.kill_switch_triggered,
                    updated_at = excluded.updated_at
                """,
                (
                    policy.account_id,
                    int(policy.enabled),
                    _round_money(policy.max_single_order_usd),
                    _round_money(policy.max_total_exposure_usd),
                    _round_money(policy.max_daily_loss_usd),
                    json.dumps(policy.allowed_asset_classes),
                    json.dumps([s.strip().upper() for s in policy.allowed_symbols if s.strip()]),
                    int(policy.kill_switch_triggered),
                    policy.updated_at,
                ),
            )
            row = conn.execute(
                "SELECT * FROM ai_bot_policies WHERE account_id = ?", (policy.account_id,)
            ).fetchone()
            return self._row_to_ai_policy(row)

    def trigger_ai_kill_switch(self, account_id: str) -> AiBotPolicy:
        policy = self.get_ai_policy(account_id)
        policy.enabled = False
        policy.kill_switch_triggered = True
        return self.upsert_ai_policy(policy)

    def get_daily_realized_pnl(self, account_id: str) -> float:
        today_prefix = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        with self._tx() as conn:
            row = conn.execute(
                """
                SELECT COALESCE(SUM(amount), 0.0) AS total_pnl
                FROM ledger_entries
                WHERE account_id = ?
                  AND entry_type = ?
                  AND created_at LIKE ?
                """,
                (account_id, LedgerEntryType.REALIZED_PNL.value, f"{today_prefix}%"),
            ).fetchone()
            return _round_money(float(row["total_pnl"])) if row else 0.0

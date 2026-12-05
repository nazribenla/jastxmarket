"""Wallet EIP-712 / EIP-191 Delegation Auth & HMAC On-Chain Deposit Webhook Verification."""

from __future__ import annotations

import hashlib
import hmac
import re
import secrets
import threading
import time
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Any

from jastx.ledger.models import utc_now_iso

_HEX_SIG_RE = re.compile(r"^0x[0-9a-fA-F]{130}$")


@dataclass
class WalletChallenge:
    challenge_id: str
    user_id: str
    wallet_address: str
    chain_id: int
    delegation_max_notional: float
    nonce: str
    message: str
    typed_data: dict[str, Any]
    issued_at: str
    expires_at: str
    delegation_expires_at: str
    consumed: bool = False


class WalletAuthManager:
    """Manages single-use EIP-712 / EIP-191 delegation challenges with replay protection."""

    def __init__(self, paper_mode: bool = True, ttl_seconds: int = 300) -> None:
        self.paper_mode = paper_mode
        self.ttl_seconds = ttl_seconds
        self._lock = threading.RLock()
        self._challenges: dict[str, WalletChallenge] = {}

    def issue_challenge(
        self,
        user_id: str,
        wallet_address: str,
        chain_id: int,
        delegation_max_notional: float,
        delegation_duration_hours: int = 24,
    ) -> WalletChallenge:
        uid = user_id.strip()
        addr = wallet_address.strip().lower()
        if not uid:
            raise ValueError("user_id cannot be empty.")
        if not addr.startswith("0x") or len(addr) != 42:
            raise ValueError("wallet_address must be a valid 42-character EVM 0x address.")
        if delegation_max_notional <= 0:
            raise ValueError("delegation_max_notional must be positive.")

        now = datetime.now(timezone.utc)
        expires_at = (now + timedelta(seconds=self.ttl_seconds)).isoformat()
        delegation_expires_at = (now + timedelta(hours=max(1, min(delegation_duration_hours, 720)))).isoformat()
        nonce = secrets.token_hex(16)
        challenge_id = f"chg_{secrets.token_hex(10)}"

        typed_data = {
            "types": {
                "EIP712Domain": [
                    {"name": "name", "type": "string"},
                    {"name": "version", "type": "string"},
                    {"name": "chainId", "type": "uint256"},
                ],
                "DelegationAuth": [
                    {"name": "userId", "type": "string"},
                    {"name": "wallet", "type": "address"},
                    {"name": "maxNotionalUsd", "type": "string"},
                    {"name": "nonce", "type": "string"},
                    {"name": "expiresAt", "type": "string"},
                ],
            },
            "primaryType": "DelegationAuth",
            "domain": {
                "name": "JASTX Execution Delegation",
                "version": "1",
                "chainId": chain_id,
            },
            "message": {
                "userId": uid,
                "wallet": addr,
                "maxNotionalUsd": f"{delegation_max_notional:.2f}",
                "nonce": nonce,
                "expiresAt": delegation_expires_at,
            },
        }

        human_message = (
            "JASTX Market — Non-Custodial Trading Delegation Authorization\n"
            f"User: {uid}\n"
            f"Wallet: {addr}\n"
            f"Chain ID: {chain_id}\n"
            f"Max Order Notional: ${delegation_max_notional:,.2f} USD\n"
            f"Delegation Expires: {delegation_expires_at}\n"
            f"Nonce: {nonce}\n"
            "Note: This signature authorizes scoped order execution only and NEVER permits principal withdrawal."
        )

        challenge = WalletChallenge(
            challenge_id=challenge_id,
            user_id=uid,
            wallet_address=addr,
            chain_id=chain_id,
            delegation_max_notional=round(float(delegation_max_notional), 6),
            nonce=nonce,
            message=human_message,
            typed_data=typed_data,
            issued_at=utc_now_iso(),
            expires_at=expires_at,
            delegation_expires_at=delegation_expires_at,
        )
        with self._lock:
            self._challenges[challenge_id] = challenge
        return challenge

    def verify_challenge(
        self, challenge_id: str, signature: str, signature_type: str = "eip191"
    ) -> tuple[WalletChallenge, str]:
        with self._lock:
            challenge = self._challenges.get(challenge_id)
            if not challenge:
                raise KeyError(f"Wallet challenge not found: {challenge_id}")
            if challenge.consumed:
                raise ValueError("Wallet challenge has already been consumed (replay rejected).")

            exp = datetime.fromisoformat(challenge.expires_at.replace("Z", "+00:00"))
            if datetime.now(timezone.utc) > exp:
                raise ValueError("Wallet challenge has expired. Request a new challenge.")

            sig = signature.strip()
            if not sig:
                raise ValueError("Signature cannot be empty.")

            verification_mode = self._verify_signature_bytes(challenge, sig, signature_type.lower())
            challenge.consumed = True
            return challenge, verification_mode

    def _verify_signature_bytes(
        self, challenge: WalletChallenge, signature: str, signature_type: str
    ) -> str:
        # Attempt full cryptographic ECDSA recovery via eth_account when installed
        try:
            from eth_account import Account as EthAccount
            from eth_account.messages import encode_defunct, encode_typed_data

            if signature_type == "eip712":
                signable = encode_typed_data(full_message=challenge.typed_data)
            else:
                signable = encode_defunct(text=challenge.message)
            recovered = EthAccount.recover_message(signable, signature=signature)
            if recovered.lower() != challenge.wallet_address.lower():
                raise ValueError(
                    f"Signature signer mismatch: recovered {recovered}, expected {challenge.wallet_address}."
                )
            return f"CRYPTO_ECDSA_{signature_type.upper()}"
        except ImportError:
            if not self.paper_mode:
                raise RuntimeError(
                    "eth-account is required for live EIP-712/EIP-191 signature verification. "
                    "Install with: pip install eth-account"
                )
            # In paper/sandbox mode, validate 65-byte hex EVM signature format or explicit PAPER_SIG:<nonce>
            if _HEX_SIG_RE.match(signature) or signature == f"PAPER_SIG:{challenge.nonce}":
                return "PAPER_SIGNATURE_VALIDATED"
            raise ValueError(
                "Invalid signature format. Provide a 65-byte 0x hex EVM signature "
                f"(or 'PAPER_SIG:{challenge.nonce}' in paper mode)."
            )


def compute_webhook_hmac(secret: str, timestamp: str, raw_body: bytes) -> str:
    payload = f"{timestamp}.".encode("utf-8") + raw_body
    return hmac.new(secret.encode("utf-8"), payload, hashlib.sha256).hexdigest()


def verify_webhook_hmac(
    secret: str,
    timestamp: str | None,
    signature: str | None,
    raw_body: bytes,
    max_skew_seconds: int = 300,
) -> None:
    if not timestamp or not signature:
        raise ValueError("Missing X-JASTX-Timestamp or X-JASTX-Signature header.")
    try:
        ts_int = int(timestamp)
    except ValueError as exc:
        raise ValueError("Invalid X-JASTX-Timestamp header.") from exc

    if abs(int(time.time()) - ts_int) > max_skew_seconds:
        raise ValueError("Webhook timestamp outside allowed replay window.")

    expected = compute_webhook_hmac(secret, timestamp, raw_body)
    if not hmac.compare_digest(expected, signature.strip().lower()):
        raise ValueError("Invalid webhook HMAC signature.")

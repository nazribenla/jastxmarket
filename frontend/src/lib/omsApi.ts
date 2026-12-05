/** Typed API client for JASTX Unified OMS, Dual-Ledger Custody, Wallet Auth, and Live Bridges. */

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000/api/v1";
const OMS_BASE = `${API_BASE}/oms`;

export type FundingMode = "PLATFORM_CUSTODY" | "WALLET_DELEGATED";
export type AssetClass = "US_EQUITY" | "CRYPTO_PERP";
export type ExecutionVenue = "IBKR" | "BINANCE_FUTURES" | "BYBIT_FUTURES" | "OKX_FUTURES";
export type OrderSide = "BUY" | "SELL";
export type OrderType = "MARKET" | "LIMIT";

export interface OmsAccount {
  account_id: string;
  user_id: string;
  funding_mode: FundingMode;
  currency: string;
  available_balance: number;
  frozen_margin: number;
  ai_used_margin: number;
  wallet_address: string | null;
  wallet_chain_id: number | null;
  delegation_status: "NONE" | "PENDING" | "ACTIVE" | "REVOKED";
  delegation_max_notional: number;
  delegation_expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AiBotPolicy {
  account_id: string;
  enabled: boolean;
  max_single_order_usd: number;
  max_total_exposure_usd: number;
  max_daily_loss_usd: number;
  allowed_asset_classes: string[];
  allowed_symbols: string[];
  kill_switch_triggered: boolean;
  updated_at: string;
}

export interface DepositRecord {
  deposit_id: string;
  account_id: string;
  user_id: string;
  asset: string;
  network: string;
  tx_hash: string | null;
  amount: number;
  status: "PENDING" | "CONFIRMED" | "FAILED";
  created_at: string;
  confirmed_at: string | null;
}

export interface LedgerEntry {
  entry_id: string;
  account_id: string;
  entry_type: string;
  amount: number;
  balance_after: number;
  frozen_after: number;
  reference_id: string;
  note: string;
  created_at: string;
}

export interface OrderRecord {
  order_id: string;
  client_order_id: string;
  account_id: string;
  funding_mode: FundingMode;
  asset_class: AssetClass;
  venue: ExecutionVenue;
  symbol: string;
  side: OrderSide;
  order_type: OrderType;
  quantity: number;
  price: number | null;
  leverage: number;
  notional_usd: number;
  required_margin: number;
  status: string;
  filled_qty: number;
  avg_fill_price: number;
  venue_order_id: string | null;
  is_ai_order: boolean;
  strategy_id: string | null;
  reduce_only: boolean;
  reject_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface PositionRecord {
  position_id: string;
  account_id: string;
  asset_class: AssetClass;
  venue: ExecutionVenue;
  symbol: string;
  side: "LONG" | "SHORT";
  quantity: number;
  avg_entry_price: number;
  leverage: number;
  margin_used: number;
  realized_pnl: number;
  updated_at: string;
}

export interface BridgeStatus {
  venue: ExecutionVenue;
  mode: string;
  connected: boolean;
  credentials_configured: boolean;
  runner_command: string;
  nautilus_spec: Record<string, unknown>;
  checked_at: string;
}

export interface WalletChallenge {
  challenge_id: string;
  user_id: string;
  wallet_address: string;
  chain_id: number;
  delegation_max_notional: number;
  nonce: string;
  message: string;
  typed_data: Record<string, unknown>;
  issued_at: string;
  expires_at: string;
  delegation_expires_at: string;
}

export interface LiveQuote {
  symbol: string;
  asset_class?: AssetClass;
  price: number;
  change: number;
  change_pct: number;
  high: number;
  low: number;
  prev_close: number;
  source: string;
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${OMS_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
    ...init,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || `OMS API error (${res.status})`);
  }
  return data as T;
}

export const omsApi = {
  getLiveQuote: async (symbol: string, assetClass: AssetClass | "AUTO" = "AUTO"): Promise<LiveQuote> => {
    const res = await fetch(
      `${API_BASE}/market/quote/${encodeURIComponent(symbol)}?asset_class=${encodeURIComponent(assetClass)}`
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || `Quote fetch failed (${res.status})`);
    }
    return data as LiveQuote;
  },

  getBatchQuotes: async (symbols: string[]): Promise<Record<string, LiveQuote>> => {
    if (symbols.length === 0) return {};
    const res = await fetch(
      `${API_BASE}/market/quotes/batch?symbols=${encodeURIComponent(symbols.join(","))}`
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {};
    }
    return (data.quotes || {}) as Record<string, LiveQuote>;
  },

  listBridges: () => requestJson<{ paper_mode: boolean; bridges: BridgeStatus[] }>("/bridges"),

  createOrGetCustodyAccount: (user_id: string, currency = "USD") =>
    requestJson<{ account: OmsAccount }>("/accounts/custody", {
      method: "POST",
      body: JSON.stringify({ user_id, currency }),
    }),

  listUserAccounts: (user_id: string) =>
    requestJson<{ user_id: string; accounts: OmsAccount[] }>(
      `/users/${encodeURIComponent(user_id)}/accounts`
    ),

  getAccountSummary: (account_id: string) =>
    requestJson<{
      account: OmsAccount;
      ai_policy: AiBotPolicy;
      open_positions_count: number;
      daily_realized_pnl: number;
    }>(`/accounts/${encodeURIComponent(account_id)}`),

  createWalletChallenge: (payload: {
    user_id: string;
    wallet_address: string;
    chain_id: number;
    delegation_max_notional: number;
    delegation_duration_hours?: number;
  }) =>
    requestJson<{ challenge: WalletChallenge }>("/accounts/wallet-challenge", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  verifyWalletChallenge: (payload: {
    challenge_id: string;
    signature: string;
    signature_type?: "eip191" | "eip712";
  }) =>
    requestJson<{ verified: boolean; verification_mode: string; account: OmsAccount }>(
      "/accounts/wallet-verify",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),

  revokeWalletDelegation: (account_id: string) =>
    requestJson<{ account: OmsAccount }>(
      `/accounts/${encodeURIComponent(account_id)}/wallet-revoke`,
      { method: "POST" }
    ),

  createDeposit: (payload: {
    account_id: string;
    amount: number;
    asset: string;
    network: string;
    tx_hash?: string;
  }) =>
    requestJson<{ deposit: DepositRecord }>("/deposits", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  confirmDeposit: (deposit_id: string) =>
    requestJson<{ deposit: DepositRecord; account: OmsAccount }>(
      `/deposits/${encodeURIComponent(deposit_id)}/confirm`,
      { method: "POST" }
    ),

  withdraw: (payload: { account_id: string; amount: number; destination: string }) =>
    requestJson<{ ledger_entry: LedgerEntry; account: OmsAccount }>("/withdrawals", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  listLedger: (account_id: string) =>
    requestJson<{ account_id: string; entries: LedgerEntry[] }>(
      `/accounts/${encodeURIComponent(account_id)}/ledger`
    ),

  placeOrder: (payload: {
    account_id: string;
    symbol: string;
    side: OrderSide;
    quantity: number;
    asset_class: AssetClass;
    venue?: ExecutionVenue;
    order_type: OrderType;
    price?: number;
    reference_price: number;
    leverage: number;
    is_ai_order?: boolean;
    strategy_id?: string;
  }) =>
    requestJson<{
      order: OrderRecord;
      account: OmsAccount;
      position: PositionRecord | null;
    }>("/orders", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  cancelOrder: (order_id: string) =>
    requestJson<{ order: OrderRecord; account: OmsAccount }>(
      `/orders/${encodeURIComponent(order_id)}/cancel`,
      { method: "POST" }
    ),

  listOrders: (account_id: string) =>
    requestJson<{ account_id: string; orders: OrderRecord[] }>(
      `/accounts/${encodeURIComponent(account_id)}/orders`
    ),

  listPositions: (account_id: string) =>
    requestJson<{ account_id: string; positions: PositionRecord[] }>(
      `/accounts/${encodeURIComponent(account_id)}/positions`
    ),

  closePosition: (payload: {
    account_id: string;
    venue: ExecutionVenue;
    symbol: string;
    reference_price: number;
  }) =>
    requestJson<{
      order: OrderRecord;
      account: OmsAccount;
      position: PositionRecord | null;
    }>("/positions/close", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateAiPolicy: (
    account_id: string,
    payload: {
      enabled: boolean;
      max_single_order_usd: number;
      max_total_exposure_usd: number;
      max_daily_loss_usd: number;
      allowed_asset_classes: AssetClass[];
      allowed_symbols: string[];
      reset_kill_switch?: boolean;
    }
  ) =>
    requestJson<{ ai_policy: AiBotPolicy }>(
      `/accounts/${encodeURIComponent(account_id)}/ai-policy`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      }
    ),

  triggerAiKillSwitch: (account_id: string) =>
    requestJson<{ ai_policy: AiBotPolicy }>(
      `/accounts/${encodeURIComponent(account_id)}/ai-kill-switch`,
      { method: "POST" }
    ),
};

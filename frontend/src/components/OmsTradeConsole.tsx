"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  Bot,
  CheckCircle2,
  Cpu,
  History,
  KeyRound,
  Layers,
  Power,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Wallet,
  XCircle,
} from "lucide-react";
import {
  AiBotPolicy,
  AssetClass,
  BridgeStatus,
  ExecutionVenue,
  FundingMode,
  LedgerEntry,
  LiveQuote,
  OmsAccount,
  OrderRecord,
  OrderSide,
  OrderType,
  PositionRecord,
  omsApi,
} from "@/lib/omsApi";
import { useI18n } from "@/i18n/I18nProvider";

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
    };
  }
}

const US_PRESETS: Array<{ symbol: string; refPrice: number }> = [
  { symbol: "AAPL", refPrice: 215.0 },
  { symbol: "NVDA", refPrice: 138.0 },
  { symbol: "MSFT", refPrice: 430.0 },
  { symbol: "TSLA", refPrice: 260.0 },
  { symbol: "SPY", refPrice: 590.0 },
];

const CRYPTO_PRESETS: Array<{ symbol: string; refPrice: number }> = [
  { symbol: "BTCUSDT-PERP", refPrice: 92000.0 },
  { symbol: "ETHUSDT-PERP", refPrice: 3250.0 },
  { symbol: "SOLUSDT-PERP", refPrice: 195.0 },
];

const CRYPTO_VENUES: ExecutionVenue[] = [
  "BINANCE_FUTURES",
  "BYBIT_FUTURES",
  "OKX_FUTURES",
];

type BottomTab = "positions" | "orders" | "ledger" | "bridges";

export default function OmsTradeConsole({ defaultSymbol = "AAPL" }: { defaultSymbol?: string }) {
  const { t } = useI18n();
  const [userId, setUserId] = useState("trader_demo");
  const [accounts, setAccounts] = useState<OmsAccount[]>([]);
  const [activeAccountId, setActiveAccountId] = useState<string>("");
  const [fundingTab, setFundingTab] = useState<FundingMode>("PLATFORM_CUSTODY");

  const [aiPolicy, setAiPolicy] = useState<AiBotPolicy | null>(null);
  const [dailyPnl, setDailyPnl] = useState(0);
  const [positions, setPositions] = useState<PositionRecord[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [bridges, setBridges] = useState<BridgeStatus[]>([]);
  const [paperMode, setPaperMode] = useState(true);

  const [bottomTab, setBottomTab] = useState<BottomTab>("positions");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  // Deposit / Withdraw state
  const [depositAmount, setDepositAmount] = useState("10000");
  const [depositAsset, setDepositAsset] = useState("USDC");
  const [depositNetwork, setDepositNetwork] = useState("ARB");
  const [withdrawAmount, setWithdrawAmount] = useState("1000");
  const [withdrawDest, setWithdrawDest] = useState("0x742d35Cc6634C0532925a3b844Bc454e4438f44e");

  // Wallet Delegation state
  const [walletAddr, setWalletAddr] = useState("0x742d35Cc6634C0532925a3b844Bc454e4438f44e");
  const [walletChainId, setWalletChainId] = useState(42161);
  const [walletMaxNotional, setWalletMaxNotional] = useState("15000");

  // Unified Order Ticket state
  const [assetClass, setAssetClass] = useState<AssetClass>("US_EQUITY");
  const [venue, setVenue] = useState<ExecutionVenue>("IBKR");
  const [symbol, setSymbol] = useState(defaultSymbol || "AAPL");
  const [side, setSide] = useState<OrderSide>("BUY");
  const [orderType, setOrderType] = useState<OrderType>("MARKET");
  const [quantity, setQuantity] = useState("10");
  const [refPrice, setRefPrice] = useState("215");
  const [limitPrice, setLimitPrice] = useState("212");
  const [leverage, setLeverage] = useState(1);
  const [isAiOrder, setIsAiOrder] = useState(false);

  // Live Market Quotes state (selected symbol + all open positions)
  const [liveQuotes, setLiveQuotes] = useState<Record<string, LiveQuote>>({});
  const [quoteLoading, setQuoteLoading] = useState(false);

  // AI Policy form state
  const [aiEnabled, setAiEnabled] = useState(false);
  const [aiMaxSingle, setAiMaxSingle] = useState("5000");
  const [aiMaxTotal, setAiMaxTotal] = useState("20000");
  const [aiMaxDailyLoss, setAiMaxDailyLoss] = useState("1000");
  const [aiSymbols, setAiSymbols] = useState("AAPL,NVDA,BTCUSDT-PERP,ETHUSDT-PERP");

  const activeAccount = useMemo(
    () => accounts.find((a) => a.account_id === activeAccountId) || null,
    [accounts, activeAccountId]
  );

  const flash = (kind: "ok" | "err", text: string) => {
    setNotice({ kind, text });
  };

  const refreshAccountDetails = useCallback(async (accId: string) => {
    if (!accId) return;
    const [summary, posRes, ordRes, ldgRes] = await Promise.all([
      omsApi.getAccountSummary(accId),
      omsApi.listPositions(accId),
      omsApi.listOrders(accId),
      omsApi.listLedger(accId),
    ]);
    setAiPolicy(summary.ai_policy);
    setDailyPnl(summary.daily_realized_pnl);
    setAiEnabled(summary.ai_policy.enabled);
    setAiMaxSingle(String(summary.ai_policy.max_single_order_usd));
    setAiMaxTotal(String(summary.ai_policy.max_total_exposure_usd));
    setAiMaxDailyLoss(String(summary.ai_policy.max_daily_loss_usd));
    setAiSymbols(summary.ai_policy.allowed_symbols.join(","));
    setPositions(posRes.positions);
    setOrders(ordRes.orders);
    setLedger(ldgRes.entries);
    setAccounts((prev) =>
      prev.map((a) => (a.account_id === summary.account.account_id ? summary.account : a))
    );
  }, []);

  const bootstrapUser = useCallback(
    async (uid: string) => {
      setLoading(true);
      try {
        await omsApi.createOrGetCustodyAccount(uid, "USD");
        const [accRes, bridgeRes] = await Promise.all([
          omsApi.listUserAccounts(uid),
          omsApi.listBridges(),
        ]);
        setAccounts(accRes.accounts);
        setBridges(bridgeRes.bridges);
        setPaperMode(bridgeRes.paper_mode);

        const preferred =
          accRes.accounts.find((a) => a.funding_mode === fundingTab) || accRes.accounts[0];
        if (preferred) {
          setActiveAccountId(preferred.account_id);
          await refreshAccountDetails(preferred.account_id);
        }
      } catch (err) {
        flash("err", err instanceof Error ? err.message : "Failed to initialize OMS account.");
      } finally {
        setLoading(false);
      }
    },
    [fundingTab, refreshAccountDetails]
  );

  useEffect(() => {
    bootstrapUser(userId);
  }, [bootstrapUser, userId]);

  const refreshLiveQuotes = useCallback(
    async (syncRefInput = false) => {
      const symSet = new Set<string>([symbol.trim().toUpperCase()]);
      positions.forEach((p) => symSet.add(p.symbol.trim().toUpperCase()));
      const syms = Array.from(symSet).filter(Boolean);
      if (syms.length === 0) return;

      setQuoteLoading(true);
      try {
        const batch = await omsApi.getBatchQuotes(syms);
        if (Object.keys(batch).length > 0) {
          setLiveQuotes((prev) => ({ ...prev, ...batch }));
          const currentQ = batch[symbol.trim().toUpperCase()];
          if (currentQ && currentQ.price > 0) {
            setRefPrice(String(currentQ.price));
            if (syncRefInput) {
              setLimitPrice(String(currentQ.price));
            }
          }
        }
      } finally {
        setQuoteLoading(false);
      }
    },
    [symbol, positions]
  );

  useEffect(() => {
    refreshLiveQuotes(true);
    const timer = setInterval(() => {
      refreshLiveQuotes(false);
    }, 5000);
    return () => clearInterval(timer);
  }, [refreshLiveQuotes]);

  const activeQuote = liveQuotes[symbol.trim().toUpperCase()] || null;

  const handleSelectFundingMode = async (mode: FundingMode) => {
    setFundingTab(mode);
    const matched = accounts.find((a) => a.funding_mode === mode);
    if (matched) {
      setActiveAccountId(matched.account_id);
      await refreshAccountDetails(matched.account_id);
    }
  };

  const handleDepositAndConfirm = async () => {
    if (!activeAccount || activeAccount.funding_mode !== "PLATFORM_CUSTODY") {
      flash("err", "Switch to Platform Custody account to deposit funds.");
      return;
    }
    const amt = Number(depositAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      flash("err", "Enter a valid positive deposit amount.");
      return;
    }
    setLoading(true);
    try {
      const txHash = `0x${Array.from({ length: 16 }, () =>
        Math.floor(Math.random() * 16).toString(16)
      ).join("")}`;
      const dep = await omsApi.createDeposit({
        account_id: activeAccount.account_id,
        amount: amt,
        asset: depositAsset,
        network: depositNetwork,
        tx_hash: txHash,
      });
      await omsApi.confirmDeposit(dep.deposit.deposit_id);
      await refreshAccountDetails(activeAccount.account_id);
      flash("ok", `Deposit $${amt.toLocaleString()} (${depositAsset}/${depositNetwork}) confirmed & credited.`);
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Deposit failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async () => {
    if (!activeAccount || activeAccount.funding_mode !== "PLATFORM_CUSTODY") {
      flash("err", "Withdrawals apply only to Platform Custody accounts.");
      return;
    }
    const amt = Number(withdrawAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      flash("err", "Enter a valid positive withdrawal amount.");
      return;
    }
    setLoading(true);
    try {
      await omsApi.withdraw({
        account_id: activeAccount.account_id,
        amount: amt,
        destination: withdrawDest,
      });
      await refreshAccountDetails(activeAccount.account_id);
      flash("ok", `Withdrawal of $${amt.toLocaleString()} submitted from available balance.`);
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Withdrawal failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleConnectBrowserWallet = async () => {
    if (typeof window === "undefined" || !window.ethereum) {
      flash("err", "No browser EVM wallet detected (MetaMask/Rabby). You can still bind using Paper Signature mode below.");
      return;
    }
    try {
      const accs = (await window.ethereum.request({ method: "eth_requestAccounts" })) as string[];
      if (accs && accs[0]) {
        setWalletAddr(accs[0]);
        flash("ok", `Connected browser wallet ${accs[0].slice(0, 6)}...${accs[0].slice(-4)}`);
      }
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Wallet connection rejected.");
    }
  };

  const handleSignAndBindWallet = async () => {
    const cap = Number(walletMaxNotional);
    if (!Number.isFinite(cap) || cap <= 0) {
      flash("err", "Delegation max notional must be positive.");
      return;
    }
    setLoading(true);
    try {
      const { challenge } = await omsApi.createWalletChallenge({
        user_id: userId,
        wallet_address: walletAddr,
        chain_id: walletChainId,
        delegation_max_notional: cap,
        delegation_duration_hours: 24,
      });

      let signature = `PAPER_SIG:${challenge.nonce}`;
      if (typeof window !== "undefined" && window.ethereum) {
        try {
          const signed = await window.ethereum.request({
            method: "personal_sign",
            params: [challenge.message, walletAddr],
          });
          if (typeof signed === "string" && signed.startsWith("0x")) {
            signature = signed;
          }
        } catch {
          // Fall back to paper signature in sandbox mode if user cancels or wallet is locked
        }
      }

      const verified = await omsApi.verifyWalletChallenge({
        challenge_id: challenge.challenge_id,
        signature,
        signature_type: "eip191",
      });

      const listRes = await omsApi.listUserAccounts(userId);
      setAccounts(listRes.accounts);
      setFundingTab("WALLET_DELEGATED");
      setActiveAccountId(verified.account.account_id);
      await refreshAccountDetails(verified.account.account_id);
      flash("ok", `Wallet delegation ACTIVE (${verified.verification_mode}) up to $${cap.toLocaleString()}.`);
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Wallet authorization failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleRevokeWallet = async () => {
    const wAcc = accounts.find((a) => a.funding_mode === "WALLET_DELEGATED");
    if (!wAcc) return;
    setLoading(true);
    try {
      await omsApi.revokeWalletDelegation(wAcc.account_id);
      await refreshAccountDetails(wAcc.account_id);
      flash("ok", "Wallet delegation revoked immediately. No further delegated orders can execute.");
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Revoke failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleAssetClassSwitch = (next: AssetClass) => {
    setAssetClass(next);
    if (next === "US_EQUITY") {
      setVenue("IBKR");
      setSymbol(US_PRESETS[0].symbol);
      setRefPrice(String(US_PRESETS[0].refPrice));
      setLimitPrice(String(US_PRESETS[0].refPrice - 2));
      setQuantity("10");
      setLeverage(1);
    } else {
      setVenue("BINANCE_FUTURES");
      setSymbol(CRYPTO_PRESETS[0].symbol);
      setRefPrice(String(CRYPTO_PRESETS[0].refPrice));
      setLimitPrice(String(CRYPTO_PRESETS[0].refPrice - 1000));
      setQuantity("0.1");
      setLeverage(5);
    }
  };

  const estimatedNotional = useMemo(() => {
    const q = Number(quantity) || 0;
    const p = orderType === "LIMIT" ? Number(limitPrice) || 0 : Number(refPrice) || 0;
    return q * p;
  }, [quantity, orderType, limitPrice, refPrice]);

  const estimatedMargin = useMemo(
    () => (leverage > 0 ? estimatedNotional / leverage : estimatedNotional),
    [estimatedNotional, leverage]
  );

  const handlePlaceOrder = async () => {
    if (!activeAccount) {
      flash("err", "No active account selected.");
      return;
    }
    setLoading(true);
    try {
      const res = await omsApi.placeOrder({
        account_id: activeAccount.account_id,
        symbol,
        side,
        quantity: Number(quantity),
        asset_class: assetClass,
        venue,
        order_type: orderType,
        price: orderType === "LIMIT" ? Number(limitPrice) : undefined,
        reference_price: Number(refPrice),
        leverage,
        is_ai_order: isAiOrder,
        strategy_id: isAiOrder ? "jastx_ai_desk" : undefined,
      });
      await refreshAccountDetails(activeAccount.account_id);
      flash(
        "ok",
        `Order ${res.order.order_id} (${res.order.venue}) -> ${res.order.status} | Notional $${res.order.notional_usd.toLocaleString()}`
      );
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Order rejected.");
    } finally {
      setLoading(false);
    }
  };

  const handleClosePosition = async (pos: PositionRecord) => {
    const liveQ = liveQuotes[pos.symbol.trim().toUpperCase()];
    const closePx = liveQ && liveQ.price > 0 ? liveQ.price : pos.avg_entry_price;
    setLoading(true);
    try {
      await omsApi.closePosition({
        account_id: pos.account_id,
        venue: pos.venue,
        symbol: pos.symbol,
        reference_price: Number(closePx.toFixed(4)),
      });
      await refreshAccountDetails(pos.account_id);
      flash(
        "ok",
        `Closed ${pos.symbol} (${pos.venue}) @ live market $${closePx.toFixed(2)} (${liveQ ? liveQ.source : "entry fallback"})`
      );
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Close position failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    if (!activeAccount) return;
    setLoading(true);
    try {
      await omsApi.cancelOrder(orderId);
      await refreshAccountDetails(activeAccount.account_id);
      flash("ok", `Order ${orderId} canceled and margin refunded.`);
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Cancel failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAiPolicy = async (resetKill = false) => {
    if (!activeAccount) return;
    setLoading(true);
    try {
      await omsApi.updateAiPolicy(activeAccount.account_id, {
        enabled: aiEnabled,
        max_single_order_usd: Number(aiMaxSingle) || 5000,
        max_total_exposure_usd: Number(aiMaxTotal) || 20000,
        max_daily_loss_usd: Number(aiMaxDailyLoss) || 1000,
        allowed_asset_classes: ["US_EQUITY", "CRYPTO_PERP"],
        allowed_symbols: aiSymbols
          .split(",")
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean),
        reset_kill_switch: resetKill,
      });
      await refreshAccountDetails(activeAccount.account_id);
      flash("ok", resetKill ? "AI Kill Switch reset & policy updated." : "AI Bot guardrails saved.");
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Failed to update AI policy.");
    } finally {
      setLoading(false);
    }
  };

  const handleKillSwitch = async () => {
    if (!activeAccount) return;
    setLoading(true);
    try {
      await omsApi.triggerAiKillSwitch(activeAccount.account_id);
      await refreshAccountDetails(activeAccount.account_id);
      flash("err", "EMERGENCY AI KILL SWITCH TRIGGERED — All automated AI execution halted.");
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Kill switch failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Status & Mode Header */}
      <div className="terminal-panel flex flex-wrap items-center justify-between gap-3 rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-emerald-400" />
            <h2 className="font-display text-sm font-bold tracking-wide text-white">
              {t("oms.title")}
            </h2>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ring-1 ${
              paperMode
                ? "bg-amber-500/15 text-amber-300 ring-amber-500/40"
                : "bg-emerald-500/15 text-emerald-300 ring-emerald-500/40"
            }`}
          >
            {paperMode ? t("oms.paperBadge") : t("oms.liveBadge")}
          </span>
          <span className="font-mono text-[11px] text-slate-400">
            {t("oms.subtitle")}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label className="text-slate-400">{t("oms.traderId")}</label>
          <input
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            className="w-32 rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1 font-mono text-xs text-white outline-none focus:border-emerald-400"
          />
          <button
            type="button"
            onClick={() => bootstrapUser(userId)}
            disabled={loading}
            className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-slate-200 hover:border-emerald-500/50 hover:text-emerald-300"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            {t("oms.sync")}
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`flex items-center justify-between rounded-lg border px-3.5 py-2 text-xs ${
            notice.kind === "ok"
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
              : "border-rose-500/40 bg-rose-500/10 text-rose-200"
          }`}
        >
          <span className="flex items-center gap-2">
            {notice.kind === "ok" ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-rose-400" />
            )}
            {notice.text}
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-slate-400 hover:text-white"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main 12-Col Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* LEFT (4 cols): Dual Funding Mode & AI Guardrails */}
        <div className="space-y-4 lg:col-span-4">
          <div className="terminal-panel rounded-xl p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-white">
                <Wallet className="h-4 w-4 text-cyan-400" />
                {t("oms.dualFunding")}
              </span>
              <div className="flex rounded-md border border-slate-800 bg-slate-950 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => handleSelectFundingMode("PLATFORM_CUSTODY")}
                  className={`rounded px-2 py-1 font-medium transition ${
                    fundingTab === "PLATFORM_CUSTODY"
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {t("oms.platformCustody")}
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectFundingMode("WALLET_DELEGATED")}
                  className={`rounded px-2 py-1 font-medium transition ${
                    fundingTab === "WALLET_DELEGATED"
                      ? "bg-cyan-500/20 text-cyan-300"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {t("oms.walletAuth")}
                </button>
              </div>
            </div>

            {fundingTab === "PLATFORM_CUSTODY" ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-slate-800 bg-slate-950/90 p-2.5">
                    <div className="text-[10px] uppercase text-slate-400">{t("oms.availableMargin")}</div>
                    <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-emerald-400">
                      ${(activeAccount?.available_balance ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-950/90 p-2.5">
                    <div className="text-[10px] uppercase text-slate-400">{t("oms.frozenMargin")}</div>
                    <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-amber-300">
                      ${(activeAccount?.frozen_margin ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-950/90 p-2.5">
                    <div className="text-[10px] uppercase text-slate-400">{t("oms.aiUsedMargin")}</div>
                    <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-cyan-300">
                      ${(activeAccount?.ai_used_margin ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-950/90 p-2.5">
                    <div className="text-[10px] uppercase text-slate-400">{t("oms.dailyPnl")}</div>
                    <div
                      className={`mt-0.5 font-mono text-sm font-semibold tabular-nums ${
                        dailyPnl >= 0 ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {dailyPnl >= 0 ? "+" : ""}${dailyPnl.toFixed(2)}
                    </div>
                  </div>
                </div>

                {/* Deposit Form */}
                <div className="space-y-2 rounded-lg border border-slate-800/80 bg-slate-950/60 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
                    <ArrowDownCircle className="h-3.5 w-3.5" />
                    {t("oms.depositTitle")}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="number"
                      value={depositAmount}
                      onChange={(e) => setDepositAmount(e.target.value)}
                      className="col-span-1 rounded border border-slate-700 bg-slate-900 px-2 py-1.5 font-mono text-xs text-white"
                      placeholder="Amount"
                    />
                    <select
                      value={depositAsset}
                      onChange={(e) => setDepositAsset(e.target.value)}
                      className="rounded border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-white"
                    >
                      <option value="USDC">USDC</option>
                      <option value="USDT">USDT</option>
                      <option value="USD">USD</option>
                    </select>
                    <select
                      value={depositNetwork}
                      onChange={(e) => setDepositNetwork(e.target.value)}
                      className="rounded border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-white"
                    >
                      <option value="ARB">Arbitrum</option>
                      <option value="BASE">Base</option>
                      <option value="ETH">Ethereum</option>
                      <option value="WIRE">Bank Wire</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={handleDepositAndConfirm}
                    disabled={loading}
                    className="w-full rounded-md bg-emerald-500/20 py-1.5 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-500/40 transition hover:bg-emerald-500/30"
                  >
                    {t("oms.depositBtn")}
                  </button>
                </div>

                {/* Withdraw Form */}
                <div className="space-y-2 rounded-lg border border-slate-800/80 bg-slate-950/60 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">
                    <ArrowUpCircle className="h-3.5 w-3.5" />
                    {t("oms.withdrawTitle")}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={withdrawAmount}
                      onChange={(e) => setWithdrawAmount(e.target.value)}
                      className="w-28 rounded border border-slate-700 bg-slate-900 px-2 py-1.5 font-mono text-xs text-white"
                      placeholder="USD"
                    />
                    <input
                      value={withdrawDest}
                      onChange={(e) => setWithdrawDest(e.target.value)}
                      className="flex-1 rounded border border-slate-700 bg-slate-900 px-2 py-1.5 font-mono text-[11px] text-slate-200"
                      placeholder="Destination address"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleWithdraw}
                    disabled={loading}
                    className="w-full rounded-md border border-slate-700 bg-slate-900 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-amber-500/50 hover:text-amber-300"
                  >
                    {t("oms.withdrawBtn")}
                  </button>
                </div>
              </div>
            ) : (
              /* WALLET DELEGATED PANEL */
              <div className="space-y-3">
                <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/5 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">{t("oms.delegationStatus")}</span>
                    <span
                      className={`font-mono font-bold ${
                        activeAccount?.delegation_status === "ACTIVE"
                          ? "text-emerald-400"
                          : "text-amber-300"
                      }`}
                    >
                      {activeAccount?.delegation_status || t("oms.unbound")}
                    </span>
                  </div>
                  {activeAccount?.wallet_address && (
                    <div className="mt-1 font-mono text-[11px] text-slate-300">
                      {activeAccount.wallet_address}
                    </div>
                  )}
                  <div className="mt-1 text-[11px] text-slate-400">
                    ${(activeAccount?.delegation_max_notional ?? 0).toLocaleString()} USD · {t("oms.delegationHint")}
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] text-slate-400">{t("oms.walletAddress")}</label>
                    <button
                      type="button"
                      onClick={handleConnectBrowserWallet}
                      className="text-[11px] font-semibold text-cyan-400 hover:underline"
                    >
                      {t("oms.connectWallet")}
                    </button>
                  </div>
                  <input
                    value={walletAddr}
                    onChange={(e) => setWalletAddr(e.target.value)}
                    className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-[11px] text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-400">{t("oms.chainId")}</label>
                      <select
                        value={walletChainId}
                        onChange={(e) => setWalletChainId(Number(e.target.value))}
                        className="mt-0.5 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-white"
                      >
                        <option value={42161}>Arbitrum (42161)</option>
                        <option value={8453}>Base (8453)</option>
                        <option value={1}>Ethereum (1)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400">{t("oms.maxNotional")}</label>
                      <input
                        type="number"
                        value={walletMaxNotional}
                        onChange={(e) => setWalletMaxNotional(e.target.value)}
                        className="mt-0.5 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5 font-mono text-xs text-white"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleSignAndBindWallet}
                      disabled={loading}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-cyan-500/20 py-1.5 text-xs font-semibold text-cyan-200 ring-1 ring-cyan-500/40 hover:bg-cyan-500/30"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      {t("oms.signAuthorize")}
                    </button>
                    <button
                      type="button"
                      onClick={handleRevokeWallet}
                      disabled={loading}
                      className="rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                    >
                      {t("oms.revoke")}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* AI Auto-Trading Guardrails Card */}
          <div className="terminal-panel rounded-xl p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-white">
                <Bot className="h-4 w-4 text-emerald-400" />
                {t("oms.aiGuardrails")}
              </span>
              {aiPolicy?.kill_switch_triggered ? (
                <span className="flex items-center gap-1 rounded bg-rose-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-300 ring-1 ring-rose-500/40">
                  <ShieldAlert className="h-3 w-3" /> {t("oms.killSwitchActive")}
                </span>
              ) : (
                <span className="flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                  <ShieldCheck className="h-3 w-3" /> {aiPolicy?.enabled ? t("oms.armed") : t("oms.standby")}
                </span>
              )}
            </div>

            <div className="space-y-2.5 text-xs">
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-800 bg-slate-950 px-3 py-2">
                <span className="font-medium text-slate-200">{t("oms.enableAi")}</span>
                <input
                  type="checkbox"
                  checked={aiEnabled}
                  onChange={(e) => setAiEnabled(e.target.checked)}
                  className="h-4 w-4 accent-emerald-500"
                />
              </label>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400">{t("oms.maxOrder")}</label>
                  <input
                    type="number"
                    value={aiMaxSingle}
                    onChange={(e) => setAiMaxSingle(e.target.value)}
                    className="mt-0.5 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400">{t("oms.maxExposure")}</label>
                  <input
                    type="number"
                    value={aiMaxTotal}
                    onChange={(e) => setAiMaxTotal(e.target.value)}
                    className="mt-0.5 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400">{t("oms.dailyLoss")}</label>
                  <input
                    type="number"
                    value={aiMaxDailyLoss}
                    onChange={(e) => setAiMaxDailyLoss(e.target.value)}
                    className="mt-0.5 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] text-slate-400">{t("oms.allowedSymbols")}</label>
                <input
                  value={aiSymbols}
                  onChange={(e) => setAiSymbols(e.target.value)}
                  className="mt-0.5 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-[11px] text-white"
                />
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleSaveAiPolicy(aiPolicy?.kill_switch_triggered ?? false)}
                  disabled={loading}
                  className="flex-1 rounded-md bg-emerald-500/20 py-1.5 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-500/40 hover:bg-emerald-500/30"
                >
                  {aiPolicy?.kill_switch_triggered ? t("oms.resetAndSave") : t("oms.saveAiPolicy")}
                </button>
                <button
                  type="button"
                  onClick={handleKillSwitch}
                  disabled={loading}
                  className="flex items-center gap-1 rounded-md bg-rose-600/80 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-500"
                >
                  <Power className="h-3.5 w-3.5" />
                  {t("oms.killSwitch")}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT (8 cols): Unified Order Entry + Positions/Orders/Ledger/Bridges */}
        <div className="space-y-4 lg:col-span-8">
          {/* Unified Order Entry Card */}
          <div className="terminal-panel rounded-xl p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleAssetClassSwitch("US_EQUITY")}
                  className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                    assetClass === "US_EQUITY"
                      ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
                      : "border border-slate-800 bg-slate-950 text-slate-400 hover:text-white"
                  }`}
                >
                  {t("oms.usEquities")}
                </button>
                <button
                  type="button"
                  onClick={() => handleAssetClassSwitch("CRYPTO_PERP")}
                  className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                    assetClass === "CRYPTO_PERP"
                      ? "bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40"
                      : "border border-slate-800 bg-slate-950 text-slate-400 hover:text-white"
                  }`}
                >
                  {t("oms.cryptoPerps")}
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(assetClass === "US_EQUITY" ? US_PRESETS : CRYPTO_PRESETS).map((p) => (
                  <button
                    key={p.symbol}
                    type="button"
                    onClick={() => {
                      setSymbol(p.symbol);
                      setRefPrice(String(p.refPrice));
                      setLimitPrice(String(p.refPrice));
                    }}
                    className={`rounded border px-2 py-0.5 font-mono text-[11px] ${
                      symbol === p.symbol
                        ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-300"
                        : "border-slate-800 bg-slate-950 text-slate-400 hover:text-white"
                    }`}
                  >
                    {p.symbol}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Market Quote Strip */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/90 bg-slate-950/90 px-3 py-2 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono font-bold text-white">{symbol}</span>
                {activeQuote ? (
                  <>
                    <span className="font-mono text-sm font-bold tabular-nums text-emerald-300">
                      ${activeQuote.price.toLocaleString(undefined, { maximumFractionDigits: 4 })}
                    </span>
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums ${
                        activeQuote.change_pct >= 0 ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {activeQuote.change_pct >= 0 ? "+" : ""}
                      {activeQuote.change_pct.toFixed(2)}%
                    </span>
                    <span className="hidden font-mono text-[11px] text-slate-400 sm:inline">
                      H: ${activeQuote.high.toLocaleString()} · L: ${activeQuote.low.toLocaleString()}
                    </span>
                  </>
                ) : (
                  <span className="font-mono text-[11px] text-slate-400">
                    {quoteLoading ? t("oms.fetchingQuote") : t("oms.quoteUnavailable")}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {activeQuote && (
                  <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-emerald-300">
                    LIVE · {activeQuote.source}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => refreshLiveQuotes(false)}
                  className="text-[11px] text-slate-400 hover:text-white"
                  title={t("oms.sync")}
                >
                  <RefreshCw className={`h-3 w-3 ${quoteLoading ? "animate-spin" : ""}`} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className="text-[10px] uppercase text-slate-400">{t("oms.symbol")}</label>
                <input
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                  className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase text-slate-400">{t("oms.venue")}</label>
                <select
                  value={venue}
                  onChange={(e) => setVenue(e.target.value as ExecutionVenue)}
                  disabled={assetClass === "US_EQUITY"}
                  className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono text-xs text-white disabled:opacity-70"
                >
                  {assetClass === "US_EQUITY" ? (
                    <option value="IBKR">IBKR (SMART)</option>
                  ) : (
                    CRYPTO_VENUES.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="text-[10px] uppercase text-slate-400">{t("oms.orderType")}</label>
                <select
                  value={orderType}
                  onChange={(e) => setOrderType(e.target.value as OrderType)}
                  className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono text-xs text-white"
                >
                  <option value="MARKET">MARKET</option>
                  <option value="LIMIT">LIMIT</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] uppercase text-slate-400">
                  {t("oms.leverage")} ({leverage}x)
                </label>
                <input
                  type="range"
                  min={1}
                  max={assetClass === "US_EQUITY" ? 4 : 20}
                  step={1}
                  value={leverage}
                  onChange={(e) => setLeverage(Number(e.target.value))}
                  className="mt-2.5 w-full accent-emerald-500"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase text-slate-400">{t("oms.quantity")}</label>
                <input
                  type="number"
                  step="any"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase text-slate-400">{t("oms.refPrice")}</label>
                <input
                  type="number"
                  step="any"
                  value={refPrice}
                  onChange={(e) => setRefPrice(e.target.value)}
                  className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white"
                />
              </div>

              {orderType === "LIMIT" ? (
                <div>
                  <label className="text-[10px] uppercase text-slate-400">{t("oms.limitPrice")}</label>
                  <input
                    type="number"
                    step="any"
                    value={limitPrice}
                    onChange={(e) => setLimitPrice(e.target.value)}
                    className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white"
                  />
                </div>
              ) : (
                <div className="flex flex-col justify-end">
                  <div className="rounded border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-[11px] text-slate-400">
                    {t("oms.notional")}:{" "}
                    <span className="font-mono font-semibold text-white">
                      ${estimatedNotional.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex flex-col justify-end">
                <div className="rounded border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-[11px] text-slate-400">
                  {t("oms.reqMargin")}:{" "}
                  <span className="font-mono font-semibold text-amber-300">
                    ${estimatedMargin.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-3">
              <div className="flex items-center gap-3">
                <div className="flex rounded-md border border-slate-800 bg-slate-950 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setSide("BUY")}
                    className={`rounded px-3 py-1 font-bold ${
                      side === "BUY" ? "bg-emerald-500 text-slate-950" : "text-slate-400"
                    }`}
                  >
                    {t("oms.buyLong")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSide("SELL")}
                    className={`rounded px-3 py-1 font-bold ${
                      side === "SELL" ? "bg-rose-500 text-white" : "text-slate-400"
                    }`}
                  >
                    {t("oms.sellShort")}
                  </button>
                </div>

                <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={isAiOrder}
                    onChange={(e) => setIsAiOrder(e.target.checked)}
                    className="h-3.5 w-3.5 accent-cyan-400"
                  />
                  {t("oms.routeAi")}
                </label>
              </div>

              <button
                type="button"
                onClick={handlePlaceOrder}
                disabled={loading}
                className={`rounded-lg px-5 py-2 text-xs font-bold shadow-lg transition disabled:opacity-50 ${
                  side === "BUY"
                    ? "bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 hover:brightness-110"
                    : "bg-gradient-to-r from-rose-500 to-amber-500 text-white hover:brightness-110"
                }`}
              >
                {side === "BUY" ? t("oms.submitBuy") : t("oms.submitSell")} ({venue})
              </button>
            </div>
          </div>

          {/* Bottom Tabs: Positions / Orders / Ledger / Nautilus Bridges */}
          <div className="terminal-panel rounded-xl p-4">
            <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-slate-800 pb-2 text-xs">
              {(
                [
                  ["positions", `${t("oms.tabPositions")} (${positions.length})`, Layers],
                  ["orders", `${t("oms.tabOrders")} (${orders.length})`, History],
                  ["ledger", `${t("oms.tabLedger")} (${ledger.length})`, Wallet],
                  ["bridges", `${t("oms.tabBridges")} (${bridges.length})`, Cpu],
                ] as const
              ).map(([key, label, Icon]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setBottomTab(key)}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1 font-semibold transition ${
                    bottomTab === key
                      ? "bg-slate-800 text-emerald-300"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
            </div>

            {bottomTab === "positions" && (
              <div className="overflow-x-auto">
                {positions.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-500">
                    {t("oms.noPositions")}
                  </div>
                ) : (
                  <table className="w-full text-left font-mono text-xs">
                    <thead className="border-b border-slate-800 text-[10px] uppercase text-slate-400">
                      <tr>
                        <th className="py-2">{t("oms.symbol")}</th>
                        <th>{t("oms.venue")}</th>
                        <th>{t("oms.colSide")}</th>
                        <th>{t("oms.colQty")}</th>
                        <th>{t("oms.colAvgEntry")}</th>
                        <th>{t("oms.colMarkPrice")}</th>
                        <th>{t("oms.colUnrealizedPnl")}</th>
                        <th>{t("oms.colMargin")}</th>
                        <th className="text-right">{t("oms.colAction")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 tabular-nums">
                      {positions.map((pos) => {
                        const liveQ = liveQuotes[pos.symbol.trim().toUpperCase()];
                        const markPx = liveQ && liveQ.price > 0 ? liveQ.price : pos.avg_entry_price;
                        const dir = pos.side === "LONG" ? 1 : -1;
                        const uPnl = (markPx - pos.avg_entry_price) * pos.quantity * dir;
                        const uPnlPct =
                          pos.margin_used > 0 ? (uPnl / pos.margin_used) * 100 : 0;
                        return (
                          <tr key={pos.position_id} className="hover:bg-slate-900/50">
                            <td className="py-2 font-bold text-white">{pos.symbol}</td>
                            <td className="text-slate-300">{pos.venue}</td>
                            <td
                              className={
                                pos.side === "LONG"
                                  ? "font-bold text-emerald-400"
                                  : "font-bold text-rose-400"
                              }
                            >
                              {pos.side} {pos.leverage}x
                            </td>
                            <td className="text-slate-200">{pos.quantity}</td>
                            <td className="text-slate-200">${pos.avg_entry_price.toFixed(2)}</td>
                            <td className="text-cyan-300">${markPx.toFixed(2)}</td>
                            <td
                              className={
                                uPnl >= 0 ? "font-semibold text-emerald-400" : "font-semibold text-rose-400"
                              }
                            >
                              {uPnl >= 0 ? "+" : ""}${uPnl.toFixed(2)} ({uPnlPct >= 0 ? "+" : ""}
                              {uPnlPct.toFixed(1)}%)
                            </td>
                            <td className="text-amber-300">${pos.margin_used.toFixed(2)}</td>
                            <td className="text-right">
                              <button
                                type="button"
                                onClick={() => handleClosePosition(pos)}
                                className="rounded border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20"
                              >
                                {t("oms.closeMarket")}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {bottomTab === "orders" && (
              <div className="overflow-x-auto">
                {orders.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-500">{t("oms.noOrders")}</div>
                ) : (
                  <table className="w-full text-left font-mono text-xs">
                    <thead className="border-b border-slate-800 text-[10px] uppercase text-slate-400">
                      <tr>
                        <th className="py-2">{t("oms.colOrderId")}</th>
                        <th>{t("oms.colSymbolVenue")}</th>
                        <th>{t("oms.colSide")}</th>
                        <th>{t("oms.colQty")}</th>
                        <th>{t("oms.notional")}</th>
                        <th>{t("oms.colStatus")}</th>
                        <th className="text-right">{t("oms.colAction")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 tabular-nums">
                      {orders.map((ord) => (
                        <tr key={ord.order_id} className="hover:bg-slate-900/50">
                          <td className="py-2 text-[11px] text-slate-300">
                            {ord.order_id.slice(0, 14)}
                            {ord.is_ai_order && (
                              <span className="ml-1 rounded bg-cyan-500/20 px-1 text-[9px] text-cyan-300">
                                AI
                              </span>
                            )}
                          </td>
                          <td className="text-white">
                            {ord.symbol} <span className="text-slate-400">· {ord.venue}</span>
                          </td>
                          <td className={ord.side === "BUY" ? "text-emerald-400" : "text-rose-400"}>
                            {ord.side} {ord.order_type}
                          </td>
                          <td>{ord.quantity}</td>
                          <td>${ord.notional_usd.toLocaleString()}</td>
                          <td className="font-semibold text-slate-200">{ord.status}</td>
                          <td className="text-right">
                            {ord.status === "SUBMITTED" && (
                              <button
                                type="button"
                                onClick={() => handleCancelOrder(ord.order_id)}
                                className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-300 hover:bg-amber-500/20"
                              >
                                <XCircle className="h-3 w-3" /> {t("oms.cancel")}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {bottomTab === "ledger" && (
              <div className="overflow-x-auto">
                {ledger.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-500">{t("oms.noLedger")}</div>
                ) : (
                  <table className="w-full text-left font-mono text-xs">
                    <thead className="border-b border-slate-800 text-[10px] uppercase text-slate-400">
                      <tr>
                        <th className="py-2">{t("oms.colType")}</th>
                        <th>{t("oms.colAmount")}</th>
                        <th>{t("oms.colBalanceAfter")}</th>
                        <th>{t("oms.colFrozenAfter")}</th>
                        <th>{t("oms.colNote")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 tabular-nums">
                      {ledger.map((e) => (
                        <tr key={e.entry_id}>
                          <td className="py-2 font-semibold text-slate-200">{e.entry_type}</td>
                          <td className={e.amount >= 0 ? "text-emerald-400" : "text-rose-400"}>
                            {e.amount >= 0 ? "+" : ""}${e.amount.toFixed(2)}
                          </td>
                          <td className="text-slate-200">${e.balance_after.toFixed(2)}</td>
                          <td className="text-amber-300">${e.frozen_after.toFixed(2)}</td>
                          <td className="font-sans text-[11px] text-slate-400">{e.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {bottomTab === "bridges" && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {bridges.map((b) => (
                  <div
                    key={b.venue}
                    className="rounded-lg border border-slate-800 bg-slate-950/80 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-white">{b.venue}</span>
                      <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-amber-300">
                        {b.mode}
                      </span>
                    </div>
                    <div className="mt-1.5 text-[11px] text-slate-400">
                      {t("oms.liveCreds")}: {b.credentials_configured ? t("oms.configured") : t("oms.notSet")}
                    </div>
                    <pre className="mt-2 overflow-x-auto rounded bg-black/60 p-2 font-mono text-[10px] text-emerald-300">
                      {b.runner_command}
                    </pre>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

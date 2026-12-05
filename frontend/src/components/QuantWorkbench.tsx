"use client";

import React, { useEffect, useState } from "react";
import {
  Activity,
  Bot,
  CandlestickChart,
  Code2,
  Cpu,
  Database,
  ExternalLink,
  Flame,
  Gauge,
  Layers,
  Play,
  Radar,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import LanguageSwitcher from "./LanguageSwitcher";
import OmsTradeConsole from "./OmsTradeConsole";
import PineLabPanel from "./PineLabPanel";
import TradingViewChart from "./TradingViewChart";
import { useI18n } from "@/i18n/I18nProvider";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000/api/v1";

type StrategyId =
  | "ema_cross"
  | "rsi_reversion"
  | "macd_momentum"
  | "rsi2_connors"
  | "supertrend"
  | "donchian_turtle"
  | "bollinger_breakout";
type TabMode = "ai_desk" | "trade_oms" | "pine_lab" | "backtest" | "portfolio";

interface ScreenerSignal {
  symbol: string;
  name: string;
  price: number;
  change_pct: number;
  rsi2: number;
  rsi14: number;
  above_ema200: boolean;
  signal: string;
  confidence: number;
}

interface VaultStatus {
  vault_state: string;
  execution_gate: string;
  dynamic_cash_floor_pct: number;
  circuit_breakers: Array<{ rule: string; threshold: string; status: string }>;
}

interface RegimeInfo {
  regime: "RISK_ON" | "CAUTIOUS" | "RISK_OFF";
  vix: number;
  spy_price: number;
  spy_ema200: number;
  spy_above_ema200: boolean;
  cash_floor_pct: number;
  position_scalar: number;
  summary: string;
  source: string;
}

interface AgentOpinion {
  role: string;
  badge: string;
  stance: string;
  score: number;
  message: string;
}

interface MonthlyCell {
  year: number;
  month: number;
  label: string;
  return_pct: number;
}

interface BacktestMetrics {
  initial_capital: number;
  final_equity: number;
  total_return_pct: number;
  benchmark_return_pct: number;
  cagr_pct: number;
  sharpe_ratio: number;
  max_drawdown_pct: number;
  win_rate_pct: number;
  total_orders: number;
  closed_positions: number;
  var_95_pct: number;
  cvar_95_pct: number;
  sortino_ratio: number;
  calmar_ratio: number;
  annual_volatility_pct: number;
  kelly_fraction_pct: number;
}

interface EquityPoint {
  date: string;
  equity: number;
  benchmark: number;
  drawdown_pct: number;
  close?: number;
}

interface BacktestResult {
  engine: string;
  symbol: string;
  venue: string;
  strategy_id: string;
  start_date: string;
  end_date: string;
  bars_processed: number;
  telemetry?: {
    engine_runtime_ms?: number;
    bars_per_sec?: number;
    lookahead_audit?: string;
    storage?: { engine?: string; version?: number; latency_ms?: number; hit?: boolean };
  };
  metrics: BacktestMetrics;
  monthly_returns?: MonthlyCell[];
  equity_curve: EquityPoint[];
  trades: Array<{ date: string; side: string; quantity: number; price: number; status: string }>;
}

interface AiDeskResult {
  symbol: string;
  prompt: string;
  verdict: string;
  consensus_score: number;
  selected_strategy_id: StrategyId;
  selected_params: Record<string, number>;
  regime: RegimeInfo;
  agents: AgentOpinion[];
  backtest: BacktestResult;
}

interface OptimizeResult {
  symbol: string;
  evaluated_sets: number;
  results: Array<{
    params: Record<string, number>;
    total_return_pct: number;
    sharpe_ratio: number;
    max_drawdown_pct: number;
  }>;
}

interface PortfolioResult {
  engine: string;
  symbols: string[];
  start_date: string;
  end_date: string;
  metrics: {
    initial_capital: number;
    final_equity: number;
    total_return_pct: number;
    benchmark_return_pct: number;
    cagr_pct: number;
    sharpe_ratio: number;
    max_drawdown_pct: number;
    total_orders: number;
  };
  allocations: Array<{
    symbol: string;
    allocated_capital: number;
    final_equity: number;
    pnl: number;
    total_return_pct: number;
    sharpe_ratio: number;
    max_drawdown_pct: number;
    total_orders: number;
  }>;
  equity_curve: EquityPoint[];
}

const PROMPT_PRESETS = [
  { label: "Connors RSI-2 Pullback", text: "Run Connors RSI-2 pullback strategy for high win-rate dip entries" },
  { label: "ATR SuperTrend", text: "Run ATR SuperTrend trailing breakout strategy" },
  { label: "Low-Drawdown Defensive", text: "Design a defensive low drawdown trend-following strategy" },
  { label: "MACD Momentum Swing", text: "Run MACD momentum swing strategy for directional moves" },
];

const ALL_SYMBOLS = ["AAPL", "NVDA", "MSFT", "TSLA", "AMZN", "META", "GOOGL", "SPY", "QQQ"];

export default function QuantWorkbench() {
  const { t } = useI18n();
  const [tab, setTab] = useState<TabMode>("ai_desk");
  const [health, setHealth] = useState<{ engine: string; storage: string }>({
    engine: "NautilusTrader",
    storage: "ArcticDB",
  });
  const [regime, setRegime] = useState<RegimeInfo | null>(null);
  const [vault, setVault] = useState<VaultStatus | null>(null);
  const [screener, setScreener] = useState<ScreenerSignal[]>([]);

  // Core shared state
  const [symbol, setSymbol] = useState<string>("NVDA");
  const [nlPrompt, setNlPrompt] = useState<string>(
    "Run Connors RSI-2 pullback strategy for high win-rate dip entries"
  );
  const [strategyId, setStrategyId] = useState<StrategyId>("rsi2_connors");
  const [params, setParams] = useState<Record<string, number>>({
    trend_ema_period: 100,
    rsi_period: 2,
    rsi_entry_level: 15,
    allocation_pct: 0.95,
  });
  const [startDate, setStartDate] = useState<string>("2024-01-01");
  const [endDate, setEndDate] = useState<string>("2025-12-31");
  const [initialCapital, setInitialCapital] = useState<number>(100000);
  const [dataSource, setDataSource] = useState<"yahoo" | "synthetic">("yahoo");

  const [deskLoading, setDeskLoading] = useState<boolean>(false);
  const [btLoading, setBtLoading] = useState<boolean>(false);
  const [optLoading, setOptLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [deskResult, setDeskResult] = useState<AiDeskResult | null>(null);
  const [btResult, setBtResult] = useState<BacktestResult | null>(null);
  const [optResult, setOptResult] = useState<OptimizeResult | null>(null);

  // Portfolio state
  const [portfolioSymbols, setPortfolioSymbols] = useState<string[]>([
    "AAPL",
    "NVDA",
    "MSFT",
    "SPY",
  ]);
  const [portfolioResult, setPortfolioResult] = useState<PortfolioResult | null>(null);

  useEffect(() => {
    fetch(`${API_BASE}/health`)
      .then((r) => r.json())
      .then((d) =>
        setHealth({
          engine: `${d.engine} v${d.engine_version}`,
          storage: `${d.storage || "ArcticDB"} v${d.storage_version || "7"}`,
        })
      )
      .catch(() => {});

    fetch(`${API_BASE}/ai/regime?data_source=yahoo`)
      .then((r) => r.json())
      .then((d) => setRegime(d))
      .catch(() => {});

    fetch(`${API_BASE}/vault/status?data_source=yahoo`)
      .then((r) => r.json())
      .then((d) => setVault(d))
      .catch(() => {});

    fetch(`${API_BASE}/ai/screener?data_source=yahoo`)
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.signals)) setScreener(d.signals);
      })
      .catch(() => {});
  }, []);

  const handleStrategyChange = (nextId: StrategyId) => {
    setStrategyId(nextId);
    setOptResult(null);
    if (nextId === "rsi2_connors") {
      setParams({ trend_ema_period: 100, rsi_period: 2, rsi_entry_level: 15, allocation_pct: 0.95 });
    } else if (nextId === "supertrend") {
      setParams({ atr_period: 10, multiplier: 3.0, allocation_pct: 0.95 });
    } else if (nextId === "donchian_turtle") {
      setParams({ entry_period: 20, exit_period: 10, allocation_pct: 0.95 });
    } else if (nextId === "bollinger_breakout") {
      setParams({ bb_period: 20, std_dev: 2.0, allocation_pct: 0.95 });
    } else if (nextId === "rsi_reversion") {
      setParams({ rsi_period: 14, oversold: 35, overbought: 65, allocation_pct: 0.95 });
    } else if (nextId === "macd_momentum") {
      setParams({ fast_period: 12, slow_period: 26, signal_period: 9, allocation_pct: 0.95 });
    } else {
      setParams({ fast_ema_period: 10, slow_ema_period: 30, allocation_pct: 0.95 });
    }
  };

  const runAiDesk = async (overrideSymbol?: string, overridePrompt?: string) => {
    const targetSym = (overrideSymbol || symbol).trim().toUpperCase();
    const targetPrompt = overridePrompt || nlPrompt;
    setDeskLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/ai/desk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          symbol: targetSym,
          prompt: targetPrompt,
          start_date: startDate,
          end_date: endDate,
          initial_capital: Number(initialCapital),
          data_source: dataSource,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "AI Quant Desk failed");
      setDeskResult(data);
      setBtResult(data.backtest);
      setStrategyId(data.selected_strategy_id);
      setParams(data.selected_params);
      if (data.regime) setRegime(data.regime);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setDeskLoading(false);
    }
  };

  const runManualBacktest = async (overrideParams?: Record<string, number>) => {
    setBtLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/backtest/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          symbol: symbol.trim().toUpperCase(),
          strategy_id: strategyId,
          start_date: startDate,
          end_date: endDate,
          initial_capital: Number(initialCapital),
          params: overrideParams || params,
          data_source: dataSource,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Backtest failed");
      setBtResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setBtLoading(false);
    }
  };

  const runOptimize = async () => {
    setOptLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/backtest/optimize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          symbol: symbol.trim().toUpperCase(),
          strategy_id: strategyId,
          start_date: startDate,
          end_date: endDate,
          initial_capital: Number(initialCapital),
          data_source: dataSource,
          sort_by: "sharpe_ratio",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Optimization failed");
      setOptResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setOptLoading(false);
    }
  };

  const runPortfolio = async () => {
    setBtLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/portfolio/backtest`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          symbols: portfolioSymbols,
          strategy_id: strategyId,
          start_date: startDate,
          end_date: endDate,
          initial_capital: Number(initialCapital),
          params,
          data_source: dataSource,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Portfolio backtest failed");
      setPortfolioResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setBtLoading(false);
    }
  };

  const fmtUsd = (v: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(v);

  const activeBt = btResult || deskResult?.backtest || null;

  return (
    <div className="min-h-screen text-slate-100">
      {/* Top Live US Market Ticker Tape */}
      <div className="border-b border-slate-800/80 bg-[#03060c]/95 px-4 py-1.5">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 overflow-x-auto text-[11px] font-mono">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 font-semibold text-emerald-400">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              US EQUITIES LIVE RADAR
            </span>
            {screener.slice(0, 7).map((item) => (
              <button
                key={item.symbol}
                type="button"
                onClick={() => setSymbol(item.symbol)}
                className={`flex items-center gap-1.5 rounded px-1.5 py-0.5 transition ${
                  symbol === item.symbol
                    ? "bg-emerald-500/20 text-white"
                    : "text-slate-300 hover:bg-slate-800"
                }`}
              >
                <span className="font-bold">{item.symbol}</span>
                <span className="tabular-nums">${item.price.toFixed(2)}</span>
                <span
                  className={`tabular-nums ${
                    item.change_pct >= 0 ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {item.change_pct >= 0 ? "+" : ""}
                  {item.change_pct.toFixed(2)}%
                </span>
              </button>
            ))}
          </div>

          <div className="hidden items-center gap-3 text-slate-400 xl:flex">
            <span className="flex items-center gap-1 text-cyan-400">
              <Cpu className="h-3 w-3" /> {health.engine}
            </span>
            <span className="flex items-center gap-1 text-violet-400">
              <Database className="h-3 w-3" /> {health.storage}
            </span>
          </div>
        </div>
      </div>

      {/* Main Terminal Header */}
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-[#060b16]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4 px-5 py-3">
          <a href="/" className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="JASTX Market Logo"
              className="h-9 w-9 object-contain"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-wider text-white">
                  JASTX <span className="text-emerald-400">MARKET</span>
                </h1>
                <span className="rounded bg-violet-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-violet-300 ring-1 ring-violet-500/40">
                  v0.4 · BY NOKI QUANT GROUP
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Born from TradingView DNA · NautilusTrader Rust · Man Group ArcticDB · Capital Vault
              </p>
            </div>
          </a>

          {/* Terminal Mode Tabs */}
          <nav className="no-scrollbar flex max-w-full items-center overflow-x-auto whitespace-nowrap rounded-lg border border-slate-800 bg-slate-950/90 p-1 text-xs">
            <button
              type="button"
              onClick={() => setTab("ai_desk")}
              className={`flex items-center gap-1.5 rounded-md px-3.5 py-1.5 font-semibold transition ${
                tab === "ai_desk"
                  ? "bg-gradient-to-r from-emerald-500/25 to-cyan-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Bot className="h-3.5 w-3.5" />
              {t("nav.aiDesk")}
            </button>
            <button
              type="button"
              onClick={() => setTab("trade_oms")}
              className={`flex items-center gap-1.5 rounded-md px-3.5 py-1.5 font-semibold transition ${
                tab === "trade_oms"
                  ? "bg-gradient-to-r from-amber-500/25 to-emerald-500/20 text-amber-200 ring-1 ring-amber-500/40"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Wallet className="h-3.5 w-3.5" />
              {t("nav.liveOms")}
            </button>
            <button
              type="button"
              onClick={() => setTab("pine_lab")}
              className={`flex items-center gap-1.5 rounded-md px-3.5 py-1.5 font-semibold transition ${
                tab === "pine_lab"
                  ? "bg-gradient-to-r from-violet-500/25 to-cyan-500/20 text-violet-200 ring-1 ring-violet-500/40"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Code2 className="h-3.5 w-3.5" />
              {t("nav.pineLab")}
            </button>
            <button
              type="button"
              onClick={() => setTab("backtest")}
              className={`flex items-center gap-1.5 rounded-md px-3.5 py-1.5 font-semibold transition ${
                tab === "backtest"
                  ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <CandlestickChart className="h-3.5 w-3.5" />
              {t("nav.backtest")}
            </button>
            <button
              type="button"
              onClick={() => setTab("portfolio")}
              className={`flex items-center gap-1.5 rounded-md px-3.5 py-1.5 font-semibold transition ${
                tab === "portfolio"
                  ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              {t("nav.portfolio")}
            </button>
          </nav>

          {/* Macro VIX Regime Pill + Links */}
          <div className="flex items-center gap-3 text-xs">
            <LanguageSwitcher />
            {regime && (
              <div
                className={`flex items-center gap-2 rounded-full px-3 py-1 font-mono text-[11px] font-semibold ring-1 ${
                  regime.regime === "RISK_ON"
                    ? "bg-emerald-500/10 text-emerald-300 ring-emerald-500/40"
                    : regime.regime === "CAUTIOUS"
                      ? "bg-amber-500/10 text-amber-300 ring-amber-500/40"
                      : "bg-rose-500/10 text-rose-300 ring-rose-500/40"
                }`}
              >
                <Gauge className="h-3.5 w-3.5" />
                <span>{regime.regime}</span>
                <span className="text-slate-400">|</span>
                <span>VIX {regime.vix}</span>
                <span className="hidden text-slate-400 sm:inline">|</span>
                <span className="hidden sm:inline">Cash ≥ {regime.cash_floor_pct}%</span>
              </div>
            )}
            <a
              href="/manifesto"
              className="hidden rounded-md border border-violet-500/40 bg-violet-500/10 px-2.5 py-1 font-medium text-violet-300 transition hover:bg-violet-500/20 md:inline-block"
            >
              Manifesto
            </a>
            <a
              href="https://jastx.com"
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1 text-slate-400 hover:text-cyan-400 lg:flex"
            >
              jastx.com <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href="https://www.jastxmarket.com/"
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1 font-medium text-emerald-400 hover:text-emerald-300 md:flex"
            >
              Trading Portal <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href="https://github.com/nazribenla/jastxmarket"
              target="_blank"
              rel="noreferrer"
              className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 font-medium text-slate-200 hover:border-emerald-500/50"
            >
              GitHub
            </a>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="mx-auto max-w-[1600px] p-5">
        {error && (
          <div className="mb-4 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
            {error}
          </div>
        )}

        {/* TAB 1: AI QUANT DESK (3-COLUMN WALL STREET COCKPIT) */}
        {tab === "ai_desk" && (
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            {/* LEFT COLUMN: US Equity Signal Radar */}
            <aside className="terminal-panel rounded-xl p-4 xl:col-span-3">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Radar className="h-4 w-4 text-emerald-400" />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    US Signal Screener
                  </h2>
                </div>
                <span className="font-mono text-[10px] text-slate-400">EMA200 + RSI(2)</span>
              </div>

              <div className="space-y-2">
                {screener.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-500">
                    Scanning US equities...
                  </div>
                ) : (
                  screener.map((item) => (
                    <button
                      key={item.symbol}
                      type="button"
                      onClick={() => {
                        setSymbol(item.symbol);
                        runAiDesk(item.symbol);
                      }}
                      className={`w-full rounded-lg border p-2.5 text-left transition ${
                        symbol === item.symbol
                          ? "border-emerald-500/60 bg-emerald-500/10"
                          : "border-slate-800/80 bg-slate-950/60 hover:border-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-bold text-white">
                            {item.symbol}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                              item.signal.includes("DIP BUY")
                                ? "bg-emerald-500/20 text-emerald-300"
                                : item.signal.includes("BULLISH")
                                  ? "bg-cyan-500/15 text-cyan-300"
                                  : item.signal.includes("OVERBOUGHT")
                                    ? "bg-amber-500/15 text-amber-300"
                                    : "bg-rose-500/15 text-rose-300"
                            }`}
                          >
                            {item.signal}
                          </span>
                        </div>
                        <span className="font-mono text-xs font-semibold tabular-nums text-white">
                          ${item.price.toFixed(2)}
                        </span>
                      </div>

                      <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono text-slate-400">
                        <span>
                          RSI(2): <strong className="text-slate-200">{item.rsi2}</strong> · RSI(14):{" "}
                          {item.rsi14}
                        </span>
                        <span
                          className={item.change_pct >= 0 ? "text-emerald-400" : "text-rose-400"}
                        >
                          {item.change_pct >= 0 ? "+" : ""}
                          {item.change_pct.toFixed(2)}%
                        </span>
                      </div>
                    </button>
                  ))
                )}
              </div>

              {/* Macro Regime Summary Box */}
              {regime && (
                <div className="mt-4 rounded-lg border border-slate-800 bg-slate-950/80 p-3 text-xs">
                  <div className="mb-1 flex items-center justify-between font-mono text-[11px]">
                    <span className="text-slate-400">MACRO REGIME</span>
                    <span className="font-bold text-emerald-400">{regime.regime}</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-400">{regime.summary}</p>
                  <div className="mt-2 grid grid-cols-2 gap-2 font-mono text-[11px]">
                    <div className="rounded bg-slate-900 p-1.5">
                      <div className="text-slate-500">SPY / EMA200</div>
                      <div className="text-slate-200">
                        ${regime.spy_price} / ${regime.spy_ema200}
                      </div>
                    </div>
                    <div className="rounded bg-slate-900 p-1.5">
                      <div className="text-slate-500">Sizing Scalar</div>
                      <div className="text-cyan-300">{(regime.position_scalar * 100).toFixed(0)}%</div>
                    </div>
                  </div>
                </div>
              )}
            </aside>

            {/* CENTER COLUMN: AI Prompt Console + TradingView Chart + Equity/Heatmap */}
            <section className="space-y-5 xl:col-span-5">
              {/* AI Strategy Command Bar */}
              <div className="terminal-panel rounded-xl border-emerald-500/30 p-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-emerald-400" />
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                      Natural-Language AI Quant Command
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={symbol}
                      onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                      className="w-20 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-center font-mono text-xs font-bold text-white outline-none focus:border-emerald-500"
                    />
                    <select
                      value={dataSource}
                      onChange={(e) => setDataSource(e.target.value as "yahoo" | "synthetic")}
                      className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-300 outline-none"
                    >
                      <option value="yahoo">Live US Data</option>
                      <option value="synthetic">Synthetic</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={nlPrompt}
                    onChange={(e) => setNlPrompt(e.target.value)}
                    placeholder="Describe your strategy intent in natural language..."
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-950/90 px-3 py-2 text-xs text-white outline-none focus:border-emerald-400"
                  />
                  <button
                    type="button"
                    onClick={() => runAiDesk()}
                    disabled={deskLoading}
                    className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-110 disabled:opacity-60"
                  >
                    <Flame className="h-3.5 w-3.5" />
                    {deskLoading ? "Running 4 Agents..." : "Launch AI Desk"}
                  </button>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {PROMPT_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setNlPrompt(preset.text);
                        runAiDesk(symbol, preset.text);
                      }}
                      className="rounded-md border border-slate-800 bg-slate-900/90 px-2 py-1 text-[11px] text-slate-300 transition hover:border-emerald-500/50 hover:text-emerald-300"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* TradingView Live Chart */}
              <div className="terminal-panel rounded-xl p-3">
                <div className="mb-2 flex items-center justify-between px-1 text-xs">
                  <span className="font-mono font-bold text-white">
                    {symbol} · LIVE TRADINGVIEW FEED
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    NASDAQ / AMEX Real-Time Embed
                  </span>
                </div>
                <TradingViewChart symbol={symbol} />
              </div>

              {/* Backtest Telemetry + Equity Curve */}
              {activeBt && (
                <div className="terminal-panel rounded-xl p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                        NautilusTrader Verification · {activeBt.symbol} ({activeBt.strategy_id})
                      </h3>
                      <p className="font-mono text-[11px] text-emerald-400">
                        {activeBt.telemetry?.lookahead_audit || "PASSED (Event-Driven)"} ·{" "}
                        {activeBt.telemetry?.engine_runtime_ms ?? 0}ms ·{" "}
                        {activeBt.telemetry?.storage?.engine || "ArcticDB"} v
                        {activeBt.telemetry?.storage?.version ?? 0} (
                        {activeBt.telemetry?.storage?.latency_ms ?? 0}ms)
                      </p>
                    </div>
                    <span className="font-mono text-sm font-bold text-emerald-400">
                      {activeBt.metrics.total_return_pct >= 0 ? "+" : ""}
                      {activeBt.metrics.total_return_pct}%
                    </span>
                  </div>

                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={activeBt.equity_curve}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="date" tick={{ fill: "#64748b", fontSize: 10 }} minTickGap={40} />
                        <YAxis
                          tick={{ fill: "#64748b", fontSize: 10 }}
                          domain={["auto", "auto"]}
                          tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#060b16",
                            borderColor: "#334155",
                            fontSize: "11px",
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: "11px" }} />
                        <Line
                          type="monotone"
                          dataKey="equity"
                          name="AI Strategy ($)"
                          stroke="#10b981"
                          strokeWidth={2}
                          dot={false}
                        />
                        <Line
                          type="monotone"
                          dataKey="benchmark"
                          name="Buy & Hold ($)"
                          stroke="#64748b"
                          strokeDasharray="4 4"
                          strokeWidth={1.5}
                          dot={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Monthly Return Heatmap */}
                  {activeBt.monthly_returns && activeBt.monthly_returns.length > 0 && (
                    <div className="mt-4 border-t border-slate-800/80 pt-3">
                      <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Monthly Returns Heatmap
                      </div>
                      <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
                        {activeBt.monthly_returns.slice(-12).map((cell) => (
                          <div
                            key={cell.label}
                            className={`rounded px-2 py-1.5 text-center font-mono text-[10px] ${
                              cell.return_pct > 2
                                ? "bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-500/40"
                                : cell.return_pct >= 0
                                  ? "bg-emerald-500/10 text-emerald-300"
                                  : cell.return_pct > -3
                                    ? "bg-rose-500/15 text-rose-300"
                                    : "bg-rose-500/30 text-rose-200 ring-1 ring-rose-500/40"
                            }`}
                          >
                            <div className="text-[9px] opacity-75">{cell.label}</div>
                            <div className="font-bold">
                              {cell.return_pct >= 0 ? "+" : ""}
                              {cell.return_pct}%
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* RIGHT COLUMN: 4-Agent Investment Committee + GS Risk Matrix */}
            <aside className="space-y-5 xl:col-span-4">
              {/* 4-Agent Committee Panel */}
              <div className="terminal-panel rounded-xl p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bot className="h-4 w-4 text-violet-400" />
                    <h2 className="text-xs font-bold uppercase tracking-wider text-violet-200">
                      4-Agent Investment Committee
                    </h2>
                  </div>
                  {deskResult && (
                    <span className="rounded bg-emerald-500/20 px-2 py-0.5 font-mono text-xs font-bold text-emerald-300 ring-1 ring-emerald-500/40">
                      {deskResult.verdict} · {deskResult.consensus_score}/100
                    </span>
                  )}
                </div>

                {!deskResult ? (
                  <div className="rounded-lg border border-dashed border-slate-800 bg-slate-950/60 p-6 text-center">
                    <Bot className="mx-auto mb-2 h-8 w-8 text-violet-400/70" />
                    <p className="text-xs text-slate-300">
                      Click <strong className="text-emerald-400">Launch AI Desk</strong> or pick any
                      stock on the left radar to run the 4-Agent Wall Street Committee +
                      NautilusTrader verification.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {deskResult.agents.map((ag) => (
                      <div
                        key={ag.role}
                        className="rounded-lg border border-slate-800/90 bg-slate-950/80 p-3"
                      >
                        <div className="mb-1 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-violet-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-violet-300">
                              {ag.badge}
                            </span>
                            <span className="text-xs font-semibold text-white">{ag.role}</span>
                          </div>
                          <span
                            className={`font-mono text-[11px] font-bold ${
                              ag.score >= 70
                                ? "text-emerald-400"
                                : ag.score >= 50
                                  ? "text-amber-300"
                                  : "text-rose-400"
                            }`}
                          >
                            {ag.stance} ({ag.score})
                          </span>
                        </div>
                        <p className="text-[11px] leading-relaxed text-slate-400">{ag.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Goldman-Style Institutional Risk Matrix */}
              <div className="terminal-panel rounded-xl p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-cyan-400" />
                    <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-200">
                      GS-Style Institutional Risk Matrix
                    </h2>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400">95% CONFIDENCE</span>
                </div>

                {activeBt ? (
                  <div className="grid grid-cols-2 gap-2.5 font-mono">
                    <RiskCell
                      label="1D VaR (95%)"
                      value={`${activeBt.metrics.var_95_pct}%`}
                      tone="rose"
                    />
                    <RiskCell
                      label="CVaR / Tail"
                      value={`${activeBt.metrics.cvar_95_pct}%`}
                      tone="rose"
                    />
                    <RiskCell
                      label="Sortino Ratio"
                      value={activeBt.metrics.sortino_ratio.toFixed(2)}
                      tone={activeBt.metrics.sortino_ratio >= 1 ? "emerald" : "amber"}
                    />
                    <RiskCell
                      label="Calmar Ratio"
                      value={activeBt.metrics.calmar_ratio.toFixed(2)}
                      tone={activeBt.metrics.calmar_ratio >= 1 ? "emerald" : "amber"}
                    />
                    <RiskCell
                      label="Annual Volatility"
                      value={`${activeBt.metrics.annual_volatility_pct}%`}
                      tone="cyan"
                    />
                    <RiskCell
                      label="Half-Kelly Sizing"
                      value={`${activeBt.metrics.kelly_fraction_pct}%`}
                      tone="violet"
                    />
                  </div>
                ) : (
                  <p className="py-4 text-center text-xs text-slate-500">
                    Run AI Desk or Backtest to compute VaR, CVaR, Sortino, Calmar &amp; Kelly.
                  </p>
                )}
              </div>

              {/* Capital Vault & Hard-Coded Circuit Breakers */}
              {vault && (
                <div className="terminal-panel rounded-xl border-emerald-500/25 p-4">
                  <div className="mb-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-emerald-400" />
                      <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                        Capital Vault &amp; Circuit Breakers
                      </h2>
                    </div>
                    <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                      {vault.vault_state}
                    </span>
                  </div>
                  <div className="mb-2.5 rounded bg-slate-950/80 px-2.5 py-1.5 font-mono text-[10px] text-cyan-300">
                    GATE: {vault.execution_gate}
                  </div>
                  <div className="space-y-1.5 font-mono text-[11px]">
                    {vault.circuit_breakers.map((cb) => (
                      <div
                        key={cb.rule}
                        className="flex items-center justify-between rounded border border-slate-800/80 bg-slate-950/70 px-2.5 py-1.5"
                      >
                        <span className="text-slate-300">{cb.rule}</span>
                        <span className="text-emerald-400">
                          {cb.threshold} · {cb.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          </div>
        )}

        {/* TAB 2: PINE LAB (TRADINGVIEW -> NAUTILUSTRADER) */}
        {tab === "trade_oms" && <OmsTradeConsole defaultSymbol={symbol} />}
        {tab === "pine_lab" && <PineLabPanel defaultSymbol={symbol} dataSource={dataSource} />}

        {/* TAB 2: BACKTEST & GRID OPTIMIZER */}
        {tab === "backtest" && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <section className="terminal-panel space-y-4 rounded-xl p-5 lg:col-span-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  Strategy Lab
                </h2>
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
              </div>

              <div className="space-y-2">
                <label className="text-xs text-slate-400">Ticker</label>
                <input
                  type="text"
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white"
                />
                <div className="flex flex-wrap gap-1.5">
                  {ALL_SYMBOLS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSymbol(s)}
                      className={`rounded px-2 py-1 font-mono text-xs ${
                        symbol === s
                          ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/50"
                          : "bg-slate-900 text-slate-400 hover:text-white"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-slate-400">NautilusTrader Strategy</label>
                <select
                  value={strategyId}
                  onChange={(e) => handleStrategyChange(e.target.value as StrategyId)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                >
                  <option value="rsi2_connors">Connors RSI-2 + EMA Trend Filter</option>
                  <option value="supertrend">ATR SuperTrend (TradingView #1)</option>
                  <option value="donchian_turtle">Donchian Turtle Breakout</option>
                  <option value="bollinger_breakout">Bollinger Volatility Breakout</option>
                  <option value="ema_cross">EMA Trend Crossover</option>
                  <option value="macd_momentum">MACD Momentum Crossover</option>
                  <option value="rsi_reversion">RSI(14) Mean Reversion</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {Object.entries(params).map(([k, v]) => (
                  <div key={k} className="space-y-1">
                    <label className="text-xs text-slate-400">{k.replaceAll("_", " ")}</label>
                    <input
                      type="number"
                      step={k.includes("pct") ? "0.05" : "1"}
                      value={v}
                      onChange={(e) =>
                        setParams((prev) => ({ ...prev, [k]: Number(e.target.value) }))
                      }
                      className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-sm text-white"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                />
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => runManualBacktest()}
                  disabled={btLoading || optLoading}
                  className="flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  {btLoading ? "Running..." : "Run Backtest"}
                </button>
                <button
                  type="button"
                  onClick={runOptimize}
                  disabled={btLoading || optLoading}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-cyan-500/50 bg-cyan-500/15 py-2.5 text-xs font-bold text-cyan-300 hover:bg-cyan-500/25 disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {optLoading ? "Optimizing..." : "Grid Optimize"}
                </button>
              </div>
            </section>

            <section className="space-y-5 lg:col-span-8">
              {optResult && (
                <div className="terminal-panel rounded-xl border-cyan-500/30 p-5">
                  <h3 className="mb-3 text-sm font-bold text-cyan-300">
                    Grid Optimization Leaderboard ({optResult.symbol} · {optResult.evaluated_sets}{" "}
                    sets)
                  </h3>
                  <table className="w-full text-left font-mono text-xs">
                    <thead className="border-b border-slate-800 text-slate-400">
                      <tr>
                        <th className="py-2">Rank</th>
                        <th className="py-2">Params</th>
                        <th className="py-2 text-right">Sharpe</th>
                        <th className="py-2 text-right">Return</th>
                        <th className="py-2 text-right">Max DD</th>
                        <th className="py-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {optResult.results.slice(0, 6).map((row, idx) => (
                        <tr key={idx}>
                          <td className="py-2 text-slate-400">#{idx + 1}</td>
                          <td className="py-2 text-slate-200">
                            {Object.entries(row.params)
                              .filter(([k]) => k !== "allocation_pct")
                              .map(([k, v]) => `${k.replace(/_period|_ema/g, "")}=${v}`)
                              .join(", ")}
                          </td>
                          <td className="py-2 text-right text-cyan-300">
                            {row.sharpe_ratio.toFixed(2)}
                          </td>
                          <td className="py-2 text-right text-emerald-400">
                            {row.total_return_pct >= 0 ? "+" : ""}
                            {row.total_return_pct}%
                          </td>
                          <td className="py-2 text-right text-rose-400">{row.max_drawdown_pct}%</td>
                          <td className="py-2 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setParams(row.params);
                                runManualBacktest(row.params);
                              }}
                              className="rounded bg-emerald-500/20 px-2 py-1 font-sans text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/30"
                            >
                              Apply &amp; Run
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {activeBt ? (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <KpiTile
                      label="Final Equity"
                      val={fmtUsd(activeBt.metrics.final_equity)}
                      positive={activeBt.metrics.total_return_pct >= 0}
                    />
                    <KpiTile
                      label="Total Return"
                      val={`${activeBt.metrics.total_return_pct >= 0 ? "+" : ""}${activeBt.metrics.total_return_pct}%`}
                      positive={activeBt.metrics.total_return_pct >= 0}
                    />
                    <KpiTile
                      label="Sharpe / Sortino"
                      val={`${activeBt.metrics.sharpe_ratio} / ${activeBt.metrics.sortino_ratio}`}
                      positive={activeBt.metrics.sharpe_ratio >= 1}
                    />
                    <KpiTile
                      label="Max Drawdown"
                      val={`${activeBt.metrics.max_drawdown_pct}%`}
                      positive={false}
                    />
                  </div>

                  <div className="terminal-panel rounded-xl p-5">
                    <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-300">
                      Underwater Drawdown (%)
                    </h3>
                    <div className="h-44 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={activeBt.equity_curve}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis dataKey="date" tick={{ fill: "#64748b", fontSize: 10 }} minTickGap={40} />
                          <YAxis tick={{ fill: "#64748b", fontSize: 10 }} tickFormatter={(v) => `${v}%`} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "#060b16",
                              borderColor: "#334155",
                              fontSize: "11px",
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey="drawdown_pct"
                            stroke="#f43f5e"
                            fill="#f43f5e"
                            fillOpacity={0.2}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="terminal-panel flex min-h-[340px] flex-col items-center justify-center rounded-xl p-10 text-center">
                  <Activity className="mb-3 h-9 w-9 text-emerald-400/70" />
                  <p className="text-sm text-slate-300">
                    Run a backtest or grid optimization to inspect drawdown, fills &amp; risk metrics.
                  </p>
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 3: MULTI-ASSET PORTFOLIO */}
        {tab === "portfolio" && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <section className="terminal-panel space-y-4 rounded-xl p-5 lg:col-span-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                Equal-Weight Basket ({portfolioSymbols.length} selected)
              </h2>
              <div className="flex flex-wrap gap-2">
                {ALL_SYMBOLS.map((s) => {
                  const active = portfolioSymbols.includes(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() =>
                        setPortfolioSymbols((prev) =>
                          prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
                        )
                      }
                      className={`rounded-md px-2.5 py-1.5 font-mono text-xs ${
                        active
                          ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/60"
                          : "bg-slate-900 text-slate-400"
                      }`}
                    >
                      {active ? "✓ " : "+ "}
                      {s}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-slate-400">Strategy</label>
                <select
                  value={strategyId}
                  onChange={(e) => handleStrategyChange(e.target.value as StrategyId)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                >
                  <option value="rsi2_connors">Connors RSI-2 + EMA Trend Filter</option>
                  <option value="supertrend">ATR SuperTrend (TradingView #1)</option>
                  <option value="donchian_turtle">Donchian Turtle Breakout</option>
                  <option value="bollinger_breakout">Bollinger Volatility Breakout</option>
                  <option value="ema_cross">EMA Trend Crossover</option>
                  <option value="macd_momentum">MACD Momentum Crossover</option>
                  <option value="rsi_reversion">RSI(14) Mean Reversion</option>
                </select>
              </div>

              <button
                type="button"
                onClick={runPortfolio}
                disabled={btLoading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-emerald-500 to-cyan-500 py-2.5 text-xs font-bold text-slate-950 disabled:opacity-60"
              >
                <Layers className="h-4 w-4" />
                {btLoading ? "Simulating Basket..." : "Run Multi-Asset Portfolio"}
              </button>
            </section>

            <section className="space-y-5 lg:col-span-8">
              {portfolioResult ? (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <KpiTile
                      label="Portfolio Equity"
                      val={fmtUsd(portfolioResult.metrics.final_equity)}
                      positive={portfolioResult.metrics.total_return_pct >= 0}
                    />
                    <KpiTile
                      label="Portfolio Return"
                      val={`${portfolioResult.metrics.total_return_pct >= 0 ? "+" : ""}${portfolioResult.metrics.total_return_pct}%`}
                      positive={portfolioResult.metrics.total_return_pct >= 0}
                    />
                    <KpiTile
                      label="Portfolio Sharpe"
                      val={portfolioResult.metrics.sharpe_ratio.toFixed(2)}
                      positive={portfolioResult.metrics.sharpe_ratio >= 1}
                    />
                    <KpiTile
                      label="Max Drawdown"
                      val={`${portfolioResult.metrics.max_drawdown_pct}%`}
                      positive={false}
                    />
                  </div>

                  <div className="terminal-panel rounded-xl p-5">
                    <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-white">
                      Per-Asset Attribution ({portfolioResult.symbols.join(" · ")})
                    </h3>
                    <table className="w-full text-left font-mono text-xs">
                      <thead className="border-b border-slate-800 text-slate-400">
                        <tr>
                          <th className="py-2">Symbol</th>
                          <th className="py-2 text-right">Final Equity</th>
                          <th className="py-2 text-right">PnL</th>
                          <th className="py-2 text-right">Return</th>
                          <th className="py-2 text-right">Sharpe</th>
                          <th className="py-2 text-right">Max DD</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {portfolioResult.allocations.map((row) => (
                          <tr key={row.symbol}>
                            <td className="py-2 font-bold text-white">{row.symbol}</td>
                            <td className="py-2 text-right text-slate-200">
                              {fmtUsd(row.final_equity)}
                            </td>
                            <td
                              className={`py-2 text-right ${
                                row.pnl >= 0 ? "text-emerald-400" : "text-rose-400"
                              }`}
                            >
                              {row.pnl >= 0 ? "+" : ""}
                              {fmtUsd(row.pnl)}
                            </td>
                            <td
                              className={`py-2 text-right ${
                                row.total_return_pct >= 0 ? "text-emerald-400" : "text-rose-400"
                              }`}
                            >
                              {row.total_return_pct >= 0 ? "+" : ""}
                              {row.total_return_pct}%
                            </td>
                            <td className="py-2 text-right text-cyan-300">
                              {row.sharpe_ratio.toFixed(2)}
                            </td>
                            <td className="py-2 text-right text-rose-400">
                              {row.max_drawdown_pct}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <div className="terminal-panel flex min-h-[340px] flex-col items-center justify-center rounded-xl p-10 text-center">
                  <Layers className="mb-3 h-9 w-9 text-emerald-400/70" />
                  <p className="text-sm text-slate-300">
                    Select 2+ US tickers and run an equal-weight NautilusTrader portfolio backtest.
                  </p>
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

function RiskCell({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "emerald" | "rose" | "amber" | "cyan" | "violet";
}) {
  const colorMap = {
    emerald: "text-emerald-400",
    rose: "text-rose-400",
    amber: "text-amber-300",
    cyan: "text-cyan-300",
    violet: "text-violet-300",
  };
  return (
    <div className="rounded-lg border border-slate-800/90 bg-slate-950/80 p-2.5">
      <div className="text-[10px] text-slate-500">{label}</div>
      <div className={`mt-1 text-base font-bold tabular-nums ${colorMap[tone]}`}>{value}</div>
    </div>
  );
}

function KpiTile({ label, val, positive }: { label: string; val: string; positive: boolean }) {
  return (
    <div className="terminal-panel rounded-xl p-3.5">
      <div className="flex items-center justify-between text-[11px] text-slate-400">
        <span>{label}</span>
        {positive ? (
          <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
        ) : (
          <TrendingDown className="h-3.5 w-3.5 text-rose-400" />
        )}
      </div>
      <div className="mt-1 font-mono text-lg font-bold tabular-nums text-white">{val}</div>
    </div>
  );
}

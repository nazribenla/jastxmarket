"use client";

import React, { useEffect, useState } from "react";
import {
  Activity,
  BarChart3,
  Bot,
  CandlestickChart,
  ExternalLink,
  Layers,
  Play,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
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
import TradingViewChart from "./TradingViewChart";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000/api/v1";

type StrategyId = "ema_cross" | "rsi_reversion" | "macd_momentum";
type Mode = "single" | "portfolio";

interface StrategyParam {
  name: string;
  label: string;
  type: "integer" | "number";
  default: number;
  min: number;
  max: number;
}

interface StrategyMeta {
  id: StrategyId;
  name: string;
  description: string;
  params: StrategyParam[];
}

interface WatchlistItem {
  symbol: string;
  name: string;
  category: string;
  venue: string;
}

interface LiveQuote {
  symbol: string;
  price: number;
  change: number;
  change_pct: number;
  high: number;
  low: number;
  prev_close: number;
  source: string;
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
}

interface EquityPoint {
  date: string;
  equity: number;
  benchmark: number;
  drawdown_pct: number;
  close?: number;
}

interface TradeRecord {
  date: string;
  side: string;
  quantity: number;
  price: number;
  status: string;
}

interface BacktestResult {
  engine: string;
  symbol: string;
  venue: string;
  strategy_id: string;
  start_date: string;
  end_date: string;
  bars_processed: number;
  metrics: BacktestMetrics;
  equity_curve: EquityPoint[];
  trades: TradeRecord[];
}

interface OptimizationEntry {
  params: Record<string, number>;
  total_return_pct: number;
  cagr_pct: number;
  sharpe_ratio: number;
  max_drawdown_pct: number;
  win_rate_pct: number;
  total_orders: number;
  final_equity: number;
}

interface OptimizeResult {
  engine: string;
  symbol: string;
  strategy_id: string;
  evaluated_sets: number;
  sort_by: string;
  results: OptimizationEntry[];
}

interface SymbolAllocationResult {
  symbol: string;
  allocated_capital: number;
  final_equity: number;
  pnl: number;
  total_return_pct: number;
  sharpe_ratio: number;
  max_drawdown_pct: number;
  win_rate_pct: number;
  total_orders: number;
}

interface PortfolioResult {
  engine: string;
  strategy_id: string;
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
  allocations: SymbolAllocationResult[];
  equity_curve: EquityPoint[];
}

interface AiReport {
  provider: string;
  grade: string;
  alpha_pct: number;
  summary: string;
  strengths: string[];
  risks: string[];
  recommendations: string[];
}

const DEFAULT_WATCHLIST: WatchlistItem[] = [
  { symbol: "AAPL", name: "Apple Inc.", category: "US Equity", venue: "XNAS" },
  { symbol: "NVDA", name: "NVIDIA Corp.", category: "US Equity", venue: "XNAS" },
  { symbol: "MSFT", name: "Microsoft Corp.", category: "US Equity", venue: "XNAS" },
  { symbol: "TSLA", name: "Tesla Inc.", category: "US Equity", venue: "XNAS" },
  { symbol: "AMZN", name: "Amazon.com Inc.", category: "US Equity", venue: "XNAS" },
  { symbol: "META", name: "Meta Platforms", category: "US Equity", venue: "XNAS" },
  { symbol: "SPY", name: "SPDR S&P 500 ETF", category: "ETF", venue: "ARCX" },
  { symbol: "QQQ", name: "Invesco QQQ Trust", category: "ETF", venue: "XNAS" },
];

export default function QuantWorkbench() {
  const [mode, setMode] = useState<Mode>("single");
  const [engineStatus, setEngineStatus] = useState<string>("Connecting...");
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>(DEFAULT_WATCHLIST);
  const [strategies, setStrategies] = useState<StrategyMeta[]>([]);

  // Single-asset state
  const [symbol, setSymbol] = useState<string>("AAPL");
  const [quote, setQuote] = useState<LiveQuote | null>(null);
  const [showTvChart, setShowTvChart] = useState<boolean>(true);

  // Portfolio state
  const [portfolioSymbols, setPortfolioSymbols] = useState<string[]>([
    "AAPL",
    "NVDA",
    "MSFT",
    "SPY",
  ]);
  const [portfolioResult, setPortfolioResult] = useState<PortfolioResult | null>(null);

  // Shared strategy & backtest config
  const [strategyId, setStrategyId] = useState<StrategyId>("ema_cross");
  const [startDate, setStartDate] = useState<string>("2024-01-01");
  const [endDate, setEndDate] = useState<string>("2025-12-31");
  const [initialCapital, setInitialCapital] = useState<number>(100000);
  const [dataSource, setDataSource] = useState<"yahoo" | "synthetic">("yahoo");
  const [params, setParams] = useState<Record<string, number>>({
    fast_ema_period: 10,
    slow_ema_period: 30,
    allocation_pct: 0.95,
  });

  const [loading, setLoading] = useState<boolean>(false);
  const [optimizing, setOptimizing] = useState<boolean>(false);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BacktestResult | null>(null);
  const [optResult, setOptResult] = useState<OptimizeResult | null>(null);
  const [aiReport, setAiReport] = useState<AiReport | null>(null);

  useEffect(() => {
    fetch(`${API_BASE}/health`)
      .then((r) => r.json())
      .then((d) => setEngineStatus(`${d.engine} v${d.engine_version}`))
      .catch(() => setEngineStatus("Backend Offline"));

    fetch(`${API_BASE}/market/watchlist`)
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.symbols)) setWatchlist(d.symbols);
      })
      .catch(() => {});

    fetch(`${API_BASE}/strategies`)
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.strategies)) setStrategies(d.strategies);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const cleanSym = symbol.trim().toUpperCase();
    if (!cleanSym) return;
    let active = true;
    fetch(`${API_BASE}/market/quote/${encodeURIComponent(cleanSym)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d) setQuote(d);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [symbol]);

  const currentStrategy = strategies.find((s) => s.id === strategyId);

  const handleStrategyChange = (nextId: StrategyId) => {
    setStrategyId(nextId);
    setOptResult(null);
    const found = strategies.find((s) => s.id === nextId);
    if (found) {
      const defaults: Record<string, number> = {};
      found.params.forEach((p) => {
        defaults[p.name] = p.default;
      });
      setParams(defaults);
    } else if (nextId === "rsi_reversion") {
      setParams({ rsi_period: 14, oversold: 35, overbought: 65, allocation_pct: 0.95 });
    } else if (nextId === "macd_momentum") {
      setParams({ fast_period: 12, slow_period: 26, signal_period: 9, allocation_pct: 0.95 });
    } else {
      setParams({ fast_ema_period: 10, slow_ema_period: 30, allocation_pct: 0.95 });
    }
  };

  const togglePortfolioSymbol = (sym: string) => {
    setPortfolioSymbols((prev) =>
      prev.includes(sym) ? prev.filter((item) => item !== sym) : [...prev, sym]
    );
  };

  const handleRunBacktest = async (overrideParams?: Record<string, number>) => {
    setLoading(true);
    setError(null);
    try {
      if (mode === "portfolio") {
        if (portfolioSymbols.length < 2) {
          throw new Error("Select at least 2 symbols for portfolio backtesting.");
        }
        const res = await fetch(`${API_BASE}/portfolio/backtest`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            symbols: portfolioSymbols,
            strategy_id: strategyId,
            start_date: startDate,
            end_date: endDate,
            initial_capital: Number(initialCapital),
            params: overrideParams || params,
            data_source: dataSource,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Portfolio backtest failed");
        setPortfolioResult(data);
      } else {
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
        if (!res.ok) throw new Error(data.detail || "Backtest request failed");
        setResult(data);
        setAiReport(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  const handleRunAiAnalysis = async () => {
    if (!result) return;
    setAnalyzing(true);
    try {
      const res = await fetch(`${API_BASE}/ai/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          symbol: result.symbol,
          strategy_id: result.strategy_id,
          metrics: result.metrics,
        }),
      });
      if (res.ok) {
        setAiReport(await res.json());
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const handleRunOptimize = async () => {
    setOptimizing(true);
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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setOptimizing(false);
    }
  };

  const fmtCurrency = (v: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 2,
    }).format(v);

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100">
      {/* Top Navigation */}
      <header className="border-b border-slate-800/80 bg-[#0d1321]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/15 ring-1 ring-emerald-500/40">
              <BarChart3 className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-white">
                JASTX Market <span className="text-emerald-400">Quant</span>
              </h1>
              <p className="text-xs text-slate-400">
                Open-Source US Equities &amp; Multi-Asset Trading Platform
              </p>
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900/90 p-1 text-xs">
            <button
              type="button"
              onClick={() => setMode("single")}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                mode === "single"
                  ? "bg-emerald-500/20 text-emerald-300"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <CandlestickChart className="h-3.5 w-3.5" />
              Single Asset
            </button>
            <button
              type="button"
              onClick={() => setMode("portfolio")}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                mode === "portfolio"
                  ? "bg-emerald-500/20 text-emerald-300"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Multi-Asset Portfolio
            </button>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/80 px-3 py-1.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  engineStatus.includes("Nautilus")
                    ? "bg-emerald-400 shadow-[0_0_8px_#34d399]"
                    : "bg-amber-400"
                }`}
              />
              <span className="font-mono text-slate-300">{engineStatus}</span>
            </div>

            <a
              href="https://www.jastxmarket.com/"
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1 text-slate-400 transition hover:text-emerald-400 sm:flex"
            >
              jastxmarket.com <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <a
              href="https://github.com/nazribenla/jastxmarket"
              target="_blank"
              rel="noreferrer"
              className="rounded-md border border-slate-700 bg-slate-800/60 px-3 py-1.5 font-medium text-slate-200 transition hover:border-emerald-500/50 hover:text-white"
            >
              GitHub
            </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-6 py-6 lg:grid-cols-12">
        {/* Left Control Panel */}
        <section className="space-y-5 rounded-xl border border-slate-800 bg-[#111827]/80 p-5 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
              {mode === "portfolio" ? "Portfolio Configuration" : "Backtest Configuration"}
            </h2>
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
          </div>

          {mode === "single" ? (
            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-400">US Ticker / ETF</label>
              <input
                type="text"
                value={symbol}
                onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                placeholder="e.g. AAPL, NVDA, SPY"
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-sm text-white outline-none focus:border-emerald-500"
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {watchlist.slice(0, 8).map((item) => (
                  <button
                    key={item.symbol}
                    type="button"
                    onClick={() => setSymbol(item.symbol)}
                    className={`rounded-md px-2 py-1 font-mono text-xs transition ${
                      symbol === item.symbol
                        ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/50"
                        : "bg-slate-800/80 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                    }`}
                  >
                    {item.symbol}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-400">
                Select Portfolio Basket ({portfolioSymbols.length} selected · Equal Weight)
              </label>
              <div className="flex flex-wrap gap-2">
                {watchlist.map((item) => {
                  const selected = portfolioSymbols.includes(item.symbol);
                  return (
                    <button
                      key={item.symbol}
                      type="button"
                      onClick={() => togglePortfolioSymbol(item.symbol)}
                      className={`rounded-md px-2.5 py-1.5 font-mono text-xs transition ${
                        selected
                          ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/60"
                          : "bg-slate-800/80 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                      }`}
                    >
                      {selected ? "✓ " : "+ "}
                      {item.symbol}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Strategy Selector */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-400">Strategy Engine</label>
            <select
              value={strategyId}
              onChange={(e) => handleStrategyChange(e.target.value as StrategyId)}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
            >
              <option value="ema_cross">EMA Trend Crossover (NautilusTrader)</option>
              <option value="rsi_reversion">RSI Mean Reversion (NautilusTrader)</option>
              <option value="macd_momentum">MACD Momentum Crossover (NautilusTrader)</option>
            </select>
            {currentStrategy && (
              <p className="text-xs leading-relaxed text-slate-400">
                {currentStrategy.description}
              </p>
            )}
          </div>

          {/* Dynamic Strategy Parameters */}
          <div className="grid grid-cols-2 gap-3">
            {Object.entries(params).map(([key, val]) => (
              <div key={key} className="space-y-1">
                <label className="block text-xs text-slate-400">{key.replaceAll("_", " ")}</label>
                <input
                  type="number"
                  step={key.includes("pct") ? "0.05" : "1"}
                  value={val}
                  onChange={(e) =>
                    setParams((prev) => ({ ...prev, [key]: Number(e.target.value) }))
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-sm text-white outline-none focus:border-emerald-500"
                />
              </div>
            ))}
          </div>

          {/* Date Range & Capital */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs text-slate-400">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-sm text-white outline-none focus:border-emerald-500"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs text-slate-400">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-sm text-white outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs text-slate-400">Initial Capital ($)</label>
              <input
                type="number"
                step="5000"
                value={initialCapital}
                onChange={(e) => setInitialCapital(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-sm text-white outline-none focus:border-emerald-500"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs text-slate-400">Market Data</label>
              <select
                value={dataSource}
                onChange={(e) => setDataSource(e.target.value as "yahoo" | "synthetic")}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-sm text-white outline-none focus:border-emerald-500"
              >
                <option value="yahoo">Yahoo Finance (Live)</option>
                <option value="synthetic">Synthetic (Offline Demo)</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
              {error}
            </div>
          )}

          {mode === "single" ? (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => handleRunBacktest()}
                disabled={loading || optimizing}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Play className="h-4 w-4 fill-current" />
                {loading ? "Running..." : "Run Backtest"}
              </button>
              <button
                type="button"
                onClick={handleRunOptimize}
                disabled={loading || optimizing}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-sky-500/50 bg-sky-500/15 px-4 py-2.5 text-sm font-semibold text-sky-300 transition hover:bg-sky-500/25 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" />
                {optimizing ? "Optimizing..." : "Grid Optimize"}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => handleRunBacktest()}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Layers className="h-4 w-4" />
              {loading ? "Running Portfolio Backtest..." : "Run Multi-Asset Portfolio"}
            </button>
          )}
        </section>

        {/* Right Analytics Dashboard */}
        <section className="space-y-6 lg:col-span-8">
          {mode === "single" ? (
            <>
              {/* Live Quote Bar + TradingView Toggle */}
              <div className="rounded-xl border border-slate-800 bg-[#111827]/80 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-4">
                    <span className="rounded-md bg-slate-800 px-2.5 py-1 font-mono text-sm font-bold text-white">
                      {symbol}
                    </span>
                    {quote && quote.symbol === symbol ? (
                      <div className="flex items-baseline gap-2.5 font-mono">
                        <span className="text-lg font-semibold text-white">
                          ${quote.price.toFixed(2)}
                        </span>
                        <span
                          className={`text-xs font-medium ${
                            quote.change >= 0 ? "text-emerald-400" : "text-rose-400"
                          }`}
                        >
                          {quote.change >= 0 ? "+" : ""}
                          {quote.change.toFixed(2)} ({quote.change_pct >= 0 ? "+" : ""}
                          {quote.change_pct.toFixed(2)}%)
                        </span>
                        <span className="hidden text-[11px] text-slate-500 sm:inline">
                          H: ${quote.high.toFixed(2)} · L: ${quote.low.toFixed(2)} · {quote.source}
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500">Loading latest quote...</span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowTvChart((v) => !v)}
                    className="flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs text-slate-300 transition hover:border-emerald-500/50 hover:text-white"
                  >
                    <CandlestickChart className="h-3.5 w-3.5 text-emerald-400" />
                    {showTvChart ? "Hide TradingView Chart" : "Show TradingView Chart"}
                  </button>
                </div>

                {showTvChart && (
                  <div className="mt-4">
                    <TradingViewChart symbol={symbol} />
                  </div>
                )}
              </div>

              {/* Grid Optimization Leaderboard */}
              {optResult && (
                <div className="rounded-xl border border-sky-500/30 bg-[#111827]/90 p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-sky-300">
                        Parameter Grid Optimization Leaderboard ({optResult.symbol})
                      </h3>
                      <p className="text-xs text-slate-400">
                        Evaluated {optResult.evaluated_sets} parameter sets on NautilusTrader ·
                        Ranked by Sharpe Ratio
                      </p>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-800 text-slate-400">
                        <tr>
                          <th className="py-2 pr-3">Rank</th>
                          <th className="py-2 pr-3">Parameters</th>
                          <th className="py-2 pr-3 text-right">Sharpe</th>
                          <th className="py-2 pr-3 text-right">Return</th>
                          <th className="py-2 pr-3 text-right">Max DD</th>
                          <th className="py-2 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 font-mono">
                        {optResult.results.slice(0, 6).map((row, i) => (
                          <tr key={i} className="hover:bg-slate-800/40">
                            <td className="py-2 pr-3 text-slate-400">#{i + 1}</td>
                            <td className="py-2 pr-3 text-slate-200">
                              {Object.entries(row.params)
                                .filter(([k]) => k !== "allocation_pct")
                                .map(([k, v]) => `${k.replace(/_period|_ema/g, "")}=${v}`)
                                .join(", ")}
                            </td>
                            <td className="py-2 pr-3 text-right text-sky-300">
                              {row.sharpe_ratio.toFixed(2)}
                            </td>
                            <td
                              className={`py-2 pr-3 text-right ${
                                row.total_return_pct >= 0 ? "text-emerald-400" : "text-rose-400"
                              }`}
                            >
                              {row.total_return_pct >= 0 ? "+" : ""}
                              {row.total_return_pct}%
                            </td>
                            <td className="py-2 pr-3 text-right text-rose-400">
                              {row.max_drawdown_pct}%
                            </td>
                            <td className="py-2 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setParams(row.params);
                                  handleRunBacktest(row.params);
                                }}
                                className="rounded bg-emerald-500/20 px-2 py-1 font-sans text-[11px] font-medium text-emerald-300 transition hover:bg-emerald-500/30"
                              >
                                Apply &amp; Run
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Single Asset Backtest Result */}
              {!result ? (
                <div className="flex min-h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#111827]/40 p-8 text-center">
                  <Activity className="mb-3 h-8 w-8 text-emerald-400/70" />
                  <h3 className="text-sm font-semibold text-slate-200">
                    Ready for Event-Driven Backtesting
                  </h3>
                  <p className="mt-1.5 max-w-md text-xs text-slate-400">
                    Click <span className="font-semibold text-emerald-400">Run Backtest</span> or{" "}
                    <span className="font-semibold text-sky-400">Grid Optimize</span> to evaluate
                    your strategy on the Rust-native NautilusTrader engine.
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    <KpiCard
                      label="Final Equity"
                      value={fmtCurrency(result.metrics.final_equity)}
                      sub={`Init ${fmtCurrency(result.metrics.initial_capital)}`}
                      positive={result.metrics.total_return_pct >= 0}
                    />
                    <KpiCard
                      label="Total Return"
                      value={`${result.metrics.total_return_pct >= 0 ? "+" : ""}${result.metrics.total_return_pct}%`}
                      sub={`Buy & Hold: ${result.metrics.benchmark_return_pct}%`}
                      positive={result.metrics.total_return_pct >= 0}
                    />
                    <KpiCard
                      label="Sharpe Ratio"
                      value={result.metrics.sharpe_ratio.toFixed(2)}
                      sub={`CAGR: ${result.metrics.cagr_pct}%`}
                      positive={result.metrics.sharpe_ratio >= 1}
                    />
                    <KpiCard
                      label="Max Drawdown"
                      value={`${result.metrics.max_drawdown_pct}%`}
                      sub={`${result.bars_processed} daily bars`}
                      positive={false}
                    />
                    <KpiCard
                      label="Win Rate"
                      value={`${result.metrics.win_rate_pct}%`}
                      sub={`${result.metrics.closed_positions} closed positions`}
                      positive={result.metrics.win_rate_pct >= 50}
                    />
                    <KpiCard
                      label="Executed Orders"
                      value={String(result.metrics.total_orders)}
                      sub={`${result.symbol} · ${result.venue}`}
                      positive={true}
                    />
                  </div>

                  {/* AI Quant Report Panel */}
                  <div className="rounded-xl border border-violet-500/30 bg-[#111827]/90 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <Bot className="h-4 w-4 text-violet-400" />
                        <h3 className="text-sm font-semibold text-violet-200">
                          AI Quant Attribution &amp; Diagnostics
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={handleRunAiAnalysis}
                        disabled={analyzing}
                        className="rounded-md bg-violet-500/20 px-3 py-1.5 text-xs font-medium text-violet-200 ring-1 ring-violet-500/40 transition hover:bg-violet-500/30 disabled:opacity-50"
                      >
                        {analyzing ? "Analyzing..." : aiReport ? "Refresh AI Report" : "Generate AI Report"}
                      </button>
                    </div>
                    {aiReport && (
                      <div className="mt-4 space-y-3 text-xs">
                        <div className="flex items-center gap-3">
                          <span className="rounded-md bg-violet-500/20 px-2.5 py-1 font-mono text-sm font-bold text-violet-300">
                            Grade {aiReport.grade}
                          </span>
                          <span className="text-slate-300">{aiReport.summary}</span>
                        </div>
                        <div className="grid grid-cols-1 gap-3 pt-1 md:grid-cols-2">
                          <div className="rounded-lg bg-slate-900/80 p-3">
                            <div className="mb-1.5 font-semibold text-emerald-400">Strengths</div>
                            <ul className="list-disc space-y-1 pl-4 text-slate-300">
                              {(aiReport.strengths.length ? aiReport.strengths : ["No standout strengths detected."]).map((s, i) => (
                                <li key={i}>{s}</li>
                              ))}
                            </ul>
                          </div>
                          <div className="rounded-lg bg-slate-900/80 p-3">
                            <div className="mb-1.5 font-semibold text-amber-400">Recommendations</div>
                            <ul className="list-disc space-y-1 pl-4 text-slate-300">
                              {aiReport.recommendations.map((r, i) => (
                                <li key={i}>{r}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <EquityAndDrawdownCharts
                    title={`Equity Curve vs. Buy & Hold (${result.symbol})`}
                    subtitle={`${result.start_date} to ${result.end_date} · Powered by ${result.engine}`}
                    data={result.equity_curve}
                  />

                  <div className="rounded-xl border border-slate-800 bg-[#111827]/80 p-5">
                    <h3 className="mb-3 text-sm font-semibold text-white">
                      Order Fills ({result.trades.length})
                    </h3>
                    <div className="max-h-64 overflow-y-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="sticky top-0 bg-[#111827] text-slate-400">
                          <tr className="border-b border-slate-800">
                            <th className="py-2 pr-4">Date</th>
                            <th className="py-2 pr-4">Side</th>
                            <th className="py-2 pr-4 text-right">Qty</th>
                            <th className="py-2 pr-4 text-right">Fill Price</th>
                            <th className="py-2 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/60 font-mono">
                          {result.trades.map((t, idx) => (
                            <tr key={`${t.date}-${idx}`} className="hover:bg-slate-800/40">
                              <td className="py-2 pr-4 text-slate-300">{t.date}</td>
                              <td className="py-2 pr-4">
                                <span
                                  className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                                    t.side.includes("BUY")
                                      ? "bg-emerald-500/15 text-emerald-400"
                                      : "bg-rose-500/15 text-rose-400"
                                  }`}
                                >
                                  {t.side}
                                </span>
                              </td>
                              <td className="py-2 pr-4 text-right text-slate-200">{t.quantity}</td>
                              <td className="py-2 pr-4 text-right text-slate-200">
                                ${t.price.toFixed(2)}
                              </td>
                              <td className="py-2 text-right text-slate-400">{t.status}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </>
          ) : !portfolioResult ? (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#111827]/40 p-10 text-center">
              <Layers className="mb-4 h-10 w-10 text-emerald-400/70" />
              <h3 className="text-base font-semibold text-slate-200">
                Multi-Asset Portfolio Backtesting
              </h3>
              <p className="mt-2 max-w-md text-sm text-slate-400">
                Select 2 to 10 US equities or ETFs on the left and click{" "}
                <span className="font-semibold text-emerald-400">Run Multi-Asset Portfolio</span> to
                simulate an equal-weight strategy basket on NautilusTrader.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <KpiCard
                  label="Portfolio Equity"
                  value={fmtCurrency(portfolioResult.metrics.final_equity)}
                  sub={`Init ${fmtCurrency(portfolioResult.metrics.initial_capital)}`}
                  positive={portfolioResult.metrics.total_return_pct >= 0}
                />
                <KpiCard
                  label="Portfolio Return"
                  value={`${portfolioResult.metrics.total_return_pct >= 0 ? "+" : ""}${portfolioResult.metrics.total_return_pct}%`}
                  sub={`Equal-Weight B&H: ${portfolioResult.metrics.benchmark_return_pct}%`}
                  positive={portfolioResult.metrics.total_return_pct >= 0}
                />
                <KpiCard
                  label="Portfolio Sharpe"
                  value={portfolioResult.metrics.sharpe_ratio.toFixed(2)}
                  sub={`CAGR: ${portfolioResult.metrics.cagr_pct}%`}
                  positive={portfolioResult.metrics.sharpe_ratio >= 1}
                />
                <KpiCard
                  label="Max Drawdown"
                  value={`${portfolioResult.metrics.max_drawdown_pct}%`}
                  sub={`${portfolioResult.symbols.length} assets`}
                  positive={false}
                />
                <KpiCard
                  label="Total Orders"
                  value={String(portfolioResult.metrics.total_orders)}
                  sub={portfolioResult.symbols.join(" · ")}
                  positive={true}
                />
              </div>

              <EquityAndDrawdownCharts
                title={`Portfolio Equity vs. Equal-Weight Buy & Hold (${portfolioResult.symbols.join(", ")})`}
                subtitle={`${portfolioResult.start_date} to ${portfolioResult.end_date} · Powered by ${portfolioResult.engine}`}
                data={portfolioResult.equity_curve}
              />

              <div className="rounded-xl border border-slate-800 bg-[#111827]/80 p-5">
                <h3 className="mb-3 text-sm font-semibold text-white">
                  Per-Asset Performance Attribution
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-800 text-slate-400">
                      <tr>
                        <th className="py-2 pr-3">Symbol</th>
                        <th className="py-2 pr-3 text-right">Allocated</th>
                        <th className="py-2 pr-3 text-right">Final Equity</th>
                        <th className="py-2 pr-3 text-right">PnL</th>
                        <th className="py-2 pr-3 text-right">Return</th>
                        <th className="py-2 pr-3 text-right">Sharpe</th>
                        <th className="py-2 pr-3 text-right">Max DD</th>
                        <th className="py-2 text-right">Orders</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-mono">
                      {portfolioResult.allocations.map((row) => (
                        <tr key={row.symbol} className="hover:bg-slate-800/40">
                          <td className="py-2 pr-3 font-semibold text-white">{row.symbol}</td>
                          <td className="py-2 pr-3 text-right text-slate-300">
                            {fmtCurrency(row.allocated_capital)}
                          </td>
                          <td className="py-2 pr-3 text-right text-slate-200">
                            {fmtCurrency(row.final_equity)}
                          </td>
                          <td
                            className={`py-2 pr-3 text-right ${
                              row.pnl >= 0 ? "text-emerald-400" : "text-rose-400"
                            }`}
                          >
                            {row.pnl >= 0 ? "+" : ""}
                            {fmtCurrency(row.pnl)}
                          </td>
                          <td
                            className={`py-2 pr-3 text-right ${
                              row.total_return_pct >= 0 ? "text-emerald-400" : "text-rose-400"
                            }`}
                          >
                            {row.total_return_pct >= 0 ? "+" : ""}
                            {row.total_return_pct}%
                          </td>
                          <td className="py-2 pr-3 text-right text-sky-300">
                            {row.sharpe_ratio.toFixed(2)}
                          </td>
                          <td className="py-2 pr-3 text-right text-rose-400">
                            {row.max_drawdown_pct}%
                          </td>
                          <td className="py-2 text-right text-slate-400">{row.total_orders}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}

function EquityAndDrawdownCharts({
  title,
  subtitle,
  data,
}: {
  title: string;
  subtitle: string;
  data: EquityPoint[];
}) {
  return (
    <>
      <div className="rounded-xl border border-slate-800 bg-[#111827]/80 p-5">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-white">{title}</h3>
          <p className="text-xs text-slate-400">{subtitle}</p>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="date" tick={{ fill: "#94a3b8", fontSize: 11 }} minTickGap={40} />
              <YAxis
                tick={{ fill: "#94a3b8", fontSize: 11 }}
                domain={["auto", "auto"]}
                tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f172a",
                  borderColor: "#334155",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="equity"
                name="Strategy Equity ($)"
                stroke="#10b981"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="benchmark"
                name="Buy & Hold ($)"
                stroke="#64748b"
                strokeWidth={1.5}
                strokeDasharray="4 4"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-[#111827]/80 p-5">
        <h3 className="mb-3 text-sm font-semibold text-white">Underwater Drawdown (%)</h3>
        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="date" tick={{ fill: "#94a3b8", fontSize: 11 }} minTickGap={40} />
              <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f172a",
                  borderColor: "#334155",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              />
              <Area
                type="monotone"
                dataKey="drawdown_pct"
                name="Drawdown %"
                stroke="#f43f5e"
                fill="#f43f5e"
                fillOpacity={0.18}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </>
  );
}

function KpiCard({
  label,
  value,
  sub,
  positive,
}: {
  label: string;
  value: string;
  sub: string;
  positive: boolean;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-[#111827]/80 p-4">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>{label}</span>
        {positive ? (
          <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
        ) : (
          <TrendingDown className="h-3.5 w-3.5 text-rose-400" />
        )}
      </div>
      <div className="mt-1.5 font-mono text-xl font-semibold text-white">{value}</div>
      <div className="mt-1 text-xs text-slate-400">{sub}</div>
    </div>
  );
}

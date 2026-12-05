"use client";

import React, { useState } from "react";
import { ArrowRightLeft, Check, Code2, Copy, Flame, Terminal } from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000/api/v1";

const PINE_TEMPLATES = [
  {
    name: "SuperTrend ATR (TV #1)",
    code: `//@version=5
strategy("SuperTrend ATR US Equities", overlay=true)
atrPeriod = input.int(10, "ATR Length")
factor = input.float(3.0, "Multiplier")

[supertrend, direction] = ta.supertrend(factor, atrPeriod)
if ta.change(direction) < 0
    strategy.entry("Long", strategy.long)
if ta.change(direction) > 0
    strategy.close("Long")`,
  },
  {
    name: "Connors RSI-2 Pullback",
    code: `//@version=5
strategy("RSI-2 Stock Trading Strategy", overlay=true)
maLength = input.int(100, "Trend EMA")
rsiLength = input.int(2, "RSI Length")
rsiLevel = input.int(15, "Oversold Level")

emaVal = ta.ema(close, maLength)
rsiVal = ta.rsi(close, rsiLength)
if close > emaVal and rsiVal < rsiLevel
    strategy.entry("Buy", strategy.long)
if close > high[1]
    strategy.close("Buy")`,
  },
  {
    name: "Donchian Turtle Breakout",
    code: `//@version=5
strategy("Donchian Turtle Channel", overlay=true)
entryLen = input.int(20, "Entry High Period")
exitLen = input.int(10, "Exit Low Period")

upper = ta.highest(high, entryLen)
lower = ta.lowest(low, exitLen)
if close > upper[1]
    strategy.entry("TurtleLong", strategy.long)
if close < lower[1]
    strategy.close("TurtleLong")`,
  },
  {
    name: "Bollinger Volatility Breakout",
    code: `//@version=5
strategy("Bollinger Bands Breakout", overlay=true)
length = input.int(20, "BB Length")
mult = input.float(2.0, "StdDev")

[basis, upper, lower] = ta.bb(close, length, mult)
if close > upper
    strategy.entry("BB_Long", strategy.long)
if close < basis
    strategy.close("BB_Long")`,
  },
];

interface PineTranspileResult {
  strategy_name: string;
  mapped_strategy_id: string;
  detected_indicators: string[];
  extracted_params: Record<string, number>;
  nautilus_python_code: string;
  backtest?: {
    symbol: string;
    bars_processed: number;
    telemetry?: { engine_runtime_ms?: number; lookahead_audit?: string };
    metrics: {
      final_equity: number;
      total_return_pct: number;
      benchmark_return_pct: number;
      sharpe_ratio: number;
      max_drawdown_pct: number;
      total_orders: number;
    };
    equity_curve: Array<{ date: string; equity: number; benchmark: number }>;
  };
}

export default function PineLabPanel({
  defaultSymbol,
  dataSource,
}: {
  defaultSymbol: string;
  dataSource: "yahoo" | "synthetic";
}) {
  const [symbol, setSymbol] = useState<string>(defaultSymbol || "NVDA");
  const [pineCode, setPineCode] = useState<string>(PINE_TEMPLATES[0].code);
  const [loading, setLoading] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PineTranspileResult | null>(null);

  const handleTranspile = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/pine/transpile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pine_code: pineCode,
          symbol: symbol.trim().toUpperCase(),
          start_date: "2024-01-01",
          end_date: "2025-12-31",
          initial_capital: 100000,
          data_source: dataSource,
          execute_backtest: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Pine transpilation failed");
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!result?.nautilus_python_code) return;
    navigator.clipboard.writeText(result.nautilus_python_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-5">
      {/* Banner & Templates */}
      <div className="terminal-panel flex flex-wrap items-center justify-between gap-4 rounded-xl border-violet-500/30 p-4">
        <div>
          <div className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-violet-400" />
            <h2 className="text-sm font-bold tracking-wide text-white">
              Pine Lab — TradingView Pine Script → NautilusTrader Rust Transpiler
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Paste any TradingView Pine v4/v5/v6 strategy to auto-compile into NautilusTrader Python
            and backtest offline with zero TradingView paywalls.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {PINE_TEMPLATES.map((tpl) => (
            <button
              key={tpl.name}
              type="button"
              onClick={() => setPineCode(tpl.code)}
              className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 transition hover:border-violet-400 hover:text-violet-200"
            >
              {tpl.name}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Dual Code Panes */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Left: Pine Script Input */}
        <div className="terminal-panel flex flex-col rounded-xl p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="font-mono text-xs font-bold text-amber-300">
              INPUT · TradingView Pine Script (v4/v5/v6)
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">Target Ticker:</span>
              <input
                type="text"
                value={symbol}
                onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                className="w-20 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-center font-mono text-xs font-bold text-white"
              />
            </div>
          </div>

          <textarea
            value={pineCode}
            onChange={(e) => setPineCode(e.target.value)}
            rows={13}
            spellCheck={false}
            className="w-full flex-1 rounded-lg border border-slate-800 bg-[#04070d] p-3 font-mono text-xs leading-relaxed text-amber-100 outline-none focus:border-violet-500"
          />

          <button
            type="button"
            onClick={handleTranspile}
            disabled={loading}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-violet-500 via-cyan-500 to-emerald-500 py-2.5 text-xs font-bold text-slate-950 shadow-lg shadow-violet-500/20 transition hover:brightness-110 disabled:opacity-60"
          >
            <ArrowRightLeft className="h-4 w-4" />
            {loading
              ? "Transpiling & Running NautilusTrader..."
              : "Transpile to NautilusTrader & Run Backtest"}
          </button>
        </div>

        {/* Right: Generated NautilusTrader Python Code */}
        <div className="terminal-panel flex flex-col rounded-xl p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-400">
              <Terminal className="h-3.5 w-3.5" />
              OUTPUT · NautilusTrader Python Strategy
            </span>
            {result && (
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 hover:text-white"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                {copied ? "Copied" : "Copy Python"}
              </button>
            )}
          </div>

          {result ? (
            <>
              <div className="mb-2.5 flex flex-wrap gap-1.5 font-mono text-[10px]">
                <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-emerald-300">
                  Engine: {result.mapped_strategy_id}
                </span>
                {result.detected_indicators.map((ind) => (
                  <span key={ind} className="rounded bg-violet-500/20 px-2 py-0.5 text-violet-300">
                    {ind}
                  </span>
                ))}
              </div>
              <pre className="flex-1 overflow-x-auto rounded-lg border border-slate-800 bg-[#04070d] p-3 font-mono text-xs leading-relaxed text-emerald-200">
                {result.nautilus_python_code}
              </pre>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-slate-800 bg-[#04070d]/60 p-8 text-center">
              <Flame className="mb-2 h-8 w-8 text-violet-400/60" />
              <p className="text-xs text-slate-400">
                Click <strong className="text-emerald-400">Transpile &amp; Run Backtest</strong> to
                compile Pine Script into Rust-backed NautilusTrader Python code.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Live NautilusTrader Backtest Verification for Transpiled Pine Strategy */}
      {result?.backtest && (
        <div className="terminal-panel rounded-xl p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-white">
                Transpiled Strategy Backtest · {result.strategy_name} on {result.backtest.symbol}
              </h3>
              <p className="font-mono text-xs text-emerald-400">
                Return: {result.backtest.metrics.total_return_pct >= 0 ? "+" : ""}
                {result.backtest.metrics.total_return_pct}% · Sharpe:{" "}
                {result.backtest.metrics.sharpe_ratio} · Max DD:{" "}
                {result.backtest.metrics.max_drawdown_pct}% · Orders:{" "}
                {result.backtest.metrics.total_orders} ·{" "}
                {result.backtest.telemetry?.engine_runtime_ms ?? 0}ms
              </p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={result.backtest.equity_curve}>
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
                  name="Transpiled Strategy ($)"
                  stroke="#8b5cf6"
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
        </div>
      )}
    </div>
  );
}

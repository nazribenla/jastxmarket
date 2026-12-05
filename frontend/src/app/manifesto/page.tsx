import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Code2,
  Cpu,
  Database,
  ExternalLink,
  Layers,
  Radar,
  ShieldCheck,
} from "lucide-react";

const SIX_PILLARS = [
  {
    num: "01",
    tag: "PINELAB COMPILER",
    title: "PineLab — TradingView Fusion & Pine Script → Rust Transpiler",
    desc: "Paste any TradingView Pine Script v4/v5/v6 strategy to compile it directly into production-ready NautilusTrader Python/Rust modules. Natively bundled with 7 institutional strategies (ATR SuperTrend, Connors RSI-2, Donchian Turtle, Bollinger Breakout) for zero-look-ahead-bias local backtesting with zero chart paywalls.",
    icon: Code2,
    accent: "text-[#00f5a0]",
  },
  {
    num: "02",
    tag: "60 FPS VIRIDIS ENGINE",
    title: "TradingView-Native Liquidity & Liquidation Heatmap",
    desc: "An X-ray radar for institutional order flow. Projects forced liquidation clusters and stop-hunt zones directly behind your candles across US equities, ETFs, and derivatives—detecting stop-sweep absorption in real time and alerting the AI Desk before price reacts.",
    icon: Radar,
    accent: "text-[#38bdf8]",
  },
  {
    num: "03",
    tag: "ADVERSARIAL MULTI-AGENT",
    title: "AI-Desk — 4-Agent Autonomous Investment Committee",
    desc: "Instead of letting a single LLM blindly place trades, JASTX orchestrates four specialized agents: Macro VIX Regime Sentinel, Technical RSI-2 Scanner, Chief Risk Officer (with deterministic veto power), and AI Strategy Architect—converting natural-language research intent into verified Rust backtests.",
    icon: Bot,
    accent: "text-[#a78bfa]",
  },
  {
    num: "04",
    tag: "100% CODE PARITY",
    title: "NautilusTrader Rust-Native Deterministic Execution Core",
    desc: "Powered by a nanosecond-class, event-driven Rust Order Management System (OMS) and backtester, JASTX guarantees 100% backtest-to-live code parity and strict zero-look-ahead-bias enforcement.",
    icon: Cpu,
    accent: "text-[#00f5a0]",
  },
  {
    num: "05",
    tag: "SUB-MILLISECOND VERSIONED DB",
    title: "Man Group ArcticDB Institutional Data Store",
    desc: "Built on ArcticDB—the institutional DataFrame engine pioneered by Man Group—providing local storage for US equities and ETFs with automatic snapshot versioning and sub-millisecond reads for full research reproducibility.",
    icon: Database,
    accent: "text-[#2563eb]",
  },
  {
    num: "06",
    tag: "DEFENSE-IN-DEPTH CUSTODY",
    title: "Capital Vault — Hard-Coded Risk & Execution Firewall",
    desc: "Every autonomous order routed to Interactive Brokers (IBKR) passes through an isolated, deterministic risk gate featuring real-time 1D VaR (95%), CVaR tail-risk analytics, Half-Kelly sizing, single-order notional caps, daily loss circuit breakers, and dynamic VIX cash floors (10%–50%).",
    icon: ShieldCheck,
    accent: "text-[#34d399]",
  },
];

export default function ManifestoPage() {
  return (
    <div className="min-h-screen bg-[#050507] text-slate-200">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#050507]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <img src="/logo.png" alt="JASTX Market Logo" className="h-9 w-9 object-contain" />
            <span className="font-mono text-sm font-bold tracking-[0.16em] text-white">
              JASTX<span className="text-[#2563eb]">_MARKET</span>
            </span>
          </Link>

          <div className="flex items-center gap-3 text-xs">
            <a
              href="https://jastx.com"
              target="_blank"
              rel="noreferrer"
              className="hidden font-mono text-[11px] text-slate-400 hover:text-white sm:inline-block"
            >
              JASTX.COM
            </a>
            <a
              href="https://www.jastxmarket.com/"
              target="_blank"
              rel="noreferrer"
              className="hidden rounded-sm border border-[#2563eb]/50 bg-[#2563eb]/15 px-3 py-1.5 font-mono text-[11px] font-semibold text-blue-300 hover:bg-[#2563eb]/25 sm:inline-block"
            >
              TRADING PORTAL
            </a>
            <Link
              href="/terminal"
              className="rounded-sm bg-gradient-to-r from-[#00f5a0] to-[#00d9f5] px-3.5 py-1.5 font-mono text-[11px] font-extrabold text-[#050507] transition hover:brightness-110"
            >
              TERMINAL
            </Link>
            <a
              href="https://github.com/nazribenla/jastxmarket"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 rounded-sm border border-white/15 bg-white/[0.03] px-3 py-1.5 font-mono text-[11px] text-slate-200 hover:border-white/30"
            >
              GITHUB <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-6 pb-16 pt-20 text-center">
        <div className="mb-6 inline-flex items-center gap-2 rounded-sm border border-[#00f5a0]/30 bg-[#00f5a0]/[0.05] px-4 py-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#00f5a0]">
          <span>SYSTEM RESEARCH OVERVIEW</span>
          <span className="text-slate-500">·</span>
          <span>NOKI AUTOMATED QUANTITATIVE RESEARCH GROUP</span>
        </div>

        <h1 className="mx-auto max-w-4xl font-display text-4xl font-bold leading-[1.06] tracking-[-0.03em] text-white sm:text-6xl">
          Retail Trades Noise.
          <span className="mt-1 block text-[#2563eb]">We Trade AI &amp; Deterministic Code.</span>
        </h1>

        <p className="mx-auto mt-6 max-w-3xl text-base leading-relaxed text-slate-400 sm:text-lg">
          Born from the core engineering and quantitative DNA of TradingView,{" "}
          <strong className="text-white">JASTX Market</strong> unifies multi-dimensional market
          perception, autonomous multi-agent reasoning, deterministic Rust execution, and a
          hard-coded capital risk vault into a single 100% open-source architecture—eliminating the
          technological divide between top-tier hedge funds and independent builders.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/terminal"
            className="inline-flex items-center gap-2 rounded-sm bg-gradient-to-r from-[#00f5a0] to-[#00d9f5] px-6 py-3 font-mono text-xs font-extrabold uppercase tracking-[0.14em] text-[#050507] transition hover:brightness-110"
          >
            LAUNCH QUANT TERMINAL <ArrowRight className="h-4 w-4" />
          </Link>
          <a
            href="https://github.com/nazribenla/jastxmarket/blob/main/docs/RESEARCH_OVERVIEW.md"
            target="_blank"
            rel="noreferrer"
            className="rounded-sm border border-white/15 bg-white/[0.03] px-6 py-3 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-slate-200 transition hover:border-white/30"
          >
            READ WHITEPAPER ON GITHUB
          </a>
        </div>

        {/* 3-Column Showcase Videos */}
        <div className="mx-auto mt-14 grid max-w-5xl grid-cols-1 gap-5 md:grid-cols-3">
          {[
            { src: "/media/demo.mp4", label: "Showcase 01 · AI Quant Execution" },
            { src: "/media/demo2.mp4", label: "Showcase 02 · Real-Time Signals" },
            { src: "/media/demo3.mp4", label: "Showcase 03 · Autonomous Workflow" },
          ].map((vid) => (
            <div key={vid.src} className="alien-card overflow-hidden rounded-xl p-2">
              <video
                src={vid.src}
                controls
                autoPlay
                loop
                muted
                playsInline
                className="w-full rounded-lg"
              />
              <div className="px-2 pb-1 pt-2 font-mono text-[10.5px] font-semibold text-[#00f5a0]">
                {vid.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Six Core Architectural Pillars */}
      <section className="mx-auto max-w-6xl px-6 py-12">
        <div className="mb-10">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#00f5a0]">
            SECTION I · ARCHITECTURE DEEP DIVE
          </div>
          <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
            Six Core Architectural Pillars
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {SIX_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.num} className="alien-card rounded-xl p-6">
                <div className="flex items-center justify-between">
                  <span className={`font-mono text-[10.5px] font-bold tracking-[0.16em] ${item.accent}`}>
                    {item.num} · {item.tag}
                  </span>
                  <Icon className={`h-5 w-5 ${item.accent}`} />
                </div>
                <h3 className="mt-3 font-display text-xl font-bold text-white">{item.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-400">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Panoramic 3-Layer Architecture */}
      <section className="mx-auto max-w-6xl px-6 py-12">
        <div className="alien-card rounded-2xl p-8">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2563eb]">
                SYSTEM BLUEPRINT
              </span>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                Panoramic Three-Layer Architecture
              </h2>
            </div>
            <Layers className="h-6 w-6 text-[#00f5a0]" />
          </div>

          <div className="space-y-4 font-mono text-xs">
            <div className="rounded-xl border border-[#00f5a0]/25 bg-[#00f5a0]/[0.04] p-4">
              <div className="mb-2 font-bold text-[#00f5a0]">
                LAYER 1 · PERCEPTION &amp; TRADINGVIEW NATIVE FUSION
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-black/70 p-3 text-slate-200">
                  TradingView Real-Time Charts &amp; 60 FPS Liquidity Heatmap
                </div>
                <div className="rounded-lg bg-black/70 p-3 text-slate-200">
                  Pine Lab Transpiler (Pine v4/v5/v6 → Nautilus Python)
                </div>
                <div className="rounded-lg bg-black/70 p-3 text-slate-200">
                  Finnhub Multi-Key + Yahoo Feed &amp; US Signal Radar
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#2563eb]/30 bg-[#2563eb]/[0.05] p-4">
              <div className="mb-2 font-bold text-blue-300">
                LAYER 2 · HIGH-THROUGHPUT AI &amp; DATA ENGINE
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-black/70 p-3 text-slate-200">
                  Man Group ArcticDB (Versioned Time-Series Store)
                </div>
                <div className="rounded-lg bg-black/70 p-3 text-slate-200">
                  4-Agent AI Committee (Macro · Tech · Risk · Architect)
                </div>
                <div className="rounded-lg bg-black/70 p-3 text-slate-200">
                  NautilusTrader Rust Core (Strict Event-Driven OMS)
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-violet-500/30 bg-violet-500/[0.05] p-4">
              <div className="mb-2 font-bold text-violet-300">
                LAYER 3 · INSTITUTIONAL SECURITY &amp; CAPITAL VAULT
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-black/70 p-3 text-slate-200">
                  GS-Style Risk Matrix (VaR 95% · CVaR · Sortino · Kelly)
                </div>
                <div className="rounded-lg bg-black/70 p-3 text-slate-200">
                  Isolated Capital Vault (Daily Loss Breaker · Cash Floor)
                </div>
                <div className="rounded-lg bg-black/70 p-3 text-slate-200">
                  IBKR Execution Gate (Paper/Live TradingNode)
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.06] py-12 text-center">
        <p className="font-display text-sm font-bold text-white">
          The codebase is open. The new era begins now.
        </p>
        <p className="mt-1 font-mono text-xs text-slate-500">
          JASTX Market · Built by the NOKI Automated Quantitative Research Group · MIT License
        </p>
      </footer>
    </div>
  );
}

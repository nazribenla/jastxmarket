import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Bot,
  Code2,
  Cpu,
  Database,
  ExternalLink,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";

const MARQUEE_ITEMS = [
  "TRADINGVIEW PINE SCRIPT -> RUST TRANSPILER",
  "NAUTILUSTRADER DETERMINISTIC EVENT ENGINE",
  "MAN GROUP ARCTICDB VERSIONED STORAGE",
  "4-AGENT AI INVESTMENT COMMITTEE",
  "GOLDMAN-STYLE VAR / CVAR / KELLY RISK MATRIX",
  "ISOLATED CAPITAL VAULT & CIRCUIT BREAKERS",
];

const FRAMEWORK_MODULES = [
  {
    code: "JASTX / AI-DESK",
    eyebrow: "4-AGENT AUTONOMOUS REASONING",
    title: "AI Investment Committee",
    desc: "Macro VIX Regime Sentinel, Technical RSI-2 Scanner, GS Chief Risk Officer, and AI Strategy Architect collaborate in real time to convert natural-language intent into verified Rust backtests.",
    video: "/media/demo.mp4",
    accent: "text-[#00f5a0]",
  },
  {
    code: "JASTX / PINE-LAB",
    eyebrow: "NATIVE TRADINGVIEW HERITAGE",
    title: "Pine Script to Rust Transpiler",
    desc: "Paste any TradingView Pine Script v4/v5/v6 strategy to compile directly into NautilusTrader Python—unlocking offline multi-year backtesting with zero chart paywalls.",
    video: "/media/demo2.mp4",
    accent: "text-[#38bdf8]",
  },
  {
    code: "JASTX / VAULT",
    eyebrow: "DEFENSE-IN-DEPTH CAPITAL GUARD",
    title: "Capital Vault & Circuit Breakers",
    desc: "Deterministic daily loss limits, single-order notional caps, VIX dynamic cash floors (10%–50%), and strict IBKR Paper/Live port gates protect every autonomous execution.",
    video: "/media/demo3.mp4",
    accent: "text-[#818cf8]",
  },
];

const CORE_ENGINES = [
  {
    badge: "ENGINE 01",
    name: "NautilusTrader",
    sub: "Rust-Native Execution Core",
    desc: "Nanosecond-class deterministic event-driven OMS & backtester ensuring 100% backtest-to-live code parity with strict zero look-ahead bias audits.",
    icon: Cpu,
    color: "text-[#00f5a0]",
  },
  {
    badge: "ENGINE 02",
    name: "ArcticDB",
    sub: "Man Group Versioned Data Store",
    desc: "Institutional-grade DataFrame database storing US equities and ETFs locally with automatic snapshot versioning and sub-millisecond reads.",
    icon: Database,
    color: "text-[#2563eb]",
  },
  {
    badge: "ENGINE 03",
    name: "PineLab",
    sub: "Full-Spectrum TradingView Fusion",
    desc: "Native support for ATR SuperTrend, Connors RSI-2, Donchian Turtle, Bollinger Breakout, MACD, and custom Pine Script v4/v5/v6 strategies.",
    icon: Code2,
    color: "text-[#00d9f5]",
  },
  {
    badge: "ENGINE 04",
    name: "CapitalVault",
    sub: "Institutional Risk & Custody Gate",
    desc: "Real-time 1D VaR (95%), CVaR tail-risk analytics, Sortino/Calmar ratios, Half-Kelly sizing, and hard-coded IBKR TradingNode risk circuit breakers.",
    icon: ShieldCheck,
    color: "text-[#a78bfa]",
  },
];

export default function JastxHomePage() {
  return (
    <div className="min-h-screen bg-[#050507] text-slate-200">
      {/* Subtle Alien-style Ambient Glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full bg-[#00f5a0]/[0.06] blur-[140px]" />
        <div className="absolute right-0 top-1/4 h-[480px] w-[480px] rounded-full bg-[#2563eb]/[0.07] blur-[150px]" />
      </div>

      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#050507]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-white/10 bg-white/[0.03]">
              <Zap className="h-4 w-4 text-[#00f5a0]" />
            </div>
            <span className="font-mono text-sm font-bold tracking-[0.16em] text-white">
              JASTX<span className="text-[#2563eb]">_MARKET</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-xs font-medium text-slate-400 md:flex">
            <a href="#framework" className="transition hover:text-white">
              Framework
            </a>
            <a href="#engines" className="transition hover:text-white">
              Core Engines
            </a>
            <Link href="/terminal" className="transition hover:text-white">
              AI Terminal
            </Link>
            <Link href="/manifesto" className="transition hover:text-white">
              Manifesto
            </Link>
            <a
              href="https://jastx.com"
              target="_blank"
              rel="noreferrer"
              className="transition hover:text-white"
            >
              Project Home
            </a>
            <a
              href="https://www.jastxmarket.com/"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 text-[#00f5a0] transition hover:brightness-110"
            >
              Trading Portal <ExternalLink className="h-3 w-3" />
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <a
              href="https://github.com/nazribenla/jastxmarket"
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1.5 rounded border border-blue-500/30 bg-blue-500/10 px-3 py-1.5 font-mono text-[11px] font-semibold tracking-wider text-blue-300 transition hover:bg-blue-500/20 sm:flex"
            >
              <BookOpen className="h-3.5 w-3.5" />
              DOCUMENTATION
            </a>
            <Link
              href="/terminal"
              className="rounded bg-gradient-to-r from-[#00f5a0] to-[#00d9f5] px-3.5 py-1.5 font-mono text-[11px] font-bold tracking-wider text-[#050507] transition hover:brightness-110"
            >
              TERMINAL
            </Link>
          </div>
        </div>
      </header>

      {/* HERO SECTION (AlienAlgorithms Asymmetric Dark Aesthetic) */}
      <section className="relative mx-auto max-w-7xl px-6 pb-20 pt-20 lg:pt-28">
        <div className="grid grid-cols-1 items-center gap-14 lg:grid-cols-12">
          {/* Left Copy */}
          <div className="lg:col-span-7">
            <div className="mb-7 inline-flex items-center gap-2 rounded-sm border border-[#00f5a0]/30 bg-[#00f5a0]/[0.05] px-3 py-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#00f5a0]">
              <Sparkles className="h-3 w-3" />
              NOKI AUTOMATED QUANTITATIVE RESEARCH GROUP · JASTX.COM
            </div>

            <h1 className="font-display text-5xl font-bold leading-[1.04] tracking-[-0.03em] text-white sm:text-6xl lg:text-[68px]">
              Retail Trades Noise
              <span className="mt-1 block text-[#2563eb]">We Trade AI Code</span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-relaxed text-slate-400">
              Born from the core DNA of TradingView.{" "}
              <strong className="font-semibold text-slate-200">JASTX Market</strong> is a 100%
              open-source institutional AI quantitative system engineered to automate market
              perception, autonomous multi-agent reasoning, and deterministic Rust execution.
            </p>

            <p className="mt-3 max-w-xl text-sm text-slate-400">
              Built on <span className="font-medium text-[#00d9f5]">NautilusTrader Rust</span>,{" "}
              <span className="font-medium text-[#00f5a0]">Man Group ArcticDB</span>, and an
              isolated <span className="font-medium text-blue-400">Capital Vault</span>.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                href="/terminal"
                className="inline-flex items-center gap-2.5 rounded-sm bg-gradient-to-r from-[#00f5a0] to-[#00d9f5] px-6 py-3.5 font-mono text-xs font-extrabold uppercase tracking-[0.14em] text-[#050507] shadow-[0_0_30px_rgba(0,245,160,0.22)] transition hover:brightness-110"
              >
                LAUNCH TERMINAL <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="https://www.jastxmarket.com/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-sm border border-[#2563eb]/60 bg-[#2563eb]/15 px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.14em] text-blue-300 transition hover:bg-[#2563eb]/25"
              >
                TRADING PORTAL <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href="https://github.com/nazribenla/jastxmarket"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-sm border border-white/15 bg-white/[0.02] px-5 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-slate-200 transition hover:border-white/30 hover:bg-white/[0.05]"
              >
                GITHUB <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            {/* 3-Column Signature Metrics / Modules Strip */}
            <div className="mt-14 grid max-w-lg grid-cols-3 divide-x divide-white/10 border-t border-white/[0.07] pt-7">
              <div className="pr-4">
                <div className="font-display text-2xl font-bold text-[#00f5a0]">RUST</div>
                <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500">
                  NAUTILUS CORE
                </div>
              </div>
              <div className="px-4">
                <div className="font-display text-2xl font-bold text-[#00d9f5]">ARCTIC</div>
                <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500">
                  VERSIONED DB
                </div>
              </div>
              <div className="pl-4">
                <div className="font-display text-2xl font-bold text-[#34d399]">4-AGENT</div>
                <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500">
                  AI QUANT DESK
                </div>
              </div>
            </div>
          </div>

          {/* Right Interactive Preview Card */}
          <div className="lg:col-span-5">
            <div className="alien-card overflow-hidden rounded-xl p-3 shadow-2xl">
              <div className="mb-2.5 flex items-center justify-between px-1 font-mono text-[10px] text-slate-400">
                <span className="flex items-center gap-1.5 text-[#00f5a0]">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#00f5a0]" />
                  JASTX.COM · LIVE AI EXECUTION ENGINE
                </span>
                <span>v0.4.0 OPEN-SOURCE</span>
              </div>
              <div className="overflow-hidden rounded-lg border border-white/[0.08] bg-black">
                <video
                  src="/media/demo.mp4"
                  autoPlay
                  loop
                  muted
                  playsInline
                  controls
                  className="w-full"
                />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-[10px]">
                <div className="rounded border border-white/[0.06] bg-white/[0.02] p-2">
                  <div className="text-slate-500">LOOK-AHEAD</div>
                  <div className="mt-0.5 font-bold text-[#00f5a0]">ZERO BIAS</div>
                </div>
                <div className="rounded border border-white/[0.06] bg-white/[0.02] p-2">
                  <div className="text-slate-500">STRATEGIES</div>
                  <div className="mt-0.5 font-bold text-white">7 NATIVE + PINE</div>
                </div>
                <div className="rounded border border-white/[0.06] bg-white/[0.02] p-2">
                  <div className="text-slate-500">VAULT GATE</div>
                  <div className="mt-0.5 font-bold text-blue-400">ISOLATED</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Horizontal Capability Ticker Bar */}
      <div className="border-y border-white/[0.06] bg-[#07090e] py-3.5">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 font-mono text-[10.5px] tracking-[0.14em] text-slate-400">
          {MARQUEE_ITEMS.slice(0, 4).map((item) => (
            <span key={item} className="flex items-center gap-2">
              <span className="h-1 w-1 rounded-full bg-[#00f5a0]" />
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* SECTION 2: INSTITUTIONAL AI FRAMEWORK (3-Column Top-Lit Dark Cards) */}
      <section id="framework" className="relative mx-auto max-w-7xl px-6 py-24">
        <div className="mb-14 max-w-3xl">
          <div className="mb-3 flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#00f5a0]">
            <span className="h-1.5 w-1.5 bg-[#00f5a0]" />
            PROFESSIONAL AI QUANT SOFTWARE
          </div>
          <h2 className="font-display text-4xl font-bold tracking-[-0.02em] text-white sm:text-5xl">
            <span className="text-[#2563eb]">Institutional</span> AI Quant Framework
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-400">
            Engineered by the <strong className="text-slate-200">NOKI Research Group</strong> to
            eliminate the technological divide between hedge funds and independent builders—uniting
            TradingView indicators, Rust execution, and autonomous AI agents in one unified system.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {FRAMEWORK_MODULES.map((mod) => (
            <div key={mod.code} className="alien-card flex flex-col overflow-hidden rounded-xl p-5">
              <div className="relative mb-5 overflow-hidden rounded-lg border border-white/[0.07] bg-black">
                <video
                  src={mod.video}
                  autoPlay
                  loop
                  muted
                  playsInline
                  controls
                  className="aspect-[4/5] w-full object-cover"
                />
                <span className="absolute bottom-2.5 right-2.5 rounded bg-black/80 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[#00f5a0] backdrop-blur">
                  {mod.code}
                </span>
              </div>

              <div className={`font-mono text-[10px] font-bold uppercase tracking-[0.16em] ${mod.accent}`}>
                {mod.eyebrow}
              </div>
              <h3 className="mt-2 font-display text-xl font-bold text-white">{mod.title}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-400">{mod.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 3: CORE ENGINES DEEP DIVE */}
      <section id="engines" className="border-t border-white/[0.06] bg-[#06070b] py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
            <div>
              <div className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2563eb]">
                OPEN-SOURCE INFRASTRUCTURE
              </div>
              <h2 className="font-display text-4xl font-bold tracking-[-0.02em] text-white sm:text-5xl">
                Four Flagship Engines.
                <span className="block text-slate-400">Zero Paywalls.</span>
              </h2>
            </div>
            <Link
              href="/terminal"
              className="inline-flex items-center gap-2 rounded-sm border border-[#00f5a0]/40 bg-[#00f5a0]/10 px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#00f5a0] transition hover:bg-[#00f5a0]/20"
            >
              OPEN QUANT TERMINAL <Terminal className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {CORE_ENGINES.map((eng) => {
              const Icon = eng.icon;
              return (
                <div key={eng.name} className="alien-card rounded-xl p-7">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold tracking-[0.18em] text-slate-500">
                      {eng.badge}
                    </span>
                    <Icon className={`h-5 w-5 ${eng.color}`} />
                  </div>
                  <div className="mt-4 flex items-baseline gap-3">
                    <h3 className="font-display text-3xl font-bold text-white">{eng.name}</h3>
                    <span className={`font-mono text-xs font-semibold ${eng.color}`}>
                      {eng.sub}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-400">{eng.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 4: FINAL CTA */}
      <section className="relative mx-auto max-w-7xl px-6 py-24 text-center">
        <div className="alien-card mx-auto max-w-4xl rounded-2xl px-8 py-16">
          <div className="mb-4 inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#00f5a0]">
            <Lock className="h-3.5 w-3.5" /> MIT LICENSED · 100% OPEN-SOURCE
          </div>
          <h2 className="font-display text-4xl font-bold tracking-[-0.02em] text-white sm:text-5xl">
            Read liquidity before the market reacts.
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
            The codebase is open. Deploy JASTX Market locally via Docker Compose in 60 seconds,
            transpile your TradingView Pine strategies into Rust, and let the 4-Agent Committee
            audit every trade.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/terminal"
              className="inline-flex items-center gap-2 rounded-sm bg-gradient-to-r from-[#00f5a0] to-[#00d9f5] px-7 py-3.5 font-mono text-xs font-extrabold uppercase tracking-[0.14em] text-[#050507] transition hover:brightness-110"
            >
              LAUNCH JASTX TERMINAL <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/manifesto"
              className="inline-flex items-center gap-2 rounded-sm border border-white/15 bg-white/[0.03] px-7 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-slate-200 transition hover:border-white/30"
            >
              READ NOKI MANIFESTO
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-white/[0.06] bg-[#040406] py-12">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-6 text-xs text-slate-500">
          <div>
            <div className="font-mono font-bold tracking-[0.16em] text-white">
              JASTX<span className="text-[#2563eb]">_MARKET</span> · JASTX.COM
            </div>
            <p className="mt-1">
              Built by the NOKI Automated Quantitative Research Group · MIT License
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 font-mono text-[11px]">
            <a href="https://jastx.com" target="_blank" rel="noreferrer" className="hover:text-white">
              JASTX.COM
            </a>
            <a
              href="https://www.jastxmarket.com/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white"
            >
              JASTXMARKET.COM
            </a>
            <Link href="/terminal" className="hover:text-white">
              TERMINAL
            </Link>
            <Link href="/manifesto" className="hover:text-white">
              MANIFESTO
            </Link>
            <a
              href="https://github.com/nazribenla/jastxmarket"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white"
            >
              GITHUB
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

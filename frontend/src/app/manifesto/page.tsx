import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Code2,
  Cpu,
  Database,
  ExternalLink,
  Layers,
  ShieldCheck,
  Zap,
} from "lucide-react";

export default function ManifestoPage() {
  return (
    <div className="min-h-screen text-slate-100">
      {/* Top Bar */}
      <header className="border-b border-slate-800/80 bg-[#060b16]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/20 ring-1 ring-emerald-400/50">
              <Zap className="h-4 w-4 text-emerald-400" />
            </div>
            <span className="font-mono text-sm font-bold tracking-wider text-white">
              JASTX <span className="text-emerald-400">MARKET</span>
            </span>
          </Link>

          <div className="flex items-center gap-3 text-xs">
            <a
              href="https://jastx.com"
              target="_blank"
              rel="noreferrer"
              className="hidden text-slate-400 hover:text-white sm:inline-block"
            >
              jastx.com
            </a>
            <a
              href="https://www.jastxmarket.com/"
              target="_blank"
              rel="noreferrer"
              className="hidden rounded-md border border-blue-500/40 bg-blue-500/10 px-3 py-1.5 font-medium text-blue-300 hover:bg-blue-500/20 sm:inline-block"
            >
              Trading Portal
            </a>
            <Link
              href="/terminal"
              className="rounded-md bg-emerald-500 px-3.5 py-1.5 font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              Launch Quant Terminal
            </Link>
            <a
              href="https://github.com/nazribenla/jastxmarket"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 font-medium text-slate-200 hover:border-emerald-500/50"
            >
              GitHub <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-6 pb-16 pt-20 text-center">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 font-mono text-xs font-semibold text-emerald-300">
          <span>NOKI AUTOMATED QUANTITATIVE RESEARCH GROUP</span>
          <span className="text-slate-500">·</span>
          <span>100% OPEN-SOURCE</span>
        </div>

        <h1 className="mx-auto max-w-4xl bg-gradient-to-b from-white via-slate-100 to-slate-400 bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-6xl">
          Born from the Core DNA of TradingView.
          <span className="mt-2 block bg-gradient-to-r from-emerald-400 via-cyan-300 to-violet-400 bg-clip-text text-transparent">
            Pioneering the AI Era of Global Quantitative Trading.
          </span>
        </h1>

        <p className="mx-auto mt-6 max-w-3xl text-base leading-relaxed text-slate-300 sm:text-lg">
          We are the <strong className="text-white">NOKI Automated Quantitative Research Group</strong>
          —an elite engineering and quant team rooted directly within the TradingView ecosystem. To
          meet the paradigm shift driven by frontier AI models and autonomous agents, we architected{" "}
          <strong className="text-emerald-400">JASTX Market</strong> from the ground up and released
          it 100% open-source to empower the global developer and trading community.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/terminal"
            className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-emerald-500 to-cyan-500 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-110"
          >
            Launch Quant Terminal <ArrowRight className="h-4 w-4" />
          </Link>
          <a
            href="https://github.com/nazribenla/jastxmarket"
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border border-slate-700 bg-slate-900/90 px-6 py-3 text-sm font-semibold text-white transition hover:border-emerald-500/50"
          >
            Explore Codebase on GitHub
          </a>
        </div>

        {/* 3-Column Showcase Videos */}
        <div className="mx-auto mt-12 grid max-w-5xl grid-cols-1 gap-5 md:grid-cols-3">
          {[
            { src: "/media/demo.mp4", label: "Showcase 01 · AI Quant Execution" },
            { src: "/media/demo2.mp4", label: "Showcase 02 · Real-Time Signals" },
            { src: "/media/demo3.mp4", label: "Showcase 03 · Autonomous Workflow" },
          ].map((vid) => (
            <div
              key={vid.src}
              className="overflow-hidden rounded-2xl border border-emerald-500/30 bg-[#04070d] p-2 shadow-2xl shadow-emerald-500/10"
            >
              <video
                src={vid.src}
                controls
                autoPlay
                loop
                muted
                playsInline
                className="w-full rounded-xl"
              />
              <div className="px-2 pb-1 pt-2 font-mono text-[11px] font-semibold text-emerald-300">
                {vid.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Three Pillars */}
      <section className="mx-auto max-w-6xl px-6 py-10">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="terminal-panel rounded-2xl p-6">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/15 ring-1 ring-emerald-500/40">
              <Code2 className="h-5 w-5 text-emerald-400" />
            </div>
            <h2 className="text-lg font-bold text-white">
              Native Fusion of TradingView Indicators &amp; Dynamic Standards
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              Unifies TradingView&apos;s exhaustive technical indicator library, Pine Script
              v4/v5/v6 transpilation, multi-timeframe pattern algorithms, and real-time dynamic
              benchmarks so your AI operates with a panoramic, institutional-grade view of the
              entire market.
            </p>
          </div>

          <div className="terminal-panel rounded-2xl p-6">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-500/15 ring-1 ring-cyan-500/40">
              <Cpu className="h-5 w-5 text-cyan-400" />
            </div>
            <h2 className="text-lg font-bold text-white">
              Flagship High-Throughput AI Data Engine
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              Powered by <strong className="text-slate-200">NautilusTrader (Rust)</strong> and{" "}
              <strong className="text-slate-200">Man Group ArcticDB</strong>, ingesting and
              evaluating multi-dimensional market signals in milliseconds for our{" "}
              <strong className="text-slate-200">4-Agent AI Investment Committee</strong> to
              formulate high-conviction decisions.
            </p>
          </div>

          <div className="terminal-panel rounded-2xl p-6">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-violet-500/15 ring-1 ring-violet-500/40">
              <ShieldCheck className="h-5 w-5 text-violet-400" />
            </div>
            <h2 className="text-lg font-bold text-white">
              Institutional Security &amp; Ultra-Resilient Capital Vault
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              Engineered with defense-in-depth security protocols, deterministic hard-coded risk
              circuit breakers (VaR / CVaR / Dynamic VIX Cash Floor), and an isolated{" "}
              <strong className="text-slate-200">Capital Vault</strong> safeguarding every API
              execution and rebalance workflow.
            </p>
          </div>
        </div>
      </section>

      {/* Panoramic 3-Layer Architecture */}
      <section className="mx-auto max-w-6xl px-6 py-12">
        <div className="terminal-panel rounded-2xl p-8">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <span className="font-mono text-xs font-semibold uppercase tracking-widest text-emerald-400">
                SYSTEM BLUEPRINT
              </span>
              <h2 className="mt-1 text-2xl font-bold text-white">
                Panoramic Three-Layer Architecture
              </h2>
            </div>
            <Layers className="h-6 w-6 text-emerald-400" />
          </div>

          <div className="space-y-4 font-mono text-xs">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
              <div className="mb-2 font-bold text-emerald-300">
                LAYER 1 · PERCEPTION &amp; TRADINGVIEW NATIVE FUSION
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-slate-950/90 p-3 text-slate-200">
                  TradingView Real-Time Charts &amp; Dynamic Indicators
                </div>
                <div className="rounded-lg bg-slate-950/90 p-3 text-slate-200">
                  Pine Lab Transpiler (Pine v4/v5/v6 → Nautilus Python)
                </div>
                <div className="rounded-lg bg-slate-950/90 p-3 text-slate-200">
                  Finnhub Multi-Key + Yahoo Feed &amp; US Signal Radar
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-4">
              <div className="mb-2 flex items-center gap-2 font-bold text-cyan-300">
                <Database className="h-3.5 w-3.5" />
                LAYER 2 · HIGH-THROUGHPUT AI &amp; DATA ENGINE
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-slate-950/90 p-3 text-slate-200">
                  Man Group ArcticDB (Versioned Time-Series Store)
                </div>
                <div className="rounded-lg bg-slate-950/90 p-3 text-slate-200">
                  4-Agent AI Committee (Macro · Tech · Risk · Architect)
                </div>
                <div className="rounded-lg bg-slate-950/90 p-3 text-slate-200">
                  NautilusTrader Rust Core (Strict Event-Driven OMS)
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-violet-500/30 bg-violet-500/5 p-4">
              <div className="mb-2 flex items-center gap-2 font-bold text-violet-300">
                <Bot className="h-3.5 w-3.5" />
                LAYER 3 · INSTITUTIONAL SECURITY &amp; CAPITAL VAULT
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-slate-950/90 p-3 text-slate-200">
                  GS-Style Risk Matrix (VaR 95% · CVaR · Sortino · Kelly)
                </div>
                <div className="rounded-lg bg-slate-950/90 p-3 text-slate-200">
                  Isolated Capital Vault (Daily Loss Breaker · Cash Floor)
                </div>
                <div className="rounded-lg bg-slate-950/90 p-3 text-slate-200">
                  IBKR Execution Gate (Paper/Live TradingNode)
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <footer className="border-t border-slate-800/80 py-12 text-center">
        <p className="text-sm font-semibold text-slate-200">
          The codebase is open. The new era begins now.
        </p>
        <p className="mt-1 text-xs text-slate-500">
          JASTX Market · Built by the NOKI Automated Quantitative Research Group · MIT License
        </p>
      </footer>
    </div>
  );
}

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import LiquidityHeatmapCanvas from "@/components/LiquidityHeatmapCanvas";

const TICKER_ITEMS = [
  "PINE SCRIPT V4/V5/V6 -> RUST COMPILER",
  "NAUTILUSTRADER DETERMINISTIC OMS",
  "MAN GROUP ARCTICDB VERSIONED STORE",
  "4-AGENT ADVERSARIAL AI COMMITTEE",
  "60 FPS VIRIDIS LIQUIDITY HEATMAP",
  "ISOLATED CAPITAL VAULT & CIRCUIT BREAKERS",
  "INTERACTIVE BROKERS PAPER & LIVE EXECUTION",
];

const FRAMEWORK_MODULES = [
  {
    index: "01",
    code: "AI-DESK",
    label: "Autonomous Investment Committee",
    title: "Four Specialized Agents. Zero Blind Orders.",
    desc: "Macro VIX Regime Sentinel, Technical RSI-2 Scanner, Chief Risk Officer with deterministic veto power, and AI Strategy Architect operate in a structured adversarial loop—turning natural-language intent into verified Rust backtests.",
    video: "/media/demo.mp4",
  },
  {
    index: "02",
    code: "PINE-LAB",
    label: "TradingView Native Transpiler",
    title: "Compile Pine Script Straight to Rust.",
    desc: "Paste any TradingView Pine Script v4/v5/v6 strategy to transpile directly into NautilusTrader Python and Rust modules. Run multi-year, zero-look-ahead backtests locally with zero chart paywalls.",
    video: "/media/demo2.mp4",
  },
  {
    index: "03",
    code: "CAPITAL-VAULT",
    label: "Defense-in-Depth Custody Gate",
    title: "Hard-Coded Risk Above Every Model.",
    desc: "Every order routed to Interactive Brokers passes an isolated firewall enforcing 1D VaR (95%), CVaR tail bounds, Half-Kelly sizing, single-order notional caps, and VIX-indexed cash floors (10%–50%).",
    video: "/media/demo3.mp4",
  },
];

const CORE_ENGINES = [
  {
    index: "01",
    name: "NautilusTrader",
    role: "Rust-Native Execution Core",
    metric: "100% Code Parity",
    desc: "Nanosecond-class, event-driven Rust OMS and backtesting engine. Live execution and historical simulation run the exact same state machine, eliminating backtest-to-live drift.",
  },
  {
    index: "02",
    name: "ArcticDB",
    role: "Man Group Versioned Data Store",
    metric: "< 1ms Local Read",
    desc: "Institutional columnar DataFrame database engineered by Man Group, delivering automatic snapshot versioning for US equities and ETFs so every model run is 100% reproducible.",
  },
  {
    index: "03",
    name: "PineLab",
    role: "Full-Spectrum TradingView Fusion",
    metric: "7 Institutional Strategies",
    desc: "Natively ships ATR SuperTrend, Connors RSI-2, Donchian Turtle, Bollinger Breakout, MACD, and EMA Crossover alongside an instant Pine Script v4/v5/v6 compiler.",
  },
  {
    index: "04",
    name: "CapitalVault",
    role: "Programmatic Risk & Custody Gate",
    metric: "Hard-Coded Circuit Breakers",
    desc: "Independent from upstream LLMs. Enforces daily drawdown stops, notional caps, dynamic VIX cash reserves, and strict Paper vs. Live broker port isolation.",
  },
];

export default function JastxHomePage() {
  return (
    <div className="min-h-screen bg-[#060608] text-[#f5f5f7]">
      {/* Architectural Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#060608]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between px-6 lg:px-10">
          <Link href="/" className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="JASTX Market"
              className="h-8 w-8 object-contain"
            />
            <span className="font-mono text-[13px] font-semibold tracking-[0.2em] text-white">
              JASTX
            </span>
          </Link>

          <nav className="hidden items-center gap-8 text-[13px] text-[#8a8f98] md:flex">
            <a href="#architecture" className="transition-colors hover:text-white">
              Architecture
            </a>
            <a href="#liquidity" className="transition-colors hover:text-white">
              Liquidity Radar
            </a>
            <a href="#engines" className="transition-colors hover:text-white">
              Engines
            </a>
            <a href="#pricing" className="transition-colors hover:text-white">
              Pricing
            </a>
            <Link href="/manifesto" className="transition-colors hover:text-white">
              Research
            </Link>
            <a
              href="https://www.jastxmarket.com/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[#c6a46c] transition-colors hover:text-[#dfbf8a]"
            >
              Trading Portal <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <a
              href="https://github.com/nazribenla/jastxmarket"
              target="_blank"
              rel="noreferrer"
              className="hidden px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#8a8f98] transition-colors hover:text-white sm:inline-block"
            >
              GitHub
            </a>
            <Link
              href="/terminal"
              className="inline-flex items-center gap-1.5 bg-white px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#060608] transition-colors hover:bg-[#e4e4e7]"
            >
              Terminal <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* HERO SECTION — Swiss Editorial Precision */}
      <section className="relative border-b border-white/[0.08]">
        {/* Very subtle architectural champagne radial light */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_60%_50%_at_50%_-10%,rgba(198,164,108,0.09),transparent)]" />

        <div className="relative mx-auto grid max-w-[1380px] grid-cols-1 lg:grid-cols-12 lg:divide-x lg:divide-white/[0.08]">
          {/* Left Editorial Column */}
          <div className="flex flex-col justify-between px-6 py-16 lg:col-span-7 lg:px-10 lg:py-24">
            <div>
              <div className="mb-8 flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[#c6a46c]">
                <span className="h-px w-8 bg-[#c6a46c]" />
                <span>NOKI Automated Quantitative Research Group · JASTX.COM</span>
              </div>

              <h1 className="font-display text-[48px] font-semibold leading-[0.98] tracking-[-0.04em] text-white sm:text-[64px] lg:text-[74px]">
                Retail Trades Noise.
                <span className="mt-2 block text-[#8a8f98]">
                  We Trade Deterministic Code.
                </span>
              </h1>

              <p className="mt-8 max-w-xl text-[16px] leading-[1.7] text-[#8a8f98]">
                Born from the core engineering DNA of TradingView.{" "}
                <span className="text-[#f5f5f7]">JASTX Market</span> is a 100% open-source,
                institutional AI quantitative trading infrastructure uniting{" "}
                <span className="text-[#f5f5f7]">NautilusTrader Rust</span>,{" "}
                <span className="text-[#f5f5f7]">Man Group ArcticDB</span>, and an isolated{" "}
                <span className="text-[#f5f5f7]">Capital Vault</span>.
              </p>

              {/* High-Contrast Monochrome + Champagne CTAs */}
              <div className="mt-10 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/terminal"
                  className="inline-flex items-center gap-2.5 bg-white px-6 py-3.5 font-mono text-[12px] font-semibold uppercase tracking-[0.12em] text-[#060608] transition-colors hover:bg-[#e4e4e7]"
                >
                  Launch Quant Terminal <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="https://www.jastxmarket.com/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 border border-[#c6a46c]/50 bg-[#c6a46c]/[0.07] px-6 py-3.5 font-mono text-[12px] font-medium uppercase tracking-[0.12em] text-[#e5cba0] transition-colors hover:border-[#c6a46c] hover:bg-[#c6a46c]/15"
                >
                  Trading Portal <ArrowUpRight className="h-4 w-4" />
                </a>
                <a
                  href="https://github.com/nazribenla/jastxmarket"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 border border-white/[0.12] px-5 py-3.5 font-mono text-[12px] font-medium uppercase tracking-[0.12em] text-[#a1a1aa] transition-colors hover:border-white/30 hover:text-white"
                >
                  Source Code
                </a>
              </div>
            </div>

            {/* Bottom Precision Telemetry Strip */}
            <div className="mt-16 grid grid-cols-3 border-t border-white/[0.08] pt-8">
              <div className="pr-4">
                <div className="font-mono text-[22px] font-semibold tracking-tight text-white tabular-nums">
                  Rust OMS
                </div>
                <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#6b7280]">
                  Zero Look-Ahead Core
                </div>
              </div>
              <div className="border-l border-white/[0.08] px-5">
                <div className="font-mono text-[22px] font-semibold tracking-tight text-white tabular-nums">
                  ArcticDB
                </div>
                <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#6b7280]">
                  Man Group Storage
                </div>
              </div>
              <div className="border-l border-white/[0.08] pl-5">
                <div className="font-mono text-[22px] font-semibold tracking-tight text-[#c6a46c] tabular-nums">
                  4-Agent AI
                </div>
                <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#6b7280]">
                  Adversarial Desk
                </div>
              </div>
            </div>
          </div>

          {/* Right Cinema Viewport */}
          <div className="flex flex-col justify-between bg-[#08090d] px-6 py-12 lg:col-span-5 lg:px-10 lg:py-16">
            <div className="mb-4 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-[#6b7280]">
              <span className="flex items-center gap-2 text-[#d4d4d8]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#22c55e]" />
                LIVE EXECUTION FEED
              </span>
              <span>JASTX · v0.4.0</span>
            </div>

            <div className="relative overflow-hidden border border-white/[0.09] bg-black">
              <video
                src="/media/demo.mp4"
                autoPlay
                loop
                muted
                playsInline
                controls
                className="block w-full"
              />
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-white/[0.08] pt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-[#6b7280]">
              <span>IBKR PAPER / LIVE GATE</span>
              <span className="text-[#c6a46c]">MIT OPEN-SOURCE</span>
            </div>
          </div>
        </div>
      </section>

      {/* Smooth Continuous Capability Marquee */}
      <div className="overflow-hidden border-b border-white/[0.08] bg-[#08090d] py-3.5">
        <div className="animate-marquee">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
            <span
              key={idx}
              className="mx-8 inline-flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.18em] text-[#6b7280]"
            >
              <span className="h-1 w-1 rounded-full bg-[#c6a46c]" />
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* SECTION 01: THREE-PILLAR ARCHITECTURAL SHOWCASE */}
      <section id="architecture" className="border-b border-white/[0.08]">
        <div className="mx-auto max-w-[1380px] px-6 py-20 lg:px-10 lg:py-28">
          <div className="mb-16 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <div className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[#c6a46c]">
                01 / INSTITUTIONAL FRAMEWORK
              </div>
              <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] text-white sm:text-5xl">
                Perception, Reasoning, and Custody in One System.
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-[#8a8f98]">
              Engineered from first principles to remove the fracture between TradingView research,
              AI decision-making, and deterministic production execution.
            </p>
          </div>

          <div className="grid grid-cols-1 border border-white/[0.08] lg:grid-cols-3 lg:divide-x lg:divide-white/[0.08]">
            {FRAMEWORK_MODULES.map((mod) => (
              <article
                key={mod.code}
                className="flex flex-col justify-between bg-[#08090d] p-7 transition-colors hover:bg-[#0c0d13]"
              >
                <div>
                  <div className="mb-5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-[#6b7280]">
                    <span>
                      {mod.index} · {mod.code}
                    </span>
                    <span className="text-[#c6a46c]">{mod.label}</span>
                  </div>

                  <div className="mb-6 overflow-hidden border border-white/[0.08] bg-black">
                    <video
                      src={mod.video}
                      autoPlay
                      loop
                      muted
                      playsInline
                      controls
                      className="aspect-[4/5] w-full object-cover"
                    />
                  </div>

                  <h3 className="font-display text-xl font-semibold tracking-[-0.02em] text-white">
                    {mod.title}
                  </h3>
                  <p className="mt-3 text-[13.5px] leading-[1.7] text-[#8a8f98]">{mod.desc}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 02: X-RAY VISION OF LIQUIDITY CLUSTERS (60 FPS LIVE ENGINE) */}
      <section id="liquidity" className="border-b border-white/[0.08] bg-[#08090d]">
        <div className="mx-auto max-w-[1380px] px-6 py-20 lg:px-10 lg:py-28">
          <div className="grid grid-cols-1 border border-white/[0.08] lg:grid-cols-12 lg:divide-x lg:divide-white/[0.08]">
            {/* Left Technical Brief */}
            <div className="flex flex-col justify-between bg-[#060608] p-8 lg:col-span-5 lg:p-10">
              <div>
                <div className="mb-4 font-mono text-[11px] uppercase tracking-[0.2em] text-[#c6a46c]">
                  02 / ORDER FLOW X-RAY
                </div>
                <h2 className="font-display text-3xl font-semibold leading-[1.06] tracking-[-0.03em] text-white sm:text-[42px]">
                  X-Ray Vision of
                  <span className="block text-[#8a8f98]">Liquidity Clusters.</span>
                </h2>
                <p className="mt-6 text-[14.5px] leading-[1.7] text-[#8a8f98]">
                  Expose directional liquidation bands and institutional stop-hunt zones directly
                  behind your candlesticks. Aggregates multi-venue open interest and depth across
                  equities, ETFs, and derivatives into a real-time 60 FPS Viridis heatmap.
                </p>
              </div>

              <div className="mt-10 border-t border-white/[0.08] pt-6">
                <div className="mb-4 flex items-center justify-between font-mono text-[11px] text-[#8a8f98]">
                  <span>MODEL ENGINE</span>
                  <span className="text-white">60 FPS VIRIDIS CANVAS</span>
                </div>
                <Link
                  href="/terminal"
                  className="inline-flex w-full items-center justify-between border border-white/[0.14] bg-white/[0.03] px-5 py-3.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-white hover:text-[#060608]"
                >
                  <span>Explore Live Terminal</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Right 60fps Interactive Canvas */}
            <div className="bg-[#06070c] p-5 lg:col-span-7 lg:p-7">
              <LiquidityHeatmapCanvas />
            </div>
          </div>

          {/* Bottom 3 Precision Sub-Capabilities */}
          <div className="grid grid-cols-1 border-x border-b border-white/[0.08] md:grid-cols-3 md:divide-x md:divide-white/[0.08]">
            <div className="bg-[#060608] p-7">
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#c6a46c]">
                02.1 · CLUSTER RADAR
              </div>
              <h3 className="mt-3 font-display text-lg font-semibold text-white">
                Find Forced Flow
              </h3>
              <p className="mt-2 text-[13px] leading-relaxed text-[#8a8f98]">
                High-intensity bands isolate the densest estimated liquidations, surfacing exact
                notional size and price levels on both sides of the book.
              </p>
            </div>
            <div className="bg-[#060608] p-7">
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#c6a46c]">
                02.2 · SWEEP BIAS
              </div>
              <h3 className="mt-3 font-display text-lg font-semibold text-white">
                Spot The Sweep
              </h3>
              <p className="mt-2 text-[13px] leading-relaxed text-[#8a8f98]">
                When price trades through a cluster, liquidity absorption terminates the band and
                fires real-time pulse alerts directly to the AI Desk.
              </p>
            </div>
            <div className="bg-[#060608] p-7">
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#c6a46c]">
                02.3 · TRADINGVIEW NATIVE
              </div>
              <h3 className="mt-3 font-display text-lg font-semibold text-white">
                Review On-Chart
              </h3>
              <p className="mt-2 text-[13px] leading-relaxed text-[#8a8f98]">
                Sits seamlessly behind live candles alongside market structure, Connors RSI-2
                signals, and Pine Lab overlays on one unified canvas.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 03: FOUR CORE ENGINES (2x2 Architectural Grid) */}
      <section id="engines" className="border-b border-white/[0.08]">
        <div className="mx-auto max-w-[1380px] px-6 py-20 lg:px-10 lg:py-28">
          <div className="mb-14 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <div className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[#c6a46c]">
                03 / CORE INFRASTRUCTURE
              </div>
              <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] text-white sm:text-5xl">
                Four Flagship Engines.
              </h2>
            </div>
            <Link
              href="/manifesto"
              className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[#c6a46c] transition-colors hover:text-white"
            >
              Read System Research Overview <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 border border-white/[0.08] md:grid-cols-2">
            {CORE_ENGINES.map((eng, i) => (
              <div
                key={eng.name}
                className={`bg-[#08090d] p-8 lg:p-10 ${
                  i % 2 === 0 ? "md:border-r md:border-white/[0.08]" : ""
                } ${i < 2 ? "border-b border-white/[0.08]" : ""}`}
              >
                <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.16em] text-[#6b7280]">
                  <span>
                    {eng.index} / {eng.role}
                  </span>
                  <span className="text-[#c6a46c]">{eng.metric}</span>
                </div>
                <h3 className="mt-5 font-display text-3xl font-semibold tracking-[-0.02em] text-white">
                  {eng.name}
                </h3>
                <p className="mt-3 text-[14px] leading-[1.7] text-[#8a8f98]">{eng.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 04: PRIVATE-BANKING STYLE PRICING ($0 / $999 / $2,999) */}
      <section id="pricing" className="border-b border-white/[0.08] bg-[#08090d]">
        <div className="mx-auto max-w-[1380px] px-6 py-20 lg:px-10 lg:py-28">
          <div className="mb-16 max-w-2xl">
            <div className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[#c6a46c]">
              04 / ACCESS &amp; SUBSCRIPTIONS
            </div>
            <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] text-white sm:text-5xl">
              Open-Source Core. Institutional Acceleration.
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-[#8a8f98]">
              Run the complete MIT-licensed stack locally forever, or subscribe for managed
              low-latency US tick feeds, unlimited 4-Agent compute, and isolated Capital Vault
              custody.
            </p>
          </div>

          <div className="grid grid-cols-1 border border-white/[0.08] lg:grid-cols-3 lg:divide-x lg:divide-white/[0.08]">
            {/* Tier 1: Open-Source */}
            <div className="flex flex-col justify-between bg-[#060608] p-8 lg:p-10">
              <div>
                <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.16em] text-[#6b7280]">
                  <span>Open-Source</span>
                  <span>MIT</span>
                </div>
                <div className="mt-6 flex items-baseline gap-2">
                  <span className="font-display text-5xl font-semibold tracking-tight text-white tabular-nums">
                    $0
                  </span>
                  <span className="font-mono text-xs text-[#6b7280]">/ forever</span>
                </div>
                <p className="mt-4 text-[13.5px] leading-relaxed text-[#8a8f98]">
                  Complete self-hosted quantitative stack for independent developers and
                  researchers.
                </p>

                <ul className="mt-8 space-y-3.5 border-t border-white/[0.08] pt-8 text-[13px] text-[#a1a1aa]">
                  {[
                    "NautilusTrader Rust Backtest Engine",
                    "Local Man Group ArcticDB Storage",
                    "7 Built-In Strategies + Pine Lab Transpiler",
                    "4-Agent AI Desk (Bring Your Own API Key)",
                    "60-Second Docker Compose Deployment",
                  ].map((f) => (
                    <li key={f} className="flex items-start gap-3">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#525866]" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href="/terminal"
                className="mt-10 block w-full border border-white/[0.14] py-3.5 text-center font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:border-white/40 hover:bg-white/[0.04]"
              >
                Launch Free Terminal
              </Link>
            </div>

            {/* Tier 2: Pro Quant ($999) — Champagne Accent Bar */}
            <div className="relative flex flex-col justify-between bg-[#0b0c11] p-8 lg:p-10">
              <div className="absolute inset-x-0 top-0 h-[2px] bg-[#c6a46c]" />
              <div>
                <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.16em]">
                  <span className="text-white">Pro Quant</span>
                  <span className="text-[#c6a46c]">RECOMMENDED</span>
                </div>
                <div className="mt-6 flex items-baseline gap-2">
                  <span className="font-display text-5xl font-semibold tracking-tight text-white tabular-nums">
                    $999
                  </span>
                  <span className="font-mono text-xs text-[#8a8f98]">/ year</span>
                </div>
                <p className="mt-4 text-[13.5px] leading-relaxed text-[#8a8f98]">
                  Everything active systematic traders need—managed AI agents, real-time US feeds,
                  and live IBKR pipelines.
                </p>

                <ul className="mt-8 space-y-3.5 border-t border-white/[0.08] pt-8 text-[13px] text-[#e4e4e7]">
                  {[
                    "Everything in Open-Source Core",
                    "Managed Low-Latency US Tick & Finnhub Feeds",
                    "Unlimited 4-Agent AI Committee Compute",
                    "Full Pine Script v5/v6 -> Rust Auto-Transpiler",
                    "Interactive Brokers Paper & Live Bridge",
                    "Capital Vault Circuit Breakers & Alerts",
                    "Priority NOKI Strategy Research Releases",
                  ].map((f) => (
                    <li key={f} className="flex items-start gap-3">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#c6a46c]" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <a
                href="https://www.jastxmarket.com/"
                target="_blank"
                rel="noreferrer"
                className="mt-10 block w-full bg-white py-3.5 text-center font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#060608] transition-colors hover:bg-[#e4e4e7]"
              >
                Subscribe Pro — $999
              </a>
            </div>

            {/* Tier 3: Institutional Desk ($2,999) */}
            <div className="flex flex-col justify-between bg-[#060608] p-8 lg:p-10">
              <div>
                <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.16em] text-[#6b7280]">
                  <span className="text-white">Institutional Desk</span>
                  <span>ENTERPRISE</span>
                </div>
                <div className="mt-6 flex items-baseline gap-2">
                  <span className="font-display text-5xl font-semibold tracking-tight text-white tabular-nums">
                    $2,999
                  </span>
                  <span className="font-mono text-xs text-[#6b7280]">/ year</span>
                </div>
                <p className="mt-4 text-[13.5px] leading-relaxed text-[#8a8f98]">
                  Built for prop desks, family offices, and quant teams requiring isolated vault
                  custody and bespoke engineering.
                </p>

                <ul className="mt-8 space-y-3.5 border-t border-white/[0.08] pt-8 text-[13px] text-[#d4d4d8]">
                  {[
                    "Everything in Pro Quant",
                    "Isolated Capital Vault & Multi-Account OMS",
                    "Managed Man Group ArcticDB S3 Cluster",
                    "Bespoke Pine Script -> Rust Porting by NOKI",
                    "Multi-Asset Portfolio Attribution & Custom VaR",
                    "Direct 1-on-1 NOKI Quant Engineering SLA",
                    "Private On-Premise / Bare-Metal License",
                  ].map((f) => (
                    <li key={f} className="flex items-start gap-3">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#c6a46c]" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <a
                href="https://www.jastxmarket.com/"
                target="_blank"
                rel="noreferrer"
                className="mt-10 block w-full border border-[#c6a46c]/60 bg-[#c6a46c]/10 py-3.5 text-center font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#e5cba0] transition-colors hover:bg-[#c6a46c]/20"
              >
                Subscribe Institutional — $2,999
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* CLEAN ARCHITECTURAL FOOTER */}
      <footer className="bg-[#060608] py-14">
        <div className="mx-auto flex max-w-[1380px] flex-col justify-between gap-8 px-6 md:flex-row md:items-center lg:px-10">
          <div className="flex items-center gap-3.5">
            <img src="/logo.png" alt="JASTX" className="h-8 w-8 object-contain" />
            <div>
              <div className="font-mono text-xs font-semibold tracking-[0.18em] text-white">
                JASTX MARKET · JASTX.COM
              </div>
              <p className="mt-0.5 text-xs text-[#6b7280]">
                Built by the NOKI Automated Quantitative Research Group · MIT License
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-7 font-mono text-[11px] uppercase tracking-[0.14em] text-[#6b7280]">
            <a href="https://jastx.com" target="_blank" rel="noreferrer" className="hover:text-white">
              jastx.com
            </a>
            <a
              href="https://www.jastxmarket.com/"
              target="_blank"
              rel="noreferrer"
              className="text-[#c6a46c] hover:text-white"
            >
              jastxmarket.com
            </a>
            <Link href="/terminal" className="hover:text-white">
              Terminal
            </Link>
            <Link href="/manifesto" className="hover:text-white">
              Research
            </Link>
            <a
              href="https://github.com/nazribenla/jastxmarket"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

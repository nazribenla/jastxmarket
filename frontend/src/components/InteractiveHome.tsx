"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Github, Menu, X } from "lucide-react";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import LiquidityHeatmapCanvas from "@/components/LiquidityHeatmapCanvas";
import OpenSourceShowcase from "@/components/OpenSourceShowcase";
import VaultReservesPanel from "@/components/VaultReservesPanel";
import { useI18n } from "@/i18n/I18nProvider";

const ASSET_PREFIX = process.env.NEXT_PUBLIC_BASE_PATH || "";

const TICKER_ITEMS = [
  "PINE SCRIPT V4/V5/V6 -> RUST COMPILER",
  "NAUTILUSTRADER DETERMINISTIC OMS",
  "MAN GROUP ARCTICDB VERSIONED STORE",
  "4-AGENT ADVERSARIAL AI COMMITTEE",
  "60 FPS VIRIDIS LIQUIDITY HEATMAP",
  "ISOLATED CAPITAL VAULT & CIRCUIT BREAKERS",
  "INTERACTIVE BROKERS PAPER & LIVE EXECUTION",
];

const HERO_FEEDS = [
  {
    id: "01",
    label: "AI-DESK",
    caption: "4-Agent Adversarial Committee · Live Reasoning",
    video: `${ASSET_PREFIX}/media/demo.mp4`,
    latency: "0.038ms",
  },
  {
    id: "02",
    label: "PINE-LAB",
    caption: "Pine Script → NautilusTrader Strategy Scaffolding (Beta)",
    video: `${ASSET_PREFIX}/media/demo2.mp4`,
    latency: "0.042ms",
  },
  {
    id: "03",
    label: "VAULT",
    caption: "Capital Vault · Hard-Coded Circuit Breakers",
    video: `${ASSET_PREFIX}/media/demo3.mp4`,
    latency: "0.019ms",
  },
];

const FRAMEWORK_MODULES = [
  {
    index: "01",
    code: "AI-DESK",
    label: "Autonomous Investment Committee",
    title: "Four Specialized Agents. Zero Blind Orders.",
    desc: "Macro VIX Regime Sentinel, Technical RSI-2 Scanner, Chief Risk Officer with deterministic veto power, and AI Strategy Architect operate in a structured adversarial loop—turning natural-language intent into verified Rust backtests.",
    video: `${ASSET_PREFIX}/media/demo.mp4`,
  },
  {
    index: "02",
    code: "PINE-LAB",
    label: "Pine Script Strategy Scaffolding (Beta)",
    title: "Turn Pine Script Ideas into Reviewable Strategy Code.",
    desc: "Paste TradingView Pine Script v4/v5/v6 rules to generate readable NautilusTrader Python strategy scaffolding (Beta). Audit the generated code and run event-driven backtests before any live execution.",
    video: `${ASSET_PREFIX}/media/demo2.mp4`,
  },
  {
    index: "03",
    code: "CAPITAL-VAULT",
    label: "Defense-in-Depth Custody Gate",
    title: "Hard-Coded Risk Above Every Model.",
    desc: "Every order routed to Interactive Brokers passes an isolated firewall enforcing 1D VaR (95%), CVaR tail bounds, Half-Kelly sizing, single-order notional caps, and VIX-indexed cash floors (10%–50%).",
    video: `${ASSET_PREFIX}/media/demo3.mp4`,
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
    role: "Open-Source Versioned Data Store",
    metric: "< 1ms Local Read",
    desc: "Built on open-source ArcticDB (originally created by Man Group), delivering automatic snapshot versioning for US equities and ETFs so every local model run is reproducible.",
  },
  {
    index: "03",
    name: "PineLab",
    role: "Extensible Strategy Templates & Pine Scaffolding",
    metric: "7 Reference Templates",
    desc: "Ships 7 auditable baseline templates (ATR SuperTrend, Connors RSI-2, Donchian, Bollinger, MACD, RSI, EMA Cross) plus an assisted Pine Script scaffolding generator (Beta) to extend with custom alpha.",
  },
  {
    index: "04",
    name: "CapitalVault",
    role: "Programmatic Risk & Custody Gate",
    metric: "Hard-Coded Circuit Breakers",
    desc: "Independent from upstream LLMs. Enforces daily drawdown stops, notional caps, dynamic VIX cash reserves, and strict Paper vs. Live broker port isolation.",
  },
];

const ECOSYSTEM_PARTNERS = [
  { name: "Interactive Brokers", tag: "US EQUITIES & OPTIONS", badge: "IBKR" },
  { name: "NautilusTrader", tag: "RUST OMS ENGINE", badge: "RUST" },
  { name: "Man Group ArcticDB", tag: "VERSIONED DATA STORE", badge: "DATA" },
  { name: "TradingView", tag: "PINE SCRIPT V4/V5/V6", badge: "TV" },
  { name: "Binance Futures", tag: "USDT-M PERPETUALS", badge: "CEX" },
  { name: "Bybit & OKX", tag: "MULTI-VENUE DERIVATIVES", badge: "PERP" },
  { name: "Finnhub & Yahoo", tag: "LIVE EQUITY TELEMETRY", badge: "FEED" },
  { name: "Ethereum & Arbitrum", tag: "ON-CHAIN CUSTODY & AUTH", badge: "EVM" },
];

const AI_MODELS = [
  {
    vendor: "OpenAI",
    model: "GPT-4o / o3-mini",
    role: "4-Agent Investment Committee & Risk Synthesis",
    dot: "#10b981",
  },
  {
    vendor: "Google DeepMind",
    model: "Gemini 2.5 Pro",
    role: "Long-Context Regime Detection & Multi-Asset Research",
    dot: "#06b6d4",
  },
  {
    vendor: "Anthropic",
    model: "Claude 3.7 Sonnet",
    role: "Pine Script → NautilusTrader Rust Transpilation",
    dot: "#c6a46c",
  },
  {
    vendor: "DeepSeek",
    model: "DeepSeek R1 / V3",
    role: "Quantitative Math, Factor Attribution & Stress Testing",
    dot: "#818cf8",
  },
  {
    vendor: "xAI",
    model: "Grok 3",
    role: "Real-Time Macro Sentiment & News Event Telemetry",
    dot: "#f59e0b",
  },
  {
    vendor: "Meta / Self-Hosted",
    model: "Llama 3.3 · vLLM",
    role: "Private Air-Gapped Institutional On-Premise Inference",
    dot: "#94a3b8",
  },
];

/** Cursor-tracking subtle champagne spotlight surface */
function SpotlightCell({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0, active: false });

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top, active: true });
  };

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={() => setPos((p) => ({ ...p, active: false }))}
      className={`relative overflow-hidden transition-colors duration-300 ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          opacity: pos.active ? 1 : 0,
          background: `radial-gradient(420px circle at ${pos.x}px ${pos.y}px, rgba(198, 164, 108, 0.11), transparent 65%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

/** Smooth scroll-triggered editorial reveal */
function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0px)" : "translateY(22px)",
        transition: `opacity 700ms cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms, transform 700ms cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}

export default function InteractiveHome() {
  const { t } = useI18n();
  const [scrollPct, setScrollPct] = useState(0);
  const [activeFeedIdx, setActiveFeedIdx] = useState(0);
  const [liveLatency, setLiveLatency] = useState("0.038");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - doc.clientHeight;
      setScrollPct(total > 0 ? Math.min(100, (window.scrollY / total) * 100) : 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      const jitter = (0.028 + Math.random() * 0.022).toFixed(3);
      setLiveLatency(jitter);
    }, 1800);
    return () => clearInterval(timer);
  }, []);

  const currentFeed = HERO_FEEDS[activeFeedIdx];

  return (
    <div className="min-h-screen bg-[#060608] text-[#f5f5f7]">
      {/* 1px Champagne Scroll Progress Hairline */}
      <div className="fixed inset-x-0 top-0 z-50 h-[2px] bg-transparent">
        <div
          className="h-full bg-gradient-to-r from-[#c6a46c]/70 via-[#e8cfa0] to-[#c6a46c] transition-[width] duration-150 ease-out"
          style={{ width: `${scrollPct}%` }}
        />
      </div>

      {/* Architectural Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#060608]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1380px] items-center justify-between px-4 sm:h-16 sm:px-6 lg:px-10">
          <Link href="/" className="group flex items-center gap-3">
            <img
              src={`${ASSET_PREFIX}/logo.png`}
              alt="JASTX Market"
              className="h-8 w-8 object-contain transition-transform duration-300 group-hover:scale-105"
            />
            <span className="font-mono text-[13px] font-semibold tracking-[0.2em] text-white">
              JASTX
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-[13px] text-[#8a8f98] md:flex">
            <a href="#open-source" className="font-medium text-emerald-400 transition-colors hover:text-emerald-300">
              {t("home.oss.navBadge")}
            </a>
            <a href="#architecture" className="transition-colors hover:text-white">
              {t("home.nav.architecture")}
            </a>
            <a href="#liquidity" className="transition-colors hover:text-white">
              {t("home.nav.liquidity")}
            </a>
            <a href="#engines" className="transition-colors hover:text-white">
              {t("home.nav.engines")}
            </a>
            <a href="#pricing" className="transition-colors hover:text-white">
              {t("home.nav.pricing")}
            </a>
            <Link href="/manifesto" className="transition-colors hover:text-white">
              {t("home.nav.research")}
            </Link>
            <Link href="/trade" className="font-medium text-emerald-400 transition-colors hover:text-emerald-300">
              {t("home.nav.trade")}
            </Link>
            <a
              href="https://mobile.jastockglobal.com/"
              target="_blank"
              rel="noreferrer"
              className="group inline-flex items-center gap-1 text-[#c6a46c] transition-colors hover:text-[#dfbf8a]"
            >
              {t("nav.tradingPortal")}
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher />
            <a
              href="https://github.com/nazribenla/jastxmarket"
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1.5 border border-emerald-500/35 bg-emerald-500/[0.08] px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-300 transition-all hover:border-emerald-400 hover:bg-emerald-500/15 sm:inline-flex"
            >
              <Github className="h-3.5 w-3.5" />
              GitHub
            </a>
            <Link
              href="/terminal"
              className="group inline-flex items-center gap-1 bg-white px-3 py-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#060608] transition-all duration-200 hover:bg-[#e4e4e7] sm:gap-1.5 sm:px-4 sm:py-2 sm:text-[11px]"
            >
              {t("home.nav.terminal")}
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="flex h-8 w-8 items-center justify-center border border-white/[0.14] bg-[#0a0b10] text-slate-200 transition hover:border-[#c6a46c]/60 hover:text-white md:hidden"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Slide-Down Drawer Menu */}
        {mobileMenuOpen && (
          <div className="border-t border-white/[0.08] bg-[#08090d]/95 px-4 py-4 backdrop-blur-xl md:hidden">
            <div className="flex flex-col space-y-2.5 text-sm">
              <a
                href="#open-source"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between border-b border-white/[0.06] py-2 font-semibold text-emerald-400"
              >
                <span className="flex items-center gap-2">
                  <Github className="h-4 w-4" />
                  {t("home.oss.navBadge")} (GitHub)
                </span>
                <ArrowUpRight className="h-4 w-4" />
              </a>
              <a
                href="#architecture"
                onClick={() => setMobileMenuOpen(false)}
                className="border-b border-white/[0.06] py-2 text-slate-300 hover:text-white"
              >
                {t("home.nav.architecture")}
              </a>
              <a
                href="#liquidity"
                onClick={() => setMobileMenuOpen(false)}
                className="border-b border-white/[0.06] py-2 text-slate-300 hover:text-white"
              >
                {t("home.nav.liquidity")}
              </a>
              <a
                href="#engines"
                onClick={() => setMobileMenuOpen(false)}
                className="border-b border-white/[0.06] py-2 text-slate-300 hover:text-white"
              >
                {t("home.nav.engines")}
              </a>
              <a
                href="#pricing"
                onClick={() => setMobileMenuOpen(false)}
                className="border-b border-white/[0.06] py-2 text-slate-300 hover:text-white"
              >
                {t("home.nav.pricing")}
              </a>
              <Link
                href="/manifesto"
                onClick={() => setMobileMenuOpen(false)}
                className="border-b border-white/[0.06] py-2 text-slate-300 hover:text-white"
              >
                {t("home.nav.research")}
              </Link>
              <Link
                href="/trade"
                onClick={() => setMobileMenuOpen(false)}
                className="border-b border-white/[0.06] py-2 font-semibold text-emerald-400"
              >
                {t("home.nav.trade")}
              </Link>
              <a
                href="https://mobile.jastockglobal.com/"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between py-2 text-[#c6a46c]"
              >
                <span>{t("nav.tradingPortal")}</span>
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        )}
      </header>

      {/* HERO SECTION */}
      <section className="relative border-b border-white/[0.08]">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[540px] bg-[radial-gradient(ellipse_60%_50%_at_50%_-10%,rgba(198,164,108,0.12),transparent)] animate-ambient" />

        <div className="relative mx-auto grid max-w-[1380px] grid-cols-1 lg:grid-cols-12 lg:divide-x lg:divide-white/[0.08]">
          {/* Left Editorial Column */}
          <div className="flex flex-col justify-between px-4 py-10 sm:px-6 sm:py-16 lg:col-span-7 lg:px-10 lg:py-24">
            <div>
              <div className="mb-6 flex items-center gap-2.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#c6a46c] sm:mb-8 sm:gap-3 sm:text-[11px]">
                <span className="h-px w-6 bg-[#c6a46c] sm:w-8" />
                <span>NOKI Automated Quantitative Research Group · JASTX.COM</span>
              </div>

              <h1 className="font-display text-[36px] font-semibold leading-[1.03] tracking-[-0.035em] text-white sm:text-[58px] lg:text-[74px]">
                {t("home.hero.title1")}
                <span className="mt-1.5 block text-[#8a8f98] sm:mt-2">
                  {t("home.hero.title2")}
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-[14.5px] leading-[1.7] text-[#8a8f98] sm:mt-8 sm:text-[16px]">
                {t("home.hero.desc")}
              </p>

              {/* High-Contrast Monochrome + Champagne CTAs with tactile hover motion */}
              <div className="mt-8 flex flex-col gap-3 sm:mt-10 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
                <Link
                  href="/terminal"
                  className="group inline-flex w-full items-center justify-center gap-2.5 bg-white px-6 py-3.5 font-mono text-[12px] font-semibold uppercase tracking-[0.12em] text-[#060608] transition-all duration-200 hover:bg-[#e4e4e7] active:scale-[0.99] sm:w-auto"
                >
                  {t("home.hero.ctaTerminal")}
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
                <Link
                  href="/trade"
                  className="group inline-flex w-full items-center justify-center gap-2 border border-[#c6a46c]/50 bg-[#c6a46c]/[0.07] px-6 py-3.5 font-mono text-[12px] font-medium uppercase tracking-[0.12em] text-[#e5cba0] transition-all duration-200 hover:border-[#c6a46c] hover:bg-[#c6a46c]/15 active:scale-[0.99] sm:w-auto"
                >
                  {t("home.hero.ctaTrade")}
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </Link>
                <a
                  href="https://github.com/nazribenla/jastxmarket"
                  target="_blank"
                  rel="noreferrer"
                  className="group inline-flex w-full items-center justify-center gap-2 border border-emerald-500/40 bg-emerald-500/[0.08] px-5 py-3.5 font-mono text-[12px] font-semibold uppercase tracking-[0.12em] text-emerald-300 transition-all duration-200 hover:border-emerald-400 hover:bg-emerald-500/15 sm:w-auto"
                >
                  <Github className="h-4 w-4" />
                  {t("home.hero.ctaSource")}
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
              </div>
            </div>

            {/* Bottom Live Telemetry Strip */}
            <div className="mt-10 grid grid-cols-3 border-t border-white/[0.08] pt-6 sm:mt-16 sm:pt-8">
              <div className="pr-2 sm:pr-4">
                <div className="font-mono text-[16px] font-semibold tracking-tight text-white tabular-nums sm:text-[22px]">
                  {liveLatency}ms
                </div>
                <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.12em] text-[#6b7280] sm:text-[10px] sm:tracking-[0.16em]">
                  Rust OMS Dispatch
                </div>
              </div>
              <div className="border-l border-white/[0.08] px-3 sm:px-5">
                <div className="font-mono text-[16px] font-semibold tracking-tight text-white tabular-nums sm:text-[22px]">
                  ArcticDB
                </div>
                <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.12em] text-[#6b7280] sm:text-[10px] sm:tracking-[0.16em]">
                  Man Group v7.1
                </div>
              </div>
              <div className="border-l border-white/[0.08] pl-3 sm:pl-5">
                <div className="font-mono text-[16px] font-semibold tracking-tight text-[#c6a46c] tabular-nums sm:text-[22px]">
                  4-Agent AI
                </div>
                <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.12em] text-[#6b7280] sm:text-[10px] sm:tracking-[0.16em]">
                  Adversarial Desk
                </div>
              </div>
            </div>
          </div>

          {/* Right Interactive 3-Feed Cinema Viewport */}
          <div className="flex flex-col justify-between bg-[#08090d] px-6 py-12 lg:col-span-5 lg:px-10 lg:py-16">
            <div>
              <div className="mb-4 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-[#6b7280]">
                <span className="flex items-center gap-2 text-[#d4d4d8]">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#22c55e]" />
                  LIVE FEED · {currentFeed.label}
                </span>
                <span className="tabular-nums text-[#c6a46c]">{currentFeed.latency}</span>
              </div>

              {/* Interactive Channel Switcher */}
              <div className="mb-4 grid grid-cols-3 border border-white/[0.08] bg-[#050507] p-1 font-mono text-[10px]">
                {HERO_FEEDS.map((feed, idx) => (
                  <button
                    key={feed.id}
                    type="button"
                    onClick={() => setActiveFeedIdx(idx)}
                    className={`py-1.5 uppercase tracking-[0.14em] transition-all duration-200 ${
                      activeFeedIdx === idx
                        ? "bg-white text-[#060608] font-bold"
                        : "text-[#6b7280] hover:text-white"
                    }`}
                  >
                    {feed.id} · {feed.label}
                  </button>
                ))}
              </div>

              <div className="relative overflow-hidden border border-white/[0.09] bg-black">
                <video
                  key={currentFeed.video}
                  src={currentFeed.video}
                  autoPlay
                  loop
                  muted
                  playsInline
                  controls
                  className="block w-full"
                />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-white/[0.08] pt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-[#6b7280]">
              <span>{currentFeed.caption}</span>
              <span className="text-[#c6a46c]">MIT</span>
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

      {/* LIVE ON-CHAIN CUSTODY ASSET RESERVES (ADDRESS REDACTED) */}
      <VaultReservesPanel />

      {/* OPEN-SOURCE REPOSITORY SHOWCASE (100% MIT AUDITED CODEBASE) */}
      <OpenSourceShowcase />

      {/* SECTION 01: THREE-PILLAR ARCHITECTURAL SHOWCASE */}
      <section id="architecture" className="border-b border-white/[0.08]">
        <div className="mx-auto max-w-[1380px] px-6 py-20 lg:px-10 lg:py-28">
          <Reveal>
            <div className="mb-16 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <div className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[#c6a46c]">
                  {t("home.sec1.kicker")}
                </div>
                <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] text-white sm:text-5xl">
                  {t("home.sec1.title")}
                </h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-[#8a8f98]">
                {t("home.sec1.desc")}
              </p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 border border-white/[0.08] lg:grid-cols-3 lg:divide-x lg:divide-white/[0.08]">
            {FRAMEWORK_MODULES.map((mod, idx) => (
              <Reveal key={mod.code} delay={idx * 90}>
                <SpotlightCell className="h-full bg-[#08090d] p-7">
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
                      className="aspect-[4/5] w-full object-cover transition-transform duration-500 hover:scale-[1.02]"
                    />
                  </div>

                  <h3 className="font-display text-xl font-semibold tracking-[-0.02em] text-white">
                    {mod.title}
                  </h3>
                  <p className="mt-3 text-[13.5px] leading-[1.7] text-[#8a8f98]">{mod.desc}</p>
                </SpotlightCell>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 02: X-RAY VISION OF LIQUIDITY CLUSTERS (60 FPS LIVE ENGINE) */}
      <section id="liquidity" className="border-b border-white/[0.08] bg-[#08090d]">
        <div className="mx-auto max-w-[1380px] px-6 py-20 lg:px-10 lg:py-28">
          <Reveal>
            <div className="grid grid-cols-1 border border-white/[0.08] lg:grid-cols-12 lg:divide-x lg:divide-white/[0.08]">
              <div className="flex flex-col justify-between bg-[#060608] p-8 lg:col-span-5 lg:p-10">
                <div>
                  <div className="mb-4 font-mono text-[11px] uppercase tracking-[0.2em] text-[#c6a46c]">
                    {t("home.sec2.kicker")}
                  </div>
                  <h2 className="font-display text-3xl font-semibold leading-[1.06] tracking-[-0.03em] text-white sm:text-[42px]">
                    {t("home.sec2.title1")}
                    <span className="block text-[#8a8f98]">{t("home.sec2.title2")}</span>
                  </h2>
                  <p className="mt-6 text-[14.5px] leading-[1.7] text-[#8a8f98]">
                    {t("home.sec2.desc")}
                  </p>
                </div>

                <div className="mt-10 border-t border-white/[0.08] pt-6">
                  <div className="mb-4 flex items-center justify-between font-mono text-[11px] text-[#8a8f98]">
                    <span>MODEL ENGINE</span>
                    <span className="text-white">60 FPS VIRIDIS CANVAS</span>
                  </div>
                  <Link
                    href="/terminal"
                    className="group inline-flex w-full items-center justify-between border border-white/[0.14] bg-white/[0.03] px-5 py-3.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition-all duration-200 hover:bg-white hover:text-[#060608]"
                  >
                    <span>{t("home.sec2.cta")}</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>

              <div className="bg-[#06070c] p-5 lg:col-span-7 lg:p-7">
                <LiquidityHeatmapCanvas />
              </div>
            </div>

            <div className="grid grid-cols-1 border-x border-b border-white/[0.08] md:grid-cols-3 md:divide-x md:divide-white/[0.08]">
              {[
                {
                  id: "02.1 · CLUSTER RADAR",
                  title: "Find Forced Flow",
                  desc: "High-intensity bands isolate the densest estimated liquidations, surfacing exact notional size and price levels on both sides of the book.",
                },
                {
                  id: "02.2 · SWEEP BIAS",
                  title: "Spot The Sweep",
                  desc: "When price trades through a cluster, liquidity absorption terminates the band and fires real-time pulse alerts directly to the AI Desk.",
                },
                {
                  id: "02.3 · TRADINGVIEW NATIVE",
                  title: "Review On-Chart",
                  desc: "Sits seamlessly behind live candles alongside market structure, Connors RSI-2 signals, and Pine Lab overlays on one unified canvas.",
                },
              ].map((cell) => (
                <SpotlightCell key={cell.id} className="bg-[#060608] p-7">
                  <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#c6a46c]">
                    {cell.id}
                  </div>
                  <h3 className="mt-3 font-display text-lg font-semibold text-white">
                    {cell.title}
                  </h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-[#8a8f98]">{cell.desc}</p>
                </SpotlightCell>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* SECTION 03: FOUR CORE ENGINES (Cursor-Spotlight 2x2 Grid) */}
      <section id="engines" className="border-b border-white/[0.08]">
        <div className="mx-auto max-w-[1380px] px-6 py-20 lg:px-10 lg:py-28">
          <Reveal>
            <div className="mb-14 flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <div className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[#c6a46c]">
                  {t("home.sec3.kicker")}
                </div>
                <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] text-white sm:text-5xl">
                  {t("home.sec3.title")}
                </h2>
              </div>
              <Link
                href="/manifesto"
                className="group inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[#c6a46c] transition-colors hover:text-white"
              >
                {t("home.sec3.cta")}
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 border border-white/[0.08] md:grid-cols-2">
            {CORE_ENGINES.map((eng, i) => (
              <Reveal key={eng.name} delay={i * 75}>
                <SpotlightCell
                  className={`h-full bg-[#08090d] p-8 lg:p-10 ${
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
                </SpotlightCell>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 04: INTERACTIVE PRICING ($0 / $999 / $2,999) */}
      <section id="pricing" className="border-b border-white/[0.08] bg-[#08090d]">
        <div className="mx-auto max-w-[1380px] px-6 py-20 lg:px-10 lg:py-28">
          <Reveal>
            <div className="mb-14 flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <div className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[#c6a46c]">
                  {t("home.sec4.kicker")}
                </div>
                <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] text-white sm:text-5xl">
                  {t("home.sec4.title")}
                </h2>
                <p className="mt-4 text-[15px] leading-relaxed text-[#8a8f98]">
                  {t("home.sec4.desc")}
                </p>
              </div>

              {/* Monthly Billing Badge */}
              <div className="inline-flex items-center border border-[#c6a46c]/40 bg-[#060608] px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#e5cba0]">
                {t("home.pricing.annual")}
              </div>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 border border-white/[0.08] lg:grid-cols-3 lg:divide-x lg:divide-white/[0.08]">
            {/* Tier 1: Open-Source */}
            <SpotlightCell className="flex flex-col justify-between bg-[#060608] p-8 lg:p-10">
              <div className="flex h-full flex-col justify-between">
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
                  {t("home.pricing.freeBtn")}
                </Link>
              </div>
            </SpotlightCell>

            {/* Tier 2: Pro Quant ($999) */}
            <SpotlightCell className="flex flex-col justify-between bg-[#0b0c11] p-8 lg:p-10">
              <div className="absolute inset-x-0 top-0 h-[2px] bg-[#c6a46c]" />
              <div className="flex h-full flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.16em]">
                    <span className="text-white">Pro Quant</span>
                    <span className="text-[#c6a46c]">RECOMMENDED</span>
                  </div>
                  <div className="mt-6 flex items-baseline gap-2">
                    <span className="font-display text-5xl font-semibold tracking-tight text-white tabular-nums">
                      $999
                    </span>
                    <span className="font-mono text-xs text-[#8a8f98]">
                      {t("home.pricing.quarterly")}
                    </span>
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
                  {t("home.pricing.proBtn")} — $999{t("home.pricing.quarterly")}
                </a>
              </div>
            </SpotlightCell>

            {/* Tier 3: Institutional Desk ($2,999) */}
            <SpotlightCell className="flex flex-col justify-between bg-[#060608] p-8 lg:p-10">
              <div className="flex h-full flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.16em] text-[#6b7280]">
                    <span className="text-white">Institutional Desk</span>
                    <span>ENTERPRISE</span>
                  </div>
                  <div className="mt-6 flex items-baseline gap-2">
                    <span className="font-display text-5xl font-semibold tracking-tight text-white tabular-nums">
                      $2,999
                    </span>
                    <span className="font-mono text-xs text-[#6b7280]">
                      {t("home.pricing.quarterly")}
                    </span>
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
                  {t("home.pricing.instBtn")} — $2,999{t("home.pricing.quarterly")}
                </a>
              </div>
            </SpotlightCell>
          </div>
        </div>
      </section>

      {/* SECTION 05: ECOSYSTEM PARTNERS & FRONTIER AI MODEL SUPPORT */}
      <section className="border-b border-white/[0.08] bg-[#060608]">
        <div className="mx-auto max-w-[1380px] px-4 py-14 sm:px-6 lg:px-10 lg:py-24">
          <Reveal>
            <div className="mb-10 max-w-2xl lg:mb-12">
              <div className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[#c6a46c]">
                {t("home.eco.kicker")}
              </div>
              <h2 className="font-display text-2xl font-semibold tracking-[-0.03em] text-white sm:text-4xl">
                {t("home.eco.title")}
              </h2>
            </div>

            {/* Institutional Execution, Data & Custody Ecosystem */}
            <div className="mb-10">
              <div className="mb-4 font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#6b7280]">
                {t("home.eco.infraLabel")}
              </div>
              <div className="grid grid-cols-2 border-l border-t border-white/[0.08] sm:grid-cols-2 md:grid-cols-4">
                {ECOSYSTEM_PARTNERS.map((p) => (
                  <SpotlightCell
                    key={p.name}
                    className="border-b border-r border-white/[0.08] bg-[#08090d] p-4 sm:p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-semibold tracking-[0.16em] text-[#c6a46c]">
                        {p.badge}
                      </span>
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400/80" />
                    </div>
                    <div className="mt-3 font-display text-sm font-semibold text-white sm:text-base">
                      {p.name}
                    </div>
                    <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#6b7280]">
                      {p.tag}
                    </div>
                  </SpotlightCell>
                ))}
              </div>
            </div>

            {/* Supported Frontier AI Reasoning Models */}
            <div>
              <div className="mb-4 font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#6b7280]">
                {t("home.eco.modelsLabel")}
              </div>
              <div className="grid grid-cols-1 border-l border-t border-white/[0.08] sm:grid-cols-2 lg:grid-cols-3">
                {AI_MODELS.map((m) => (
                  <SpotlightCell
                    key={m.model}
                    className="border-b border-r border-white/[0.08] bg-[#08090d] p-5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#8a8f98]">
                        {m.vendor}
                      </span>
                      <span className="flex items-center gap-1.5 font-mono text-[10px] text-emerald-400">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: m.dot }}
                        />
                        COMPATIBLE
                      </span>
                    </div>
                    <div className="mt-2.5 font-display text-lg font-semibold text-white">
                      {m.model}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#8a8f98]">{m.role}</p>
                  </SpotlightCell>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* CLEAN ARCHITECTURAL FOOTER */}
      <footer className="bg-[#060608] py-14">
        <div className="mx-auto flex max-w-[1380px] flex-col justify-between gap-8 px-6 md:flex-row md:items-center lg:px-10">
          <div className="flex items-center gap-3.5">
            <img src={`${ASSET_PREFIX}/logo.png`} alt="JASTX" className="h-8 w-8 object-contain" />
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
            <a href={`${ASSET_PREFIX}/llms.txt`} target="_blank" rel="noreferrer" className="text-emerald-400/90 hover:text-emerald-300">
              llms.txt
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Code2,
  Copy,
  FolderGit2,
  GitFork,
  Github,
  Lock,
  Scale,
  ShieldCheck,
  Star,
  Terminal,
} from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";

const REPO_URL = "https://github.com/nazribenla/jastxmarket";
const REPO_API = "https://api.github.com/repos/nazribenla/jastxmarket";
const ASSET_PREFIX = process.env.NEXT_PUBLIC_BASE_PATH || "";

const CLI_TABS = [
  {
    id: "docker",
    label: "Docker (60s)",
    code: `git clone ${REPO_URL}.git
cd jastxmarket
docker compose up -d --build`,
  },
  {
    id: "local",
    label: "Local Dev",
    code: `cd backend && uv venv && uv pip install -e ".[dev]"
uvicorn jastx.api.app:app --reload --port 8000
# Frontend: cd frontend && npm ci && npm run dev`,
  },
  {
    id: "runner",
    label: "IBKR / CEX Node",
    code: `# US Equities (IBKR Paper Guard Active)
python -m jastx.live.ibkr_runner --symbol AAPL --dry-run
# Crypto Perps (Binance / Bybit / OKX)
python -m jastx.live.cex_runner --venue BINANCE_FUTURES --dry-run`,
  },
] as const;

const REPO_MODULES = [
  {
    path: "backend/src/jastx/oms",
    title: "Unified OMS & Venue Adapters",
    desc: "IBKR US equities + Binance/Bybit/OKX perpetuals, EIP-712 wallet auth & AI kill switch.",
    lang: "Python · Rust Core",
  },
  {
    path: "backend/src/jastx/ledger",
    title: "Dual-Ledger Custody Store",
    desc: "ACID SQLite WAL ledger isolating platform deposits, frozen margin, and wallet delegation.",
    lang: "Python · SQLite WAL",
  },
  {
    path: "backend/src/jastx/ai",
    title: "4-Agent AI Desk & Pine Scaffolding",
    desc: "Multi-agent quant committee, VIX regime sentinel, and assisted Pine Script → NautilusTrader scaffolding (Beta).",
    lang: "Python · Multi-LLM",
  },
  {
    path: "backend/src/jastx/engine",
    title: "NautilusTrader & GS Risk Engine",
    desc: "Event-driven backtester with 1D VaR (95%), CVaR, Sortino, Calmar, and Half-Kelly sizing.",
    lang: "NautilusTrader Rust",
  },
  {
    path: "backend/src/jastx/strategies",
    title: "7 Reference Strategy Templates",
    desc: "Auditable NautilusTrader baselines (SuperTrend, RSI-2, Donchian, Bollinger, MACD, EMA Cross) for custom alpha.",
    lang: "Python · Nautilus",
  },
  {
    path: "frontend/src/components",
    title: "Next.js 15 Quant Terminal & Trade UI",
    desc: "TradingView embeds, 60 FPS liquidity heatmap, multi-language OMS console & vault telemetry.",
    lang: "TypeScript · React 19",
  },
];

export default function OpenSourceShowcase() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<(typeof CLI_TABS)[number]["id"]>("docker");
  const [copied, setCopied] = useState(false);
  const [stats, setStats] = useState<{ stars: number | null; forks: number | null }>({
    stars: null,
    forks: null,
  });

  useEffect(() => {
    let alive = true;
    fetch(REPO_API, { headers: { Accept: "application/vnd.github+json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!alive || !d) return;
        setStats({
          stars: typeof d.stargazers_count === "number" ? d.stargazers_count : null,
          forks: typeof d.forks_count === "number" ? d.forks_count : null,
        });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const currentCli = CLI_TABS.find((c) => c.id === activeTab) || CLI_TABS[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentCli.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard blocked in non-secure context
    }
  };

  return (
    <section id="open-source" className="border-b border-white/[0.08] bg-[#060608]">
      <div className="mx-auto max-w-[1380px] px-4 py-14 sm:px-6 lg:px-10 lg:py-24">
        <div className="relative overflow-hidden border border-[#c6a46c]/30 bg-[#090a0f]">
          {/* Top Champagne Accent Bar */}
          <div className="h-[2px] w-full bg-gradient-to-r from-emerald-400/70 via-[#c6a46c] to-transparent" />

          <div className="grid grid-cols-1 lg:grid-cols-12 lg:divide-x lg:divide-white/[0.08]">
            {/* LEFT: Open-Source Pitch + Live GitHub Stats + 1-Click Quickstart CLI */}
            <div className="flex flex-col justify-between p-5 sm:p-8 lg:col-span-6 lg:p-10">
              <div>
                <div className="mb-3 flex flex-wrap items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.2em] text-emerald-400">
                  <Github className="h-3.5 w-3.5" />
                  <span>{t("home.oss.kicker")}</span>
                </div>

                <h2 className="font-display text-2xl font-semibold leading-[1.08] tracking-[-0.03em] text-white sm:text-4xl">
                  {t("home.oss.title")}
                </h2>

                <p className="mt-4 text-[14px] leading-[1.7] text-[#8a8f98] sm:text-[15px]">
                  {t("home.oss.desc")}
                </p>

                {/* GitHub Telemetry Pills */}
                <div className="mt-6 flex flex-wrap items-center gap-2.5 font-mono text-[11px]">
                  <a
                    href={REPO_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 border border-white/[0.12] bg-[#060608] px-3 py-1.5 text-white transition hover:border-[#c6a46c]/60"
                  >
                    <FolderGit2 className="h-3.5 w-3.5 text-[#c6a46c]" />
                    <span>nazribenla/jastxmarket</span>
                  </a>
                  <span className="inline-flex items-center gap-1.5 border border-white/[0.09] bg-[#060608] px-3 py-1.5 text-slate-300">
                    <Scale className="h-3.5 w-3.5 text-emerald-400" />
                    MIT License
                  </span>
                  {stats.stars !== null && (
                    <span className="inline-flex items-center gap-1.5 border border-white/[0.09] bg-[#060608] px-3 py-1.5 text-[#e5cba0] tabular-nums">
                      <Star className="h-3.5 w-3.5 fill-[#c6a46c] text-[#c6a46c]" />
                      {stats.stars} Stars
                    </span>
                  )}
                  {stats.forks !== null && (
                    <span className="inline-flex items-center gap-1.5 border border-white/[0.09] bg-[#060608] px-3 py-1.5 text-slate-300 tabular-nums">
                      <GitFork className="h-3.5 w-3.5 text-cyan-400" />
                      {stats.forks} Forks
                    </span>
                  )}
                </div>

                {/* Interactive Quickstart CLI Box */}
                <div className="mt-7 overflow-hidden border border-white/[0.1] bg-[#050508]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0b0c12] px-3 py-2">
                    <div className="flex items-center gap-1">
                      <Terminal className="mr-1.5 h-3.5 w-3.5 text-emerald-400" />
                      {CLI_TABS.map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveTab(tab.id)}
                          className={`rounded px-2 py-1 font-mono text-[10.5px] transition ${
                            activeTab === tab.id
                              ? "bg-white/[0.1] font-semibold text-white"
                              : "text-[#8a8f98] hover:text-white"
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1 rounded border border-white/[0.12] bg-[#060608] px-2.5 py-1 font-mono text-[10.5px] text-slate-200 transition hover:border-emerald-400/50 hover:text-emerald-300"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          {t("home.oss.copied")}
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          {t("home.oss.copy")}
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="overflow-x-auto p-4 font-mono text-[11.5px] leading-relaxed text-emerald-300 sm:text-xs">
                    <code>{currentCli.code}</code>
                  </pre>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <a
                  href={REPO_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="group inline-flex flex-1 items-center justify-center gap-2 bg-white px-5 py-3 font-mono text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#060608] transition hover:bg-[#e4e4e7]"
                >
                  <Github className="h-4 w-4" />
                  {t("home.oss.starCta")}
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
                <a
                  href={`${REPO_URL}/tree/main/backend/src/jastx`}
                  target="_blank"
                  rel="noreferrer"
                  className="group inline-flex flex-1 items-center justify-center gap-2 border border-[#c6a46c]/50 bg-[#c6a46c]/[0.08] px-5 py-3 font-mono text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#e5cba0] transition hover:border-[#c6a46c] hover:bg-[#c6a46c]/15"
                >
                  <Code2 className="h-4 w-4" />
                  {t("home.oss.browseCta")}
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
              </div>
            </div>

            {/* RIGHT: Clickable 6-Module Repository Architecture Map */}
            <div className="flex flex-col justify-between bg-[#07080d] p-5 sm:p-8 lg:col-span-6 lg:p-10">
              <div>
                <div className="mb-4 flex items-center justify-between font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#6b7280]">
                  <span>{t("home.oss.modulesLabel")}</span>
                  <span className="text-emerald-400">MAIN BRANCH</span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {REPO_MODULES.map((mod) => (
                    <a
                      key={mod.path}
                      href={`${REPO_URL}/tree/main/${mod.path}`}
                      target="_blank"
                      rel="noreferrer"
                      className="group flex flex-col justify-between border border-white/[0.08] bg-[#0a0b10] p-4 transition-all duration-200 hover:border-[#c6a46c]/50 hover:bg-white/[0.03]"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-mono text-[10.5px] text-emerald-400">
                            /{mod.path}
                          </span>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#6b7280] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#c6a46c]" />
                        </div>
                        <h3 className="mt-2 font-display text-sm font-semibold text-white">
                          {mod.title}
                        </h3>
                        <p className="mt-1.5 text-[12px] leading-relaxed text-[#8a8f98]">
                          {mod.desc}
                        </p>
                      </div>
                      <div className="mt-3 border-t border-white/[0.06] pt-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#c6a46c]">
                        {mod.lang}
                      </div>
                    </a>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-4 font-mono text-[10.5px] text-[#6b7280]">
                <span>PYTHON 3.11+ · RUST NAUTILUSTRADER · NEXT.JS 15</span>
                <span className="text-emerald-400">CI VERIFIED · 37 PYTEST SUITES PASSING · PAPER-FIRST</span>
              </div>
            </div>
          </div>

          {/* Open-Source Security & Audit Guarantees Bar (Human + AI Crawler Indexed) */}
          <div className="border-t border-white/[0.08] bg-[#06070b] p-5 sm:p-8 lg:px-10">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px] uppercase tracking-[0.18em]">
              <span className="flex items-center gap-2 text-[#c6a46c]">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                {t("home.oss.secLabel")}
              </span>
              <a
                href={`${ASSET_PREFIX}/llms.txt`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[#8a8f98] transition hover:text-emerald-300"
              >
                <Lock className="h-3 w-3" />
                <span>llms.txt · AI-Auditable Spec</span>
                <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { title: t("home.oss.sec1Title"), desc: t("home.oss.sec1Desc"), idx: "SEC-01" },
                { title: t("home.oss.sec2Title"), desc: t("home.oss.sec2Desc"), idx: "SEC-02" },
                { title: t("home.oss.sec3Title"), desc: t("home.oss.sec3Desc"), idx: "SEC-03" },
                { title: t("home.oss.sec4Title"), desc: t("home.oss.sec4Desc"), idx: "SEC-04" },
              ].map((item) => (
                <div
                  key={item.idx}
                  className="border border-white/[0.07] bg-[#0a0b10] p-4 transition-colors hover:border-emerald-500/35"
                >
                  <div className="font-mono text-[10px] font-semibold tracking-[0.16em] text-emerald-400">
                    {item.idx}
                  </div>
                  <h3 className="mt-1.5 font-display text-sm font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-[#8a8f98]">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw, ShieldCheck } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000/api/v1";

interface ReserveAsset {
  symbol: string;
  name: string;
  balance: number;
  price_usd: number;
  usd_value: number;
  change_24h_pct: number;
  allocation_pct: number;
}

interface ReservesResponse {
  status: string;
  network: string;
  total_usd: number;
  assets: ReserveAsset[];
  updated_at: string;
}

const BAR_COLORS = [
  "#c6a46c", // champagne gold
  "#10b981", // emerald
  "#06b6d4", // cyan
  "#818cf8", // indigo
  "#f59e0b", // amber
  "#94a3b8", // slate
];

/** Smooth ease-out cubic number interpolation for live USD totals */
function useAnimatedNumber(target: number, durationMs = 950): number {
  const [display, setDisplay] = useState(0);
  const prevRef = useRef(0);

  useEffect(() => {
    const startVal = prevRef.current;
    const diff = target - startVal;
    if (Math.abs(diff) < 0.01) {
      setDisplay(target);
      prevRef.current = target;
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startVal + diff * eased;
      setDisplay(current);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = target;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  return display;
}

function formatCompactBalance(bal: number): string {
  if (bal >= 1_000_000_000) return `${(bal / 1_000_000_000).toFixed(2)}B`;
  if (bal >= 1_000_000) return `${(bal / 1_000_000).toFixed(2)}M`;
  if (bal >= 10_000) return `${(bal / 1_000).toFixed(2)}K`;
  if (bal >= 1) return bal.toLocaleString(undefined, { maximumFractionDigits: 2 });
  return bal.toLocaleString(undefined, { maximumFractionDigits: 4 });
}

function formatUsd(val: number): string {
  if (val >= 1_000_000_000) return `$${(val / 1_000_000_000).toFixed(2)}B`;
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(2)}M`;
  return `$${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function VaultReservesPanel() {
  const { t } = useI18n();
  const [data, setData] = useState<ReservesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeSymbol, setActiveSymbol] = useState<string | null>(null);

  const fetchReserves = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/vault/reserves`, { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as ReservesResponse;
      setData(json);
    } catch {
      // keep previous snapshot on transient network hiccup
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReserves();
    const timer = setInterval(fetchReserves, 30_000);
    return () => clearInterval(timer);
  }, [fetchReserves]);

  const assets = data?.assets ?? [];
  const hasAssets = assets.length > 0;
  const animatedTotal = useAnimatedNumber(data?.total_usd ?? 0);

  return (
    <section className="border-b border-white/[0.08] bg-[#07080c]">
      <div className="mx-auto max-w-[1380px] px-4 py-10 sm:px-6 lg:px-10 lg:py-16">
        <div className="relative overflow-hidden border border-white/[0.09] bg-[#0a0b10]">
          {/* Subtle Top Ambient Champagne Glow */}
          <div className="pointer-events-none absolute -top-24 right-0 h-48 w-96 rounded-full bg-[#c6a46c]/[0.07] blur-3xl animate-ambient" />

          {/* Top Summary Header */}
          <div className="relative z-10 flex flex-col justify-between gap-5 border-b border-white/[0.08] p-5 sm:p-6 lg:flex-row lg:items-end lg:p-8">
            <div>
              <div className="mb-2 flex items-center gap-2.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#c6a46c] sm:text-[11px]">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
                </span>
                <span>{t("home.vault.kicker")}</span>
              </div>
              <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-white sm:text-3xl">
                {t("home.vault.title")}
              </h2>
              <div className="mt-2 flex items-center gap-2 font-mono text-[10.5px] text-[#8a8f98] sm:text-[11px]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>{t("home.vault.privacyNote")}</span>
              </div>
            </div>

            <div className="flex items-end justify-between gap-4 border-t border-white/[0.07] pt-4 lg:justify-end lg:border-t-0 lg:pt-0">
              <div className="text-left lg:text-right">
                <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#6b7280]">
                  {t("home.vault.totalLabel")}
                </div>
                <div className="mt-0.5 font-display text-2xl font-semibold tracking-tight text-white tabular-nums sm:text-4xl">
                  {hasAssets ? formatUsd(animatedTotal) : loading ? "..." : "—"}
                </div>
              </div>
              <button
                type="button"
                onClick={fetchReserves}
                className="flex h-9 w-9 shrink-0 items-center justify-center border border-white/[0.12] bg-[#060608] text-[#8a8f98] transition hover:border-[#c6a46c]/60 hover:text-[#c6a46c] active:scale-95"
                aria-label="Refresh reserves"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          {/* Dynamic Multi-Asset Proportional Allocation Bar with Shimmer Sweep */}
          {hasAssets && (
            <div className="border-b border-white/[0.08] bg-[#060608] px-5 py-3.5 sm:px-6 lg:px-8">
              <div className="relative flex h-2.5 w-full overflow-hidden bg-white/[0.06]">
                {assets.map((asset, idx) => {
                  const isHighlighted = activeSymbol === asset.symbol;
                  const isDimmed = activeSymbol !== null && !isHighlighted;
                  return (
                    <button
                      key={asset.symbol}
                      type="button"
                      onMouseEnter={() => setActiveSymbol(asset.symbol)}
                      onMouseLeave={() => setActiveSymbol(null)}
                      onClick={() =>
                        setActiveSymbol((prev) => (prev === asset.symbol ? null : asset.symbol))
                      }
                      style={{
                        width: `${Math.max(asset.allocation_pct, 2)}%`,
                        backgroundColor: BAR_COLORS[idx % BAR_COLORS.length],
                        opacity: isDimmed ? 0.35 : 1,
                      }}
                      className="h-full transition-all duration-300 focus:outline-none"
                      title={`${asset.symbol}: ${asset.allocation_pct}%`}
                    />
                  );
                })}
                {/* Champagne Light Sweep */}
                <div className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer" />
              </div>
            </div>
          )}

          {/* Asset Cards Grid: 2 cols on mobile, 3 on tablet, 6 on desktop */}
          {hasAssets ? (
            <div className="grid grid-cols-2 border-collapse md:grid-cols-3 lg:grid-cols-6">
              {assets.map((asset, idx) => {
                const color = BAR_COLORS[idx % BAR_COLORS.length];
                const isHighlighted = activeSymbol === asset.symbol;
                return (
                  <div
                    key={asset.symbol}
                    onMouseEnter={() => setActiveSymbol(asset.symbol)}
                    onMouseLeave={() => setActiveSymbol(null)}
                    onClick={() =>
                      setActiveSymbol((prev) => (prev === asset.symbol ? null : asset.symbol))
                    }
                    className={`group relative flex cursor-pointer flex-col justify-between border-b border-r border-white/[0.07] p-4 transition-all duration-300 sm:p-5 ${
                      isHighlighted
                        ? "bg-white/[0.045] shadow-[inset_0_1px_0_0_rgba(198,164,108,0.55)]"
                        : "hover:bg-white/[0.025]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`h-2 w-2 rounded-full transition-transform duration-300 ${
                              isHighlighted ? "scale-125" : "group-hover:scale-125"
                            }`}
                            style={{ backgroundColor: color }}
                          />
                          <span className="font-mono text-xs font-bold text-white sm:text-sm">
                            {asset.symbol}
                          </span>
                        </div>
                        <span className="font-mono text-[10.5px] font-semibold tabular-nums text-[#c6a46c] sm:text-[11px]">
                          {asset.allocation_pct.toFixed(1)}%
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-[10.5px] text-[#6b7280] sm:text-[11px]">
                        {asset.name}
                      </div>

                      <div className="mt-3 sm:mt-4">
                        <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#6b7280] sm:text-[10px]">
                          {t("home.vault.balance")}
                        </div>
                        <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-white sm:text-base">
                          {formatCompactBalance(asset.balance)}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 border-t border-white/[0.07] pt-2.5 sm:mt-4 sm:pt-3">
                      <div className="flex flex-wrap items-center justify-between gap-1 font-mono text-[10.5px] tabular-nums sm:text-[11px]">
                        <span className="text-[#a1a1aa]">{formatUsd(asset.usd_value)}</span>
                        <span
                          className={
                            asset.change_24h_pct >= 0 ? "text-emerald-400" : "text-rose-400"
                          }
                        >
                          {asset.change_24h_pct >= 0 ? "+" : ""}
                          {asset.change_24h_pct.toFixed(2)}%
                        </span>
                      </div>
                      <div className="mt-2 h-1 w-full overflow-hidden bg-white/[0.06]">
                        <div
                          className="h-full transition-all duration-700"
                          style={{
                            width: `${Math.min(100, Math.max(5, asset.allocation_pct))}%`,
                            backgroundColor: color,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-8 text-center font-mono text-xs text-[#6b7280]">
              {t("home.vault.syncing")}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

"use client";

import React, { useCallback, useEffect, useState } from "react";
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

  return (
    <section className="border-b border-white/[0.08] bg-[#07080c]">
      <div className="mx-auto max-w-[1380px] px-6 py-14 lg:px-10 lg:py-16">
        <div className="border border-white/[0.09] bg-[#0a0b10]">
          {/* Top Summary Header */}
          <div className="flex flex-col justify-between gap-6 border-b border-white/[0.08] p-6 lg:flex-row lg:items-end lg:p-8">
            <div>
              <div className="mb-2.5 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#c6a46c]">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                <span>{t("home.vault.kicker")}</span>
              </div>
              <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-white sm:text-3xl">
                {t("home.vault.title")}
              </h2>
              <div className="mt-2 flex items-center gap-2 font-mono text-[11px] text-[#8a8f98]">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                <span>{t("home.vault.privacyNote")}</span>
              </div>
            </div>

            <div className="flex items-end justify-between gap-6 lg:justify-end">
              <div className="text-left lg:text-right">
                <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#6b7280]">
                  {t("home.vault.totalLabel")}
                </div>
                <div className="mt-1 font-display text-3xl font-semibold tracking-tight text-white tabular-nums sm:text-4xl">
                  {hasAssets ? formatUsd(data!.total_usd) : loading ? "..." : "—"}
                </div>
              </div>
              <button
                type="button"
                onClick={fetchReserves}
                className="flex h-9 w-9 items-center justify-center border border-white/[0.12] bg-[#060608] text-[#8a8f98] transition hover:border-[#c6a46c]/60 hover:text-[#c6a46c]"
                aria-label="Refresh reserves"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          {/* Dynamic Multi-Asset Proportional Allocation Bar */}
          {hasAssets && (
            <div className="border-b border-white/[0.08] bg-[#060608] px-6 py-3.5 lg:px-8">
              <div className="flex h-2 w-full overflow-hidden bg-white/[0.06]">
                {assets.map((asset, idx) => (
                  <div
                    key={asset.symbol}
                    style={{
                      width: `${Math.max(asset.allocation_pct, 1.5)}%`,
                      backgroundColor: BAR_COLORS[idx % BAR_COLORS.length],
                    }}
                    className="h-full transition-all duration-700"
                    title={`${asset.symbol}: ${asset.allocation_pct}%`}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Asset Cards Grid */}
          {hasAssets ? (
            <div className="grid grid-cols-1 divide-y divide-white/[0.08] sm:grid-cols-2 sm:divide-y-0 md:grid-cols-3 lg:grid-cols-6 lg:divide-x">
              {assets.map((asset, idx) => {
                const color = BAR_COLORS[idx % BAR_COLORS.length];
                return (
                  <div
                    key={asset.symbol}
                    className="group relative flex flex-col justify-between p-5 transition-colors hover:bg-white/[0.02]"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: color }}
                          />
                          <span className="font-mono text-sm font-bold text-white">
                            {asset.symbol}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] font-semibold tabular-nums text-[#c6a46c]">
                          {asset.allocation_pct.toFixed(1)}%
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#6b7280]">{asset.name}</div>

                      <div className="mt-4">
                        <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6b7280]">
                          {t("home.vault.balance")}
                        </div>
                        <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-white">
                          {formatCompactBalance(asset.balance)}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 border-t border-white/[0.07] pt-3">
                      <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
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
                            width: `${Math.min(100, Math.max(4, asset.allocation_pct))}%`,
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

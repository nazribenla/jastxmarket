"use client";

import Link from "next/link";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import OmsTradeConsole from "@/components/OmsTradeConsole";
import { useI18n } from "@/i18n/I18nProvider";

export default function TradePage() {
  const { t } = useI18n();
  return (
    <main className="min-h-screen bg-[#060608] px-4 py-6 text-slate-100 md:px-8">
      <div className="mx-auto max-w-7xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3 text-xs">
          <div className="flex items-center gap-3">
            <Link
              href="/terminal"
              className="rounded-md border border-slate-800 bg-slate-900 px-3 py-1 font-medium text-slate-300 hover:border-emerald-500/50 hover:text-emerald-300"
            >
              {t("nav.backTerminal")}
            </Link>
            <span className="font-mono text-slate-400">JASTX / TRADE &amp; DUAL FUNDING</span>
          </div>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link href="/" className="text-slate-400 hover:text-white">
              {t("nav.home")}
            </Link>
          </div>
        </div>
        <OmsTradeConsole defaultSymbol="AAPL" />
      </div>
    </main>
  );
}

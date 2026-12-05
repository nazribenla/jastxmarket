import Link from "next/link";
import OmsTradeConsole from "@/components/OmsTradeConsole";

export default function TradePage() {
  return (
    <main className="min-h-screen bg-[#060608] px-4 py-6 text-slate-100 md:px-8">
      <div className="mx-auto max-w-7xl space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3 text-xs">
          <div className="flex items-center gap-3">
            <Link
              href="/terminal"
              className="rounded-md border border-slate-800 bg-slate-900 px-3 py-1 font-medium text-slate-300 hover:border-emerald-500/50 hover:text-emerald-300"
            >
              ← Back to Quant Terminal
            </Link>
            <span className="font-mono text-slate-400">JASTX / TRADE &amp; DUAL FUNDING</span>
          </div>
          <Link href="/" className="text-slate-400 hover:text-white">
            Home
          </Link>
        </div>
        <OmsTradeConsole defaultSymbol="AAPL" />
      </div>
    </main>
  );
}

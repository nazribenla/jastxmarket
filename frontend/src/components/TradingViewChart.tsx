"use client";

import React, { useEffect, useRef } from "react";

const TV_EXCHANGE_MAP: Record<string, string> = {
  SPY: "AMEX:SPY",
  IWM: "AMEX:IWM",
  DIA: "AMEX:DIA",
  GLD: "AMEX:GLD",
};

function toTradingViewSymbol(symbol: string): string {
  const sym = symbol.trim().toUpperCase();
  if (sym.includes(":")) return sym;
  return TV_EXCHANGE_MAP[sym] || `NASDAQ:${sym}`;
}

export default function TradingViewChart({ symbol }: { symbol: string }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.innerHTML = "";
    const widgetDiv = document.createElement("div");
    widgetDiv.className = "tradingview-widget-container__widget h-full w-full";
    container.appendChild(widgetDiv);

    const script = document.createElement("script");
    script.src =
      "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
    script.type = "text/javascript";
    script.async = true;
    script.innerHTML = JSON.stringify({
      autosize: true,
      symbol: toTradingViewSymbol(symbol),
      interval: "D",
      timezone: "America/New_York",
      theme: "dark",
      style: "1",
      locale: "en",
      backgroundColor: "#0d1321",
      gridColor: "rgba(30, 41, 59, 0.5)",
      allow_symbol_change: true,
      calendar: false,
      support_host: "https://www.tradingview.com",
    });
    container.appendChild(script);
  }, [symbol]);

  return (
    <div className="h-[380px] w-full overflow-hidden rounded-lg border border-slate-800 bg-[#0d1321]">
      <div ref={containerRef} className="tradingview-widget-container h-full w-full" />
    </div>
  );
}

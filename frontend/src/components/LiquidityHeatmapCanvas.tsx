"use client";

import React, { useEffect, useRef, useState } from "react";

interface BarItem {
  o: number;
  h: number;
  l: number;
  c: number;
}

interface BandItem {
  price: number;
  sizeM: number;
  basePhase: number;
  sweptAt: number; // timestamp ms when recently swept
}

/**
 * Real-time 60fps animated Viridis Liquidation / Liquidity Cluster Heatmap
 * with streaming candlesticks, live depth histogram, sweep pulse bubbles, and hover crosshair.
 */
export default function LiquidityHeatmapCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const mouseRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 760;
    const H = 400;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;

    const chartW = 500;
    const padTop = 18;
    const padBot = 24;
    const plotH = H - padTop - padBot;

    const minPrice = 50000;
    const maxPrice = 100000;
    const priceToY = (p: number) =>
      padTop + ((maxPrice - p) / (maxPrice - minPrice)) * plotH;
    const yToPrice = (y: number) =>
      maxPrice - ((y - padTop) / plotH) * (maxPrice - minPrice);

    // Initialize 96 streaming candlesticks
    const bars: BarItem[] = [];
    let curPrice = 74500;
    let trendDir = 1;
    let stepCount = 0;

    const makeNextBar = (prev: number): BarItem => {
      stepCount++;
      if (stepCount % 26 === 0) trendDir = -trendDir;
      if (prev > 91500) trendDir = -1;
      if (prev < 58500) trendDir = 1;

      const drift = trendDir * (380 + Math.sin(stepCount * 0.23) * 280);
      const shock = (Math.random() - 0.48) * 1450;
      const o = prev;
      const c = Math.max(54500, Math.min(95500, o + drift + shock));
      const h = Math.min(98500, Math.max(o, c) + Math.random() * 750);
      const l = Math.max(51500, Math.min(o, c) - Math.random() * 750);
      return { o, h, l, c };
    };

    for (let i = 0; i < 96; i++) {
      const b = makeNextBar(curPrice);
      bars.push(b);
      curPrice = b.c;
    }

    // Dynamic liquidation clusters
    const bands: BandItem[] = [
      { price: 94200, sizeM: 52.4, basePhase: 0.2, sweptAt: 0 },
      { price: 88600, sizeM: 38.9, basePhase: 1.4, sweptAt: 0 },
      { price: 81400, sizeM: 44.7, basePhase: 2.6, sweptAt: 0 },
      { price: 75200, sizeM: 33.6, basePhase: 3.1, sweptAt: 0 },
      { price: 66800, sizeM: 68.6, basePhase: 4.5, sweptAt: 0 },
      { price: 59800, sizeM: 71.2, basePhase: 5.3, sweptAt: 0 },
    ];

    let lastTick = performance.now();
    let rafId = 0;
    let livePulse = 0;

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);

      // Advance live market tick every 240ms
      if (!pausedRef.current && now - lastTick >= 240) {
        lastTick = now;
        const next = makeNextBar(curPrice);
        bars.shift();
        bars.push(next);
        curPrice = next.c;

        // Check if price swept any liquidity band
        for (const band of bands) {
          if (next.l <= band.price && next.h >= band.price) {
            band.sweptAt = now;
            band.sizeM = Math.max(22, +(band.sizeM * 0.72 + Math.random() * 14).toFixed(1));
          } else {
            // Slowly rebuild liquidity when away from price
            band.sizeM = Math.min(76, +(band.sizeM + Math.random() * 0.65).toFixed(1));
          }
        }
      }

      livePulse = now * 0.0025;

      ctx.save();
      ctx.scale(dpr, dpr);

      // Background
      ctx.fillStyle = "#06070c";
      ctx.fillRect(0, 0, W, H);

      // 1. Viridis base wash
      const baseGrad = ctx.createLinearGradient(0, padTop, 0, H - padBot);
      baseGrad.addColorStop(0, "rgba(48, 12, 68, 0.80)");
      baseGrad.addColorStop(0.5, "rgba(35, 16, 62, 0.74)");
      baseGrad.addColorStop(1, "rgba(24, 11, 46, 0.84)");
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, padTop, chartW, plotH);

      // Subtle animated horizontal strata
      for (let i = 0; i < 55; i++) {
        const yy = padTop + (i / 55) * plotH;
        const alpha = 0.04 + 0.03 * Math.sin(livePulse + i * 0.6);
        ctx.fillStyle = i % 3 === 0 ? `rgba(45, 112, 142, ${alpha})` : `rgba(85, 35, 115, ${alpha})`;
        ctx.fillRect(0, yy, chartW, plotH / 55);
      }

      // 2. Dynamic Liquidation Bands + Right-side Depth Profile
      for (const band of bands) {
        const cy = priceToY(band.price);
        const shimmer = 0.92 + 0.08 * Math.sin(livePulse * 1.4 + band.basePhase);
        const intensity = Math.min(1, (band.sizeM / 70) * shimmer);
        const bh = 9 + intensity * 11;

        const g = ctx.createLinearGradient(0, cy - bh, 0, cy + bh);
        g.addColorStop(0, "rgba(33, 145, 140, 0)");
        if (intensity > 0.72) {
          g.addColorStop(0.32, "rgba(94, 201, 98, 0.52)");
          g.addColorStop(0.5, `rgba(253, 231, 37, ${0.88 * shimmer})`);
          g.addColorStop(0.68, "rgba(94, 201, 98, 0.52)");
        } else {
          g.addColorStop(0.5, `rgba(53, 183, 121, ${intensity * 0.72})`);
        }
        g.addColorStop(1, "rgba(33, 145, 140, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, cy - bh, chartW, bh * 2);

        // Right-side live depth bar
        const profW = 20 + intensity * 92;
        const pg = ctx.createLinearGradient(chartW, 0, chartW + profW, 0);
        pg.addColorStop(0, "rgba(45, 112, 142, 0.68)");
        pg.addColorStop(1, intensity > 0.78 ? "rgba(253, 231, 37, 0.85)" : "rgba(53, 183, 121, 0.55)");
        ctx.fillStyle = pg;
        ctx.fillRect(chartW, cy - bh * 0.55, profW, bh * 1.1);

        ctx.fillStyle = "#cbd5e1";
        ctx.font = "600 10px ui-monospace, SFMono-Regular, monospace";
        ctx.fillText(
          `${band.price.toLocaleString()}  $${band.sizeM.toFixed(1)}M`,
          chartW + profW + 6,
          cy + 3
        );

        // Sweep pulse ring when price hits cluster
        const sinceSweep = now - band.sweptAt;
        if (band.sweptAt > 0 && sinceSweep < 1400) {
          const prog = sinceSweep / 1400;
          const radius = 6 + prog * 22;
          ctx.beginPath();
          ctx.arc(chartW - 6, cy, radius, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(253, 231, 37, ${1 - prog})`;
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = `rgba(253, 231, 37, ${1 - prog})`;
          ctx.font = "700 10px ui-monospace, SFMono-Regular, monospace";
          ctx.fillText("SWEEP", chartW - 50, cy - 10);
        }
      }

      // Background volume ticks along depth edge
      for (let i = 0; i < 40; i++) {
        const yy = padTop + (i / 40) * plotH;
        const w = 10 + 18 * Math.abs(Math.sin(i * 1.3 + livePulse * 0.4));
        ctx.fillStyle = "rgba(71, 85, 105, 0.28)";
        ctx.fillRect(chartW, yy, w, plotH / 46);
      }

      // 3. Streaming Candlesticks
      const stepX = chartW / bars.length;
      bars.forEach((bar, i) => {
        const x = i * stepX + stepX * 0.5;
        const yO = priceToY(bar.o);
        const yC = priceToY(bar.c);
        const yH = priceToY(bar.h);
        const yL = priceToY(bar.l);
        const bull = bar.c >= bar.o;

        ctx.strokeStyle = bull ? "#10b981" : "#ef4444";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, yH);
        ctx.lineTo(x, yL);
        ctx.stroke();

        ctx.fillStyle = bull ? "#10b981" : "#ef4444";
        ctx.fillRect(x - 1.7, Math.min(yO, yC), 3.4, Math.max(1.5, Math.abs(yC - yO)));
      });

      // Live price horizontal dashed guide
      const lastBar = bars[bars.length - 1];
      const curY = priceToY(lastBar.c);
      const isUp = lastBar.c >= lastBar.o;

      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = isUp ? "rgba(16, 185, 129, 0.55)" : "rgba(239, 68, 68, 0.55)";
      ctx.beginPath();
      ctx.moveTo(0, curY);
      ctx.lineTo(W - 64, curY);
      ctx.stroke();
      ctx.setLineDash([]);

      // 4. Right Price Axis + Live Ticking Price Pill
      const axisX = W - 56;
      const priceTicks = [100000, 90000, 80000, 70000, 60000, 50000];
      ctx.fillStyle = "#64748b";
      ctx.font = "10px ui-monospace, SFMono-Regular, monospace";
      priceTicks.forEach((pt) => {
        ctx.fillText(pt.toLocaleString(), axisX, priceToY(pt) + 3);
      });

      ctx.fillStyle = isUp ? "#10b981" : "#ef4444";
      ctx.fillRect(axisX - 6, curY - 9, 56, 18);
      ctx.fillStyle = isUp ? "#050507" : "#ffffff";
      ctx.font = "700 10px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText(Math.round(lastBar.c).toLocaleString(), axisX - 2, curY + 3);

      // 5. Interactive Hover Crosshair
      if (mouseRef.current) {
        const { x: mx, y: my } = mouseRef.current;
        if (mx >= 0 && mx <= chartW && my >= padTop && my <= H - padBot) {
          ctx.setLineDash([2, 3]);
          ctx.strokeStyle = "rgba(148, 163, 184, 0.5)";
          ctx.beginPath();
          ctx.moveTo(mx, padTop);
          ctx.lineTo(mx, H - padBot);
          ctx.moveTo(0, my);
          ctx.lineTo(chartW, my);
          ctx.stroke();
          ctx.setLineDash([]);

          const hoverP = Math.round(yToPrice(my));
          ctx.fillStyle = "#1e293b";
          ctx.fillRect(axisX - 6, my - 9, 56, 18);
          ctx.fillStyle = "#e2e8f0";
          ctx.font = "600 10px ui-monospace, SFMono-Regular, monospace";
          ctx.fillText(hoverP.toLocaleString(), axisX - 2, my + 3);
        }
      }

      // 6. Bottom-left Legend Box ("Liq. per row")
      const lx = 12;
      const ly = H - 134;
      ctx.fillStyle = "rgba(7, 10, 18, 0.9)";
      ctx.strokeStyle = "rgba(51, 65, 85, 0.7)";
      ctx.lineWidth = 1;
      ctx.fillRect(lx, ly, 92, 102);
      ctx.strokeRect(lx, ly, 92, 102);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "600 9.5px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("Liq. per row", lx + 8, ly + 15);

      const legendRows = [
        { c: "#fde725", v: "> $68.6M" },
        { c: "#90d743", v: "$60.9M" },
        { c: "#35b779", v: "$52.7M" },
        { c: "#21918c", v: "$43.7M" },
        { c: "#31688e", v: "$33.7M" },
        { c: "#443983", v: "$21.9M" },
        { c: "#440154", v: "$4.4M" },
      ];
      legendRows.forEach((row, i) => {
        const ry = ly + 24 + i * 11;
        ctx.fillStyle = row.c;
        ctx.fillRect(lx + 8, ry, 8, 8);
        ctx.fillStyle = "#cbd5e1";
        ctx.font = "9.5px ui-monospace, SFMono-Regular, monospace";
        ctx.fillText(row.v, lx + 24, ry + 7);
      });

      ctx.restore();
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = 760 / rect.width;
    const scaleY = 400 / rect.height;
    mouseRef.current = {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  return (
    <div className="w-full overflow-hidden rounded-lg border border-white/[0.08] bg-[#06070c]">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-3 py-1.5 font-mono text-[10px]">
        <span className="flex items-center gap-1.5 text-[#00f5a0]">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              paused ? "bg-amber-400" : "animate-pulse bg-[#00f5a0]"
            }`}
          />
          {paused ? "FEED PAUSED" : "LIVE STREAMING · 60 FPS LIQUIDITY ENGINE"}
        </span>
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className="rounded border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-slate-300 transition hover:border-[#00f5a0]/50 hover:text-white"
        >
          {paused ? "RESUME" : "PAUSE"}
        </button>
      </div>
      <canvas
        ref={canvasRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => {
          mouseRef.current = null;
        }}
        className="block h-auto w-full cursor-crosshair"
      />
      <div className="border-t border-white/[0.06] px-3 py-2 font-mono text-[10px] text-slate-500">
        Live interactive heatmap running in your browser · Hover for crosshair price inspection ·
        Sweeps trigger real-time pulse alerts.
      </div>
    </div>
  );
}

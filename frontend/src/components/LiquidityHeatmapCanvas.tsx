"use client";

import React, { useEffect, useRef } from "react";

/**
 * Interactive Viridis Liquidation / Liquidity Cluster Heatmap illustration
 * rendered directly in HTML5 Canvas (TradingView-native visual style).
 */
export default function LiquidityHeatmapCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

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
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = "#06070c";
    ctx.fillRect(0, 0, W, H);

    const chartW = 500;
    const padTop = 18;
    const padBot = 22;
    const plotH = H - padTop - padBot;

    // 1. Draw Viridis purple-teal-yellow horizontal liquidity bands
    const bands = [
      { y: 0.12, h: 0.05, intensity: 0.85, label: "$48.1M", price: "99,750" },
      { y: 0.24, h: 0.04, intensity: 0.55 },
      { y: 0.44, h: 0.035, intensity: 0.45, label: "$33.6M", price: "76,750" },
      { y: 0.58, h: 0.04, intensity: 0.8 },
      { y: 0.72, h: 0.055, intensity: 1.0, label: "$70.1M", price: "59,750" },
      { y: 0.84, h: 0.045, intensity: 0.65, label: "$69.2M", price: "57,250" },
    ];

    // Base dark viridis wash
    const baseGrad = ctx.createLinearGradient(0, padTop, 0, H - padBot);
    baseGrad.addColorStop(0, "rgba(48, 12, 68, 0.78)");
    baseGrad.addColorStop(0.5, "rgba(38, 16, 62, 0.72)");
    baseGrad.addColorStop(1, "rgba(26, 12, 48, 0.82)");
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, padTop, chartW, plotH);

    // Subtle horizontal strata noise
    for (let i = 0; i < 65; i++) {
      const yy = padTop + (i / 65) * plotH;
      const alpha = 0.04 + ((i * 37) % 10) * 0.01;
      ctx.fillStyle = i % 3 === 0 ? `rgba(45, 112, 142, ${alpha})` : `rgba(85, 35, 115, ${alpha})`;
      ctx.fillRect(0, yy, chartW, plotH / 65);
    }

    // Bright liquidation bands
    bands.forEach((b) => {
      const cy = padTop + b.y * plotH;
      const bh = b.h * plotH;
      const g = ctx.createLinearGradient(0, cy - bh, 0, cy + bh);
      g.addColorStop(0, "rgba(33, 145, 140, 0)");
      if (b.intensity > 0.75) {
        g.addColorStop(0.35, "rgba(94, 201, 98, 0.55)");
        g.addColorStop(0.5, "rgba(253, 231, 37, 0.92)");
        g.addColorStop(0.65, "rgba(94, 201, 98, 0.55)");
      } else {
        g.addColorStop(0.5, `rgba(53, 183, 121, ${b.intensity * 0.7})`);
      }
      g.addColorStop(1, "rgba(33, 145, 140, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, cy - bh, chartW, bh * 2);

      // Right-side horizontal liquidity profile bar
      const profW = 24 + b.intensity * 85;
      const pg = ctx.createLinearGradient(chartW, 0, chartW + profW, 0);
      pg.addColorStop(0, "rgba(45, 112, 142, 0.65)");
      pg.addColorStop(1, b.intensity > 0.8 ? "rgba(94, 201, 98, 0.85)" : "rgba(33, 145, 140, 0.35)");
      ctx.fillStyle = pg;
      ctx.fillRect(chartW, cy - bh * 0.65, profW, bh * 1.3);

      if (b.label && b.price) {
        ctx.fillStyle = "#cbd5e1";
        ctx.font = "600 10px ui-monospace, SFMono-Regular, monospace";
        ctx.fillText(`${b.price}  ${b.label}`, chartW + profW + 6, cy + 3);
      }
    });

    // Subtle background volume histogram on right edge of chartW
    for (let i = 0; i < 42; i++) {
      const yy = padTop + (i / 42) * plotH;
      const w = 12 + ((i * 19) % 34);
      ctx.fillStyle = "rgba(71, 85, 105, 0.32)";
      ctx.fillRect(chartW, yy, w, plotH / 48);
    }

    // 2. Draw simulated price candlesticks path
    const points = 110;
    let px = 0.56;
    const series: Array<{ o: number; c: number; h: number; l: number }> = [];
    for (let i = 0; i < points; i++) {
      let drift = 0;
      if (i < 35) drift = -0.009; // rally up (lower y)
      else if (i < 65) drift = 0.015; // sell-off sweeping lower clusters
      else if (i < 88) drift = 0.002; // base consolidation
      else drift = -0.012; // rebound
      const wave = Math.sin(i * 0.45) * 0.014 + Math.cos(i * 0.9) * 0.008;
      const o = px;
      const c = Math.max(0.16, Math.min(0.74, o + drift + wave));
      const h = Math.min(o, c) - 0.012;
      const l = Math.max(o, c) + 0.014;
      series.push({ o, c, h, l });
      px = c;
    }

    const stepX = chartW / points;
    series.forEach((bar, i) => {
      const x = i * stepX + stepX * 0.5;
      const yO = padTop + bar.o * plotH;
      const yC = padTop + bar.c * plotH;
      const yH = padTop + bar.h * plotH;
      const yL = padTop + bar.l * plotH;
      const bull = bar.c < bar.o;

      ctx.strokeStyle = bull ? "#10b981" : "#ef4444";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, yH);
      ctx.lineTo(x, yL);
      ctx.stroke();

      ctx.fillStyle = bull ? "#10b981" : "#ef4444";
      ctx.fillRect(x - 1.6, Math.min(yO, yC), 3.2, Math.max(1.5, Math.abs(yC - yO)));
    });

    // 3. Right price axis ticks & red current price pill
    const axisX = W - 56;
    const priceLabels = ["100,000", "90,000", "80,000", "70,000", "60,000", "50,000"];
    ctx.fillStyle = "#64748b";
    ctx.font = "10px ui-monospace, SFMono-Regular, monospace";
    priceLabels.forEach((lbl, idx) => {
      const y = padTop + 16 + (idx / (priceLabels.length - 1)) * (plotH - 28);
      ctx.fillText(lbl, axisX, y);
    });

    const curY = padTop + series[series.length - 1].c * plotH;
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(axisX - 6, curY - 9, 54, 18);
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 10px ui-monospace, SFMono-Regular, monospace";
    ctx.fillText("75,480", axisX - 1, curY + 3);

    // 4. Bottom-left legend box ("Liq. per row")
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
  }, []);

  return (
    <div className="w-full overflow-hidden rounded-lg border border-white/[0.08] bg-[#06070c]">
      <canvas ref={canvasRef} className="block h-auto w-full" />
      <div className="border-t border-white/[0.06] px-3 py-2 font-mono text-[10px] text-slate-500">
        Interactive browser illustration: liquidity cluster model rendered in TradingView-native
        Viridis heatmap style.
      </div>
    </div>
  );
}

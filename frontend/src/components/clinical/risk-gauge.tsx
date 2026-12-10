"use client";
import { useEffect, useState } from "react";
import { SignalHigh, SignalLow, SignalMedium } from "lucide-react";
import { BAND } from "@/lib/clinical";
import type { Band } from "@/lib/types";

const ICON = { low: SignalLow, moderate: SignalMedium, high: SignalHigh } as const;

/** Semicircle gauge 0–1, three band arcs (thresholds 0.33 / 0.66 are placeholders). */
export function RiskGauge({ score, band, baseline, size = 240 }: { score: number; band: Band; baseline?: number; size?: number }) {
  const cx = 120, cy = 120, r = 96;
  const pt = (v: number) => {
    const a = Math.PI * (1 - v);
    return [cx + r * Math.cos(a), cy - r * Math.sin(a)];
  };
  const arc = (a: number, b: number) => {
    const [x1, y1] = pt(a), [x2, y2] = pt(b);
    return `M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`;
  };
  const m = BAND[band];
  const Icon = ICON[band];
  const [shown, setShown] = useState(0);
  useEffect(() => { const t = requestAnimationFrame(() => setShown(score)); return () => cancelAnimationFrame(t); }, [score]);
  const angle = -90 + 180 * shown;
  return (
    <div className="relative" style={{ width: size, maxWidth: "100%" }}>
      <svg viewBox="0 0 240 136" className="w-full" role="img" aria-label={`Fused risk ${score.toFixed(2)}, ${m.label.toLowerCase()} band${baseline !== undefined ? `, baseline ${baseline.toFixed(2)}` : ""}`}>
        <path d={arc(0, 0.325)} stroke="var(--color-sev-0)" strokeWidth="14" strokeLinecap="round" fill="none" opacity={band === "low" ? 1 : 0.22} />
        <path d={arc(0.335, 0.655)} stroke="var(--color-sev-2)" strokeWidth="14" fill="none" opacity={band === "moderate" ? 1 : 0.22} />
        <path d={arc(0.665, 1)} stroke="var(--color-sev-4)" strokeWidth="14" strokeLinecap="round" fill="none" opacity={band === "high" ? 1 : 0.22} />
        {baseline !== undefined && (
          <g transform={`rotate(${-90 + 180 * baseline} ${cx} ${cy})`} opacity="0.4">
            <line x1={cx} y1={cy} x2={cx} y2={cy - r + 10} stroke="var(--color-ink)" strokeWidth="2.5" strokeDasharray="4 3" strokeLinecap="round" />
          </g>
        )}
        <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: `${cx}px ${cy}px`, transformBox: "view-box", transition: "transform 250ms cubic-bezier(0.2, 0.8, 0.2, 1)" }}>
          <line x1={cx} y1={cy} x2={cx} y2={cy - r + 6} stroke="var(--color-ink)" strokeWidth="3.5" strokeLinecap="round" />
        </g>
        <circle cx={cx} cy={cy} r="7" fill="var(--color-ink)" />
        <text x="16" y="134" fontSize="10" fill="var(--color-subtle)">0</text>
        <text x="214" y="134" fontSize="10" fill="var(--color-subtle)">1.0</text>
      </svg>
      <div className="-mt-2 text-center">
        <div className="text-metric text-ink">{score.toFixed(2)}</div>
        <div className="mt-0.5 inline-flex items-center gap-1 text-caption font-semibold uppercase tracking-wide" style={{ color: m.fg }}>
          <Icon className="size-3.5" aria-hidden /> {m.label} risk
        </div>
      </div>
    </div>
  );
}

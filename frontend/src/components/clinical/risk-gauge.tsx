"use client";
import { useEffect, useState } from "react";
import { BAND } from "@/lib/clinical";
import type { Band } from "@/lib/types";

/** Semicircle gauge 0–1, three band arcs (thresholds 0.33 / 0.66, placeholders). */
export function RiskGauge({ score, band, baseline, size = 240 }: { score: number; band: Band; baseline?: number; size?: number }) {
  const cx = 120, cy = 120, r = 96;
  const pt = (v: number, rr = r) => {
    const a = Math.PI * (1 - v);
    return [cx + rr * Math.cos(a), cy - rr * Math.sin(a)];
  };
  const arc = (a: number, b: number) => {
    const [x1, y1] = pt(a), [x2, y2] = pt(b);
    return `M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`;
  };
  const m = BAND[band];
  const [shown, setShown] = useState(0);
  useEffect(() => { const t = requestAnimationFrame(() => setShown(score)); return () => cancelAnimationFrame(t); }, [score]);
  const angle = -90 + 180 * shown;
  return (
    <div className="relative" style={{ width: size }}>
      <svg viewBox="0 0 240 140" className="w-full" role="img" aria-label={`Fused risk ${Math.round(score * 100)} percent, ${m.label}`}>
        <path d={arc(0, 0.325)} stroke="var(--color-sev-0)" strokeWidth="18" fill="none" opacity={band === "low" ? 1 : 0.25} />
        <path d={arc(0.335, 0.655)} stroke="var(--color-sev-2)" strokeWidth="18" fill="none" opacity={band === "moderate" ? 1 : 0.25} />
        <path d={arc(0.665, 1)} stroke="var(--color-sev-4)" strokeWidth="18" fill="none" opacity={band === "high" ? 1 : 0.25} />
        {baseline !== undefined && (
          <g transform={`rotate(${-90 + 180 * baseline} ${cx} ${cy})`} opacity="0.35">
            <line x1={cx} y1={cy} x2={cx} y2={cy - r + 8} stroke="var(--color-ink)" strokeWidth="3" strokeDasharray="4 3" strokeLinecap="round" />
          </g>
        )}
        <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: `${cx}px ${cy}px`, transformBox: "view-box", transition: "transform 900ms cubic-bezier(0.2, 0.8, 0.2, 1)" }}>
          <line x1={cx} y1={cy} x2={cx} y2={cy - r + 4} stroke="var(--color-ink)" strokeWidth="4" strokeLinecap="round" />
        </g>
        <circle cx={cx} cy={cy} r="8" fill="var(--color-ink)" />
        <text x="14" y="138" fontSize="10" fill="var(--color-subtle)">0</text>
        <text x="220" y="138" fontSize="10" fill="var(--color-subtle)">1.0</text>
      </svg>
      <div className="-mt-3 text-center">
        <div className="text-3xl font-semibold tracking-tight num">{score.toFixed(2)}</div>
        <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: m.fg }}>{m.label} risk</div>
      </div>
    </div>
  );
}

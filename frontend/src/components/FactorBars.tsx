import { FIELDS, showValue } from "../labels";
import type { Biomarkers, Factor } from "../types";

/** Diverging bars: right of centre raises risk, left lowers it. Length is relative. */
export function FactorBars({ factors, values }: { factors: Factor[]; values: Biomarkers }) {
  const largest = Math.max(...factors.map((f) => Math.abs(f.contribution)), 0.01);
  return (
    <ul className="space-y-3">
      {factors.map((f) => {
        const raises = f.direction === "increases";
        const width = (Math.abs(f.contribution) / largest) * 50;
        const points = Math.abs(Math.round(f.contribution * 100));
        const label = FIELDS[f.factor]?.label ?? f.factor;
        return (
          <li key={f.factor}>
            <p className="flex flex-wrap justify-between gap-x-4">
              <span>
                <strong>{label}</strong> {showValue(f.factor, values[f.factor])}
              </span>
              <span className="text-muted">
                {raises ? "↑ raises" : "↓ lowers"} risk{points > 0 && `, about ${points} points`}
              </span>
            </p>
            <div aria-hidden className="relative mt-1 h-2.5">
              <div className="absolute inset-y-0 left-1/2 w-px bg-muted" />
              <div
                className={`absolute inset-y-0 ${raises ? "left-1/2 rounded-r bg-raises" : "right-1/2 rounded-l bg-lowers"}`}
                style={{ width: `${width}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

import type { Band } from "../types";
import { BandLabel } from "./common";

const SEGMENTS: { band: Band; width: number; tint: string }[] = [
  { band: "low", width: 33, tint: "bg-[#cfe8da]" },
  { band: "moderate", width: 33, tint: "bg-[#f4e2b5]" },
  { band: "high", width: 34, tint: "bg-[#f3cbc7]" },
];

/** Position of a 0-1 score on the three bands, with an optional baseline to compare against. */
export function RiskMeter({ score, band, baseline }: { score: number; band: Band; baseline?: number }) {
  const points = Math.round(score * 100);
  return (
    <div>
      <p className="flex items-baseline gap-3">
        <span className="text-4xl font-bold">{points}</span>
        <span className="text-muted">out of 100</span>
        <BandLabel band={band} />
      </p>
      <div
        role="meter"
        aria-label="Combined risk score"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={points}
        className="relative mt-3"
      >
        <div className="flex h-4 gap-0.5">
          {SEGMENTS.map((s) => (
            <div key={s.band} className={`${s.tint} first:rounded-l last:rounded-r`} style={{ width: `${s.width}%` }} />
          ))}
        </div>
        {baseline !== undefined && (
          <div
            title={`Before changes: ${Math.round(baseline * 100)}`}
            className="absolute -top-1 h-6 w-0 -translate-x-px border-l-2 border-dashed border-ink"
            style={{ left: `${baseline * 100}%` }}
          />
        )}
        <div
          className="absolute -top-1 h-6 w-1.5 -translate-x-1/2 rounded bg-ink ring-2 ring-white"
          style={{ left: `${score * 100}%` }}
        />
        <div className="mt-1 flex text-sm text-muted">
          {SEGMENTS.map((s) => (
            <span key={s.band} style={{ width: `${s.width}%` }}>
              {s.band}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

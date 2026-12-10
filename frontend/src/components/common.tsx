import type { ReactNode } from "react";
import { percent, SEVERITY } from "../labels";
import type { Band, ScreeningSummary } from "../types";

export const ErrorNote = ({ children }: { children: ReactNode }) => (
  <p role="alert" className="rounded-md border-2 border-high bg-[#fdeeed] px-4 py-3 font-bold text-high">
    {children}
  </p>
);

export const Loading = () => <p className="text-muted">Loading…</p>;

export const DemoNotice = () => (
  <p className="rounded-md border-2 border-dashed border-ink bg-white px-4 py-2 font-bold">
    Demo result. No trained model looked at this photo, so do not act on anything below.
  </p>
);

const BAND_STYLE: Record<Band, string> = {
  low: "text-low",
  moderate: "text-moderate",
  high: "text-high",
};

export const BandLabel = ({ band }: { band: Band }) => (
  <span className={`font-bold ${BAND_STYLE[band]}`}>
    {band === "high" ? "▲" : band === "moderate" ? "■" : "▼"} {band} risk
  </span>
);

/** The grade column of a list. A deferred case never shows a grade to act on. */
export function Outcome({ item }: { item: ScreeningSummary }) {
  if (item.defer)
    return (
      <span className="inline-block rounded bg-defer px-2 py-0.5 font-bold">
        Needs specialist review ({percent(item.confidence)} confidence)
      </span>
    );
  return (
    <span>
      <strong>{item.referable ? "Refer" : "No referral"}</strong>, {SEVERITY[item.severity].toLowerCase()}
    </span>
  );
}

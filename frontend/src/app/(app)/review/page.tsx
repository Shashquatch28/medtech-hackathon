"use client";
import { useState } from "react";
import Link from "next/link";
import { TriangleAlert, CheckCircle2, Clock, ArrowRight, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/shell/page-header";
import { SeverityBadge } from "@/components/clinical/severity";
import { screeningStore, useScreenings } from "@/lib/store";
import { DEFER_REASON, SEVERITY, fmtDateTime, pct, asImageSrc } from "@/lib/clinical";
import type { ScreeningRecord, Severity } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function ReviewQueue() {
  const all = useScreenings();
  const deferred = all.filter((s) => s.result.uncertainty.defer);
  const pending = deferred.filter((s) => s.review?.status !== "done").sort((a, b) => a.result.uncertainty.confidence - b.result.uncertainty.confidence);
  const done = deferred.filter((s) => s.review?.status === "done");

  return (
    <>
      <PageHeader eyebrow="Review queue" title="Deferred cases" desc="The model abstained on these images. Grade each one yourself; your grade replaces the AI's. Lowest confidence first." />
      {pending.length === 0 ? (
        <Card className="grid place-items-center py-16 text-center">
          <Inbox className="size-10 text-subtle" />
          <p className="mt-2 font-semibold">Queue is empty</p>
          <p className="text-sm text-muted">No deferred cases are waiting.</p>
        </Card>
      ) : (
        <div className="space-y-4">{pending.map((s) => <ReviewItem key={s.id} rec={s} />)}</div>
      )}

      {done.length > 0 && (
        <>
          <h2 className="mt-10 mb-3 text-xs font-semibold uppercase tracking-wider text-subtle">Reviewed</h2>
          <Card className="divide-y divide-line">
            {done.map((s) => (
              <Link key={s.id} href={`/result/${s.id}`} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm hover:bg-teal-50/60">
                <CheckCircle2 className="size-4 text-success" />
                <span className="font-mono text-xs">{s.id}</span>
                <span>{s.patient_ref}</span>
                {s.review?.specialist_severity !== undefined && <SeverityBadge severity={s.review.specialist_severity} />}
                <span className="ml-auto text-xs text-subtle">{s.review?.reviewed_at && fmtDateTime(s.review.reviewed_at)}</span>
              </Link>
            ))}
          </Card>
        </>
      )}
    </>
  );
}

function ReviewItem({ rec }: { rec: ScreeningRecord }) {
  const [sev, setSev] = useState<Severity | null>(null);
  const [note, setNote] = useState("");
  const r = rec.result;
  const submit = () => {
    if (sev === null) return;
    screeningStore.update(rec.id, { review: { status: "done", specialist_severity: sev, note: note.trim() || undefined, reviewed_at: new Date().toISOString() } });
  };
  return (
    <Card className="overflow-hidden border-l-4 border-l-sev-2">
      <div className="grid gap-0 md:grid-cols-[260px_1fr]">
        <Link href={`/result/${rec.id}`} className="relative block bg-viewer">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={rec.image_url} alt="Fundus" className="aspect-[3/2] h-full w-full object-cover" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={asImageSrc(r.heatmap)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50 mix-blend-screen" />
        </Link>
        <div className="p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-sev-2 px-2.5 py-0.5 text-xs font-bold text-white"><TriangleAlert className="size-3" /> Deferred</span>
            <Link href={`/result/${rec.id}`} className="font-mono text-xs font-semibold text-teal-700 hover:underline">{rec.id}</Link>
            <span className="text-sm font-semibold">{rec.patient_ref}</span>
            <span className="ml-auto inline-flex items-center gap-1 text-xs text-subtle"><Clock className="size-3.5" /> {fmtDateTime(rec.created_at)}</span>
          </div>
          <p className="mt-2 text-sm">{DEFER_REASON[r.uncertainty.reason] ?? r.uncertainty.reason}</p>
          <div className="mt-1 text-xs text-muted">
            Confidence <b className="text-sev-2-fg num">{pct(r.uncertainty.confidence)}</b> · AI&apos;s unconfirmed guess: ICDR {r.dr_grade.severity} ({pct(r.dr_grade.probability)}) · fused risk {r.risk.band}
          </div>
          <div className="mt-4">
            <div className="mb-1.5 text-xs font-semibold text-muted">Your grade</div>
            <div className="flex flex-wrap gap-1.5">
              {([0, 1, 2, 3, 4] as Severity[]).map((g) => (
                <button key={g} onClick={() => setSev(g)} className={cn("h-10 rounded-md border px-3 text-xs font-semibold transition cursor-pointer", sev === g ? "border-transparent text-white" : "border-line-strong bg-white hover:bg-surface-2")} style={sev === g ? { background: SEVERITY[g].color } : undefined}>
                  {g} · {SEVERITY[g].label}
                </button>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional)" className="h-10 min-w-48 flex-1 rounded-md border border-line-strong px-3 text-sm focus:border-teal-600 focus:outline-none focus:ring-3 focus:ring-teal-500/30" />
              <Button onClick={submit} disabled={sev === null}><CheckCircle2 /> Save grade</Button>
              <Button variant="outline" asChild><Link href={`/result/${rec.id}`}>Open <ArrowRight /></Link></Button>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

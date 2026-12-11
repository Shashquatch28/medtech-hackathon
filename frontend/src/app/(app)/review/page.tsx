"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ClipboardCheck, Clock, ScanEye, ShieldCheck, ArrowLeft, Hourglass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, PanelTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { EmptyState, LoadingLabel, Skeleton } from "@/components/ui/feedback";
import { toast } from "@/components/ui/toast";
import { PageHeader } from "@/components/shell/page-header";
import { DeferBadge, SeverityBadge } from "@/components/clinical/severity";
import { FundusThumb, HeatmapViewer } from "@/components/clinical/heatmap-viewer";
import { useHotkey } from "@/hooks/use-hotkey";
import { useHydrated } from "@/hooks/use-hydrated";
import { screeningStore, useScreenings } from "@/lib/store";
import { isDeferred, isPendingReview } from "@/lib/selectors";
import { DEFER_REASON, SEVERITY, fmtDateTime, pct } from "@/lib/clinical";
import type { ScreeningRecord, Severity } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function ReviewQueue() {
  const hydrated = useHydrated();
  const all = useScreenings();
  const pending = React.useMemo(() => all.filter(isPendingReview).sort((a, b) => a.result.uncertainty.confidence - b.result.uncertainty.confidence), [all]);
  const done = React.useMemo(() => all.filter((s) => isDeferred(s) && s.review?.status === "done"), [all]);
  const [selId, setSelId] = React.useState<string | null>(null);
  const sel = pending.find((s) => s.id === selId) ?? pending[0];
  const idx = sel ? pending.indexOf(sel) : -1;

  useHotkey(["j", "k"], (e) => {
    if (!pending.length) return;
    const n = Math.min(pending.length - 1, Math.max(0, idx + (e.key.toLowerCase() === "j" ? 1 : -1)));
    setSelId(pending[n].id);
  }, hydrated);

  const header = <PageHeader eyebrow="Review queue" title="Deferred cases" desc="The model abstained on these images. Your grade replaces the AI's everywhere. Lowest confidence first." />;

  if (!hydrated)
    return (
      <>
        {header}
        <div aria-busy="true" className="grid gap-5 xl:grid-cols-[320px_1fr]">
          <LoadingLabel>Loading review queue</LoadingLabel>
          <Card className="p-2">{Array.from({ length: 3 }, (_, i) => <div key={i} className="flex items-center gap-3 p-2.5"><Skeleton className="size-12 rounded-lg" /><div className="flex-1 space-y-1.5"><Skeleton className="h-3 w-2/3" /><Skeleton className="h-2.5 w-1/2" /></div></div>)}</Card>
          <Card className="p-5"><Skeleton className="h-6 w-48" /><Skeleton className="mt-4 aspect-[3/2] rounded-card" /><Skeleton className="mt-4 h-10 w-full" /></Card>
        </div>
      </>
    );

  return (
    <>
      {header}
      {!sel ? (
        <Card>
          <EmptyState
            tone="success"
            icon={ShieldCheck}
            title="No deferred cases, all clear"
            desc="Every screening has a confident AI grade or a specialist grade. New deferrals appear here automatically."
            action={<>
              <Button asChild><Link href="/screen"><ScanEye /> Start a new screening</Link></Button>
              <Button asChild variant="ghost"><Link href="/"><ArrowLeft /> Back to dashboard</Link></Button>
            </>}
          />
        </Card>
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[320px_1fr] [&>*]:min-w-0">
          <Card className="xl:sticky xl:top-20">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <h2 className="text-section text-ink">Pending <span className="ml-1 text-defer-fg">{pending.length}</span></h2>
              <span className="hidden items-center gap-1 text-caption text-subtle xl:flex"><Kbd>j</Kbd><Kbd>k</Kbd> move</span>
            </div>
            <ul className="space-y-1 p-2" aria-label="Pending deferred cases">
              {pending.map((s) => {
                const on = s.id === sel.id;
                return (
                  <li key={s.id}>
                    <button type="button" onClick={() => setSelId(s.id)} aria-current={on ? "true" : undefined}
                      className={cn("flex w-full items-center gap-3 rounded-lg p-2.5 text-left transition-colors duration-150", on ? "bg-defer-tint ring-1 ring-inset ring-defer-border/50" : "hover:bg-surface-2 active:bg-surface-3")}>
                      <FundusThumb src={s.image_url} className="size-12" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-label font-semibold text-ink">{s.patient_ref}</span>
                        <span className="block font-mono text-caption text-subtle">{s.id}</span>
                        <span className="mt-0.5 flex items-center gap-1 text-caption font-medium text-defer-fg"><Hourglass className="size-3" aria-hidden /> Confidence {pct(s.result.uncertainty.confidence)}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Card>

          <ReviewDetail key={sel.id} rec={sel} onSaved={() => { const next = pending[idx + 1] ?? pending[idx - 1]; setSelId(next?.id ?? null); }} />
        </div>
      )}

      {done.length > 0 && (
        <section className="mt-10" aria-labelledby="reviewed-title">
          <h2 id="reviewed-title" className="mb-3 text-section text-ink">Reviewed <span className="ml-1 text-subtle">{done.length}</span></h2>
          <Card>
            <ul className="divide-y divide-line">
              {done.map((s) => (
                <li key={s.id}>
                  <Link href={`/result/${s.id}`} className="flex flex-wrap items-center gap-3 px-4 py-3 transition-colors hover:bg-paper active:bg-surface-2">
                    <ClipboardCheck className="size-4 text-teal-700" aria-hidden />
                    <span className="text-label font-semibold text-ink">{s.patient_ref}</span>
                    <span className="font-mono text-caption text-subtle">{s.id}</span>
                    {s.review?.specialist_severity !== undefined && <SeverityBadge severity={s.review.specialist_severity} />}
                    {s.review?.note && <span className="hidden truncate text-caption text-muted md:inline">&ldquo;{s.review.note}&rdquo;</span>}
                    <span className="ml-auto text-caption text-subtle">{s.review?.reviewed_at && fmtDateTime(s.review.reviewed_at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      )}
    </>
  );
}

function ReviewDetail({ rec, onSaved }: { rec: ScreeningRecord; onSaved: () => void }) {
  const [sev, setSev] = React.useState<Severity | null>(null);
  const [note, setNote] = React.useState("");
  const r = rec.result;
  const save = () => {
    if (sev === null) return;
    screeningStore.update(rec.id, { review: { status: "done", specialist_severity: sev, note: note.trim() || undefined, reviewed_at: new Date().toISOString() } });
    toast.success("Specialist grade saved", `${rec.id} · ICDR ${sev} ${SEVERITY[sev].label}`);
    onSaved();
  };
  useHotkey(["0", "1", "2", "3", "4"], (e) => setSev(Number(e.key) as Severity));
  useHotkey("mod+enter", (e) => { e.preventDefault(); save(); });

  return (
    <Card>
      <PanelTitle icon={Clock} tone="defer" title={<span className="flex flex-wrap items-center gap-2">{rec.patient_ref} <DeferBadge /></span>} desc={<><span className="font-mono">{rec.id}</span> · {fmtDateTime(rec.created_at)}</>}>
        <Button asChild variant="secondary" size="sm"><Link href={`/result/${rec.id}`}>Full result <ArrowRight /></Link></Button>
      </PanelTitle>
      <CardContent className="space-y-5">
        <HeatmapViewer image={rec.image_url} heatmap={r.heatmap} markPeaks={r.explanations.lesions.length > 0} />

        <div className="rounded-xl border border-defer-border/50 bg-defer-tint p-3.5 text-body text-defer-fg">
          <p className="font-semibold">{DEFER_REASON[r.uncertainty.reason] ?? r.uncertainty.reason}</p>
          <p className="mt-0.5 text-caption">Confidence <b>{pct(r.uncertainty.confidence)}</b> · AI&apos;s unconfirmed guess: ICDR {r.dr_grade.severity} ({pct(r.dr_grade.probability)}) · fused risk {r.risk.band}</p>
        </div>

        <fieldset>
          <legend className="mb-2 flex w-full items-center justify-between text-label font-medium text-muted">
            Your grade <span className="hidden items-center gap-1 text-caption text-subtle sm:flex">press <Kbd>0</Kbd>–<Kbd>4</Kbd></span>
          </legend>
          <div role="radiogroup" aria-label="Specialist ICDR grade" className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {([0, 1, 2, 3, 4] as Severity[]).map((g) => {
              const on = sev === g;
              return (
                <button key={g} type="button" role="radio" aria-checked={on} onClick={() => setSev(g)}
                  className={cn("flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left transition-[border-color,background-color,box-shadow] duration-150", on ? "border-ink bg-surface shadow-sm ring-1 ring-ink" : "border-line-strong bg-surface hover:bg-surface-2 active:bg-surface-3")}>
                  <span className="size-2.5 shrink-0 rounded-full" style={{ background: SEVERITY[g].color }} aria-hidden />
                  <span className="min-w-0">
                    <span className="block text-label font-semibold text-ink">{g}</span>
                    <span className="block truncate text-caption text-muted">{SEVERITY[g].label}</span>
                  </span>
                  {on && <CheckCircle2 className="ml-auto size-4 shrink-0 text-ink" aria-hidden />}
                </button>
              );
            })}
          </div>
        </fieldset>

        <label className="block">
          <span className="mb-1.5 block text-label font-medium text-muted">Note <span className="text-caption font-normal text-subtle">(optional)</span></span>
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Moderate NPDR on dilated exam. Refer 3 months." rows={2} />
        </label>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line pt-4">
          <span className="mr-auto text-caption text-subtle">{sev === null ? "Pick a grade to continue." : <>Saving replaces the AI grade with <b className="text-ink">ICDR {sev} · {SEVERITY[sev].label}</b>.</>}</span>
          <Button onClick={save} disabled={sev === null}><CheckCircle2 /> Save grade <Kbd className="ml-1 hidden border-surface/30 bg-surface/15 text-white shadow-none sm:inline-grid">⌘↵</Kbd></Button>
        </div>
      </CardContent>
    </Card>
  );
}

"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, ImageOff, RotateCcw, ScanEye, Search, SearchX, ShieldAlert, SignalHigh, Sparkles, TriangleAlert, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { EmptyState, LoadingLabel, Skeleton } from "@/components/ui/feedback";
import { toast } from "@/components/ui/toast";
import { PageHeader } from "@/components/shell/page-header";
import { BandBadge, DeferBadge, OutcomeLabel, SeverityBadge } from "@/components/clinical/severity";
import { FundusThumb } from "@/components/clinical/heatmap-viewer";
import { CaseMix } from "@/components/clinical/case-mix";
import { useHydrated } from "@/hooks/use-hydrated";
import { api } from "@/lib/api";
import { useScreenings, screeningStore } from "@/lib/store";
import { isImageOnly, isPendingReview, isReferable, outcomeOf, statsOf } from "@/lib/selectors";
import { fmtDateTime, pct } from "@/lib/clinical";
import type { ScreeningRecord } from "@/lib/types";
import { cn } from "@/lib/utils";

type Filter = "all" | "review" | "referable" | "routine";
const FILTERS: Record<Filter, (s: ScreeningRecord) => boolean> = {
  all: () => true,
  review: isPendingReview,
  referable: isReferable,
  routine: (s) => outcomeOf(s) === "routine",
};

export default function Dashboard() {
  const hydrated = useHydrated();
  const all = useScreenings();
  const stats = React.useMemo(() => statsOf(all), [all]);
  const [filter, setFilter] = React.useState<Filter>("all");
  const [q, setQ] = React.useState("");

  const rows = React.useMemo(() => {
    const needle = q.trim().toLowerCase();
    return all.filter(FILTERS[filter]).filter((s) => !needle || `${s.id} ${s.patient_ref}`.toLowerCase().includes(needle));
  }, [all, filter, q]);

  const reset = () => { screeningStore.reset(); setFilter("all"); setQ(""); toast.info("Demo data restored", "The placeholder seed screenings are back."); };

  return (
    <>
      <PageHeader eyebrow="Dashboard" title="Screenings" desc="Every screening on this device, newest first. Deferred cases wait for a specialist in the review queue.">
        {api.mode === "mock" && <Button variant="ghost" onClick={reset}><RotateCcw /> Reset demo</Button>}
        <Button asChild><Link href="/screen"><ScanEye /> New screening</Link></Button>
      </PageHeader>

      <DeferAlert hydrated={hydrated} pending={stats.pending} />

      <section aria-label="Key figures" className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi loading={!hydrated} icon={ScanEye} label="Screenings" value={stats.total} caption={`${pct(stats.meanConfidence)} mean confidence`} />
        <Kpi loading={!hydrated} icon={ShieldAlert} label="Referable DR" value={stats.referable} caption="ICDR ≥ 2, not deferred" />
        <Kpi loading={!hydrated} icon={SignalHigh} label="High fused risk" value={stats.high} caption="Image + biomarkers" />
        <Kpi loading={!hydrated} icon={ImageOff} label="Image-only" value={stats.imageOnly} caption="No biomarkers entered" />
      </section>

      <CaseMix stats={stats} loading={!hydrated} />

      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
          <h2 className="mr-auto text-section text-ink">Recent screenings</h2>
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-subtle" aria-hidden />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find ID or patient" aria-label="Filter by screening ID or patient reference" className="h-8 pl-8" />
          </div>
          <Segmented<Filter>
            label="Filter screenings"
            size="sm"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "All" },
              { value: "review", label: <>Needs review{hydrated && stats.pending > 0 && <span className="ml-1 text-defer-fg">{stats.pending}</span>}</> },
              { value: "referable", label: "Referable" },
              { value: "routine", label: "Routine" },
            ]}
          />
        </div>

        <div aria-hidden className="hidden grid-cols-[minmax(0,2fr)_1.3fr_1.2fr_1.4fr_20px] gap-4 border-b border-line bg-paper px-4 py-2 text-caption font-medium text-subtle md:grid lg:grid-cols-[minmax(0,2.2fr)_1fr_1.3fr_0.8fr_1.1fr_1.3fr_20px]">
          <span>Screening</span><span className="hidden lg:block">Time</span><span>AI result</span><span className="hidden lg:block">Confidence</span><span>Fused risk</span><span>Next step</span><span />
        </div>

        {!hydrated ? (
          <ul aria-busy="true"><LoadingLabel>Loading screenings</LoadingLabel>{Array.from({ length: 6 }, (_, i) => <RowSkeleton key={i} />)}</ul>
        ) : rows.length === 0 ? (
          all.length === 0 ? (
            <EmptyState icon={ScanEye} title="No screenings yet" desc="Capture or upload a fundus photo to run the first screening. Demo samples are one click away." action={<Button asChild variant="secondary"><Link href="/screen?sample=npdr"><Sparkles /> Try a demo sample</Link></Button>} />
          ) : filter === "review" && !q ? (
            <EmptyState tone="success" icon={ShieldCheck} title="No deferred cases, all clear" desc="Every screening has a confident AI grade or a specialist grade." action={<Button variant="secondary" onClick={() => setFilter("all")}>Show all screenings</Button>} />
          ) : (
            <EmptyState icon={SearchX} title="No screenings match" desc="Try another ID or patient reference, or clear the filters." action={<Button variant="secondary" onClick={() => { setQ(""); setFilter("all"); }}>Clear filters</Button>} />
          )
        ) : (
          <ul className="divide-y divide-line">
            {rows.map((s) => <Row key={s.id} s={s} />)}
          </ul>
        )}
      </Card>
      {api.mode === "mock" && <p className="mt-3 text-caption text-subtle">Mock API: patients, values and AI outputs are placeholder data.</p>}
    </>
  );
}

/** Always occupies the same slot (skeleton → alert or all-clear), so the page never jumps on load. */
function DeferAlert({ hydrated, pending }: { hydrated: boolean; pending: number }) {
  const slot = "mb-6 min-h-[124px] sm:min-h-[84px]";
  if (!hydrated) return <Skeleton className={cn(slot, "rounded-xl")} />;
  if (pending === 0)
    return (
      <div className={cn(slot, "flex items-center gap-4 rounded-xl border border-line bg-surface p-4")}>
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-sev-0-bg text-sev-0-fg" aria-hidden><ShieldCheck className="size-5" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-section text-ink">No deferred cases, all clear</span>
          <span className="block text-body text-muted">Every screening has a confident AI grade or a specialist grade.</span>
        </span>
      </div>
    );
  return (
    <Link href="/review" className={cn(slot, "group flex items-center gap-4 rounded-xl border-2 border-defer-border bg-defer-bg p-4 text-defer-fg transition-shadow hover:shadow-defer")}>
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-defer text-white" aria-hidden><TriangleAlert className="size-5" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-section font-bold">{pending} deferred {pending === 1 ? "case needs" : "cases need"} a specialist</span>
        <span className="block text-body">The model was not confident enough to grade these. No referral decision until a human grades them.</span>
      </span>
      <span className="hidden items-center gap-1 text-label font-semibold sm:inline-flex">Open review queue <ArrowRight className="size-4 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden /></span>
    </Link>
  );
}

function Kpi({ icon: Icon, label, value, caption, loading }: { icon: React.ElementType; label: string; value: number; caption: string; loading: boolean }) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 text-label text-muted">
        <span className="grid size-7 place-items-center rounded-lg bg-surface-2 text-muted" aria-hidden><Icon className="size-4" /></span>
        {label}
      </div>
      {loading ? <Skeleton className="mt-3 h-8 w-12" /> : <div className="mt-2 text-metric text-ink">{value}</div>}
      <div className="mt-0.5 text-caption text-subtle">{loading ? <Skeleton className="mt-1 h-3 w-28" /> : caption}</div>
    </Card>
  );
}

function Row({ s }: { s: ScreeningRecord }) {
  const r = s.result;
  const defer = r.uncertainty.defer;
  const o = outcomeOf(s);
  return (
    <li>
      <Link href={`/result/${s.id}`} className={cn("group grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-3 transition-colors hover:bg-paper focus-visible:-outline-offset-2 active:bg-surface-2 md:grid-cols-[minmax(0,2fr)_1.3fr_1.2fr_1.4fr_20px] lg:grid-cols-[minmax(0,2.2fr)_1fr_1.3fr_0.8fr_1.1fr_1.3fr_20px]", isPendingReview(s) && "bg-defer-tint hover:bg-defer-bg/60")}>
        <span className="flex min-w-0 items-center gap-3">
          <FundusThumb src={s.image_url} className="size-10" />
          <span className="min-w-0">
            <span className="block truncate text-label font-semibold text-ink">{s.patient_ref}</span>
            <span className="block text-caption text-subtle"><span className="font-mono">{s.id}</span><span className="hidden md:inline lg:hidden"> · {fmtDateTime(s.created_at)}</span></span>
          </span>
        </span>
        <span className="hidden text-caption text-muted lg:block">{fmtDateTime(s.created_at)}</span>
        <span className="justify-self-end md:justify-self-start">{defer ? <DeferBadge /> : <SeverityBadge severity={r.dr_grade.severity} />}</span>
        <span className={cn("hidden text-label lg:block", defer ? "font-semibold text-defer-fg" : "text-ink")}>{pct(r.uncertainty.confidence)}</span>
        <span className="hidden items-center gap-1.5 md:flex">
          <BandBadge band={r.risk.band} />
          {isImageOnly(s) && <span className="text-[10px] font-semibold uppercase tracking-wide text-subtle" title="No biomarkers: image-only">img</span>}
        </span>
        <span className="col-span-2 flex items-center justify-between md:col-span-1"><OutcomeLabel outcome={o} /><span className="text-caption text-subtle md:hidden">{fmtDateTime(s.created_at)}</span></span>
        <ChevronRight className="hidden size-4 text-faint transition-colors group-hover:text-ink md:block" aria-hidden />
      </Link>
    </li>
  );
}

function RowSkeleton() {
  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-4 border-b border-line px-4 py-3 last:border-0 md:grid-cols-[minmax(0,2fr)_1.3fr_1.2fr_1.4fr_20px] lg:grid-cols-[minmax(0,2.2fr)_1fr_1.3fr_0.8fr_1.1fr_1.3fr_20px]">
      <span className="flex items-center gap-3"><Skeleton className="size-10 rounded-lg" /><span className="space-y-1.5"><Skeleton className="h-3 w-28" /><Skeleton className="h-2.5 w-16" /></span></span>
      <Skeleton className="hidden h-3 w-20 lg:block" />
      <Skeleton className="h-5 w-24 rounded-full" />
      <Skeleton className="hidden h-3 w-10 lg:block" />
      <Skeleton className="hidden h-5 w-20 rounded-full md:block" />
      <Skeleton className="hidden h-3 w-24 md:block" />
      <span className="hidden md:block" />
    </li>
  );
}

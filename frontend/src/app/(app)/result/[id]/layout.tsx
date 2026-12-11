"use client";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { ArrowLeft, FileSearch, ScanEye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, LoadingLabel, Skeleton } from "@/components/ui/feedback";
import { useHydrated } from "@/hooks/use-hydrated";
import { useScreening } from "@/lib/store";
import { api } from "@/lib/api";
import { fmtDateTime } from "@/lib/clinical";
import { cn } from "@/lib/utils";

export default function ResultLayout({ children }: { children: React.ReactNode }) {
  const { id } = useParams<{ id: string }>();
  const path = usePathname();
  const hydrated = useHydrated();
  const rec = useScreening(id);

  if (!hydrated) return <ResultSkeleton />;
  if (!rec)
    return (
      <Card>
        <EmptyState
          icon={FileSearch}
          title={<>Screening <span className="font-mono">{id}</span> not found</>}
          desc="Results are kept in this browser only. It may have been created on another device, or the demo data was reset."
          action={<>
            <Button asChild variant="secondary"><Link href="/"><ArrowLeft /> Back to dashboard</Link></Button>
            <Button asChild variant="ghost"><Link href="/screen"><ScanEye /> New screening</Link></Button>
          </>}
        />
      </Card>
    );

  const tabs = [
    { href: `/result/${id}`, label: "Result" },
    { href: `/result/${id}/risk`, label: "Risk & what-if" },
    { href: `/result/${id}/report`, label: "Report & referral" },
  ];
  return (
    <>
      <div className="no-print mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-title text-ink">{rec.patient_ref}</h1>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-caption text-subtle">
            <span className="font-mono">{rec.id}</span><span aria-hidden>·</span><span>{fmtDateTime(rec.created_at)}</span>{api.mode === "mock" && <><span aria-hidden>·</span><span>Placeholder data</span></>}
          </p>
        </div>
        <nav aria-label="Result sections" className="flex rounded-lg border border-line bg-surface-2 p-0.5">
          {tabs.map((t) => {
            const on = path === t.href;
            return (
              <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined}
                className={cn("rounded-md px-3 py-1.5 text-label font-medium transition-[background-color,color,box-shadow] duration-150", on ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink")}>
                {t.label}
              </Link>
            );
          })}
        </nav>
      </div>
      {rec.result.mode === "demo" && (
        <p role="alert" className="mb-5 rounded-lg border-2 border-dashed border-ink bg-surface p-3 font-bold">
          Demo result. No trained model looked at this photo, so do not act on anything below.
        </p>
      )}
      {rec.result.risk.biomarker_model === "placeholder" && (
        <p className="mb-5 rounded-lg border border-dashed border-ink bg-surface p-3 text-sm font-semibold">
          The biomarker model is an untrained placeholder. Biomarker risk, factor and what-if numbers are illustrative only.
        </p>
      )}
      {children}
    </>
  );
}

function ResultSkeleton() {
  return (
    <div aria-busy="true">
      <LoadingLabel>Loading screening result</LoadingLabel>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2"><Skeleton className="h-7 w-48" /><Skeleton className="h-3 w-56" /></div>
        <Skeleton className="h-9 w-80 rounded-lg" />
      </div>
      <Skeleton className="h-28 rounded-xl" />
      <div className="mt-5 grid gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-7">
          <Skeleton className="aspect-[3/2] rounded-card" />
          <div className="grid gap-5 md:grid-cols-2"><Skeleton className="h-56 rounded-card" /><Skeleton className="h-56 rounded-card" /></div>
        </div>
        <div className="space-y-5 xl:col-span-5">
          <Skeleton className="h-52 rounded-card" />
          <Skeleton className="h-80 rounded-card" />
        </div>
      </div>
    </div>
  );
}

"use client";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { ChevronLeft, FileSearch } from "lucide-react";
import { useScreening } from "@/lib/store";
import { fmtDateTime } from "@/lib/clinical";
import { cn } from "@/lib/utils";

export default function ResultLayout({ children }: { children: React.ReactNode }) {
  const { id } = useParams<{ id: string }>();
  const path = usePathname();
  const rec = useScreening(id);
  if (!rec)
    return (
      <div className="grid place-items-center py-24 text-center">
        <FileSearch className="size-10 text-subtle" />
        <h1 className="mt-3 text-xl font-semibold">Screening {id} not found</h1>
        <p className="text-sm text-muted">It may have been created in another browser. Results are kept on this device.</p>
        <Link href="/dashboard" className="mt-4 font-semibold text-teal-700 hover:underline">Back to dashboard</Link>
      </div>
    );
  const tabs = [
    { href: `/result/${id}`, label: "Result" },
    { href: `/result/${id}/risk`, label: "Risk & what-if" },
    { href: `/result/${id}/report`, label: "Report & referral" },
  ];
  return (
    <>
      <div className="no-print mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/dashboard" className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-subtle hover:text-ink"><ChevronLeft className="size-3.5" /> Dashboard</Link>
          <h1 className="flex flex-wrap items-baseline gap-x-3 text-2xl font-semibold tracking-tight">
            {rec.patient_ref}
            <span className="font-mono text-sm font-normal text-subtle">{rec.id} · {fmtDateTime(rec.created_at)}</span>
          </h1>
        </div>
        <nav className="inline-flex rounded-lg bg-surface-2 p-1" aria-label="Result sections">
          {tabs.map((t) => (
            <Link key={t.href} href={t.href} className={cn("rounded-md px-3.5 py-1.5 text-[13px] font-semibold text-muted", path === t.href && "bg-white text-ink shadow-sm")}>{t.label}</Link>
          ))}
        </nav>
      </div>
      {rec.result.mode === "demo" && (
        <p role="alert" className="mb-5 rounded-lg border-2 border-dashed border-ink bg-white p-3 font-bold">
          Demo result. No trained model looked at this photo, so do not act on anything below.
        </p>
      )}
      {rec.result.risk.biomarker_model === "placeholder" && (
        <p className="mb-5 rounded-lg border border-dashed border-ink bg-white p-3 text-sm font-semibold">
          The biomarker model is an untrained placeholder. Biomarker risk, factor and what-if numbers are illustrative only.
        </p>
      )}
      {children}
    </>
  );
}

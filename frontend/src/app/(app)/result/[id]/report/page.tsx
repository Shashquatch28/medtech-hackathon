"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Copy, Printer, Check, Loader2, Languages, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Logo } from "@/components/brand/logo";
import { SeverityBadge } from "@/components/clinical/severity";
import { api } from "@/lib/api";
import { useScreening } from "@/lib/store";
import { fmtDateTime } from "@/lib/clinical";
import type { ReportLanguage, ReportResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

const LANGS: { v: ReportLanguage; label: string; native: string }[] = [
  { v: "en", label: "English", native: "English" },
  { v: "hi", label: "Hindi", native: "हिन्दी" },
  { v: "mr", label: "Marathi", native: "मराठी" },
];

export default function ReportPage() {
  const { id } = useParams<{ id: string }>();
  const rec = useScreening(id);
  const [lang, setLang] = useState<ReportLanguage>("en");
  const [rep, setRep] = useState<ReportResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!rec) return;
    let live = true;
    setRep(null); setErr(null);
    api.report({ screening_id: rec.id, language: lang }).then((r) => live && setRep(r)).catch((e) => live && setErr(String(e)));
    return () => { live = false; };
  }, [lang, rec?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!rec) return null;
  const r = rec.result;

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm font-semibold">
          <Languages className="size-4 text-teal-700" /> Language
          <select value={lang} onChange={(e) => setLang(e.target.value as ReportLanguage)} className="h-10 rounded-md border border-line-strong bg-white px-3 text-sm font-medium focus:border-teal-600 focus:outline-none focus:ring-3 focus:ring-teal-500/30">
            {LANGS.map((l) => <option key={l.v} value={l.v}>{l.native}{l.v !== "en" ? ` (${l.label})` : ""}</option>)}
          </select>
        </label>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" onClick={() => window.print()}><Printer /> Print</Button>
        </div>
      </div>

      {lang !== "en" && <p className="no-print rounded-md border border-dashed border-warning/60 bg-sev-2-bg/50 px-3 py-2 text-xs text-sev-2-fg">Hindi and Marathi texts are drafts. Have a native speaker and a clinician check them before patient use.</p>}

      {/* Print header */}
      <div className="hidden items-center justify-between border-b-2 border-ink pb-3 print:flex">
        <Logo />
        <div className="text-right text-xs"><div className="font-mono">{rec.id}</div><div>{fmtDateTime(rec.created_at)}</div></div>
      </div>

      {r.uncertainty.defer && (
        <div className="flex items-center gap-3 rounded-lg border-2 border-sev-2 bg-[#FFF4D6] p-4 font-semibold text-sev-2-fg">
          <TriangleAlert className="size-5" /> AI deferred this case (low confidence). The letter asks the specialist to grade the image directly.
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <Doc title="Patient summary" desc="Plain language, for the patient and family" text={rep?.patient_summary} err={err} lang={lang} large />
        <Doc title="Referral letter" desc="For the receiving ophthalmologist" text={rep?.referral_letter} err={err} lang={lang} mono
          extra={<div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-muted">{r.uncertainty.defer ? <span className="rounded-full bg-sev-2 px-2 py-0.5 font-bold text-white">Deferred</span> : <SeverityBadge severity={r.dr_grade.severity} />}<span className="font-mono">{rec.id}</span></div>} />
      </div>
      <p className="text-center text-xs text-subtle">Screening aid, not a diagnosis. Placeholder data in mock mode.</p>
    </div>
  );
}

function Doc({ title, desc, text, err, lang, large, mono, extra }: { title: string; desc: string; text?: string; err: string | null; lang: ReportLanguage; large?: boolean; mono?: boolean; extra?: React.ReactNode }) {
  const [copied, setCopied] = useState(false);
  return (
    <Card className="flex flex-col break-inside-avoid print:border-ink/30 print:shadow-none">
      <CardHeader>
        <div><CardTitle>{title}</CardTitle><CardDescription>{desc}</CardDescription></div>
        <Button className="no-print" variant="outline" size="sm" disabled={!text} onClick={async () => { await navigator.clipboard.writeText(text!); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
          {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy"}
        </Button>
      </CardHeader>
      <CardContent className="flex-1">
        {extra}
        {err ? <p className="text-sm text-danger">{err}</p> : !text ? (
          <div className="flex items-center gap-2 text-sm text-muted"><Loader2 className="size-4 animate-spin" /> Generating…</div>
        ) : (
          <div lang={lang} className={cn("whitespace-pre-wrap rounded-md bg-paper p-4 leading-relaxed", large ? "text-[17px]" : "text-[13.5px]", mono && lang === "en" && "font-[family-name:var(--font-sans)]")}>{text}</div>
        )}
      </CardContent>
    </Card>
  );
}

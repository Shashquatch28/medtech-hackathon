"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Copy, Printer, Check, Languages, TriangleAlert, Info, FileText, Mail, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, PanelTitle } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { Switch } from "@/components/ui/switch";
import { LoadingLabel, SkeletonText } from "@/components/ui/feedback";
import { toast } from "@/components/ui/toast";
import { Logo } from "@/components/brand/logo";
import { BandBadge, DeferBadge, SeverityBadge } from "@/components/clinical/severity";
import { FundusThumb } from "@/components/clinical/heatmap-viewer";
import { DrRajButton } from "@/components/explainer/dr-raj";
import { api } from "@/lib/api";
import { useScreening } from "@/lib/store";
import { REFERRAL, fmtDateTime, pct } from "@/lib/clinical";
import { site } from "@/config/site";
import type { ReportLanguage, ReportResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

const LANGS: { value: ReportLanguage; label: string; aria: string }[] = [
  { value: "en", label: "English", aria: "English" },
  { value: "hi", label: "हिन्दी", aria: "Hindi" },
  { value: "mr", label: "मराठी", aria: "Marathi" },
];

export default function ReportPage() {
  const { id } = useParams<{ id: string }>();
  const rec = useScreening(id);
  const [lang, setLang] = useState<ReportLanguage>("en");
  const [attempt, setAttempt] = useState(0);
  // Last response, tagged with the request it answers; anything else means "still generating".
  const [out, setOut] = useState<{ key: string; rep?: ReportResponse; err?: string } | null>(null);
  const key = `${rec?.id}|${lang}|${attempt}`;
  const rep = out?.key === key ? out.rep ?? null : null;
  const err = out?.key === key ? out.err ?? null : null;

  useEffect(() => {
    if (!rec) return;
    let live = true;
    api.report({ screening_id: rec.id, language: lang })
      .then((r) => live && setOut({ key, rep: r }))
      .catch((e) => live && setOut({ key, err: String(e) }));
    return () => { live = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!rec) return null;
  const r = rec.result;
  const defer = r.uncertainty.defer;
  const sev = r.dr_grade.severity;

  return (
    <div className="space-y-5">
      {/* toolbar */}
      <div className="no-print flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex items-center gap-1.5 text-label font-medium text-muted"><Languages className="size-4" aria-hidden /> Language</span>
          <Segmented label="Report language" value={lang} onChange={setLang} options={LANGS.map((l) => ({ value: l.value, label: <span lang={l.value}>{l.label}</span>, ariaLabel: l.aria }))} />
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          <DrRajButton rec={rec} language={lang} />
          <Button onClick={() => window.print()} disabled={!rep}><Printer /> Print or save PDF</Button>
        </div>
      </div>

      {lang !== "en" && (
        <p className="no-print flex items-start gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-caption text-muted">
          <Info className="mt-0.5 size-4 shrink-0 text-info" aria-hidden /> Hindi and Marathi texts are drafts. Have a native speaker and a clinician check them before patient use.
        </p>
      )}

      {/* print letterhead */}
      <div className="print-only">
        <div className="flex items-center justify-between border-b-2 border-ink pb-3">
          <Logo />
          <div className="text-right text-[9pt] leading-snug">
            <div className="font-semibold">Diabetic retinopathy screening report</div>
            <div>{site.workspace.clinic} · <span className="font-mono">{rec.id}</span> · {fmtDateTime(rec.created_at)}</div>
          </div>
        </div>
      </div>

      {defer && (
        <div className="break-avoid flex items-start gap-3 rounded-xl border-2 border-defer-border bg-defer-bg p-4 text-defer-fg">
          <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
          <p className="text-body"><b className="font-semibold">AI deferred this case (low confidence).</b> The referral letter asks the specialist to grade the image directly. Do not act on the AI grade.</p>
        </div>
      )}

      {/* key facts */}
      <Card className="print-plain break-avoid">
        <CardContent className="grid gap-5 pt-5 sm:grid-cols-[132px_1fr]">
          <figure>
            <FundusThumb src={rec.image_url} heatmap={r.heatmap} alt="Fundus photograph with Grad-CAM overlay" className="aspect-square w-full" size={132} />
            <figcaption className="mt-1 text-center text-caption text-subtle">Grad-CAM overlay</figcaption>
          </figure>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-body md:grid-cols-3">
            <Fact k="Patient">{rec.patient_ref}</Fact>
            <Fact k="Screening ID"><span className="font-mono text-caption">{rec.id}</span></Fact>
            <Fact k="Date">{fmtDateTime(rec.created_at)}</Fact>
            <Fact k="AI result">{defer ? <DeferBadge /> : <SeverityBadge severity={sev} />}</Fact>
            <Fact k="Model confidence">{pct(r.uncertainty.confidence)}</Fact>
            <Fact k="Fused risk"><span className="inline-flex items-center gap-2">{r.risk.fused_score.toFixed(2)} <BandBadge band={r.risk.band} /></span></Fact>
            <Fact k="Recommended action" wide>{defer ? "Specialist to grade the image before any referral decision" : REFERRAL[sev].en}</Fact>
          </dl>
        </CardContent>
      </Card>

      {err ? (
        <Card className="no-print">
          <CardContent className="flex flex-wrap items-center gap-3 pt-5 text-body text-danger">
            <Info className="size-4" aria-hidden /> Could not generate the report: {err}
            <Button variant="secondary" size="sm" className="ml-auto" onClick={() => setAttempt((a) => a + 1)}><RotateCcw /> Try again</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2 print:grid-cols-1">
          <Doc icon={FileText} title="Patient summary" desc="Plain language, for the patient and family" text={rep?.patient_summary} lang={lang} large largePrintOption />
          <Doc icon={Mail} title="Referral letter" desc="For the receiving ophthalmologist" text={rep?.referral_letter} lang={lang} />
        </div>
      )}
      <p className="text-center text-caption text-subtle">Screening aid, not a diagnosis.{api.mode === "mock" && " Placeholder data in mock mode."}</p>
    </div>
  );
}

function Fact({ k, children, wide }: { k: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={cn(wide && "col-span-2 md:col-span-3")}>
      <dt className="text-caption text-subtle">{k}</dt>
      <dd className="mt-0.5 font-medium text-ink">{children}</dd>
    </div>
  );
}

function Doc({ icon, title, desc, text, lang, large, largePrintOption }: { icon: React.ElementType; title: string; desc: string; text?: string; lang: ReportLanguage; large?: boolean; largePrintOption?: boolean }) {
  const [copied, setCopied] = useState(false);
  // Patients screened for retinopathy often see poorly: large print on screen and on paper.
  const [bigPrint, setBigPrint] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(text!);
    setCopied(true);
    toast.success(`${title} copied`);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <Card className="print-plain break-avoid flex flex-col">
      <PanelTitle icon={icon} title={title} desc={desc}>
        {largePrintOption && (
          <label className="no-print flex items-center gap-2 text-label font-medium text-muted">
            Large print <Switch checked={bigPrint} onCheckedChange={setBigPrint} aria-label="Large print patient summary" />
          </label>
        )}
        <Button className="no-print" variant="secondary" size="sm" disabled={!text} onClick={copy} aria-label={`Copy ${title.toLowerCase()}`}>
          {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy"}
        </Button>
      </PanelTitle>
      <CardContent className="flex-1">
        {!text ? (
          <div aria-busy="true" className="rounded-lg bg-paper p-4">
            <LoadingLabel>Generating {title.toLowerCase()}</LoadingLabel>
            <SkeletonText lines={large ? 4 : 7} />
          </div>
        ) : (
          <div lang={lang} className={cn("whitespace-pre-wrap rounded-lg bg-paper p-4 leading-relaxed text-ink print:bg-surface print:p-0", bigPrint ? "text-[24px] font-medium leading-[1.7] print:text-[18pt]" : large ? "text-[16px] print:text-[12pt]" : "text-[13.5px] print:text-[10.5pt]")}>{text}</div>
        )}
      </CardContent>
    </Card>
  );
}

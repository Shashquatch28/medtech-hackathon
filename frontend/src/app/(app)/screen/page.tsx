"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { Upload, Camera, ImageIcon, CheckCircle2, XCircle, RefreshCw, Info, Wand2, Eraser, ArrowRight, Focus, Sun, Circle, Cpu, Loader2, ScanLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, PanelTitle } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { LoadingLabel, Skeleton, SkeletonText } from "@/components/ui/feedback";
import { PageHeader } from "@/components/shell/page-header";
import { FundusImage, ScanSweep } from "@/components/clinical/heatmap-viewer";
import { BiomarkerForm, emptyForm, sampleForm, toBiomarkers, type FormState } from "./_components/biomarker-form";
import { SAMPLES } from "@/config/nav";
import { api } from "@/lib/api";
import { issueText, pct } from "@/lib/clinical";
import { toJpegDataUrl, stripDataUrl } from "@/lib/image";
import { screeningStore } from "@/lib/store";
import type { QualityCheckResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

// Live capture coach: loaded only when opened (camera code stays out of the initial bundle).
const CaptureCoach = dynamic(() => import("./_components/capture-coach"), {
  ssr: false,
  loading: () => <div className="mx-auto aspect-square w-full max-w-[420px] animate-pulse rounded-xl bg-surface-3" />,
});

const STEPS = ["Ben Graham preprocessing", "EfficientNet-B0 grade", "MC-dropout uncertainty", "Grad-CAM++ heatmap", "Biomarker fusion", "SHAP explanations"];
const CHECKS = [
  { k: "blur", label: "Focus", icon: Focus },
  { k: "low_illumination", label: "Illumination", icon: Sun, also: "overexposed" },
  { k: "field_of_view", label: "Field of view", icon: Circle },
];

type QState = { status: "idle" } | { status: "checking" } | { status: "done"; q: QualityCheckResponse } | { status: "error"; msg: string };

export default function NewScreeningPage() {
  return (
    <Suspense fallback={<ScreenSkeleton />}>
      <NewScreening />
    </Suspense>
  );
}

function NewScreening() {
  const router = useRouter();
  const params = useSearchParams();
  const fileRef = useRef<HTMLInputElement>(null);
  const camRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [qs, setQs] = useState<QState>({ status: "idle" });
  const [form, setForm] = useState<FormState>(emptyForm);
  const [patientRef, setPatientRef] = useState("");
  const [running, setRunning] = useState(-1);
  const [drag, setDrag] = useState(false);
  const [coach, setCoach] = useState(false);

  async function accept(f: File) {
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setQs({ status: "checking" });
    try {
      setQs({ status: "done", q: await api.qualityCheck(f, f.name) });
    } catch (e) {
      setQs({ status: "error", msg: String(e) });
    }
  }
  async function pickSample(name: string) {
    const blob = await (await fetch(`/samples/${name}`)).blob();
    accept(new File([blob], name, { type: "image/jpeg" }));
  }
  function retake() {
    setFile(null); setPreview(null); setQs({ status: "idle" });
    if (fileRef.current) fileRef.current.value = "";
    if (camRef.current) camRef.current.value = "";
  }

  // /screen?sample=npdr (from the command menu) preloads a demo sample once.
  const sampleParam = params.get("sample");
  const loadedSample = useRef<string | null>(null);
  useEffect(() => {
    const s = SAMPLES.find((x) => x.id === sampleParam);
    if (!s || loadedSample.current === s.id) return;
    loadedSample.current = s.id;
    void pickSample(s.file);
  }, [sampleParam]); // eslint-disable-line react-hooks/exhaustive-deps

  const gradable = qs.status === "done" && qs.q.gradable;
  const filled = Object.values(form).filter((v) => v !== "").length;

  async function analyze() {
    if (!file || !gradable) return;
    setRunning(0);
    const tick = setInterval(() => setRunning((s) => Math.min(s + 1, STEPS.length - 1)), 320);
    try {
      const dataUrl = await toJpegDataUrl(file);
      const biomarkers = toBiomarkers(form);
      const result = await api.analyze({ image: stripDataUrl(dataUrl), biomarkers }, file.name);
      screeningStore.add({
        id: result.screening_id,
        created_at: new Date().toISOString(),
        patient_ref: patientRef.trim() || `Walk-in · ${biomarkers.age ?? "?"} ${biomarkers.sex ?? ""}`.trim(),
        image_url: dataUrl,
        biomarkers,
        quality: qs.q,
        result,
        review: result.uncertainty.defer ? { status: "pending" } : undefined,
      });
      clearInterval(tick);
      setRunning(STEPS.length);
      router.push(`/result/${result.screening_id}`);
    } catch (e) {
      clearInterval(tick);
      setRunning(-1);
      setQs({ status: "error", msg: `Analysis failed: ${String(e)}` });
    }
  }

  return (
    <>
      <PageHeader eyebrow="New screening" title="Capture and patient details" desc="Add a fundus photo from the ESP32 IR camera or any upload. It is checked for quality before anything is graded. Biomarkers are optional; without them the risk is image-only." />

      <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr] [&>*]:min-w-0">
        {/* ---------------- Image + quality gate (feature 5) ---------------- */}
        <div className="space-y-4">
          <Card>
            <PanelTitle icon={ImageIcon} title="1 · Fundus image" desc="ESP32 IR camera capture, phone adapter or file. JPG or PNG, one eye per screening.">
              {preview && <Button variant="secondary" size="sm" onClick={retake}><RefreshCw /> Retake</Button>}
            </PanelTitle>
            <CardContent>
              {coach && !preview ? (
                <CaptureCoach onCancel={() => setCoach(false)} onCapture={(f) => { setCoach(false); void accept(f); }} />
              ) : !preview ? (
                <div
                  onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
                  onDragLeave={() => setDrag(false)}
                  onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) accept(f); }}
                  className={cn("grid place-items-center rounded-xl border-2 border-dashed border-line-strong bg-paper px-6 py-10 text-center transition-colors duration-150", drag && "border-teal-600 bg-teal-50")}
                >
                  <span className="grid size-12 place-items-center rounded-xl bg-surface text-teal-700 shadow-sm ring-1 ring-line" aria-hidden><Cpu className="size-6" /></span>
                  <p className="mt-3 text-section text-ink">Drop the ESP32 IR camera capture here</p>
                  <p className="text-caption text-subtle">The quality check runs as soon as the image loads</p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <Button variant="secondary" onClick={() => setCoach(true)}><ScanLine /> Live capture with coach</Button>
                    <Button variant="secondary" onClick={() => fileRef.current?.click()}><Upload /> Upload image</Button>
                    <Button variant="ghost" onClick={() => camRef.current?.click()}><Camera /> Phone camera app</Button>
                  </div>
                  <input ref={fileRef} type="file" accept="image/*" hidden aria-label="Upload fundus image" onChange={(e) => e.target.files?.[0] && accept(e.target.files[0])} />
                  <input ref={camRef} type="file" accept="image/*" capture="environment" hidden aria-label="Take fundus photo" onChange={(e) => e.target.files?.[0] && accept(e.target.files[0])} />
                </div>
              ) : (
                <div className="relative overflow-hidden rounded-xl bg-viewer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={preview} alt="Captured fundus photograph" className={cn("mx-auto max-h-[340px] w-full object-contain transition-opacity duration-200", qs.status === "done" && !qs.q.gradable && "opacity-60 grayscale-[40%]")} />
                  {qs.status === "checking" && <ScanSweep />}
                  <div className="absolute left-3 top-3 max-w-[70%] truncate rounded-md bg-black/60 px-2 py-0.5 font-mono text-[11px] text-white">{file?.name}</div>
                </div>
              )}

              <div className="mt-5">
                <div className="mb-2 text-caption text-muted"><span className="font-semibold text-ink">Or try a sample</span> · public-domain NEI images{api.mode === "mock" && ", placeholder outputs"}</div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {SAMPLES.map((s) => {
                    const on = file?.name === s.file;
                    return (
                      <button key={s.file} type="button" onClick={() => pickSample(s.file)} aria-pressed={on}
                        className={cn("group overflow-hidden rounded-xl border bg-surface text-left transition-[border-color,box-shadow] duration-150 hover:border-teal-600 hover:shadow-lift active:shadow-none", on ? "border-teal-700 ring-2 ring-teal-700/20" : "border-line")}>
                        <span className="relative block aspect-[3/2] w-full bg-viewer"><FundusImage src={`/samples/${s.file}`} sizes="(max-width: 640px) 45vw, 160px" className="object-cover" /></span>
                        <span className="block px-2.5 py-2"><span className="block text-label font-semibold text-ink">{s.label}</span><span className="block text-caption text-subtle">{s.hint}</span></span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          <QualityPanel qs={qs} onRetake={retake} />
        </div>

        {/* ---------------- Biomarkers (feature 3 intake) ---------------- */}
        <Card className="self-start">
          <PanelTitle icon={Wand2} title={<>2 · Biomarkers <span className="text-caption font-normal text-subtle">(all optional)</span></>} desc="Fused with the image to catch risk the retina doesn't show yet.">
            <Button variant="ghost" size="sm" onClick={() => setForm(sampleForm)} title="Fill the §5 example values (placeholder)"><Wand2 /> Sample</Button>
            <Button variant="ghost" size="sm" onClick={() => setForm(emptyForm)} disabled={filled === 0}><Eraser /> Clear</Button>
          </PanelTitle>
          <CardContent>
            <Field label="Patient reference" unit="kept on this device only" className="mb-5">
              <Input value={patientRef} onChange={(e) => setPatientRef(e.target.value)} placeholder="e.g. P-0413 · 58 M" />
            </Field>
            <BiomarkerForm value={form} onChange={setForm} />
          </CardContent>
        </Card>
      </div>

      {/* ---------------- Submit bar: the single primary action ---------------- */}
      <div className={cn("z-20 mt-5 rounded-xl border border-line bg-surface px-4 py-3 shadow-overlay", coach ? "relative" : "sticky bottom-16 lg:bottom-4")}>
        <div className="flex flex-wrap items-center gap-3">
          <p className="flex-1 text-caption text-muted" aria-live="polite">
            {!gradable ? (
              <span className={cn("flex items-center gap-1.5 font-semibold", qs.status === "done" ? "text-sev-4-fg" : "text-muted")}>
                {qs.status === "done" ? <XCircle className="size-4" aria-hidden /> : <Info className="size-4" aria-hidden />}
                {qs.status === "done" ? "Image failed the quality check. Retake before analysis." : qs.status === "checking" ? "Checking image quality…" : "Add a gradable image to continue."}
              </span>
            ) : (
              <span className="flex flex-wrap items-center gap-1.5"><CheckCircle2 className="size-4 text-success" aria-hidden /> Image gradable · <b className="text-ink">{filled}</b> of 14 biomarkers{filled === 0 && <span className="font-semibold text-muted"> · image-only fallback</span>}</span>
            )}
          </p>
          <Button size="lg" onClick={analyze} disabled={!gradable || running >= 0}>
            Analyze <ArrowRight />
          </Button>
        </div>
      </div>

      <AnalysingDialog step={running} preview={preview} />
    </>
  );
}

function QualityPanel({ qs, onRetake }: { qs: QState; onRetake: () => void }) {
  if (qs.status === "idle")
    return (
      <p className="flex items-start gap-2.5 rounded-xl border border-line bg-surface p-3.5 text-caption text-muted">
        <Info className="mt-0.5 size-4 shrink-0 text-info" aria-hidden /> The quality gate checks focus, illumination and field of view. Ungradable images are blocked from scoring.
      </p>
    );
  if (qs.status === "checking")
    return (
      <div className="rounded-xl border border-line bg-surface p-4" aria-busy="true">
        <LoadingLabel>Checking image quality</LoadingLabel>
        <div className="flex items-center justify-between"><span className="text-label font-semibold text-ink">Checking image quality…</span><Skeleton className="h-3 w-16" /></div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {CHECKS.map((c) => <div key={c.k} className="flex items-center gap-2 rounded-lg bg-paper px-2.5 py-2 text-caption text-muted"><c.icon className="size-3.5" aria-hidden /> {c.label}<Skeleton className="ml-auto h-2.5 w-6" /></div>)}
        </div>
      </div>
    );
  if (qs.status === "error") return <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-danger/40 bg-sev-4-bg p-4 text-body text-sev-4-fg"><XCircle className="mt-0.5 size-4 shrink-0" aria-hidden /> {qs.msg}</div>;

  const q = qs.q;
  const failed = (c: (typeof CHECKS)[number]) => q.issues.includes(c.k) || (!!c.also && q.issues.includes(c.also));
  if (q.gradable)
    return (
      <div className="animate-fade-in rounded-xl border border-sev-0/40 bg-sev-0-bg p-4 text-sev-0-fg">
        <div className="flex items-center gap-2 text-label font-semibold"><CheckCircle2 className="size-5" aria-hidden /> Gradable · quality score {pct(q.quality_score)}</div>
        <ul className="mt-2.5 flex flex-wrap gap-2">
          {CHECKS.map((c) => <li key={c.k} className="inline-flex items-center gap-1.5 rounded-full bg-surface/75 px-2.5 py-0.5 text-caption font-medium"><CheckCircle2 className="size-3.5" aria-hidden /> {c.label} OK</li>)}
        </ul>
      </div>
    );
  return (
    <div role="alert" className="animate-fade-in rounded-xl border-2 border-sev-4 bg-sev-4-bg p-4 text-sev-4-fg">
      <div className="flex flex-wrap items-center gap-3">
        <XCircle className="size-6 shrink-0" aria-hidden />
        <div className="min-w-0 flex-1">
          <div className="text-section font-bold">Ungradable image: recapture needed</div>
          <div className="text-caption">Quality score <b>{pct(q.quality_score)}</b>. Scoring is blocked so a bad photo can&apos;t produce a false &ldquo;all clear&rdquo;.</div>
        </div>
        <Button variant="danger" onClick={onRetake}><Camera /> Retake photo</Button>
      </div>
      <ul className="mt-3 grid gap-2 sm:grid-cols-3">
        {CHECKS.map((c) => {
          const bad = failed(c);
          return <li key={c.k} className={cn("flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-caption font-medium", bad ? "bg-surface text-sev-4-fg" : "bg-surface/50 text-muted")}>{bad ? <XCircle className="size-3.5" aria-hidden /> : <CheckCircle2 className="size-3.5" aria-hidden />} {c.label} {bad ? "failed" : "OK"}</li>;
        })}
      </ul>
      <ul className="mt-2 space-y-2">
        {q.issues.map((i) => {
          const t = issueText(i);
          return <li key={i} className="rounded-lg bg-surface/80 px-3 py-2 text-caption"><b className="text-label">{t.title}.</b> {t.fix}</li>;
        })}
      </ul>
      <p className="mt-2 text-caption">ESP32 IR camera: check the IR illumination is on and the lens is focused before retaking. Still failing after 2 retakes? Refer the patient for a specialist exam.</p>
    </div>
  );
}

/** Analysis in progress: the retina with the one allowed scan sweep, the pipeline steps, and a skeleton of the result. */
function AnalysingDialog({ step, preview }: { step: number; preview: string | null }) {
  const open = step >= 0;
  return (
    <Dialog open={open}>
      <DialogContent className="max-w-2xl" onEscapeKeyDown={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
        <div className="border-b border-line px-5 py-4">
          <DialogTitle className="text-section text-ink">Analysing the image</DialogTitle>
          <DialogDescription className="text-caption text-subtle">{api.mode === "mock" && "Placeholder model in mock mode. "}This takes a few seconds.</DialogDescription>
        </div>
        <div className="grid gap-5 p-5 sm:grid-cols-[1fr_1.1fr]">
          <div className="relative aspect-square overflow-hidden rounded-xl bg-viewer">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {preview && <img src={preview} alt="Fundus photograph being analysed" className="absolute inset-0 size-full object-contain" />}
            <ScanSweep />
          </div>
          <div>
            <ol className="space-y-2.5" aria-live="polite">
              {STEPS.map((s, i) => {
                const done = i < step, now = i === step;
                return (
                  <li key={s} className={cn("flex items-center gap-2.5 text-label transition-opacity duration-200", i > step && "opacity-45")}>
                    {done ? <CheckCircle2 className="size-[18px] text-teal-700" aria-hidden /> : now ? <Loader2 className="size-[18px] text-teal-700 motion-safe:animate-spin" aria-hidden /> : <span className="size-[18px] rounded-full border-2 border-line" aria-hidden />}
                    <span className={cn(now ? "font-semibold text-ink" : "text-muted")}>{s}</span>
                    <span className="sr-only">{done ? "done" : now ? "in progress" : "waiting"}</span>
                  </li>
                );
              })}
            </ol>
            <div className="mt-5 rounded-xl border border-line p-3" aria-hidden>
              <div className="flex items-center gap-2"><Skeleton className="size-8 rounded-lg" /><div className="flex-1 space-y-1.5"><Skeleton className="h-3 w-2/3" /><Skeleton className="h-2.5 w-1/3" /></div></div>
              <SkeletonText lines={2} className="mt-3" />
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ScreenSkeleton() {
  return (
    <div aria-busy="true">
      <LoadingLabel>Loading new screening</LoadingLabel>
      <Skeleton className="h-3 w-24" /><Skeleton className="mt-2 h-7 w-72" /><Skeleton className="mt-2 h-4 w-[28rem] max-w-full" />
      <div className="mt-6 grid gap-5 lg:grid-cols-[1.15fr_1fr]">
        <Skeleton className="h-[420px] rounded-card" />
        <Skeleton className="h-[520px] rounded-card" />
      </div>
    </div>
  );
}

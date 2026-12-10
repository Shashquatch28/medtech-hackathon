"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, Camera, ImageIcon, CheckCircle2, XCircle, RefreshCw, Loader2, Sparkles, ArrowRight, Info, Wand2, Eraser } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/shell/page-header";
import { BiomarkerForm, emptyForm, sampleForm, toBiomarkers, type FormState } from "./_components/biomarker-form";
import { api } from "@/lib/api";
import { issueText, pct } from "@/lib/clinical";
import { toJpegDataUrl, stripDataUrl } from "@/lib/image";
import { screeningStore } from "@/lib/store";
import type { QualityCheckResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

const SAMPLES = [
  { file: "sample-npdr.jpg", label: "Referable DR", hint: "graded, high risk" },
  { file: "sample-uncertain.jpg", label: "Uncertain", hint: "model defers" },
  { file: "sample-clean-retina.jpg", label: "Clean retina", hint: "biomarker risk" },
  { file: "sample-blurry-dark.jpg", label: "Blurry + dark", hint: "blocked by QC" },
];

const STEPS = ["Ben Graham preprocessing", "EfficientNet-B0 grade", "MC-dropout uncertainty", "Grad-CAM++ heatmap", "Biomarker fusion", "SHAP explanations"];

type QState = { status: "idle" } | { status: "checking" } | { status: "done"; q: QualityCheckResponse } | { status: "error"; msg: string };

export default function NewScreening() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const camRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [qs, setQs] = useState<QState>({ status: "idle" });
  const [form, setForm] = useState<FormState>(emptyForm);
  const [patientRef, setPatientRef] = useState("");
  const [running, setRunning] = useState(-1);
  const [drag, setDrag] = useState(false);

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
      <PageHeader eyebrow="New screening" title="Capture and patient details" desc="Upload or take a fundus photo. It is checked for quality before anything is graded. Biomarkers are optional; without them the risk is image-only." />

      <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        {/* ---------------- Image + quality gate (feature 5) ---------------- */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div><CardTitle>1 · Fundus image</CardTitle><CardDescription>JPG or PNG. One eye per screening.</CardDescription></div>
              {preview && <Button variant="outline" size="sm" onClick={retake}><RefreshCw /> Retake</Button>}
            </CardHeader>
            <CardContent>
              {!preview ? (
                <div
                  onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
                  onDragLeave={() => setDrag(false)}
                  onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) accept(f); }}
                  className={cn("grid place-items-center rounded-lg border-2 border-dashed border-line-strong bg-paper px-6 py-12 text-center transition-colors", drag && "border-teal-500 bg-teal-50")}
                >
                  <div className="grid size-14 place-items-center rounded-full bg-teal-50 text-teal-700"><ImageIcon className="size-7" /></div>
                  <p className="mt-3 font-semibold">Drop a fundus photo here</p>
                  <p className="text-xs text-subtle">The quality check runs as soon as it loads</p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <Button onClick={() => fileRef.current?.click()}><Upload /> Upload image</Button>
                    <Button variant="outline" onClick={() => camRef.current?.click()}><Camera /> Use camera</Button>
                  </div>
                  <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && accept(e.target.files[0])} />
                  <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => e.target.files?.[0] && accept(e.target.files[0])} />
                </div>
              ) : (
                <div className="relative overflow-hidden rounded-lg bg-viewer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={preview} alt="Captured fundus" className={cn("mx-auto max-h-[360px] w-full object-contain transition", qs.status === "done" && !qs.q.gradable && "opacity-60 grayscale-[40%]")} />
                  {qs.status === "checking" && (
                    <div className="pointer-events-none absolute inset-0 overflow-hidden">
                      <div className="h-2/5 w-full animate-scan bg-gradient-to-b from-transparent via-teal-500/40 to-transparent" />
                    </div>
                  )}
                  <div className="absolute left-3 top-3 rounded bg-black/60 px-2 py-0.5 font-mono text-[11px] text-white">{file?.name}</div>
                </div>
              )}

              <div className="mt-4">
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-subtle">Or try a sample <span className="normal-case tracking-normal">(public-domain NEI images)</span></div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {SAMPLES.map((s) => (
                    <button key={s.file} onClick={() => pickSample(s.file)} className={cn("group overflow-hidden rounded-md border border-line bg-white text-left transition hover:border-teal-500 hover:shadow-card cursor-pointer", file?.name === s.file && "border-teal-600 ring-2 ring-teal-500/30")}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/samples/${s.file}`} alt="" className="aspect-[3/2] w-full bg-viewer object-cover" />
                      <div className="px-2 py-1.5"><div className="text-xs font-semibold">{s.label}</div><div className="text-[10px] text-subtle">{s.hint}</div></div>
                    </button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          <QualityPanel qs={qs} onRetake={retake} />
        </div>

        {/* ---------------- Biomarkers (feature 3 intake) ---------------- */}
        <Card className="self-start">
          <CardHeader>
            <div><CardTitle>2 · Biomarkers <span className="text-xs font-normal text-subtle">(all optional)</span></CardTitle><CardDescription>Fused with the image to catch risk the retina doesn&apos;t show yet.</CardDescription></div>
            <div className="flex gap-1">
              <Button variant="ghost" size="sm" onClick={() => setForm(sampleForm)} title="Fill the §5 example values"><Wand2 /> Sample</Button>
              <Button variant="ghost" size="sm" onClick={() => setForm(emptyForm)}><Eraser /> Clear</Button>
            </div>
          </CardHeader>
          <CardContent>
            <label className="mb-4 block">
              <span className="mb-1 block text-xs font-medium text-muted">Patient reference <span className="text-subtle">(local only, not sent to the AI service)</span></span>
              <input value={patientRef} onChange={(e) => setPatientRef(e.target.value)} placeholder="e.g. P-0413 · 58 M" className="h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm focus:border-teal-600 focus:outline-none focus:ring-3 focus:ring-teal-500/30" />
            </label>
            <BiomarkerForm value={form} onChange={setForm} />
          </CardContent>
        </Card>
      </div>

      {/* ---------------- Submit bar ---------------- */}
      <div className="sticky bottom-4 z-20 mt-6 rounded-xl border border-line bg-white/95 px-4 py-3 shadow-lg backdrop-blur">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex-1 text-xs text-muted">
            {!gradable ? (
              <span className="flex items-center gap-1.5 font-semibold text-sev-4-fg"><XCircle className="size-4" /> {qs.status === "done" ? "Image failed the quality check. Retake before analysis." : "Add a gradable image to continue."}</span>
            ) : (
              <span className="flex items-center gap-1.5"><CheckCircle2 className="size-4 text-success" /> Image gradable · <b className="num text-ink">{filled}</b> of 14 biomarkers{filled === 0 && <span className="font-semibold text-sev-2-fg"> · image-only fallback</span>}</span>
            )}
          </div>
          <Button size="lg" onClick={analyze} disabled={!gradable || running >= 0} aria-disabled={!gradable}>
            {running >= 0 ? <Loader2 className="animate-spin" /> : <Sparkles />} Analyze <ArrowRight />
          </Button>
        </div>
      </div>

      <AnimatePresence>{running >= 0 && <Progress step={running} />}</AnimatePresence>
    </>
  );
}

function QualityPanel({ qs, onRetake }: { qs: QState; onRetake: () => void }) {
  if (qs.status === "idle") return (
    <p className="flex items-center gap-2 rounded-lg border border-line bg-white p-3 text-xs text-muted"><Info className="size-4 text-info" /> Quality gate checks focus, illumination and field of view. Ungradable images are blocked from scoring.</p>
  );
  if (qs.status === "checking") return (
    <div className="flex items-center gap-3 rounded-lg border border-line bg-white p-4 text-sm"><Loader2 className="size-5 animate-spin text-teal-600" /> Checking image quality…<div className="skeleton ml-auto h-2 w-32 rounded-full" /></div>
  );
  if (qs.status === "error") return <div className="rounded-lg border border-danger bg-sev-4-bg p-4 text-sm text-sev-4-fg">{qs.msg}</div>;
  const q = qs.q;
  const checks = [
    { k: "blur", label: "Focus" },
    { k: "low_illumination", label: "Illumination", also: "overexposed" },
    { k: "field_of_view", label: "Field of view" },
  ];
  if (q.gradable) return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-lg border border-sev-0 bg-sev-0-bg p-4 text-sev-0-fg">
      <div className="flex items-center gap-2 font-semibold"><CheckCircle2 className="size-5" /> Gradable · quality score <span className="num">{pct(q.quality_score)}</span></div>
      <div className="mt-2 flex flex-wrap gap-2">{checks.map((c) => <span key={c.k} className="inline-flex items-center gap-1 rounded-full bg-white/70 px-2 py-0.5 text-xs font-semibold"><CheckCircle2 className="size-3" /> {c.label}</span>)}</div>
    </motion.div>
  );
  return (
    <motion.div role="alert" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-lg border-2 border-sev-4 bg-sev-4-bg p-4 text-sev-4-fg">
      <div className="flex flex-wrap items-center gap-2">
        <XCircle className="size-6" />
        <div className="flex-1"><div className="text-base font-bold">Ungradable image — recapture needed</div><div className="text-xs">Quality score <b className="num">{pct(q.quality_score)}</b>. Scoring is blocked so a bad photo can&apos;t produce a false &ldquo;all clear&rdquo;.</div></div>
        <Button variant="danger" onClick={onRetake}><Camera /> Retake photo</Button>
      </div>
      <ul className="mt-3 space-y-2">
        {q.issues.map((i) => {
          const t = issueText(i);
          return <li key={i} className="rounded-md bg-white/75 px-3 py-2 text-xs"><b className="text-[13px]">{t.title}.</b> {t.fix}</li>;
        })}
      </ul>
      <p className="mt-2 text-[11px] opacity-80">Still failing after 2 retakes? Send the patient for a specialist exam (defer).</p>
    </motion.div>
  );
}

function Progress({ step }: { step: number }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 grid place-items-center bg-ink/60 p-4 backdrop-blur-sm">
      <motion.div initial={{ scale: 0.96, y: 10 }} animate={{ scale: 1, y: 0 }} className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg">
        <div className="flex items-center gap-2 text-lg font-semibold"><Sparkles className="size-5 text-ai" /> Analyzing</div>
        <ol className="mt-4 space-y-2.5">
          {STEPS.map((s, i) => (
            <li key={s} className={cn("flex items-center gap-3 text-sm transition-opacity", i > step && "opacity-35")}>
              {i < step ? <CheckCircle2 className="size-5 text-teal-600" /> : i === step ? <Loader2 className="size-5 animate-spin text-teal-600" /> : <span className="size-5 rounded-full border-2 border-line" />}
              {s}
            </li>
          ))}
        </ol>
      </motion.div>
    </motion.div>
  );
}

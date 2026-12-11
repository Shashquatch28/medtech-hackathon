import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Camera, Check, CheckCircle2, Eye, Focus, Layers, ScanEye, Send, ShieldQuestion, XCircle, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionItem } from "@/components/ui/accordion";
import { BandBadge, DeferBadge, SeverityBadge } from "@/components/clinical/severity";
import { GradCamLens } from "./gradcam-lens";
import { FAQ, ROADMAP, SOURCES, STATS, TECH } from "./content";
import { cn } from "@/lib/utils";
import { SectionHeading } from "./section-heading";

/* ------------------------------------------------------------------ hero */
export function Hero() {
  return (
    <section className="border-b border-line bg-surface">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 sm:py-20 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:py-24">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-3 py-1 text-caption font-medium text-muted">
            <ScanEye className="size-3.5 text-teal-700" aria-hidden /> Point-of-care diabetic retinopathy screening
          </p>
          <h1 className="mt-5 text-[40px] font-semibold leading-[1.08] tracking-[-0.03em] text-ink sm:text-display">
            See diabetic eye disease early. <span className="text-teal-700">Know when the AI isn&apos;t sure.</span>
          </h1>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-muted">
            RetinaProof grades a fundus photo in seconds, fuses it with HbA1c, blood pressure and kidney markers, shows where it looked, and hands the case to a specialist whenever its confidence is low.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button asChild size="lg"><Link href="/screen">Start a screening <ArrowRight /></Link></Button>
            <Button asChild size="lg" variant="secondary"><Link href="/">Open the dashboard</Link></Button>
          </div>
          <p className="mt-3 text-caption text-subtle">Runs in your browser on placeholder data. No sign-up.</p>
          <ul className="mt-8 grid gap-2.5 text-body text-ink sm:grid-cols-3">
            {["Quality-gated capture", "Defers when unsure", "Reports in 3 languages"].map((t) => (
              <li key={t} className="flex items-center gap-2"><Check className="size-4 text-teal-700" aria-hidden /> {t}</li>
            ))}
          </ul>
        </div>

        <figure className="rounded-card border border-line bg-surface p-5 shadow-lift">
          <div className="mb-4 flex items-center justify-between text-caption">
            <span className="font-mono text-subtle">scr_001 · P-0412 · 58 M</span>
            <span className="rounded-full border border-dashed border-line-strong px-2 py-0.5 text-subtle">Demo · placeholder output</span>
          </div>
          <GradCamLens className="mx-auto max-w-[380px]" />
          <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3 border-t border-line pt-4">
            <div><dt className="text-caption text-subtle">AI grade</dt><dd className="mt-1"><SeverityBadge severity={3} /></dd></div>
            <div><dt className="text-caption text-subtle">Confidence</dt><dd className="mt-1 text-section text-ink">88%</dd></div>
            <div><dt className="text-caption text-subtle">Fused risk</dt><dd className="mt-1 flex items-center gap-1.5"><span className="text-section text-ink">0.74</span><BandBadge band="high" /></dd></div>
          </dl>
          <figcaption className="mt-3 text-caption text-subtle">Move the pointer over the retina to see where the model looked. Fundus photo: NEI, public domain.</figcaption>
        </figure>
      </div>
      <div className="border-t border-line bg-paper">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 px-5 py-5">
          <span className="text-caption font-medium text-subtle">Built on open datasets and peer-reviewed methods</span>
          <ul className="flex flex-wrap gap-x-6 gap-y-1 text-label font-medium text-muted">
            {TECH.map((t) => <li key={t}>{t}</li>)}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ impact */
export function Impact() {
  return (
    <section aria-labelledby="impact-title" className="py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-5">
        <SectionHeading id="impact-title" overline="The problem" title="Blindness from diabetes is preventable. Screening is the bottleneck." desc="Diabetic retinopathy is silent until vision is already failing. Most patients are seen in primary care, where there may be a camera but rarely an ophthalmologist." />
        <ul className="mt-10 grid gap-4 sm:grid-cols-3">
          {STATS.map((s) => (
            <li key={s.label} className="rounded-card border border-line bg-surface p-6 shadow-card">
              <p className="text-[40px] font-semibold leading-none tracking-[-0.03em] text-ink">{s.value}<sup className="ml-1 align-super text-caption font-semibold text-teal-700"><span className="sr-only">source </span>{s.source}</sup></p>
              <p className="mt-3 text-body text-muted">{s.label}</p>
            </li>
          ))}
        </ul>
        <ol className="mt-5 space-y-1 text-caption text-subtle">
          {SOURCES.map((s, i) => <li key={i}><sup className="mr-1 font-semibold">{i + 1}</sup>{s}</li>)}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ how it works */
type Step = { n: string; tag: string; icon: LucideIcon; title: string; body: string; visual: React.ReactNode };

function Round({ src, className, children }: { src: string; className?: string; children?: React.ReactNode }) {
  return (
    <span className={cn("relative block aspect-square overflow-hidden rounded-full bg-viewer", className)}>
      <Image src={src} alt="" fill sizes="160px" className="object-cover" />
      {children}
    </span>
  );
}

const STEPS: Step[] = [
  { n: "01", tag: "Capture", icon: Camera, title: "Capture on the ESP32 IR camera", body: "Or a phone fundus adapter, or any file. The patient reference stays on the device and is never sent to the AI service.",
    visual: <Round src="/images/fundus/round/npdr.webp" className="w-28" /> },
  { n: "02", tag: "F5 · Quality gate", icon: Focus, title: "Check the photo before grading", body: "Blur, illumination and field-of-view checks. Ungradable photos are blocked with a retake tip.",
    visual: (
      <span className="flex items-center gap-4">
        <span className="relative"><span className="relative block size-20 overflow-hidden rounded-full bg-viewer opacity-80"><Image src="/samples/sample-blurry-dark.jpg" alt="" fill sizes="80px" className="object-cover" /></span><XCircle className="absolute -right-1 -top-1 size-6 rounded-full bg-surface text-sev-4" aria-hidden /></span>
        <span className="relative"><Round src="/images/fundus/round/npdr.webp" className="w-20" /><CheckCircle2 className="absolute -right-1 -top-1 size-6 rounded-full bg-surface text-sev-0" aria-hidden /></span>
      </span>
    ) },
  { n: "03", tag: "F1 · Grade", icon: Layers, title: "Normalise, then grade", body: "Ben Graham preprocessing, then EfficientNet-B0: referable or not (ICDR ≥ 2) plus the 0–4 grade. Target sensitivity ≥ 0.90.",
    visual: <span className="flex items-center gap-3"><Round src="/images/fundus/round/npdr.webp" className="w-20" /><ArrowRight className="size-4 text-subtle" aria-hidden /><Round src="/images/pipeline/ben-graham-npdr.webp" className="w-20" /></span> },
  { n: "04", tag: "F4 · Defer", icon: ShieldQuestion, title: "Measure its own doubt", body: "Monte Carlo dropout and temperature scaling. When passes disagree, it abstains and routes the case to a specialist.",
    visual: <span className="flex flex-col items-center gap-2"><Round src="/images/fundus/round/uncertain.webp" className="w-20" /><DeferBadge label="Deferred · 41%" /></span> },
  { n: "05", tag: "F2 · F7 · Explain", icon: Eye, title: "Show where it looked, and why", body: "Grad-CAM++ highlights the lesions behind the grade. SHAP turns biomarker effects into plain sentences.",
    visual: <Round src="/images/fundus/round/npdr.webp" className="w-28"><Image src="/images/fundus/round/npdr-heatmap.webp" alt="" fill sizes="112px" className="object-cover opacity-90 mix-blend-screen" /></Round> },
  { n: "06", tag: "F3 · F6 · F8 · Refer", icon: Send, title: "Fuse, simulate, refer", body: "Late fusion with HbA1c, BP, lipids and kidney markers, a what-if for better control, and a referral letter in three languages.",
    visual: (
      <span className="w-full max-w-[220px] rounded-lg border border-line bg-surface p-3 text-left text-caption shadow-sm">
        <span className="flex items-center justify-between"><span className="font-semibold text-ink">Referral letter</span><span lang="hi" className="rounded bg-surface-2 px-1.5 text-muted">हिन्दी</span></span>
        <span lang="hi" className="mt-1.5 block leading-relaxed text-muted">कृपया 4 हफ्ते के अंदर नेत्र रोग विशेषज्ञ से जाँच करें।</span>
      </span>
    ) },
];

export function HowItWorks() {
  return (
    <section id="how" aria-labelledby="how-title" className="border-y border-line bg-surface py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-5">
        <SectionHeading id="how-title" overline="How it works" title="From photo to referral in under a minute." desc="Six steps, each one a safeguard. Every step maps to a feature in the technical blueprint." />
        <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.n} className="flex flex-col overflow-hidden rounded-card border border-line bg-surface shadow-card">
              <div className="grid h-40 place-items-center border-b border-line bg-paper">{s.visual}</div>
              <div className="p-5">
                <div className="flex items-center gap-2 text-caption">
                  <span className="font-mono text-subtle">{s.n}</span>
                  <span className="rounded-full bg-teal-50 px-2 py-0.5 font-medium text-teal-800">{s.tag}</span>
                </div>
                <h3 className="mt-3 flex items-center gap-2 text-section text-ink"><s.icon className="size-4 text-teal-700" aria-hidden /> {s.title}</h3>
                <p className="mt-1.5 text-body text-muted">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ roadmap */
export function Roadmap() {
  return (
    <section id="roadmap" aria-labelledby="roadmap-title" className="border-t border-line bg-surface py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-5">
        <SectionHeading id="roadmap-title" overline="Roadmap" title="Built in the open, shipped in stages." desc="Feature numbers match the project's living feature list." />
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {ROADMAP.map((c, i) => (
            <div key={c.phase} className={cn("rounded-card border bg-surface p-6", i === 0 ? "border-teal-200 shadow-card" : "border-line")}>
              <div className="flex items-center gap-2">
                <span className={cn("rounded-full px-2 py-0.5 text-caption font-semibold", i === 0 ? "bg-primary text-white" : "bg-surface-2 text-muted")}>{c.phase}</span>
                <h3 className="text-section text-ink">{c.title}</h3>
              </div>
              <ul className="mt-4 space-y-2">
                {c.items.map((it) => (
                  <li key={it} className="flex items-start gap-2 text-body text-muted">
                    {i === 0 ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-teal-700" aria-hidden /> : <span className="mt-2 size-1.5 shrink-0 rounded-full bg-line-strong" aria-hidden />}
                    {it}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ faq */
export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="py-20 sm:py-24">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 lg:grid-cols-[1fr_1.6fr]">
        <SectionHeading id="faq-title" overline="FAQ" title="Questions clinicians ask first." />
        <Accordion type="single" collapsible className="border-t border-line">
          {FAQ.map((f, i) => <AccordionItem key={i} value={`q${i}`} q={f.q}>{f.a}</AccordionItem>)}
        </Accordion>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ cta */
export function Cta() {
  return (
    <section className="pb-20 sm:pb-24">
      <div className="mx-auto max-w-6xl px-5">
        <div className="grid items-center gap-8 overflow-hidden rounded-card border border-line bg-surface p-8 shadow-card sm:p-10 md:grid-cols-[1.4fr_1fr]">
          <div>
            <h2 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink">Bring a specialist-grade first read to every clinic.</h2>
            <p className="mt-3 max-w-lg text-[16px] text-muted">Try the full flow, from capture to referral letter, on demo images. Everything runs in the browser.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild size="lg"><Link href="/screen">Start a screening <ArrowRight /></Link></Button>
              <Button asChild size="lg" variant="ghost"><a href="#how">How it works</a></Button>
            </div>
          </div>
          <div className="relative mx-auto aspect-square w-full max-w-[240px] overflow-hidden rounded-full bg-viewer">
            <Image src="/images/fundus/round/normal-hd.webp" alt="Healthy retina, fundus photograph" fill sizes="240px" className="object-cover" />
          </div>
        </div>
      </div>
    </section>
  );
}

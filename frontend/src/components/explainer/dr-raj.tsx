"use client";
/* "Talk to Dr Raj": a Tavus AI video avatar that explains a screening result to the patient.
   The browser never sees the Tavus key. With a backend (NEXT_PUBLIC_API_BASE) the FastAPI
   service holds the key (/api/explainer/*); without one, this app's own /api/tavus routes do. */
import * as React from "react";
import { Captions, Clock, Info, Lock, Mic, PhoneOff, Settings2, Stethoscope, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/feedback";
import { EXPLAINER_LANGUAGES, factLines, factsFromRecord, type ExplainerLanguage } from "@/lib/explainer";
import { API_BASE } from "@/lib/api";
import type { ScreeningRecord } from "@/lib/types";
import { cn } from "@/lib/utils";

type Phase = { k: "intro" } | { k: "connecting" } | { k: "live"; id: string; url: string } | { k: "unconfigured" } | { k: "error"; msg: string };

const ROUTES = API_BASE
  ? { status: `${API_BASE.replace(/\/$/, "")}/api/explainer/status`, conversations: `${API_BASE.replace(/\/$/, "")}/api/explainer/conversations` }
  : { status: "/api/tavus/conversations", conversations: "/api/tavus/conversations" };

/** Error text from either the FastAPI service ({detail}) or the built-in route ({message}). */
const errorMessage = (data: { message?: string; detail?: { message?: string } | unknown[] }) =>
  data.message ?? (Array.isArray(data.detail) ? "The result could not be sent to Dr Raj." : data.detail?.message);

let configuredCache: boolean | null = null;
async function isConfigured() {
  if (configuredCache !== null) return configuredCache;
  try {
    const r = await fetch(ROUTES.status, { cache: "no-store" });
    configuredCache = r.ok && (await r.json()).configured === true;
  } catch { configuredCache = false; }
  return configuredCache;
}
const endCall = (id: string, beacon = false) => {
  const url = `${ROUTES.conversations}/${encodeURIComponent(id)}/end`;
  if (beacon && navigator.sendBeacon) navigator.sendBeacon(url);
  else void fetch(url, { method: "POST", keepalive: true }).catch(() => {});
};

export function DrRajAvatar({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <span className={cn("relative grid shrink-0 place-items-center rounded-full bg-primary text-white", size === "lg" ? "size-16" : "size-11")} aria-hidden>
      <Stethoscope className={size === "lg" ? "size-8" : "size-5"} />
      <span className="absolute -bottom-1 -right-1 rounded-full border-2 border-surface bg-on-fill px-1.5 text-[10px] font-bold leading-4">AI</span>
    </span>
  );
}

/** Result page: calm card that opens the explainer. */
export function DrRajCard({ rec }: { rec: ScreeningRecord }) {
  const [open, setOpen] = React.useState(false);
  return (
    <Card className="flex items-center gap-4 p-4">
      <DrRajAvatar />
      <div className="min-w-0 flex-1">
        <h2 className="text-section text-ink">Explain it to the patient</h2>
        <p className="text-caption text-muted">Dr Raj, an AI video explainer, talks the patient through this result in English, <span lang="hi">हिन्दी</span> or <span lang="mr">मराठी</span>.</p>
      </div>
      <Button variant="secondary" onClick={() => setOpen(true)}><Video /> Talk to Dr Raj</Button>
      <DrRajDialog rec={rec} open={open} onOpenChange={setOpen} />
    </Card>
  );
}

/** Report page toolbar button. */
export function DrRajButton({ rec, language }: { rec: ScreeningRecord; language?: ExplainerLanguage }) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}><Video /> Talk to Dr Raj</Button>
      <DrRajDialog rec={rec} open={open} onOpenChange={setOpen} initialLanguage={language} />
    </>
  );
}

export function DrRajDialog({ rec, open, onOpenChange, initialLanguage = "en" }: { rec: ScreeningRecord; open: boolean; onOpenChange: (o: boolean) => void; initialLanguage?: ExplainerLanguage }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* Body mounts on open: fresh state every time. */}
      {open && <DrRajBody rec={rec} onOpenChange={onOpenChange} initialLanguage={initialLanguage} />}
    </Dialog>
  );
}

function DrRajBody({ rec, onOpenChange, initialLanguage }: { rec: ScreeningRecord; onOpenChange: (o: boolean) => void; initialLanguage: ExplainerLanguage }) {
  const facts = React.useMemo(() => factsFromRecord(rec), [rec]);
  const [lang, setLang] = React.useState<ExplainerLanguage>(initialLanguage);
  const [phase, setPhase] = React.useState<Phase>({ k: "intro" });
  const liveId = phase.k === "live" ? phase.id : null;

  // End the Tavus call when the dialog closes or the page is left mid-call.
  React.useEffect(() => {
    if (!liveId) return;
    const onHide = () => endCall(liveId, true);
    window.addEventListener("pagehide", onHide);
    return () => { window.removeEventListener("pagehide", onHide); endCall(liveId); };
  }, [liveId]);

  const start = async () => {
    setPhase({ k: "connecting" });
    if (!(await isConfigured())) { setPhase({ k: "unconfigured" }); return; }
    try {
      const res = await fetch(ROUTES.conversations, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ facts, language: lang }) });
      const data = await res.json().catch(() => ({}));
      if (res.status === 503) { setPhase({ k: "unconfigured" }); return; }
      if (!res.ok || !data.conversation_url) { setPhase({ k: "error", msg: errorMessage(data) ?? "Could not start the conversation." }); return; }
      setPhase({ k: "live", id: data.conversation_id, url: data.conversation_url });
    } catch {
      setPhase({ k: "error", msg: "Network error. Check the internet connection and try again." });
    }
  };

  return (
    <DialogContent className="top-[6vh] max-w-3xl" onInteractOutside={(e) => phase.k === "live" && e.preventDefault()}>
      <div className="flex items-center gap-3 border-b border-line px-5 py-4">
        <DrRajAvatar />
        <div className="min-w-0 flex-1">
          <DialogTitle className="text-section text-ink">Talk to Dr Raj <span className="ml-1 rounded-full bg-surface-2 px-2 py-0.5 align-middle text-caption font-medium text-muted">AI explainer</span></DialogTitle>
          <DialogDescription className="text-caption text-subtle">An AI video avatar, not a doctor. Screening aid, not a diagnosis.</DialogDescription>
        </div>
      </div>

      <div className="max-h-[78vh] overflow-y-auto p-5">
        {phase.k === "intro" && (
          <div className="space-y-5">
            <ul className="grid gap-3 sm:grid-cols-3">
              {[
                { icon: Info, t: "Explains this result in simple words and answers questions. Never changes the recommendation." },
                { icon: Mic, t: "Uses this device's camera and microphone during the call." },
                { icon: Clock, t: "Short call, up to 5 minutes. Captions are on." },
              ].map((x) => (
                <li key={x.t} className="flex gap-2.5 rounded-xl border border-line bg-paper p-3 text-caption text-muted"><x.icon className="mt-0.5 size-4 shrink-0 text-teal-700" aria-hidden />{x.t}</li>
              ))}
            </ul>

            <div>
              <div className="mb-2 text-label font-medium text-muted">Language</div>
              <Segmented label="Conversation language" value={lang} onChange={setLang} options={EXPLAINER_LANGUAGES.map((l) => ({ value: l.value, label: <span lang={l.value}>{l.label}</span>, ariaLabel: l.aria }))} />
            </div>

            <section aria-labelledby="drraj-shared" className="rounded-xl border border-line p-4">
              <h3 id="drraj-shared" className="flex items-center gap-2 text-label font-semibold text-ink"><Lock className="size-4 text-teal-700" aria-hidden /> What Dr Raj will be told</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-caption text-muted">
                {factLines(facts).map((l) => <li key={l}>{l}</li>)}
              </ul>
              <p className="mt-3 text-caption text-subtle">Not shared: name, patient reference, screening ID or the eye photo. The call runs on Tavus (third party). Hindi and Marathi replies come from the AI and are not clinician-checked.</p>
            </section>

            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button onClick={start}><Video /> Start conversation</Button>
            </div>
          </div>
        )}

        {phase.k === "connecting" && (
          <div aria-busy="true">
            <span role="status" className="sr-only">Connecting to Dr Raj</span>
            <Skeleton className="aspect-video w-full rounded-xl" />
            <p className="mt-3 text-center text-body text-muted">Connecting to Dr Raj…</p>
          </div>
        )}

        {phase.k === "live" && (
          <div className="space-y-3">
            <iframe
              src={phase.url}
              title="Video conversation with Dr Raj, AI explainer"
              allow="camera; microphone; autoplay; display-capture; fullscreen"
              className="aspect-video w-full rounded-xl border border-line bg-viewer"
            />
            <div className="flex flex-wrap items-center gap-3">
              <p className="flex flex-1 items-center gap-1.5 text-caption text-subtle"><Captions className="size-4" aria-hidden /> AI-generated video. If you notice sudden vision loss, flashes or a curtain over your vision, go to an eye hospital today.</p>
              <Button variant="secondary" onClick={() => onOpenChange(false)}><PhoneOff /> End conversation</Button>
            </div>
          </div>
        )}

        {phase.k === "unconfigured" && (
          <div className="space-y-4 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-xl bg-surface-2 text-muted" aria-hidden><Settings2 className="size-6" /></span>
            <div>
              <h3 className="text-section text-ink">Dr Raj isn&apos;t set up on this server yet</h3>
              <p className="mx-auto mt-1 max-w-md text-body text-muted">Add a Tavus API key and the Dr Raj PAL ID to the {API_BASE ? "backend (FastAPI) service" : "server"} environment, then restart. The key stays on the server; it is never sent to the browser.</p>
            </div>
            <pre className="mx-auto max-w-md overflow-x-auto rounded-xl border border-line bg-paper p-3 text-left font-mono text-caption text-ink">{`# ${API_BASE ? "backend environment" : "frontend/.env"}
TAVUS_API_KEY=…
TAVUS_PAL_ID=…    # your Dr Raj PAL`}</pre>
            <Button variant="secondary" onClick={() => onOpenChange(false)}>Close</Button>
          </div>
        )}

        {phase.k === "error" && (
          <div role="alert" className="space-y-4 text-center">
            <p className="mx-auto max-w-md text-body text-ink">{phase.msg}</p>
            <div className="flex justify-center gap-2">
              <Button variant="ghost" onClick={() => onOpenChange(false)}>Close</Button>
              <Button variant="secondary" onClick={start}>Try again</Button>
            </div>
          </div>
        )}
      </div>
    </DialogContent>
  );
}

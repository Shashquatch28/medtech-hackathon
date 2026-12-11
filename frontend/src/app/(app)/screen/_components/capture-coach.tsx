"use client";
/* Live capture coach (frontend only).
   Runs the same quality measures as the quality gate on the live feed, 4x a second,
   inside the circular guide (the centre square of the frame), tells the health worker
   what to fix, and captures automatically once the image has been gradable for ~1 s.
   Sources: this device's camera (getUserMedia) or an ESP32-CAM MJPEG stream URL. */
import * as React from "react";
import { Camera, CheckCircle2, Circle, Focus, Link2, Sun, Video, XCircle, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Switch } from "@/components/ui/switch";
import { judgeQuality, measureQuality, type QualityMeasures } from "@/lib/quality";
import type { QualityCheckResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

type Source = "camera" | "esp32";
type Live = { m: QualityMeasures; r: QualityCheckResponse };

const TICK_MS = 250;
const HOLD_TICKS = 4; // ~1 s of consecutive gradable frames
const ANALYSIS = 256; // same scale the quality-gate thresholds were tuned on
const ESP_KEY = "rp.esp32.streamUrl";

const HINT: Record<string, { text: string; icon: LucideIcon }> = {
  blur: { text: "Hold still and refocus on the vessels", icon: Focus },
  low_illumination: { text: "Too dark: switch on the IR light", icon: Sun },
  overexposed: { text: "Too bright: reduce the light or move back", icon: Sun },
  field_of_view: { text: "Centre the retina inside the circle", icon: Circle },
};

export default function CaptureCoach({ onCapture, onCancel }: { onCapture: (f: File) => void; onCancel: () => void }) {
  const [source, setSource] = React.useState<Source>("camera");
  const [espUrl, setEspUrl] = React.useState(() => (typeof window === "undefined" ? "" : localStorage.getItem(ESP_KEY) ?? ""));
  const [streamSrc, setStreamSrc] = React.useState<string | null>(null);
  const [state, setState] = React.useState<"starting" | "live" | "error" | "idle">("idle");
  const [error, setError] = React.useState<string | null>(null);
  const [live, setLive] = React.useState<Live | null>(null);
  const [hold, setHold] = React.useState(0);
  const [auto, setAuto] = React.useState(true);
  const [tainted, setTainted] = React.useState(false);
  // ESP32: try a CORS request first (needed to read pixels); if that fails, retry plain
  // to tell "unreachable" apart from "reachable but CORS not enabled".
  const [cors, setCors] = React.useState(true);

  const videoRef = React.useRef<HTMLVideoElement>(null);
  const imgRef = React.useRef<HTMLImageElement>(null);
  const mediaRef = React.useRef<MediaStream | null>(null);
  const holdRef = React.useRef(0);
  const doneRef = React.useRef(false);

  const stopCamera = React.useCallback(() => {
    mediaRef.current?.getTracks().forEach((t) => t.stop());
    mediaRef.current = null;
  }, []);

  // Start the device camera when that source is selected.
  React.useEffect(() => {
    if (source !== "camera") return;
    let cancelled = false;
    (async () => {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        setState("error");
        setError("The live camera needs HTTPS (or localhost). Use Upload image, or open the app over HTTPS.");
        return;
      }
      setState("starting");
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }
        mediaRef.current = stream;
        const v = videoRef.current;
        if (v) { v.srcObject = stream; await v.play().catch(() => {}); }
        setState("live"); setError(null);
      } catch (e) {
        if (cancelled) return;
        setState("error");
        setError((e as DOMException)?.name === "NotAllowedError" ? "Camera permission was denied. Allow camera access in the browser, or use Upload image." : "No camera found on this device. Use Upload image or the ESP32 stream.");
      }
    })();
    return () => { cancelled = true; stopCamera(); };
  }, [source, stopCamera]);

  const frameSource = (): { el: CanvasImageSource; w: number; h: number } | null => {
    if (source === "camera") {
      const v = videoRef.current;
      return v && v.videoWidth ? { el: v, w: v.videoWidth, h: v.videoHeight } : null;
    }
    const i = imgRef.current;
    return i && i.naturalWidth ? { el: i, w: i.naturalWidth, h: i.naturalHeight } : null;
  };

  const capture = React.useCallback(() => {
    const f = frameSource();
    if (!f || doneRef.current) return;
    const side = Math.min(f.w, f.h);
    const out = Math.min(side, 1600);
    const c = document.createElement("canvas");
    c.width = out; c.height = out;
    c.getContext("2d")!.drawImage(f.el, (f.w - side) / 2, (f.h - side) / 2, side, side, 0, 0, out, out);
    try {
      c.toBlob((b) => {
        if (!b) return;
        doneRef.current = true;
        navigator.vibrate?.(40);
        stopCamera();
        const stamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
        onCapture(new File([b], `${source === "esp32" ? "esp32" : "camera"}-capture-${stamp}.jpg`, { type: "image/jpeg" }));
      }, "image/jpeg", 0.92);
    } catch {
      setTainted(true);
    }
  }, [onCapture, source, stopCamera]); // eslint-disable-line react-hooks/exhaustive-deps

  // Analysis loop: centre square → 256 px → quality measures.
  React.useEffect(() => {
    if (state !== "live") return;
    const c = document.createElement("canvas");
    c.width = ANALYSIS; c.height = ANALYSIS;
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    const t = window.setInterval(() => {
      const f = frameSource();
      if (!f || doneRef.current) return;
      const side = Math.min(f.w, f.h);
      ctx.drawImage(f.el, (f.w - side) / 2, (f.h - side) / 2, side, side, 0, 0, ANALYSIS, ANALYSIS);
      let data: Uint8ClampedArray;
      try { data = ctx.getImageData(0, 0, ANALYSIS, ANALYSIS).data; } catch { setTainted(true); return; }
      const m = measureQuality(data, ANALYSIS, ANALYSIS);
      const r = judgeQuality(m);
      holdRef.current = r.gradable ? holdRef.current + 1 : 0;
      setLive({ m, r });
      setHold(holdRef.current);
      if (auto && holdRef.current >= HOLD_TICKS) capture();
    }, TICK_MS);
    return () => window.clearInterval(t);
  }, [state, auto, capture]); // eslint-disable-line react-hooks/exhaustive-deps

  const switchSource = (s: Source) => {
    stopCamera();
    holdRef.current = 0; setHold(0); setLive(null); setTainted(false); setError(null); setCors(true);
    setStreamSrc(null); setState("idle");
    setSource(s);
  };
  const connectEsp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^https?:\/\//.test(espUrl)) { setError("Enter the stream URL, e.g. http://192.168.4.1:81/stream"); return; }
    localStorage.setItem(ESP_KEY, espUrl);
    setError(null); setTainted(false); setCors(true); setState("starting");
    setStreamSrc(`${espUrl}${espUrl.includes("?") ? "&" : "?"}t=${Date.now()}`);
  };

  const ready = !!live?.r.gradable;
  const issue = live && !live.r.gradable ? live.r.issues[0] : null;
  const hint = tainted
    ? { text: "Stream visible, but the browser can't read it (CORS). Enable CORS on the camera.", icon: XCircle }
    : issue ? HINT[issue] ?? { text: "Adjust the camera", icon: Camera }
    : ready ? { text: auto ? "Looks good: hold still…" : "Ready: capture now", icon: CheckCircle2 }
    : { text: "Point the camera at the eye", icon: Camera };
  const progress = Math.min(1, hold / HOLD_TICKS);
  const R = 44, C = 2 * Math.PI * R;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented<Source> label="Camera source" size="sm" value={source} onChange={switchSource}
          options={[{ value: "camera", label: "This device's camera" }, { value: "esp32", label: "ESP32 stream" }]} />
        <label className="flex items-center gap-2 text-label text-muted">Auto-capture <Switch checked={auto} onCheckedChange={setAuto} aria-label="Capture automatically when the image is gradable" /></label>
      </div>

      {source === "esp32" && (
        <form onSubmit={connectEsp} className="flex flex-wrap gap-2">
          <div className="relative min-w-56 flex-1">
            <Link2 className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-subtle" aria-hidden />
            <Input type="url" value={espUrl} onChange={(e) => setEspUrl(e.target.value)} placeholder="http://192.168.4.1:81/stream" aria-label="ESP32 camera stream URL" className="pl-8 font-mono text-caption" />
          </div>
          <Button type="submit" variant="secondary">Connect</Button>
        </form>
      )}

      <div className="relative mx-auto aspect-square w-full max-w-[420px] overflow-hidden rounded-xl bg-viewer">
        {source === "camera" ? (
          <video ref={videoRef} playsInline muted className="absolute inset-0 size-full object-cover" aria-label="Live camera view" />
        ) : streamSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={`${streamSrc}-${cors}`} ref={imgRef} src={streamSrc} crossOrigin={cors ? "anonymous" : undefined} alt="Live ESP32 camera stream"
            className={cn("absolute inset-0 size-full object-cover", state !== "live" && "opacity-0")}
            onLoad={() => { setState("live"); if (!cors) setTainted(true); }}
            onError={() => {
              if (cors) { setCors(false); return; }
              setState("error"); setError("Can't reach the ESP32 stream. Check the URL and that this device is on the camera's Wi-Fi.");
            }} />
        ) : null}

        {/* aiming guide: the analysed region */}
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 size-full" aria-hidden>
          <circle cx="50" cy="50" r={R} fill="none" stroke={ready ? "var(--color-sev-0)" : "white"} strokeOpacity={ready ? 1 : 0.75} strokeWidth="0.8" strokeDasharray={ready ? undefined : "2 2"} />
          {ready && auto && (
            <circle cx="50" cy="50" r={R} fill="none" stroke="var(--color-sev-0)" strokeWidth="2.2" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - progress)} transform="rotate(-90 50 50)" style={{ transition: "stroke-dashoffset 250ms linear" }} />
          )}
        </svg>

        {state === "live" && (
          <div className="absolute inset-x-3 top-3 flex justify-center">
            <span className={cn("inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-label font-semibold shadow-sm", ready ? "text-sev-0-fg" : "text-ink")}>
              <hint.icon className="size-4" aria-hidden /> {hint.text}
            </span>
          </div>
        )}
        {state === "starting" && <div className="absolute inset-0 grid place-items-center text-label text-viewer-text">Starting camera…</div>}
        {state === "idle" && source === "esp32" && <div className="absolute inset-0 grid place-items-center px-8 text-center text-label text-viewer-text/80">Enter the ESP32-CAM stream URL and connect. Keep this device on the camera&apos;s Wi-Fi.</div>}
        {state === "error" && error && (
          <div role="alert" className="absolute inset-0 grid place-items-center p-6">
            <p className="max-w-xs rounded-xl bg-surface p-4 text-center text-body text-ink shadow-overlay"><XCircle className="mx-auto mb-2 size-6 text-sev-4" aria-hidden />{error}</p>
          </div>
        )}
        <span aria-live="polite" className="sr-only">{state === "live" ? hint.text : ""}</span>
      </div>

      <Meters live={live} />

      {source === "esp32" && error && state !== "error" && <p role="alert" className="text-caption text-sev-4-fg">{error}</p>}
      <p className="text-caption text-subtle">
        Only the circle is analysed and captured. {tainted ? <>The camera stream is reachable, but its firmware must send <code className="font-mono">Access-Control-Allow-Origin: *</code> on <code className="font-mono">/stream</code> before the browser can check or capture frames.</> : source === "esp32" ? "If the app runs on HTTPS, browsers block http:// camera streams; open it over http on the same network, or serve the camera over HTTPS." : "On phones the live camera needs HTTPS; otherwise use Use phone camera."}
      </p>

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="ghost" onClick={() => { stopCamera(); onCancel(); }}>Cancel</Button>
        <Button variant="secondary" onClick={capture} disabled={state !== "live" || tainted}><Video /> Capture now</Button>
      </div>
    </div>
  );
}

function Meters({ live }: { live: Live | null }) {
  const m = live?.m;
  const rows = [
    { k: "blur", label: "Focus", v: m ? Math.min(1, m.lapVar / 60) : 0, icon: Focus },
    { k: "light", label: "Light", v: m ? Math.max(0, 1 - Math.abs(m.bright - 120) / 120) : 0, icon: Sun },
    { k: "field_of_view", label: "Field", v: m ? Math.min(1, m.fov / 0.7) : 0, icon: Circle },
  ];
  const failed = (k: string) => !!live && (k === "light" ? live.r.issues.some((i) => i === "low_illumination" || i === "overexposed") : live.r.issues.includes(k));
  return (
    <div className="grid grid-cols-3 gap-2">
      {rows.map((r) => {
        const bad = failed(r.k);
        return (
          <div key={r.k} className="rounded-lg border border-line bg-surface px-2.5 py-2">
            <div className={cn("flex items-center gap-1.5 text-caption font-medium", bad ? "text-sev-4-fg" : "text-muted")}>
              {live ? (bad ? <XCircle className="size-3.5" aria-hidden /> : <CheckCircle2 className="size-3.5 text-success" aria-hidden />) : <r.icon className="size-3.5" aria-hidden />}
              {r.label} <span className="sr-only">{live ? (bad ? "needs fixing" : "OK") : ""}</span>
            </div>
            <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-surface-3" aria-hidden>
              <div className="h-full rounded-full bg-primary transition-[width] duration-200" style={{ width: `${Math.round(r.v * 100)}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

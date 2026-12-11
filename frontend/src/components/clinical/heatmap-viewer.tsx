"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import { TransformWrapper, TransformComponent, useControls } from "react-zoom-pan-pinch";
// Loaded only when the user turns on "Compare original".
const ReactCompareSlider = dynamic(() => import("react-compare-slider").then((m) => m.ReactCompareSlider), {
  ssr: false,
  loading: () => <div className="aspect-[3/2] w-full animate-pulse bg-viewer" />,
});
import { ZoomIn, ZoomOut, Maximize, Layers, SplitSquareHorizontal } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { asImageSrc } from "@/lib/clinical";
import { findPeaks, inContainBox, type PeakResult } from "@/lib/heatmap-peaks";
import { cn } from "@/lib/utils";

/** The one motion effect allowed in clinical screens: a slow sweep while an image is analysed. */
export function ScanSweep({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden", className)}>
      <div className="h-2/5 w-full animate-scan bg-gradient-to-b from-transparent via-teal-300/25 to-transparent">
        <div className="relative top-1/2 h-px bg-teal-200/70" />
      </div>
    </div>
  );
}

/**
 * Fills its (relative) parent. Static files go through next/image (resized, WebP/AVIF);
 * captures stored on the device are data URLs and render as-is.
 */
export function FundusImage({ src, alt = "", sizes, className, priority, draggable }: { src: string; alt?: string; sizes: string; className?: string; priority?: boolean; draggable?: boolean }) {
  if (src.startsWith("/"))
    return <Image src={src} alt={alt} fill sizes={sizes} className={className} draggable={draggable} preload={priority} fetchPriority={priority ? "high" : undefined} loading={priority ? "eager" : undefined} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={cn("absolute inset-0 size-full", className)} draggable={draggable} decoding="async" loading={priority ? "eager" : "lazy"} />;
}

/** Small fundus thumbnail with an optional heatmap tint (dashboard rows, review list). */
export function FundusThumb({ src, heatmap, alt = "", className, size = 48 }: { src: string; heatmap?: string; alt?: string; className?: string; size?: number }) {
  return (
    <span className={cn("relative block shrink-0 overflow-hidden rounded-lg bg-viewer", className)}>
      <FundusImage src={src} alt={alt} sizes={`${size}px`} className="object-cover" />
      {heatmap && <FundusImage src={asImageSrc(heatmap)} sizes={`${size}px`} className="object-cover opacity-45 mix-blend-screen" />}
    </span>
  );
}

const ctrl = "grid size-8 place-items-center rounded-lg bg-viewer-surface/90 text-viewer-text ring-1 ring-viewer-line transition-colors hover:bg-viewer-line active:bg-viewer focus-visible:outline-teal-300";

function ZoomControls() {
  const { zoomIn, zoomOut, resetTransform } = useControls();
  return (
    <div className="absolute right-3 top-3 z-10 flex flex-col gap-1.5">
      <button type="button" className={ctrl} onClick={() => zoomIn()} aria-label="Zoom in"><ZoomIn className="size-4" /></button>
      <button type="button" className={ctrl} onClick={() => zoomOut()} aria-label="Zoom out"><ZoomOut className="size-4" /></button>
      <button type="button" className={ctrl} onClick={() => resetTransform()} aria-label="Reset zoom"><Maximize className="size-4" /></button>
    </div>
  );
}

/** Feature 2: Grad-CAM heatmap over the original, with on/off + opacity, zoom/pan and a split compare.
 *  The only dark surface in the app (reading-room viewer). */
export function HeatmapViewer({ image, heatmap, analysing = false, markPeaks = false }: { image: string; heatmap: string; analysing?: boolean; markPeaks?: boolean }) {
  const [show, setShow] = useState(true);
  const [opacity, setOpacity] = useState(60);
  const [split, setSplit] = useState(false);
  const [showPeaks, setShowPeaks] = useState(true);
  const [peakRes, setPeakRes] = useState<PeakResult | null>(null);
  const hm = asImageSrc(heatmap);

  // Attention peaks are found in the browser from the heatmap image (no lesion coordinates in §5).
  useEffect(() => {
    if (!markPeaks) return;
    let live = true;
    findPeaks(hm).then((r) => live && setPeakRes(r));
    return () => { live = false; };
  }, [hm, markPeaks]);
  const peaks = markPeaks && peakRes ? peakRes.peaks : [];
  const peaksOn = showPeaks && peaks.length > 0 && !split && !analysing;

  const stack = (withHeat: boolean) => (
    <div className="relative aspect-[3/2] w-full bg-viewer">
      <FundusImage src={image} alt="Fundus photograph" sizes="(max-width: 1024px) 100vw, 720px" className="object-contain" draggable={false} priority />
      {withHeat && (
        <div className="absolute inset-0 mix-blend-screen transition-opacity duration-200" style={{ opacity: opacity / 100 }}>
          <FundusImage src={hm} alt="Grad-CAM heatmap overlay" sizes="(max-width: 1024px) 100vw, 720px" className="object-contain" draggable={false} />
        </div>
      )}
      {withHeat && peaksOn && peakRes && peaks.map((p, i) => {
        const pos = inContainBox(p, peakRes.aspect);
        return (
          <span key={i} aria-hidden className="pointer-events-none absolute grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#fff] text-[11px] font-bold text-on-fill shadow-[0_0_0_2px_rgb(11_31_51/0.75),0_2px_6px_rgb(0_0_0/0.5)]" style={{ left: `${pos.left}%`, top: `${pos.top}%` }}>
            {i + 1}
          </span>
        );
      })}
    </div>
  );

  return (
    <figure className="break-avoid overflow-hidden rounded-card border border-viewer-line bg-viewer text-viewer-text" aria-label="Retina image viewer">
      <div className="relative">
        {split ? (
          <ReactCompareSlider itemOne={stack(false)} itemTwo={stack(true)} />
        ) : (
          <TransformWrapper minScale={1} maxScale={6} wheel={{ step: 0.15 }}>
            <ZoomControls />
            <TransformComponent wrapperStyle={{ width: "100%" }} contentStyle={{ width: "100%" }}>
              {stack(show && !analysing)}
            </TransformComponent>
          </TransformWrapper>
        )}
        {analysing && <ScanSweep />}
        <div className="pointer-events-none absolute bottom-3 left-3 space-y-1 rounded-lg bg-black/60 px-2 py-1 text-caption">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-14 rounded-full" style={{ background: "linear-gradient(90deg,#0080ff,#00ffc0,#ffe000,#ff3000)" }} aria-hidden />
            <span>Low → high model attention</span>
          </div>
          {peaksOn && <div className="flex items-center gap-1.5"><span className="grid size-4 place-items-center rounded-full bg-[#fff] text-[9px] font-bold text-on-fill" aria-hidden>1</span> Strongest attention peaks, not lesion labels</div>}
        </div>
        {peaks.length > 0 && <span className="sr-only">{peaks.length} attention peaks marked on the image, strongest first.</span>}
      </div>
      <figcaption className="no-print flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-viewer-line bg-viewer-surface px-4 py-2.5 text-caption">
        <label className="flex items-center gap-2 font-medium">
          <Layers className="size-4 text-teal-300" aria-hidden /> Grad-CAM
          <Switch checked={show} onCheckedChange={setShow} disabled={split} aria-label="Show Grad-CAM heatmap" />
        </label>
        <div className={cn("flex min-w-48 flex-1 items-center gap-3 transition-opacity", !show && !split && "opacity-45")}>
          <span className="text-viewer-text/75">Opacity</span>
          <Slider value={[opacity]} min={0} max={100} step={5} onValueChange={([v]) => setOpacity(v)} disabled={!show && !split} className="max-w-56" aria-label="Heatmap opacity" />
          <span className="w-9 text-right">{opacity}%</span>
        </div>
        {peaks.length > 0 && (
          <label className="flex items-center gap-2 font-medium">
            Peaks
            <Switch checked={showPeaks} onCheckedChange={setShowPeaks} disabled={split} aria-label="Show numbered attention peaks" />
          </label>
        )}
        <button type="button" onClick={() => setSplit((s) => !s)} aria-pressed={split}
          className={cn("inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 font-medium ring-1 ring-viewer-line transition-colors hover:bg-viewer-line focus-visible:outline-teal-300", split && "bg-primary-hover ring-teal-700 hover:bg-primary")}>
          <SplitSquareHorizontal className="size-4" aria-hidden /> {split ? "Exit compare" : "Compare original"}
        </button>
      </figcaption>
    </figure>
  );
}

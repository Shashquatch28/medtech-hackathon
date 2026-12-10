"use client";
import { useState } from "react";
import { TransformWrapper, TransformComponent, useControls } from "react-zoom-pan-pinch";
import { ReactCompareSlider } from "react-compare-slider";
import { ZoomIn, ZoomOut, Maximize, Layers, SplitSquareHorizontal } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { asImageSrc } from "@/lib/clinical";
import { cn } from "@/lib/utils";

function ZoomControls() {
  const { zoomIn, zoomOut, resetTransform } = useControls();
  const b = "grid size-8 place-items-center rounded-md bg-viewer-surface/90 text-viewer-text ring-1 ring-viewer-line hover:bg-viewer-line cursor-pointer";
  return (
    <div className="absolute right-3 top-3 z-10 flex flex-col gap-1.5">
      <button className={b} onClick={() => zoomIn()} aria-label="Zoom in"><ZoomIn className="size-4" /></button>
      <button className={b} onClick={() => zoomOut()} aria-label="Zoom out"><ZoomOut className="size-4" /></button>
      <button className={b} onClick={() => resetTransform()} aria-label="Reset zoom"><Maximize className="size-4" /></button>
    </div>
  );
}

/** Feature 2: Grad-CAM heatmap over the original, with on/off + opacity, zoom/pan and a split compare. */
export function HeatmapViewer({ image, heatmap, dimmed = false }: { image: string; heatmap: string; dimmed?: boolean }) {
  const [show, setShow] = useState(true);
  const [opacity, setOpacity] = useState(60);
  const [split, setSplit] = useState(false);
  const hm = asImageSrc(heatmap);

  const stack = (withHeat: boolean) => (
    <div className="relative aspect-[3/2] w-full bg-viewer">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image} alt="Fundus photograph" className="absolute inset-0 h-full w-full object-contain" draggable={false} />
      {withHeat && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={hm} alt="Grad-CAM heatmap" className="absolute inset-0 h-full w-full object-contain mix-blend-screen transition-opacity duration-200" style={{ opacity: opacity / 100 }} draggable={false} />
      )}
    </div>
  );

  return (
    <div className={cn("overflow-hidden rounded-lg border border-viewer-line bg-viewer text-viewer-text", dimmed && "opacity-90")}>
      <div className="relative">
        {split ? (
          <ReactCompareSlider itemOne={stack(false)} itemTwo={stack(true)} />
        ) : (
          <TransformWrapper minScale={1} maxScale={6} wheel={{ step: 0.15 }}>
            <ZoomControls />
            <TransformComponent wrapperStyle={{ width: "100%" }} contentStyle={{ width: "100%" }}>
              {stack(show)}
            </TransformComponent>
          </TransformWrapper>
        )}
        <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 rounded-md bg-black/55 px-2 py-1 text-[11px]">
          <span className="h-2 w-16 rounded-full" style={{ background: "linear-gradient(90deg,#0080ff,#00ffc0,#ffe000,#ff3000)" }} />
          <span>low → high model attention</span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-viewer-line bg-viewer-surface px-4 py-3 text-xs">
        <label className="flex items-center gap-2 font-semibold"><Layers className="size-4 text-teal-500" /> Grad-CAM
          <Switch checked={show} onCheckedChange={setShow} disabled={split} aria-label="Show heatmap" />
        </label>
        <div className={cn("flex min-w-48 flex-1 items-center gap-3", (!show || split) && !split && "opacity-40")}>
          <span className="text-viewer-text/70">Opacity</span>
          <Slider value={[opacity]} min={0} max={100} step={5} onValueChange={([v]) => setOpacity(v)} disabled={!show && !split} className="max-w-56" aria-label="Heatmap opacity" />
          <span className="w-9 text-right num">{opacity}%</span>
        </div>
        <button onClick={() => setSplit((s) => !s)} className={cn("inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-semibold ring-1 ring-viewer-line hover:bg-viewer-line cursor-pointer", split && "bg-teal-700 ring-teal-600")}>
          <SplitSquareHorizontal className="size-4" /> {split ? "Exit compare" : "Compare original"}
        </button>
      </div>
    </div>
  );
}

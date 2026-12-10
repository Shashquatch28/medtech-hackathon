"use client";
import * as React from "react";
import Image from "next/image";
import { Layers } from "lucide-react";
import { cn } from "@/lib/utils";

const REST = { x: 49, y: 48 }; // strongest hotspot of the demo heatmap

/**
 * The landing page's single effect (a "lens" reveal in the style of Aceternity's Lens):
 * the Grad-CAM heatmap shows only inside a circle that follows the pointer and rests on
 * the main lesion. A toggle reveals the full heatmap for keyboard and touch users.
 */
export function GradCamLens({ className }: { className?: string }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [w, setW] = React.useState(400);
  const [pos, setPos] = React.useState(REST);
  const [tracking, setTracking] = React.useState(false);
  const [full, setFull] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType === "touch") return;
    const r = ref.current!.getBoundingClientRect();
    setTracking(true);
    setPos({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
  };
  const onLeave = () => { setTracking(false); setPos(REST); };

  const r = w * 0.22;
  const mask = full ? "none" : `radial-gradient(circle ${r}px at ${pos.x}% ${pos.y}%, #000 ${r * 0.9}px, transparent ${r}px)`;
  const ease = tracking ? "none" : "all 250ms cubic-bezier(0.2, 0.8, 0.2, 1)";

  return (
    <div className={cn("relative", className)}>
      <div
        ref={ref}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        className="relative aspect-square w-full cursor-crosshair overflow-hidden rounded-full bg-viewer"
        role="img"
        aria-label="Demo fundus photograph with a Grad-CAM heatmap showing where the model looked (placeholder output)"
      >
        <Image src="/images/fundus/round/npdr.webp" alt="" fill sizes="(max-width: 1024px) 80vw, 420px" className="object-cover" preload />
        <div className="absolute inset-0" style={{ WebkitMaskImage: mask, maskImage: mask, transition: ease }}>
          <Image src="/images/fundus/round/npdr-heatmap.webp" alt="" fill sizes="420px" className="object-cover mix-blend-screen" />
        </div>
        {!full && (
          <span aria-hidden className="pointer-events-none absolute rounded-full ring-2 ring-white/90" style={{ width: r * 2, height: r * 2, left: `calc(${pos.x}% - ${r}px)`, top: `calc(${pos.y}% - ${r}px)`, transition: ease }} />
        )}
        <span aria-hidden className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_0_40px_8px_rgb(0_0_0/0.4)]" />
      </div>
      <button
        type="button"
        onClick={() => setFull((f) => !f)}
        aria-pressed={full}
        className="absolute bottom-2 right-2 inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 text-caption font-medium text-ink shadow-sm transition-colors hover:bg-surface-2 active:bg-surface-3"
      >
        <Layers className="size-3.5 text-teal-700" aria-hidden /> {full ? "Lens view" : "Show full heatmap"}
      </button>
    </div>
  );
}

"use client";
import * as React from "react";
import Image from "next/image";
import { Layers } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The landing page's single effect (a "lens" reveal in the style of Aceternity's Lens):
 * the Grad-CAM heatmap shows only inside a circle that follows the pointer and rests on
 * the main lesion. A toggle reveals the full heatmap for keyboard and touch users.
 * Movement writes CSS variables through a ref and is batched per frame, so React never
 * re-renders while the pointer moves (see .lens in globals.css).
 */
export function GradCamLens({ className }: { className?: string }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const frame = React.useRef(0);
  const [full, setFull] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => el.style.setProperty("--lens-r", `${Math.round(e.contentRect.width * 0.22)}px`));
    ro.observe(el);
    return () => { ro.disconnect(); cancelAnimationFrame(frame.current); };
  }, []);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.dataset.tracking = "true";
      el.style.setProperty("--lens-x", `${x}%`);
      el.style.setProperty("--lens-y", `${y}%`);
    });
  };
  const onLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    cancelAnimationFrame(frame.current);
    el.dataset.tracking = "false";
    el.style.removeProperty("--lens-x");
    el.style.removeProperty("--lens-y");
  };

  return (
    <div className={cn("relative", className)}>
      <div
        ref={ref}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        className="lens relative aspect-square w-full cursor-crosshair overflow-hidden rounded-full bg-viewer"
        role="img"
        aria-label="Demo fundus photograph with a Grad-CAM heatmap showing where the model looked (placeholder output)"
      >
        <Image src="/images/fundus/round/npdr.webp" alt="" fill sizes="(max-width: 1024px) 80vw, 380px" className="object-cover" preload />
        <div className={cn("absolute inset-0", !full && "lens-heat")}>
          <Image src="/images/fundus/round/npdr-heatmap.webp" alt="" fill sizes="(max-width: 1024px) 80vw, 380px" className="object-cover mix-blend-screen" />
        </div>
        {!full && <span aria-hidden className="lens-ring pointer-events-none absolute rounded-full ring-2 ring-[#fff]/90" />}
        <span aria-hidden className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_0_40px_8px_rgb(0_0_0/0.4)]" />
      </div>
      <button
        type="button"
        onClick={() => setFull((f) => !f)}
        aria-pressed={full}
        className="absolute bottom-2 right-2 inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-caption font-medium text-ink shadow-sm transition-colors hover:bg-surface-2 active:bg-surface-3"
      >
        <Layers className="size-3.5 text-teal-700" aria-hidden /> {full ? "Lens view" : "Show full heatmap"}
      </button>
    </div>
  );
}

import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-card border border-line/80 bg-surface shadow-card", className)} {...p} />;
}
export function CardHeader({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex items-start justify-between gap-3 px-5 pt-5 pb-3", className)} {...p} />;
}
export function CardTitle({ className, ...p }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn("text-[15px] font-semibold tracking-tight text-ink", className)} {...p} />;
}
export function CardDescription({ className, ...p }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("mt-0.5 text-xs text-subtle", className)} {...p} />;
}
export function CardContent({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("px-5 pb-5", className)} {...p} />;
}

/** Small uppercase label used above grouped content. */
export function Eyebrow({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle", className)} {...p} />;
}

/** Card header with an icon tile: the standard heading for app panels. */
export function PanelTitle({ icon: Icon, title, desc, tone = "teal", children }: { icon: React.ElementType; title: React.ReactNode; desc?: React.ReactNode; tone?: "teal" | "ai" | "amber" | "ink"; children?: React.ReactNode }) {
  const tones = {
    teal: "bg-teal-50 text-teal-700 ring-teal-100",
    ai: "bg-ai/10 text-ai ring-ai/15",
    amber: "bg-defer-bg text-defer-fg ring-sev-2/20",
    ink: "bg-ink text-white ring-ink",
  };
  return (
    <CardHeader>
      <div className="flex min-w-0 items-start gap-3">
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg ring-1 ring-inset", tones[tone])}>
          <Icon className="size-[18px]" />
        </span>
        <div className="min-w-0">
          <CardTitle>{title}</CardTitle>
          {desc && <CardDescription>{desc}</CardDescription>}
        </div>
      </div>
      {children}
    </CardHeader>
  );
}

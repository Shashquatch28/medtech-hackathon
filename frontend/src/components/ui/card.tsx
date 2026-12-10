import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-card border border-line bg-surface shadow-card", className)} {...p} />;
}
export function CardHeader({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-wrap items-start justify-between gap-3 px-5 pb-3 pt-4", className)} {...p} />;
}
export function CardTitle({ className, as: Tag = "h2", ...p }: React.HTMLAttributes<HTMLHeadingElement> & { as?: "h2" | "h3" }) {
  return <Tag className={cn("text-section text-ink", className)} {...p} />;
}
export function CardDescription({ className, ...p }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("mt-0.5 text-caption text-subtle", className)} {...p} />;
}
export function CardContent({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("px-5 pb-5", className)} {...p} />;
}

/** Small uppercase overline above grouped content. */
export function Overline({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("text-overline uppercase text-subtle", className)} {...p} />;
}

/** Card header with an icon tile: the standard heading for app panels. */
export function PanelTitle({ icon: Icon, title, desc, tone = "teal", children }: { icon: React.ElementType; title: React.ReactNode; desc?: React.ReactNode; tone?: "teal" | "neutral" | "defer"; children?: React.ReactNode }) {
  const tones = {
    teal: "bg-teal-50 text-teal-700",
    neutral: "bg-surface-2 text-muted",
    defer: "bg-defer-bg text-defer-fg",
  };
  return (
    <CardHeader>
      <div className="flex min-w-0 flex-1 basis-56 items-start gap-3">
        <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", tones[tone])} aria-hidden>
          <Icon className="size-4" />
        </span>
        <div className="min-w-0">
          <CardTitle>{title}</CardTitle>
          {desc && <CardDescription>{desc}</CardDescription>}
        </div>
      </div>
      {children && <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>}
    </CardHeader>
  );
}

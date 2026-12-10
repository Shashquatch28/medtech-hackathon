import * as React from "react";
import { cn } from "@/lib/utils";

/** Shimmering placeholder block. Use instead of a lone spinner. */
export function Skeleton({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden className={cn("skeleton", className)} {...p} />;
}

/** Several lines of placeholder text. */
export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn("space-y-2", className)} aria-hidden>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className="h-3" style={{ width: i === lines - 1 ? "62%" : `${92 - (i % 3) * 6}%` }} />
      ))}
    </div>
  );
}

/** Screen-reader announcement for a loading region. */
export function LoadingLabel({ children = "Loading" }: { children?: React.ReactNode }) {
  return <span role="status" className="sr-only">{children}</span>;
}

/** Empty state: icon, what it means, and the next thing to do. */
export function EmptyState({ icon: Icon, title, desc, action, tone = "neutral", className }: { icon: React.ElementType; title: React.ReactNode; desc?: React.ReactNode; action?: React.ReactNode; tone?: "neutral" | "success"; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-14 text-center", className)}>
      <span className={cn("grid size-12 place-items-center rounded-xl", tone === "success" ? "bg-sev-0-bg text-sev-0-fg" : "bg-surface-2 text-muted")} aria-hidden>
        <Icon className="size-6" />
      </span>
      <h2 className="mt-4 text-section text-ink">{title}</h2>
      {desc && <p className="mt-1 max-w-sm text-body text-muted">{desc}</p>}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

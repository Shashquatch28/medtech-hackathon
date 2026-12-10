import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold", {
  variants: {
    tone: {
      neutral: "bg-surface-2 text-muted",
      outline: "border border-line-strong bg-white text-muted",
      teal: "bg-teal-50 text-teal-700",
      ai: "bg-ai/10 text-ai",
      s0: "bg-sev-0-bg text-sev-0-fg",
      s1: "bg-sev-1-bg text-sev-1-fg",
      s2: "bg-sev-2-bg text-sev-2-fg",
      s3: "bg-sev-3-bg text-sev-3-fg",
      s4: "bg-sev-4-bg text-sev-4-fg",
      ug: "bg-sev-ug-bg text-sev-ug-fg",
      dme: "bg-sev-dme-bg text-sev-dme-fg",
      defer: "bg-defer text-white",
      dark: "bg-white/10 text-white ring-1 ring-inset ring-white/15",
    },
  },
  defaultVariants: { tone: "neutral" },
});

export function Badge({ className, tone, ...p }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...p} />;
}

/** Pulsing status dot (live / attention). */
export function LiveDot({ className, color = "var(--color-teal-500)" }: { className?: string; color?: string }) {
  return (
    <span className={cn("relative inline-flex size-2", className)} aria-hidden>
      <span className="absolute inset-0 animate-pulse-ring rounded-full" style={{ background: color }} />
      <span className="relative size-2 rounded-full" style={{ background: color }} />
    </span>
  );
}

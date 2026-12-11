import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-caption font-medium [&_svg]:size-3 [&_svg]:shrink-0", {
  variants: {
    tone: {
      neutral: "bg-surface-2 text-muted",
      outline: "border border-line-strong bg-surface text-muted",
      teal: "bg-teal-50 text-teal-800",
      s0: "bg-sev-0-bg text-sev-0-fg",
      s1: "bg-sev-1-bg text-sev-1-fg",
      s2: "bg-sev-2-bg text-sev-2-fg",
      s3: "bg-sev-3-bg text-sev-3-fg",
      s4: "bg-sev-4-bg text-sev-4-fg",
      ug: "bg-sev-ug-bg text-sev-ug-fg",
      dme: "bg-sev-dme-bg text-sev-dme-fg",
      defer: "bg-defer text-white",
      "defer-soft": "bg-defer-bg text-defer-fg",
    },
  },
  defaultVariants: { tone: "neutral" },
});

export function Badge({ className, tone, ...p }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...p} />;
}

/** Static status dot (no animation in clinical screens). */
export function StatusDot({ className, color = "var(--color-teal-600)" }: { className?: string; color?: string }) {
  return <span aria-hidden className={cn("inline-block size-1.5 shrink-0 rounded-full", className)} style={{ background: color }} />;
}

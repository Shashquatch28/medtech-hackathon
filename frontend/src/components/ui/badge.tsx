import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", {
  variants: {
    tone: {
      neutral: "bg-surface-2 text-muted",
      teal: "bg-teal-50 text-teal-700",
      ai: "bg-ai/10 text-ai",
      s0: "bg-sev-0-bg text-sev-0-fg",
      s1: "bg-sev-1-bg text-sev-1-fg",
      s2: "bg-sev-2-bg text-sev-2-fg",
      s3: "bg-sev-3-bg text-sev-3-fg",
      s4: "bg-sev-4-bg text-sev-4-fg",
      ug: "bg-sev-ug-bg text-sev-ug-fg",
      dme: "bg-sev-dme-bg text-sev-dme-fg",
      dark: "bg-white/10 text-white",
    },
  },
  defaultVariants: { tone: "neutral" },
});

export function Badge({ className, tone, ...p }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...p} />;
}

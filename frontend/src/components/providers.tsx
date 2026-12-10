"use client";
import { LucideProvider } from "lucide-react";
import { TooltipProvider } from "@/components/ui/tooltip";

/** App-wide providers: one icon stroke width (matches --icon-stroke) and tooltips. */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LucideProvider strokeWidth={1.75}>
      <TooltipProvider delayDuration={300}>{children}</TooltipProvider>
    </LucideProvider>
  );
}

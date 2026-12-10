"use client";
import * as React from "react";
import { Tooltip as T } from "radix-ui";
import { cn } from "@/lib/utils";

export const TooltipProvider = T.Provider;

/** Light tooltip. The app is wrapped once in <TooltipProvider> (components/providers.tsx). */
export function Tooltip({ content, children, side = "top", className }: { content: React.ReactNode; children: React.ReactNode; side?: "top" | "right" | "bottom" | "left"; className?: string }) {
  return (
    <T.Root>
      <T.Trigger asChild>{children}</T.Trigger>
      <T.Portal>
        <T.Content side={side} sideOffset={6} className={cn("z-[60] max-w-64 rounded-lg border border-line bg-white px-2.5 py-1.5 text-caption text-ink shadow-overlay data-[state=delayed-open]:animate-fade-in", className)}>
          {content}
        </T.Content>
      </T.Portal>
    </T.Root>
  );
}

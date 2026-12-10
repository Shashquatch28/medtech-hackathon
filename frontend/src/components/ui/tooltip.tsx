"use client";
import * as React from "react";
import { Tooltip as T } from "radix-ui";
import { cn } from "@/lib/utils";

export const TooltipProvider = T.Provider;

/** Small dark tooltip. Wrap the app once in <TooltipProvider delayDuration={200}>. */
export function Tooltip({ content, children, side = "top", className }: { content: React.ReactNode; children: React.ReactNode; side?: "top" | "right" | "bottom" | "left"; className?: string }) {
  return (
    <T.Root>
      <T.Trigger asChild>{children}</T.Trigger>
      <T.Portal>
        <T.Content side={side} sideOffset={6} className={cn("z-[60] max-w-64 rounded-md bg-ink px-2.5 py-1.5 text-xs font-medium text-white shadow-lg data-[state=delayed-open]:animate-[fade-in_120ms_ease-out]", className)}>
          {content}
          <T.Arrow className="fill-ink" />
        </T.Content>
      </T.Portal>
    </T.Root>
  );
}

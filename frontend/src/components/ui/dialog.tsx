"use client";
import * as React from "react";
import { Dialog as D } from "radix-ui";
import { cn } from "@/lib/utils";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;
export const DialogTitle = D.Title;
export const DialogDescription = D.Description;

export function DialogContent({ className, children, overlayClassName, ...p }: React.ComponentProps<typeof D.Content> & { overlayClassName?: string }) {
  return (
    <D.Portal>
      <D.Overlay className={cn("fixed inset-0 z-50 bg-ink-950/50 backdrop-blur-[3px] data-[state=open]:animate-[fade-in_160ms_ease-out]", overlayClassName)} />
      <D.Content
        className={cn(
          "fixed left-1/2 top-[12vh] z-50 w-[calc(100vw-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-xl border border-line bg-white shadow-[0_32px_80px_-16px_rgb(6_18_31/0.45)] outline-none data-[state=open]:animate-[dialog-in_200ms_var(--ease-clinical)]",
          className,
        )}
        {...p}
      >
        {children}
      </D.Content>
    </D.Portal>
  );
}

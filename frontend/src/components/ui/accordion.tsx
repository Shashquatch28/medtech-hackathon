"use client";
import * as React from "react";
import { Accordion as A } from "radix-ui";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export const Accordion = A.Root;

export function AccordionItem({ q, children, value, className }: { q: React.ReactNode; children: React.ReactNode; value: string; className?: string }) {
  return (
    <A.Item value={value} className={cn("group border-b border-line", className)}>
      <A.Header>
        <A.Trigger className="flex w-full items-center justify-between gap-6 py-5 text-left text-base font-semibold tracking-tight text-ink transition-colors hover:text-teal-700 sm:text-lg">
          {q}
          <span className="grid size-8 shrink-0 place-items-center rounded-full border border-line-strong text-muted transition-transform duration-300 group-data-[state=open]:rotate-45 group-data-[state=open]:border-teal-600 group-data-[state=open]:text-teal-700">
            <Plus className="size-4" />
          </span>
        </A.Trigger>
      </A.Header>
      <A.Content className="overflow-hidden data-[state=closed]:animate-[accordion-up_220ms_var(--ease-clinical)] data-[state=open]:animate-[accordion-down_260ms_var(--ease-clinical)]">
        <div className="max-w-3xl pb-6 text-[15px] leading-relaxed text-muted">{children}</div>
      </A.Content>
    </A.Item>
  );
}

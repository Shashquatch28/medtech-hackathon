import * as React from "react";
import { cn } from "@/lib/utils";

export const inputClass =
  "h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-body text-ink shadow-xs transition-colors placeholder:text-subtle hover:border-subtle/50 focus:border-teal-600 focus:outline-2 focus:outline-teal-600 focus:-outline-offset-1 disabled:bg-surface-2 disabled:text-subtle";

export function Input({ className, ...p }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(inputClass, className)} {...p} />;
}

export function Textarea({ className, ...p }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(inputClass, "h-auto min-h-20 py-2", className)} {...p} />;
}

export function Select({ className, children, ...p }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(inputClass, "appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%2364748b%22 stroke-width=%222%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[right_0.75rem_center] bg-no-repeat pr-9", className)} {...p}>
      {children}
    </select>
  );
}

/** Label + control + optional hint, with the label tied to the control. */
export function Field({ label, hint, unit, children, className }: { label: React.ReactNode; hint?: React.ReactNode; unit?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 flex items-baseline justify-between gap-2 text-label text-muted">
        {label}
        {unit && <span className="text-caption text-subtle">{unit}</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-caption text-subtle">{hint}</span>}
    </label>
  );
}

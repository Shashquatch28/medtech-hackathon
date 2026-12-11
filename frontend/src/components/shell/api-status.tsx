"use client";
import { FlaskConical, Server } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

/** Mock / Live pill. Mock mode must always be obvious: every number is placeholder data. */
export function ApiStatusPill({ compact = false, className }: { compact?: boolean; className?: string }) {
  const mock = api.mode === "mock";
  return (
    <Tooltip content={mock ? "Responses come from src/mocks: placeholder data, not model output. Set NEXT_PUBLIC_API_BASE to use the FastAPI service." : "Connected to the FastAPI service."}>
      <span
        tabIndex={0}
        className={cn(
          "inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-caption font-medium",
          mock ? "border border-dashed border-line-strong bg-surface text-muted" : "border border-teal-200 bg-teal-50 text-teal-800",
          className,
        )}
      >
        {mock ? <FlaskConical className="size-3.5" aria-hidden /> : <Server className="size-3.5" aria-hidden />}
        {compact ? (mock ? "Mock" : "Live") : mock ? "Mock API · placeholder data" : "Live API"}
      </span>
    </Tooltip>
  );
}

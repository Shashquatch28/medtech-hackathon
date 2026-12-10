"use client";
import { FlaskConical, Server } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { LiveDot } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

/** Mock / Live pill. Mock mode must always be obvious: every number is a placeholder. */
export function ApiStatusPill({ compact = false, className }: { compact?: boolean; className?: string }) {
  const mock = api.mode === "mock";
  return (
    <Tooltip content={mock ? "Responses come from src/mocks. Set NEXT_PUBLIC_API_BASE to use the FastAPI service." : "Connected to the FastAPI service."}>
      <span
        className={cn(
          "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold",
          mock ? "border border-dashed border-sev-2/50 bg-defer-tint text-defer-fg" : "bg-teal-50 text-teal-800 ring-1 ring-inset ring-teal-200",
          className,
        )}
      >
        {mock ? <FlaskConical className="size-3.5" /> : <Server className="size-3.5" />}
        {compact ? (mock ? "Mock" : "Live") : mock ? "Mock API · placeholder data" : "Live API"}
        {!mock && <LiveDot className="ml-0.5" />}
      </span>
    </Tooltip>
  );
}

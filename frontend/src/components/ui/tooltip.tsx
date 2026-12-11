import * as React from "react";
import { cn } from "@/lib/utils";

const SIDE = {
  top: "bottom-full left-1/2 mb-1.5 -translate-x-1/2",
  bottom: "top-full right-0 mt-1.5",
  left: "right-full top-1/2 mr-1.5 -translate-y-1/2",
  right: "left-full top-1/2 ml-1.5 -translate-y-1/2",
} as const;

/**
 * Lightweight CSS tooltip: shows on hover and keyboard focus, wired with aria-describedby.
 * No positioning engine, so it costs nothing on page load.
 */
export function Tooltip({ content, children, side = "bottom", className, wrapperClassName, wrapperStyle }: { content: React.ReactNode; children: React.ReactElement<{ "aria-describedby"?: string }>; side?: keyof typeof SIDE; className?: string; wrapperClassName?: string; wrapperStyle?: React.CSSProperties }) {
  const id = React.useId();
  return (
    <span className={cn("group/tip relative inline-flex", wrapperClassName)} style={wrapperStyle}>
      {React.cloneElement(children, { "aria-describedby": id })}
      <span
        role="tooltip"
        id={id}
        className={cn(
          // display:none (not visibility:hidden) so a hidden bubble never widens the page on phones.
          "pointer-events-none absolute z-[60] hidden w-max max-w-64 animate-fade-in rounded-lg border border-line bg-surface px-2.5 py-1.5 text-caption text-ink shadow-overlay group-focus-within/tip:block group-hover/tip:block",
          SIDE[side],
          className,
        )}
      >
        {content}
      </span>
    </span>
  );
}

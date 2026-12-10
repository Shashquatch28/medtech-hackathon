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
export function Tooltip({ content, children, side = "bottom", className }: { content: React.ReactNode; children: React.ReactElement<{ "aria-describedby"?: string }>; side?: keyof typeof SIDE; className?: string }) {
  const id = React.useId();
  return (
    <span className="group/tip relative inline-flex">
      {React.cloneElement(children, { "aria-describedby": id })}
      <span
        role="tooltip"
        id={id}
        className={cn(
          "pointer-events-none invisible absolute z-[60] w-max max-w-64 rounded-lg border border-line bg-white px-2.5 py-1.5 text-caption text-ink opacity-0 shadow-overlay transition-opacity duration-150 group-focus-within/tip:visible group-focus-within/tip:opacity-100 group-hover/tip:visible group-hover/tip:opacity-100",
          SIDE[side],
          className,
        )}
      >
        {content}
      </span>
    </span>
  );
}

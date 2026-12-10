"use client";
import * as React from "react";
import { Slider as S } from "radix-ui";
import { cn } from "@/lib/utils";

export function Slider({ className, rangeClassName, trackClassName, thumbLabel, ...props }: React.ComponentProps<typeof S.Root> & { rangeClassName?: string; trackClassName?: string; thumbLabel?: string }) {
  return (
    <S.Root className={cn("group relative flex h-6 w-full touch-none select-none items-center data-[disabled]:opacity-50", className)} {...props}>
      <S.Track className={cn("relative h-1.5 grow overflow-hidden rounded-full bg-line", trackClassName)}>
        <S.Range className={cn("absolute h-full rounded-full bg-gradient-to-r from-teal-500 to-teal-700", rangeClassName)} />
      </S.Track>
      <S.Thumb
        aria-label={thumbLabel ?? props["aria-label"] ?? "value"}
        className="block size-5 rounded-full border-2 border-teal-700 bg-white shadow-[0_2px_6px_rgb(11_31_51/0.25)] transition-[transform,box-shadow] hover:scale-110 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-500/25 active:scale-95"
      />
    </S.Root>
  );
}

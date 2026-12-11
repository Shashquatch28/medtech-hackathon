"use client";
import * as React from "react";
import { Slider as S } from "radix-ui";
import { cn } from "@/lib/utils";

export function Slider({ className, thumbLabel, ...props }: React.ComponentProps<typeof S.Root> & { thumbLabel?: string }) {
  return (
    <S.Root className={cn("relative flex h-6 w-full touch-none select-none items-center data-[disabled]:opacity-45", className)} {...props}>
      <S.Track className="relative h-1.5 grow overflow-hidden rounded-full bg-surface-3">
        <S.Range className="absolute h-full rounded-full bg-primary" />
      </S.Track>
      <S.Thumb
        aria-label={thumbLabel ?? props["aria-label"] ?? "value"}
        className="block size-5 rounded-full border-2 border-teal-700 bg-surface shadow-sm transition-[box-shadow,transform] duration-150 hover:shadow-[0_0_0_4px_rgb(15_118_110/0.12)] active:scale-95 pointer-coarse:size-6"
      />
    </S.Root>
  );
}

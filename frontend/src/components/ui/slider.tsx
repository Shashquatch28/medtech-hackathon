"use client";
import * as React from "react";
import { Slider as S } from "radix-ui";
import { cn } from "@/lib/utils";

export function Slider({ className, ...props }: React.ComponentProps<typeof S.Root>) {
  return (
    <S.Root className={cn("relative flex h-6 w-full touch-none select-none items-center", className)} {...props}>
      <S.Track className="relative h-1.5 grow overflow-hidden rounded-full bg-line">
        <S.Range className="absolute h-full bg-teal-600" />
      </S.Track>
      <S.Thumb className="block size-5 rounded-full border-2 border-teal-700 bg-white shadow-card transition-transform hover:scale-110" aria-label="value" />
    </S.Root>
  );
}

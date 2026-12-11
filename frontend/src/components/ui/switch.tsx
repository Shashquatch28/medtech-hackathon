"use client";
import * as React from "react";
import { Switch as S } from "radix-ui";
import { cn } from "@/lib/utils";

export function Switch({ className, ...props }: React.ComponentProps<typeof S.Root>) {
  return (
    <S.Root
      className={cn("peer inline-flex h-6 w-10 shrink-0 items-center rounded-full border-2 border-transparent bg-line-strong transition-colors duration-150 hover:bg-faint data-[state=checked]:bg-primary disabled:opacity-45", className)}
      {...props}
    >
      <S.Thumb className="pointer-events-none block size-5 rounded-full bg-surface shadow-sm transition-transform duration-150 data-[state=checked]:translate-x-4" />
    </S.Root>
  );
}

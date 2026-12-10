"use client";
import { LucideProvider } from "lucide-react";

/** App-wide providers: one icon stroke width (matches --icon-stroke in globals.css). */
export function Providers({ children }: { children: React.ReactNode }) {
  return <LucideProvider strokeWidth={1.75}>{children}</LucideProvider>;
}

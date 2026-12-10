import type { Metadata } from "next";
import { AppShell } from "@/components/shell/app-shell";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s · RetinaProof" },
  robots: { index: false, follow: false },
};

/** Clinical workspace: sidebar shell, command palette, toasts. All data is client-side. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}

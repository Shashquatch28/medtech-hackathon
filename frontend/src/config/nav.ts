import { LayoutDashboard, ScanEye, UserRoundSearch, type LucideIcon } from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  short: string;
  icon: LucideIcon;
  /** single-key shortcut shown in the sidebar and handled by the shell (g + key) */
  key: string;
  match: (path: string) => boolean;
};

export const APP_NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", short: "Home", icon: LayoutDashboard, key: "d", match: (p) => p === "/dashboard" || p.startsWith("/result") },
  { href: "/screen", label: "New screening", short: "Screen", icon: ScanEye, key: "n", match: (p) => p.startsWith("/screen") },
  { href: "/review", label: "Review queue", short: "Review", icon: UserRoundSearch, key: "r", match: (p) => p.startsWith("/review") },
];

export const MARKETING_NAV = [
  { href: "/#how", label: "How it works" },
  { href: "/#features", label: "Features" },
  { href: "/#safety", label: "Safety" },
  { href: "/#roadmap", label: "Roadmap" },
  { href: "/#faq", label: "FAQ" },
];

/** Demo samples (public-domain NEI fundus photos). The mock API picks a scenario from the file name. */
export const SAMPLES = [
  { id: "npdr", file: "sample-npdr.jpg", label: "Referable DR", hint: "Graded, high risk" },
  { id: "uncertain", file: "sample-uncertain.jpg", label: "Uncertain", hint: "Model defers" },
  { id: "clean", file: "sample-clean-retina.jpg", label: "Clean retina", hint: "Biomarker risk" },
  { id: "blurry", file: "sample-blurry-dark.jpg", label: "Blurry + dark", hint: "Blocked by QC" },
] as const;
export type SampleId = (typeof SAMPLES)[number]["id"];

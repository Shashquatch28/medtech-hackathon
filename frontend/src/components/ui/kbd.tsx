import { cn } from "@/lib/utils";

export function Kbd({ children, className, dark }: { children: React.ReactNode; className?: string; dark?: boolean }) {
  return (
    <kbd
      className={cn(
        "inline-grid h-5 min-w-5 place-items-center rounded-[5px] px-1 font-sans text-[11px] font-semibold",
        dark ? "bg-white/10 text-white/70 ring-1 ring-inset ring-white/15" : "bg-white text-subtle shadow-[0_1px_0_var(--color-line-strong)] ring-1 ring-inset ring-line",
        className,
      )}
    >
      {children}
    </kbd>
  );
}

import { cn } from "@/lib/utils";

export function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd className={cn("inline-grid h-5 min-w-5 place-items-center rounded-[5px] border border-line bg-surface px-1 font-sans text-[11px] font-medium text-subtle shadow-[0_1px_0_var(--color-line)]", className)}>
      {children}
    </kbd>
  );
}

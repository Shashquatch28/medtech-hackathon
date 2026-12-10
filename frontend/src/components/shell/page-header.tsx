import { cn } from "@/lib/utils";

/** Page title block: overline, title, description and the view's actions (one primary). */
export function PageHeader({ title, desc, children, eyebrow, className }: { title: React.ReactNode; desc?: React.ReactNode; children?: React.ReactNode; eyebrow?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("mb-6 flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 text-overline uppercase text-teal-700">{eyebrow}</div>}
        <h1 className="text-title text-ink">{title}</h1>
        {desc && <p className="mt-1 max-w-2xl text-body text-muted">{desc}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

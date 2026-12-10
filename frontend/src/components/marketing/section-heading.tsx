import { cn } from "@/lib/utils";

export function SectionHeading({ id, overline, title, desc, center }: { id?: string; overline: string; title: React.ReactNode; desc?: React.ReactNode; center?: boolean }) {
  return (
    <div className={cn("max-w-2xl", center && "mx-auto text-center")}>
      <p className="text-overline uppercase text-teal-700">{overline}</p>
      <h2 id={id} className="mt-3 text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-headline">{title}</h2>
      {desc && <p className="mt-3 text-[16px] leading-relaxed text-muted">{desc}</p>}
    </div>
  );
}

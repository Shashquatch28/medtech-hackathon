import { cn } from "@/lib/utils";

/** Primary mark: an iris ring whose pupil is a check. Works at 16px. */
export function LogoMark({ className, mono = false }: { className?: string; mono?: boolean }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-8", className)} aria-hidden>
      <defs>
        <radialGradient id="lm-iris" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FACC15" />
          <stop offset="45%" stopColor="#E4572E" />
          <stop offset="100%" stopColor="#9A2A12" />
        </radialGradient>
      </defs>
      <circle cx="20" cy="20" r="19" fill={mono ? "currentColor" : "#0B1F33"} />
      <circle cx="20" cy="20" r="12" fill={mono ? "none" : "url(#lm-iris)"} stroke={mono ? "#fff" : "none"} strokeWidth="2" />
      <path d="M14.5 20.5l3.8 3.8 7.2-8" fill="none" stroke={mono ? "#fff" : "#fff"} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ className, dark = false, name = "RetinaProof" }: { className?: string; dark?: boolean; name?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-semibold tracking-tight", dark ? "text-white" : "text-ink", className)}>
      <LogoMark className="size-7" />
      <span className="text-[15px]">{name}</span>
    </span>
  );
}

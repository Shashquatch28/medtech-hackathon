"use client";
/* Minimal toast system: a tiny external store + one <Toaster/> in the app shell.
   toast.success("Saved") from anywhere (no provider needed). */
import { useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Info, TriangleAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Tone = "success" | "info" | "warning";
type Item = { id: number; title: string; desc?: string; tone: Tone };

let items: Item[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function push(tone: Tone, title: string, desc?: string) {
  const id = ++seq;
  items = [...items, { id, title, desc, tone }].slice(-4);
  emit();
  setTimeout(() => dismiss(id), 3800);
}
function dismiss(id: number) {
  items = items.filter((t) => t.id !== id);
  emit();
}

export const toast = {
  success: (t: string, d?: string) => push("success", t, d),
  info: (t: string, d?: string) => push("info", t, d),
  warning: (t: string, d?: string) => push("warning", t, d),
};

const EMPTY: Item[] = [];
const ICON = { success: CheckCircle2, info: Info, warning: TriangleAlert };
const TONE = { success: "text-teal-500", info: "text-sky-400", warning: "text-amber-400" };

export function Toaster() {
  const list = useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => items,
    () => EMPTY,
  );
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-[70] flex flex-col items-center gap-2 px-4 lg:bottom-6 lg:items-end lg:pr-6">
      <AnimatePresence initial={false}>
        {list.map((t) => {
          const Icon = ICON[t.tone];
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
              className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl bg-ink px-4 py-3 text-white shadow-float"
            >
              <Icon className={cn("mt-0.5 size-5 shrink-0", TONE[t.tone])} />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold">{t.title}</div>
                {t.desc && <div className="mt-0.5 text-xs text-white/65">{t.desc}</div>}
              </div>
              <button onClick={() => dismiss(t.id)} className="rounded p-0.5 text-white/50 hover:text-white" aria-label="Dismiss">
                <X className="size-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

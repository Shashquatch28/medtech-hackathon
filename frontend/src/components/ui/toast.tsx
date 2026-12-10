"use client";
/* Minimal toast system: a tiny external store + one <Toaster/> in the app shell.
   toast.success("Saved") from anywhere (no provider needed). */
import { useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Info, X } from "lucide-react";

type Tone = "success" | "info";
type Item = { id: number; title: string; desc?: string; tone: Tone };

let items: Item[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function push(tone: Tone, title: string, desc?: string) {
  const id = ++seq;
  items = [...items, { id, title, desc, tone }].slice(-3);
  emit();
  setTimeout(() => dismiss(id), 4000);
}
function dismiss(id: number) {
  items = items.filter((t) => t.id !== id);
  emit();
}

export const toast = {
  success: (t: string, d?: string) => push("success", t, d),
  info: (t: string, d?: string) => push("info", t, d),
};

const EMPTY: Item[] = [];

export function Toaster() {
  const list = useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => items,
    () => EMPTY,
  );
  return (
    <div aria-live="polite" className="no-print pointer-events-none fixed inset-x-0 bottom-24 z-[70] flex flex-col items-center gap-2 px-4 lg:bottom-6 lg:items-end lg:pr-6">
      <AnimatePresence initial={false}>
        {list.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
            className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-line bg-white px-4 py-3 shadow-overlay"
          >
            {t.tone === "success" ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-teal-700" /> : <Info className="mt-0.5 size-5 shrink-0 text-info" />}
            <div className="min-w-0 flex-1">
              <div className="text-label font-semibold text-ink">{t.title}</div>
              {t.desc && <div className="mt-0.5 text-caption text-muted">{t.desc}</div>}
            </div>
            <button onClick={() => dismiss(t.id)} className="rounded-md p-0.5 text-subtle transition-colors hover:bg-surface-2 hover:text-ink" aria-label="Dismiss notification">
              <X className="size-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

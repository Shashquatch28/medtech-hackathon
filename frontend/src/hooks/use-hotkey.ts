"use client";
import { useEffect, useRef } from "react";

/** True when the event comes from a place where the user is typing. */
export function isTypingTarget(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return el.isContentEditable || tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

/**
 * Global keydown listener. `combo` like "mod+k", "/", "g", "0".
 * Plain keys are ignored while the user is typing; "mod+" combos always fire.
 */
export function useHotkey(combo: string | string[], handler: (e: KeyboardEvent) => void, enabled = true) {
  const ref = useRef(handler);
  useEffect(() => {
    ref.current = handler;
  });
  const combos = Array.isArray(combo) ? combo : [combo];
  const key = combos.join("|");
  useEffect(() => {
    if (!enabled) return;
    const list = key.split("|").map((c) => {
      const parts = c.toLowerCase().split("+");
      return { mod: parts.includes("mod"), shift: parts.includes("shift"), k: parts[parts.length - 1] };
    });
    const onKey = (e: KeyboardEvent) => {
      for (const c of list) {
        const mod = e.metaKey || e.ctrlKey;
        if (c.mod !== mod || c.shift !== e.shiftKey || e.altKey) continue;
        if (e.key.toLowerCase() !== c.k) continue;
        if (!c.mod && isTypingTarget(e.target)) continue;
        ref.current(e);
        return;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [key, enabled]);
}

"use client";
/* Client-side screening store. Plays the role of the blueprint's "keep the last analyze
   response in context so Result sub-pages reuse it", plus a local history for the
   dashboard and review queue. Persisted to localStorage; seeded with placeholder data. */
import { useSyncExternalStore } from "react";
import type { ScreeningRecord } from "./types";
import { seedScreenings } from "@/mocks/seed";

// Sample records belong to mock mode only. Live history is kept under its own key so
// placeholder patients never sit beside real ones.
const LIVE = Boolean(process.env.NEXT_PUBLIC_API_BASE);
const KEY = LIVE ? "rp.screenings.live.v1" : "rp.screenings.v1";
const initial: ScreeningRecord[] = LIVE ? [] : seedScreenings;
let cache: ScreeningRecord[] | null = null;
const listeners = new Set<() => void>();

function load(): ScreeningRecord[] {
  if (cache) return cache;
  if (typeof window === "undefined") return initial;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? (JSON.parse(raw) as ScreeningRecord[]) : initial;
  } catch {
    cache = initial;
  }
  return cache;
}

function save(next: ScreeningRecord[]) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* quota: keep in memory only */
  }
  listeners.forEach((l) => l());
}

export const screeningStore = {
  all: load,
  get: (id: string) => load().find((s) => s.id === id),
  add(rec: ScreeningRecord) {
    save([rec, ...load().filter((s) => s.id !== rec.id)]);
  },
  update(id: string, patch: Partial<ScreeningRecord>) {
    save(load().map((s) => (s.id === id ? { ...s, ...patch } : s)));
  },
  reset() {
    localStorage.removeItem(KEY);
    cache = null;
    listeners.forEach((l) => l());
  },
  nextId() {
    const n = Math.max(0, ...load().map((s) => Number(s.id.replace(/\D/g, "")) || 0)) + 1;
    return `scr_${String(n).padStart(3, "0")}`;
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

const serverSnapshot = () => initial;

export function useScreenings() {
  return useSyncExternalStore(screeningStore.subscribe, load, serverSnapshot);
}
export function useScreening(id: string) {
  const all = useScreenings();
  return all.find((s) => s.id === id);
}

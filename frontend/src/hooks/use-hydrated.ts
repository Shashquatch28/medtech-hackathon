"use client";
import { useSyncExternalStore } from "react";

const noop = () => () => {};

/**
 * false during SSR and the hydration pass, true afterwards.
 * Screening data lives in localStorage, so views show skeletons until this flips
 * instead of flashing seed data or a "not found" state.
 */
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}

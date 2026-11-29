"use client";

import { useSyncExternalStore } from "react";
import { toDateKey } from "./dates";

function subscribe(onChange: () => void) {
  // An installed iPhone app stays alive overnight, so re-check on resume.
  const timer = window.setInterval(onChange, 30_000);
  document.addEventListener("visibilitychange", onChange);
  window.addEventListener("pageshow", onChange);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", onChange);
    window.removeEventListener("pageshow", onChange);
  };
}

/** Today's local date key, or null while prerendering. */
export function useToday(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => toDateKey(new Date()),
    () => null,
  );
}

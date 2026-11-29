"use client";

import { useEffect, useState } from "react";

type Status = "checking" | "ready" | "failed";

/** True once the app itself is saved on this phone and can open with no internet. */
async function isSaved(): Promise<boolean> {
  if (!("serviceWorker" in navigator)) return false;
  const registration = await navigator.serviceWorker.getRegistration();
  return Boolean(registration?.active) && Boolean(await caches.match("/"));
}

export function OfflineStatus() {
  const [status, setStatus] = useState<Status>("checking");

  useEffect(() => {
    let tries = 0;
    let timer: number | undefined;
    let stopped = false;

    const check = async () => {
      const saved = await isSaved().catch(() => false);
      if (stopped) return;
      tries += 1;
      if (saved) return setStatus("ready");
      // Saving takes a few seconds on the first visit.
      if (tries === 15) setStatus("failed");
      timer = window.setTimeout(check, 1000);
    };

    void check();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <p role="status" className="mt-5 text-center text-[15px] text-muted">
      {status === "ready"
        ? "Ready to use without internet"
        : status === "failed"
          ? "Not saved for offline yet. Keep the app open with internet."
          : "Saving the app for offline use…"}
    </p>
  );
}

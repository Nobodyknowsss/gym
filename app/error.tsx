"use client";

import { useEffect } from "react";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-[80dvh] flex-col items-center justify-center gap-3 text-center">
      <h1 className="text-xl font-semibold">Couldn&apos;t open your workouts</h1>
      <p className="max-w-72 text-muted">
        Your saved data was not changed. If you are in Private Browsing, open
        the app normally instead.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-2 min-h-12 rounded-full bg-accent px-6 font-semibold text-on-accent"
      >
        Try again
      </button>
    </main>
  );
}

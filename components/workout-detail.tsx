"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { formatLongDate, weekdayOf } from "@/lib/dates";
import { db, deleteWorkout, setDisplayUnit, setDone } from "@/lib/db";
import { editUrl, go, goBackTo, originUrl, type Origin } from "@/lib/navigation";
import { convertWeight, UNIT_LABEL } from "@/lib/units";
import { BackIcon, CheckIcon } from "./icons";
import { UnitToggle } from "./unit-toggle";

export function WorkoutDetail({
  id,
  date,
  origin,
}: {
  id: number;
  date: string;
  origin: Origin;
}) {
  const back = () => goBackTo(originUrl(origin, weekdayOf(date)));
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const data = useLiveQuery(async () => {
    const [workout, completion] = await Promise.all([
      db.workouts.get(id),
      db.completions.get([id, date]),
    ]);
    return { workout, completion };
  }, [id, date]);

  if (!data) return null;
  const { workout, completion } = data;

  // Already on the way back to the list.
  if (!workout && deleting) return null;

  if (!workout) {
    return (
      <main className="flex min-h-[80dvh] flex-col items-center justify-center gap-4 text-center">
        <p className="text-lg font-semibold">This workout was deleted</p>
        <button
          type="button"
          onClick={back}
          className="min-h-12 rounded-full bg-accent px-6 font-semibold text-on-accent"
        >
          Go back
        </button>
      </main>
    );
  }

  const { sets, reps, weight, unit } = completion ?? workout;
  const done = Boolean(completion);

  const save = (action: Promise<void>) => {
    setError("");
    action.catch(() => setError("That didn’t save. Please try again."));
  };

  async function remove() {
    if (!confirmDelete) return setConfirmDelete(true);
    setError("");
    setDeleting(true);
    try {
      await deleteWorkout(id);
      back();
    } catch (cause) {
      console.error(cause);
      setDeleting(false);
      setError("That didn’t delete. Please try again.");
    }
  }

  return (
    <main className="flex min-h-[calc(100dvh-var(--spacing-safe-t))] flex-col pb-[max(var(--spacing-safe-b),1rem)] md:mx-auto md:max-w-xl">
      <header className="glow glow-header sticky top-safe-t z-10 -mx-(--gutter) flex items-center justify-between px-(--gutter) py-3">
        <button
          type="button"
          aria-label="Back"
          onClick={back}
          className="grid size-11 place-items-center rounded-full border border-white/10 bg-white/10 transition-colors active:bg-white/20"
        >
          <BackIcon />
        </button>
        <button
          type="button"
          onClick={() => go(editUrl(id, date, origin))}
          className="min-h-11 rounded-full border border-white/10 bg-white/10 px-5 font-semibold transition-colors active:bg-white/20"
        >
          Edit
        </button>
      </header>

      <p className="mt-3 text-ink/80">{formatLongDate(date)}</p>
      <h1 className="text-[32px] font-bold leading-tight tracking-tight [overflow-wrap:anywhere]">
        {workout.name}
      </h1>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <Stat label="Sets" value={sets} />
        <Stat label="Reps" value={reps} />
      </div>

      <div className="mt-3 surface rounded-[28px] p-5">
        <div className="flex items-center justify-between">
          <p className="text-muted">Weight</p>
          {weight > 0 && (
            <UnitToggle
              value={workout.displayUnit}
              onChange={(next) => save(setDisplayUnit(id, next))}
            />
          )}
        </div>
        {weight > 0 ? (
          <p className="mt-3 text-5xl font-bold tabular-nums">
            {convertWeight(weight, unit, workout.displayUnit)}
            <span className="ml-2 text-xl font-semibold text-muted">
              {UNIT_LABEL[workout.displayUnit]}
            </span>
          </p>
        ) : (
          <p className="mt-2 text-3xl font-bold">Bodyweight</p>
        )}
      </div>

      <div className="mt-auto pt-8 md:mt-0">
        {error && (
          <p role="alert" className="mb-3 text-center text-danger">
            {error}
          </p>
        )}
        <button
          type="button"
          aria-pressed={done}
          onClick={() => save(setDone(id, date, !done))}
          className={`flex min-h-14 w-full items-center justify-center gap-2 rounded-full border text-lg font-semibold transition-colors duration-200 ${
            done
              ? "border-accent bg-accent/15 text-accent"
              : "border-accent bg-accent text-on-accent"
          }`}
        >
          {done && <CheckIcon strokeWidth={3} />}
          {done ? "Done" : "Mark as done"}
        </button>
        <p className="mt-2 min-h-6 text-center text-muted">
          {done ? "Tap again to undo" : ""}
        </p>
        <button
          type="button"
          disabled={deleting}
          onClick={() => void remove()}
          className={`mt-2 min-h-12 w-full rounded-full border font-semibold transition-colors duration-200 disabled:opacity-60 ${
            confirmDelete
              ? "border-danger bg-danger text-bg"
              : "border-line text-danger"
          }`}
        >
          {confirmDelete ? "Tap again to delete" : "Delete workout"}
        </button>
      </div>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="surface rounded-[28px] p-5">
      <p className="text-muted">{label}</p>
      <p className="mt-1 text-5xl font-bold tabular-nums">{value}</p>
    </div>
  );
}

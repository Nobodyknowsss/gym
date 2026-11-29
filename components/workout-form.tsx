"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useState, type FormEvent } from "react";
import { DAY_NAMES, weekdayOf } from "@/lib/dates";
import {
  addWorkout,
  db,
  deleteWorkout,
  updateWorkout,
  type Unit,
  type WorkoutInput,
} from "@/lib/db";
import { goBackTo, originUrl, workoutUrl, type Origin } from "@/lib/navigation";
import { MinusIcon, PlusIcon } from "./icons";
import { UnitToggle } from "./unit-toggle";

const MAX_SETS = 99;
const MAX_REPS = 999;
const MAX_WEIGHT = 9999;

export function AddWorkout({
  day,
  onCancel,
  onSaved,
}: {
  day: number;
  onCancel: () => void;
  onSaved: (day: number) => void;
}) {
  // Start in whichever unit was used last.
  const last = useLiveQuery(
    async () => (await db.workouts.orderBy("id").last()) ?? null,
  );
  if (last === undefined) return null;

  return (
    <WorkoutForm
      title="Add workout"
      initial={{
        name: "",
        day,
        sets: 3,
        reps: 10,
        weight: 0,
        unit: last?.displayUnit ?? "kg",
      }}
      onCancel={onCancel}
      onSave={async (input) => {
        await addWorkout(input);
        onSaved(input.day);
      }}
    />
  );
}

export function EditWorkout({
  id,
  date,
  origin,
  onMoved,
}: {
  id: number;
  date: string;
  origin: Origin;
  onMoved: (day: number) => void;
}) {
  const data = useLiveQuery(async () => {
    const [workout, completion] = await Promise.all([
      db.workouts.get(id),
      db.completions.get([id, date]),
    ]);
    return { workout, completion };
  }, [id, date]);

  const listUrl = originUrl(origin, weekdayOf(date));
  const detailUrl = workoutUrl(id, date, origin);

  if (!data) return null;
  if (!data.workout) {
    return (
      <main className="flex min-h-[80dvh] flex-col items-center justify-center gap-4 text-center">
        <p className="text-lg font-semibold">This workout was deleted</p>
        <button
          type="button"
          onClick={() => goBackTo(listUrl, 2)}
          className="min-h-12 rounded-full bg-accent px-6 font-semibold text-on-accent"
        >
          Go back
        </button>
      </main>
    );
  }

  // A done day shows the numbers logged that day, so edit those same numbers.
  const { name, day } = data.workout;
  const { sets, reps, weight, unit } = data.completion ?? data.workout;

  return (
    <WorkoutForm
      title="Edit workout"
      initial={{ name, day, sets, reps, weight, unit }}
      onCancel={() => goBackTo(detailUrl)}
      onSave={async (input) => {
        await updateWorkout(id, input, date);
        if (input.day === day) goBackTo(detailUrl);
        else onMoved(input.day);
      }}
      onDelete={async () => {
        await deleteWorkout(id);
        goBackTo(listUrl, 2);
      }}
    />
  );
}

function parseWhole(text: string, max: number): number | null {
  if (!/^\d+$/.test(text.trim())) return null;
  const value = Number(text);
  return value >= 1 && value <= max ? value : null;
}

/** Empty means bodyweight. Accepts "42,5" because some iPhone keyboards only offer a comma. */
function parseWeight(text: string): number | null {
  const normalized = text.trim().replace(",", ".");
  if (normalized === "") return 0;
  if (!/^(\d+\.?\d*|\.\d+)$/.test(normalized)) return null;
  const value = Math.round(Number(normalized) * 100) / 100;
  return value <= MAX_WEIGHT ? value : null;
}

function WorkoutForm({
  title,
  initial,
  onSave,
  onCancel,
  onDelete,
}: {
  title: string;
  initial: WorkoutInput;
  onSave: (input: WorkoutInput) => Promise<void>;
  onCancel: () => void;
  onDelete?: () => Promise<void>;
}) {
  const [name, setName] = useState(initial.name);
  const [day, setDay] = useState(initial.day);
  const [sets, setSets] = useState(String(initial.sets));
  const [reps, setReps] = useState(String(initial.reps));
  const [weight, setWeight] = useState(
    initial.weight === 0 ? "" : String(initial.weight),
  );
  const [unit, setUnit] = useState<Unit>(initial.unit);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function run(action: () => Promise<void>, failure: string) {
    setError("");
    setSaving(true);
    try {
      await action();
    } catch (cause) {
      console.error(cause);
      setError(failure);
      setSaving(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;

    const trimmed = name.trim();
    const parsedSets = parseWhole(sets, MAX_SETS);
    const parsedReps = parseWhole(reps, MAX_REPS);
    const parsedWeight = parseWeight(weight);

    if (!trimmed) return setError("Enter a workout name.");
    if (parsedSets === null) {
      return setError(`Sets must be a whole number from 1 to ${MAX_SETS}.`);
    }
    if (parsedReps === null) {
      return setError(`Reps must be a whole number from 1 to ${MAX_REPS}.`);
    }
    if (parsedWeight === null) {
      return setError(`Weight must be a number up to ${MAX_WEIGHT}.`);
    }

    void run(
      () =>
        onSave({
          name: trimmed,
          day,
          sets: parsedSets,
          reps: parsedReps,
          weight: parsedWeight,
          unit,
        }),
      "That didn’t save. Please try again.",
    );
  }

  return (
    <main className="pb-[max(var(--spacing-safe-b),1.5rem)]">
      <form onSubmit={submit} noValidate autoComplete="off">
        {/* Save sits at the top so the iPhone keyboard never covers it. */}
        <header className="glow glow-header sticky top-safe-t z-10 -mx-4 grid grid-cols-[5rem_1fr_5rem] items-center px-4 py-3">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-11 text-left text-[17px] text-ink/85"
          >
            Cancel
          </button>
          <h1 className="truncate text-center text-[17px] font-semibold">
            {title}
          </h1>
          <button
            type="submit"
            disabled={saving}
            className="min-h-11 justify-self-end rounded-full bg-accent px-5 text-[17px] font-semibold text-on-accent transition-opacity active:opacity-80 disabled:opacity-60"
          >
            Save
          </button>
        </header>

        {error && (
          <p
            role="alert"
            className="mt-2 rounded-2xl bg-danger/15 px-4 py-3 text-danger"
          >
            {error}
          </p>
        )}

        <label htmlFor="name" className="mb-2 mt-4 block text-ink/85">
          Workout name
        </label>
        <input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          placeholder="e.g. Bench press"
          autoCapitalize="words"
          enterKeyHint="done"
          className="h-14 w-full surface rounded-3xl px-4 text-[17px] placeholder:text-muted"
        />

        <fieldset className="mt-5">
          <legend className="mb-2 text-ink/85">Day of the week</legend>
          <div className="grid grid-cols-7 gap-1.5">
            {DAY_NAMES.map((dayName, i) => (
              <button
                key={dayName}
                type="button"
                aria-pressed={day === i}
                aria-label={dayName}
                onClick={() => setDay(i)}
                className={`min-h-14 rounded-full border text-[15px] font-semibold transition-colors duration-200 ${
                  day === i
                    ? "border-white bg-white text-bg"
                    : "border-line bg-card text-ink"
                }`}
              >
                {dayName.slice(0, 3)}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <Stepper
            id="sets"
            label="Sets"
            value={sets}
            max={MAX_SETS}
            onChange={setSets}
          />
          <Stepper
            id="reps"
            label="Reps"
            value={reps}
            max={MAX_REPS}
            onChange={setReps}
          />
        </div>

        <label htmlFor="weight" className="mb-2 mt-5 block text-ink/85">
          Weight
        </label>
        <div className="flex items-center gap-3">
          <input
            id="weight"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            inputMode="decimal"
            maxLength={8}
            placeholder="0"
            aria-describedby="weight-hint"
            className="h-14 min-w-0 flex-1 surface rounded-3xl px-4 text-xl font-semibold tabular-nums placeholder:text-muted"
          />
          <UnitToggle value={unit} onChange={setUnit} />
        </div>
        <p id="weight-hint" className="mt-2 text-[15px] text-muted">
          Leave empty for bodyweight.
        </p>
      </form>

      {onDelete && (
        <button
          type="button"
          disabled={saving}
          onClick={() => {
            if (!confirmDelete) return setConfirmDelete(true);
            void run(onDelete, "That didn’t delete. Please try again.");
          }}
          className={`mt-10 min-h-12 w-full rounded-full border font-semibold transition-colors duration-200 disabled:opacity-60 ${
            confirmDelete
              ? "border-danger bg-danger text-bg"
              : "border-line text-danger"
          }`}
        >
          {confirmDelete ? "Tap again to delete" : "Delete workout"}
        </button>
      )}
    </main>
  );
}

function Stepper({
  id,
  label,
  value,
  max,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  max: number;
  onChange: (value: string) => void;
}) {
  const current = parseWhole(value, max) ?? 0;
  const step = (by: number) =>
    onChange(String(Math.min(max, Math.max(1, current + by))));

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-ink/85">
        {label}
      </label>
      <div className="flex h-14 items-center surface rounded-3xl px-1">
        <button
          type="button"
          aria-label={`Fewer ${label.toLowerCase()}`}
          onClick={() => step(-1)}
          className="grid size-11 shrink-0 place-items-center rounded-xl text-accent active:bg-raised"
        >
          <MinusIcon width={20} height={20} />
        </button>
        <input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={(e) => e.target.select()}
          inputMode="numeric"
          maxLength={String(max).length}
          className="h-11 w-full min-w-0 bg-transparent text-center text-xl font-semibold tabular-nums"
        />
        <button
          type="button"
          aria-label={`More ${label.toLowerCase()}`}
          onClick={() => step(1)}
          className="grid size-11 shrink-0 place-items-center rounded-xl text-accent active:bg-raised"
        >
          <PlusIcon width={20} height={20} />
        </button>
      </div>
    </div>
  );
}

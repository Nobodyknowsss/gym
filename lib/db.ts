import Dexie, { type EntityTable, type Table } from "dexie";

export type Unit = "kg" | "lb";

export interface Workout {
  id: number;
  /** 0 = Monday … 6 = Sunday. The list repeats every week. */
  day: number;
  name: string;
  sets: number;
  reps: number;
  /** As typed, in `unit`. 0 means bodyweight. */
  weight: number;
  unit: Unit;
  /** Unit shown on screen. The stored weight is never converted, so it cannot drift. */
  displayUnit: Unit;
  createdAt: number;
}

/** One workout done on one date, with the numbers as they were that day. */
export interface Completion {
  workoutId: number;
  date: string;
  name: string;
  sets: number;
  reps: number;
  weight: number;
  unit: Unit;
  completedAt: number;
}

export type WorkoutInput = Pick<
  Workout,
  "name" | "day" | "sets" | "reps" | "weight" | "unit"
>;

// Never rename this: a new name opens an empty database and hides saved workouts.
const db = new Dexie("my-gym") as Dexie & {
  workouts: EntityTable<Workout, "id">;
  completions: Table<Completion, [number, string]>;
};

db.version(1).stores({
  workouts: "++id, day",
  completions: "[workoutId+date], date",
});

export { db };

/** Ask the browser not to evict the data when the phone runs low on space. */
function requestPersistence() {
  void navigator.storage?.persist?.().catch(() => undefined);
}

export async function addWorkout(input: WorkoutInput) {
  await db.workouts.add({
    ...input,
    displayUnit: input.unit,
    createdAt: Date.now(),
  });
  requestPersistence();
}

/** Updates the plan, plus the log for `date` if it was already marked done. */
export async function updateWorkout(
  id: number,
  input: WorkoutInput,
  date: string,
) {
  await db.transaction("rw", db.workouts, db.completions, async () => {
    if (!(await db.workouts.get(id))) {
      throw new Error("Workout no longer exists");
    }
    await db.workouts.update(id, { ...input, displayUnit: input.unit });
    const { name, sets, reps, weight, unit } = input;
    await db.completions.update([id, date], { name, sets, reps, weight, unit });
  });
}

/** Removes the workout from the plan. Past completions are kept as history. */
export async function deleteWorkout(id: number) {
  await db.workouts.delete(id);
}

export async function setDisplayUnit(id: number, displayUnit: Unit) {
  await db.workouts.update(id, { displayUnit });
}

export async function setDone(id: number, date: string, done: boolean) {
  await db.transaction("rw", db.workouts, db.completions, async () => {
    if (!done) {
      await db.completions.delete([id, date]);
      return;
    }
    const workout = await db.workouts.get(id);
    if (!workout) throw new Error("Workout no longer exists");
    const { name, sets, reps, weight, unit } = workout;
    await db.completions.put({
      workoutId: id,
      date,
      name,
      sets,
      reps,
      weight,
      unit,
      completedAt: Date.now(),
    });
  });
}

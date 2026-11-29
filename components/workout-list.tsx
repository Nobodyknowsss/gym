import { DAY_NAMES } from "@/lib/dates";
import type { Completion, Workout } from "@/lib/db";
import { formatWeight } from "@/lib/units";
import { CheckIcon, DumbbellIcon, ForwardIcon } from "./icons";

/** The workouts of one day in two columns, or a prompt to add the first one. */
export function WorkoutList({
  day,
  workouts,
  completionOf,
  onOpen,
  onAdd,
}: {
  day: number;
  workouts: Workout[];
  completionOf: (workout: Workout) => Completion | undefined;
  onOpen: (workout: Workout) => void;
  onAdd: () => void;
}) {
  const dayName = DAY_NAMES[day];

  if (workouts.length === 0) {
    return (
      <div className="surface flex flex-col items-center rounded-[28px] px-6 py-5 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-accent/15 text-accent">
          <DumbbellIcon />
        </span>
        <p className="mt-3 text-lg font-semibold">Nothing on {dayName} yet</p>
        <p className="mt-1 text-muted">
          Repeats every {dayName}
        </p>
        <button
          type="button"
          onClick={onAdd}
          className="mt-4 min-h-12 rounded-full bg-accent px-6 font-semibold text-on-accent transition-opacity active:opacity-80"
        >
          Add a workout
        </button>
      </div>
    );
  }

  return (
    <ul className="grid grid-cols-2 gap-3 max-[359px]:gap-2 md:grid-cols-3 lg:grid-cols-4">
      {workouts.map((workout) => (
        <li key={workout.id} className="min-w-0">
          <WorkoutCard
            workout={workout}
            completion={completionOf(workout)}
            onClick={() => onOpen(workout)}
          />
        </li>
      ))}
    </ul>
  );
}

function WorkoutCard({
  workout,
  completion,
  onClick,
}: {
  workout: Workout;
  completion: Completion | undefined;
  onClick: () => void;
}) {
  const { sets, reps, weight, unit } = completion ?? workout;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`surface flex h-full min-h-44 w-full flex-col rounded-[28px] p-4 max-[359px]:p-3 text-left transition-colors duration-200 active:bg-raised ${
        completion ? "!border-accent/50" : ""
      }`}
    >
      <span className="flex w-full items-center justify-between">
        <span className="grid size-11 place-items-center rounded-full bg-accent/15 text-accent">
          <DumbbellIcon />
        </span>
        {completion ? (
          <span className="grid size-8 place-items-center rounded-full bg-accent text-on-accent">
            <CheckIcon width={18} height={18} strokeWidth={3} />
            <span className="sr-only">Done</span>
          </span>
        ) : (
          <span className="grid size-8 place-items-center rounded-full bg-raised text-muted">
            <ForwardIcon width={18} height={18} />
          </span>
        )}
      </span>

      <span className="mt-3 line-clamp-2 text-[17px] font-semibold leading-snug [overflow-wrap:anywhere]">
        {workout.name}
      </span>

      <span className="mt-auto block pt-3">
        <span className="block text-[15px] text-muted">
          {sets} sets × {reps} reps
        </span>
        <span className="mt-2 inline-block max-w-full truncate rounded-full bg-accent/15 px-3 py-1 text-[15px] font-semibold text-accent">
          {formatWeight(weight, unit, workout.displayUnit)}
        </span>
      </span>
    </button>
  );
}

"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { DAY_NAMES, weekdayOf } from "@/lib/dates";
import { db } from "@/lib/db";
import {
  addUrl,
  dayUrl,
  go,
  goBackTo,
  homeUrl,
  menuUrl,
  switchTab,
  weekUrl,
  workoutUrl,
} from "@/lib/navigation";
import { BackIcon, ForwardIcon } from "./icons";
import { TabBar } from "./tab-bar";
import { WorkoutList } from "./workout-list";

const countLabel = (count: number) =>
  count === 0
    ? "No workouts"
    : `${count} ${count === 1 ? "workout" : "workouts"}`;

/** The Week tab: Monday to Sunday, with what is saved on each. */
export function Week({ today }: { today: string }) {
  const workouts = useLiveQuery(() => db.workouts.orderBy("id").toArray());
  const todayIndex = weekdayOf(today);

  return (
    <>
      <main className="pb-[calc(var(--spacing-safe-b)+7rem)] pt-4">
        <p className="text-ink/80">Monday to Sunday</p>
        <h1 className="text-[32px] font-bold leading-tight tracking-tight">
          My Week
        </h1>

        {workouts && (
          <ul className="mt-4 grid grid-cols-2 gap-3 max-[359px]:gap-2 md:grid-cols-3 lg:grid-cols-4">
            {DAY_NAMES.map((name, day) => {
              const list = workouts.filter((w) => w.day === day);
              const isToday = day === todayIndex;
              return (
                // Seven days leave one over, so Sunday fills the last row.
                <li key={name} className="min-w-0 last:col-span-2 md:last:col-span-3 lg:last:col-span-2">
                  <button
                    type="button"
                    onClick={() => go(dayUrl(day))}
                    className={`surface flex h-full min-h-32 w-full flex-col rounded-[28px] p-4 max-[359px]:p-3 text-left transition-colors duration-200 active:bg-raised ${
                      isToday ? "!border-accent/70" : ""
                    }`}
                  >
                    <span className="flex w-full items-center justify-between">
                      <span
                        className={`grid size-10 place-items-center rounded-full text-lg font-bold ${
                          list.length > 0
                            ? "bg-accent text-on-accent"
                            : "bg-raised text-muted"
                        }`}
                        aria-hidden
                      >
                        {list.length}
                      </span>
                      {isToday ? (
                        <span className="rounded-full bg-accent/15 px-2.5 py-1 text-xs font-semibold text-accent">
                          Today
                        </span>
                      ) : (
                        <span className="text-muted">
                          <ForwardIcon width={20} height={20} />
                        </span>
                      )}
                    </span>
                    <span className="mt-3 block text-[17px] font-semibold">
                      {name}
                    </span>
                    <span className="line-clamp-2 text-[15px] leading-snug text-muted [overflow-wrap:anywhere]">
                      {list.length > 0
                        ? list.map((w) => w.name).join(", ")
                        : "No workouts"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </main>

      <TabBar
        active="week"
        addDay={todayIndex}
        onHome={() => switchTab(homeUrl)}
        onWeek={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        onMenu={() => switchTab(menuUrl)}
        onAdd={() => go(addUrl(todayIndex, "week"))}
      />
    </>
  );
}

/** One day opened from the Week tab. `date` is that day in the current week. */
export function Day({ day, date }: { day: number; date: string }) {
  const data = useLiveQuery(async () => {
    const [workouts, completions] = await Promise.all([
      db.workouts.where("day").equals(day).sortBy("id"),
      db.completions.where("date").equals(date).toArray(),
    ]);
    return { workouts, completions };
  }, [day, date]);

  return (
    <>
      <main className="pb-[calc(var(--spacing-safe-b)+7rem)]">
        <header className="glow glow-header sticky top-safe-t z-10 -mx-(--gutter) px-(--gutter) py-3">
          <button
            type="button"
            aria-label="Back to Week"
            onClick={() => goBackTo(weekUrl)}
            className="grid size-11 place-items-center rounded-full border border-white/10 bg-white/10 transition-colors active:bg-white/20"
          >
            <BackIcon />
          </button>
        </header>

        <p className="mt-1 min-h-6 text-ink/80">
          {data ? countLabel(data.workouts.length) : ""}
        </p>
        <h1 className="mb-4 text-[32px] font-bold leading-tight tracking-tight">
          {DAY_NAMES[day]}
        </h1>

        {data && (
          <WorkoutList
            day={day}
            workouts={data.workouts}
            completionOf={(w) =>
              data.completions.find((c) => c.workoutId === w.id)
            }
            onOpen={(w) => go(workoutUrl(w.id, date, "day"))}
            onAdd={() => go(addUrl(day, "day"))}
          />
        )}
      </main>

      <TabBar
        active="week"
        addDay={day}
        onHome={() => goBackTo(homeUrl)}
        onWeek={() => goBackTo(weekUrl)}
        onMenu={() => goBackTo(menuUrl)}
        onAdd={() => go(addUrl(day, "day"))}
      />
    </>
  );
}

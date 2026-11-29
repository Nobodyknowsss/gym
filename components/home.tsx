"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { DAY_NAMES, formatLongDate, fromDateKey, weekdayOf } from "@/lib/dates";
import { db, type Workout } from "@/lib/db";
import {
  addUrl,
  go,
  menuUrl,
  switchTab,
  weekUrl,
  workoutUrl,
} from "@/lib/navigation";
import { CheckIcon } from "./icons";
import { TabBar } from "./tab-bar";
import { WorkoutList } from "./workout-list";

export function Home({
  today,
  week,
  selected,
  onSelect,
}: {
  today: string;
  week: string[];
  selected: string;
  onSelect: (date: string) => void;
}) {
  const data = useLiveQuery(async () => {
    const [workouts, completions] = await Promise.all([
      db.workouts.orderBy("id").toArray(),
      db.completions.where("date").between(week[0], week[6], true, true).toArray(),
    ]);
    return { workouts, completions };
  }, [week[0]]);

  const isToday = selected === today;
  const day = weekdayOf(selected);
  const dayName = DAY_NAMES[day];

  const workoutsOn = (date: string) =>
    data?.workouts.filter((w) => w.day === weekdayOf(date)) ?? [];
  const completionOf = (workout: Workout, date: string) =>
    data?.completions.find(
      (c) => c.workoutId === workout.id && c.date === date,
    );

  const list = workoutsOn(selected);
  const doneCount = list.filter((w) => completionOf(w, selected)).length;

  const weekTotal = data?.workouts.length ?? 0;
  const weekDone = week.reduce(
    (sum, date) =>
      sum + workoutsOn(date).filter((w) => completionOf(w, date)).length,
    0,
  );

  return (
    <>
      <main className="pb-[calc(var(--spacing-safe-b)+7rem)] pt-4">
        <p className="text-ink/80">{formatLongDate(today)}</p>
        <h1 className="text-[32px] font-bold leading-tight tracking-tight">
          Ja Morant
        </h1>

        {/* Stacked on phones, side by side on tablets. */}
        <div className="md:grid md:grid-cols-2 md:items-end md:gap-6">
          <PlanCard
            title={isToday ? "Today" : dayName}
            done={doneCount}
            total={list.length}
            loading={!data}
          />

          <div className="min-w-0">
            <div className="mb-3 mt-6 flex items-baseline justify-between">
              <h2 className="text-xl font-bold">This week</h2>
              <p className="text-muted">
                <span className="font-semibold text-accent">{weekDone}</span>/
                {weekTotal} done
              </p>
            </div>
            <div
              role="group"
              aria-label="Day of the week"
              className="grid grid-cols-7 gap-1.5 max-[359px]:gap-1 md:gap-1 lg:gap-1.5"
            >
              {week.map((date, i) => {
                const planned = workoutsOn(date);
                const allDone =
                  planned.length > 0 && planned.every((w) => completionOf(w, date));
                return (
                  <DayButton
                    key={date}
                    name={DAY_NAMES[i]}
                    date={date}
                    isToday={date === today}
                    selected={date === selected}
                    planned={planned.length}
                    allDone={allDone}
                    onClick={() => onSelect(date)}
                  />
                );
              })}
            </div>
          </div>
        </div>

        <h2 className="mb-3 mt-7 text-xl font-bold">
          {isToday ? "Today’s workouts" : `${dayName}’s workouts`}
        </h2>

        {data && (
          <WorkoutList
            day={day}
            workouts={list}
            completionOf={(w) => completionOf(w, selected)}
            onOpen={(w) => go(workoutUrl(w.id, selected, "home"))}
            onAdd={() => go(addUrl(day, "home"))}
          />
        )}
      </main>

      <TabBar
        active="home"
        addDay={day}
        onHome={() => {
          onSelect(today);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onWeek={() => switchTab(weekUrl)}
        onMenu={() => switchTab(menuUrl)}
        onAdd={() => go(addUrl(day, "home"))}
      />
    </>
  );
}

function PlanCard({
  title,
  done,
  total,
  loading,
}: {
  title: string;
  done: number;
  total: number;
  loading: boolean;
}) {
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  const summary = loading
    ? " "
    : total === 0
      ? "No workouts planned"
      : done === total
        ? "All done. Nice work!"
        : `${done} of ${total} done`;

  const radius = 34;
  const length = 2 * Math.PI * radius;

  return (
    <section
      aria-label="Progress"
      className="mt-4 flex items-center justify-between rounded-[28px] border border-accent/25 bg-gradient-to-br from-plan-from to-plan-to p-5"
    >
      <div>
        <p className="text-[26px] font-bold leading-tight text-white">{title}</p>
        <p className="mt-1 min-h-6 text-ink/85">{summary}</p>
      </div>
      <div className="relative grid size-20 shrink-0 place-items-center">
        <svg
          viewBox="0 0 80 80"
          className="absolute inset-0 -rotate-90"
          aria-hidden
        >
          <circle
            cx="40"
            cy="40"
            r={radius}
            fill="none"
            strokeWidth="8"
            className="stroke-black/40"
          />
          {percent > 0 && (
            <circle
              cx="40"
              cy="40"
              r={radius}
              fill="none"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={length}
              strokeDashoffset={length * (1 - percent / 100)}
              className="stroke-accent transition-[stroke-dashoffset] duration-300"
            />
          )}
        </svg>
        <span className="text-lg font-bold text-white">{percent}%</span>
      </div>
    </section>
  );
}

function DayButton({
  name,
  date,
  isToday,
  selected,
  planned,
  allDone,
  onClick,
}: {
  name: string;
  date: string;
  isToday: boolean;
  selected: boolean;
  planned: number;
  allDone: boolean;
  onClick: () => void;
}) {
  const status =
    planned === 0
      ? "no workouts"
      : allDone
        ? "all done"
        : `${planned} ${planned === 1 ? "workout" : "workouts"}`;

  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={`${name}${isToday ? ", today" : ""}, ${status}`}
      onClick={onClick}
      className={`flex min-h-20 flex-col items-center justify-center rounded-full border transition-colors duration-200 ${
        selected
          ? "border-white bg-white text-bg"
          : isToday
            ? "border-accent/70 bg-card text-accent"
            : "border-line bg-card text-ink"
      }`}
    >
      <span className={`text-xs ${selected ? "text-bg/80" : isToday ? "text-accent" : "text-muted"}`}>
        {name.slice(0, 3)}
      </span>
      <span className="text-lg font-semibold leading-6">
        {fromDateKey(date).getDate()}
      </span>
      <span className="grid h-3.5 place-items-center">
        {allDone ? (
          <CheckIcon
            width={14}
            height={14}
            strokeWidth={3.5}
            className={selected ? "text-accent-deep" : "text-accent"}
          />
        ) : planned > 0 ? (
          <span
            className={`size-1.5 rounded-full ${selected ? "bg-accent-deep" : "bg-accent"}`}
          />
        ) : null}
      </span>
    </button>
  );
}

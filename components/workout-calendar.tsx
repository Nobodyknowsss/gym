"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  addDays,
  DAY_NAMES,
  formatLongDate,
  fromDateKey,
  weekOf,
} from "@/lib/dates";
import { db, type Completion } from "@/lib/db";
import { formatWeight } from "@/lib/units";
import { MenuScreen } from "./menu";

const WEEKS = 53;

/** Darker to brighter with more workouts done that day, like GitHub. */
const LEVELS = [
  "bg-raised",
  "bg-accent/30",
  "bg-accent/55",
  "bg-accent/80",
  "bg-accent",
];

const levelOf = (count: number) =>
  count === 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : count <= 4 ? 3 : 4;

const countLabel = (count: number) =>
  count === 0
    ? "no workouts"
    : `${count} ${count === 1 ? "workout" : "workouts"}`;

/** Reps are planned per set, so 3 sets of 10 count as 30 reps. */
function totalsOf(rows: Completion[]) {
  return rows.reduce(
    (sum, row) => ({
      workouts: sum.workouts + 1,
      sets: sum.sets + row.sets,
      reps: sum.reps + row.sets * row.reps,
    }),
    { workouts: 0, sets: 0, reps: 0 },
  );
}

/** 12,345 in full, then 123K so it always fits. */
const formatTotal = (value: number) =>
  value < 100_000
    ? value.toLocaleString("en-US")
    : new Intl.NumberFormat("en-US", {
        notation: "compact",
        maximumFractionDigits: 1,
      }).format(value);

const plural = (value: number, word: string) =>
  `${value.toLocaleString("en-US")} ${word}${value === 1 ? "" : "s"}`;

export function WorkoutCalendar({ today }: { today: string }) {
  const thisWeek = weekOf(today);
  const start = addDays(thisWeek[0], -7 * (WEEKS - 1));

  const data = useLiveQuery(async () => {
    const rows = await db.completions.toArray();
    const groups = new Map<string, Completion[]>();
    for (const row of rows) {
      if (row.date < start || row.date > today) continue;
      groups.set(row.date, [...(groups.get(row.date) ?? []), row]);
    }
    return { groups, totals: totalsOf(rows) };
  }, [start, today]);
  const byDate = data?.groups;
  const totals = data?.totals ?? totalsOf([]);

  const trained = [...(byDate?.keys() ?? [])];
  const inMonth = trained.filter((d) => d.slice(0, 7) === today.slice(0, 7));
  const inWeek = trained.filter((d) => d >= thisWeek[0]);

  return (
    <MenuScreen
      view="calendar"
      title="Workout calendar"
      subtitle="The days you trained"
      today={today}
    >
      <dl className="grid grid-cols-3 gap-3 max-[359px]:gap-2">
        <Stat label="This week" value={inWeek.length} />
        <Stat label="This month" value={inMonth.length} />
        <Stat label="Past year" value={trained.length} />
      </dl>

      <h2 className="mb-3 mt-6 text-xl font-bold">All-time totals</h2>
      <dl className="grid grid-cols-3 gap-3 max-[359px]:gap-2">
        <Total label="Workouts" value={totals.workouts} />
        <Total label="Sets" value={totals.sets} />
        <Total label="Reps" value={totals.reps} />
      </dl>

      <h2 className="mb-3 mt-6 text-xl font-bold">Past year</h2>
      {byDate && <Grid start={start} today={today} byDate={byDate} />}
    </MenuScreen>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="surface flex flex-col-reverse rounded-3xl p-4 max-[359px]:p-3">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="text-2xl font-bold tabular-nums">
        {value}
        <span className="ml-1 text-[13px] font-semibold text-muted max-[359px]:ml-0 max-[359px]:block">
          {value === 1 ? "day" : "days"}
        </span>
      </dd>
    </div>
  );
}

function Total({ label, value }: { label: string; value: number }) {
  return (
    <div className="surface flex flex-col-reverse rounded-3xl p-4 max-[359px]:p-3">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="text-2xl font-bold tabular-nums max-[389px]:text-xl max-[359px]:text-lg">
        {formatTotal(value)}
      </dd>
    </div>
  );
}

function Grid({
  start,
  today,
  byDate,
}: {
  start: string;
  today: string;
  byDate: Map<string, Completion[]>;
}) {
  const [picked, setPicked] = useState(today);
  const scroller = useRef<HTMLDivElement>(null);
  const selected = picked >= start && picked <= today ? picked : today;

  useEffect(() => {
    // Open on the most recent weeks.
    const box = scroller.current;
    if (box) box.scrollLeft = box.scrollWidth;
  }, []);

  const weeks = Array.from({ length: WEEKS }, (_, week) =>
    DAY_NAMES.map((_, day) => addDays(start, week * 7 + day)),
  );
  const monthOf = (week: string[]) => fromDateKey(week[0]).getMonth();

  function move(event: KeyboardEvent) {
    const step = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[
      event.key
    ];
    if (step === undefined) return;
    event.preventDefault();
    const next = addDays(selected, step);
    if (next < start || next > today) return;
    setPicked(next);
    scroller.current
      ?.querySelector<HTMLButtonElement>(`[data-date="${next}"]`)
      ?.focus();
  }

  const done = byDate.get(selected) ?? [];
  const dayTotals = totalsOf(done);

  return (
    <>
      <section
        aria-label="Past year"
        className="surface rounded-[28px] p-4 max-[359px]:p-3"
      >
        <div className="flex">
          <div
            aria-hidden
            className="grid shrink-0 grid-rows-[20px_repeat(7,24px)] pr-2 text-xs text-muted"
          >
            <span />
            {DAY_NAMES.map((name, i) => (
              <span key={name} className="flex items-center">
                {i % 2 === 0 ? name.slice(0, 3) : ""}
              </span>
            ))}
          </div>

          <div
            ref={scroller}
            className="min-w-0 flex-1 overflow-x-auto overscroll-x-contain"
            onKeyDown={move}
          >
            <div className="grid w-max grid-flow-col grid-rows-[20px_repeat(7,24px)]">
              {weeks.map((week, i) => (
                <div
                  key={week[0]}
                  className="row-span-8 grid w-6 grid-rows-subgrid"
                >
                  <span aria-hidden className="text-xs text-muted">
                    {/* Labeled where the month changes; the last column has no room. */}
                    {i > 0 &&
                      i < WEEKS - 1 &&
                      monthOf(week) !== monthOf(weeks[i - 1]) && (
                        <span className="whitespace-nowrap">
                          {fromDateKey(week[0]).toLocaleDateString("en-US", {
                            month: "short",
                          })}
                        </span>
                      )}
                  </span>
                  {week.map((date) => {
                    if (date > today) return <span key={date} />;
                    const count = byDate.get(date)?.length ?? 0;
                    const isSelected = date === selected;
                    return (
                      <button
                        key={date}
                        type="button"
                        data-date={date}
                        aria-pressed={isSelected}
                        aria-label={`${formatLongDate(date)}, ${countLabel(count)}`}
                        tabIndex={isSelected ? 0 : -1}
                        onClick={() => setPicked(date)}
                        className="grid size-6 place-items-center"
                      >
                        <span
                          className={`size-[18px] rounded-[5px] ${LEVELS[levelOf(count)]} ${
                            isSelected ? "outline-2 outline-white" : ""
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div
          aria-hidden
          className="mt-3 flex items-center justify-end gap-1.5 text-xs text-muted"
        >
          Less
          {LEVELS.map((level) => (
            <span key={level} className={`size-3.5 rounded ${level}`} />
          ))}
          More
        </div>
      </section>

      <section
        aria-live="polite"
        className="surface mt-3 rounded-[28px] p-4"
      >
        <h2 className="text-[17px] font-semibold">
          {formatLongDate(selected)}, {selected.slice(0, 4)}
        </h2>
        {done.length === 0 ? (
          <p className="mt-1 text-muted">No workouts done this day</p>
        ) : (
          <>
            <p className="mt-1 text-[15px] text-accent">
              {plural(dayTotals.workouts, "workout")} ·{" "}
              {plural(dayTotals.sets, "set")} · {plural(dayTotals.reps, "rep")}
            </p>
            <ul className="mt-2 space-y-2">
              {done.map((row) => (
                <li
                  key={row.workoutId}
                  className="flex items-baseline justify-between gap-3"
                >
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    {row.name}
                  </span>
                  <span className="shrink-0 text-[15px] text-muted tabular-nums">
                    {row.sets} × {row.reps} ·{" "}
                    {formatWeight(row.weight, row.unit, row.unit)}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  );
}

"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { isDateKey, weekdayOf, weekOf } from "@/lib/dates";
import { goBackTo, originUrl, parseOrigin } from "@/lib/navigation";
import { useToday } from "@/lib/use-today";
import { Home } from "./home";
import { Day, Week } from "./week";
import { WorkoutDetail } from "./workout-detail";
import { AddWorkout, EditWorkout } from "./workout-form";

function parseDay(value: string | null): number | null {
  return value !== null && /^[0-6]$/.test(value) ? Number(value) : null;
}

export function App() {
  const params = useSearchParams();
  const today = useToday();
  const [picked, setPicked] = useState<string | null>(null);

  const query = params.toString();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [query]);

  if (!today) return null;

  const view = params.get("view");
  const id = Number(params.get("id"));
  const dateParam = params.get("date");
  const date = isDateKey(dateParam) ? dateParam : today;
  const day = parseDay(params.get("day")) ?? weekdayOf(today);
  const origin = parseOrigin(params.get("from"));
  const week = weekOf(today);

  /** Return to the list we came from, showing the day the workout is now on. */
  const showInList = (savedDay: number, steps: number) => {
    if (origin === "home") setPicked(week[savedDay]);
    goBackTo(originUrl(origin, savedDay), steps);
  };

  switch (view) {
    case "add":
      return (
        <AddWorkout
          day={day}
          onCancel={() => goBackTo(originUrl(origin, day))}
          onSaved={(savedDay) => showInList(savedDay, 1)}
        />
      );
    case "edit":
      return (
        <EditWorkout
          key={id}
          id={id}
          date={date}
          origin={origin}
          onMoved={(savedDay) => showInList(savedDay, 2)}
        />
      );
    case "workout":
      return <WorkoutDetail key={id} id={id} date={date} origin={origin} />;
    case "week":
      return <Week today={today} />;
    case "day":
      return <Day day={day} date={week[day]} />;
    default:
      // Once a new week starts, a day picked last week falls back to today.
      return (
        <Home
          today={today}
          week={week}
          selected={picked && week.includes(picked) ? picked : today}
          onSelect={setPicked}
        />
      );
  }
}

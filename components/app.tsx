"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { isDateKey, weekdayOf, weekOf } from "@/lib/dates";
import { goBackTo, homeUrl, originUrl, parseOrigin } from "@/lib/navigation";
import { useToday } from "@/lib/use-today";
import { Home } from "./home";
import { Menu, MenuScreen } from "./menu";
import { Notes, NoteScreen } from "./notes";
import { PaletteSection } from "./palette";
import { Timer, TimerAlert } from "./timer";
import { Day, Week } from "./week";
import { WorkoutCalendar } from "./workout-calendar";
import { WorkoutDetail } from "./workout-detail";
import { AddWorkout, EditWorkout } from "./workout-form";

function parseDay(value: string | null): number | null {
  return value !== null && /^[0-6]$/.test(value) ? Number(value) : null;
}

export function App() {
  return (
    <>
      <Screen />
      <TimerAlert />
    </>
  );
}

function Screen() {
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
    // The Menu has no workout list, so a workout added there shows on Home.
    const toHome = origin !== "week" && origin !== "day";
    if (toHome) setPicked(week[savedDay]);
    goBackTo(toHome ? homeUrl : originUrl(origin, savedDay), steps);
  };

  switch (view) {
    case "add":
      return (
        <AddWorkout
          day={day}
          onCancel={() => goBackTo(originUrl(origin, day))}
          onSaved={(days) =>
            showInList(days.includes(day) ? day : days[0], 1)
          }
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
    case "menu":
      return <Menu today={today} />;
    case "timer":
      return <Timer today={today} />;
    case "notes":
      return <Notes today={today} />;
    case "note":
      return <NoteScreen key={query} id={id > 0 ? id : null} />;
    case "calendar":
      return <WorkoutCalendar today={today} />;
    case "palette":
      return (
        <MenuScreen
          view="palette"
          title="Color palette"
          subtitle="Make it yours"
          today={today}
        >
          <PaletteSection />
        </MenuScreen>
      );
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

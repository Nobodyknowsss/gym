"use client";

import type { ReactNode } from "react";
import { weekdayOf } from "@/lib/dates";
import {
  addUrl,
  go,
  goBackTo,
  homeUrl,
  menuUrl,
  menuViewUrl,
  switchTab,
  weekUrl,
  type MenuView,
} from "@/lib/navigation";
import { formatSeconds, useSecondsLeft, useTimer } from "@/lib/timer";
import {
  BackIcon,
  ForwardIcon,
  GridIcon,
  NoteIcon,
  PaletteIcon,
  TimerIcon,
} from "./icons";
import { OfflineStatus } from "./offline-status";
import { TabBar } from "./tab-bar";

export function Menu({ today }: { today: string }) {
  const todayIndex = weekdayOf(today);

  return (
    <>
      <main className="pb-[calc(var(--spacing-safe-b)+7rem)] pt-4">
        <p className="text-ink/80">Tools and colors</p>
        <h1 className="text-[32px] font-bold leading-tight tracking-tight">
          Menu
        </h1>

        <ul className="mt-6 grid gap-3 md:grid-cols-2">
          <Item view="timer" name="Timer" detail={<TimerDetail />}>
            <TimerIcon />
          </Item>
          <Item view="notes" name="Notes" detail="Write and edit notes">
            <NoteIcon />
          </Item>
          <Item
            view="calendar"
            name="Workout calendar"
            detail="The days you trained"
          >
            <GridIcon />
          </Item>
          <Item view="palette" name="Color palette" detail="Change the app color">
            <PaletteIcon />
          </Item>
        </ul>
        <OfflineStatus />
      </main>

      <TabBar
        active="menu"
        addDay={todayIndex}
        onHome={() => switchTab(homeUrl)}
        onWeek={() => switchTab(weekUrl)}
        onMenu={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        onAdd={() => go(addUrl(todayIndex, "menu"))}
      />
    </>
  );
}

function TimerDetail() {
  const { status } = useTimer();
  const seconds = useSecondsLeft();
  if (status === "running") return <>{formatSeconds(seconds)} left</>;
  if (status === "paused") return <>Paused at {formatSeconds(seconds)}</>;
  return <>Count down your rest</>;
}

function Item({
  view,
  name,
  detail,
  children,
}: {
  view: MenuView;
  name: string;
  detail: ReactNode;
  children: ReactNode;
}) {
  return (
    <li className="min-w-0">
      <button
        type="button"
        onClick={() => go(menuViewUrl(view))}
        className="surface flex min-h-20 w-full items-center gap-4 rounded-[28px] p-4 text-left transition-colors duration-200 active:bg-raised"
      >
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent/15 text-accent">
          {children}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[17px] font-semibold">{name}</span>
          <span className="block text-[15px] text-muted tabular-nums">
            {detail}
          </span>
        </span>
        <span className="shrink-0 text-muted">
          <ForwardIcon width={20} height={20} />
        </span>
      </button>
    </li>
  );
}

/** A screen opened from the Menu. */
export function MenuScreen({
  view,
  title,
  subtitle,
  today,
  children,
}: {
  view: MenuView;
  title: string;
  subtitle: string;
  today: string;
  children: ReactNode;
}) {
  const todayIndex = weekdayOf(today);

  return (
    <>
      <main className="pb-[calc(var(--spacing-safe-b)+7rem)]">
        <header className="glow glow-header sticky top-safe-t z-10 -mx-(--gutter) px-(--gutter) py-3">
          <button
            type="button"
            aria-label="Back to Menu"
            onClick={() => goBackTo(menuUrl)}
            className="grid size-11 place-items-center rounded-full border border-white/10 bg-white/10 transition-colors active:bg-white/20"
          >
            <BackIcon />
          </button>
        </header>

        <p className="mt-1 min-h-6 text-ink/80">{subtitle}</p>
        <h1 className="mb-4 text-[32px] font-bold leading-tight tracking-tight">
          {title}
        </h1>

        {children}
      </main>

      <TabBar
        active="menu"
        addDay={todayIndex}
        onHome={() => goBackTo(homeUrl)}
        onWeek={() => goBackTo(weekUrl)}
        onMenu={() => goBackTo(menuUrl)}
        onAdd={() => go(addUrl(todayIndex, view))}
      />
    </>
  );
}

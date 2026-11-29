import type { ReactNode } from "react";
import { DAY_NAMES } from "@/lib/dates";
import { CalendarIcon, HomeIcon, PlusIcon } from "./icons";

export function TabBar({
  active,
  addDay,
  onHome,
  onWeek,
  onAdd,
}: {
  active: "home" | "week";
  /** The day the + button starts on (0 = Monday). */
  addDay: number;
  onHome: () => void;
  onWeek: () => void;
  onAdd: () => void;
}) {
  return (
    <nav
      aria-label="Main"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-bg via-bg/80 to-transparent px-4 pb-[max(var(--spacing-safe-b),0.75rem)] pt-3"
    >
      <div className="pointer-events-auto mx-auto grid max-w-[398px] grid-cols-[1fr_auto_1fr] items-center rounded-full border border-line bg-[#202721] p-2 shadow-[0_8px_30px_rgb(0_0_0/0.5)]">
        <Tab label="Home" active={active === "home"} onClick={onHome}>
          <HomeIcon width={22} height={22} />
        </Tab>
        <button
          type="button"
          onClick={onAdd}
          aria-label={`Add a workout to ${DAY_NAMES[addDay]}`}
          className="grid size-14 place-items-center rounded-full bg-accent text-on-accent shadow-[0_0_24px_rgb(185_240_47/0.35)] transition-opacity active:opacity-80"
        >
          <PlusIcon width={28} height={28} strokeWidth={2.5} />
        </button>
        <Tab label="Week" active={active === "week"} onClick={onWeek}>
          <CalendarIcon width={22} height={22} />
        </Tab>
      </div>
    </nav>
  );
}

function Tab({
  label,
  active,
  onClick,
  children,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-current={active ? "page" : undefined}
      onClick={onClick}
      className={`flex h-14 w-24 flex-col items-center justify-center gap-0.5 justify-self-center rounded-full text-xs font-semibold transition-colors duration-200 ${
        active ? "bg-white text-bg" : "text-ink/75"
      }`}
    >
      {children}
      {label}
    </button>
  );
}

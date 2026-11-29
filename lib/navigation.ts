// All screens live on one static page ("/") and are picked by the query string.
// Nothing is fetched when moving between them, so navigation works offline and
// the iPhone back swipe still behaves normally.

/** The list a workout or form was opened from, and returns to. */
export type Origin = "home" | "week" | "day" | "menu" | MenuView;

/** The screens inside the Menu tab. */
export type MenuView = "timer" | "notes" | "calendar" | "palette";

let depth = 0;

if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    depth = Math.max(0, depth - 1);
  });
}

export const homeUrl = "/";
export const weekUrl = "/?view=week";
export const menuUrl = "/?view=menu";
export const menuViewUrl = (view: MenuView) => `/?view=${view}`;
export const noteUrl = (id: number | null) =>
  id === null ? "/?view=note" : `/?view=note&id=${id}`;
export const dayUrl = (day: number) => `/?view=day&day=${day}`;
export const addUrl = (day: number, from: Origin) =>
  `/?view=add&day=${day}&from=${from}`;
export const workoutUrl = (id: number, date: string, from: Origin) =>
  `/?view=workout&id=${id}&date=${date}&from=${from}`;
export const editUrl = (id: number, date: string, from: Origin) =>
  `/?view=edit&id=${id}&date=${date}&from=${from}`;

const ORIGINS: readonly Origin[] = [
  "home",
  "week",
  "day",
  "menu",
  "timer",
  "notes",
  "calendar",
  "palette",
];

export function parseOrigin(value: string | null): Origin {
  return ORIGINS.find((origin) => origin === value) ?? "home";
}

export function originUrl(origin: Origin, day: number): string {
  switch (origin) {
    case "home":
      return homeUrl;
    case "week":
      return weekUrl;
    case "day":
      return dayUrl(day);
    case "menu":
      return menuUrl;
    default:
      return menuViewUrl(origin);
  }
}

export function go(url: string) {
  depth += 1;
  window.history.pushState(null, "", url);
}

/** Tabs swap in place, so the back swipe never steps through old tabs. */
export function switchTab(url: string) {
  window.history.replaceState(null, "", url);
}

/**
 * Go back `steps` screens and make sure we land on `url`. The screen we return
 * to is usually already `url`, unless a tab or the workout's day was changed.
 */
export function goBackTo(url: string, steps = 1) {
  if (depth < steps) {
    // The app was opened directly on this screen, so there is nothing to go back to.
    depth = 0;
    window.history.replaceState(null, "", url);
    return;
  }

  window.addEventListener(
    "popstate",
    () => {
      if (window.location.pathname + window.location.search !== url) {
        window.history.replaceState(null, "", url);
      }
    },
    { once: true },
  );
  // history.go(-2) fires a single popstate, so account for the extra step here.
  depth -= steps - 1;
  window.history.go(-steps);
}

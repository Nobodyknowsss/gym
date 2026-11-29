"use client";

// iPhone doesn't let web apps vibrate, but it does vibrate for notifications. They need
// the app on the Home Screen and the user's permission.

export type NotifyPermission = NotificationPermission | "unsupported";

const TAG = "timer";
const REPEAT_MS = 2000;

export function notifyPermission(): NotifyPermission {
  return typeof Notification === "undefined" ||
    !("serviceWorker" in navigator)
    ? "unsupported"
    : Notification.permission;
}

/** Must be called from a tap. */
export async function askToNotify(): Promise<NotifyPermission> {
  if (notifyPermission() === "unsupported") return "unsupported";
  try {
    return await Notification.requestPermission();
  } catch {
    return notifyPermission();
  }
}

let run = 0;

async function closeAll(registration: ServiceWorkerRegistration) {
  const shown = await registration.getNotifications({ tag: TAG });
  shown.forEach((notification) => notification.close());
}

async function show(title: string, body: string, isCurrent: () => boolean) {
  const registration = await navigator.serviceWorker.ready;
  // Closing the last one first makes the phone alert again instead of updating quietly.
  await closeAll(registration);
  if (!isCurrent()) return;
  const options: NotificationOptions & { vibrate?: number[] } = {
    body,
    tag: TAG,
    icon: "/icons/icon-192.png",
    vibrate: [300, 200, 300, 200, 300],
  };
  await registration.showNotification(title, options);
  // It was dismissed while this was being shown.
  if (!isCurrent()) await closeAll(registration);
}

/**
 * Alerts again every two seconds for `duration`; 0 alerts once. Call the result to stop
 * repeating. The last notification stays until `clearNotifications`.
 */
export function notify(
  title: string,
  body: string,
  duration: number,
): () => void {
  if (notifyPermission() !== "granted") return () => undefined;
  run += 1;
  const mine = run;
  const until = Date.now() + duration;
  let timer: number | undefined;

  const next = () => {
    show(title, body, () => run === mine).catch((error: unknown) =>
      console.error("Notification failed", error),
    );
    if (Date.now() + REPEAT_MS < until) {
      timer = window.setTimeout(next, REPEAT_MS);
    }
  };
  next();

  return () => window.clearTimeout(timer);
}

export function clearNotifications() {
  if (notifyPermission() !== "granted") return;
  run += 1;
  void navigator.serviceWorker.ready.then(closeAll).catch(() => undefined);
}

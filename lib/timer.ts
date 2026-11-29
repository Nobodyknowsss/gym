"use client";

import { useSyncExternalStore } from "react";
import { readSetting, writeSetting } from "./storage";

// The timer stores the clock time it ends at, not a countdown. It therefore stays
// right when the phone is locked, the app is closed, or another screen is open.

export type TimerState =
  | { status: "idle"; duration: number }
  | { status: "running"; duration: number; endsAt: number }
  | { status: "paused"; duration: number; left: number }
  | { status: "done"; duration: number };

const KEY = "timer";
export const MAX_TIMER_MS = (99 * 60 + 59) * 1000;
const IDLE: TimerState = { status: "idle", duration: 90_000 };

const listeners = new Set<() => void>();
let state: TimerState | null = null;
let alarm: number | undefined;
let audio: AudioContext | null = null;

const inRange = (value: unknown, min: number): value is number =>
  typeof value === "number" && value >= min && value <= MAX_TIMER_MS;

function load(): TimerState {
  try {
    const saved = JSON.parse(readSetting(KEY) ?? "null");
    if (!saved || !inRange(saved.duration, 1000)) return IDLE;
    const { status, duration } = saved;
    if (
      status === "running" &&
      Number.isFinite(saved.endsAt) &&
      // Also guards against the phone's clock having been moved back.
      saved.endsAt - Date.now() <= MAX_TIMER_MS
    ) {
      return { status, duration, endsAt: saved.endsAt };
    }
    if (status === "paused" && inRange(saved.left, 1)) {
      return { status, duration, left: saved.left };
    }
    return { status: "idle", duration };
  } catch {
    return IDLE;
  }
}

function current(): TimerState {
  if (!state) {
    state = load();
    schedule();
  }
  return state;
}

function set(next: TimerState) {
  state = next;
  writeSetting(KEY, JSON.stringify(next));
  schedule();
  listeners.forEach((notify) => notify());
}

function schedule() {
  window.clearTimeout(alarm);
  if (state?.status !== "running") return;
  alarm = window.setTimeout(checkDone, Math.max(0, state.endsAt - Date.now()));
}

function checkDone() {
  if (state?.status !== "running") return;
  if (state.endsAt > Date.now()) {
    schedule();
    return;
  }
  set({ status: "done", duration: state.duration });
  beep();
}

/** Phones only allow sound after a tap, so this runs from the Start button. */
function unlockSound() {
  try {
    audio ??= new AudioContext();
    void audio.resume().catch(() => undefined);
  } catch {
    // No sound support: the on-screen alert still shows.
  }
}

function beep() {
  try {
    navigator.vibrate?.([300, 150, 300, 150, 300]);
  } catch {
    // Not supported on iPhone.
  }
  if (!audio) return;
  const context = audio;
  const play = () => {
    [0, 0.35, 0.7, 1.4, 1.75, 2.1].forEach((delay) => {
      const at = context.currentTime + delay;
      const tone = context.createOscillator();
      const volume = context.createGain();
      tone.frequency.value = 880;
      volume.gain.setValueAtTime(0.0001, at);
      volume.gain.exponentialRampToValueAtTime(0.5, at + 0.02);
      volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.25);
      tone.connect(volume).connect(context.destination);
      tone.start(at);
      tone.stop(at + 0.26);
    });
  };
  context.resume().then(play, () => undefined);
}

export function startTimer(duration: number) {
  if (!inRange(duration, 1000)) return;
  unlockSound();
  set({ status: "running", duration, endsAt: Date.now() + duration });
}

export function pauseTimer() {
  const now = current();
  if (now.status !== "running") return;
  const left = now.endsAt - Date.now();
  if (left <= 0) checkDone();
  else set({ status: "paused", duration: now.duration, left });
}

export function resumeTimer() {
  const now = current();
  if (now.status !== "paused") return;
  unlockSound();
  set({
    status: "running",
    duration: now.duration,
    endsAt: Date.now() + now.left,
  });
}

/** Back to the start, keeping the chosen length. Also dismisses "Time's up". */
export function resetTimer() {
  set({ status: "idle", duration: current().duration });
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  // Timeouts are frozen while the phone is locked, so check again on return.
  document.addEventListener("visibilitychange", checkDone);
  window.addEventListener("pageshow", checkDone);
  return () => {
    listeners.delete(onChange);
    if (listeners.size === 0) {
      document.removeEventListener("visibilitychange", checkDone);
      window.removeEventListener("pageshow", checkDone);
    }
  };
}

export function useTimer(): TimerState {
  return useSyncExternalStore(subscribe, current, () => IDLE);
}

function secondsLeft(): number {
  const now = current();
  if (now.status === "running") {
    return Math.max(0, Math.ceil((now.endsAt - Date.now()) / 1000));
  }
  if (now.status === "paused") return Math.ceil(now.left / 1000);
  return now.status === "done" ? 0 : Math.round(now.duration / 1000);
}

function subscribeTick(onChange: () => void) {
  const unsubscribe = subscribe(onChange);
  const tick = window.setInterval(onChange, 100);
  return () => {
    window.clearInterval(tick);
    unsubscribe();
  };
}

/** Whole seconds left, updating live. */
export function useSecondsLeft(): number {
  return useSyncExternalStore(subscribeTick, secondsLeft, () => 0);
}

export function formatSeconds(total: number): string {
  const minutes = Math.floor(total / 60);
  return `${minutes}:${String(total % 60).padStart(2, "0")}`;
}

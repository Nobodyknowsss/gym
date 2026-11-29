"use client";

import { useSyncExternalStore } from "react";
import {
  clearTrack,
  pauseTrack,
  ringTrack,
  startTrack,
  watchTrack,
} from "./alarm-track";
import {
  askToNotify,
  clearNotifications,
  notify,
  notifyPermission,
  type NotifyPermission,
} from "./notify";
import { readSetting, writeSetting } from "./storage";

// The sound and vibration when the timer ends. Plays once, for ten seconds.

const ALARM_MS = 10_000;
const PREVIEW_MS = 1000;
const VIBRATE_ON_MS = 300;
const VIBRATE_OFF_MS = 200;

export const ALERT_MODES = [
  { id: "both", name: "Both" },
  { id: "sound", name: "Sound" },
  { id: "vibrate", name: "Vibration" },
] as const;

export const ALARM_SOUNDS = [
  { id: "soft", name: "Soft" },
  { id: "hard", name: "Hard" },
  { id: "bell", name: "Bell" },
] as const;

export type AlertMode = (typeof ALERT_MODES)[number]["id"];
export type AlarmSound = (typeof ALARM_SOUNDS)[number]["id"];

type Tone = { type: OscillatorType; frequency: number; volume: number };

/** `every` is the time between strikes. `fadeFrom` is when a strike starts fading. */
const SOUND_SHAPES: Record<
  AlarmSound,
  { every: number; length: number; attack: number; fadeFrom: number; tones: Tone[] }
> = {
  soft: {
    every: 1000,
    length: 800,
    attack: 200,
    fadeFrom: 300,
    tones: [{ type: "sine", frequency: 523, volume: 0.35 }],
  },
  hard: {
    every: 500,
    length: 300,
    attack: 10,
    fadeFrom: 260,
    tones: [{ type: "square", frequency: 880, volume: 0.6 }],
  },
  bell: {
    every: 1000,
    length: 950,
    attack: 5,
    fadeFrom: 10,
    tones: [
      { type: "sine", frequency: 1047, volume: 0.5 },
      { type: "sine", frequency: 2637, volume: 0.2 },
    ],
  },
};

const MODE_KEY = "timer-alert";
const SOUND_KEY = "timer-sound";
const BACKGROUND_KEY = "timer-background";
const DEFAULT_MODE: AlertMode = "both";
const DEFAULT_SOUND: AlarmSound = "hard";

const listeners = new Set<() => void>();
let mode: AlertMode | null = null;
let sound: AlarmSound | null = null;
let background: boolean | null = null;

function currentMode(): AlertMode {
  if (!mode) {
    const saved = readSetting(MODE_KEY);
    mode = ALERT_MODES.find(({ id }) => id === saved)?.id ?? DEFAULT_MODE;
  }
  return mode;
}

function currentSound(): AlarmSound {
  if (!sound) {
    const saved = readSetting(SOUND_KEY);
    sound = ALARM_SOUNDS.find(({ id }) => id === saved)?.id ?? DEFAULT_SOUND;
  }
  return sound;
}

function currentBackground(): boolean {
  background ??= readSetting(BACKGROUND_KEY) !== "off";
  return background;
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

export const useAlertMode = () =>
  useSyncExternalStore(subscribe, currentMode, () => DEFAULT_MODE);

export const useAlarmSound = () =>
  useSyncExternalStore(subscribe, currentSound, () => DEFAULT_SOUND);

export const useBackground = () =>
  useSyncExternalStore(subscribe, currentBackground, () => true);

export const useNotifyPermission = (): NotifyPermission =>
  useSyncExternalStore(subscribe, notifyPermission, () => "unsupported");

export function onAlarmSettings(onChange: () => void) {
  listeners.add(onChange);
}

export function setBackground(next: boolean) {
  background = next;
  writeSetting(BACKGROUND_KEY, next ? "on" : "off");
  listeners.forEach((notifyListener) => notifyListener());
}

export async function allowNotifications() {
  const permission = await askToNotify();
  listeners.forEach((notifyListener) => notifyListener());
  if (permission === "granted") play(PREVIEW_MS, "vibrate");
}

/** Call from a tap when the timer starts, with the time left. */
export function armAlarm(waitMs: number) {
  unlockSound();
  if (!currentBackground()) return clearTrack();
  startTrack(waitMs, currentMode() === "vibrate" ? null : currentSound());
}

/** Saves the choice and plays a short sample of it. */
export function setAlertMode(next: AlertMode) {
  mode = next;
  writeSetting(MODE_KEY, next);
  listeners.forEach((notifyListener) => notifyListener());
  preview();
}

export function setAlarmSound(next: AlarmSound) {
  sound = next;
  writeSetting(SOUND_KEY, next);
  listeners.forEach((notifyListener) => notifyListener());
  preview();
}

function preview() {
  unlockSound();
  play(PREVIEW_MS);
}

export const canVibrate = () =>
  typeof navigator !== "undefined" && typeof navigator.vibrate === "function";

type AudioSession = { type: string };

let audio: AudioContext | null = null;
let stopCurrent: (() => void) | null = null;

/** Phones only allow sound after a tap, so call this from one. */
export function unlockSound() {
  try {
    audio ??= new AudioContext();
    if (audio.state !== "running") void audio.resume().catch(() => undefined);
  } catch {
    // No sound support: the on-screen alert still shows.
  }
}

export function ring() {
  const chosen = currentMode();
  // The track already carries the sound. Web Audio only fills in if it isn't playing.
  const track = ringTrack();
  if (track === "finished") return stopPlaying();
  if (track === "none") {
    clearTrack();
    return play(ALARM_MS, chosen);
  }
  if (chosen === "vibrate") return play(ALARM_MS, chosen);

  stopPlaying();
  const stops = [
    watchTrack(() => {
      clearTrack();
      play(ALARM_MS, chosen);
    }),
  ];
  if (chosen === "both") stops.push(startVibration(ALARM_MS));
  stopCurrent = () => stops.forEach((stop) => stop());
}

function play(duration: number, chosen = currentMode()) {
  stopPlaying();
  const stops: (() => void)[] = [];
  if (chosen !== "sound") stops.push(startVibration(duration));
  if (chosen !== "vibrate") stops.push(startSound(currentSound(), duration));
  const timer = window.setTimeout(stopPlaying, duration);
  stopCurrent = () => {
    window.clearTimeout(timer);
    stops.forEach((stop) => stop());
  };
}

function stopPlaying() {
  stopCurrent?.();
  stopCurrent = null;
}

/** `paused` keeps the timer on the lock screen, where it can be resumed. */
export function stopRinging(paused = false) {
  stopPlaying();
  clearNotifications();
  if (paused) pauseTrack();
  else clearTrack();
}

function startSound(name: AlarmSound, duration: number): () => void {
  if (!audio) return () => undefined;
  const context = audio;
  const shape = SOUND_SHAPES[name];
  const started = Date.now();
  let stopped = false;
  let output: GainNode | null = null;

  const session = (navigator as Navigator & { audioSession?: AudioSession })
    .audioSession;
  const setSession = (type: string) => {
    try {
      // "playback" is heard even when the iPhone is on silent, like a normal alarm.
      if (session) session.type = type;
    } catch {
      // Older iPhones: plays only when not on silent.
    }
  };

  setSession("playback");
  context.resume().then(
    () => {
      // Sound can be blocked until the next tap. Don't start an alarm that is over.
      const late = Date.now() - started;
      if (stopped || late >= duration) return;
      output = context.createGain();
      output.connect(context.destination);
      const strikes = duration / shape.every - Math.floor(late / shape.every);
      for (let i = 0; i < strikes; i += 1) {
        const at = context.currentTime + (i * shape.every) / 1000;
        for (const { type, frequency, volume } of shape.tones) {
          const tone = context.createOscillator();
          const gain = context.createGain();
          const end = at + shape.length / 1000;
          tone.type = type;
          tone.frequency.value = frequency;
          gain.gain.setValueAtTime(0.0001, at);
          gain.gain.exponentialRampToValueAtTime(
            volume,
            at + shape.attack / 1000,
          );
          gain.gain.setValueAtTime(volume, at + shape.fadeFrom / 1000);
          gain.gain.exponentialRampToValueAtTime(0.0001, end);
          tone.connect(gain).connect(output);
          tone.start(at);
          tone.stop(end);
        }
      }
    },
    () => undefined,
  );

  return () => {
    stopped = true;
    output?.disconnect();
    setSession("auto");
  };
}

function startVibration(duration: number): () => void {
  // Browsers only vibrate for the app on screen; elsewhere a notification does it.
  if (canVibrate() && !document.hidden) {
    const pulses = duration / (VIBRATE_ON_MS + VIBRATE_OFF_MS);
    navigator.vibrate(
      Array.from({ length: pulses }, () => [
        VIBRATE_ON_MS,
        VIBRATE_OFF_MS,
      ]).flat(),
    );
    return () => void navigator.vibrate(0);
  }
  if (duration === PREVIEW_MS) {
    return notify("Vibration is on", "This is how the timer alerts you.", 0);
  }
  return notify("Time’s up", "Your rest is over.", duration);
}

"use client";

import { FRAME_MS, SILENT_FRAME, SOUND_PIECES } from "./alarm-audio";

// Phones stop an app's code and its Web Audio when another app is open, but keep
// playing a normal audio track, like a music app. So the whole wait plus the alarm is
// one track: silence as long as the timer, then ten seconds of sound. It rings on
// time even if none of our code gets to run.

export const ALARM_REPEATS = 10;

type TrackSound = keyof typeof SOUND_PIECES;

type Handlers = { onTick: () => void; onPause: () => void; onPlay: () => void };

let element: HTMLAudioElement | null = null;
let url: string | null = null;
let silenceMs = 0;
let handlers: Handlers | null = null;

const decode = (base64: string) =>
  Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));

function repeat(piece: Uint8Array<ArrayBuffer>, times: number) {
  const out = new Uint8Array(piece.length * times);
  for (let i = 0; i < times; i += 1) out.set(piece, i * piece.length);
  return out;
}

/** `sound` null gives a silent ending, for vibration only. */
function build(waitMs: number, sound: TrackSound | null): Blob {
  const frame = decode(SILENT_FRAME);
  const frames = Math.max(1, Math.round(waitMs / FRAME_MS));
  silenceMs = frames * FRAME_MS;

  // Long waits reuse one chunk instead of filling memory with silence.
  const chunkFrames = 1000;
  const chunk = new Blob([repeat(frame, Math.min(chunkFrames, frames))]);
  const parts: BlobPart[] = Array.from(
    { length: Math.floor(frames / chunkFrames) },
    () => chunk,
  );
  parts.push(repeat(frame, frames % chunkFrames));
  parts.push(
    sound
      ? repeat(decode(SOUND_PIECES[sound]), ALARM_REPEATS)
      : repeat(frame, Math.round(10_000 / FRAME_MS)),
  );
  return new Blob(parts, { type: "audio/mpeg" });
}

export function setTrackHandlers(next: Handlers) {
  handlers = next;
}

/** Must be called from a tap the first time, or the phone refuses to play it. */
export function startTrack(waitMs: number, sound: TrackSound | null) {
  try {
    if (!element) {
      element = new Audio();
      element.addEventListener("timeupdate", () => handlers?.onTick());
      element.addEventListener("ended", () => {
        // If our code was frozen, this is the first we hear of it.
        handlers?.onTick();
        clearTrack();
      });
    }
    const old = url;
    url = URL.createObjectURL(build(waitMs, sound));
    element.src = url;
    if (old) URL.revokeObjectURL(old);
    const mine = url;
    element.play().catch((error: unknown) => {
      // Replaced or paused on purpose is fine; anything else means it can't play here.
      const aborted = error instanceof DOMException && error.name === "AbortError";
      if (!aborted && url === mine) clearTrack();
    });
    showOnLockScreen();
  } catch (error) {
    console.error("Background alarm unavailable", error);
  }
}

export const isTrackPlaying = () =>
  Boolean(element && url && !element.paused && !element.ended);

/**
 * Makes sure the track is at its alarm. "finished" means it already rang while our code
 * was frozen. "none" means it isn't playing, so something else must ring.
 */
export function ringTrack(): "ringing" | "finished" | "none" {
  if (!element || !url) return "none";
  const alarmAt = silenceMs / 1000;
  if (element.ended || element.currentTime > alarmAt + 9) return "finished";
  // Not paused isn't enough: it may have failed to load, or never really started.
  if (!isTrackPlaying() || element.error || element.readyState < 2) return "none";
  // The track can fall behind if the phone stalled it.
  if (alarmAt - element.currentTime > 0.7) element.currentTime = alarmAt;
  return "ringing";
}

/** Calls `onSilent` if the track turns out not to be moving, for example cut off by a call. */
export function watchTrack(onSilent: () => void): () => void {
  const before = element?.currentTime ?? 0;
  const timer = window.setTimeout(() => {
    if (!isTrackPlaying() || (element?.currentTime ?? 0) <= before) onSilent();
  }, 800);
  return () => window.clearTimeout(timer);
}

/** Keeps the track loaded, so it stays on the lock screen and can be resumed there. */
export function pauseTrack() {
  element?.pause();
}

export function clearTrack() {
  if (!element || !url) return;
  element.pause();
  element.removeAttribute("src");
  element.load();
  URL.revokeObjectURL(url);
  url = null;
  if ("mediaSession" in navigator) navigator.mediaSession.metadata = null;
}

function showOnLockScreen() {
  if (!("mediaSession" in navigator)) return;
  const session = navigator.mediaSession;
  session.metadata = new MediaMetadata({
    title: "Rest timer",
    artist: "Ja Morant",
    artwork: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
  });
  session.setActionHandler("pause", () => handlers?.onPause());
  session.setActionHandler("play", () => handlers?.onPlay());
}

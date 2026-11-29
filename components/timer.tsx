"use client";

import { useEffect, useState } from "react";
import {
  ALARM_SOUNDS,
  ALERT_MODES,
  allowNotifications,
  canVibrate,
  setAlarmSound,
  setAlertMode,
  setBackground,
  useAlarmSound,
  useAlertMode,
  useBackground,
  useNotifyPermission,
} from "@/lib/alarm";
import {
  formatSeconds,
  pauseTimer,
  resetTimer,
  resumeTimer,
  startTimer,
  useSecondsLeft,
  useTimer,
} from "@/lib/timer";
import { MenuScreen } from "./menu";
import { parseWhole, Stepper } from "./stepper";

const PRESETS = [30, 60, 90, 120, 180, 300];
const RADIUS = 92;
const LENGTH = 2 * Math.PI * RADIUS;

const primary =
  "min-h-14 rounded-full bg-accent text-lg font-semibold text-on-accent transition-opacity active:opacity-80 disabled:opacity-50";
const secondary =
  "min-h-14 rounded-full border border-line bg-raised text-lg font-semibold transition-opacity active:opacity-80";

export function Timer({ today }: { today: string }) {
  const timer = useTimer();
  const seconds = useSecondsLeft();
  const total = Math.round(timer.duration / 1000);
  const [minutesText, setMinutes] = useState(String(Math.floor(total / 60)));
  const [secondsText, setSeconds] = useState(String(total % 60));

  const minutes = parseWhole(minutesText || "0", 0, 99);
  const extra = parseWhole(secondsText || "0", 0, 59);
  const chosen =
    minutes === null || extra === null ? null : minutes * 60 + extra;

  const active = timer.status === "running" || timer.status === "paused";
  const shown = active ? seconds : timer.status === "done" ? 0 : (chosen ?? 0);
  const portion = active ? Math.min(1, seconds / total) : shown > 0 ? 1 : 0;

  return (
    <MenuScreen
      view="timer"
      title="Timer"
      subtitle="Keeps going on other screens"
      today={today}
    >
      <div className="md:mx-auto md:max-w-md">
        <div className="relative mx-auto grid size-56 place-items-center max-[359px]:size-48">
          <svg
            viewBox="0 0 200 200"
            className="absolute inset-0 -rotate-90"
            aria-hidden
          >
            <circle
              cx="100"
              cy="100"
              r={RADIUS}
              fill="none"
              strokeWidth="10"
              className="stroke-raised"
            />
            {portion > 0 && (
              <circle
                cx="100"
                cy="100"
                r={RADIUS}
                fill="none"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={LENGTH}
                strokeDashoffset={LENGTH * (1 - portion)}
                className="stroke-accent transition-[stroke-dashoffset] duration-200"
              />
            )}
          </svg>
          <div className="text-center">
            <p role="timer" className="text-6xl font-bold tabular-nums">
              {formatSeconds(shown)}
            </p>
            <p className="min-h-6 text-muted">
              {timer.status === "paused"
                ? "Paused"
                : timer.status === "done"
                  ? "Time’s up"
                  : ""}
            </p>
          </div>
        </div>

        {active ? (
          <div className="mt-6 grid grid-cols-2 gap-3">
            <button type="button" onClick={resetTimer} className={secondary}>
              Reset
            </button>
            {timer.status === "running" ? (
              <button type="button" onClick={pauseTimer} className={primary}>
                Pause
              </button>
            ) : (
              <button type="button" onClick={resumeTimer} className={primary}>
                Resume
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="mt-5 grid grid-cols-3 gap-2">
              {PRESETS.map((preset) => (
                <Choice
                  key={preset}
                  label={formatSeconds(preset)}
                  selected={chosen === preset}
                  onSelect={() => {
                    setMinutes(String(Math.floor(preset / 60)));
                    setSeconds(String(preset % 60));
                  }}
                />
              ))}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Stepper
                id="minutes"
                label="Minutes"
                value={minutesText}
                min={0}
                max={99}
                onChange={setMinutes}
              />
              <Stepper
                id="seconds"
                label="Seconds"
                value={secondsText}
                min={0}
                max={59}
                by={5}
                onChange={setSeconds}
              />
            </div>
            <p role="alert" className="mt-2 text-[15px] text-danger">
              {chosen === null
                ? "Use 0 to 99 minutes and 0 to 59 seconds."
                : ""}
            </p>
            <button
              type="button"
              disabled={!chosen}
              onClick={() => chosen && startTimer(chosen * 1000)}
              className={`${primary} mt-3 w-full`}
            >
              Start
            </button>
          </>
        )}
        <AlarmOptions />
      </div>
    </MenuScreen>
  );
}

function AlarmOptions() {
  const mode = useAlertMode();
  const sound = useAlarmSound();

  return (
    <section className="mt-8">
      <h2 className="text-xl font-bold">When time is up</h2>
      <div
        role="group"
        aria-label="When time is up"
        className="mt-3 grid grid-cols-3 gap-2"
      >
        {ALERT_MODES.map(({ id, name }) => (
          <Choice
            key={id}
            label={name}
            selected={id === mode}
            onSelect={() => setAlertMode(id)}
          />
        ))}
      </div>
      {mode !== "sound" && <VibrationHelp />}

      {mode !== "vibrate" && (
        <>
          <h3 className="mt-5 text-ink/85">Sound</h3>
          <div
            role="group"
            aria-label="Sound"
            className="mt-2 grid grid-cols-3 gap-2"
          >
            {ALARM_SOUNDS.map(({ id, name }) => (
              <Choice
                key={id}
                label={name}
                selected={id === sound}
                onSelect={() => setAlarmSound(id)}
              />
            ))}
          </div>
        </>
      )}

      <BackgroundSwitch />
    </section>
  );
}

/** Phones without vibration for web apps vibrate through a notification instead. */
function VibrationHelp() {
  const permission = useNotifyPermission();

  if (permission === "default") {
    return (
      <div className="surface mt-3 rounded-[28px] p-4">
        <p className="text-[15px] text-muted">
          {canVibrate()
            ? "To vibrate while you use other apps, allow notifications."
            : "iPhone vibrates through a notification, so allow notifications."}
        </p>
        <button
          type="button"
          onClick={() => void allowNotifications()}
          className="mt-3 min-h-12 w-full rounded-full bg-accent font-semibold text-on-accent transition-opacity active:opacity-80"
        >
          Turn on vibration
        </button>
      </div>
    );
  }

  const text =
    permission === "denied"
      ? "Vibration is blocked. Allow notifications for this app in your phone’s Settings."
      : permission === "unsupported" && !canVibrate()
        ? "To get vibration, open the app from your Home Screen."
        : "";
  return text ? <p className="mt-2 text-[15px] text-muted">{text}</p> : null;
}

function BackgroundSwitch() {
  const on = useBackground();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => setBackground(!on)}
      className="surface mt-5 flex w-full items-center gap-4 rounded-[28px] p-4 text-left"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] font-semibold">
          Ring in other apps
        </span>
        <span className="block text-[15px] text-muted">
          Pauses your music while the timer runs
        </span>
      </span>
      <span
        aria-hidden
        className={`flex h-8 w-13 shrink-0 items-center rounded-full p-1 transition-colors duration-200 ${
          on ? "justify-end bg-accent" : "justify-start bg-raised"
        }`}
      >
        <span className="size-6 rounded-full bg-white" />
      </span>
    </button>
  );
}

function Choice({
  label,
  selected,
  onSelect,
}: {
  label: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={`min-h-12 rounded-full border font-semibold tabular-nums transition-colors duration-200 ${
        selected ? "border-white bg-white text-bg" : "border-line bg-card"
      }`}
    >
      {label}
    </button>
  );
}

/** Lives outside every screen: keeps the screen awake, and shows when time is up. */
export function TimerAlert() {
  const timer = useTimer();
  const running = timer.status === "running";

  useEffect(() => {
    if (!running || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let stopped = false;

    const request = () => {
      if (document.visibilityState !== "visible") return;
      navigator.wakeLock.request("screen").then(
        (granted) => {
          if (stopped) void granted.release();
          else lock = granted;
        },
        () => undefined, // Refused, for example in Low Power Mode.
      );
    };

    request();
    document.addEventListener("visibilitychange", request);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", request);
      void lock?.release();
    };
  }, [running]);

  if (timer.status !== "done") return null;

  return (
    <div
      role="alert"
      className="fixed inset-x-(--gutter) top-[calc(var(--spacing-safe-t)+0.5rem)] z-40 mx-auto flex max-w-md items-center gap-2 rounded-[28px] border border-accent bg-bar p-3 pl-5 shadow-[0_8px_30px_rgb(0_0_0/0.5)]"
    >
      <p className="min-w-0 flex-1">
        <span className="block text-[17px] font-semibold">Time’s up</span>
        <span className="block text-[15px] text-muted tabular-nums">
          {formatSeconds(Math.round(timer.duration / 1000))} timer
        </span>
      </p>
      <button
        type="button"
        onClick={() => startTimer(timer.duration)}
        className="min-h-11 rounded-full bg-raised px-4 font-semibold"
      >
        Again
      </button>
      <button
        type="button"
        onClick={resetTimer}
        className="min-h-11 rounded-full bg-accent px-4 font-semibold text-on-accent"
      >
        OK
      </button>
    </div>
  );
}

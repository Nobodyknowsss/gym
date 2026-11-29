"use client";

import type { CSSProperties, ReactNode } from "react";
import { buildPalette } from "@/lib/palette";
import {
  setCustomColor,
  setTheme,
  useCustomColor,
  useTheme,
} from "@/lib/theme";
import { DEFAULT_THEME, THEMES } from "@/lib/themes";
import { CheckIcon } from "./icons";

export function PaletteSection() {
  const selected = useTheme();
  const color = useCustomColor();
  const palette = buildPalette(color);
  const brightened = palette["--t-accent"] !== color;

  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">Color palette</legend>
      <div className="grid gap-3 md:grid-cols-2 md:items-start">
        {THEMES.map(({ id, name }) => (
          // data-theme here previews each palette in its own colors.
          <div key={id} data-theme={id}>
            <Option
              id={id}
              name={name}
              detail={id === DEFAULT_THEME ? "Default" : undefined}
              checked={id === selected}
              onSelect={() => setTheme(id)}
            />
          </div>
        ))}

        <div style={palette as CSSProperties}>
          <Option
            id="custom"
            name="Custom"
            detail={color.toUpperCase()}
            checked={selected === "custom"}
            onSelect={() => setTheme("custom")}
          >
            <span className="relative mt-4 flex min-h-12 items-center justify-center rounded-full bg-accent font-semibold text-on-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
              Pick a color
              <input
                type="color"
                aria-label="Pick a color"
                value={color}
                onChange={(e) => setCustomColor(e.target.value)}
                className="absolute inset-0 m-0 size-full cursor-pointer opacity-0"
              />
            </span>
            {brightened && (
              <span className="mt-3 block text-[15px] text-muted">
                Brightened a little so it shows up on the dark background.
              </span>
            )}
          </Option>
        </div>
      </div>
    </fieldset>
  );
}

function Option({
  id,
  name,
  detail,
  checked,
  onSelect,
  children,
}: {
  id: string;
  name: string;
  detail?: string;
  checked: boolean;
  onSelect: () => void;
  children?: ReactNode;
}) {
  return (
    <div
      className={`surface rounded-[28px] p-4 transition-colors duration-200 ${
        checked ? "!border-accent" : ""
      }`}
    >
      <label className="relative flex min-h-14 cursor-pointer items-center gap-4 rounded-2xl has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-accent">
        <input
          type="radio"
          name="palette"
          value={id}
          checked={checked}
          onChange={onSelect}
          className="absolute inset-0 m-0 size-full cursor-pointer opacity-0"
        />
        <span
          aria-hidden
          className="grid size-14 shrink-0 place-items-center rounded-2xl border border-accent/25 bg-gradient-to-br from-plan-from to-plan-to"
        >
          <span className="size-6 rounded-full bg-accent" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[17px] font-semibold text-ink">
            {name}
          </span>
          {detail && (
            <span className="block text-[15px] text-muted">{detail}</span>
          )}
        </span>
        <span
          aria-hidden
          className={`grid size-8 shrink-0 place-items-center rounded-full ${
            checked ? "bg-accent text-on-accent" : "border-2 border-line"
          }`}
        >
          {checked && <CheckIcon width={18} height={18} strokeWidth={3} />}
        </span>
      </label>
      {children}
    </div>
  );
}

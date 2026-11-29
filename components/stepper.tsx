import { MinusIcon, PlusIcon } from "./icons";

export function parseWhole(
  text: string,
  min: number,
  max: number,
): number | null {
  if (!/^\d+$/.test(text.trim())) return null;
  const value = Number(text);
  return value >= min && value <= max ? value : null;
}

export function Stepper({
  id,
  label,
  value,
  min = 1,
  max,
  by = 1,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  min?: number;
  max: number;
  by?: number;
  onChange: (value: string) => void;
}) {
  const current = parseWhole(value, min, max) ?? 0;
  const step = (change: number) =>
    onChange(String(Math.min(max, Math.max(min, current + change))));

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-ink/85">
        {label}
      </label>
      <div className="flex h-14 items-center surface rounded-3xl px-1">
        <button
          type="button"
          aria-label={`Fewer ${label.toLowerCase()}`}
          onClick={() => step(-by)}
          className="grid size-11 shrink-0 place-items-center rounded-xl text-accent active:bg-raised"
        >
          <MinusIcon width={20} height={20} />
        </button>
        <input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={(e) => e.target.select()}
          inputMode="numeric"
          maxLength={String(max).length}
          className="h-11 w-full min-w-0 bg-transparent text-center text-xl font-semibold tabular-nums"
        />
        <button
          type="button"
          aria-label={`More ${label.toLowerCase()}`}
          onClick={() => step(by)}
          className="grid size-11 shrink-0 place-items-center rounded-xl text-accent active:bg-raised"
        >
          <PlusIcon width={20} height={20} />
        </button>
      </div>
    </div>
  );
}

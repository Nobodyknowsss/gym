import type { Unit } from "@/lib/db";
import { UNIT_LABEL } from "@/lib/units";

const UNITS: Unit[] = ["kg", "lb"];

export function UnitToggle({
  value,
  onChange,
}: {
  value: Unit;
  onChange: (unit: Unit) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Weight unit"
      className="flex shrink-0 rounded-full bg-raised p-1"
    >
      {UNITS.map((unit) => (
        <button
          key={unit}
          type="button"
          aria-pressed={value === unit}
          onClick={() => onChange(unit)}
          className={`min-h-11 min-w-14 rounded-full px-3 text-base font-semibold transition-colors duration-200 ${
            value === unit ? "bg-accent text-on-accent" : "text-muted"
          }`}
        >
          {UNIT_LABEL[unit]}
        </button>
      ))}
    </div>
  );
}

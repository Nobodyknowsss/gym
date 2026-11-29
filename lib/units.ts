import type { Unit } from "./db";

const LB_PER_KG = 2.2046226218;

export const UNIT_LABEL: Record<Unit, string> = { kg: "kg", lb: "lbs" };

export function convertWeight(value: number, from: Unit, to: Unit): number {
  if (from === to) return value;
  const converted = from === "kg" ? value * LB_PER_KG : value / LB_PER_KG;
  return Math.round(converted * 10) / 10;
}

export function formatWeight(value: number, from: Unit, to: Unit): string {
  if (value === 0) return "Bodyweight";
  return `${convertWeight(value, from, to)} ${UNIT_LABEL[to]}`;
}

// Builds a full set of app colors from one picked color, adjusting it wherever
// needed so text always keeps at least a 4.5:1 contrast.

type Rgb = [number, number, number];

const BLACK: Rgb = [0, 0, 0];
const WHITE: Rgb = [255, 255, 255];
const READABLE = 4.6;

export function isHexColor(value: string | null | undefined): value is string {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
}

const parse = (hex: string): Rgb => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

const toHex = (color: Rgb) =>
  `#${color.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;

const toRgba = (color: Rgb, alpha: number) =>
  `rgb(${color.map((c) => Math.round(c)).join(" ")} / ${alpha})`;

/** `amount` of `a` over `b`. */
const mix = (a: Rgb, b: Rgb, amount: number): Rgb => [
  a[0] * amount + b[0] * (1 - amount),
  a[1] * amount + b[1] * (1 - amount),
  a[2] * amount + b[2] * (1 - amount),
];

function luminance(color: Rgb): number {
  const [r, g, b] = color.map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: Rgb, b: Rgb): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** Nudge `color` toward `target` until `isFine` accepts it. */
function adjust(color: Rgb, target: Rgb, isFine: (c: Rgb) => boolean): Rgb {
  let result = color;
  for (let i = 0; i < 100 && !isFine(result); i++) {
    result = mix(target, result, 0.05);
  }
  return result;
}

export function buildPalette(hex: string): Record<string, string> {
  const picked = parse(hex);
  const tint = (base: string, amount: number) =>
    mix(picked, parse(base), amount);

  const bg = tint("#0d0d0d", 0.015);
  const card = tint("#1a1a1a", 0.025);
  const raised = tint("#2a2a2a", 0.03);
  const bar = tint("#232323", 0.03);
  const line = tint("#343434", 0.04);
  const ink = tint("#f8f8f8", 0.02);

  const cardTop = mix(WHITE, card, 0.06);
  const muted = adjust(
    tint("#b2b2b2", 0.06),
    WHITE,
    (c) => contrast(c, raised) >= READABLE && contrast(c, cardTop) >= READABLE,
  );

  // Buttons and shapes use the exact color, unless it would vanish into the dark cards.
  const accent = adjust(
    picked,
    WHITE,
    (c) => contrast(c, cardTop) >= 3 && contrast(c, raised) >= 3,
  );
  const darkText = mix(accent, BLACK, 0.1);
  const onAccent =
    contrast(darkText, accent) >= READABLE
      ? darkText
      : contrast(BLACK, accent) >= contrast(WHITE, accent)
        ? BLACK
        : WHITE;

  // Small text in the accent color needs more contrast, also on a tint of the accent.
  const accentText = adjust(
    accent,
    WHITE,
    (c) =>
      contrast(c, mix(accent, cardTop, 0.15)) >= READABLE &&
      contrast(c, raised) >= READABLE,
  );
  const accentDeep = adjust(
    accent,
    BLACK,
    (c) => contrast(c, WHITE) >= READABLE,
  );

  const planFrom = adjust(
    mix(accent, bg, 0.4),
    BLACK,
    (c) => contrast(mix(ink, c, 0.85), c) >= 5.5,
  );
  const planTo = mix(planFrom, bg, 0.25);

  // The glow sits behind headings and the translucent header buttons.
  const glow = adjust(accent, BLACK, (c) => {
    const lit = mix(c, bg, 0.6);
    return (
      contrast(mix(ink, lit, 0.8), lit) >= READABLE &&
      contrast(ink, mix(WHITE, lit, 0.1)) >= READABLE
    );
  });

  return {
    "--t-bg": toHex(bg),
    "--t-card": toHex(card),
    "--t-raised": toHex(raised),
    "--t-bar": toHex(bar),
    "--t-line": toHex(line),
    "--t-ink": toHex(ink),
    "--t-muted": toHex(muted),
    "--t-accent": toHex(accent),
    "--t-accent-text": toHex(accentText),
    "--t-on-accent": toHex(onAccent),
    "--t-accent-deep": toHex(accentDeep),
    "--t-danger": "#ff8a80",
    "--t-plan-from": toHex(planFrom),
    "--t-plan-to": toHex(planTo),
    "--t-glow-1": toRgba(glow, 0.5),
    "--t-glow-2": toRgba(mix(glow, BLACK, 0.7), 0.22),
    "--t-glow-3": toRgba(mix(glow, BLACK, 0.65), 0.45),
  };
}

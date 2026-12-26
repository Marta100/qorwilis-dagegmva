import type { CSSProperties } from "react";
import type { EventType, TemplateId } from "./config";

/** The colours a host may change, as "#rrggbb". Unset ones come from the design. */
export const COLOR_KEYS = ["primary", "accent", "surface"] as const;
export type InviteColors = Partial<Record<(typeof COLOR_KEYS)[number], string>>;

const CREAM = "#faf5ec";
const INK = "#1c241f";

/**
 * Colours of each invitation design; frames, patterns and artwork are in globals.css (.tpl-*).
 * primary = buttons and bands, accent = small labels, line = frames and ornaments, surface = cards, page = behind them.
 * page and surface must both be light or both be dark: they share one text colour.
 */
export const TEMPLATE_COLORS: Record<TemplateId, Record<"primary" | "accent" | "line" | "surface" | "page", string>> = {
  classic: { primary: "#6b4f24", accent: "#7a5b2b", line: "#c5a46d", surface: CREAM, page: "#efe4cf" },
  georgian: { primary: "#123c35", accent: "#123c35", line: "#c5a46d", surface: CREAM, page: "#f4eee2" },
  floral: { primary: "#6e2438", accent: "#6e2438", line: "#2f6b5a", surface: CREAM, page: "#fbf6f2" },
  kids: { primary: "#983a07", accent: "#a8460f", line: "#bd5523", surface: CREAM, page: "#fefaf0" },
  minimal: { primary: "#2b2f2c", accent: "#5f5a50", line: "#b9b0a0", surface: "#fdfbf7", page: "#f3eee5" },
  royal: { primary: "#d9b873", accent: "#e3c88e", line: "#c9a35f", surface: "#15233f", page: "#0e1830" },
  burgundy: { primary: "#6e2438", accent: "#6e2438", line: "#c5a46d", surface: "#fbf3ea", page: "#e9d3cc" },
  modern: { primary: "#16382c", accent: "#8f4320", line: "#16382c", surface: "#fffdf8", page: "#e7dac7" },
  pastel: { primary: "#8c4a5a", accent: "#7d5a20", line: "#d9b98a", surface: "#fff8f4", page: "#f6dfda" },
  noir: { primary: "#d9b873", accent: "#d9b873", line: "#b8955a", surface: "#1d1f1e", page: "#121413" },
  sky: { primary: "#2f5573", accent: "#3b5f7c", line: "#a9bfd0", surface: "#f9fbfb", page: "#dde8ee" },
  seasonal: { primary: "#55542a", accent: "#8c4420", line: "#a8894f", surface: "#fbf4e6", page: "#eadcc0" },
};

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** `amount` (0–1) of b mixed into a. */
export const mix = (a: string, b: string, amount: number) => {
  const to = rgb(b);
  return "#" + rgb(a).map((v, i) => Math.round(v + (to[i] - v) * amount).toString(16).padStart(2, "0")).join("");
};
const luminance = (hex: string) => {
  const [r, g, b] = rgb(hex).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** WCAG contrast ratio, 1–21. */
export const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
/** Text for a filled button: the site's cream or ink, or plain white or black on mid-tones where those are too weak. */
const textOn = (bg: string) =>
  [CREAM, INK].find((c) => contrast(c, bg) >= 4.5) ?? (contrast("#ffffff", bg) >= 4.5 ? "#ffffff" : "#000000");
/** The colour itself, or the nearest darker/lighter shade of it with at least this contrast on every background given. */
function shade(color: string, ratio: number, ...on: string[]) {
  const end = luminance(on[0]) > 0.18 ? "#000000" : "#ffffff";
  for (let i = 0; i < 50; i++) {
    const c = mix(color, end, i / 50);
    if (on.every((bg) => contrast(c, bg) >= ratio)) return c;
  }
  return end;
}
const readable = (color: string, ...on: string[]) => shade(color, 4.5, ...on);
/** Mid-tones suit neither dark nor light text, so a card colour is moved to the nearer readable side. */
function readableSurface(color: string) {
  const light = luminance(color) > 0.18;
  let c = color;
  for (let i = 1; i <= 50 && (light ? luminance(c) < 0.6 : luminance(c) > 0.05); i++) c = mix(color, light ? "#ffffff" : "#000000", i / 50);
  return c;
}

/** Colour variables for an element with the design's .tpl-* class. Whatever the host picked, the text stays readable. */
export function themeStyle(template: TemplateId, colors: InviteColors = {}): CSSProperties {
  const base = TEMPLATE_COLORS[template];
  const surface = readableSurface(colors.surface ?? base.surface);
  const dark = luminance(surface) < 0.18;
  const ink = dark ? CREAM : INK;
  const page = colors.surface ? mix(surface, dark ? "#000000" : (colors.primary ?? base.primary), dark ? 0.3 : 0.1) : base.page;
  const card = mix(surface, page, 0.15); // cards are slightly see-through
  const line = colors.accent ?? base.line;
  // The strongest washes of colour the artwork puts behind the text (--tpl-art in globals.css).
  const washes = [mix(card, colors.primary ?? base.primary, 0.1), mix(card, line, 0.12)];
  const primary = readable(colors.primary ?? base.primary, card);
  const vars: Record<string, string> = {
    "--tpl-page": page,
    "--tpl-wash": dark ? "0.15" : "0.75", // strength of the light spots behind the cards
    "--tpl-accent": readable(colors.accent ?? base.accent, card, ...washes),
    "--tpl-line": line,
    "--primary": primary,
    "--primary-foreground": textOn(primary),
  };
  // The site's own colours already suit its cream cards; any other card colour needs its own set.
  if (surface !== CREAM) {
    const tint = (amount: number) => mix(surface, ink, amount);
    const [red, wine, green] = ["#a02c22", "#6e2438", "#1f4a3e"].map((c) => readable(c, card, mix(surface, c, 0.15)));
    Object.assign(vars, {
      "--tpl-text": ink, "--foreground": ink, "--heading": ink, "--card-foreground": ink,
      "--secondary-foreground": ink, "--accent-foreground": ink,
      "--card": surface, "--background": page,
      "--muted": tint(0.08), "--secondary": tint(0.08), "--accent": tint(0.08), "--champagne": tint(0.1),
      "--muted-foreground": mix(ink, surface, 0.22), "--border": tint(0.18), "--input": tint(0.55),
      "--destructive": red, "--terracotta": wine, "--sage": green, "--sage-ink": green,
      "--terracotta-soft": mix(surface, "#6e2438", 0.15), "--sage-soft": mix(surface, "#1f4a3e", 0.15),
    });
  }
  return { ...vars, color: ink, colorScheme: dark ? "dark" : "light" } as CSSProperties;
}

/** Envelope of each event type: its paper and the foil line along the top flap. The seal, ribbon and flowers are pictures in public/envelopes. */
const ENVELOPES: Record<EventType, Record<"paper" | "trim", string>> = {
  wedding: { paper: "#ecdccb", trim: "#c9a86a" },
  christening: { paper: "#f0dfcf", trim: "#e0b9a8" },
  birthday: { paper: "#e0a9a1", trim: "#f0c9c0" },
  engagement: { paper: "#64202c", trim: "#d9b36a" },
  corporate: { paper: "#1f3a31", trim: "#38564b" },
  other: { paper: "#efe0d0", trim: "#c29a4c" },
};

/** Variables for the envelope. The host's button colour becomes its paper and the label colour its foil line. */
export function envelopeStyle(type: EventType, template: TemplateId, colors: InviteColors = {}): Record<`--env-${string}`, string> {
  const base = ENVELOPES[type];
  const page = (themeStyle(template, colors) as Record<string, string>)["--tpl-page"];
  const paper = shade(colors.primary ?? base.paper, 1.1, page); // enough to tell the envelope from the page
  return {
    "--env-paper": paper,
    "--env-side": mix(paper, "#000000", 0.08),
    "--env-flap": mix(paper, "#ffffff", 0.05),
    "--env-edge": mix(paper, textOn(paper), 0.2),
    "--env-ink": textOn(paper),
    "--env-trim": colors.accent ?? base.trim,
  };
}

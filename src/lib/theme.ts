import type { CSSProperties } from "react";
import { ART_TEMPLATES, type ArtTemplateId, type EventType, type TemplateId } from "./config";

/** The colours a host may change, as "#rrggbb". Unset ones come from the design. */
export const COLOR_KEYS = ["primary", "accent", "surface"] as const;
export type InviteColors = Partial<Record<(typeof COLOR_KEYS)[number], string>>;

const CREAM = "#faf5ec";
const INK = "#1c241f";

type DesignColors = Record<"primary" | "accent" | "line" | "surface" | "page", string>;

/**
 * Designs that are one picture, public/designs/<type>-<n>.webp, 376 units wide.
 * paper = the picture's own colour behind the text, where text is hardest to read.
 * slice = units from the top and from the bottom that keep their shape; only the plain row between them stretches with the card.
 * text = where the text starts below the top, ends above the bottom (units) and its side margin (share of the width).
 * sides = the ornaments halfway up the edges are a second picture, so they stay halfway on a card of any height.
 */
export const ART_DESIGNS: Record<ArtTemplateId, DesignColors & { paper: string; slice: [number, number]; text: [number, number, number]; sides?: true }> = {
  "art-wedding-1": { primary: "#7a3f45", accent: "#7a5520", line: "#c5a15a", surface: "#faf6eb", page: "#f3e6df", paper: "#faf6eb", slice: [180, 179], text: [62, 70, 0.13] },
  "art-wedding-2": { primary: "#3f4640", accent: "#5a5c52", line: "#a9aba2", surface: "#f7f5f1", page: "#eceae3", paper: "#f7f5f1", slice: [160, 162], text: [62, 62, 0.13] },
  "art-wedding-3": { primary: "#dcc083", accent: "#e3c88e", line: "#c9a765", surface: "#1b345a", page: "#10233f", paper: "#1c365a", slice: [151, 151], text: [78, 62, 0.15], sides: true },
  "art-wedding-4": { primary: "#dcc083", accent: "#e3c88e", line: "#c9a765", surface: "#18443a", page: "#0f2f28", paper: "#18443a", slice: [151, 151], text: [62, 62, 0.14] },
  "art-wedding-5": { primary: "#8f432b", accent: "#8f432b", line: "#c27a60", surface: "#f6ece1", page: "#ead2c5", paper: "#f6ece1", slice: [150, 152], text: [70, 40, 0.18] },
  "art-wedding-6": { primary: "#d9b873", accent: "#dcc083", line: "#c0a05f", surface: "#292a29", page: "#171817", paper: "#383938", slice: [95, 95], text: [62, 62, 0.16], sides: true },
  "art-christening-1": { primary: "#56602f", accent: "#73591f", line: "#c9a765", surface: "#faf9f6", page: "#eeeee0", paper: "#faf9f6", slice: [187, 185], text: [84, 70, 0.13] },
  "art-christening-2": { primary: "#2f5573", accent: "#365a77", line: "#9db8cc", surface: "#edf5fb", page: "#d5e5f0", paper: "#deedf5", slice: [163, 150], text: [66, 62, 0.13] },
  "art-christening-3": { primary: "#8c4a5a", accent: "#8c4a5a", line: "#d3a85f", surface: "#fdf1f0", page: "#f6d9d8", paper: "#fdf1f0", slice: [189, 188], text: [126, 110, 0.18] },
  "art-christening-4": { primary: "#46553a", accent: "#4d5b41", line: "#98a58a", surface: "#f4f4e9", page: "#e2e6d5", paper: "#f4f4e9", slice: [150, 152], text: [66, 62, 0.13] },
  "art-christening-5": { primary: "#6b4f24", accent: "#76571f", line: "#c9a765", surface: "#faf7ee", page: "#efe7d3", paper: "#faf7ee", slice: [160, 142], text: [96, 30, 0.18] },
  "art-christening-6": { primary: "#7d4b2c", accent: "#7d4b2c", line: "#bd9470", surface: "#f7efe3", page: "#e9d5bf", paper: "#f7efe3", slice: [157, 147], text: [90, 70, 0.17] },
  "art-birthday-1": { primary: "#8c4a1c", accent: "#8f4a1a", line: "#d99a5b", surface: "#fdf4e5", page: "#f6e3c8", paper: "#fdf4e5", slice: [88, 219], text: [62, 130, 0.13] },
  "art-birthday-2": { primary: "#a63a50", accent: "#a63a50", line: "#e0888f", surface: "#fffdf1", page: "#fbe9d9", paper: "#fffdf1", slice: [195, 147], text: [66, 70, 0.13] },
  "art-birthday-3": { primary: "#5a3aa0", accent: "#5b3a9c", line: "#a78be0", surface: "#f1eafa", page: "#d9c8f2", paper: "#e0c8f4", slice: [168, 152], text: [62, 60, 0.15] },
  "art-birthday-4": { primary: "#8c4a5a", accent: "#7c5426", line: "#d3a977", surface: "#f9efea", page: "#f1d9d5", paper: "#f9efea", slice: [180, 184], text: [66, 70, 0.13] },
  "art-birthday-5": { primary: "#dcc083", accent: "#e3c88e", line: "#c9a765", surface: "#162a46", page: "#0d1b30", paper: "#193455", slice: [151, 151], text: [100, 66, 0.16] },
  "art-birthday-6": { primary: "#efc98a", accent: "#f7e3bd", line: "#e2b36c", surface: "#5a2a1e", page: "#45201a", paper: "#864430", slice: [158, 162], text: [100, 70, 0.13] },
  "art-corporate-1": { primary: "#dcc083", accent: "#e3c88e", line: "#c9a765", surface: "#152846", page: "#0c1a30", paper: "#193456", slice: [152, 150], text: [100, 50, 0.15] },
  "art-corporate-2": { primary: "#d5dde2", accent: "#dbe3e8", line: "#a9b9c2", surface: "#14404f", page: "#0c2a35", paper: "#17535f", slice: [160, 145], text: [66, 62, 0.14] },
  "art-corporate-3": { primary: "#d9b873", accent: "#dcc083", line: "#b8955a", surface: "#161615", page: "#0c0c0c", paper: "#242424", slice: [103, 102], text: [100, 50, 0.14], sides: true },
  "art-corporate-4": { primary: "#dcc083", accent: "#e9d3a2", line: "#c9a765", surface: "#104438", page: "#0a2f27", paper: "#155745", slice: [195, 162], text: [66, 62, 0.13] },
  "art-corporate-5": { primary: "#efc98a", accent: "#f2d9a8", line: "#d9a868", surface: "#601624", page: "#430e19", paper: "#781e2c", slice: [160, 142], text: [80, 40, 0.13] },
  "art-corporate-6": { primary: "#d5e2ee", accent: "#d5e2ee", line: "#8fb0d0", surface: "#102b4d", page: "#0a1d36", paper: "#113860", slice: [190, 150], text: [66, 66, 0.14] },
  "art-other-1": { primary: "#3f5f50", accent: "#47614f", line: "#a5b89f", surface: "#fdf9ed", page: "#e6eadb", paper: "#fdf9ed", slice: [153, 150], text: [70, 62, 0.19] },
  "art-other-2": { primary: "#8c4426", accent: "#8c4426", line: "#c77d5c", surface: "#f5e6d5", page: "#e6d3be", paper: "#f5e6d5", slice: [160, 142], text: [132, 50, 0.13] },
  "art-other-3": { primary: "#dcc083", accent: "#e3c88e", line: "#c9a765", surface: "#17304f", page: "#0e2038", paper: "#17304f", slice: [150, 152], text: [106, 54, 0.14] },
  "art-other-4": { primary: "#2b3a57", accent: "#9a4427", line: "#c9a765", surface: "#f7f4ec", page: "#e6e0d6", paper: "#f7f4ec", slice: [170, 147], text: [66, 62, 0.18] },
  "art-other-5": { primary: "#d9b873", accent: "#dcc083", line: "#b8955a", surface: "#262624", page: "#151514", paper: "#2a2a28", slice: [160, 142], text: [78, 62, 0.14] },
  "art-other-6": { primary: "#3c5a2c", accent: "#4c6128", line: "#b5b04a", surface: "#f2f8f0", page: "#dfebd9", paper: "#eff7ef", slice: [160, 160], text: [78, 62, 0.13] },
};
export const isArt = (x: TemplateId): x is ArtTemplateId => (ART_TEMPLATES as readonly string[]).includes(x);

/**
 * Colours of each invitation design; frames, patterns and artwork are in globals.css (.tpl-*).
 * primary = buttons and bands, accent = small labels, line = frames and ornaments, surface = cards, page = behind them.
 * page and surface must both be light or both be dark: they share one text colour.
 */
export const TEMPLATE_COLORS: Record<TemplateId, DesignColors> = {
  ...ART_DESIGNS,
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
export function themeStyle(template: TemplateId, chosen: InviteColors = {}): CSSProperties {
  const art = isArt(template) ? ART_DESIGNS[template] : null;
  // A picture cannot change its background, so a card colour saved with an older design is ignored.
  const colors = art ? { ...chosen, surface: undefined } : chosen;
  const base = TEMPLATE_COLORS[template];
  const surface = readableSurface(colors.surface ?? base.surface);
  const dark = luminance(surface) < 0.18;
  const ink = dark ? CREAM : INK;
  const page = colors.surface ? mix(surface, dark ? "#000000" : (colors.primary ?? base.primary), dark ? 0.3 : 0.1) : base.page;
  const card = mix(surface, page, 0.15); // cards are slightly see-through
  const line = colors.accent ?? base.line;
  // The strongest washes of colour the artwork puts behind the text (--tpl-art in globals.css).
  const washes = art ? [art.paper] : [mix(card, colors.primary ?? base.primary, 0.1), mix(card, line, 0.12)];
  const primary = readable(colors.primary ?? base.primary, card);
  const vars: Record<string, string> = {
    "--tpl-page": page,
    "--tpl-wash": dark ? "0.15" : "0.75", // strength of the light spots behind the cards
    "--tpl-accent": readable(colors.accent ?? base.accent, card, ...washes),
    "--tpl-line": line,
    "--primary": primary,
    "--primary-foreground": textOn(primary),
  };
  if (art) {
    const file = `/designs/${template.slice(4)}`;
    Object.assign(vars, {
      "--art": `url(${file}.webp)`, "--art-sides": art.sides ? `url(${file}-sides.webp)` : "none",
      "--art-top": `${art.slice[0]}`, "--art-bottom": `${art.slice[1]}`,
      "--art-text-top": `${art.text[0]}`, "--art-text-bottom": `${art.text[1]}`, "--art-side": `${art.text[2]}`,
    });
  }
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

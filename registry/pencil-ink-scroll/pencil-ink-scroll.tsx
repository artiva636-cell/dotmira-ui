"use client";
/**
 * Pencil to Ink Scroll (Dotmira catalog)
 * Author: Dotmira
 * Source: Dotmira
 * License: MIT
 * Dotmira added this header.
 * License text:
 * MIT License
 * 
 * Copyright (c) 2026 Dotmira
 * 
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * 
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 * 
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

import * as React from "react";
import { useMotionValue, useMotionValueEvent, useScroll } from "motion/react";

import { cn } from "@/lib/utils";

/**
 * One ink line of an illustration: an SVG path (in the art's viewBox units), its weight (1 — normal) and whether it is
 * drawn with a ruler (even width, quick). A plain string is a normal freehand line.
 */
export type PencilInkStroke = string | { d: string; width?: number; ruler?: boolean };

/**
 * One flat colour area, laid under the ink. `color` is a theme variable name (`--chart-1`, `--card` …) or any CSS
 * colour; `tint` mixes it with the paper (1 — the full colour); `from` is the point the colour floods from.
 */
export type PencilInkFill = { d: string; color?: string; tint?: number; from?: [number, number] };

/** One shadow area: closed SVG path filled with hand hatching at `angle` degrees, `gap` units apart; `cross` adds a second set. */
export type PencilInkHatch = { d: string; angle?: number; gap?: number; cross?: boolean };

/**
 * An illustration in three layers, like a page on its way through a comics studio. Only `ink` is required: the blue
 * pencil is made from the ink lines (two unsure passes with overshoot), `sketch` adds construction lines that are never
 * inked, `fills` are the flat colours (back to front) and `hatch` the shadows. Paths are in `viewBox` units.
 */
export type PencilInkArt = {
  /** @default "0 0 400 300" */
  viewBox?: string;
  /** Final lines, in the order the inker draws them (not the order of the pencil). */
  ink: PencilInkStroke[];
  /** Construction lines that stay in pencil: axes, circles, guides. */
  sketch?: string[];
  fills?: PencilInkFill[];
  hatch?: PencilInkHatch[];
  /** Inks a panel border with a ruler first. @default true */
  frame?: boolean;
};

/** One panel of the page: a caption (real text) and its illustration. */
export type PencilInkPanel = { title: string; text?: string; art?: PencilInkArt };

/** Texts of the component itself, for other languages. */
export type PencilInkScrollLabels = {
  /** Hint under the controls: what the mouse does. */
  hint: string;
  /** The same hint on a touch screen. */
  hintTouch: string;
  previous: string;
  next: string;
  play: string;
  pause: string;
  /** Accessible name of the production strip (a slider). */
  strip: string;
  /** Names of the three stages: pencil, ink, colour. */
  stages: string[];
  /** One line about each stage, shown beside the strip on a wide screen. */
  notes: string[];
  /** Accessible name of the list of panels. */
  panels: string;
  /** Added to the name of every panel button: what Enter does. */
  panelAction: string;
};

export type PencilInkScrollProps = Omit<React.ComponentPropsWithoutRef<"section">, "children"> & {
  /** Panels of the page; an odd first panel spans the whole width. */
  panels?: PencilInkPanel[];
  /** Small line over the heading. */
  eyebrow?: string;
  heading?: string;
  /** Paragraph of the section (real text). */
  text?: string;
  /** Thickness of the ink lines (1 — normal). @default 1 */
  inkWeight?: number;
  /** Colour of the pencil (any CSS colour or a theme variable name). Default: a non-photo blue for the theme. */
  pencilColor?: string;
  /** Hatched shadows after the colour. @default true */
  hatching?: boolean;
  /**
   * Scroll length of the whole section (CSS length); the stage stays pinned for this length minus one screen.
   * Viewport units (vh, svh, dvh, lvh) are counted in heights of the pinned stage. @default about 3.2 screens
   */
  height?: string;
  labels?: Partial<PencilInkScrollLabels>;
  /**
   * The page answers the visitor: the pointer is an inking pen (lines under it are inked), a click or tap floods the
   * shape under it with colour and hatches its shadow, Enter on a panel inks it and then colours it; the production
   * strip is a slider (drag, arrows, Page Up/Down, Home, End). Scrolling the page takes control back. @default true
   */
  interactive?: boolean;
  /** When the visitor stops, the page goes from pencil to ink to colour by itself and back to the sketch. @default true */
  autoPlay?: boolean;
  className?: string;
};

type RGB = [number, number, number];
type Box = [number, number, number, number];
type Engine = {
  onScroll: () => void;
  grab: () => void;
  scrub: (p: number) => void;
  drop: () => void;
  next: (wrap?: boolean) => void;
  prev: () => void;
  goTo: (p: number) => void;
  nudge: (d: number) => void;
  toggle: () => void;
  setActive: (on: boolean) => void;
  /** The pointer came over a page that plays by itself or follows the scroll: back to pencil for the visitor. */
  invite: () => void;
  /** The pointer is over the page: a scroll that the visitor did not make does not take the page back. */
  hover: (on: boolean) => void;
  /** Back to pencil before a panel is inked by the keyboard or a click. */
  takePen: () => void;
  /** The visitor did something by hand: the loop waits. */
  handOn: () => void;
};

/* ---------------------------------------------------------------- example art */

const LIGHTHOUSE: PencilInkArt = {
  viewBox: "0 0 440 200",
  ink: [
    "M263 58 L250 152",
    "M279 58 L290 152",
    "M260 42 L271 30 L282 42",
    { d: "M258 42 H284", ruler: true },
    "M263 42 V58",
    "M279 42 V58",
    { d: "M256 58 H286", ruler: true },
    "M258 88 Q270 91 283 88",
    "M255 118 Q270 122 286 118",
    "M265 152 V139 Q270 132 275 139 V152",
    "M200 168 Q214 146 236 150 Q252 140 268 150 Q290 142 306 156 Q322 152 336 170",
    "M200 168 Q230 180 266 177 Q300 180 336 170",
    { d: "M214 162 Q224 156 232 160", width: 0.7 },
    { d: "M300 161 Q308 158 312 166", width: 0.7 },
    { d: "M84 104 V150", width: 0.8 },
    "M86 108 L110 146 H86",
    "M60 150 H106 L97 159 H69 Z",
    "M96 128 A34 34 0 0 1 164 128",
    { d: "M8 128 H252", ruler: true },
    { d: "M288 128 H432", ruler: true },
    "M18 168 q12 -7 24 0 t24 0 t24 0 t24 0",
    "M120 188 q12 -7 24 0 t24 0 t24 0 t24 0",
    "M346 184 q12 -7 24 0 t24 0 t24 0",
    { d: "M168 142 q10 -5 20 0 t20 0", width: 0.7 },
    { d: "M206 40 q7 -7 14 0 q7 -7 14 0", width: 0.8 },
    { d: "M222 22 q5 -5 10 0 q5 -5 10 0", width: 0.7 },
    { d: "M286 46 L436 16", ruler: true, width: 0.6 },
    { d: "M286 54 L436 84", ruler: true, width: 0.6 },
  ],
  sketch: [
    "M271 18 V168",
    "M96 128 A34 34 0 1 1 164 128 A34 34 0 1 1 96 128",
    "M244 152 H296",
    "M58 152 L84 100 L114 150",
    "M194 172 Q268 126 342 172",
    "M286 50 L436 50",
  ],
  fills: [
    { d: "M0 0 H440 V128 H0 Z", color: "--chart-2", tint: 0.3, from: [271, 48] },
    { d: "M0 128 H440 V200 H0 Z", color: "--chart-3", tint: 0.5, from: [130, 150] },
    { d: "M286 46 L440 15 V85 L286 54 Z", color: "--chart-4", tint: 0.4, from: [286, 50] },
    { d: "M96 128 A34 34 0 0 1 164 128 Z", color: "--chart-4", tint: 0.9 },
    {
      d: "M200 168 Q214 146 236 150 Q252 140 268 150 Q290 142 306 156 Q322 152 336 170 Q300 180 266 177 Q230 180 200 168 Z",
      color: "--muted-foreground",
      tint: 0.45,
    },
    { d: "M263 58 L250 152 H290 L279 58 Z", color: "--card", from: [270, 60] },
    { d: "M258 88 Q270 91 283 88 L286 118 Q270 122 255 118 Z", color: "--chart-1", tint: 0.9 },
    { d: "M265 152 V139 Q270 132 275 139 V152 Z", color: "--foreground", tint: 0.7 },
    { d: "M263 42 H279 V58 H263 Z", color: "--chart-4" },
    { d: "M260 42 L271 30 L282 42 Z", color: "--chart-1", tint: 0.9 },
    { d: "M86 108 L110 146 H86 Z", color: "--card" },
    { d: "M60 150 H106 L97 159 H69 Z", color: "--chart-1", tint: 0.8 },
  ],
  hatch: [
    { d: "M268 150 Q290 142 306 156 Q322 152 336 170 Q300 180 266 177 Z", angle: 50, gap: 3.6 },
    { d: "M273 58 H279 L290 152 H277 Z", angle: -65, gap: 3.2 },
    { d: "M104 131 H156 V150 H104 Z", angle: 0, gap: 4.2 },
  ],
};

const CUP: PencilInkArt = {
  viewBox: "0 0 216 200",
  ink: [
    "M62 92 Q64 146 92 156 H124 Q152 146 154 92",
    "M62 92 A46 12 0 1 1 154 92 A46 12 0 1 1 62 92",
    { d: "M68 95 A40 8 0 0 0 148 95", width: 0.7 },
    "M153 104 Q182 100 179 122 Q176 142 144 139",
    { d: "M151 114 Q168 110 168 122 Q167 131 148 129", width: 0.8 },
    "M108 122 C104 114 92 116 96 126 L108 136 L120 126 C124 116 112 114 108 122",
    "M30 160 A78 15 0 0 0 186 160",
    "M30 160 Q36 150 70 147",
    "M146 147 Q180 150 186 160",
    { d: "M70 162 A38 6 0 0 0 146 162", width: 0.7 },
    { d: "M92 80 C84 70 100 62 92 52 C86 44 96 40 93 34", width: 0.8 },
    { d: "M114 76 C106 64 124 56 116 46 C110 38 120 34 117 28", width: 0.8 },
    { d: "M136 82 C130 72 144 66 138 56", width: 0.8 },
    { d: "M150 14 H204 V66 H150 Z", ruler: true },
    { d: "M177 14 V66", ruler: true, width: 0.7 },
    { d: "M150 40 H204", ruler: true, width: 0.7 },
    { d: "M8 180 H208", ruler: true },
  ],
  sketch: ["M108 6 V196", "M62 92 V150 M154 92 V150", "M30 160 H186", "M62 92 H154", "M150 40 L204 14"],
  fills: [
    { d: "M0 0 H216 V180 H0 Z", color: "--chart-4", tint: 0.22, from: [40, 40] },
    { d: "M150 14 H204 V66 H150 Z", color: "--chart-2", tint: 0.45 },
    { d: "M0 180 H216 V200 H0 Z", color: "--chart-5", tint: 0.5 },
    { d: "M30 160 A78 15 0 1 0 186 160 A78 15 0 1 0 30 160 Z", color: "--card" },
    { d: "M62 92 Q64 146 92 156 H124 Q152 146 154 92 A46 12 0 0 1 62 92 Z", color: "--chart-1", tint: 0.85, from: [100, 130] },
    {
      d: "M153 104 Q182 100 179 122 Q176 142 144 139 L148 129 Q167 131 168 122 Q168 110 151 114 Z",
      color: "--chart-1",
      tint: 0.85,
    },
    { d: "M62 92 A46 12 0 1 1 154 92 A46 12 0 1 1 62 92 Z", color: "--chart-3", tint: 0.8 },
    { d: "M108 122 C104 114 92 116 96 126 L108 136 L120 126 C124 116 112 114 108 122 Z", color: "--card" },
  ],
  hatch: [
    { d: "M134 100 Q150 99 154 92 Q152 146 124 156 H116 Q140 138 134 100 Z", angle: 60, gap: 3.2 },
    { d: "M40 181 Q108 197 176 181 Z", angle: -40, gap: 3.4 },
  ],
};

const PLANE: PencilInkArt = {
  viewBox: "0 0 216 200",
  ink: [
    "M24 98 L192 56 L96 112 Z",
    "M96 112 L84 148 L192 56",
    { d: "M8 178 C40 190 64 152 44 142 C26 134 24 164 50 166 C70 168 78 142 90 130", width: 0.7 },
    "M116 176 C114 162 130 158 138 164 C142 150 164 150 168 164 C180 160 190 170 184 178 Z",
    "M140 124 C138 114 150 110 156 116 C160 106 176 106 178 116 C188 114 192 122 186 128 Z",
    "M160 26 A12 12 0 1 1 184 26 A12 12 0 1 1 160 26",
  ],
  sketch: ["M6 172 L206 46", "M24 98 L84 148", "M160 26 H184 M172 14 V38"],
  fills: [
    { d: "M0 0 H216 V200 H0 Z", color: "--chart-2", tint: 0.3, from: [192, 56] },
    { d: "M160 26 A12 12 0 1 1 184 26 A12 12 0 1 1 160 26 Z", color: "--chart-4", tint: 0.95 },
    { d: "M116 176 C114 162 130 158 138 164 C142 150 164 150 168 164 C180 160 190 170 184 178 Z", color: "--card" },
    { d: "M140 124 C138 114 150 110 156 116 C160 106 176 106 178 116 C188 114 192 122 186 128 Z", color: "--card" },
    { d: "M24 98 L192 56 L96 112 Z", color: "--card", from: [100, 92] },
    { d: "M96 112 L84 148 L192 56 Z", color: "--chart-1", tint: 0.6 },
  ],
  hatch: [
    { d: "M96 112 L84 148 L192 56 Z", angle: 35, gap: 3.4 },
    { d: "M116 176 C134 170 166 168 184 178 Z", angle: 0, gap: 2.8 },
  ],
};

/** The three example illustrations of the default page; usable as `art` of your own panels. */
export const PENCIL_INK_ART = { lighthouse: LIGHTHOUSE, cup: CUP, plane: PLANE } as const;
const DEFAULT_ARTS: PencilInkArt[] = [LIGHTHOUSE, CUP, PLANE];

const DEFAULT_PANELS: PencilInkPanel[] = [
  { title: "The keeper's light", text: "A tower, a rock and a long evening.", art: LIGHTHOUSE },
  { title: "Coffee before work", text: "Steam, a saucer and a quiet table.", art: CUP },
  { title: "First flight", text: "One sheet of paper and a good loop.", art: PLANE },
];

const DEFAULT_LABELS: PencilInkScrollLabels = {
  hint: "Move over the sketch to ink it · click a shape to colour it · drag the strip",
  hintTouch: "Slide a finger along a panel to ink it · tap a shape to colour it",
  previous: "Previous stage",
  next: "Next stage",
  play: "Draw by itself",
  pause: "Pause",
  strip: "Production stage",
  stages: ["Pencil", "Ink", "Colour"],
  notes: [
    "Blue pencil: loose lines, repeats and construction circles.",
    "Ink: the lines that matter, thick and thin, in a new order.",
    "Colour: flat theme colours, then hatched shadows.",
  ],
  panels: "Panels",
  panelAction: "Press Enter to ink, then colour this panel",
};

/* ---------------------------------------------------------------- timing and stages */

const STOPS = [0, 0.5, 1];
const INK_FROM = 0.03;
const INK_TO = 0.44;
const PENCIL_FROM = 0.36;
const PENCIL_TO = 0.47;
const COLOUR_FROM = 0.53;
const COLOUR_TO = 0.82;
const HATCH_FROM = 0.8;
const HATCH_TO = 0.98;
const STAGGER = 0.03; // panels follow each other a little
const INK_MS = 4600; // pencil → ink by itself
const COLOUR_MS = 3600; // ink → colour and shadows
const RETURN_MS = 2300;
const REWIND_MS = 700;
const HOLD_INK_MS = 900;
const HOLD_LAST_MS = 2600;
const HOLD_FIRST_MS = 1300;
const IDLE_HAND_MS = 3000;
const IDLE_SCROLL_MS = 3000;
const CALM_IDLE_MS = 4500;
const FIRST_START_MS = 400;
const BLEND_MS = 420;
const SNAP = 0.04;
const SNAP_MS = 260;
const SCROLL_TAKEBACK = 8;
const REAL_SCROLL_MS = 700;
const SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);
const SCREENS = 2.2;
const PEN_SPEED = 0.9; // viewBox units per ms: a line inked by hand
const FLOOD_MS = 620;
const HATCH_MS = 760;
const BRUSH = 13; // viewBox units around the nib that ink a line
const NIB = -0.62; // rad, angle of a broad nib: lines across it are thick, along it thin
const INK_BASE = 2.1;
const PAGE_PAD = 0.03;
const PAGE_GAP = 0.024;
const VIEWPORT_LENGTH = /^\s*(\d*\.?\d+)\s*(?:vh|svh|dvh|lvh)\s*$/i;
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const smooth = (t: number) => t * t * (3 - 2 * t);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeSine = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const span = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));
const stageOf = (p: number) => (p < 0.25 ? 0 : p < 0.75 ? 1 : 2);

function subscribeReduced(onChange: () => void) {
  const mq = window.matchMedia(REDUCED_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function usePrefersReducedMotion(): boolean {
  return React.useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED_QUERY).matches,
    () => false,
  );
}

/** A small seeded random, so the pencil wobbles the same way on every visit. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------------------------------------------------------- colours */

const BARE_HSL = /^-?[\d.]+(?:deg)?\s+[\d.]+%\s+[\d.]+%(?:\s*\/\s*[\d.]+%?)?$/;

/** Turns a theme value (a variable name, var(--x), bare Tailwind v3 HSL or any CSS colour) into RGB through one pixel. */
function makeColourProbe() {
  const cell = document.createElement("canvas");
  cell.width = 1;
  cell.height = 1;
  let pen: CanvasRenderingContext2D | null = null;
  try {
    pen = cell.getContext("2d", { willReadFrequently: true });
  } catch {
    pen = null;
  }
  return (css: CSSStyleDeclaration, raw: string | null | undefined): RGB | null => {
    if (!pen) return null;
    let value = (raw ?? "").trim();
    const variable = /^var\(\s*(--[\w-]+)/.exec(value)?.[1] ?? (value.startsWith("--") ? value : "");
    if (variable) value = css.getPropertyValue(variable).trim();
    if (!value) return null;
    if (BARE_HSL.test(value)) value = `hsl(${value})`;
    if (typeof CSS !== "undefined" && typeof CSS.supports === "function" && !CSS.supports("color", value)) return null;
    pen.clearRect(0, 0, 1, 1);
    pen.fillStyle = "#000";
    pen.fillStyle = value;
    pen.fillRect(0, 0, 1, 1);
    const d = pen.getImageData(0, 0, 1, 1).data;
    return d[3] > 8 ? [d[0], d[1], d[2]] : null;
  };
}

const blend = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgb = (c: RGB) => `rgb(${Math.round(c[0])} ${Math.round(c[1])} ${Math.round(c[2])})`;
const lightness = (c: RGB) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;

/** Colours of the chart tokens when a theme has none: a warm comic palette. */
const FALLBACK: Record<string, RGB> = {
  "--chart-1": [231, 110, 80],
  "--chart-2": [42, 157, 144],
  "--chart-3": [39, 71, 84],
  "--chart-4": [232, 196, 104],
  "--chart-5": [244, 164, 98],
};

/* ---------------------------------------------------------------- the page */

type Prepared = {
  key: string;
  title: string;
  text?: string;
  vb: { x: number; y: number; w: number; h: number };
  frame: boolean;
  ink: { d: string; width: number; ruler: boolean }[];
  sketch: string[];
  fills: { d: string; color: string; tint: number; from: [number, number] | null }[];
  hatch: { d: string; angle: number; gap: number; cross: boolean }[];
};

function parseViewBox(raw: string | undefined) {
  const n = (raw ?? "").trim().split(/[\s,]+/).map(Number);
  if (n.length === 4 && n.every(Number.isFinite) && n[2] > 0 && n[3] > 0) return { x: n[0], y: n[1], w: n[2], h: n[3] };
  return { x: 0, y: 0, w: 400, h: 300 };
}

function prepare(list: PencilInkPanel[] | undefined): Prepared[] {
  const src = list && list.length > 0 ? list : DEFAULT_PANELS;
  return src.map((panel, k) => {
    const art = panel.art ?? DEFAULT_ARTS[k % DEFAULT_ARTS.length];
    const vb = parseViewBox(art.viewBox);
    const ink = (art.ink ?? [])
      .map((s) => (typeof s === "string" ? { d: s, width: 1, ruler: false } : { d: s.d, width: s.width ?? 1, ruler: Boolean(s.ruler) }))
      .filter((s) => typeof s.d === "string" && s.d.trim().length > 0);
    // the panel border is ruled first, like on a real board
    if (art.frame !== false) {
      const a = vb.x + 3;
      const b = vb.y + 3;
      ink.unshift({ d: `M${a} ${b}H${vb.x + vb.w - 3}V${vb.y + vb.h - 3}H${a}Z`, width: 1.1, ruler: true });
    }
    return {
      key: `${k}-${panel.title}`,
      title: panel.title,
      text: panel.text,
      vb,
      frame: art.frame !== false,
      ink,
      sketch: (art.sketch ?? []).filter((d) => typeof d === "string" && d.trim()),
      fills: (art.fills ?? []).map((f) => ({ d: f.d, color: f.color ?? "", tint: clamp01(f.tint ?? 1), from: f.from ?? null })),
      hatch: (art.hatch ?? []).map((h) => ({ d: h.d, angle: h.angle ?? 45, gap: Math.max(1.5, h.gap ?? 4), cross: Boolean(h.cross) })),
    };
  });
}

/** Grid of the page: an odd first panel spans both columns; height of the page in its own widths (for fitting the stage). */
function pageLayout(panels: Prepared[]) {
  const n = panels.length;
  const spans = panels.map((_, i) => (n % 2 === 1 && i === 0 ? 2 : 1));
  const inner = 1 - 2 * PAGE_PAD;
  const aspect = (i: number) => panels[i].vb.w / panels[i].vb.h;
  let h = 2 * PAGE_PAD;
  let rows = 0;
  let i = 0;
  while (i < n) {
    if (spans[i] === 2) {
      h += inner / aspect(i);
      i += 1;
    } else {
      const w = (inner - PAGE_GAP) / 2;
      h += Math.max(w / aspect(i), i + 1 < n ? w / aspect(i + 1) : 0);
      i += 2;
    }
    rows += 1;
  }
  h += Math.max(0, rows - 1) * PAGE_GAP;
  return { ratio: h, spans };
}

/* ---------------------------------------------------------------- geometry (measured once in the browser) */

type Line = { xs: Float32Array; ys: Float32Array; ws: Float32Array; len: number; box: Box };
type PanelGeo = {
  lines: (Line | null)[];
  /** Where each ink line starts and ends inside the inking stage (0–1), by length: rulers go quicker. */
  windows: [number, number][];
  fillBoxes: (Box | null)[];
  hatchBoxes: (Box | null)[];
  hatchSegs: Float32Array[];
  pencil: string;
  sketch: string;
};

/** Points along every path of the page, from one hidden measuring path in the document (works in every engine). */
function measurePage(path: SVGPathElement, panels: Prepared[], inkWeight: number, coarse: boolean): PanelGeo[] | null {
  if (typeof path.getTotalLength !== "function" || typeof path.getPointAtLength !== "function") return null;
  const sample = (d: string, step: number) => {
    try {
      path.setAttribute("d", d);
      const len = path.getTotalLength();
      if (!Number.isFinite(len) || len <= 0) return null;
      const n = clamp(Math.ceil(len / step), 6, 360);
      const xs = new Float32Array(n + 1);
      const ys = new Float32Array(n + 1);
      for (let i = 0; i <= n; i++) {
        const p = path.getPointAtLength((len * i) / n);
        xs[i] = p.x;
        ys[i] = p.y;
      }
      return { xs, ys, len };
    } catch {
      return null;
    }
  };
  const boxOf = (xs: Float32Array, ys: Float32Array): Box => {
    let a = Infinity;
    let b = Infinity;
    let c = -Infinity;
    let e = -Infinity;
    for (let i = 0; i < xs.length; i++) {
      a = Math.min(a, xs[i]);
      b = Math.min(b, ys[i]);
      c = Math.max(c, xs[i]);
      e = Math.max(e, ys[i]);
    }
    return [a, b, c, e];
  };
  try {
    return panels.map((panel, k) => {
      const rnd = seeded(20261216 + k * 7919);
      const step = coarse ? 2.6 : 2;
      const lines: (Line | null)[] = panel.ink.map((stroke, i) => {
        const s = sample(stroke.d, step);
        if (!s) return null;
        const { xs, ys, len } = s;
        const n = xs.length - 1;
        const ws = new Float32Array(n + 1);
        const base = INK_BASE * inkWeight * stroke.width;
        const phase = rnd() * 6.28 + i;
        for (let j = 0; j <= n; j++) {
          if (stroke.ruler) {
            ws[j] = base * 0.82;
            continue;
          }
          const a = Math.max(0, j - 1);
          const b = Math.min(n, j + 1);
          const theta = Math.atan2(ys[b] - ys[a], xs[b] - xs[a]);
          const at = (len * j) / n;
          const nib = 0.42 + 0.58 * Math.abs(Math.sin(theta - NIB));
          const taper = (0.3 + 0.7 * smooth(Math.min(1, at / 7))) * (0.22 + 0.78 * smooth(Math.min(1, (len - at) / 11)));
          const press = 1 + 0.1 * Math.sin(at * 0.045 + phase);
          ws[j] = base * nib * taper * press;
        }
        return { xs, ys, ws, len, box: boxOf(xs, ys) };
      });

      // inking order: by length, rulers twice as quick, a little overlap like a hand moving on
      const weights = panel.ink.map((s, i) => (lines[i] ? (lines[i] as Line).len : 40) * (s.ruler ? 0.5 : 1) + 18);
      const total = weights.reduce((a, b) => a + b, 0) || 1;
      let run = 0;
      const windows = weights.map((w) => {
        const a = run / total;
        run += w;
        return [a, Math.min(1, run / total + 0.012)] as [number, number];
      });

      // the pencil: every ink line in two unsure passes with overshoot, rulers straight past the corners
      const parts: string[] = [];
      const f = (v: number) => v.toFixed(1);
      panel.ink.forEach((stroke, i) => {
        const line = lines[i];
        if (!line) {
          parts.push(stroke.d);
          return;
        }
        const { xs, ys } = line;
        const n = xs.length - 1;
        const tangent = (j: number) => {
          const a = Math.max(0, j - 1);
          const b = Math.min(n, j + 1);
          const tx = xs[b] - xs[a];
          const ty = ys[b] - ys[a];
          const l = Math.hypot(tx, ty) || 1;
          return [tx / l, ty / l] as const;
        };
        const pass = (from: number, to: number, amp: number, over: number, drift: number) => {
          const i0 = Math.floor(from * n);
          const i1 = Math.max(i0 + 1, Math.ceil(to * n));
          const f1 = 0.03 + rnd() * 0.03;
          const f2 = 0.1 + rnd() * 0.06;
          const p1 = rnd() * 6.28;
          const p2 = rnd() * 6.28;
          const pts: string[] = [];
          const [sx, sy] = tangent(i0);
          const [ex, ey] = tangent(i1);
          pts.push(`${f(xs[i0] - sx * over)} ${f(ys[i0] - sy * over)}`);
          for (let j = i0; j <= i1; j += 2) {
            const [tx, ty] = tangent(j);
            const at = (line.len * j) / n;
            const off = drift + amp * (0.6 * Math.sin(at * f1 + p1) + 0.4 * Math.sin(at * f2 + p2));
            pts.push(`${f(xs[j] - ty * off)} ${f(ys[j] + tx * off)}`);
          }
          pts.push(`${f(xs[i1] + ex * over)} ${f(ys[i1] + ey * over)}`);
          parts.push(`M${pts.join("L")}`);
        };
        if (stroke.ruler) {
          pass(0, 1, 0, 5 + rnd() * 4, 0);
          if (line.len > 40) pass(0.1, 0.9, 0, 2, 0.5);
          return;
        }
        pass(0, 1, 0.9, 2 + rnd() * 4, (rnd() - 0.5) * 0.8);
        if (line.len > 14) {
          const a = rnd() * 0.15;
          pass(a, Math.min(1, a + 0.65 + rnd() * 0.25), 1.5, 1.5, (rnd() - 0.5) * 2.2);
        }
        // a short hesitant scratch on the longer lines
        if (line.len > 110) {
          const a = 0.2 + rnd() * 0.5;
          pass(a, a + 0.1, 1.8, 0.5, (rnd() - 0.5) * 3);
        }
      });

      const fillBoxes = panel.fills.map((fill) => {
        const s = sample(fill.d, 4);
        return s ? boxOf(s.xs, s.ys) : null;
      });
      const hatchBoxes: (Box | null)[] = [];
      const hatchSegs = panel.hatch.map((h) => {
        const s = sample(h.d, 4);
        const box = s ? boxOf(s.xs, s.ys) : null;
        hatchBoxes.push(box);
        return box ? hatchLines(box, h.angle, h.gap, h.cross, rnd) : new Float32Array(0);
      });
      return { lines, windows, fillBoxes, hatchBoxes, hatchSegs, pencil: parts.join(""), sketch: panel.sketch.join(" ") };
    });
  } finally {
    path.setAttribute("d", "");
  }
}

/** Parallel lines over a box at `angle` (clipped to it), every other one drawn back, ends uneven like by hand. */
function hatchLines(box: Box, angle: number, gap: number, cross: boolean, rnd: () => number) {
  const out: number[] = [];
  const cx = (box[0] + box[2]) / 2;
  const cy = (box[1] + box[3]) / 2;
  const half = Math.hypot(box[2] - box[0], box[3] - box[1]) / 2 + 2;
  for (const deg of cross ? [angle, angle + 90] : [angle]) {
    const a = (deg * Math.PI) / 180;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    let flip = false;
    for (let c = -half + gap / 2; c <= half; c += gap) {
      const px = cx - dy * c;
      const py = cy + dx * c;
      let t0 = -Infinity;
      let t1 = Infinity;
      let ok = true;
      for (const [p, d, lo, hi] of [
        [px, dx, box[0], box[2]],
        [py, dy, box[1], box[3]],
      ] as const) {
        if (Math.abs(d) < 1e-9) {
          if (p < lo || p > hi) ok = false;
          continue;
        }
        const u = (lo - p) / d;
        const v = (hi - p) / d;
        t0 = Math.max(t0, Math.min(u, v));
        t1 = Math.min(t1, Math.max(u, v));
      }
      if (!ok || t1 - t0 < 1.5) continue;
      const s0 = t0 + rnd() * gap * 0.6 - 0.6;
      const s1 = t1 - rnd() * gap * 0.6 + 0.6;
      const a0 = [px + dx * s0, py + dy * s0];
      const a1 = [px + dx * s1, py + dy * s1];
      if (flip) out.push(a1[0], a1[1], a0[0], a0[1]);
      else out.push(a0[0], a0[1], a1[0], a1[1]);
      flip = !flip;
    }
  }
  return new Float32Array(out);
}

/** The ink line laid up to v (0–1): a filled ribbon whose width follows the nib angle, the pressure and the taper. */
function ribbon(line: Line, v: number): string {
  const { xs, ys, ws } = line;
  const last = xs.length - 1;
  const fpos = clamp01(v) * last;
  const k = Math.floor(fpos);
  const frac = fpos - k;
  const count = frac > 0.02 && k < last ? k + 2 : k + 1;
  if (v <= 0.0005 || count < 2) return "";
  const left: string[] = [];
  const right: string[] = [];
  let head = "";
  let tail = "";
  for (let i = 0; i < count; i++) {
    let x: number;
    let y: number;
    let w: number;
    let tx: number;
    let ty: number;
    if (i <= k) {
      x = xs[i];
      y = ys[i];
      w = ws[i];
      const a = Math.max(0, i - 1);
      const b = Math.min(last, i + 1);
      tx = xs[b] - xs[a];
      ty = ys[b] - ys[a];
    } else {
      x = xs[k] + (xs[k + 1] - xs[k]) * frac;
      y = ys[k] + (ys[k + 1] - ys[k]) * frac;
      w = ws[k] + (ws[k + 1] - ws[k]) * frac;
      tx = xs[k + 1] - xs[k];
      ty = ys[k + 1] - ys[k];
    }
    const tl = Math.hypot(tx, ty) || 1;
    tx /= tl;
    ty /= tl;
    const h = w / 2;
    left.push(`${(x - ty * h).toFixed(1)} ${(y + tx * h).toFixed(1)}`);
    right.push(`${(x + ty * h).toFixed(1)} ${(y - tx * h).toFixed(1)}`);
    if (i === 0) tail = `${(x - tx * h * 0.9).toFixed(1)} ${(y - ty * h * 0.9).toFixed(1)}`;
    if (i === count - 1) head = `${(x + tx * h * 0.9).toFixed(1)} ${(y + ty * h * 0.9).toFixed(1)}`;
  }
  right.reverse();
  return `M${tail}L${left.join("L")}L${head}L${right.join("L")}Z`;
}

/** The hatching of one shadow up to v (0–1): line after line, the last one partly. */
function hatchPath(segs: Float32Array, v: number): string {
  const m = segs.length / 4;
  if (m === 0 || v <= 0.001) return "";
  const fpos = clamp01(v) * m;
  const full = Math.floor(fpos);
  const frac = fpos - full;
  let d = "";
  for (let i = 0; i < Math.min(m, full + 1); i++) {
    const t = i < full ? 1 : frac;
    if (t <= 0.02) break;
    const x0 = segs[i * 4];
    const y0 = segs[i * 4 + 1];
    const x1 = x0 + (segs[i * 4 + 2] - x0) * t;
    const y1 = y0 + (segs[i * 4 + 3] - y0) * t;
    d += `M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  return d;
}

function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  const t = l2 > 1e-6 ? clamp01(((px - ax) * dx + (py - ay) * dy) / l2) : 0;
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

/** Point in an SVG shape (in its own units); the box when the browser cannot tell. */
function inShape(el: SVGGeometryElement | null | undefined, box: Box | null, x: number, y: number) {
  if (box && (x < box[0] || x > box[2] || y < box[1] || y > box[3])) return false;
  if (el && typeof el.isPointInFill === "function" && typeof DOMPoint !== "undefined") {
    try {
      return el.isPointInFill(new DOMPoint(x, y));
    } catch {
      /* fall through to the box */
    }
  }
  return Boolean(box);
}

/* ---------------------------------------------------------------- the visitor's own work */

type Hand = { v: number; to: number; at: number };
type FillHand = Hand & { x: number; y: number };
type PanelHand = { ink: Hand[]; fill: FillHand[]; hatch: Hand[] };
type Hands = { panels: PanelHand[]; keep: number; fade: { start: number; dur: number } | null };

const makeHands = (panels: Prepared[]): Hands => ({
  panels: panels.map((p) => ({
    ink: p.ink.map(() => ({ v: 0, to: 0, at: 0 })),
    fill: p.fills.map(() => ({ v: 0, to: 0, at: 0, x: 0, y: 0 })),
    hatch: p.hatch.map(() => ({ v: 0, to: 0, at: 0 })),
  })),
  keep: 1,
  fade: null,
});

function clearHands(h: Hands) {
  for (const p of h.panels) {
    for (const list of [p.ink, p.fill, p.hatch]) {
      for (const x of list) {
        x.v = 0;
        x.to = 0;
      }
    }
  }
  h.keep = 1;
  h.fade = null;
}

/** Scroll progress of the pinned range → the stage: it rests a moment on pencil, ink and colour. */
function scrollToProgress(p: number) {
  const at = clamp01(p) * (STOPS.length - 1);
  const i = Math.min(STOPS.length - 2, Math.floor(at));
  const k = smooth(clamp01((at - i - 0.1) / 0.8));
  return STOPS[i] + (STOPS[i + 1] - STOPS[i]) * k;
}

/* Frame of the pinned stage in container units: copy beside the page on a landscape stage of 40rem and more, copy
 * above it on a phone. The page fits the scene by its own height-to-width ratio (--pis-ratio). */
const STYLES = `
.dm-pis-stage{container-type:size;--pis-pencil:rgb(74 144 210);--pis-accent:currentColor}
.dm-pis-frame{box-sizing:border-box;display:grid;width:100%;height:100%;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;grid-template-areas:"copy" "scene" "ctrl";gap:2cqh;padding:3.5cqh 5cqw 3cqh}
.dm-pis-left{display:contents}
.dm-pis-copy{grid-area:copy;display:flex;min-width:0;flex-direction:column;gap:.45rem}
.dm-pis-ctrl{grid-area:ctrl;min-width:0}
.dm-pis-scene{grid-area:scene;position:relative;min-width:0;min-height:0;container-type:size;display:flex;align-items:center;justify-content:center}
.dm-pis-text{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.dm-pis-note{display:none}
@container (min-width: 40rem) and (min-aspect-ratio: 1/1){
.dm-pis-frame{grid-template-columns:minmax(0,31fr) minmax(0,69fr);grid-template-rows:minmax(0,1fr);grid-template-areas:"left scene";gap:3.5cqw;padding:5cqh 4cqw}
.dm-pis-left{grid-area:left;display:flex;min-width:0;flex-direction:column;justify-content:center;gap:1.6rem}
.dm-pis-text{display:block;overflow:visible}
.dm-pis-note{display:block}
}
.dm-pis-page{container-type:inline-size;position:relative;box-sizing:border-box;width:min(100%,calc(100cqh / var(--pis-ratio,1)));border:1px solid color-mix(in srgb,currentColor 14%,transparent);box-shadow:0 1px 2px rgb(0 0 0 / .08),0 18px 40px -18px rgb(0 0 0 / .4)}
.dm-pis-board{position:absolute;inset:1.4cqw;border:1px dashed var(--pis-pencil);opacity:.45;pointer-events:none}
.dm-pis-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:2.4cqw;margin:3cqw;align-items:start}
.dm-pis-panel{position:relative;display:block;width:100%;padding:0;overflow:hidden;border:0;outline:1px solid color-mix(in srgb,currentColor 12%,transparent);outline-offset:0;text-align:left;font:inherit;color:inherit;background:transparent}
.dm-pis-cap{position:absolute;left:2.6%;top:3.6%;max-width:min(56%,15rem);box-sizing:border-box;padding:.28em .55em .35em;border:1.5px solid currentColor;line-height:1.2;font-size:clamp(9px,1.7cqw,13px);pointer-events:none}
.dm-pis-cap-title{display:block;font-weight:700;letter-spacing:.06em;text-transform:uppercase}
.dm-pis-cap-text{display:block;margin-top:.15em;opacity:.8}
.dm-pis-nib{position:absolute;left:0;top:0;z-index:20;width:0;height:0;pointer-events:none;opacity:0;transition:opacity .15s}
.dm-pis-nib svg{position:absolute;left:-11px;top:-34px;transform-origin:11px 34px;transform:rotate(-32deg);overflow:visible}
.dm-pis-stage[data-on] .dm-pis-scene{-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.dm-pis-stage[data-on] .dm-pis-page{touch-action:pan-y}
.dm-pis-stage[data-on] .dm-pis-panel{cursor:crosshair}
@media (hover: hover) and (pointer: fine){.dm-pis-stage[data-on] .dm-pis-panel{cursor:none}}
.dm-pis-stage[data-drag],.dm-pis-stage[data-drag] *{cursor:grabbing!important}
.dm-pis-touch{display:none}
@media (hover: none){.dm-pis-mouse{display:none}.dm-pis-touch{display:inline}}
@keyframes dm-pis-hint{0%,100%{opacity:.72}50%{opacity:1}}
.dm-pis-stage[data-live] .dm-pis-hint{animation:dm-pis-hint 2.4s ease-in-out infinite}
@media (prefers-reduced-motion: reduce){.dm-pis-stage .dm-pis-hint{animation:none!important}.dm-pis-nib{transition:none}}
`;

/**
 * «Pencil, ink, colour»: the illustrations of a section go through the three stages of a comics page as the visitor
 * scrolls. First a non-photo blue pencil sketch with unsure repeats, overshooting lines and construction circles; then
 * the ink goes over the lines that matter, in its own order and with a broad nib (thick across, thin along, tapered
 * ends), while the pencil fades; then flat colours of the theme flood in layer by layer and the shadows are hatched.
 * Scrolling back takes the page back to the sketch.
 *
 * The page answers the visitor (`interactive`): the pointer is an inking pen — lines under it are inked on the spot —,
 * a click or tap floods the shape under it with its colour and hatches its shadow, Enter on a panel inks it and then
 * colours it, and the production strip is a slider. When the page plays by itself (`autoPlay`) and the pointer comes
 * over it, it goes back to pencil so the visitor can ink it. With reduced motion the page shows the finished colour
 * version at once; the strip, the buttons and the panels still switch the stages, without animation.
 *
 * Illustrations come as `art` of each panel: ink lines (required), construction lines, flat colour areas and shadow
 * areas, all SVG paths in the panel's viewBox — the pencil is made from the ink lines. Colours come from the theme
 * (--chart-1…5, card, foreground, muted-foreground), right in Tailwind CSS v3 (bare HSL tokens) and v4 projects in a
 * light and a dark theme. The section follows the window's own scrolling: place it in the normal flow of the page.
 */
export function PencilInkScroll({
  panels: panelsProp,
  eyebrow = "From pencil to page",
  heading = "Every page starts in blue pencil",
  text = "Scroll and the inker goes over the lines that matter, the pencil fades, flat colours land and the shadows are hatched in.",
  inkWeight = 1,
  pencilColor,
  hatching = true,
  height,
  labels: labelsProp,
  interactive = true,
  autoPlay = true,
  className,
  style,
  ...rest
}: PencilInkScrollProps) {
  const reduced = usePrefersReducedMotion();
  const labels = React.useMemo<PencilInkScrollLabels>(() => ({ ...DEFAULT_LABELS, ...labelsProp }), [labelsProp]);
  const panels = React.useMemo(() => prepare(panelsProp), [panelsProp]);
  const layout = React.useMemo(() => pageLayout(panels), [panels]);
  const uid = `pis${React.useId().replace(/[^A-Za-z0-9_-]/g, "")}`;

  const sectionRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const pageRef = React.useRef<HTMLDivElement>(null);
  const probeRef = React.useRef<HTMLSpanElement>(null);
  const measureRef = React.useRef<SVGPathElement>(null);
  const nibRef = React.useRef<HTMLDivElement>(null);
  const stripRef = React.useRef<HTMLDivElement>(null);
  const stripFillRef = React.useRef<HTMLDivElement>(null);
  const stripKnobRef = React.useRef<HTMLSpanElement>(null);
  const readRef = React.useRef<HTMLSpanElement>(null);
  const panelRefs = React.useRef<(HTMLElement | null)[]>([]);
  const pencilRefs = React.useRef<(SVGGElement | null)[]>([]);
  const pencilPathRefs = React.useRef<(SVGPathElement | null)[]>([]);
  const sketchPathRefs = React.useRef<(SVGPathElement | null)[]>([]);
  const inkRefs = React.useRef<(SVGPathElement | null)[][]>([]);
  const fillRefs = React.useRef<(SVGPathElement | null)[][]>([]);
  const floodRefs = React.useRef<(SVGCircleElement | null)[][]>([]);
  const hatchRefs = React.useRef<(SVGPathElement | null)[][]>([]);
  const hatchAreaRefs = React.useRef<(SVGPathElement | null)[][]>([]);
  const geoRef = React.useRef<PanelGeo[] | null>(null);
  const handsRef = React.useRef<Hands>(makeHands(panels));
  const engineRef = React.useRef<Engine | null>(null);
  const wakeRef = React.useRef<() => void>(() => {});
  const scrollRef = React.useRef({ p: 0 });
  const reducedRef = React.useRef(reduced);
  reducedRef.current = reduced;
  const settingsRef = React.useRef({ autoPlay, interactive });
  settingsRef.current = { autoPlay, interactive };
  const viewRef = React.useRef({ hatching, labels });
  viewRef.current = { hatching, labels };

  const [stageHeight, setStageHeight] = React.useState(0);
  const [stage, setStage] = React.useState(0);
  const [inView, setInView] = React.useState(false);
  const [pageVisible, setPageVisible] = React.useState(true);
  const [playing, setPlaying] = React.useState(false);

  const progress = useMotionValue(0);
  const { scrollY } = useScroll();

  const setRef = <T,>(store: React.MutableRefObject<(T | null)[][]>, k: number, i: number) => (el: T | null) => {
    (store.current[k] ??= [])[i] = el;
  };

  /** The visitor's own strokes and colours fade away with the page (ms; 0 — at once). */
  const fadeHands = React.useCallback((ms: number) => {
    const h = handsRef.current;
    if (ms <= 0) clearHands(h);
    else if (!h.fade) h.fade = { start: performance.now(), dur: ms };
    wakeRef.current();
  }, []);

  const onProgress = React.useCallback((p: number) => {
    const s = stageOf(p);
    setStage((prev) => (prev === s ? prev : s));
    wakeRef.current();
  }, []);

  // Progress of the pinned range from the section's own rectangles on every window scroll. While the page is drawn by
  // hand or by itself the engine decides (a real scroll hands control back to the page).
  const syncScroll = React.useCallback(() => {
    const section = sectionRef.current;
    const st = stageRef.current;
    if (!section || !st) return;
    const box = section.getBoundingClientRect();
    const range = box.height - st.getBoundingClientRect().height;
    const p = range > 0 ? clamp01(-box.top / range) : box.top <= 0 ? 1 : 0;
    scrollRef.current = { p };
    if (engineRef.current) engineRef.current.onScroll();
    else progress.set(reducedRef.current ? 1 : scrollToProgress(p));
  }, [progress]);

  // The production manager: scroll mode follows the page, hand mode is moved by the visitor or plays by itself.
  React.useEffect(() => {
    let raf = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let glide: { from: number; to: number | null; start: number; dur: number; ease: (t: number) => number; done?: () => void } | null = null;
    let mode: "scroll" | "hand" = "scroll";
    let handY = 0;
    let paused = false;
    let chosen = false; // play was pressed: runs even with autoPlay off
    let active = false;
    let started = false;
    let holding = false; // the strip is being dragged
    let walking = false; // the page is drawing itself right now
    let hovering = false; // the pointer is over the page
    let realScrollAt = -Infinity; // the last wheel, swipe or scrolling key of the visitor

    const calm = () => reducedRef.current;
    const scrollTarget = () => (calm() ? 1 : scrollToProgress(scrollRef.current.p));
    const stopTimer = () => {
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
    };
    const stopGlide = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      glide = null;
    };
    const wanted = () => settingsRef.current.autoPlay || chosen;
    const report = () => setPlaying(mode === "hand" && !paused && wanted() && !calm());
    const step = (now: number) => {
      raf = 0;
      if (!glide) return;
      const k = clamp01((now - glide.start) / glide.dur);
      const to = glide.to ?? scrollTarget();
      progress.set(glide.from + (to - glide.from) * glide.ease(k));
      if (k < 1) {
        raf = requestAnimationFrame(step);
        return;
      }
      const done = glide.done;
      glide = null;
      done?.();
    };
    const glideTo = (to: number | null, dur: number, done?: () => void, ease: (t: number) => number = easeInOut) => {
      stopGlide();
      const from = progress.get();
      const target = to ?? scrollTarget();
      if (dur <= 0 || Math.abs(target - from) < 1e-5) {
        progress.set(target);
        done?.();
        return;
      }
      glide = { from, to, start: performance.now(), dur, ease, done };
      raf = requestAnimationFrame(step);
    };
    const after = (ms: number, then: () => void) => {
      stopTimer();
      timer = setTimeout(() => {
        timer = undefined;
        then();
      }, ms);
    };
    const pullTime = (from: number, to: number) => (calm() ? 0 : Math.round(clamp(Math.abs(to - from) * 2600, 280, 1400)));
    const canRun = () => mode === "hand" && !paused && active && !holding && wanted();

    /** Pencil → ink, a breath, → colour and shadows, a longer look, then back to the sketch. */
    const walk = () => {
      if (!canRun()) return;
      if (calm()) {
        walking = false;
        fadeHands(0);
        glideTo(1, 0);
        return;
      }
      walking = true;
      const p = progress.get();
      if (p >= 1 - 1e-4) {
        fadeHands(RETURN_MS);
        glideTo(0, RETURN_MS, () => after(HOLD_FIRST_MS, walk));
        return;
      }
      const toInk = p < STOPS[1] - 1e-4;
      const next = toInk ? STOPS[1] : 1;
      const dur = Math.max(400, ((toInk ? INK_MS : COLOUR_MS) * (next - p)) / 0.5);
      glideTo(next, dur, () => after(toInk ? HOLD_INK_MS : HOLD_LAST_MS, walk), easeSine);
    };
    const settle = () => {
      stopTimer();
      if (!canRun()) return;
      after(calm() ? CALM_IDLE_MS : IDLE_HAND_MS, walk);
    };
    const armIdle = () => {
      stopTimer();
      if (mode !== "scroll" || !settingsRef.current.autoPlay || paused || !active || calm()) return;
      // the first start comes quickly, so the preview never rests on a still picture
      after(started ? IDLE_SCROLL_MS : FIRST_START_MS, () => {
        const st = stageRef.current;
        if (mode !== "scroll" || glide || !st) return;
        const box = st.getBoundingClientRect();
        const seen = Math.min(box.bottom, window.innerHeight) - Math.max(box.top, 0);
        if (box.height <= 0 || seen < box.height * 0.6) {
          armIdle();
          return;
        }
        started = true;
        takeOver();
        report();
        walk();
      });
    };
    const takeOver = () => {
      stopTimer();
      handY = window.scrollY;
      mode = "hand";
    };
    const byHand = () => {
      takeOver();
      walking = false;
      chosen = false;
      report();
    };
    const aim = () => (glide && glide.to !== null ? glide.to : progress.get());

    const engine: Engine = {
      onScroll() {
        if (mode === "hand") {
          // a scroll made by the host (not by a wheel, a swipe or a key) while the visitor draws keeps the page in hand
          if (holding || (hovering && performance.now() - realScrollAt > REAL_SCROLL_MS)) {
            handY = window.scrollY;
            return;
          }
          if (Math.abs(window.scrollY - handY) <= SCROLL_TAKEBACK) return;
          mode = "scroll";
          walking = false;
          chosen = false;
          report();
          stopTimer();
          fadeHands(calm() ? 0 : BLEND_MS);
          glideTo(null, calm() ? 0 : BLEND_MS);
        } else if (!glide) progress.set(scrollTarget());
        armIdle();
      },
      grab() {
        byHand();
        stopGlide();
        holding = true;
      },
      scrub(p) {
        progress.set(clamp01(p));
      },
      drop() {
        holding = false;
        const p = progress.get();
        const near = STOPS.reduce((a, b) => (Math.abs(b - p) < Math.abs(a - p) ? b : a), STOPS[0]);
        if (Math.abs(near - p) < SNAP) glideTo(near, calm() ? 0 : SNAP_MS, settle);
        else settle();
        report();
      },
      next(wrap = true) {
        byHand();
        const p = aim();
        const next = STOPS.find((v) => v > p + 1e-4);
        if (next !== undefined) glideTo(next, pullTime(progress.get(), next), settle);
        else if (wrap) {
          fadeHands(calm() ? 0 : RETURN_MS * 0.5);
          glideTo(0, calm() ? 0 : RETURN_MS * 0.5, settle);
        } else settle();
      },
      prev() {
        byHand();
        const p = aim();
        const prev = STOPS.filter((v) => v < p - 1e-4).pop();
        if (prev !== undefined) glideTo(prev, pullTime(progress.get(), prev), settle);
        else settle();
      },
      goTo(to) {
        byHand();
        const target = clamp01(to);
        glideTo(target, pullTime(progress.get(), target), settle);
      },
      nudge(d) {
        engine.goTo(aim() + d);
      },
      toggle() {
        if (mode === "hand" && !paused && wanted() && !calm()) {
          paused = true;
          walking = false;
          stopTimer();
          stopGlide();
          report();
          return;
        }
        paused = false;
        takeOver();
        chosen = true;
        report();
        stopGlide();
        walk();
      },
      setActive(on) {
        active = on;
        if (!on) {
          stopTimer();
          if (mode === "hand") {
            stopGlide();
            walking = false;
          }
        } else if (mode === "hand") settle();
        else armIdle();
        report();
      },
      invite() {
        if (calm()) return;
        // the page plays by itself or follows the scroll: it goes back to pencil (a stage set by hand stays)
        if (!walking && !(mode === "scroll" && aim() > 0.02)) return;
        byHand();
        fadeHands(REWIND_MS);
        glideTo(0, REWIND_MS, settle);
      },
      hover(on) {
        hovering = on;
        if (on && mode === "hand") handY = window.scrollY;
      },
      takePen() {
        byHand();
        if (progress.get() > 0.02 || (glide && glide.to !== 0)) glideTo(0, calm() ? 0 : REWIND_MS, settle);
        else settle();
      },
      handOn() {
        if (mode === "hand") {
          if (!walking && !glide) settle();
        } else armIdle();
      },
    };
    engineRef.current = engine;
    const real = () => {
      realScrollAt = performance.now();
    };
    const realKey = (e: KeyboardEvent) => {
      if (SCROLL_KEYS.has(e.key)) real();
    };
    window.addEventListener("wheel", real, { passive: true });
    window.addEventListener("touchmove", real, { passive: true });
    window.addEventListener("keydown", realKey);
    return () => {
      window.removeEventListener("wheel", real);
      window.removeEventListener("touchmove", real);
      window.removeEventListener("keydown", realKey);
      engineRef.current = null;
      stopGlide();
      stopTimer();
    };
  }, [progress, fadeHands]);

  useMotionValueEvent(scrollY, "change", syncScroll);
  useMotionValueEvent(progress, "change", onProgress);

  // The page: measured once per set of panels, then drawn only while something changes, only on screen and in a
  // visible tab (before the first paint, so nothing pops).
  useIsomorphicLayoutEffect(() => {
    const st = stageRef.current;
    const page = pageRef.current;
    const probe = probeRef.current;
    const ruler = measureRef.current;
    if (!st || !page || !probe || !ruler) return;

    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const geos = measurePage(ruler, panels, Math.max(0.2, inkWeight), coarse);
    geoRef.current = geos;
    handsRef.current = makeHands(panels);
    panels.forEach((_, k) => {
      const g = geos?.[k];
      if (!g) return;
      pencilPathRefs.current[k]?.setAttribute("d", g.pencil);
      sketchPathRefs.current[k]?.setAttribute("d", g.sketch);
    });

    let raf = 0;
    let last = 0;
    let onScreen = true;
    const shown = new Map<string, string>();

    const readColours = () => {
      const probeColour = makeColourProbe();
      const css = getComputedStyle(st);
      const panelStyle = panelRefs.current[0] ? getComputedStyle(panelRefs.current[0] as Element) : css;
      const ink = probeColour(panelStyle, panelStyle.color) ?? probeColour(css, css.color) ?? [20, 20, 20];
      const paper = probeColour(css, getComputedStyle(page).backgroundColor) ?? (lightness(ink) > 0.5 ? [16, 16, 16] : [255, 255, 255]);
      const dark = lightness(paper) < 0.45;
      const pencil = (pencilColor ? probeColour(css, pencilColor) : null) ?? (dark ? ([118, 176, 232] as RGB) : ([74, 144, 210] as RGB));
      const accent = probeColour(css, "--chart-1") ?? probeColour(css, getComputedStyle(probe).backgroundColor) ?? FALLBACK["--chart-1"];
      st.style.setProperty("--pis-pencil", rgb(pencil));
      st.style.setProperty("--pis-accent", rgb(accent));
      const resolve = (token: string, j: number): RGB => {
        const named = token.startsWith("--") ? token : /^var\(\s*(--[\w-]+)/.exec(token)?.[1] ?? "";
        if (named === "--card" || named === "--background") return probeColour(css, token) ?? paper;
        if (named === "--foreground" || named === "--card-foreground") return probeColour(css, token) ?? ink;
        const got = token ? probeColour(css, token) : null;
        if (got) return got;
        if (FALLBACK[named]) return FALLBACK[named];
        if (named === "--muted-foreground") return blend(ink, paper, 0.45);
        return Object.values(FALLBACK)[j % 5];
      };
      panels.forEach((panel, k) => {
        panel.fills.forEach((fill, j) => {
          const el = fillRefs.current[k]?.[j];
          if (el) el.setAttribute("fill", rgb(blend(paper, resolve(fill.color, j), fill.tint)));
        });
      });
    };

    /** Moves the visitor's own strokes on; true while anything is still moving. */
    const advanceHands = (dt: number, now: number) => {
      const h = handsRef.current;
      const calm = reducedRef.current;
      let moving = false;
      h.panels.forEach((ph, k) => {
        const g = geos?.[k];
        ph.ink.forEach((x, i) => {
          if (x.v >= x.to) return;
          moving = true;
          if (now < x.at) return;
          const len = g?.lines[i]?.len ?? 60;
          x.v = calm ? x.to : Math.min(x.to, x.v + (dt * PEN_SPEED) / Math.max(20, len));
        });
        for (const [list, ms] of [
          [ph.fill, FLOOD_MS],
          [ph.hatch, HATCH_MS],
        ] as const) {
          for (const x of list) {
            if (x.v >= x.to) continue;
            moving = true;
            if (now < x.at) continue;
            x.v = calm ? x.to : Math.min(x.to, x.v + dt / ms);
          }
        }
      });
      if (h.fade) {
        moving = true;
        const t = clamp01((now - h.fade.start) / h.fade.dur);
        h.keep = 1 - smooth(t);
        if (t >= 1) clearHands(h);
      }
      return moving;
    };

    const draw = (now: number) => {
      const dt = last ? Math.min(64, now - last) : 16;
      last = now;
      const moving = advanceHands(dt, now);
      const p = progress.get();
      const n = panels.length;
      const h = handsRef.current;
      const keep = h.keep;
      const hatchOn = viewRef.current.hatching;

      panels.forEach((panel, k) => {
        const g = geos?.[k] ?? null;
        const ph = h.panels[k];
        if (!ph) return;
        const q = clamp01(p * (1 + (n - 1) * STAGGER) - k * STAGGER);

        // ink
        const u = span(q, INK_FROM, INK_TO);
        let handLen = 0;
        let allLen = 0;
        panel.ink.forEach((stroke, i) => {
          const el = inkRefs.current[k]?.[i];
          if (!el) return;
          const line = g?.lines[i] ?? null;
          const win = g?.windows[i] ?? [i / panel.ink.length, (i + 1) / panel.ink.length];
          const mine = (ph.ink[i]?.v ?? 0) * keep;
          const v = Math.max(span(u, win[0], win[1]), mine);
          const len = line?.len ?? 60;
          handLen += mine * len;
          allLen += len;
          const key = `i${k}.${i}`;
          if (line) {
            const sig = (Math.round(v * (line.xs.length - 1) * 4) / 4).toFixed(2);
            if (shown.get(key) === sig) return;
            shown.set(key, sig);
            el.setAttribute("d", ribbon(line, v));
          } else {
            // no geometry: a plain stroke drawn by its dash
            const sig = v.toFixed(3);
            if (shown.get(key) === sig) return;
            shown.set(key, sig);
            el.setAttribute("d", stroke.d);
            el.setAttribute("fill", "none");
            el.setAttribute("stroke", "currentColor");
            el.setAttribute("stroke-width", String(INK_BASE * inkWeight * stroke.width * 0.8));
            el.setAttribute("stroke-linecap", "round");
            el.setAttribute("pathLength", "1");
            el.setAttribute("stroke-dasharray", "1 1");
            el.setAttribute("stroke-dashoffset", String(1 - v));
            el.setAttribute("visibility", v > 0.001 ? "visible" : "hidden");
          }
        });

        // the pencil fades as the ink is laid, by the stage or by the visitor's own inking
        const mineShare = allLen > 0 ? handLen / allLen : 0;
        const alpha = Math.min(1 - smooth(span(q, PENCIL_FROM, PENCIL_TO)), 1 - 0.78 * smooth(span(mineShare, 0.35, 1)));
        const pencil = pencilRefs.current[k];
        const pa = alpha.toFixed(3);
        if (pencil && shown.get(`p${k}`) !== pa) {
          shown.set(`p${k}`, pa);
          pencil.setAttribute("opacity", pa);
        }

        // flat colours flood in, back to front
        const cu = span(q, COLOUR_FROM, COLOUR_TO);
        const m = panel.fills.length;
        const dur = m > 1 ? clamp(2.4 / m, 0.2, 0.6) : 1;
        panel.fills.forEach((fill, j) => {
          const el = fillRefs.current[k]?.[j];
          const flood = floodRefs.current[k]?.[j];
          if (!el || !flood) return;
          const start = m > 1 ? (j / (m - 1)) * (1 - dur) : 0;
          const auto = span(cu, start, start + dur);
          const mine = (ph.fill[j]?.v ?? 0) * keep;
          const box = g?.fillBoxes[j] ?? [panel.vb.x, panel.vb.y, panel.vb.x + panel.vb.w, panel.vb.y + panel.vb.h];
          const byHand = mine > auto;
          const v = Math.max(auto, mine);
          const ox = byHand ? ph.fill[j].x : (fill.from?.[0] ?? (box[0] + box[2]) / 2);
          const oy = byHand ? ph.fill[j].y : (fill.from?.[1] ?? (box[1] + box[3]) / 2);
          const reach = Math.max(Math.hypot(box[0] - ox, box[1] - oy), Math.hypot(box[2] - ox, box[1] - oy), Math.hypot(box[0] - ox, box[3] - oy), Math.hypot(box[2] - ox, box[3] - oy)) + 2;
          const r = reach * easeOut(v);
          const sig = `${ox.toFixed(1)},${oy.toFixed(1)},${r.toFixed(1)}`;
          const key = `f${k}.${j}`;
          if (shown.get(key) === sig) return;
          shown.set(key, sig);
          flood.setAttribute("cx", ox.toFixed(1));
          flood.setAttribute("cy", oy.toFixed(1));
          flood.setAttribute("r", r.toFixed(1));
          el.setAttribute("visibility", r > 0.05 ? "visible" : "hidden");
        });

        // shadows are hatched last
        const hu = span(q, HATCH_FROM, HATCH_TO);
        const hm = panel.hatch.length;
        const hdur = hm > 1 ? clamp(1.6 / hm, 0.3, 0.8) : 1;
        panel.hatch.forEach((_, j) => {
          const el = hatchRefs.current[k]?.[j];
          const segs = g?.hatchSegs[j];
          if (!el || !segs) return;
          const start = hm > 1 ? (j / (hm - 1)) * (1 - hdur) : 0;
          const v = hatchOn ? Math.max(span(hu, start, start + hdur), (ph.hatch[j]?.v ?? 0) * keep) : 0;
          const sig = (Math.round(v * 400) / 400).toFixed(4);
          const key = `h${k}.${j}`;
          if (shown.get(key) === sig) return;
          shown.set(key, sig);
          el.setAttribute("d", hatchPath(segs, v));
        });
      });

      // the strip and its readout
      const pct = `${(p * 100).toFixed(2)}%`;
      if (shown.get("strip") !== pct) {
        shown.set("strip", pct);
        if (stripFillRef.current) stripFillRef.current.style.clipPath = `inset(0 ${(100 - p * 100).toFixed(2)}% 0 0)`;
        if (stripKnobRef.current) stripKnobRef.current.style.left = pct;
        const L = viewRef.current.labels;
        const step = Math.round(p * 100);
        const name = L.stages[stageOf(p)] ?? "";
        const strip = stripRef.current;
        if (strip && strip.getAttribute("aria-valuenow") !== String(step)) {
          strip.setAttribute("aria-valuenow", String(step));
          strip.setAttribute("aria-valuetext", `${name}, ${step}%`);
        }
        if (readRef.current) readRef.current.textContent = `${name} · ${step}%`;
      }
      return moving;
    };

    const live = () => onScreen && !document.hidden;
    const loop = (now: number) => {
      raf = 0;
      const more = draw(now);
      if (more && live()) raf = requestAnimationFrame(loop);
      else last = 0;
    };
    const wake = () => {
      if (!raf && live()) raf = requestAnimationFrame(loop);
    };
    wakeRef.current = wake;

    readColours();
    setStageHeight(st.offsetHeight);
    draw(performance.now());
    last = 0;

    const ac = new AbortController();
    const { signal } = ac;
    const sizeWatch =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            setStageHeight(st.offsetHeight);
            wake();
          });
    sizeWatch?.observe(st);
    const screenWatch =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(
            (entries) => {
              onScreen = entries.some((e) => e.isIntersecting);
              wake();
            },
            { rootMargin: "64px" },
          );
    screenWatch?.observe(page);
    const recolour = () => {
      readColours();
      wake();
    };
    const themeWatch = new MutationObserver(recolour);
    for (const node of [document.documentElement, document.body]) {
      if (node) themeWatch.observe(node, { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-mode"] });
    }
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", recolour, { signal });
    document.addEventListener("visibilitychange", wake, { signal });
    return () => {
      ac.abort();
      sizeWatch?.disconnect();
      screenWatch?.disconnect();
      themeWatch.disconnect();
      if (raf) cancelAnimationFrame(raf);
      wakeRef.current = () => {};
    };
  }, [panels, inkWeight, pencilColor, progress]);

  // Props that only change the picture: draw again.
  React.useEffect(() => {
    wakeRef.current();
  }, [hatching, labels, reduced]);

  useIsomorphicLayoutEffect(syncScroll, [stageHeight, syncScroll]);
  // With reduced motion the finished page shows at once.
  useIsomorphicLayoutEffect(() => {
    if (reduced) progress.set(1);
    else syncScroll();
  }, [reduced, progress, syncScroll]);

  // The page draws itself only while the section is on screen and the tab is visible.
  React.useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const onVisibility = () => setPageVisible(!document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver === "undefined") setInView(true);
    else {
      io = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)));
      io.observe(section);
    }
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      io?.disconnect();
    };
  }, []);
  React.useEffect(() => {
    engineRef.current?.setActive(inView && pageVisible);
  }, [inView, pageVisible]);
  const live = inView && pageVisible && !reduced;

  /* ------------------------------------------------------------ the visitor */

  /** Pointer → a panel and a point in its viewBox; a host that scales the preview (CSS zoom, transform) is divided out. */
  const locate = (clientX: number, clientY: number, only?: number) => {
    for (let k = 0; k < panels.length; k++) {
      if (only !== undefined && k !== only) continue;
      const el = panelRefs.current[k];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const fx = (clientX - r.left) / r.width;
      const fy = (clientY - r.top) / r.height;
      if (only === undefined && (fx < 0 || fx > 1 || fy < 0 || fy > 1)) continue;
      const W = el.offsetWidth || r.width;
      const H = el.offsetHeight || r.height;
      const vb = panels[k].vb;
      const s = Math.max(W / vb.w, H / vb.h); // the art covers its panel (slice)
      return { k, x: vb.x + (fx * W - (W - vb.w * s) / 2) / s, y: vb.y + (fy * H - (H - vb.h * s) / 2) / s };
    }
    return null;
  };

  /** The nib inks every line it passes over (between the last point and this one). */
  const inkNear = (k: number, ax: number, ay: number, bx: number, by: number) => {
    const g = geoRef.current?.[k];
    const ph = handsRef.current.panels[k];
    if (!g || !ph) return false;
    // strokes of an earlier visit still fading away make room for new ones at once
    if (handsRef.current.fade) clearHands(handsRef.current);
    const now = performance.now();
    const x0 = Math.min(ax, bx) - BRUSH;
    const x1 = Math.max(ax, bx) + BRUSH;
    const y0 = Math.min(ay, by) - BRUSH;
    const y1 = Math.max(ay, by) + BRUSH;
    let hit = false;
    g.lines.forEach((line, i) => {
      const h = ph.ink[i];
      if (!line || !h || h.to >= 1) return;
      const [a, b, c, d] = line.box;
      if (c < x0 || a > x1 || d < y0 || b > y1) return;
      for (let j = 0; j < line.xs.length; j += 2) {
        if (distToSegment(line.xs[j], line.ys[j], ax, ay, bx, by) < BRUSH) {
          h.to = 1;
          h.at = now;
          hit = true;
          break;
        }
      }
    });
    if (hit) wakeRef.current();
    return hit;
  };

  /** A click floods the shape under it with its colour, from that point, and then hatches its shadow. */
  const fillAt = (k: number, x: number, y: number) => {
    const g = geoRef.current?.[k];
    const ph = handsRef.current.panels[k];
    if (!g || !ph) return false;
    const els = fillRefs.current[k] ?? [];
    let hit = -1;
    for (let j = panels[k].fills.length - 1; j >= 0; j--) {
      if (inShape(els[j], g.fillBoxes[j], x, y)) {
        hit = j;
        break;
      }
    }
    if (hit < 0) return false;
    if (handsRef.current.fade) clearHands(handsRef.current);
    const now = performance.now();
    const f = ph.fill[hit];
    let changed = false;
    if (f.to < 1 || f.v * handsRef.current.keep < 0.999) {
      changed = true;
      f.v = 0;
      f.to = 1;
      f.at = now;
      f.x = x;
      f.y = y;
    }
    const shape = els[hit];
    panels[k].hatch.forEach((_, j) => {
      const box = g.hatchBoxes[j];
      const area = hatchAreaRefs.current[k]?.[j];
      const centre = box ? inShape(shape, g.fillBoxes[hit], (box[0] + box[2]) / 2, (box[1] + box[3]) / 2) : false;
      if (inShape(area, box, x, y) || centre) {
        const h = ph.hatch[j];
        if (h.to < 1) {
          changed = true;
          h.to = 1;
          h.at = now + FLOOD_MS * 0.6;
        }
      }
    });
    if (changed) wakeRef.current();
    return changed;
  };

  /** Enter on a panel (or a click where colour cannot go): ink it all, then colour it all, then back to pencil. */
  const cyclePanel = (k: number) => {
    const g = geoRef.current?.[k];
    const ph = handsRef.current.panels[k];
    if (!ph) return;
    const h = handsRef.current;
    if (h.fade) clearHands(h);
    const now = performance.now();
    const calm = reducedRef.current;
    const inked = ph.ink.every((x) => x.to >= 1);
    const coloured = ph.fill.every((x) => x.to >= 1) && ph.hatch.every((x) => x.to >= 1);
    if (!inked) {
      ph.ink.forEach((x, i) => {
        if (x.to >= 1) return;
        x.to = 1;
        x.at = now + (calm ? 0 : (g?.windows[i]?.[0] ?? i / ph.ink.length) * 1200);
      });
    } else if (!coloured) {
      ph.fill.forEach((x, j) => {
        if (x.to >= 1) return;
        const fill = panels[k].fills[j];
        const box = g?.fillBoxes[j];
        x.to = 1;
        x.at = now + (calm ? 0 : j * 110);
        x.x = fill.from?.[0] ?? (box ? (box[0] + box[2]) / 2 : 0);
        x.y = fill.from?.[1] ?? (box ? (box[1] + box[3]) / 2 : 0);
      });
      ph.hatch.forEach((x, j) => {
        if (x.to >= 1) return;
        x.to = 1;
        x.at = now + (calm ? 0 : ph.fill.length * 110 + FLOOD_MS * 0.5 + j * 140);
      });
    } else {
      for (const list of [ph.ink, ph.fill, ph.hatch]) {
        for (const x of list) {
          x.v = 0;
          x.to = 0;
        }
      }
    }
    wakeRef.current();
  };

  const savedSelect = React.useRef<string | null>(null);
  const lockSelection = (on: boolean) => {
    const root = document.documentElement;
    if (on && savedSelect.current === null) {
      savedSelect.current = root.style.userSelect;
      root.style.userSelect = "none";
      root.style.setProperty("-webkit-user-select", "none");
    } else if (!on && savedSelect.current !== null) {
      root.style.userSelect = savedSelect.current;
      root.style.setProperty("-webkit-user-select", savedSelect.current);
      savedSelect.current = null;
    }
  };
  React.useEffect(() => () => lockSelection(false), []);

  const lastPoint = React.useRef<{ k: number; x: number; y: number } | null>(null);
  const fingerDown = React.useRef<number | null>(null);
  const moveNib = (e: React.PointerEvent<HTMLDivElement>) => {
    const nib = nibRef.current;
    const page = pageRef.current;
    if (!nib || !page) return;
    if (e.pointerType === "touch") {
      nib.style.opacity = "0";
      return;
    }
    const r = page.getBoundingClientRect();
    const scale = page.offsetWidth > 0 && r.width > 0 ? r.width / page.offsetWidth : 1;
    const x = (e.clientX - r.left) / scale;
    const y = (e.clientY - r.top) / scale;
    nib.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    nib.style.opacity = locate(e.clientX, e.clientY) ? "1" : "0";
  };
  const pageHandlers = interactive
    ? {
        onPointerEnter(e: React.PointerEvent<HTMLDivElement>) {
          engineRef.current?.hover(true);
          if (e.pointerType !== "touch") engineRef.current?.invite();
          moveNib(e);
        },
        onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
          if (e.pointerType === "touch") {
            fingerDown.current = e.pointerId;
            engineRef.current?.invite();
          }
          lastPoint.current = locate(e.clientX, e.clientY);
        },
        onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
          moveNib(e);
          if (e.pointerType === "touch" && fingerDown.current !== e.pointerId) return;
          const at = locate(e.clientX, e.clientY);
          if (!at) {
            lastPoint.current = null;
            return;
          }
          const prev = lastPoint.current && lastPoint.current.k === at.k ? lastPoint.current : at;
          inkNear(at.k, prev.x, prev.y, at.x, at.y);
          engineRef.current?.handOn();
          lastPoint.current = at;
        },
        onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
          if (fingerDown.current === e.pointerId) fingerDown.current = null;
        },
        onPointerCancel(e: React.PointerEvent<HTMLDivElement>) {
          if (fingerDown.current === e.pointerId) fingerDown.current = null;
          lastPoint.current = null;
        },
        onPointerLeave() {
          engineRef.current?.hover(false);
          lastPoint.current = null;
          if (nibRef.current) nibRef.current.style.opacity = "0";
        },
      }
    : {};

  const onPanelClick = (k: number) => (e: React.MouseEvent<HTMLElement>) => {
    const engine = engineRef.current;
    // the keyboard (detail 0) and reduced motion: one whole stage of the panel at a time
    if (e.detail === 0 || reducedRef.current) {
      engine?.takePen();
      cyclePanel(k);
      engine?.handOn();
      return;
    }
    // a page already in colour goes back to pencil first, so the flood from the click point is seen
    if (progress.get() > COLOUR_FROM - 0.03) engine?.takePen();
    const at = locate(e.clientX, e.clientY, k);
    if (at && fillAt(k, at.x, at.y)) {
      engine?.handOn();
      return;
    }
    engine?.takePen();
    cyclePanel(k);
    engine?.handOn();
  };

  // The production strip: drag along it (the stage follows the pointer), press to go there; keys for the keyboard.
  const stripDrag = React.useRef<{ id: number; x0: number; moved: boolean } | null>(null);
  const stripAt = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    return { p: r.width > 0 ? clamp01((e.clientX - r.left) / r.width) : 0, x: e.clientX, scale: el.offsetWidth > 0 ? r.width / el.offsetWidth : 1 };
  };
  const onStripKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") engine.nudge(0.02);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") engine.nudge(-0.02);
    else if (e.key === "PageUp") engine.next(false);
    else if (e.key === "PageDown") engine.prev();
    else if (e.key === "Home") engine.goTo(0);
    else if (e.key === "End") engine.goTo(1);
    else return;
    e.preventDefault();
  };

  const screens = height ? VIEWPORT_LENGTH.exec(height) : null;
  const sectionHeight = height
    ? screens && stageHeight > 0
      ? Math.max(1, Number(screens[1]) / 100) * stageHeight
      : height
    : stageHeight > 0
      ? (1 + SCREENS) * stageHeight
      : `${((1 + SCREENS) * 100).toFixed(0)}svh`;
  const PanelTag = interactive ? "button" : "div";

  return (
    <section ref={sectionRef} {...rest} className={cn("relative w-full", className)} style={{ ...style, height: sectionHeight }}>
      <style>{STYLES}</style>
      <div
        ref={stageRef}
        data-live={live ? "" : undefined}
        data-on={interactive ? "" : undefined}
        className="dm-pis-stage sticky top-0 isolate h-svh w-full overflow-hidden bg-background text-foreground"
      >
        <span ref={probeRef} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 size-px bg-primary opacity-0" />
        <svg aria-hidden="true" focusable="false" width="0" height="0" className="pointer-events-none invisible absolute left-0 top-0 overflow-hidden">
          <path ref={measureRef} d="" />
        </svg>
        <div className="dm-pis-frame">
          <div className="dm-pis-left">
            <div className="dm-pis-copy">
              {eyebrow ? <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted-foreground">{eyebrow}</p> : null}
              <h2 className="text-balance text-2xl font-semibold tracking-tight sm:text-4xl">{heading}</h2>
              {text ? <p className="dm-pis-text text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">{text}</p> : null}
            </div>
            <div className="dm-pis-ctrl flex flex-col gap-3">
              <div
                ref={stripRef}
                role="slider"
                tabIndex={interactive ? 0 : -1}
                aria-label={labels.strip}
                aria-orientation="horizontal"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={0}
                aria-valuetext={labels.stages[0]}
                aria-disabled={interactive ? undefined : true}
                onKeyDown={interactive ? onStripKey : undefined}
                onPointerDown={
                  interactive
                    ? (e) => {
                        if (e.pointerType === "mouse" && e.button !== 0) return;
                        const at = stripAt(e);
                        stripDrag.current = { id: e.pointerId, x0: at.x, moved: false };
                        try {
                          e.currentTarget.setPointerCapture(e.pointerId);
                        } catch {
                          /* capture is a convenience */
                        }
                      }
                    : undefined
                }
                onPointerMove={(e) => {
                  const drag = stripDrag.current;
                  if (!drag || drag.id !== e.pointerId) return;
                  const at = stripAt(e);
                  if (!drag.moved && Math.abs(at.x - drag.x0) / at.scale > 3) {
                    drag.moved = true;
                    engineRef.current?.grab();
                    stageRef.current?.setAttribute("data-drag", "");
                    lockSelection(true);
                  }
                  if (drag.moved) engineRef.current?.scrub(at.p);
                }}
                onPointerUp={(e) => {
                  const drag = stripDrag.current;
                  if (!drag || drag.id !== e.pointerId) return;
                  stripDrag.current = null;
                  if (drag.moved) {
                    stageRef.current?.removeAttribute("data-drag");
                    lockSelection(false);
                    engineRef.current?.drop();
                    return;
                  }
                  const p = stripAt(e).p;
                  const near = STOPS.reduce((a, b) => (Math.abs(b - p) < Math.abs(a - p) ? b : a), 0);
                  engineRef.current?.goTo(Math.abs(near - p) < 0.08 ? near : p);
                }}
                onPointerCancel={(e) => {
                  const drag = stripDrag.current;
                  if (!drag || drag.id !== e.pointerId) return;
                  stripDrag.current = null;
                  if (drag.moved) {
                    stageRef.current?.removeAttribute("data-drag");
                    lockSelection(false);
                    engineRef.current?.drop();
                  }
                }}
                className="relative cursor-pointer touch-none select-none rounded-[var(--radius)] py-2 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <div aria-hidden="true" className="relative mx-2 h-2 rounded-full bg-muted">
                  <div
                    ref={stripFillRef}
                    className="absolute inset-0 rounded-full"
                    style={{
                      background: "linear-gradient(to right, var(--pis-pencil), currentColor 50%, var(--pis-accent))",
                      clipPath: "inset(0 100% 0 0)",
                    }}
                  />
                  {STOPS.map((s) => (
                    <span
                      key={s}
                      className="absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-background ring-1 ring-foreground/30"
                      style={{ left: `${s * 100}%` }}
                    />
                  ))}
                  <span
                    ref={stripKnobRef}
                    className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-foreground bg-background shadow-sm"
                    style={{ left: "0%" }}
                  />
                </div>
                <div aria-hidden="true" className="mt-2.5 flex justify-between font-mono text-[11px] uppercase tracking-[0.16em]">
                  {labels.stages.slice(0, 3).map((name, i) => (
                    <span key={name} className={cn("transition-colors", i === stage ? "font-semibold text-foreground" : "text-muted-foreground")}>
                      {name}
                    </span>
                  ))}
                </div>
              </div>
              <p className="dm-pis-note min-h-[2lh] text-sm leading-snug text-muted-foreground">{labels.notes[stage] ?? ""}</p>
              {interactive ? (
                <div className="flex items-center gap-1.5">
                  <ControlButton label={labels.previous} onClick={() => engineRef.current?.prev()}>
                    <path d="M3 2.5v7" strokeWidth={1.6} className="stroke-current" />
                    <path d="M9.5 2.6v6.8L4.6 6z" className="fill-current" />
                  </ControlButton>
                  <ControlButton label={playing ? labels.pause : labels.play} onClick={() => engineRef.current?.toggle()}>
                    {playing ? (
                      <path d="M3.6 2.6h1.6v6.8H3.6zM6.8 2.6h1.6v6.8H6.8z" className="fill-current" />
                    ) : (
                      <path d="M3.8 2.4v7.2L9.6 6z" className="fill-current" />
                    )}
                  </ControlButton>
                  <ControlButton label={labels.next} onClick={() => engineRef.current?.next()}>
                    <path d="M2.5 2.6v6.8L7.4 6z" className="fill-current" />
                    <path d="M9 2.5v7" strokeWidth={1.6} className="stroke-current" />
                  </ControlButton>
                  <span ref={readRef} aria-hidden="true" className="ml-2 min-w-0 truncate font-mono text-xs tabular-nums text-muted-foreground">
                    {labels.stages[0]} · 0%
                  </span>
                </div>
              ) : null}
              {interactive ? (
                <p aria-hidden="true" className="dm-pis-hint font-mono text-[13px] leading-snug text-muted-foreground">
                  <span className="dm-pis-mouse">{labels.hint}</span>
                  <span className="dm-pis-touch">{labels.hintTouch}</span>
                </p>
              ) : null}
            </div>
          </div>

          <div className="dm-pis-scene">
            <div
              ref={pageRef}
              className="dm-pis-page bg-card text-card-foreground"
              style={{ "--pis-ratio": layout.ratio.toFixed(4) } as React.CSSProperties}
              {...pageHandlers}
            >
              <div aria-hidden="true" className="dm-pis-board" />
              <ol aria-label={labels.panels} className="dm-pis-grid m-0 list-none p-0">
                {panels.map((panel, k) => {
                  const vb = panel.vb;
                  const fillId = (j: number) => `${uid}-f${k}-${j}`;
                  const hatchId = (j: number) => `${uid}-h${k}-${j}`;
                  return (
                    <li key={panel.key} style={{ gridColumn: layout.spans[k] === 2 ? "1 / -1" : undefined, minWidth: 0 }}>
                      <PanelTag
                        ref={(el: HTMLElement | null) => {
                          panelRefs.current[k] = el;
                        }}
                        {...(interactive
                          ? { type: "button" as const, "aria-label": `${panel.title}. ${labels.panelAction}`, onClick: onPanelClick(k) }
                          : {})}
                        className="dm-pis-panel bg-card focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                        style={{ aspectRatio: `${vb.w} / ${vb.h}` }}
                      >
                        <svg
                          viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
                          preserveAspectRatio="xMidYMid slice"
                          aria-hidden="true"
                          focusable="false"
                          className="absolute inset-0 block size-full"
                        >
                          <defs>
                            {panel.frame ? (
                              <clipPath id={`${uid}-c${k}`}>
                                <rect x={vb.x + 3} y={vb.y + 3} width={Math.max(0, vb.w - 6)} height={Math.max(0, vb.h - 6)} />
                              </clipPath>
                            ) : null}
                            {panel.fills.map((_, j) => (
                              <clipPath key={j} id={fillId(j)}>
                                <circle ref={setRef(floodRefs, k, j)} cx="0" cy="0" r="0" />
                              </clipPath>
                            ))}
                            {panel.hatch.map((h, j) => (
                              <clipPath key={j} id={hatchId(j)}>
                                <path ref={setRef(hatchAreaRefs, k, j)} d={h.d} />
                              </clipPath>
                            ))}
                          </defs>
                          <g clipPath={panel.frame ? `url(#${uid}-c${k})` : undefined}>
                            {panel.fills.map((fill, j) => (
                              <path key={j} ref={setRef(fillRefs, k, j)} d={fill.d} fill="transparent" clipPath={`url(#${fillId(j)})`} visibility="hidden" />
                            ))}
                          </g>
                          <g
                            clipPath={panel.frame ? `url(#${uid}-c${k})` : undefined}
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={0.75 * inkWeight}
                            strokeLinecap="round"
                            opacity="0.78"
                          >
                            {panel.hatch.map((_, j) => (
                              <path key={j} ref={setRef(hatchRefs, k, j)} d="" clipPath={`url(#${hatchId(j)})`} />
                            ))}
                          </g>
                          <g
                            ref={(el) => {
                              pencilRefs.current[k] = el;
                            }}
                            fill="none"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            style={{ stroke: "var(--pis-pencil)" }}
                          >
                            <path
                              ref={(el) => {
                                sketchPathRefs.current[k] = el;
                              }}
                              d={panel.sketch.join(" ")}
                              strokeWidth={0.55}
                              opacity="0.5"
                            />
                            <path
                              ref={(el) => {
                                pencilPathRefs.current[k] = el;
                              }}
                              d={panel.ink.map((s) => s.d).join(" ")}
                              strokeWidth={0.7}
                              opacity="0.85"
                            />
                          </g>
                          <g fill="currentColor">
                            {panel.ink.map((_, i) => (
                              <path key={i} ref={setRef(inkRefs, k, i)} d="" />
                            ))}
                          </g>
                        </svg>
                        <span className="dm-pis-cap bg-card text-card-foreground">
                          <span className="dm-pis-cap-title font-mono">{panel.title}</span>
                          {panel.text ? <span className="dm-pis-cap-text">{panel.text}</span> : null}
                        </span>
                      </PanelTag>
                    </li>
                  );
                })}
              </ol>
              {interactive ? (
                <div ref={nibRef} aria-hidden="true" className="dm-pis-nib text-foreground">
                  <svg width="22" height="34" viewBox="0 0 22 34" focusable="false">
                    <path d="M11 34 L4.5 17 Q4 7 11 2 Q18 7 17.5 17 Z" className="fill-current stroke-card" strokeWidth="1.2" />
                    <path d="M11 33 V19" className="stroke-card" strokeWidth="1.1" />
                    <circle cx="11" cy="17" r="1.9" className="fill-card" />
                  </svg>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default PencilInkScroll;

function ControlButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="inline-flex size-8 shrink-0 items-center justify-center rounded-[var(--radius)] border border-border bg-background text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true" focusable="false">
        {children}
      </svg>
    </button>
  );
}

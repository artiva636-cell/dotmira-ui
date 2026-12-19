"use client";
/**
 * Stadium Card Stunt Hero (Dotmira catalog)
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
import { cn } from "@/lib/utils";

/** A call-to-action link of the hero. */
export type CardStuntAction = {
  /** Visible text of the link. */
  label: string;
  /** Link target. */
  href: string;
};

/** Simple figures the stand can show. */
export type CardStuntShape = "heart" | "star" | "ring" | "arrow" | "check";

/**
 * One picture of the show. A word (Latin letters A–Z, digits and a few signs, up to 7 characters), a figure repeated
 * across the stand, or a fan wave running over the blank stand. `label` is what screen readers hear when a visitor
 * switches to this picture; by default the word, the figure's name or "wave".
 */
export type CardStuntPicture =
  | { word: string; label?: string }
  | { shape: CardStuntShape; label?: string }
  | { wave: true; label?: string };

export type CardStuntHeroProps = {
  /** Small badge above the headline. Default: "Live shows · seat-by-seat cues". */
  eyebrow?: string;
  /** Main headline. Default: "Get the whole crowd moving as one". */
  heading?: string;
  /** Short line under the headline; "" hides it. */
  subheading?: string;
  /** Filled main action. Default: { label: "Plan a show", href: "#" }. */
  primaryAction?: CardStuntAction;
  /** Outlined second action. Default: { label: "See a live demo", href: "#" }. */
  secondaryAction?: CardStuntAction;
  /**
   * The show, picture by picture; it repeats by itself. Default: the word "HELLO", hearts, a wave, the word "ENCORE",
   * stars, a wave. Letters outside A–Z, 0–9 and ! ? . - + : ♥ are left out with a console warning (accents are
   * dropped: É becomes E); a word with nothing left becomes hearts.
   */
  pictures?: CardStuntPicture[];
  /** Seconds a word or a figure stays up once the cards have turned. Default: 3.4. */
  holdSeconds?: number;
  /** Colour of the accent cards (figures, the wave, cards the visitor turns), any CSS colour. Default: var(--chart-1), else the primary colour. */
  accentColor?: string;
  /**
   * Lets the visitor join the stand: cards under the moving pointer flinch and flip like fans who were bumped,
   * dragging (mouse, pen or a finger moved sideways) holds cards up as long as the button or finger stays down,
   * a click or tap starts a fan wave from that spot. Two buttons under the stand do the same from the keyboard.
   * Default: true.
   */
  interactive?: boolean;
  /** Short note under the stand telling what the pointer does; "" hides it. */
  hint?: string;
  /** Text of the button that starts a wave. Default: "Start a wave". */
  waveLabel?: string;
  /** Text of the button that brings the next picture. Default: "Next picture". */
  nextLabel?: string;
  /** Accessible name of the stand (it is drawn on a canvas). */
  standLabel?: string;
  /** Extra classes for the outer section. */
  className?: string;
};

type Paint = 0 | 1 | 2;
const BASE: Paint = 0;
const INK: Paint = 1;
const ACCENT: Paint = 2;

const DEFAULT_PRIMARY: CardStuntAction = { label: "Plan a show", href: "#" };
const DEFAULT_SECONDARY: CardStuntAction = { label: "See a live demo", href: "#" };
const DEFAULT_PICTURES: CardStuntPicture[] = [
  { word: "HELLO" },
  { shape: "heart" },
  { wave: true },
  { word: "ENCORE" },
  { shape: "star" },
  { wave: true },
];

/* The stand: 11 rows of cards; a word takes the 7 middle rows. */
const ROWS = 11;
const GLYPH_TOP = 2;
const MIN_COLS = 36;
const MAX_COLS = 48;
/** The top row is drawn this much smaller than the bottom one: the stand rises away from the field. */
const TOP_SCALE = 0.8;
/** Room above the top row for cards that are lifted, and below the bottom row, in card pitches. */
const HEAD_ROOM = 0.6;
const FOOT_ROOM = 0.2;
const MAX_DPR = 2;
const ROW_SCALES = Array.from({ length: ROWS }, (_, r) => TOP_SCALE + ((1 - TOP_SCALE) * r) / (ROWS - 1));
const ROW_SUM = ROW_SCALES.reduce((a, b) => a + b, 0);

/* Timing, ms unless named otherwise. */
const FLIP_MS = 360;
const FADE_MS = 220; // reduced motion: a card changes colour by a short cross-fade instead of a flip
/** A card rests at least this long between two flips: no card turns more than about twice a second. */
const DWELL_MS = 260;
const ROW_STEP_MS = 85; // a new picture runs over the stand row by row…
const COL_STEP_MS = 9; // …from the middle outwards…
const JITTER_MS = 80; // …and every fan is a little early or late
const BUILD_S = 1.6;
const WAVE_PICTURE_S = 4.2;
const WAVE_PASS_S = 3.2;
const TWITCH_MS = 720; // a bumped card shows its other side this long
const TWITCH_COOLDOWN_MS = 1400; // and cannot be bumped again before that
const BUMP_MS = 340;
const PAINT_KEEP_MS = 2400; // held-up cards go back down this long after the button or finger is released
const WAVE_SPEED = 15; // columns per second
const MAX_WAVES = 4;
const CLICK_SLOP = 8; // CSS px a press may move and still count as a click
const CLICK_MS = 650;
/* Reach of the pointer, in card pitches. */
const TWITCH_REACH = 1.6;
const PAINT_REACH = 0.85;
const NUDGE_REACH = 3;

/*
 * 5×7 letters (narrow signs are narrower); "#" is a raised card. Rows are separated by "/".
 */
const GLYPHS: Record<string, string> = {
  A: ".###./#...#/#...#/#####/#...#/#...#/#...#",
  B: "####./#...#/#...#/####./#...#/#...#/####.",
  C: ".###./#...#/#..../#..../#..../#...#/.###.",
  D: "####./#...#/#...#/#...#/#...#/#...#/####.",
  E: "#####/#..../#..../####./#..../#..../#####",
  F: "#####/#..../#..../####./#..../#..../#....",
  G: ".###./#...#/#..../#.###/#...#/#...#/.####",
  H: "#...#/#...#/#...#/#####/#...#/#...#/#...#",
  I: ".###./..#../..#../..#../..#../..#../.###.",
  J: "..###/...#./...#./...#./...#./#..#./.##..",
  K: "#...#/#..#./#.#../##.../#.#../#..#./#...#",
  L: "#..../#..../#..../#..../#..../#..../#####",
  M: "#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#",
  N: "#...#/#...#/##..#/#.#.#/#..##/#...#/#...#",
  O: ".###./#...#/#...#/#...#/#...#/#...#/.###.",
  P: "####./#...#/#...#/####./#..../#..../#....",
  Q: ".###./#...#/#...#/#...#/#.#.#/#..#./.##.#",
  R: "####./#...#/#...#/####./#.#../#..#./#...#",
  S: ".####/#..../#..../.###./....#/....#/####.",
  T: "#####/..#../..#../..#../..#../..#../..#..",
  U: "#...#/#...#/#...#/#...#/#...#/#...#/.###.",
  V: "#...#/#...#/#...#/#...#/#...#/.#.#./..#..",
  W: "#...#/#...#/#...#/#.#.#/#.#.#/#.#.#/.#.#.",
  X: "#...#/#...#/.#.#./..#../.#.#./#...#/#...#",
  Y: "#...#/#...#/.#.#./..#../..#../..#../..#..",
  Z: "#####/....#/...#./..#../.#.../#..../#####",
  "0": ".###./#...#/#..##/#.#.#/##..#/#...#/.###.",
  "1": "..#../.##../..#../..#../..#../..#../.###.",
  "2": ".###./#...#/....#/...#./..#../.#.../#####",
  "3": "#####/...#./..#../...#./....#/#...#/.###.",
  "4": "...#./..##./.#.#./#..#./#####/...#./...#.",
  "5": "#####/#..../####./....#/....#/#...#/.###.",
  "6": "..##./.#.../#..../####./#...#/#...#/.###.",
  "7": "#####/....#/...#./..#../.#.../.#.../.#...",
  "8": ".###./#...#/#...#/.###./#...#/#...#/.###.",
  "9": ".###./#...#/#...#/.####/....#/...#./.##..",
  "!": "#/#/#/#/#/./#",
  "?": ".###./#...#/....#/...#./..#../...../..#..",
  ".": "././././././#",
  "-": ".../.../.../###/.../.../...",
  "+": "...../..#../..#../#####/..#../..#../.....",
  ":": "./#/./././#/.",
  "♥": ".#.#./#####/#####/#####/.###./..#../.....",
  " ": ".../.../.../.../.../.../...",
};

type Glyph = { width: number; rows: string[] };
const GLYPH_TABLE: Record<string, Glyph> = Object.fromEntries(
  Object.entries(GLYPHS).map(([key, value]) => {
    const rows = value.split("/");
    return [key, { width: rows[0].length, rows }];
  }),
);

const warned = new Set<string>();
const warnOnce = (message: string) => {
  if (warned.has(message) || typeof console === "undefined") return;
  warned.add(message);
  console.warn(`[CardStuntHero] ${message}`);
};

/** Characters of a word that the stand can spell, already cut to the widest word the stand holds. */
function spell(word: string): string[] {
  const out: string[] = [];
  const plain = word.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();
  let width = 0;
  for (const ch of Array.from(plain)) {
    const glyph = GLYPH_TABLE[ch];
    if (!glyph) {
      warnOnce(`"${ch}" in "${word}" has no card letter and is left out.`);
      continue;
    }
    const next = width + (out.length ? 1 : 0) + glyph.width;
    if (next > MAX_COLS - 4) {
      warnOnce(`"${word}" is too long for the stand and is cut.`);
      break;
    }
    out.push(ch);
    width = next;
  }
  while (out.length && out[out.length - 1] === " ") out.pop();
  while (out.length && out[0] === " ") out.shift();
  return out;
}

const wordWidth = (chars: string[]) =>
  chars.reduce((sum, ch, k) => sum + GLYPH_TABLE[ch].width + (k ? 1 : 0), 0);

/** Pictures with their words spelled out; a word with nothing to spell turns into hearts. */
type Program = Array<{ kind: "word"; chars: string[]; label: string } | { kind: "shape"; shape: CardStuntShape; label: string } | { kind: "wave"; label: string }>;

function compile(pictures: CardStuntPicture[] | undefined): Program {
  const list = pictures && pictures.length ? pictures : DEFAULT_PICTURES;
  return list.map((p) => {
    if ("word" in p) {
      const chars = spell(String(p.word ?? ""));
      if (chars.length) return { kind: "word" as const, chars, label: p.label ?? chars.join("") };
      return { kind: "shape" as const, shape: "heart" as const, label: p.label ?? "heart" };
    }
    if ("shape" in p) return { kind: "shape" as const, shape: p.shape, label: p.label ?? p.shape };
    return { kind: "wave" as const, label: p.label ?? "wave" };
  });
}

function columnsFor(program: Program): number {
  let widest = 0;
  for (const p of program) if (p.kind === "word") widest = Math.max(widest, wordWidth(p.chars));
  return Math.min(MAX_COLS, Math.max(MIN_COLS, widest + 4));
}

/** Is the point (u right, v up, both about −1…1) inside the figure? */
function inside(shape: CardStuntShape, u: number, v: number): boolean {
  switch (shape) {
    case "heart": {
      const x = 1.1 * u;
      const y = 1.2 * v + 0.1;
      const a = x * x + y * y - 1;
      return a * a * a - x * x * y * y * y <= 0;
    }
    case "star": {
      // five points, one straight up: distance to the centre against the star's radius in that direction
      const w = v + 0.1;
      const angle = Math.atan2(u, w);
      const sector = (2 * Math.PI) / 5;
      const k = Math.abs(((((angle % sector) + sector) % sector) / sector) * 2 - 1); // 1 at a point, 0 between
      return Math.hypot(u, w) <= 0.52 + (1.1 - 0.52) * k;
    }
    case "ring": {
      const d = Math.hypot(u, v);
      return d >= 0.52 && d <= 1.02;
    }
    case "arrow":
      return (u >= -1 && u <= 0.05 && Math.abs(v) <= 0.3) || (u >= 0 && u <= 1 && Math.abs(v) <= 0.98 * (1 - u));
    case "check": {
      const seg = (ax: number, ay: number, bx: number, by: number) => {
        const dx = bx - ax;
        const dy = by - ay;
        const t = Math.max(0, Math.min(1, ((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy)));
        return Math.hypot(u - ax - t * dx, v - ay - t * dy);
      };
      return Math.min(seg(-0.85, 0.05, -0.3, -0.55), seg(-0.3, -0.55, 0.9, 0.75)) <= 0.23;
    }
  }
}

/** Colours of every card (row by row) for one picture. Pure: the server render and the canvas agree. */
function layoutPicture(picture: Program[number], cols: number): Uint8Array {
  const out = new Uint8Array(ROWS * cols).fill(BASE);
  if (picture.kind === "word") {
    let x = Math.floor((cols - wordWidth(picture.chars)) / 2);
    for (const ch of picture.chars) {
      const glyph = GLYPH_TABLE[ch];
      glyph.rows.forEach((row, r) => {
        for (let c = 0; c < glyph.width; c++) if (row[c] === "#") out[(GLYPH_TOP + r) * cols + x + c] = INK;
      });
      x += glyph.width + 1;
    }
  } else if (picture.kind === "shape") {
    // the figure repeated across the stand, the middle one in the accent colour
    const copies = Math.max(1, Math.floor((cols + 3) / 13));
    const middle = Math.floor(copies / 2);
    const half = (ROWS - 2) / 2 + 0.1;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < cols; c++) {
        const k = Math.min(copies - 1, Math.floor(((c + 0.5) * copies) / cols));
        const centre = ((k + 0.5) * cols) / copies - 0.5;
        if (inside(picture.shape, (c - centre) / half, ((ROWS - 1) / 2 - r) / half)) {
          out[r * cols + c] = k === middle ? ACCENT : INK;
        }
      }
    }
  }
  return out;
}

/** Small seeded random numbers, so every card keeps its own little lean and timing on every render. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type RGB = [number, number, number];
const BARE_HSL = /^-?[\d.]+(?:deg)?\s+[\d.]+%\s+[\d.]+%(?:\s*\/\s*[\d.]+%?)?$/;

/** Reads any CSS colour (a theme variable name, var(--x), bare Tailwind v3 HSL or a whole colour) as RGB 0–255. */
function colourReader() {
  const pixel = document.createElement("canvas");
  pixel.width = pixel.height = 1;
  const pen = pixel.getContext("2d", { willReadFrequently: true });
  return (style: CSSStyleDeclaration, value: string | undefined | null): RGB | null => {
    let text = (value ?? "").trim();
    const named = /^var\(\s*(--[\w-]+)\s*(?:,[^)]*)?\)$/.exec(text)?.[1] ?? (text.startsWith("--") ? text : "");
    if (named) text = style.getPropertyValue(named).trim();
    if (BARE_HSL.test(text)) text = `hsl(${text})`;
    if (!pen || !text) return null;
    if (typeof CSS !== "undefined" && typeof CSS.supports === "function" && !CSS.supports("color", text)) return null;
    pen.clearRect(0, 0, 1, 1);
    pen.fillStyle = "#000";
    pen.fillStyle = text;
    pen.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data;
    return a > 8 ? [r, g, b] : null;
  };
}

const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c: RGB) => `rgb(${Math.round(c[0])} ${Math.round(c[1])} ${Math.round(c[2])})`;
const distance = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 441.7;
const luma = (c: RGB) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
const ease = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
const other = (p: Paint): Paint => (p === ACCENT ? INK : ACCENT);

/** Shades of every card colour: 0 — facing the field, the last — edge-on in the middle of a flip. */
const SHADES = 8;

type Palette = { cards: string[][]; rail: string; shadow: string };

const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

/**
 * First screen with a stadium card stunt under the headline: a stand of a few hundred two-sided cards that turn row
 * by row, each fan a little early or late and leaning a little, to spell a word, then show a figure, then run a fan
 * wave, and the show repeats. The cards are drawn on one canvas with a pseudo-3D flip (the card narrows towards its
 * far edge and darkens while it turns).
 *
 * The visitor joins the stand (`interactive`): cards under the moving pointer flinch and flip like fans who were
 * bumped, the ones around it rise a little; dragging holds cards up until the button or finger is released; a click or
 * tap starts a fan wave from that spot. "Start a wave" and "Next picture" buttons do the same from the keyboard. The
 * show keeps running underneath and waits while cards are held up.
 *
 * With "reduce motion" the stand shows the first word and stays: no waves by itself, cards change colour by a short
 * cross-fade instead of turning, nothing rises; the pointer, the clicks and the buttons still work. The loop pauses
 * off screen and in hidden tabs. Without canvas the stand is a still grid of dots. Colours come from the theme
 * (foreground, background, --chart-1 or primary), so Tailwind CSS v3 and v4 themes both work, light and dark.
 */
export function CardStuntHero({
  eyebrow = "Live shows · seat-by-seat cues",
  heading = "Get the whole crowd moving as one",
  subheading = "Plan the show, cue every section and watch the stands answer in real time: one schedule for the stage, the screens and the seats.",
  primaryAction = DEFAULT_PRIMARY,
  secondaryAction = DEFAULT_SECONDARY,
  pictures,
  holdSeconds = 3.4,
  accentColor,
  interactive = true,
  hint = "Move to bump fans · drag to hold cards · click for a wave",
  waveLabel = "Start a wave",
  nextLabel = "Next picture",
  standLabel = "A stadium stand of cards that turn row by row into words and pictures",
  className,
}: CardStuntHeroProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const headingId = `cst-heading-${uid}`;
  const hintId = `cst-hint-${uid}`;

  const rootRef = React.useRef<HTMLElement>(null);
  const standRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const probeRef = React.useRef<HTMLSpanElement>(null);
  const controlsRef = React.useRef<{ wave: () => void; next: () => string } | null>(null);

  const programKey = JSON.stringify(pictures ?? null);
  const program = React.useMemo(
    () => compile((JSON.parse(programKey) as CardStuntPicture[] | null) ?? undefined),
    [programKey],
  );
  const cols = columnsFor(program);
  const hold = Number.isFinite(holdSeconds) ? Math.min(30, Math.max(0.5, holdSeconds)) : 3.4;

  const [drawn, setDrawn] = React.useState(false);
  const [fallback, setFallback] = React.useState(false);
  const [stillIndex, setStillIndex] = React.useState(0);
  const [announce, setAnnounce] = React.useState("");

  // The whole stand keeps one shape at every width: no layout shift when the canvas takes over from the dots.
  const aspect = `${cols} / ${(ROW_SUM + HEAD_ROOM + FOOT_ROOM).toFixed(3)}`;

  React.useEffect(() => {
    if (fallback) return;
    const root = rootRef.current;
    const stand = standRef.current;
    const canvas = canvasRef.current;
    const probe = probeRef.current;
    if (!root || !stand || !canvas || !probe) return;
    let pen: CanvasRenderingContext2D | null = null;
    try {
      pen = canvas.getContext("2d");
    } catch {
      pen = null;
    }
    if (!pen) {
      setFallback(true);
      return;
    }
    const g: CanvasRenderingContext2D = pen;

    const C = cols;
    const N = ROWS * C;
    const pictureCount = program.length;

    // Every fan's own lean, height, flip speed and timing
    const rand = seeded(1009 + C * 31);
    const lean = new Float32Array(N);
    const leanCos = new Float32Array(N);
    const leanSin = new Float32Array(N);
    const raise = new Float32Array(N);
    const flipMs = new Float32Array(N);
    const late = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      lean[i] = (rand() * 2 - 1) * 0.05;
      leanCos[i] = Math.cos(lean[i]);
      leanSin[i] = Math.sin(lean[i]);
      raise[i] = (rand() * 2 - 1) * 0.035;
      flipMs[i] = FLIP_MS * (0.85 + rand() * 0.3);
      late[i] = rand();
    }

    // Card state: the side it turns from and to, when the turn began; overrides of the visitor
    const from = new Uint8Array(N);
    const to = new Uint8Array(N);
    const turnedAt = new Float64Array(N).fill(-1e9);
    const lift = new Float32Array(N);
    const twitchUntil = new Float64Array(N);
    const twitchedAt = new Float64Array(N).fill(-1e9);
    const holdUntil = new Float64Array(N);
    const held = new Set<number>();
    const waves: Array<{ c0: number; born: number }> = [];

    // The show: the picture shown and the one before it; each card takes the new one at its own moment
    let index = 0;
    let current = layoutPicture(program[0], C);
    let previous = current.slice();
    const switchAt = new Float64Array(N);
    to.set(current);
    from.set(current);
    let showClock = 0;
    let pictureStart = 0;

    // Geometry in CSS pixels of the canvas
    let W = 0;
    let H = 0;
    let dpr = 1;
    let pitch = 1;
    const cx = new Float32Array(N);
    const cy = new Float32Array(N);
    const cw = new Float32Array(N);
    const ch = new Float32Array(N);
    const rowTop = new Float32Array(ROWS);
    const rowPitch = new Float32Array(ROWS);

    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const schemeQuery = window.matchMedia("(prefers-color-scheme: dark)");
    let reduced = reduceQuery.matches;
    let onScreen = true;
    let raf = 0;
    let last = 0;
    let dirty = true;
    let wakeUntil = 0;
    let lost = false;

    const pointer = { x: 0, y: 0, inside: false, down: false, painting: false, downX: 0, downY: 0, downAt: 0, id: -1 };
    let noSelect = false;
    const keepSelect = { user: "", webkit: "" };

    let palette: Palette = { cards: [[], [], []], rail: "transparent", shadow: "transparent" };
    const readColours = () => {
      const read = colourReader();
      const style = getComputedStyle(root);
      const ink = read(style, style.color) ?? [20, 20, 20];
      let paper = read(style, style.backgroundColor);
      if (!paper) paper = luma(ink) > 0.5 ? [10, 10, 10] : [255, 255, 255];
      let accent =
        (accentColor ? read(style, accentColor) : null) ??
        read(style, "--chart-1") ??
        read(style, getComputedStyle(probe).backgroundColor);
      // A neutral theme (primary ≈ foreground): the accent cards become a mid tone, so both sides still differ
      if (!accent || distance(accent, ink) < 0.2 || distance(accent, paper) < 0.12) accent = mix(ink, paper, 0.5);
      const dark = luma(paper) < 0.45;
      // on a dark page the resting cards and the rails need a little more light to keep their edges
      const base = mix(paper, ink, dark ? 0.26 : 0.12);
      const shadeTo: RGB = dark ? [0, 0, 0] : mix(ink, [0, 0, 0], 0.5);
      palette = {
        cards: [base, ink, accent].map((colour) =>
          Array.from({ length: SHADES }, (_, k) => css(mix(colour, shadeTo, (0.42 * k) / (SHADES - 1)))),
        ),
        rail: css(mix(paper, ink, dark ? 0.16 : 0.07)),
        shadow: css(mix(paper, ink, dark ? 0.02 : 0.22)),
      };
      dirty = true;
    };

    const measure = () => {
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const bw = Math.max(1, Math.round(W * dpr));
      const bh = Math.max(1, Math.round(H * dpr));
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
      pitch = Math.max(0.5, Math.min(W / C, H / (ROW_SUM + HEAD_ROOM + FOOT_ROOM)));
      let y = (H - pitch * (ROW_SUM + HEAD_ROOM + FOOT_ROOM)) / 2 + pitch * HEAD_ROOM;
      for (let r = 0; r < ROWS; r++) {
        const p = pitch * ROW_SCALES[r];
        rowTop[r] = y;
        rowPitch[r] = p;
        const left = (W - C * p) / 2;
        for (let c = 0; c < C; c++) {
          const i = r * C + c;
          cx[i] = left + (c + 0.5) * p;
          cy[i] = y + p * (0.47 + raise[i]);
          cw[i] = p * 0.84;
          ch[i] = p * 0.8;
        }
        y += p;
      }
      dirty = true;
    };

    const isWave = () => program[index].kind === "wave";
    const lengthOf = (k: number) => (program[k].kind === "wave" ? WAVE_PICTURE_S : BUILD_S + hold);

    /** Brings picture k: every card takes it at its own moment, row by row (top down, then bottom up next time). */
    const goTo = (k: number, now: number) => {
      const next = ((k % pictureCount) + pictureCount) % pictureCount;
      const snapshot = new Uint8Array(N);
      for (let i = 0; i < N; i++) snapshot[i] = now >= switchAt[i] ? current[i] : previous[i];
      previous = snapshot;
      current = layoutPicture(program[next], C);
      const downward = next % 2 === 0;
      const scale = reduced ? 0.35 : 1;
      for (let r = 0; r < ROWS; r++) {
        const order = downward ? r : ROWS - 1 - r;
        for (let c = 0; c < C; c++) {
          const i = r * C + c;
          switchAt[i] = now + scale * (order * ROW_STEP_MS + Math.abs(c - (C - 1) / 2) * COL_STEP_MS + late[i] * JITTER_MS);
        }
      }
      index = next;
      pictureStart = showClock;
      wakeUntil = Math.max(wakeUntil, now + scale * (ROWS * ROW_STEP_MS + C * COL_STEP_MS) + 1200);
      return program[next].label;
    };

    const startWave = (column: number, now: number) => {
      waves.push({ c0: column, born: now });
      if (waves.length > MAX_WAVES) waves.shift();
      wakeUntil = Math.max(wakeUntil, now + ((C + 4) / WAVE_SPEED) * 1000 + 1200);
    };

    /** Advances the show and every card; true while anything still moves. */
    const update = (now: number, dt: number): boolean => {
      if (!reduced && !pointer.painting && held.size === 0) {
        showClock += dt;
        if (showClock - pictureStart >= lengthOf(index)) goTo(index + 1, now);
      }
      for (let k = waves.length - 1; k >= 0; k--) {
        if (((now - waves[k].born) / 1000) * WAVE_SPEED > C + 4) waves.splice(k, 1);
      }
      const waveT = isWave() ? showClock - pictureStart : -1;
      const front = waveT >= 0 ? -3 + ((C + 6) * Math.max(0, waveT - 0.5)) / WAVE_PASS_S : -1e9;
      const follow = 1 - Math.exp(-dt / 0.07);
      const reach = NUDGE_REACH * pitch;
      const nudging = interactive && pointer.inside && !reduced;
      let moving = false;

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < C; c++) {
          const i = r * C + c;
          let side: Paint = (now >= switchAt[i] ? current[i] : previous[i]) as Paint;
          let rise = 0;
          if (waveT >= 0) {
            const d = Math.abs(c - (front - (ROWS - 1 - r) * 0.3));
            if (d < 1.3) side = ACCENT;
            if (!reduced) rise = Math.max(rise, 0.85 * Math.exp(-((d / 1.4) ** 2)));
          }
          let want = side;
          if (holdUntil[i] > now || twitchUntil[i] > now) want = other(side);
          for (const w of waves) {
            const travelled = ((now - w.born) / 1000) * WAVE_SPEED;
            const d = Math.min(Math.abs(c - w.c0 - travelled), Math.abs(c - w.c0 + travelled));
            if (d < 0.9) want = other(side);
            if (!reduced) rise = Math.max(rise, 0.9 * Math.exp(-((d / 1.2) ** 2)));
          }
          if (!reduced) {
            const bump = now - twitchedAt[i];
            if (bump < BUMP_MS) rise = Math.max(rise, 0.55 * Math.sin((Math.PI * bump) / BUMP_MS));
            if (nudging) {
              const d = Math.hypot(cx[i] - pointer.x, cy[i] - pointer.y);
              if (d < reach) rise = Math.max(rise, 0.3 * (1 - d / reach) ** 2);
            }
          }
          const span = reduced ? FADE_MS : flipMs[i];
          if (want !== to[i] && now >= turnedAt[i] + span + DWELL_MS) {
            from[i] = to[i];
            to[i] = want;
            turnedAt[i] = now;
          }
          if (now < turnedAt[i] + span) moving = true;
          const was = lift[i];
          lift[i] += (rise - lift[i]) * follow;
          if (rise === 0 && lift[i] < 0.003) lift[i] = 0;
          if (lift[i] > 0 || was !== lift[i]) moving = true;
        }
      }
      return moving;
    };

    const draw = (now: number) => {
      if (lost) return;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      // the steps of the stand, one rail under every row
      g.fillStyle = palette.rail;
      for (let r = 0; r < ROWS; r++) {
        const p = rowPitch[r];
        const width = C * p + p * 0.5;
        g.fillRect((W - width) / 2, rowTop[r] + p * 0.93, width, Math.max(1, p * 0.07));
      }
      let fill = "";
      const paint = (style: string) => {
        if (style !== fill) {
          g.fillStyle = style;
          fill = style;
        }
      };
      for (let i = 0; i < N; i++) {
        const span = reduced ? FADE_MS : flipMs[i];
        const q = now < turnedAt[i] + span ? ease((now - turnedAt[i]) / span) : 1;
        const L = lift[i];
        const grow = 1 + 0.08 * L;
        const X = cx[i];
        const Y = cy[i] - L * 0.5 * rowPitch[Math.floor(i / C)];
        const hw = cw[i] * 0.5 * grow;
        const hh = ch[i] * 0.5 * grow;
        if (L > 0.04) {
          // a raised card leaves a soft shadow on its seat
          g.globalAlpha = Math.min(0.5, L * 0.6);
          paint(palette.shadow);
          g.fillRect(X - cw[i] * 0.42, cy[i] - ch[i] * 0.2, cw[i] * 0.84, ch[i] * 0.6);
          g.globalAlpha = 1;
        }
        const ca = leanCos[i];
        const sa = leanSin[i];
        const quad = (wt: number, wb: number, yt: number, yb: number) => {
          g.beginPath();
          g.moveTo(-wt * ca - yt * sa + X, -wt * sa + yt * ca + Y);
          g.lineTo(wt * ca - yt * sa + X, wt * sa + yt * ca + Y);
          g.lineTo(wb * ca - yb * sa + X, wb * sa + yb * ca + Y);
          g.lineTo(-wb * ca - yb * sa + X, -wb * sa + yb * ca + Y);
          g.closePath();
          g.fill();
        };
        if (q >= 1) {
          paint(palette.cards[to[i]][0]);
          quad(hw, hw, -hh, hh);
        } else if (reduced) {
          // cross-fade: the old colour, the new one over it
          paint(palette.cards[from[i]][0]);
          quad(hw, hw, -hh, hh);
          g.globalAlpha = q;
          paint(palette.cards[to[i]][0]);
          quad(hw, hw, -hh, hh);
          g.globalAlpha = 1;
        } else {
          // the flip: the card turns about its horizontal axis; its far edge narrows, it darkens edge-on
          const theta = Math.PI * q;
          const cos = Math.cos(theta);
          const sin = Math.sin(theta);
          const side = theta < Math.PI / 2 ? from[i] : to[i];
          paint(palette.cards[side][Math.round(sin * (SHADES - 1))]);
          let yt = -hh * Math.abs(cos);
          let yb = hh * Math.abs(cos);
          if (yb - yt < 0.9) {
            yt = -0.45;
            yb = 0.45;
          }
          const far = theta < Math.PI / 2 ? 1 - 0.18 * sin : 1 + 0.18 * sin;
          const near = theta < Math.PI / 2 ? 1 + 0.18 * sin : 1 - 0.18 * sin;
          quad(hw * far, hw * near, yt, yb);
        }
      }
    };

    // Pointer position in CSS pixels of the canvas, also when an ancestor scales the page (CSS zoom or a transform)
    const locate = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      const zoom = canvas.offsetWidth > 0 ? box.width / canvas.offsetWidth : 1;
      return { x: (e.clientX - box.left) / zoom, y: (e.clientY - box.top) / zoom };
    };

    /** Cards near the segment from (x0, y0) to (x1, y1), within `radius` CSS px. */
    const near = (x0: number, y0: number, x1: number, y1: number, radius: number, visit: (i: number) => void) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len2 = dx * dx + dy * dy;
      const minX = Math.min(x0, x1) - radius;
      const maxX = Math.max(x0, x1) + radius;
      const minY = Math.min(y0, y1) - radius;
      const maxY = Math.max(y0, y1) + radius;
      for (let i = 0; i < N; i++) {
        const x = cx[i];
        const y = cy[i];
        if (x < minX || x > maxX || y < minY || y > maxY) continue;
        const t = len2 > 0 ? Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / len2)) : 0;
        if (Math.hypot(x - x0 - t * dx, y - y0 - t * dy) <= radius) visit(i);
      }
    };

    const columnAt = (x: number, y: number) => {
      // the column under x in the bottom row is close enough for every row of the gentle perspective
      let best = 0;
      let bestD = Infinity;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < C; c++) {
          const i = r * C + c;
          const d = Math.abs(cx[i] - x) + Math.abs(cy[i] - y) * 0.25;
          if (d < bestD) {
            bestD = d;
            best = c;
          }
        }
      }
      return best;
    };

    const running = (now: number) =>
      onScreen && !document.hidden && !lost && (!reduced || pointer.down || now < wakeUntil);

    const frame = (ms: number) => {
      raf = 0;
      const dt = last ? Math.min(0.05, (ms - last) / 1000) : 1 / 60;
      last = ms;
      const now = performance.now();
      const moving = update(now, dt);
      if (moving || dirty) {
        draw(now);
        dirty = false;
      }
      if (moving) wakeUntil = Math.max(wakeUntil, now + 50);
      schedule();
    };

    function schedule() {
      if (raf) return;
      if (running(performance.now())) raf = requestAnimationFrame(frame);
      else last = 0;
    }

    const wake = (ms = 600) => {
      wakeUntil = Math.max(wakeUntil, performance.now() + ms);
      schedule();
    };

    // Buttons under the stand (the keyboard path); the latest functions are kept for the button handlers
    controlsRef.current = {
      wave: () => {
        const now = performance.now();
        startWave((C - 1) / 2, now);
        schedule();
      },
      next: () => {
        const now = performance.now();
        const label = goTo(index + 1, now);
        schedule();
        return label;
      },
    };

    const listeners = new AbortController();
    const { signal } = listeners;
    const quiet = { passive: true, signal };

    const allowSelect = () => {
      if (!noSelect) return;
      noSelect = false;
      root.style.userSelect = keepSelect.user;
      root.style.setProperty("-webkit-user-select", keepSelect.webkit);
    };

    if (interactive) {
      stand.addEventListener(
        "pointermove",
        (e) => {
          const at = locate(e);
          const now = performance.now();
          const fromX = pointer.inside ? pointer.x : at.x;
          const fromY = pointer.inside ? pointer.y : at.y;
          pointer.x = at.x;
          pointer.y = at.y;
          pointer.inside = true;
          if (pointer.down && e.pointerId === pointer.id) {
            if (!pointer.painting && Math.hypot(at.x - pointer.downX, at.y - pointer.downY) > CLICK_SLOP) {
              pointer.painting = true;
              near(pointer.downX, pointer.downY, at.x, at.y, PAINT_REACH * pitch, (i) => {
                held.add(i);
                holdUntil[i] = Infinity;
              });
            } else if (pointer.painting) {
              near(fromX, fromY, at.x, at.y, PAINT_REACH * pitch, (i) => {
                held.add(i);
                holdUntil[i] = Infinity;
              });
            }
          } else if (!pointer.down) {
            // fans under the passing pointer flinch and turn their card for a moment
            near(fromX, fromY, at.x, at.y, TWITCH_REACH * pitch, (i) => {
              if (now - twitchedAt[i] < TWITCH_COOLDOWN_MS) return;
              twitchedAt[i] = now;
              twitchUntil[i] = now + TWITCH_MS;
            });
          }
          wake(TWITCH_MS + 900);
        },
        quiet,
      );
      stand.addEventListener(
        "pointerdown",
        (e) => {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          const at = locate(e);
          pointer.x = pointer.downX = at.x;
          pointer.y = pointer.downY = at.y;
          pointer.inside = true;
          pointer.down = true;
          pointer.painting = false;
          pointer.downAt = performance.now();
          pointer.id = e.pointerId;
          try {
            stand.setPointerCapture(e.pointerId);
          } catch {
            /* capture is a nicety */
          }
          if (e.pointerType !== "touch" && !noSelect) {
            // a drag that starts on the stand must not select the headline it passes over
            noSelect = true;
            keepSelect.user = root.style.userSelect;
            keepSelect.webkit = root.style.getPropertyValue("-webkit-user-select");
            root.style.userSelect = "none";
            root.style.setProperty("-webkit-user-select", "none");
          }
          wake();
        },
        quiet,
      );
      const release = (e: PointerEvent) => {
        if (!pointer.down || e.pointerId !== pointer.id) return;
        const now = performance.now();
        const click =
          e.type === "pointerup" && !pointer.painting && now - pointer.downAt < CLICK_MS &&
          Math.hypot(pointer.x - pointer.downX, pointer.y - pointer.downY) <= CLICK_SLOP;
        pointer.down = false;
        pointer.painting = false;
        pointer.id = -1;
        // held cards go back down a moment later, from left to right like a row sitting down
        held.forEach((i) => {
          holdUntil[i] = now + PAINT_KEEP_MS + (i % C) * 14;
        });
        held.clear();
        if (click) startWave(columnAt(pointer.downX, pointer.downY), now);
        if (e.pointerType !== "mouse") pointer.inside = false;
        allowSelect();
        wake(PAINT_KEEP_MS + C * 14 + 900);
      };
      stand.addEventListener("pointerup", release, quiet);
      stand.addEventListener("pointercancel", release, quiet);
      stand.addEventListener(
        "pointerleave",
        () => {
          if (!pointer.down) pointer.inside = false;
          wake();
        },
        quiet,
      );
      root.addEventListener("selectstart", (e) => noSelect && e.preventDefault(), { signal });
    }

    const sizeWatch = new ResizeObserver(() => {
      measure();
      if (!raf) draw(performance.now());
      dirty = false;
    });
    sizeWatch.observe(canvas);

    const screenWatch = new IntersectionObserver(
      (entries) => {
        onScreen = entries.some((entry) => entry.isIntersecting);
        schedule();
      },
      { rootMargin: "64px" },
    );
    screenWatch.observe(stand);

    const recolour = () => {
      readColours();
      if (!raf) draw(performance.now());
      dirty = false;
    };
    const themeWatch = new MutationObserver(recolour);
    for (const node of [document.documentElement, document.body]) {
      if (node) themeWatch.observe(node, { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-mode"] });
    }
    schemeQuery.addEventListener("change", recolour, { signal });
    reduceQuery.addEventListener(
      "change",
      () => {
        reduced = reduceQuery.matches;
        dirty = true;
        wake();
      },
      { signal },
    );
    document.addEventListener("visibilitychange", () => schedule(), { signal });
    // A 2D canvas can lose its backing store under memory pressure: pause, then repaint when it is back
    canvas.addEventListener(
      "contextlost",
      () => {
        lost = true;
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
      },
      { signal },
    );
    canvas.addEventListener(
      "contextrestored",
      () => {
        lost = false;
        dirty = true;
        wake();
        if (!raf) draw(performance.now());
      },
      { signal },
    );

    readColours();
    measure();
    draw(performance.now());
    dirty = false;
    setDrawn(true);
    schedule();

    return () => {
      listeners.abort();
      allowSelect();
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      sizeWatch.disconnect();
      screenWatch.disconnect();
      themeWatch.disconnect();
      controlsRef.current = null;
    };
  }, [program, cols, hold, accentColor, interactive, fallback]);

  // A new show starts from its first picture in the still view too
  useIsomorphicLayoutEffect(() => setStillIndex(0), [program]);

  const onWave = () => controlsRef.current?.wave();
  const onNext = () => {
    if (fallback) {
      const k = (stillIndex + 1) % program.length;
      setStillIndex(k);
      setAnnounce(program[k].label);
      return;
    }
    const label = controlsRef.current?.next();
    if (label) setAnnounce(label);
  };

  const showDots = fallback || !drawn;

  return (
    <section
      ref={rootRef}
      aria-labelledby={headingId}
      className={cn(
        "relative isolate flex min-h-full w-full flex-col justify-center overflow-hidden bg-background font-sans text-foreground",
        className,
      )}
    >
      {/* resolves the theme's primary colour for the canvas (the accent when --chart-1 is missing) */}
      <span ref={probeRef} aria-hidden="true" className="pointer-events-none absolute size-0 bg-primary opacity-0" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[-30%] -z-10 h-[70%] w-[85%] -translate-x-1/2 rounded-full bg-primary/[0.06] blur-3xl"
      />
      <div className="mx-auto flex w-full max-w-5xl flex-col items-center px-4 py-10 text-center sm:px-8 lg:py-8">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background/70 px-3 py-1 font-mono text-xs leading-5 text-muted-foreground">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
          {eyebrow}
        </span>
        <h1
          id={headingId}
          className="mt-4 max-w-4xl text-balance text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-[3.25rem]"
        >
          {heading}
        </h1>
        {subheading ? (
          <p className="mt-3 max-w-[42rem] text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">{subheading}</p>
        ) : null}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <a
            href={primaryAction.href}
            className="inline-flex h-11 items-center justify-center rounded-[var(--radius)] bg-primary px-5 text-[15px] font-medium text-primary-foreground outline-none transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {primaryAction.label}
          </a>
          <a
            href={secondaryAction.href}
            className="inline-flex h-11 items-center justify-center rounded-[var(--radius)] border border-border bg-background px-5 text-[15px] font-medium text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {secondaryAction.label}
          </a>
        </div>

        <div className="mt-6 w-full max-w-[50rem] lg:mt-7">
          <div className="rounded-[calc(var(--radius)+8px)] border border-border bg-muted/40 p-2 sm:p-3">
            <div
              ref={standRef}
              role="img"
              aria-label={standLabel}
              aria-describedby={interactive && hint && !fallback ? hintId : undefined}
              className={cn(
                "relative w-full select-none",
                // touch: a sideways drag holds cards up, a vertical swipe still scrolls the page
                interactive && !fallback && "cursor-crosshair touch-pan-y [-webkit-tap-highlight-color:transparent]",
              )}
              style={{ aspectRatio: aspect }}
            >
              <canvas
                ref={canvasRef}
                aria-hidden="true"
                className={cn("absolute inset-0 block size-full", fallback && "hidden")}
              />
              {showDots ? <StillStand program={program} index={fallback ? stillIndex : 0} cols={cols} /> : null}
            </div>
          </div>
          {interactive ? (
            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 sm:justify-between">
              {hint && !fallback ? (
                <p id={hintId} className="font-mono text-[11px] uppercase leading-4 tracking-[0.1em] text-muted-foreground sm:text-xs">
                  {hint}
                </p>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                {!fallback ? (
                  <button
                    type="button"
                    onClick={onWave}
                    className="inline-flex h-8 items-center rounded-full border border-border bg-background px-3 text-xs font-medium text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  >
                    {waveLabel}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={onNext}
                  className="inline-flex h-8 items-center rounded-full border border-border bg-background px-3 text-xs font-medium text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  {nextLabel}
                </button>
              </div>
            </div>
          ) : null}
          <span className="sr-only" aria-live="polite">
            {announce}
          </span>
        </div>
      </div>
    </section>
  );
}

/**
 * The stand without canvas: the same picture as a still grid of dots in theme colours. Shown in the server render
 * until the canvas has drawn its first frame, and for good where canvas is missing.
 */
function StillStand({ program, index, cols }: { program: Program; index: number; cols: number }) {
  const cells = React.useMemo(() => layoutPicture(program[index] ?? program[0], cols), [program, index, cols]);
  const tone = ["bg-foreground/[0.13]", "bg-foreground", "bg-primary"] as const;
  const total = ROW_SUM + HEAD_ROOM + FOOT_ROOM;
  return (
    <div aria-hidden="true" className="absolute inset-0 flex flex-col items-center">
      <div style={{ height: `${(HEAD_ROOM / total) * 100}%` }} />
      {ROW_SCALES.map((scale, r) => (
        <div
          key={r}
          className="grid"
          style={{
            width: `${scale * 100}%`,
            height: `${(scale / total) * 100}%`,
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          }}
        >
          {Array.from({ length: cols }, (_, c) => (
            <span key={c} className="flex items-center justify-center">
              <span className={cn("block aspect-square w-[62%] rounded-full", tone[cells[r * cols + c]])} />
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

export default CardStuntHero;

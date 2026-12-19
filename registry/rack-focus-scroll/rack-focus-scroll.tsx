"use client";
/**
 * Rack Focus Scroll (Dotmira catalog)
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

/** One statement of the section: a card that stands on the table at its own distance from the camera. */
export type RackFocusItem = {
  title: string;
  text?: string;
  /** Distance from the camera in metres (0.45 and more). By default the cards are spread from 0.6 m to 4 m. */
  distance?: number;
};

/** Texts of the component itself, for other languages. */
export type RackFocusScrollLabels = {
  /** Hint under the controls: what the mouse does. */
  hint: string;
  /** The same hint on a touch screen. */
  hintTouch: string;
  previous: string;
  next: string;
  play: string;
  pause: string;
  /** Accessible name of the focus ring (a slider). */
  ring: string;
  /** Name of the aperture choice. */
  aperture: string;
  /** Accessible name of the list of statements. */
  items: string;
  /** Word before the statement that is sharp. */
  inFocus: string;
  /** Word before the depth of field in the readout under the ring. */
  sharp: string;
};

export type RackFocusScrollProps = Omit<React.ComponentPropsWithoutRef<"section">, "children"> & {
  /** Statements, nearest first after sorting by distance. */
  items?: RackFocusItem[];
  /** Small line over the heading. */
  eyebrow?: string;
  heading?: string;
  /** Paragraph of the section (real text). */
  text?: string;
  /** f-number of the lens: smaller — shallower depth of field and softer background. @default 2.8 */
  aperture?: number;
  /** f-numbers the visitor can choose from (an empty list hides the choice). @default [1.4, 2.8, 5.6, 11] */
  apertures?: number[];
  /** Focal length of the lens in millimetres (for the circle of confusion). @default 50 */
  focalLength?: number;
  /** Strongest blur of a card in px. @default 12 */
  maxBlur?: number;
  /** Lens breathing: how much the picture grows when the focus comes close (0 — none). @default 0.03 */
  breathing?: number;
  /** Out-of-focus lights behind the cards and specks in front of them. @default true */
  bokeh?: boolean;
  /** Unit of the readout under the ring (the ring shows both). @default "m" */
  unit?: "m" | "ft";
  /** Accent of the focus frame, the ring and the lights (any CSS colour or a theme variable name). Default: --chart-1, then primary. */
  accentColor?: string;
  /**
   * Scroll length of the whole section (CSS length); the stage stays pinned for this length minus one screen.
   * Viewport units (vh, svh, dvh, lvh) are counted in heights of the pinned stage. @default about 0.65 screen per card
   */
  height?: string;
  labels?: Partial<RackFocusScrollLabels>;
  /**
   * The scene answers the visitor: pointing at a card pulls the focus to it, dragging turns the focus ring, a click or
   * tap on a card focuses it and on the empty table goes to the next card; buttons, the aperture choice and the ring
   * (arrow keys, Page Up/Down, Home, End); every card is a button in the tab order. Scrolling the page takes control back. @default true
   */
  interactive?: boolean;
  /** When the visitor stops, the focus walks from card to card by itself and racks back to the front. @default true */
  autoPlay?: boolean;
  className?: string;
};

type RGB = [number, number, number];
type Geo = { W: number; H: number };
type Ui = { step: number; card: number };
type Engine = {
  onScroll: () => void;
  grab: () => void;
  scrub: (u: number) => void;
  drop: () => void;
  next: (wrap?: boolean) => void;
  prev: () => void;
  goTo: (u: number) => void;
  /** Moves the focus by d from where it is heading (key repeat adds up). */
  nudge: (d: number) => void;
  toggle: () => void;
  setActive: (on: boolean) => void;
};

/* ---------------------------------------------------------------- optics */

const MIN_FOCUS = 0.45; // m, the closest the lens focuses
const D_MAX = 1 / MIN_FOCUS; // dioptres at the closest focus
const RING_TURN = 3.4; // rad of ring travel from the closest focus to infinity
const SENSOR = 0.036; // m, width of a full-frame sensor: the scene is that wide on the sensor
const SHARP_COC = 0.00003; // m, circle of confusion that still counts as sharp
const METRES = [0.45, 0.5, 0.6, 0.7, 0.8, 1, 1.2, 1.5, 2, 3, 5, Infinity];
const FEET = [1.5, 2, 2.5, 3, 4, 5, 7, 10, 15, 30, Infinity];
const RIDGES = 64;
const FT = 0.3048;

/**
 * The focus is kept as u, the turn of the ring from 0 (closest focus) to 1 (infinity). The ring turns evenly in
 * dioptres (1 / distance), like a real lens: close distances are far apart on it, far ones crowd toward infinity.
 */
const uOf = (dioptre: number) => clamp01(1 - dioptre / D_MAX);
const dioptreOf = (u: number) => D_MAX * (1 - clamp01(u));

/** Diameter of the blur circle on the sensor (m) of a point at dioptre dp when the lens is focused at df. */
function circleOfConfusion(df: number, dp: number, focal: number, fNumber: number) {
  return ((focal * focal) / fNumber) * Math.abs(df - dp) / Math.max(1e-3, 1 - focal * df);
}

/** Near and far limits of the depth of field in dioptres (far 0 — up to infinity). */
function depthOfField(df: number, focal: number, fNumber: number) {
  const half = (SHARP_COC * fNumber * Math.max(1e-3, 1 - focal * df)) / (focal * focal);
  return { near: df + half, far: Math.max(0, df - half) };
}

function formatDistance(metres: number, unit: "m" | "ft") {
  if (!Number.isFinite(metres) || metres > 999) return "∞";
  if (unit === "ft") {
    const ft = metres / FT;
    return `${ft < 10 ? ft.toFixed(1) : Math.round(ft)} ft`;
  }
  return `${metres < 10 ? metres.toFixed(2) : Math.round(metres)} m`;
}

const markText = (v: number) => (Number.isFinite(v) ? String(v) : "∞");

/* ---------------------------------------------------------------- colours */

const BARE_HSL = /^-?[\d.]+(?:deg)?\s+[\d.]+%\s+[\d.]+%(?:\s*\/\s*[\d.]+%?)?$/;

/** Turns a theme value (a variable name, var(--x), bare Tailwind v3 HSL or any CSS colour) into RGB through one pixel. */
function makeColourProbe() {
  const cell = document.createElement("canvas");
  cell.width = 1;
  cell.height = 1;
  const pen = cell.getContext("2d", { willReadFrequently: true });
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
const css = (c: RGB, alpha = 1) => `rgb(${Math.round(c[0])} ${Math.round(c[1])} ${Math.round(c[2])} / ${alpha.toFixed(3)})`;
const gap = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 441.7;
const lightness = (c: RGB) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;

type Palette = { paper: RGB; ink: RGB; accent: RGB; dark: boolean };

/* ---------------------------------------------------------------- lights */

type Light = { x: number; y: number; d: number; a: number; tone: number; front: boolean };

/** A small seeded random, so the lights stand in the same places on every visit. */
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

/** Two strings of lights far behind the table and a few specks of dust right in front of the lens. */
function makeLights(): Light[] {
  const rnd = seeded(20261211);
  const out: Light[] = [];
  for (let s = 0; s < 2; s++) {
    const count = s === 0 ? 11 : 8;
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5 + (rnd() - 0.5) * 0.4) / count;
      const x = s === 0 ? 0.03 + t * 0.94 : 0.12 + t * 0.8;
      const sag = s === 0 ? 0.1 : 0.05;
      const y = (s === 0 ? 0.07 : 0.2) + sag * Math.sin(Math.PI * t) + (rnd() - 0.5) * 0.02;
      out.push({ x, y, d: s === 0 ? 9 + rnd() * 3 : 6 + rnd() * 1.5, a: 0.55 + rnd() * 0.45, tone: rnd(), front: false });
    }
  }
  const specks: [number, number][] = [
    [0.05, 0.86],
    [0.95, 0.14],
    [0.97, 0.74],
    [0.03, 0.22],
    [0.84, 0.96],
  ];
  for (const [x, y] of specks) out.push({ x, y, d: 0.3 + rnd() * 0.08, a: 0.5 + rnd() * 0.3, tone: rnd(), front: true });
  return out;
}

/* ---------------------------------------------------------------- timing */

const DEFAULT_APERTURES = [1.4, 2.8, 5.6, 11];
const RACK_PER_TURN = 4200; // ms for the whole ring by itself
const RETURN_MS = 2400;
const HOLD_MS = 1900;
const HOLD_LAST_MS = 2400;
const HOLD_FIRST_MS = 1100;
const CALM_STEP_MS = 2600;
const IDLE_HAND_MS = 3000;
const IDLE_SCROLL_MS = 3000;
const FIRST_START_MS = 400;
const BLEND_MS = 420;
const SNAP = 0.04;
const SNAP_MS = 240;
const DWELL_MS = 110;
const SCROLL_TAKEBACK = 8;
const DRAG_SLOP = 6;
const MAX_DPR = 2;
const PARALLAX = 22; // px of the nearest card at the edge of the scene
const CALM_BLUR = 1.6; // the strongest blur with reduced motion: every statement stays readable
const PHONE_LADDER = [0, 1, 2, 3, 4, 6, 8];
const CARD_WINDOW = 0.03; // a card counts as «in focus» this close on the ring
const SCREENS_PER_CARD = 0.65;
const VIEWPORT_LENGTH = /^\s*(\d*\.?\d+)\s*(?:vh|svh|dvh|lvh)\s*$/i;
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

const DEFAULT_LABELS: RackFocusScrollLabels = {
  hint: "Point at a card to focus · drag to turn the ring · click the table for the next one",
  hintTouch: "Tap a card to focus · swipe sideways to turn the ring",
  previous: "Previous card",
  next: "Next card",
  play: "Rack focus by itself",
  pause: "Pause",
  ring: "Focus distance",
  aperture: "Aperture",
  items: "Statements",
  inFocus: "In focus",
  sharp: "sharp",
};

const DEFAULT_ITEMS: RackFocusItem[] = [
  { title: "Listen first", text: "A week of conversations before a single sketch.", distance: 0.6 },
  { title: "Draw it roughly", text: "Paper versions nobody is afraid to throw away.", distance: 0.85 },
  { title: "Test with five people", text: "Five sessions find most of the problems.", distance: 1.3 },
  { title: "Ship the small version", text: "One feature, done properly, in real hands.", distance: 2.1 },
  { title: "Measure, then decide", text: "Numbers settle what opinions start.", distance: 4 },
];

const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const smooth = (t: number) => t * t * (3 - 2 * t);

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

/** Where card i of n stands on the table: nearer cards lower, larger and wider apart, farther ones up the table. */
function placeOf(i: number, n: number) {
  const t = n > 1 ? i / (n - 1) : 0;
  const side = i % 2 === 0 ? -1 : 1;
  return {
    scale: 1 - 0.3 * t,
    x: n > 1 ? 0.5 + side * 0.2 * (1 - 0.35 * t) : 0.5,
    bottom: 0.04 + 0.5 * t,
    depth: t,
  };
}

/** Scroll progress of the pinned range → turn of the ring: the focus rests on every card for a while. */
function scrollToTurn(p: number, stops: number[]) {
  const n = stops.length;
  if (n === 0) return 0;
  if (n === 1) return stops[0];
  const at = clamp01(p) * (n - 1);
  const i = Math.min(n - 2, Math.floor(at));
  const k = smooth(clamp01((at - i - 0.16) / 0.68));
  return stops[i] + (stops[i + 1] - stops[i]) * k;
}

/* Frame of the pinned stage in container units: copy beside the scene on a landscape stage of 40rem and more,
 * copy above it on a phone. The cards size themselves by the scene (cqw). */
const STYLES = `
.dm-rfs-stage{container-type:size;--rfs-accent:currentColor}
.dm-rfs-frame{box-sizing:border-box;display:grid;width:100%;height:100%;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto auto;grid-template-areas:"copy" "scene" "ring" "ctrl";gap:1.8cqh;padding:3.5cqh 5cqw 3cqh}
.dm-rfs-left{display:contents}
.dm-rfs-copy{grid-area:copy;display:flex;min-width:0;flex-direction:column;gap:.45rem}
.dm-rfs-ctrl{grid-area:ctrl;min-width:0}
.dm-rfs-scene{grid-area:scene;position:relative;min-width:0;min-height:0;container-type:size}
.dm-rfs-ringbox{grid-area:ring;min-width:0}
.dm-rfs-text{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
@container (min-width: 40rem) and (min-aspect-ratio: 1/1){
.dm-rfs-frame{grid-template-columns:minmax(0,26fr) minmax(0,74fr);grid-template-rows:minmax(0,1fr) auto;grid-template-areas:"left scene" "left ring";gap:2cqh 3cqw;padding:4cqh 4cqw 4cqh}
.dm-rfs-left{grid-area:left;display:flex;min-width:0;flex-direction:column;justify-content:center;gap:2rem}
.dm-rfs-text{display:block;overflow:visible}
}
.dm-rfs-card{position:absolute;box-sizing:border-box;width:clamp(170px,56cqw,440px);transform-origin:50% 100%;border-color:color-mix(in srgb,currentColor 16%,transparent);box-shadow:0 0 0 calc(var(--rfs-peak,0) * 2px) var(--rfs-accent),0 1px 3px rgb(0 0 0 / .1),0 12px 30px -12px rgb(0 0 0 / .35)}
.dm-rfs-card::after{content:"";position:absolute;left:8%;right:8%;bottom:-10px;height:12px;border-radius:50%;background:radial-gradient(closest-side,color-mix(in srgb,currentColor 20%,transparent),transparent);pointer-events:none}
.dm-rfs-meta{font-size:clamp(10px,2cqw,13px)}
.dm-rfs-title{font-size:clamp(15px,4.3cqw,29px)}
.dm-rfs-body{font-size:clamp(12px,2.9cqw,19px)}
.dm-rfs-floor{border-radius:calc(var(--radius) + 6px);background:radial-gradient(90% 72% at 50% 100%,color-mix(in srgb,currentColor 15%,transparent),transparent 78%),linear-gradient(to bottom,color-mix(in srgb,currentColor 2%,transparent),color-mix(in srgb,currentColor 6%,transparent))}
.dm-rfs-af{border-color:var(--rfs-accent);color:var(--rfs-accent)}
.dm-rfs-stage[data-on]{cursor:crosshair;touch-action:pan-y;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.dm-rfs-stage[data-on] [data-rfs-ui]{cursor:auto;-webkit-user-select:text;user-select:text}
.dm-rfs-stage[data-on] button,.dm-rfs-stage[data-on] [role=slider]{cursor:pointer}
.dm-rfs-stage[data-on] [role=slider]{cursor:ew-resize}
.dm-rfs-stage[data-drag],.dm-rfs-stage[data-drag] *{cursor:grabbing!important}
.dm-rfs-hint{opacity:.85}
.dm-rfs-touch{display:none}
@media (hover: none){.dm-rfs-mouse{display:none}.dm-rfs-touch{display:inline}}
@keyframes dm-rfs-hint{0%,100%{opacity:.72}50%{opacity:1}}
.dm-rfs-stage[data-live] .dm-rfs-hint{animation:dm-rfs-hint 2.4s ease-in-out infinite}
@media (prefers-reduced-motion: reduce){.dm-rfs-stage .dm-rfs-hint{animation:none!important}}
`;

/**
 * «Rack focus»: the statements of a section stand one behind another on a table in front of a camera. Scrolling turns
 * the lens's focus ring: the card in focus is sharp, the ones nearer and farther soften by the true circle of confusion
 * (focal length, f-number and the distance to the plane of focus), the picture breathes a little as the focus moves,
 * and lights behind the table open into soft discs or shrink to points. A focus ring under the scene turns with the
 * focus and shows metres, feet and the depth of field for the chosen aperture.
 *
 * The scene answers the visitor (`interactive`): pointing at a card pulls the focus to it, the camera shifts a little
 * with the pointer so the cards part in depth, dragging turns the ring, a click or tap on a card focuses it and on the
 * empty table goes to the next one; the ring is a slider for the keyboard and every card is a button in the tab order.
 * When the visitor stops, the focus walks from card to card by itself (`autoPlay`) and racks back to the front. With
 * reduced motion the focus steps from card to card, the picture does not breathe or shift, and the blur stays light
 * enough to read every card; all controls still work.
 *
 * Colours come from the theme (card, border, foreground, --chart-1 or primary), right in Tailwind CSS v3 (bare HSL
 * tokens) and v4 projects in a light and a dark theme. The section follows the window's own scrolling: place it in the
 * normal flow of the page, not inside an element with its own scrollbar.
 */
export function RackFocusScroll({
  items: itemsProp,
  eyebrow = "Five things in focus",
  heading = "One idea at a time",
  text = "Scroll and the focus moves from the nearest card to the farthest. Whatever is not the point right now softens into the background.",
  aperture = 2.8,
  apertures = DEFAULT_APERTURES,
  focalLength = 50,
  maxBlur = 12,
  breathing = 0.03,
  bokeh = true,
  unit = "m",
  accentColor,
  height,
  labels: labelsProp,
  interactive = true,
  autoPlay = true,
  className,
  style,
  ...rest
}: RackFocusScrollProps) {
  const reduced = usePrefersReducedMotion();
  const labels = React.useMemo<RackFocusScrollLabels>(() => ({ ...DEFAULT_LABELS, ...labelsProp }), [labelsProp]);

  /* Cards sorted nearest first; distances without a value are spread evenly in dioptres from 0.6 m to 4 m. */
  const cards = React.useMemo(() => {
    const list = itemsProp && itemsProp.length > 0 ? itemsProp : DEFAULT_ITEMS;
    const n = list.length;
    const spread = (i: number) => {
      const t = n > 1 ? i / (n - 1) : 0;
      return 1 / (1 / 0.6 + (1 / 4 - 1 / 0.6) * t);
    };
    return list
      .map((item, i) => {
        const d = Math.max(MIN_FOCUS, Number.isFinite(item.distance) ? (item.distance as number) : spread(i));
        return { ...item, d, D: 1 / d, u: uOf(1 / d), key: `${i}-${item.title}` };
      })
      .sort((a, b) => a.d - b.d);
  }, [itemsProp]);
  const stops = React.useMemo(() => cards.map((c) => c.u), [cards]);
  const fstops = React.useMemo(() => (apertures ?? []).filter((f) => Number.isFinite(f) && f > 0.7), [apertures]);

  const sectionRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const sceneRef = React.useRef<HTMLDivElement>(null);
  const layerRef = React.useRef<HTMLDivElement>(null);
  const backRef = React.useRef<HTMLCanvasElement>(null);
  const frontRef = React.useRef<HTMLCanvasElement>(null);
  const probeRef = React.useRef<HTMLSpanElement>(null);
  const afRef = React.useRef<HTMLDivElement>(null);
  const afTextRef = React.useRef<HTMLSpanElement>(null);
  const cardRefs = React.useRef<(HTMLElement | null)[]>([]);
  const ringRef = React.useRef<HTMLDivElement>(null);
  const ridgeRefs = React.useRef<(SVGRectElement | null)[]>([]);
  const metreRefs = React.useRef<(SVGTextElement | null)[]>([]);
  const feetRefs = React.useRef<(SVGTextElement | null)[]>([]);
  const zoneRef = React.useRef<SVGRectElement>(null);
  const readRef = React.useRef<HTMLSpanElement>(null);
  const read2Ref = React.useRef<HTMLSpanElement>(null);
  const engineRef = React.useRef<Engine | null>(null);
  const wakeRef = React.useRef<() => void>(() => {});
  const scrollRef = React.useRef({ p: 0 });
  const autoRef = React.useRef(false);
  const pointerRef = React.useRef({ nx: 0, ny: 0, on: false });
  const reducedRef = React.useRef(reduced);
  reducedRef.current = reduced;
  const settingsRef = React.useRef({ autoPlay, interactive });
  settingsRef.current = { autoPlay, interactive };
  const stopsRef = React.useRef(stops);
  stopsRef.current = stops;

  const [fstop, setFstop] = React.useState(aperture);
  React.useEffect(() => setFstop(aperture), [aperture]);
  const viewRef = React.useRef({ cards, fstop, focalLength, maxBlur, breathing, bokeh, unit, accentColor, inFocus: labels.inFocus, sharp: labels.sharp });
  viewRef.current = { cards, fstop, focalLength, maxBlur, breathing, bokeh, unit, accentColor, inFocus: labels.inFocus, sharp: labels.sharp };

  const [geo, setGeo] = React.useState<Geo | null>(null);
  const [ringW, setRingW] = React.useState(0);
  const [stageHeight, setStageHeight] = React.useState(0);
  const [ui, setUi] = React.useState<Ui>({ step: Math.round((stops[0] ?? 0) * 100), card: 0 });
  const [inView, setInView] = React.useState(false);
  const [pageVisible, setPageVisible] = React.useState(true);
  const [playing, setPlaying] = React.useState(false);

  const focus = useMotionValue(stops[0] ?? 0);
  const { scrollY } = useScroll();

  /** The slider's spoken state and the card in focus, then a new frame. */
  const onFocusChange = React.useCallback(
    (u: number) => {
      let card = -1;
      let best = CARD_WINDOW;
      stops.forEach((s, i) => {
        const d = Math.abs(s - u);
        if (d < best) {
          best = d;
          card = i;
        }
      });
      const step = Math.round(u * 100);
      setUi((prev) => (prev.step === step && prev.card === card ? prev : { step, card }));
      wakeRef.current();
    },
    [stops],
  );

  // Progress of the pinned range from the section's own rectangles on every window scroll. While the focus is turned
  // by hand or by itself the engine decides (a real scroll hands control back to the page).
  const syncScroll = React.useCallback(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    const box = section.getBoundingClientRect();
    const range = box.height - stage.getBoundingClientRect().height;
    const p = range > 0 ? clamp01(-box.top / range) : box.top <= 0 ? 1 : 0;
    scrollRef.current = { p };
    if (engineRef.current) engineRef.current.onScroll();
    else focus.set(scrollToTurn(p, stopsRef.current));
  }, [focus]);

  // The focus puller: scroll mode follows the page, hand mode is moved by the visitor or walks by itself.
  React.useEffect(() => {
    let raf = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let glide: { from: number; to: number | null; start: number; dur: number; done?: () => void } | null = null;
    let mode: "scroll" | "hand" = "scroll";
    let handY = 0;
    let paused = false;
    let chosen = false; // play was pressed: runs even with autoPlay off
    let active = false;
    let started = false;
    let holding = false; // a drag is in progress

    const calm = () => reducedRef.current;
    const scrollTarget = () => scrollToTurn(scrollRef.current.p, stopsRef.current);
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
    const report = () => {
      const on = mode === "hand" && !paused && wanted();
      autoRef.current = on && active && !holding;
      setPlaying(on);
    };
    const step = (now: number) => {
      raf = 0;
      if (!glide) return;
      const k = clamp01((now - glide.start) / glide.dur);
      const to = glide.to ?? scrollTarget();
      focus.set(glide.from + (to - glide.from) * easeInOut(k));
      if (k < 1) {
        raf = requestAnimationFrame(step);
        return;
      }
      const done = glide.done;
      glide = null;
      done?.();
    };
    const glideTo = (to: number | null, dur: number, done?: () => void) => {
      stopGlide();
      const from = focus.get();
      const target = to ?? scrollTarget();
      if (dur <= 0 || Math.abs(target - from) < 1e-5) {
        focus.set(target);
        done?.();
        return;
      }
      glide = { from, to, start: performance.now(), dur, done };
      raf = requestAnimationFrame(step);
    };
    const after = (ms: number, then: () => void) => {
      stopTimer();
      timer = setTimeout(() => {
        timer = undefined;
        then();
      }, ms);
    };
    const rackTime = (from: number, to: number) => (calm() ? 0 : Math.round(clamp(Math.abs(to - from) * RACK_PER_TURN, 650, 1600)));
    /** A pull asked for by the visitor is quicker than the walk by itself. */
    const pullTime = (from: number, to: number) => (calm() ? 0 : Math.round(clamp(Math.abs(to - from) * RACK_PER_TURN * 0.6, 360, 1000)));
    const canRun = () => mode === "hand" && !paused && active && !holding && wanted();

    /** The focus goes to the next card, rests, and after the farthest racks back to the nearest. */
    const walk = () => {
      if (!canRun()) return;
      const s = stopsRef.current;
      if (s.length === 0) return;
      const u = focus.get();
      const last = s[s.length - 1];
      if (u >= last - 1e-4 && s.length > 1) {
        glideTo(s[0], calm() ? 0 : RETURN_MS, () => after(calm() ? CALM_STEP_MS : HOLD_FIRST_MS, walk));
        return;
      }
      const next = s.find((v) => v > u + 1e-4) ?? last;
      const hold = next >= last - 1e-4 ? HOLD_LAST_MS : HOLD_MS;
      glideTo(next, rackTime(u, next), () => after(calm() ? Math.max(hold, CALM_STEP_MS) : hold, walk));
    };
    const settle = () => {
      stopTimer();
      if (canRun()) after(IDLE_HAND_MS, walk);
    };
    const armIdle = () => {
      stopTimer();
      if (mode !== "scroll" || !settingsRef.current.autoPlay || paused || !active) return;
      // the first start comes quickly, so the preview never rests on a still picture
      after(started ? IDLE_SCROLL_MS : FIRST_START_MS, () => {
        const stage = stageRef.current;
        if (mode !== "scroll" || glide || !stage) return;
        const box = stage.getBoundingClientRect();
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
      chosen = false;
      report();
    };
    const aim = () => (glide && glide.to !== null ? glide.to : focus.get());

    const engine: Engine = {
      onScroll() {
        if (mode === "hand") {
          if (Math.abs(window.scrollY - handY) <= SCROLL_TAKEBACK) return;
          mode = "scroll";
          chosen = false;
          report();
          stopTimer();
          glideTo(null, calm() ? 0 : BLEND_MS);
        } else if (!glide) focus.set(scrollTarget());
        armIdle();
      },
      grab() {
        byHand();
        stopGlide();
        holding = true;
        report();
      },
      scrub(u) {
        focus.set(clamp01(u));
      },
      drop() {
        holding = false;
        const u = focus.get();
        const near = stopsRef.current.reduce((a, b) => (Math.abs(b - u) < Math.abs(a - u) ? b : a), stopsRef.current[0] ?? u);
        if (Math.abs(near - u) < SNAP) glideTo(near, calm() ? 0 : SNAP_MS, settle);
        else settle();
        report();
      },
      next(wrap = true) {
        byHand();
        const u = aim();
        const s = stopsRef.current;
        const next = s.find((v) => v > u + 1e-4);
        if (next !== undefined) glideTo(next, pullTime(focus.get(), next), settle);
        else if (wrap && s.length > 0) glideTo(s[0], calm() ? 0 : RETURN_MS * 0.6, settle);
        else settle();
      },
      prev() {
        byHand();
        const u = aim();
        const prev = stopsRef.current.filter((v) => v < u - 1e-4).pop();
        if (prev !== undefined) glideTo(prev, pullTime(focus.get(), prev), settle);
        else settle();
      },
      goTo(to) {
        byHand();
        const target = clamp01(to);
        glideTo(target, pullTime(focus.get(), target), settle);
      },
      nudge(d) {
        engine.goTo(aim() + d);
      },
      toggle() {
        if (mode === "hand" && !paused && wanted()) {
          paused = true;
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
          if (mode === "hand") stopGlide();
        } else if (mode === "hand") settle();
        else armIdle();
        report();
      },
    };
    engineRef.current = engine;
    return () => {
      engineRef.current = null;
      autoRef.current = false;
      stopGlide();
      stopTimer();
    };
  }, [focus]);

  useMotionValueEvent(scrollY, "change", syncScroll);
  useMotionValueEvent(focus, "change", onFocusChange);

  // The picture: card blur, peaking and parallax, the focus frame, the ring and the lights. Drawn only while
  // something changes, only on screen and in a visible tab (before the first paint, so the cards never pop).
  useIsomorphicLayoutEffect(() => {
    const scene = sceneRef.current;
    const stage = stageRef.current;
    const layer = layerRef.current;
    const probe = probeRef.current;
    if (!scene || !stage || !layer || !probe) return;

    const pens: (CanvasRenderingContext2D | null)[] = [backRef.current, frontRef.current].map((c) => {
      try {
        return c ? c.getContext("2d") : null;
      } catch {
        return null;
      }
    });
    const canBlur = typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("filter", "blur(2px)");
    const lights = makeLights();
    let palette: Palette | null = null;
    let W = 0;
    let H = 0;
    let dpr = 1;
    let raf = 0;
    let last = 0;
    let onScreen = true;
    let lost = false;
    let coarse = false;
    let N = viewRef.current.fstop;
    const cam = { x: 0, y: 0 };
    let breath = 1;
    let ringKey = "";
    let afLabel = "";
    let readText = "";
    let read2Text = "";
    const shown = new Map<number, string>();
    let shownCards: unknown = null;

    const readColours = () => {
      const probeColour = makeColourProbe();
      const style = getComputedStyle(stage);
      const ink = probeColour(style, style.color) ?? [20, 20, 20];
      const paper = probeColour(style, style.backgroundColor) ?? (lightness(ink) > 0.5 ? [10, 10, 10] : [255, 255, 255]);
      const wanted = viewRef.current.accentColor;
      let accent = (wanted ? probeColour(style, wanted) : null) ?? probeColour(style, "--chart-1") ?? probeColour(style, getComputedStyle(probe).backgroundColor);
      // a neutral theme (accent ≈ text or background): a warm mid tone keeps the lights visible
      if (!accent || gap(accent, ink) < 0.18 || gap(accent, paper) < 0.12) accent = blend(blend(ink, paper, 0.45), [214, 160, 82], 0.55);
      palette = { paper, ink, accent, dark: lightness(paper) < 0.45 };
      stage.style.setProperty("--rfs-accent", css(accent));
      shown.clear();
      ringKey = "";
    };

    const measure = () => {
      W = scene.offsetWidth;
      H = scene.offsetHeight;
      setStageHeight(stage.offsetHeight);
      if (!W || !H) return;
      coarse = window.matchMedia("(pointer: coarse)").matches || W < 420;
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      for (const c of [backRef.current, frontRef.current]) {
        if (!c) continue;
        const bw = Math.max(1, Math.round(W * dpr));
        const bh = Math.max(1, Math.round(H * dpr));
        if (c.width !== bw || c.height !== bh) {
          c.width = bw;
          c.height = bh;
        }
      }
      setGeo((g) => (g && g.W === W && g.H === H ? g : { W, H }));
      const rw = ringRef.current?.offsetWidth ?? 0;
      setRingW((prev) => (prev === rw ? prev : rw));
      shown.clear();
      ringKey = "";
    };

    /** Blur in px on screen of a thing at dioptre dp, not capped. */
    const blurOf = (df: number, dp: number) => {
      const v = viewRef.current;
      const c = circleOfConfusion(df, dp, Math.max(0.008, v.focalLength / 1000), N);
      return (c / SENSOR) * W;
    };

    const drawLights = (pen: CanvasRenderingContext2D, front: boolean, df: number) => {
      const p = palette;
      if (!p) return;
      pen.setTransform(dpr, 0, 0, dpr, 0, 0);
      pen.clearRect(0, 0, W, H);
      if (!viewRef.current.bokeh) return;
      pen.save();
      // the lights breathe with the picture
      pen.translate(W / 2, H * 0.55);
      pen.scale(breath, breath);
      pen.translate(-W / 2, -H * 0.55);
      pen.globalCompositeOperation = p.dark ? "lighter" : "source-over";
      const blades = N >= 4 ? 6 : 0;
      for (const l of lights) {
        if (l.front !== front) continue;
        if (coarse && !front && l.tone > 0.7) continue; // fewer lights on a phone
        const size = Math.min(front ? W * 0.22 : W * 0.16, Math.max(2.4, blurOf(df, 1 / l.d)));
        const r = size / 2;
        const shift = front ? 1.7 : 0.22;
        const x = l.x * W - cam.x * PARALLAX * shift;
        const y = l.y * H - cam.y * PARALLAX * 0.5 * shift;
        // a small disc is bright, a large one spreads the same light thin
        const energy = clamp((3 / r) ** 1.05, 0.07, 1);
        const alpha = l.a * energy * (front ? 0.32 : p.dark ? 0.75 : 0.5);
        const tone = blend(p.accent, p.dark ? [255, 244, 225] : p.paper, 0.12 + l.tone * 0.3);
        // cat's eye toward the corners
        const ex = (x - W / 2) / (W / 2);
        const ey = (y - H / 2) / (H / 2);
        const edge = Math.min(1, Math.hypot(ex, ey) / 1.3);
        pen.save();
        pen.translate(x, y);
        pen.rotate(Math.atan2(ey, ex));
        pen.scale(1 - 0.32 * edge * edge * clamp01((r - 4) / 10), 1);
        pen.beginPath();
        if (blades && r > 3) {
          for (let k = 0; k < blades; k++) {
            const a = 0.3 + (k / blades) * Math.PI * 2;
            const px = Math.cos(a) * r;
            const py = Math.sin(a) * r;
            if (k === 0) pen.moveTo(px, py);
            else pen.lineTo(px, py);
          }
          pen.closePath();
        } else pen.arc(0, 0, r, 0, Math.PI * 2);
        pen.fillStyle = css(tone, alpha * 0.8);
        pen.fill();
        if (r > 5) {
          pen.lineWidth = Math.min(2.2, r * 0.08);
          pen.strokeStyle = css(tone, Math.min(1, alpha * 1.25));
          pen.stroke();
        }
        pen.restore();
      }
      pen.restore();
    };

    const drawRing = (u: number, df: number) => {
      const ring = ringRef.current;
      const v = viewRef.current;
      const RW = ring?.offsetWidth ?? 0;
      if (!RW) return;
      const key = `${u.toFixed(5)}|${N.toFixed(3)}|${RW}|${v.unit}|${v.focalLength}`;
      if (key === ringKey) return;
      ringKey = key;
      const cx = RW / 2;
      const R = RW / 2 - 6;
      const theta = u * RING_TURN;
      const k = RING_TURN / D_MAX;
      const place = (el: SVGElement | null, angle: number, y: number) => {
        if (!el) return;
        const a = theta - angle;
        if (Math.abs(a) > Math.PI / 2 - 0.04) {
          el.setAttribute("opacity", "0");
          return;
        }
        const c = Math.cos(a);
        el.setAttribute("opacity", (c ** 0.7).toFixed(3));
        el.setAttribute("transform", `translate(${(cx + R * Math.sin(a)).toFixed(2)} ${y}) scale(${c.toFixed(3)} 1)`);
      };
      METRES.forEach((m, i) => place(metreRefs.current[i], (D_MAX - 1 / m) * k, 36));
      FEET.forEach((f, i) => place(feetRefs.current[i], (D_MAX - 1 / (f * FT)) * k, 51));
      for (let i = 0; i < RIDGES; i++) {
        const el = ridgeRefs.current[i];
        if (!el) continue;
        let a = theta - (i / RIDGES) * Math.PI * 2;
        a = Math.atan2(Math.sin(a), Math.cos(a));
        if (Math.abs(a) > Math.PI / 2 - 0.02) {
          el.setAttribute("opacity", "0");
          continue;
        }
        const c = Math.cos(a);
        el.setAttribute("opacity", (0.12 + 0.3 * c).toFixed(3));
        el.setAttribute("x", (cx + R * Math.sin(a) - 1.1 * c).toFixed(2));
        el.setAttribute("width", (2.2 * c).toFixed(2));
      }
      // depth of field: the zone of the scale that is sharp at this aperture
      const dof = depthOfField(df, Math.max(0.008, v.focalLength / 1000), N);
      const xs = [dof.far, dof.near].map((d) => {
        const a = clamp((d - df) * k, -Math.PI / 2 + 0.02, Math.PI / 2 - 0.02);
        return cx + R * Math.sin(a);
      });
      if (zoneRef.current) {
        zoneRef.current.setAttribute("x", Math.min(xs[0], xs[1]).toFixed(2));
        zoneRef.current.setAttribute("width", Math.max(2, Math.abs(xs[1] - xs[0])).toFixed(2));
      }
      const fd = df > 1e-6 ? 1 / df : Infinity;
      const other = v.unit === "m" ? "ft" : "m";
      const main = `${formatDistance(fd, v.unit)} · ${formatDistance(fd, other)}`;
      const near = 1 / dof.near;
      const far = dof.far > 1e-6 ? 1 / dof.far : Infinity;
      const second = `f/${N < 10 ? N.toFixed(1).replace(/\.0$/, "") : Math.round(N)} · ${v.sharp} ${formatDistance(near, v.unit).replace(/ (m|ft)$/, "")}–${formatDistance(far, v.unit)}`;
      if (readRef.current && main !== readText) {
        readText = main;
        readRef.current.textContent = main;
      }
      if (read2Ref.current && second !== read2Text) {
        read2Text = second;
        read2Ref.current.textContent = second;
      }
    };

    const draw = (now: number) => {
      if (!palette || lost || !W || !H) return false;
      const v = viewRef.current;
      const calm = reducedRef.current;
      const dt = last ? Math.min(64, now - last) : 16;
      last = now;
      let moving = false;

      // the aperture opens and closes smoothly (in stops)
      const target = Math.max(0.7, v.fstop);
      if (calm || Math.abs(Math.log(N / target)) < 0.003) N = target;
      else {
        N = Math.exp(Math.log(N) + (Math.log(target) - Math.log(N)) * (1 - Math.exp(-dt / 170)));
        moving = true;
      }

      // the camera follows the pointer a little; while the focus walks by itself it sways like a hand-held shot
      const ptr = pointerRef.current;
      let tx = 0;
      let ty = 0;
      if (!calm) {
        if (ptr.on) {
          tx = ptr.nx;
          ty = ptr.ny;
        } else if (autoRef.current) {
          tx = Math.sin(now * 0.00041) * 0.22;
          ty = Math.sin(now * 0.00029 + 1.3) * 0.14;
          moving = true;
        }
      }
      const ease = calm ? 1 : 1 - Math.exp(-dt / 150);
      cam.x += (tx - cam.x) * ease;
      cam.y += (ty - cam.y) * ease;
      if (Math.abs(tx - cam.x) < 0.001 && Math.abs(ty - cam.y) < 0.001) {
        cam.x = tx;
        cam.y = ty;
      } else moving = true;

      const u = focus.get();
      const df = dioptreOf(u);
      breath = calm ? 1 : 1 + v.breathing * (0.5 - u);
      const layerT = `scale(${breath.toFixed(4)})`;
      if (layer.style.transform !== layerT) layer.style.transform = layerT;

      const cap = calm ? Math.min(CALM_BLUR, v.maxBlur) : coarse ? Math.min(PHONE_LADDER[PHONE_LADDER.length - 1], v.maxBlur) : v.maxBlur;
      const n = v.cards.length;
      if (shownCards !== v.cards) {
        shownCards = v.cards;
        shown.clear();
      }
      v.cards.forEach((card, i) => {
        const el = cardRefs.current[i];
        if (!el) return;
        const at = placeOf(i, n);
        let b = Math.min(cap, blurOf(df, card.D));
        // a phone gets a short ladder of blur levels: fewer repaints of the blurred cards
        if (coarse && !calm) b = PHONE_LADDER.reduce((a, s) => (Math.abs(s - b) < Math.abs(a - b) ? s : a), 0);
        const soft = cap > 0 ? b / cap : 0;
        // a card in front of the plane of focus turns see-through as it melts (the lens looks around it)
        const before = card.D > df;
        const opacity = before ? 1 - (calm ? 0.3 : 0.72) * soft : 1 - 0.18 * soft;
        const local = b / Math.max(0.1, at.scale * breath);
        const filter = !canBlur ? "none" : b < 0.25 ? "none" : `blur(${local.toFixed(2)}px)`;
        const peak = clamp01(1 - b / 1.1);
        const sx = -cam.x * PARALLAX * at.scale * at.scale;
        const sy = -cam.y * PARALLAX * 0.45 * at.scale * at.scale;
        const transform = `translate(-50%, 0) translate3d(${sx.toFixed(2)}px, ${sy.toFixed(2)}px, 0) scale(${at.scale.toFixed(4)})`;
        const sig = `${filter}|${opacity.toFixed(3)}|${peak.toFixed(2)}|${transform}`;
        if (shown.get(i) === sig) return;
        shown.set(i, sig);
        el.style.filter = filter;
        el.style.opacity = (canBlur ? opacity : 1 - 0.5 * soft).toFixed(3);
        el.style.setProperty("--rfs-peak", peak.toFixed(2));
        el.style.transform = transform;
      });

      // the focus frame: corners around the card in focus, like the point a camera locked on
      let best = -1;
      let bestD = CARD_WINDOW * 2;
      v.cards.forEach((c, i) => {
        const d = Math.abs(c.u - u);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      const af = afRef.current;
      if (af) {
        const el = best >= 0 ? cardRefs.current[best] : null;
        if (el) {
          const sr = scene.getBoundingClientRect();
          const er = el.getBoundingClientRect();
          const s = scene.offsetWidth > 0 && sr.width > 0 ? sr.width / scene.offsetWidth : 1;
          const x = (er.left - sr.left) / s - 6;
          const y = (er.top - sr.top) / s - 6;
          af.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
          af.style.width = `${(er.width / s + 12).toFixed(1)}px`;
          af.style.height = `${(er.height / s + 12).toFixed(1)}px`;
          af.style.opacity = (smooth(clamp01(1 - bestD / (CARD_WINDOW * 2))) * 0.95).toFixed(3);
          const label = `AF · ${formatDistance(v.cards[best].d, v.unit)}`;
          if (afTextRef.current && label !== afLabel) {
            afLabel = label;
            afTextRef.current.textContent = label;
          }
        } else af.style.opacity = "0";
      }

      drawRing(u, df);
      if (pens[0]) drawLights(pens[0], false, df);
      if (pens[1]) drawLights(pens[1], true, df);
      return moving;
    };

    const live = () => onScreen && !document.hidden && !lost;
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
    measure();
    draw(performance.now());
    last = 0;

    const ac = new AbortController();
    const { signal } = ac;
    const sizeWatch =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            measure();
            wake();
          });
    sizeWatch?.observe(scene);
    if (ringRef.current) sizeWatch?.observe(ringRef.current);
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
    screenWatch?.observe(scene);
    const recolour = () => {
      readColours();
      wake();
    };
    const themeWatch = new MutationObserver(recolour);
    for (const node of [document.documentElement, document.body]) {
      if (node) themeWatch.observe(node, { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-mode"] });
    }
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", recolour, { signal });
    window.matchMedia("(pointer: coarse)").addEventListener("change", () => {
      measure();
      wake();
    }, { signal });
    document.addEventListener("visibilitychange", wake, { signal });
    window.addEventListener(
      "resize",
      () => {
        measure();
        wake();
      },
      { signal },
    );
    // a 2D canvas can lose its backing store under memory pressure: pause, then repaint when it is back
    for (const c of [backRef.current, frontRef.current]) {
      c?.addEventListener(
        "contextlost",
        () => {
          lost = true;
          if (raf) cancelAnimationFrame(raf);
          raf = 0;
        },
        { signal },
      );
      c?.addEventListener(
        "contextrestored",
        () => {
          lost = false;
          shown.clear();
          ringKey = "";
          wake();
        },
        { signal },
      );
    }
    return () => {
      ac.abort();
      sizeWatch?.disconnect();
      screenWatch?.disconnect();
      themeWatch.disconnect();
      if (raf) cancelAnimationFrame(raf);
      wakeRef.current = () => {};
    };
  }, [focus, accentColor]);

  // Props that only change the picture: draw again.
  React.useEffect(() => {
    wakeRef.current();
  }, [cards, fstop, focalLength, maxBlur, breathing, bokeh, unit, reduced, geo, ringW, labels]);

  useIsomorphicLayoutEffect(syncScroll, [geo, stageHeight, syncScroll]);
  useIsomorphicLayoutEffect(() => {
    onFocusChange(focus.get());
  }, [onFocusChange, focus, geo]);

  // The focus walks by itself only while the section is on screen and the tab is visible.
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

  /** Pointer in the scene's own px: a host that scales the preview (CSS zoom, transform) is divided out. */
  const inScene = (e: React.PointerEvent) => {
    const el = sceneRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const scale = el.offsetWidth > 0 && r.width > 0 ? r.width / el.offsetWidth : 1;
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale, w: el.offsetWidth, h: el.offsetHeight, scale };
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

  // Pointing at a card for a moment pulls the focus to it (a camera's touch-to-focus).
  const dwellRef = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const dropDwell = () => {
    if (dwellRef.current !== undefined) clearTimeout(dwellRef.current);
    dwellRef.current = undefined;
  };
  React.useEffect(() => dropDwell, []);
  const focusCard = (i: number) => {
    const c = cards[i];
    if (c) engineRef.current?.goTo(c.u);
  };

  // Drag anywhere on the scene to turn the ring (right or up — farther); a finger that moves up or down still scrolls.
  const dragRef = React.useRef<{ id: number; x0: number; y0: number; u0: number; touch: boolean; moved: boolean } | null>(null);
  const swallowClick = React.useRef(false);
  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    dragRef.current = null;
    if (!drag.moved) return;
    swallowClick.current = true;
    setTimeout(() => {
      swallowClick.current = false;
    }, 0);
    stageRef.current?.removeAttribute("data-drag");
    lockSelection(false);
    engineRef.current?.drop();
  };
  const sceneHandlers = interactive
    ? {
        onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          dragRef.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, u0: focus.get(), touch: e.pointerType === "touch", moved: false };
        },
        onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
          const at = inScene(e);
          const drag = dragRef.current;
          if (drag && drag.id === e.pointerId) {
            const dx = e.clientX - drag.x0;
            const dy = e.clientY - drag.y0;
            if (!drag.moved) {
              const far = drag.touch ? Math.abs(dx) > DRAG_SLOP && Math.abs(dx) > Math.abs(dy) : Math.hypot(dx, dy) > DRAG_SLOP;
              if (far) {
                drag.moved = true;
                drag.x0 = e.clientX;
                drag.y0 = e.clientY;
                drag.u0 = focus.get();
                dropDwell();
                engineRef.current?.grab();
                stageRef.current?.setAttribute("data-drag", "");
                lockSelection(true);
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  /* capture is a convenience: the drag still works inside the scene */
                }
              }
            }
            if (drag.moved && at) {
              const forward = (e.clientX - drag.x0 - (drag.touch ? 0 : e.clientY - drag.y0)) / at.scale;
              // the width of the scene turns the ring from the closest focus to infinity
              engineRef.current?.scrub(drag.u0 + forward / Math.max(1, at.w * 0.95));
            }
          }
          if (e.pointerType === "touch" || !at) return;
          const p = pointerRef.current;
          p.nx = clamp((at.x / Math.max(1, at.w)) * 2 - 1, -1, 1);
          p.ny = clamp((at.y / Math.max(1, at.h)) * 2 - 1, -1, 1);
          p.on = true;
          wakeRef.current();
        },
        onPointerUp: endDrag,
        onPointerCancel: endDrag,
        onPointerLeave(e: React.PointerEvent<HTMLDivElement>) {
          if (e.pointerType === "touch" || (dragRef.current && dragRef.current.id === e.pointerId && dragRef.current.moved)) return;
          pointerRef.current.on = false;
          dropDwell();
          wakeRef.current();
        },
        onClickCapture(e: React.MouseEvent<HTMLDivElement>) {
          if (!swallowClick.current) return;
          swallowClick.current = false;
          e.preventDefault();
          e.stopPropagation();
        },
        onClick(e: React.MouseEvent<HTMLDivElement>) {
          // the empty table: the next card
          if ((e.target as Element).closest?.("button")) return;
          engineRef.current?.next();
        },
      }
    : {};
  React.useEffect(() => {
    if (interactive) return;
    pointerRef.current.on = false;
    wakeRef.current();
  }, [interactive]);

  // The ring: drag along it (the scale follows the finger), press a mark to go there; keys for the keyboard.
  const ringDrag = React.useRef<{ id: number; x0: number; u0: number; moved: boolean } | null>(null);
  const ringAt = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const scale = el.offsetWidth > 0 && r.width > 0 ? r.width / el.offsetWidth : 1;
    return { x: (e.clientX - r.left) / scale, w: el.offsetWidth, scale };
  };
  const onRingKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") engine.nudge(0.01);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") engine.nudge(-0.01);
    else if (e.key === "PageUp") engine.next(false);
    else if (e.key === "PageDown") engine.prev();
    else if (e.key === "Home") engine.goTo(0);
    else if (e.key === "End") engine.goTo(1);
    else return;
    e.preventDefault();
  };

  const onApertureKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const i = fstops.indexOf(fstop);
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % fstops.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i - 1 + fstops.length) % fstops.length;
    else return;
    e.preventDefault();
    setFstop(fstops[next]);
    const group = e.currentTarget;
    requestAnimationFrame(() => group.querySelectorAll<HTMLButtonElement>("button")[next]?.focus());
  };

  const screens = height ? VIEWPORT_LENGTH.exec(height) : null;
  const travel = Math.max(1.6, (cards.length - 1) * SCREENS_PER_CARD);
  const sectionHeight = height
    ? screens && stageHeight > 0
      ? Math.max(1, Number(screens[1]) / 100) * stageHeight
      : height
    : stageHeight > 0
      ? (1 + travel) * stageHeight
      : `${((1 + travel) * 100).toFixed(0)}svh`;

  const current = ui.card >= 0 ? cards[ui.card] : null;
  const focusMetres = (() => {
    const d = dioptreOf(ui.step / 100);
    return d > 1e-6 ? 1 / d : Infinity;
  })();
  const valueText = `${labels.ring} ${formatDistance(current ? current.d : focusMetres, unit)}${current ? `, ${labels.inFocus}: ${current.title}` : ""}`;
  const n = cards.length;
  const CardTag = interactive ? "button" : "div";
  const fLabel = (f: number) => `f/${f < 10 ? String(f) : Math.round(f)}`;

  return (
    <section ref={sectionRef} {...rest} className={cn("relative w-full", className)} style={{ ...style, height: sectionHeight }}>
      <style>{STYLES}</style>
      <div
        ref={stageRef}
        data-live={live ? "" : undefined}
        data-on={interactive ? "" : undefined}
        className="dm-rfs-stage sticky top-0 isolate h-svh w-full overflow-hidden bg-background text-foreground"
      >
        <span ref={probeRef} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 size-px bg-primary opacity-0" />
        <div className="dm-rfs-frame">
          <div className="dm-rfs-left">
            <div data-rfs-ui="" className="dm-rfs-copy">
              {eyebrow ? <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted-foreground">{eyebrow}</p> : null}
              <h2 className="text-balance text-2xl font-semibold tracking-tight sm:text-4xl">{heading}</h2>
              {text ? <p className="dm-rfs-text text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">{text}</p> : null}
            </div>
            {interactive ? (
              <div data-rfs-ui="" className="dm-rfs-ctrl flex flex-col gap-2.5">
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
                  <p aria-hidden="true" className="ml-2 min-w-0 truncate font-mono text-xs text-muted-foreground">
                    {current ? `${labels.inFocus}: ${current.title}` : formatDistance(focusMetres, unit)}
                  </p>
                </div>
                {fstops.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                      {labels.aperture}
                    </span>
                    <div role="radiogroup" aria-label={labels.aperture} onKeyDown={onApertureKey} className="flex gap-1">
                      {fstops.map((f) => {
                        const on = f === fstop;
                        return (
                          <button
                            key={f}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            tabIndex={on || (!fstops.includes(fstop) && f === fstops[0]) ? 0 : -1}
                            onClick={() => setFstop(f)}
                            className={cn(
                              "h-7 rounded-[calc(var(--radius)-2px)] border px-2 font-mono text-[11px] tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                              on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:bg-muted",
                            )}
                          >
                            {fLabel(f)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
                <p aria-hidden="true" className="dm-rfs-hint font-mono text-[13px] leading-snug text-muted-foreground">
                  <span className="dm-rfs-mouse">{labels.hint}</span>
                  <span className="dm-rfs-touch">{labels.hintTouch}</span>
                </p>
              </div>
            ) : null}
          </div>

          <div ref={sceneRef} className="dm-rfs-scene" {...sceneHandlers}>
            <div aria-hidden="true" className="dm-rfs-floor pointer-events-none absolute inset-0" />
            <canvas ref={backRef} aria-hidden="true" className="pointer-events-none absolute inset-0 block size-full" />
            <div ref={layerRef} className="absolute inset-0 origin-[50%_55%]">
              <ol aria-label={labels.items} className="m-0 list-none p-0">
                {cards.map((card, i) => {
                  const at = placeOf(i, n);
                  const inFocus = ui.card === i;
                  return (
                    <li key={card.key}>
                      <CardTag
                        ref={(el: HTMLElement | null) => {
                          cardRefs.current[i] = el;
                        }}
                        {...(interactive
                          ? {
                              type: "button" as const,
                              "aria-current": inFocus ? ("true" as const) : undefined,
                              onClick: () => focusCard(i),
                              onFocus: () => focusCard(i),
                              onPointerEnter: (e: React.PointerEvent) => {
                                if (e.pointerType === "touch" || dragRef.current?.moved) return;
                                dropDwell();
                                dwellRef.current = setTimeout(() => focusCard(i), DWELL_MS);
                              },
                              onPointerLeave: dropDwell,
                            }
                          : {})}
                        className="dm-rfs-card flex flex-col gap-1 rounded-[calc(var(--radius)+2px)] border border-border bg-card p-[clamp(12px,2.8cqw,22px)] text-left text-card-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                        style={{
                          left: `${(at.x * 100).toFixed(2)}%`,
                          bottom: `${(at.bottom * 100).toFixed(2)}%`,
                          zIndex: n - i,
                          transform: `translate(-50%, 0) scale(${at.scale.toFixed(4)})`,
                        }}
                      >
                        <span className="dm-rfs-meta flex items-center justify-between gap-3 font-mono tabular-nums text-muted-foreground">
                          <span>{String(i + 1).padStart(2, "0")}</span>
                          <span>{formatDistance(card.d, unit)}</span>
                        </span>
                        <span className="dm-rfs-title block font-semibold leading-tight tracking-tight">{card.title}</span>
                        {card.text ? <span className="dm-rfs-body block leading-snug text-muted-foreground">{card.text}</span> : null}
                      </CardTag>
                    </li>
                  );
                })}
              </ol>
            </div>
            <canvas ref={frontRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[60] block size-full" />
            <div
              ref={afRef}
              aria-hidden="true"
              className="dm-rfs-af pointer-events-none absolute left-0 top-0 z-[70]"
              style={{ opacity: 0, width: 0, height: 0 }}
            >
              <span className="absolute left-0 top-0 size-3 border-l-2 border-t-2 border-inherit" />
              <span className="absolute right-0 top-0 size-3 border-r-2 border-t-2 border-inherit" />
              <span className="absolute bottom-0 left-0 size-3 border-b-2 border-l-2 border-inherit" />
              <span className="absolute bottom-0 right-0 size-3 border-b-2 border-r-2 border-inherit" />
              <span ref={afTextRef} className="absolute -top-5 left-0 whitespace-nowrap font-mono text-[10px] font-medium tabular-nums" />
            </div>
          </div>

          <div className="dm-rfs-ringbox">
            <div
              ref={ringRef}
              role="slider"
              tabIndex={interactive ? 0 : -1}
              aria-label={labels.ring}
              aria-orientation="horizontal"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={ui.step}
              aria-valuetext={valueText}
              aria-disabled={interactive ? undefined : true}
              onKeyDown={interactive ? onRingKey : undefined}
              onPointerDown={
                interactive
                  ? (e) => {
                      if (e.pointerType === "mouse" && e.button !== 0) return;
                      const at = ringAt(e);
                      ringDrag.current = { id: e.pointerId, x0: at.x, u0: focus.get(), moved: false };
                      try {
                        e.currentTarget.setPointerCapture(e.pointerId);
                      } catch {
                        /* capture is a convenience */
                      }
                    }
                  : undefined
              }
              onPointerMove={(e) => {
                const drag = ringDrag.current;
                if (!drag || drag.id !== e.pointerId) return;
                const at = ringAt(e);
                if (!drag.moved && Math.abs(at.x - drag.x0) > 3) {
                  drag.moved = true;
                  engineRef.current?.grab();
                  lockSelection(true);
                }
                if (drag.moved) {
                  // the scale follows the pointer: an arc of the ring moves under it
                  const R = Math.max(20, at.w / 2 - 6);
                  const turn = Math.asin(clamp((at.x - at.w / 2) / R, -0.999, 0.999)) - Math.asin(clamp((drag.x0 - at.w / 2) / R, -0.999, 0.999));
                  engineRef.current?.scrub(drag.u0 + turn / RING_TURN);
                }
              }}
              onPointerUp={(e) => {
                const drag = ringDrag.current;
                if (!drag || drag.id !== e.pointerId) return;
                ringDrag.current = null;
                if (drag.moved) {
                  lockSelection(false);
                  engineRef.current?.drop();
                  return;
                }
                // a press: the mark under it comes to the index
                const at = ringAt(e);
                const R = Math.max(20, at.w / 2 - 6);
                const turn = Math.asin(clamp((at.x - at.w / 2) / R, -0.999, 0.999));
                engineRef.current?.goTo(focus.get() - turn / RING_TURN);
              }}
              onPointerCancel={(e) => {
                const drag = ringDrag.current;
                if (!drag || drag.id !== e.pointerId) return;
                ringDrag.current = null;
                if (drag.moved) {
                  lockSelection(false);
                  engineRef.current?.drop();
                }
              }}
              className="relative touch-none select-none rounded-[calc(var(--radius)+4px)] text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <Ring width={ringW} ridgeRefs={ridgeRefs} metreRefs={metreRefs} feetRefs={feetRefs} zoneRef={zoneRef} />
            </div>
            <p aria-hidden="true" className="mt-1.5 flex items-center justify-between gap-3 font-mono text-[11px] tabular-nums text-muted-foreground">
              <span ref={readRef} className="truncate text-foreground" />
              <span ref={read2Ref} className="truncate" />
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default RackFocusScroll;

/** The focus ring seen from above: knurled grip, metres, feet, the depth of field and the index. */
function Ring({
  width,
  ridgeRefs,
  metreRefs,
  feetRefs,
  zoneRef,
}: {
  width: number;
  ridgeRefs: React.MutableRefObject<(SVGRectElement | null)[]>;
  metreRefs: React.MutableRefObject<(SVGTextElement | null)[]>;
  feetRefs: React.MutableRefObject<(SVGTextElement | null)[]>;
  zoneRef: React.RefObject<SVGRectElement | null>;
}) {
  const id = `rfs${React.useId().replace(/[^A-Za-z0-9_-]/g, "")}`;
  const W = Math.max(1, width);
  const cx = W / 2;
  return (
    <svg width="100%" height="62" viewBox={`0 0 ${W} 62`} preserveAspectRatio="none" aria-hidden="true" focusable="false" className="block">
      <defs>
        <clipPath id={`${id}-window`}>
          <rect x="26" y="4" width={Math.max(0, W - 52)} height="58" />
        </clipPath>
        <linearGradient id={`${id}-shade`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.22" />
          <stop offset="0.18" stopColor="currentColor" stopOpacity="0.05" />
          <stop offset="0.5" stopColor="currentColor" stopOpacity="0" />
          <stop offset="0.82" stopColor="currentColor" stopOpacity="0.05" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0.22" />
        </linearGradient>
      </defs>
      <rect x="0.5" y="4.5" width={W - 1} height="57" rx="10" fill="currentColor" fillOpacity="0.035" stroke="currentColor" strokeOpacity="0.2" />
      <g clipPath={`url(#${id}-window)`}>
        {Array.from({ length: RIDGES }, (_, i) => (
          <rect
            key={i}
            ref={(el) => {
              ridgeRefs.current[i] = el;
            }}
            y="7"
            height="14"
            width="0"
            fill="currentColor"
            opacity="0"
          />
        ))}
      </g>
      <line x1="6" x2={W - 6} y1="23.5" y2="23.5" stroke="currentColor" strokeOpacity="0.18" />
      <g clipPath={`url(#${id}-window)`}>
      <rect ref={zoneRef} y="26" height="31" rx="3" width="0" style={{ fill: "var(--rfs-accent)" }} opacity="0.2" />
      <g fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" textAnchor="middle" fill="currentColor">
        {METRES.map((m, i) => (
          <text
            key={`m${i}`}
            ref={(el) => {
              metreRefs.current[i] = el;
            }}
            fontSize="12"
            fontWeight="600"
            dominantBaseline="middle"
            opacity="0"
          >
            {markText(m)}
          </text>
        ))}
        {FEET.map((f, i) => (
          <text
            key={`f${i}`}
            ref={(el) => {
              feetRefs.current[i] = el;
            }}
            fontSize="9.5"
            fillOpacity="0.6"
            dominantBaseline="middle"
            opacity="0"
          >
            {markText(f)}
          </text>
        ))}
      </g>
      </g>
      <rect x="0.5" y="4.5" width={W - 1} height="57" rx="10" fill={`url(#${id}-shade)`} />
      <line x1="26" x2="26" y1="24" y2="61" stroke="currentColor" strokeOpacity="0.18" />
      <line x1={W - 26} x2={W - 26} y1="24" y2="61" stroke="currentColor" strokeOpacity="0.18" />
      <g fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fontSize="9" fill="currentColor" fillOpacity="0.6" textAnchor="middle">
        <text x="13" y="40">m</text>
        <text x="13" y="55">ft</text>
      </g>
      <path d={`M${cx - 5} 0h10l-5 7z`} style={{ fill: "var(--rfs-accent)" }} />
      <line x1={cx} x2={cx} y1="6" y2="27" strokeWidth="1.5" style={{ stroke: "var(--rfs-accent)" }} />
    </svg>
  );
}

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

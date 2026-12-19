"use client";
/**
 * Crate Dig Scroll (Dotmira catalog)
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

/** One record in the crate: its sleeve is a card with a title, a short text and a small line on top. */
export type CrateDigItem = {
  title: string;
  text?: string;
  /** Small line on the top edge of the sleeve (kind, year, client). It also shows on the sleeves further back. */
  meta?: string;
};

/** Texts of the component itself, for other languages. */
export type CrateDigScrollLabels = {
  /** Hint under the controls: what the mouse does. */
  hint: string;
  /** The same hint on a touch screen. */
  hintTouch: string;
  previous: string;
  next: string;
  play: string;
  pause: string;
  /** Accessible name of the list of records. */
  items: string;
};

export type CrateDigScrollProps = Omit<React.ComponentPropsWithoutRef<"section">, "children"> & {
  /** Records from the front of the crate to the back. */
  items?: CrateDigItem[];
  /** Small line over the heading. */
  eyebrow?: string;
  heading?: string;
  /** Paragraph of the section (real text). */
  text?: string;
  /** Colours of the sleeve art: CSS colours or theme variable names. Default: --chart-1 … --chart-5. */
  colors?: string[];
  /**
   * Scroll length of the whole section (CSS length); the stage stays pinned for this length minus one screen.
   * Viewport units (vh, svh, dvh, lvh) are counted in heights of the pinned stage. @default about 0.6 screen per record
   */
  height?: string;
  labels?: Partial<CrateDigScrollLabels>;
  /**
   * The crate answers the visitor: pointing at a sleeve lifts it, the camera leans with the pointer, dragging down (or
   * swiping sideways on a touch screen) tips the records forward, a click or tap on a record digs to it, on the open one
   * flips it; buttons and the arrow keys; every sleeve is a button in the tab order. Scrolling the page takes control back.
   * @default true
   */
  interactive?: boolean;
  /** When the visitor stops, the records are flipped by themselves one by one and pushed back at the end. @default true */
  autoPlay?: boolean;
  className?: string;
};

type RGB = [number, number, number];
/** Size of the scene in its own CSS px; z — the zoom the page itself is shown at (its box on screen ÷ its size). */
type Geo = { W: number; H: number; z: number };
type Ui = { card: number };
type Layout = {
  W: number;
  H: number;
  phone: boolean;
  /** Side of a sleeve, px. */
  S: number;
  /** Distance between two records in the crate, px. */
  gap: number;
  /** Depth of every record's bottom edge (toward the viewer is +). */
  z: number[];
  /** Angle of every record once it is flipped and lies on the ones before it (degrees, forward). */
  flip: number[];
  front: number;
  back: number;
  wall: number;
  thick: number;
  width: number;
  /** Camera elevation, degrees. */
  elevation: number;
  perspective: number;
  /** Where the floor of the crate stands in the scene. */
  cx: number;
  cy: number;
};
type Engine = {
  onScroll: () => void;
  grab: () => void;
  scrub: (q: number) => void;
  drop: (dir: number) => void;
  next: () => void;
  prev: () => void;
  goTo: (i: number) => void;
  pick: (i: number) => void;
  /** The record the crate is heading to. */
  aim: () => number;
  toggle: () => void;
  setActive: (on: boolean) => void;
};

/* ---------------------------------------------------------------- timing and shape */

const STAND = -9; // degrees: records still in the crate lean back on the ones behind
const FLIP_MS = 780; // one record tipped by itself
const PICK_MS = 380; // per record when the visitor digs
const RETURN_MS = 1800; // the whole pack pushed back
const HOLD_MS = 2100;
const HOLD_LAST_MS = 2600;
const HOLD_FIRST_MS = 1200;
const CALM_STEP_MS = 2800;
const IDLE_HAND_MS = 3000;
const IDLE_SCROLL_MS = 3000;
const FIRST_START_MS = 400;
const BLEND_MS = 420;
const PULL_AFTER_MS = 450;
const SCROLL_TAKEBACK = 8;
const DRAG_SLOP = 6;
const SCREENS_PER_ITEM = 0.6;
const VIEWPORT_LENGTH = /^\s*(\d*\.?\d+)\s*(?:vh|svh|dvh|lvh)\s*$/i;
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";
const BARE_HSL = /^-?[\d.]+(?:deg)?\s+[\d.]+%\s+[\d.]+%(?:\s*\/\s*[\d.]+%?)?$/;
const THEME_COLOURS = ["--chart-1", "--chart-2", "--chart-3", "--chart-4", "--chart-5"];
const SPARE_COLOURS: RGB[] = [
  [214, 150, 74],
  [74, 128, 160],
  [178, 84, 70],
  [108, 146, 96],
  [140, 112, 168],
];

const DEFAULT_LABELS: CrateDigScrollLabels = {
  hint: "Point to lift a sleeve · drag down to flip · click a record to dig to it",
  hintTouch: "Swipe sideways to flip · tap a record to dig to it",
  previous: "Previous record",
  next: "Next record",
  play: "Flip by itself",
  pause: "Pause",
  items: "Records",
};

const DEFAULT_ITEMS: CrateDigItem[] = [
  { title: "Harbour wayfinding", text: "Signs, maps and a type family for twelve ferry piers.", meta: "Identity · 2026" },
  { title: "Night bakery", text: "Ordering app for a bakery that opens at four in the morning.", meta: "Product · 2025" },
  { title: "Field notes", text: "A quiet journal that syncs only when you ask it to.", meta: "App · 2025" },
  { title: "Open archive", text: "Eighty thousand city photos behind one search box.", meta: "Web · 2024" },
  { title: "Low tide", text: "An album launch with a tracklist you can play in the browser.", meta: "Music · 2024" },
  { title: "Grain studio", text: "A furniture workshop rebranded in three colours.", meta: "Brand · 2023" },
];

const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const linear = (t: number) => t;
const smooth = (t: number) => t * t * (3 - 2 * t);
const RAD = Math.PI / 180;

/**
 * How far a record has fallen for its share f of the flip: the finger brings it up slowly, past the upright it falls
 * faster and faster, lands on the pack and bounces off it a little.
 */
function fall(f: number) {
  if (f <= 0) return 0;
  if (f < 0.78) {
    const t = f / 0.78;
    return t * t;
  }
  return 1 - 0.05 * Math.sin((Math.PI * Math.min(1, f - 0.78)) / 0.22);
}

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

/**
 * The crate in the scene: a landscape scene looks into it from above at an angle, a narrow one from the front, where
 * the records fall down toward the viewer. Every flipped record rests on the one before it, so each leans a little
 * further than the last: the top of record k lies on the back of record k−1.
 */
function layoutOf(W: number, H: number, n: number): Layout {
  const phone = W < 520 || W / Math.max(1, H) < 0.85;
  // in a wide frame the height decides: the open sleeve with its record pulled out stays inside the top edge
  const S = phone ? Math.min(W * 0.78, H * 0.58) : Math.min(W * 0.55, H * 0.5);
  const gap = S * Math.min(0.1, 0.56 / Math.max(1, n - 1));
  const depth = gap * Math.max(0, n - 1);
  const ahead = S * (phone ? 0.3 : 0.28);
  const behind = S * 0.2;
  const wall = S * (phone ? 0.1 : 0.2);
  const thick = S * 0.035;
  const z = Array.from({ length: n }, (_, i) => depth / 2 - i * gap);
  const flip: number[] = [];
  // the first one rests on the outer edge of the front wall's rim (a hair above it)
  let a = Math.atan2(ahead + thick, wall) - 1.2 * RAD;
  for (let i = 0; i < n; i++) {
    flip.push(Math.min(86, a / RAD));
    // the next one leans on this one: its top lies on this record's back
    a += Math.asin(Math.min(1, (gap * 0.96 * Math.cos(a)) / S));
  }
  const elevation = phone ? 22 : 38;
  return {
    W,
    H,
    phone,
    S,
    gap,
    z,
    flip,
    front: depth / 2 + ahead,
    back: -depth / 2 - behind,
    wall,
    thick,
    width: S * 1.1,
    elevation,
    perspective: S * (phone ? 4 : 3.6),
    cx: W / 2,
    cy: phone ? H * 0.64 : H * 0.645,
  };
}

/** Scroll progress of the pinned range → position in the crate: every record rests open for a while. */
function scrollToPosition(p: number, n: number) {
  if (n <= 1) return 0;
  const at = clamp01(p) * (n - 1);
  const i = Math.min(n - 2, Math.floor(at));
  return i + smooth(clamp01((at - i - 0.18) / 0.64));
}

/* ---------------------------------------------------------------- colours */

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
  return (style: CSSStyleDeclaration, raw: string | null | undefined): RGB | null => {
    if (!pen) return null;
    let value = (raw ?? "").trim();
    const variable = /^var\(\s*(--[\w-]+)/.exec(value)?.[1] ?? (value.startsWith("--") ? value : "");
    if (variable) value = style.getPropertyValue(variable).trim();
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
const rgb = (c: RGB, alpha = 1) => `rgb(${Math.round(c[0])} ${Math.round(c[1])} ${Math.round(c[2])} / ${alpha.toFixed(3)})`;
const gap3 = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 441.7;
const lightness = (c: RGB) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;

type Palette = { paper: RGB; ink: RGB; dark: boolean; art: RGB[] };

/** Sleeve art of record i: a printed pattern in two colours of the palette, no pictures from outside. */
function artOf(i: number, p: Palette | null) {
  if (!p) return { background: "color-mix(in srgb, currentColor 12%, transparent)", label: "currentColor" };
  const m = p.art.length;
  const a = rgb(p.art[i % m]);
  const b = rgb(blend(p.art[(i + 2) % m], p.paper, 0.18));
  const c = rgb(blend(p.art[(i + 1) % m], p.ink, 0.2));
  const paper = rgb(blend(p.paper, p.art[i % m], 0.08));
  const patterns = [
    `repeating-radial-gradient(circle at 26% 88%, ${a} 0 7%, ${b} 7% 14%)`,
    `repeating-linear-gradient(135deg, ${a} 0 10%, ${paper} 10% 14%, ${b} 14% 24%)`,
    `radial-gradient(circle at 50% 118%, ${a} 0 52%, transparent 52.4%), radial-gradient(circle at 50% 118%, ${c} 0 66%, transparent 66.4%), linear-gradient(${b}, ${b})`,
    `radial-gradient(circle, ${a} 0 34%, transparent 36%) 0 0 / 12.5% 25%, linear-gradient(${b}, ${b})`,
    `linear-gradient(90deg, ${a} 0 36%, ${c} 36% 44%, ${b} 44% 78%, ${paper} 78%)`,
    `conic-gradient(from 210deg at 72% 30%, ${a} 0 25%, ${b} 25% 50%, ${c} 50% 62%, ${a} 62% 100%)`,
  ];
  return { background: patterns[i % patterns.length], label: a };
}

/* ---------------------------------------------------------------- styles */

/* Frame of the pinned stage: copy beside the crate on a landscape stage of 40rem and more, above it on a phone. The
 * sleeves size their type by --cds-s, the side of a sleeve in px. */
const STYLES = `
.dm-cds-stage{container-type:size}
.dm-cds-frame{box-sizing:border-box;display:grid;width:100%;height:100%;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;grid-template-areas:"copy" "scene" "ctrl";gap:1.6cqh;padding:3.5cqh 5cqw 3cqh}
.dm-cds-left{display:contents}
.dm-cds-copy{grid-area:copy;display:flex;min-width:0;flex-direction:column;gap:.45rem}
.dm-cds-ctrl{grid-area:ctrl;min-width:0}
.dm-cds-scene{grid-area:scene;position:relative;min-width:0;min-height:0}
.dm-cds-text{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
@container (min-width: 40rem) and (min-aspect-ratio: 1/1){
.dm-cds-frame{grid-template-columns:minmax(0,30fr) minmax(0,70fr);grid-template-rows:minmax(0,1fr);grid-template-areas:"left scene";gap:2cqh 2cqw;padding:3cqh 3cqw 3cqh 5cqw}
.dm-cds-left{grid-area:left;display:flex;min-width:0;flex-direction:column;justify-content:center;gap:2rem}
.dm-cds-text{display:block;overflow:visible}
}
.dm-cds-view{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;transform-origin:0 0}
.dm-cds-world,.dm-cds-list,.dm-cds-rec{transform-style:preserve-3d}
.dm-cds-world{position:absolute;left:0;top:0;width:0;height:0}
.dm-cds-list{position:absolute;left:0;top:0;margin:0;padding:0;list-style:none}
.dm-cds-rec{position:absolute;transform-origin:50% 100%;will-change:transform}
.dm-cds-face,.dm-cds-back{position:absolute;inset:0;box-sizing:border-box;-webkit-backface-visibility:hidden;backface-visibility:hidden;border-radius:calc(var(--cds-s) * .012)}
.dm-cds-face{transform:translateZ(1px);display:flex;flex-direction:column;gap:calc(var(--cds-s) * .018);padding:calc(var(--cds-s) * .026) calc(var(--cds-s) * .06) calc(var(--cds-s) * .06);text-align:left;border:1px solid color-mix(in srgb,currentColor 14%,transparent);outline:none}
.dm-cds-focus{position:absolute;inset:-7px;border:3px solid var(--cds-ring,currentColor);border-radius:calc(var(--cds-s) * .012 + 7px);transform:translateZ(1.5px);pointer-events:none;opacity:0;-webkit-backface-visibility:hidden;backface-visibility:hidden}
.dm-cds-face:focus-visible+.dm-cds-focus{opacity:1}
.dm-cds-back{transform:rotateX(180deg) translateZ(1px);border:1px solid color-mix(in srgb,currentColor 14%,transparent)}
.dm-cds-shade{position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:#000;opacity:var(--cds-shade,0)}
.dm-cds-meta{font-size:max(10px,calc(var(--cds-s) * .032));line-height:1.2}
.dm-cds-face>.dm-cds-meta{margin-bottom:calc(var(--cds-s) * .03)}
.dm-cds-title{font-size:max(15px,calc(var(--cds-s) * .082));line-height:1.04}
.dm-cds-body{font-size:max(12px,calc(var(--cds-s) * .043));line-height:1.3;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.dm-cds-art{flex:1 1 auto;min-height:28%;border-radius:calc(var(--cds-s) * .008);box-shadow:inset 0 0 0 1px color-mix(in srgb,currentColor 10%,transparent)}
.dm-cds-slot{position:absolute;left:0;right:0;bottom:100%;height:100%;overflow:hidden;pointer-events:none}
.dm-cds-disc{position:absolute;left:4%;top:100%;width:92%;aspect-ratio:1;border-radius:50%;pointer-events:none;will-change:transform;
background:conic-gradient(from 30deg,transparent 0 6%,rgb(255 255 255 / .16) 11%,transparent 17% 52%,rgb(255 255 255 / .12) 59%,transparent 66%),repeating-radial-gradient(circle,#161616 0 1px,#232323 1px 2.6px);box-shadow:0 0 0 1px rgb(255 255 255 / .08)}
.dm-cds-label{position:absolute;left:33%;top:33%;width:34%;height:34%;border-radius:50%;box-shadow:0 0 0 2px #111}
.dm-cds-label::after{content:"";position:absolute;left:46%;top:46%;width:8%;height:8%;border-radius:50%;background:#0d0d0d}
.dm-cds-finger{position:absolute;top:calc(var(--cds-s) * -.06);width:calc(var(--cds-s) * .11);height:calc(var(--cds-s) * .17);border-radius:calc(var(--cds-s) * .055) calc(var(--cds-s) * .055) calc(var(--cds-s) * .03) calc(var(--cds-s) * .03);pointer-events:none;transform:translateZ(3px);background:var(--cds-skin);box-shadow:inset 0 calc(var(--cds-s) * -.035) 0 color-mix(in srgb,#000 8%,transparent),0 2px 6px rgb(0 0 0 / .18);opacity:0}
.dm-cds-finger::before{content:"";position:absolute;left:18%;right:18%;top:9%;height:30%;border-radius:40% 40% 30% 30%;background:color-mix(in srgb,#fff 35%,transparent)}
.dm-cds-wood{background:repeating-linear-gradient(to bottom,var(--cds-wood) 0 31%,var(--cds-wood-2) 31% 33.3%);box-shadow:inset 0 0 0 1px var(--cds-wood-2)}
.dm-cds-wood-side{background:repeating-linear-gradient(to bottom,var(--cds-wood-3) 0 31%,var(--cds-wood-2) 31% 33.3%);box-shadow:inset 0 0 0 1px var(--cds-wood-2)}
.dm-cds-wood-in{background:repeating-linear-gradient(to bottom,var(--cds-wood-3) 0 31%,var(--cds-wood-2) 31% 33.3%)}
.dm-cds-rim{background:var(--cds-wood);box-shadow:inset 0 0 0 1px var(--cds-wood-2)}
.dm-cds-floor{background:radial-gradient(120% 90% at 50% 40%,transparent 40%,rgb(0 0 0 / .14)),var(--cds-wood-3);box-shadow:inset 0 0 0 1px var(--cds-wood-2)}
.dm-cds-ground{border-radius:50%;background:radial-gradient(closest-side,color-mix(in srgb,currentColor 18%,transparent),transparent)}
.dm-cds-stage[data-on] .dm-cds-scene{cursor:grab;touch-action:pan-y;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.dm-cds-stage[data-on] .dm-cds-face{cursor:pointer}
.dm-cds-stage[data-drag],.dm-cds-stage[data-drag] *{cursor:grabbing!important}
.dm-cds-touch{display:none}
@media (hover: none){.dm-cds-mouse{display:none}.dm-cds-touch{display:inline}}
@keyframes dm-cds-hint{0%,100%{opacity:.72}50%{opacity:1}}
.dm-cds-stage[data-live] .dm-cds-hint{animation:dm-cds-hint 2.4s ease-in-out infinite}
@media (prefers-reduced-motion: reduce){.dm-cds-stage .dm-cds-hint{animation:none!important}}
`;

/**
 * «Crate dig»: the cards of a section are records in a wooden crate, seen from above at an angle. Scrolling flips them
 * forward one by one, the way fingers go through a crate in a record shop: a sleeve turns about its bottom edge, the
 * finger brings it upright, it falls faster and faster, lands on the ones already flipped and bounces a little, and the
 * records behind it lean after it and settle back. The open sleeve shows its card; the next one waits behind it with
 * its top edge in view, and the flipped ones lie in a pack over the front wall of the crate.
 *
 * The crate answers the visitor (`interactive`): the camera leans with the pointer, pointing at a sleeve lifts it out
 * of the crate (on the open one the record slides out of its sleeve), dragging down tips the records forward and up
 * brings them back (on a touch screen a sideways swipe; vertical swipes still scroll the page), a click or tap on a
 * record digs to it and on the open one flips it; previous, play and next buttons; every sleeve is a button in the tab
 * order and the arrow keys, Home and End dig through the crate. When the visitor stops, the records are flipped by
 * themselves (`autoPlay`) and the pack is pushed back at the end. With reduced motion every flip is a step without
 * movement in between and the camera stays still; all controls still work.
 *
 * Colours come from the theme (card, border, foreground, --chart-1…5 for the sleeve art), right in Tailwind CSS v3
 * (bare HSL tokens) and v4 projects in a light and a dark theme. The section follows the window's own scrolling: place
 * it in the normal flow of the page, not inside an element with its own scrollbar.
 */
export function CrateDigScroll({
  items: itemsProp,
  eyebrow = "Selected work · 2023–2026",
  heading = "Dig through the work",
  text = "Scroll and the records tip forward one by one, the way fingers go through a crate. Every sleeve holds one project.",
  colors,
  height,
  labels: labelsProp,
  interactive = true,
  autoPlay = true,
  className,
  style,
  ...rest
}: CrateDigScrollProps) {
  const reduced = usePrefersReducedMotion();
  const labels = React.useMemo<CrateDigScrollLabels>(() => ({ ...DEFAULT_LABELS, ...labelsProp }), [labelsProp]);
  const records = React.useMemo(() => {
    const list = itemsProp && itemsProp.length > 0 ? itemsProp : DEFAULT_ITEMS;
    return list.map((item, i) => ({ ...item, key: `${i}-${item.title}` }));
  }, [itemsProp]);
  const n = records.length;
  const colourKey = (colors ?? []).join("|");

  const sectionRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const sceneRef = React.useRef<HTMLDivElement>(null);
  const viewRef = React.useRef<HTMLDivElement>(null);
  const worldRef = React.useRef<HTMLDivElement>(null);
  const recRefs = React.useRef<(HTMLLIElement | null)[]>([]);
  const faceRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const discRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const fingerRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const engineRef = React.useRef<Engine | null>(null);
  const wakeRef = React.useRef<() => void>(() => {});
  const redrawRef = React.useRef<() => void>(() => {});
  const scrollRef = React.useRef({ p: 0 });
  const autoRef = React.useRef(false);
  const pullRef = React.useRef(false);
  const pointerRef = React.useRef({ nx: 0, ny: 0, on: false, hover: -1 });
  const draggingRef = React.useRef(false);
  const reducedRef = React.useRef(reduced);
  reducedRef.current = reduced;
  const settingsRef = React.useRef({ autoPlay, interactive });
  settingsRef.current = { autoPlay, interactive };
  const countRef = React.useRef(n);
  countRef.current = n;
  const colorsRef = React.useRef(colors);
  colorsRef.current = colors;

  const [geo, setGeo] = React.useState<Geo | null>(null);
  const [stageHeight, setStageHeight] = React.useState(0);
  const [palette, setPalette] = React.useState<Palette | null>(null);
  const [ui, setUi] = React.useState<Ui>({ card: 0 });
  const [inView, setInView] = React.useState(false);
  const [pageVisible, setPageVisible] = React.useState(true);
  const [playing, setPlaying] = React.useState(false);

  const layout = React.useMemo(() => (geo ? layoutOf(geo.W, geo.H, n) : null), [geo, n]);
  const layoutRef = React.useRef(layout);
  layoutRef.current = layout;

  const position = useMotionValue(0);
  const { scrollY } = useScroll();

  /** The open record (the first one not yet past half of its flip), then a new frame. */
  const onPositionChange = React.useCallback(
    (q: number) => {
      const card = clamp(Math.floor(q + 0.5), 0, Math.max(0, countRef.current - 1));
      setUi((prev) => (prev.card === card ? prev : { card }));
      wakeRef.current();
    },
    [],
  );

  // Progress of the pinned range from the section's own rectangles on every window scroll. While the records are
  // flipped by hand or by themselves the engine decides (a real scroll hands control back to the page).
  const syncScroll = React.useCallback(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    const box = section.getBoundingClientRect();
    const range = box.height - stage.getBoundingClientRect().height;
    const p = range > 0 ? clamp01(-box.top / range) : box.top <= 0 ? 1 : 0;
    scrollRef.current = { p };
    if (engineRef.current) engineRef.current.onScroll();
    else position.set(scrollToPosition(p, countRef.current));
  }, [position]);

  // The hand in the crate: scroll mode follows the page, hand mode is moved by the visitor or flips by itself.
  React.useEffect(() => {
    let raf = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const pulls: ReturnType<typeof setTimeout>[] = [];
    let glide: { from: number; to: number | null; start: number; dur: number; ease: (t: number) => number; done?: () => void } | null = null;
    let mode: "scroll" | "hand" = "scroll";
    let handY = 0;
    let paused = false;
    let chosen = false; // play was pressed: runs even with autoPlay off
    let active = false;
    let started = false;
    let holding = false; // a drag is in progress

    const calm = () => reducedRef.current;
    const last = () => Math.max(0, countRef.current - 1);
    const scrollTarget = () => scrollToPosition(scrollRef.current.p, countRef.current);
    const stopTimer = () => {
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
    };
    const stopPull = () => {
      while (pulls.length) clearTimeout(pulls.pop());
      if (pullRef.current) {
        pullRef.current = false;
        wakeRef.current();
      }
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
      position.set(glide.from + (to - glide.from) * glide.ease(k));
      if (k < 1) {
        raf = requestAnimationFrame(step);
        return;
      }
      const done = glide.done;
      glide = null;
      done?.();
    };
    const glideTo = (to: number | null, dur: number, ease: (t: number) => number, done?: () => void) => {
      stopGlide();
      const from = position.get();
      const target = to ?? scrollTarget();
      if (dur <= 0 || Math.abs(target - from) < 1e-5) {
        position.set(target);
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
    /** Digging asked for by the visitor: quicker per record than the flip by itself, the whole way eased. */
    const digTime = (from: number, to: number) => (calm() ? 0 : Math.round(clamp(Math.abs(to - from) * PICK_MS, 300, 1500)));
    const digEase = (from: number, to: number) => (Math.abs(to - from) > 1.2 ? easeInOut : linear);
    const canRun = () => mode === "hand" && !paused && active && !holding && wanted();

    /** While the open record rests, it slides partly out of its sleeve and back. */
    const pullDuring = (hold: number) => {
      stopPull();
      if (calm()) return;
      pulls.push(
        setTimeout(() => {
          pullRef.current = true;
          wakeRef.current();
        }, PULL_AFTER_MS),
      );
      pulls.push(
        setTimeout(() => {
          pullRef.current = false;
          wakeRef.current();
        }, Math.max(PULL_AFTER_MS + 400, hold - 650)),
      );
    };

    /** The next record is flipped, rests open, and after the last one the whole pack is pushed back. */
    const walk = () => {
      if (!canRun()) return;
      const end = last();
      if (end <= 0) return;
      const q = position.get();
      stopPull();
      if (q >= end - 1e-3) {
        glideTo(0, calm() ? 0 : RETURN_MS, easeInOut, () => {
          pullDuring(HOLD_FIRST_MS);
          after(calm() ? CALM_STEP_MS : HOLD_FIRST_MS, walk);
        });
        return;
      }
      const next = Math.min(end, Math.floor(q + 1e-3) + 1);
      const hold = next >= end ? HOLD_LAST_MS : HOLD_MS;
      glideTo(next, calm() ? 0 : Math.max(240, FLIP_MS * (next - q)), linear, () => {
        pullDuring(hold);
        after(calm() ? Math.max(hold, CALM_STEP_MS) : hold, walk);
      });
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
      stopPull();
      chosen = false;
      report();
    };
    const aim = () => (glide && glide.to !== null ? glide.to : position.get());

    const engine: Engine = {
      onScroll() {
        if (mode === "hand") {
          if (Math.abs(window.scrollY - handY) <= SCROLL_TAKEBACK) return;
          mode = "scroll";
          chosen = false;
          stopPull();
          report();
          stopTimer();
          glideTo(null, calm() ? 0 : BLEND_MS, easeInOut);
        } else if (!glide) position.set(scrollTarget());
        armIdle();
      },
      grab() {
        byHand();
        stopGlide();
        holding = true;
        report();
      },
      scrub(q) {
        position.set(clamp(q, 0, last()));
      },
      drop(dir) {
        holding = false;
        const q = position.get();
        const base = Math.floor(q);
        const frac = q - base;
        // a flick decides: a third of a flip forward falls forward, a third back falls back
        const to = clamp(frac < 1e-3 ? base : dir > 0 ? (frac > 0.3 ? base + 1 : base) : dir < 0 ? (frac < 0.7 ? base : base + 1) : Math.round(q), 0, last());
        glideTo(to, calm() ? 0 : Math.round(Math.max(180, Math.abs(to - q) * FLIP_MS)), linear, settle);
        report();
      },
      next() {
        byHand();
        const q = aim();
        const end = last();
        if (q < end - 1e-3) {
          const to = Math.min(end, Math.floor(q + 1e-3) + 1);
          glideTo(to, calm() ? 0 : Math.max(240, (to - position.get()) * FLIP_MS * 0.8), linear, settle);
        } else if (end > 0) glideTo(0, calm() ? 0 : RETURN_MS * 0.7, easeInOut, settle);
        else settle();
      },
      prev() {
        byHand();
        const q = aim();
        const to = Math.max(0, Math.ceil(q - 1e-3) - 1);
        glideTo(to, calm() ? 0 : Math.max(240, Math.abs(position.get() - to) * FLIP_MS * 0.8), linear, settle);
      },
      goTo(i) {
        byHand();
        const to = clamp(Math.round(i), 0, last());
        const from = position.get();
        glideTo(to, digTime(from, to), digEase(from, to), settle);
      },
      pick(i) {
        if (Math.round(aim()) === i) engine.next();
        else engine.goTo(i);
      },
      aim: () => Math.round(aim()),
      toggle() {
        if (mode === "hand" && !paused && wanted()) {
          paused = true;
          stopTimer();
          stopGlide();
          stopPull();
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
          stopPull();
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
      while (pulls.length) clearTimeout(pulls.pop());
      pullRef.current = false;
    };
  }, [position]);

  useMotionValueEvent(scrollY, "change", syncScroll);
  useMotionValueEvent(position, "change", onPositionChange);

  // The picture: every record's angle, lift and shade, the record sliding out of the open sleeve, the finger on the
  // edge of the record in flight and the camera. Drawn only while something changes, only on screen and in a visible
  // tab (before the first paint, so the records never pop).
  useIsomorphicLayoutEffect(() => {
    const scene = sceneRef.current;
    const stage = stageRef.current;
    const world = worldRef.current;
    const view = viewRef.current;
    if (!scene || !stage || !world || !view) return;

    let raf = 0;
    let lastT = 0;
    let onScreen = true;
    const cam = { x: 0, y: 0 };
    let lift: number[] = [];
    let disc: number[] = [];
    const shown = new Map<string, string>();

    const readColours = () => {
      const probe = makeColourProbe();
      const css = getComputedStyle(stage);
      const ink = probe(css, css.color) ?? [20, 20, 20];
      const paper = probe(css, css.backgroundColor) ?? (lightness(ink) > 0.5 ? [10, 10, 10] : [255, 255, 255]);
      const dark = lightness(paper) < 0.45;
      const wanted = colorsRef.current && colorsRef.current.length > 0 ? colorsRef.current : THEME_COLOURS;
      let art = wanted.map((c) => probe(css, c)).filter((c): c is RGB => c !== null);
      // a neutral theme (no chart colours, or all of them grey): sleeves printed in a few warm and cool inks
      const grey = art.every((c) => Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]) < 24);
      if (art.length === 0 || grey) art = SPARE_COLOURS.map((c) => blend(c, paper, dark ? 0.12 : 0.06));
      const wood = blend(blend(paper, ink, 0.08), [184, 134, 84], dark ? 0.34 : 0.46);
      stage.style.setProperty("--cds-wood", rgb(wood));
      stage.style.setProperty("--cds-wood-2", rgb(blend(wood, ink, dark ? 0.12 : 0.22)));
      stage.style.setProperty("--cds-wood-3", rgb(blend(wood, [0, 0, 0], 0.16)));
      // the focus outline: the theme's ring when it stands out from the background, the text colour otherwise
      const ring = probe(css, "--ring");
      stage.style.setProperty("--cds-ring", rgb(ring && Math.abs(lightness(ring) - lightness(paper)) > 0.45 ? ring : ink));
      // a fingertip in a neutral cotton glove, from the theme itself
      stage.style.setProperty("--cds-skin", rgb(blend(paper, ink, dark ? 0.3 : 0.2)));
      setPalette((prev) => {
        const next: Palette = { paper, ink, dark, art };
        if (prev && gap3(prev.paper, paper) < 0.002 && gap3(prev.ink, ink) < 0.002 && prev.art.length === art.length && prev.art.every((c, i) => gap3(c, art[i]) < 0.002)) return prev;
        return next;
      });
    };

    const measure = () => {
      const W = scene.offsetWidth;
      const H = scene.offsetHeight;
      setStageHeight(stage.offsetHeight);
      if (!W || !H) return;
      const zr = scene.getBoundingClientRect().width / W;
      const z = Number.isFinite(zr) && zr > 0.05 && Math.abs(zr - 1) > 0.02 ? Math.round(zr * 1000) / 1000 : 1;
      setGeo((g) => (g && g.W === W && g.H === H && g.z === z ? g : { W, H, z }));
      shown.clear();
    };

    const put = (el: HTMLElement | null, key: string, prop: "transform" | "opacity" | "--cds-shade", value: string) => {
      if (!el) return;
      const id = `${key}|${prop}`;
      if (shown.get(id) === value) return;
      shown.set(id, value);
      if (prop === "--cds-shade") el.style.setProperty(prop, value);
      else el.style[prop] = value;
    };

    const draw = (now: number) => {
      const L = layoutRef.current;
      const count = countRef.current;
      if (!L || L.W !== scene.offsetWidth || L.H !== scene.offsetHeight) return false;
      const calm = reducedRef.current;
      const dt = lastT ? Math.min(64, now - lastT) : 16;
      lastT = now;
      let moving = false;
      if (lift.length !== count) lift = Array.from({ length: count }, () => 0);
      if (disc.length !== count) disc = Array.from({ length: count }, () => 0);

      // the camera leans with the pointer; while the records are flipped by themselves it sways like a head that looks
      const ptr = pointerRef.current;
      let tx = 0;
      let ty = 0;
      if (!calm) {
        if (ptr.on) {
          tx = ptr.nx;
          ty = ptr.ny;
        } else if (autoRef.current) {
          tx = Math.sin(now * 0.00037) * 0.35;
          ty = Math.sin(now * 0.00023 + 1.1) * 0.2;
          moving = true;
        }
      }
      const ease = calm ? 1 : 1 - Math.exp(-dt / 160);
      cam.x += (tx - cam.x) * ease;
      cam.y += (ty - cam.y) * ease;
      if (Math.abs(tx - cam.x) < 0.001 && Math.abs(ty - cam.y) < 0.001) {
        cam.x = tx;
        cam.y = ty;
      } else moving = true;

      put(
        world,
        "world",
        "transform",
        `translate3d(${L.cx.toFixed(1)}px, ${L.cy.toFixed(1)}px, 0) rotateX(${(-(L.elevation + cam.y * 6)).toFixed(3)}deg) rotateY(${(cam.x * 13).toFixed(3)}deg)`,
      );

      const q = position.get();
      const open = clamp(Math.floor(q + 0.5), 0, count - 1);
      const moving0 = Math.floor(q);
      const k = 1 - Math.exp(-dt / (calm ? 1 : 120));
      const angles: number[] = [];
      for (let i = 0; i < count; i++) {
        const f = clamp01(q - i);
        let th: number;
        if (f > 0) th = STAND + ((L.flip[i] ?? 60) - STAND) * fall(f);
        else {
          th = STAND;
          // the records behind lean after the one in flight and settle back
          if (!calm && i > moving0 && i <= moving0 + 3) {
            const fp = clamp01(q - moving0);
            const bump = fp > 0 && fp < 1 ? Math.sin(Math.PI * clamp01(fp / 0.6)) : 0;
            th += bump * [7, 2.6, 1][i - moving0 - 1];
          }
          if (i > 0) th = Math.min(th, angles[i - 1] - 0.6);
        }
        angles.push(th);

        // the finger lifts the record a little as it brings it up; pointing lifts it out of the crate
        const hovered = ptr.hover === i && !draggingRef.current;
        const want = hovered && settingsRef.current.interactive ? (i > open ? 0.16 : i < open ? 0.05 : 0.02) : 0;
        lift[i] += (want - lift[i]) * (calm ? 1 : k);
        if (Math.abs(want - lift[i]) < 1e-4) lift[i] = want;
        else moving = true;
        const flight = calm ? 0 : 0.05 * Math.sin(Math.PI * clamp01(f / 0.5)) * (f < 1 ? 1 : 0);

        // the record slides out of the open sleeve when pointed at, and by itself while the sleeve rests open
        const discWant = i === open && f < 0.2 ? (calm ? 0.035 : 0.035 + (hovered ? 0.21 : 0) + (pullRef.current && !hovered ? 0.19 : 0)) * (1 - f * 5) : 0;
        disc[i] += (discWant - disc[i]) * (calm ? 1 : 1 - Math.exp(-dt / 200));
        if (Math.abs(discWant - disc[i]) < 1e-4) disc[i] = discWant;
        else moving = true;

        const z = L.z[i] ?? 0;
        put(
          recRefs.current[i],
          `r${i}`,
          "transform",
          `translate3d(0px, 0px, ${z.toFixed(2)}px) rotateX(${(-th).toFixed(3)}deg) translate3d(0px, ${(-(lift[i] + flight) * L.S).toFixed(2)}px, 0px)`,
        );
        // light from above the crate: a face turned down gets darker, the records deep in the crate too
        const depthShade = i > open ? Math.min(3, i - open) * 0.06 : 0;
        const faceShade = clamp01((th - STAND) / 80) * 0.55 + depthShade;
        put(recRefs.current[i], `s${i}`, "--cds-shade", faceShade.toFixed(3));
        put(discRefs.current[i], `d${i}`, "transform", `translate3d(0px, ${(-disc[i] * L.S).toFixed(2)}px, 0px)`);
        const finger = calm || f <= 0 || f >= 0.72 ? 0 : Math.sin((Math.PI * f) / 0.72) * 0.95;
        put(fingerRefs.current[i], `f${i}`, "opacity", finger.toFixed(3));
      }
      return moving;
    };

    const live = () => onScreen && !document.hidden;
    const loop = (now: number) => {
      raf = 0;
      const more = draw(now);
      if (more && live()) raf = requestAnimationFrame(loop);
      else lastT = 0;
    };
    const wake = () => {
      if (!raf && live()) raf = requestAnimationFrame(loop);
    };
    wakeRef.current = () => {
      // a change while hidden is drawn at once, so the picture is right when it comes back
      if (!live()) draw(performance.now());
      wake();
    };

    readColours();
    measure();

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
    sizeWatch?.observe(stage);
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
    document.addEventListener("visibilitychange", wake, { signal });
    window.addEventListener(
      "resize",
      () => {
        measure();
        wake();
      },
      { signal },
    );
    const redraw = () => {
      shown.clear();
      lastT = 0;
      draw(performance.now());
      wake();
    };
    redrawRef.current = redraw;
    return () => {
      ac.abort();
      sizeWatch?.disconnect();
      screenWatch?.disconnect();
      themeWatch.disconnect();
      if (raf) cancelAnimationFrame(raf);
      wakeRef.current = () => {};
      redrawRef.current = () => {};
    };
  }, [position, colourKey]);

  // A new layout or new records: every record is placed again before the paint.
  useIsomorphicLayoutEffect(() => {
    redrawRef.current();
  }, [layout, records, reduced, palette]);

  useIsomorphicLayoutEffect(syncScroll, [geo, stageHeight, syncScroll]);
  useIsomorphicLayoutEffect(() => {
    if (position.get() > n - 1) position.set(Math.max(0, n - 1));
    onPositionChange(position.get());
  }, [onPositionChange, position, n]);

  // The records are flipped by themselves only while the section is on screen and the tab is visible.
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

  const indexOf = (target: EventTarget | null) => {
    const el = (target as Element | null)?.closest?.("[data-cds-i]");
    const v = el ? Number((el as HTMLElement).dataset.cdsI) : NaN;
    return Number.isFinite(v) ? v : -1;
  };

  // Drag anywhere on the crate: down tips the records forward, up brings them back; on a touch screen a sideways
  // swipe (left — forward), so vertical swipes still scroll the page.
  const dragRef = React.useRef<{ id: number; x0: number; y0: number; q0: number; touch: boolean; moved: boolean; last: number; dir: number } | null>(null);
  const swallowClick = React.useRef(false);
  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    dragRef.current = null;
    if (!drag.moved) return;
    draggingRef.current = false;
    swallowClick.current = true;
    setTimeout(() => {
      swallowClick.current = false;
    }, 0);
    stageRef.current?.removeAttribute("data-drag");
    lockSelection(false);
    engineRef.current?.drop(drag.dir);
  };
  const sceneHandlers = interactive
    ? {
        onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          dragRef.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, q0: position.get(), touch: e.pointerType === "touch", moved: false, last: 0, dir: 0 };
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
                drag.q0 = position.get();
                draggingRef.current = true;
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
              const S = layoutRef.current?.S ?? 300;
              const forward = (drag.touch ? -(e.clientX - drag.x0) : e.clientY - drag.y0 - (e.clientX - drag.x0) * 0.5) / at.scale;
              // about half a sleeve of travel flips one record
              const q = drag.q0 + forward / Math.max(60, S * 0.45);
              if (Math.abs(q - drag.last) > 1e-3) drag.dir = q > drag.last ? 1 : -1;
              drag.last = q;
              engineRef.current?.scrub(q);
            }
          }
          if (e.pointerType === "touch" || !at) return;
          const p = pointerRef.current;
          p.nx = clamp((at.x / Math.max(1, at.w)) * 2 - 1, -1, 1);
          p.ny = clamp((at.y / Math.max(1, at.h)) * 2 - 1, -1, 1);
          p.on = true;
          p.hover = indexOf(e.target);
          wakeRef.current();
        },
        onPointerUp: endDrag,
        onPointerCancel: endDrag,
        onPointerLeave(e: React.PointerEvent<HTMLDivElement>) {
          if (e.pointerType === "touch" || (dragRef.current && dragRef.current.id === e.pointerId && dragRef.current.moved)) return;
          pointerRef.current.on = false;
          pointerRef.current.hover = -1;
          wakeRef.current();
        },
        onClickCapture(e: React.MouseEvent<HTMLDivElement>) {
          if (!swallowClick.current) return;
          swallowClick.current = false;
          e.preventDefault();
          e.stopPropagation();
        },
        onClick(e: React.MouseEvent<HTMLDivElement>) {
          // a record digs to it (the open one is flipped); the empty crate flips the next one
          const i = indexOf(e.target);
          if (i >= 0) engineRef.current?.pick(i);
          else engineRef.current?.next();
        },
      }
    : {};
  React.useEffect(() => {
    if (interactive) return;
    pointerRef.current.on = false;
    pointerRef.current.hover = -1;
    wakeRef.current();
  }, [interactive]);

  /** Arrow keys dig through the crate from the sleeve in focus; Home and End go to the first and the last record. */
  const onListKey = (e: React.KeyboardEvent<HTMLOListElement>) => {
    const engine = engineRef.current;
    if (!engine) return;
    const at = engine.aim();
    let to = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") to = Math.min(n - 1, at + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") to = Math.max(0, at - 1);
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = n - 1;
    else return;
    e.preventDefault();
    engine.goTo(to);
    faceRefs.current[to]?.focus({ preventScroll: true });
  };

  const screens = height ? VIEWPORT_LENGTH.exec(height) : null;
  const travel = Math.max(1.6, (n - 1) * SCREENS_PER_ITEM);
  const sectionHeight = height
    ? screens && stageHeight > 0
      ? Math.max(1, Number(screens[1]) / 100) * stageHeight
      : height
    : stageHeight > 0
      ? (1 + travel) * stageHeight
      : `${((1 + travel) * 100).toFixed(0)}svh`;

  const current = records[ui.card] ?? null;
  const L = layout;
  const pad = (v: number) => String(v).padStart(2, "0");

  return (
    <section ref={sectionRef} {...rest} className={cn("relative w-full", className)} style={{ ...style, height: sectionHeight }}>
      <style>{STYLES}</style>
      <div
        ref={stageRef}
        data-live={live ? "" : undefined}
        data-on={interactive ? "" : undefined}
        className="dm-cds-stage sticky top-0 isolate h-svh w-full overflow-hidden bg-background text-foreground"
      >
        <div className="dm-cds-frame">
          <div className="dm-cds-left">
            <div className="dm-cds-copy">
              {eyebrow ? <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted-foreground">{eyebrow}</p> : null}
              <h2 className="text-balance text-2xl font-semibold tracking-tight sm:text-4xl">{heading}</h2>
              {text ? <p className="dm-cds-text text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">{text}</p> : null}
            </div>
            {interactive ? (
              <div className="dm-cds-ctrl flex flex-col gap-2.5">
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
                  <p aria-hidden="true" className="ml-2 min-w-0 truncate font-mono text-xs tabular-nums text-muted-foreground">
                    {`${pad(ui.card + 1)} / ${pad(n)}`}
                    {current ? <span className="text-foreground">{` · ${current.title}`}</span> : null}
                  </p>
                </div>
                <p aria-hidden="true" className="dm-cds-hint font-mono text-[13px] leading-snug text-muted-foreground">
                  <span className="dm-cds-mouse">{labels.hint}</span>
                  <span className="dm-cds-touch">{labels.hintTouch}</span>
                </p>
              </div>
            ) : null}
          </div>

          <div ref={sceneRef} className="dm-cds-scene" {...sceneHandlers}>
            <div
              ref={viewRef}
              className="dm-cds-view"
              style={{
                // Under a zoomed page (the catalog card shows the page at about half size) Chrome paints the 3D sleeves
                // at the page's small scale and blurs their type; the crate is laid out at full size and shrunk by a
                // flat scale instead, so the sleeves are painted sharp. The same size on screen either way.
                ...(L && geo && geo.z !== 1
                  ? { zoom: 1 / geo.z, transform: `scale(${geo.z})`, width: `${L.W}px`, height: `${L.H}px` }
                  : null),
                perspective: L ? `${L.perspective.toFixed(0)}px` : undefined,
                perspectiveOrigin: L ? `50% ${(L.cy - L.S * 0.45).toFixed(1)}px` : undefined,
                visibility: L ? undefined : "hidden",
              }}
            >
              <div ref={worldRef} className="dm-cds-world" style={L ? ({ "--cds-s": `${L.S.toFixed(1)}px` } as React.CSSProperties) : undefined}>
                {L ? <Crate layout={L} /> : null}
                <ol aria-label={labels.items} onKeyDown={interactive ? onListKey : undefined} className="dm-cds-list">
                  {records.map((record, i) => {
                    const art = artOf(i, palette);
                    const isOpen = ui.card === i;
                    const S = L?.S ?? 0;
                    return (
                      <li
                        key={record.key}
                        ref={(el) => {
                          recRefs.current[i] = el;
                        }}
                        data-cds-i={i}
                        className="dm-cds-rec"
                        style={{ left: -S / 2, top: -S, width: S, height: S }}
                      >
                        {/* the record shows only above the sleeve: it never shares a plane with the faces */}
                        <div aria-hidden="true" className="dm-cds-slot">
                          <div
                            ref={(el) => {
                              discRefs.current[i] = el;
                            }}
                            className="dm-cds-disc"
                          >
                            <span className="dm-cds-label" style={{ background: art.label }} />
                          </div>
                        </div>
                        <div aria-hidden="true" className="dm-cds-back bg-muted text-card-foreground">
                          <SleeveBack index={i} title={record.title} meta={record.meta} tint={art.label} />
                          <span className="dm-cds-shade" style={{ opacity: "calc(0.12 + var(--cds-shade, 0) * -0.2)" }} />
                        </div>
                        <button
                          ref={(el) => {
                            faceRefs.current[i] = el;
                          }}
                          type="button"
                          tabIndex={interactive ? 0 : -1}
                          aria-current={isOpen ? "true" : undefined}
                          onFocus={(e) => {
                            // a keyboard focus digs to the record; a click decides by itself
                            if (interactive && keyboardFocus(e.currentTarget) && engineRef.current?.aim() !== i) engineRef.current?.goTo(i);
                          }}
                          className="dm-cds-face bg-card text-card-foreground"
                        >
                          <span className="dm-cds-meta flex items-center justify-between gap-3 font-mono uppercase tabular-nums tracking-[0.12em] text-muted-foreground">
                            <span>{pad(i + 1)}</span>
                            {record.meta ? <span className="min-w-0 truncate">{record.meta}</span> : null}
                          </span>
                          <span className="dm-cds-title block font-semibold tracking-tight">{record.title}</span>
                          {record.text ? <span className="dm-cds-body text-muted-foreground">{record.text}</span> : null}
                          <span aria-hidden="true" className="dm-cds-art block" style={{ background: art.background }} />
                          <span aria-hidden="true" className="dm-cds-shade" />
                        </button>
                        {/* the focus ring as its own plane: an outline of a face turned in 3D is drawn only in part */}
                        <span aria-hidden="true" className="dm-cds-focus" />
                        <div
                          ref={(el) => {
                            fingerRefs.current[i] = el;
                          }}
                          aria-hidden="true"
                          className="dm-cds-finger"
                          style={{ left: `${i % 2 === 0 ? 62 : 30}%` }}
                        />
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default CrateDigScroll;

/** The wooden crate: floor, four walls of planks with a rim on top and a hand hole in the front, a soft shadow. */
function Crate({ layout: L }: { layout: Layout }) {
  const depth = L.front - L.back;
  const half = L.width / 2;
  const t = L.thick;
  const W2 = L.width + 2 * t;
  const D2 = depth + 2 * t;
  const slab = (key: string, w: number, h: number, transform: string, cls: string, hole = false) => (
    <div
      key={key}
      aria-hidden="true"
      className={cn("absolute left-0 top-0", cls)}
      style={{ width: w, height: h, transform, transformOrigin: "0 0" }}
    >
      {hole ? (
        <span
          className="absolute left-1/2 top-[20%] block -translate-x-1/2 rounded-full"
          style={{ width: "20%", height: "28%", background: "var(--cds-wood-2)", boxShadow: "inset 0 2px 3px rgb(0 0 0 / .35)" }}
        />
      ) : null}
    </div>
  );
  const f = (v: number) => v.toFixed(2);
  return (
    <>
      <div
        aria-hidden="true"
        className="dm-cds-ground absolute left-0 top-0"
        style={{
          width: W2 * 1.7,
          height: D2 * 1.9,
          transform: `translate3d(${f(-W2 * 0.85)}px, 2px, ${f(L.front + t + D2 * 0.45)}px) rotateX(-90deg)`,
          transformOrigin: "0 0",
        }}
      />
      {slab("floor", L.width, depth, `translate3d(${f(-half)}px, 0px, ${f(L.front)}px) rotateX(-90deg)`, "dm-cds-floor")}
      {/* back wall: inner face, outer face, rim */}
      {slab("bi", L.width, L.wall, `translate3d(${f(-half)}px, ${f(-L.wall)}px, ${f(L.back)}px)`, "dm-cds-wood-in")}
      {slab("bo", W2, L.wall, `translate3d(${f(-half - t)}px, ${f(-L.wall)}px, ${f(L.back - t)}px)`, "dm-cds-wood")}
      {slab("br", W2, t, `translate3d(${f(-half - t)}px, ${f(-L.wall)}px, ${f(L.back)}px) rotateX(-90deg)`, "dm-cds-rim")}
      {/* side walls */}
      {[-1, 1].map((side) => (
        <React.Fragment key={side}>
          {slab(`si${side}`, depth, L.wall, `translate3d(${f(side * half)}px, ${f(-L.wall)}px, ${f(L.front)}px) rotateY(90deg)`, "dm-cds-wood-in")}
          {slab(`so${side}`, D2, L.wall, `translate3d(${f(side * (half + t))}px, ${f(-L.wall)}px, ${f(L.front + t)}px) rotateY(90deg)`, "dm-cds-wood-side")}
          {slab(`sr${side}`, t, D2, `translate3d(${f(side > 0 ? half : -half - t)}px, ${f(-L.wall)}px, ${f(L.front + t)}px) rotateX(-90deg)`, "dm-cds-rim")}
        </React.Fragment>
      ))}
      {/* front wall: inner face, rim, outer face with the hand hole */}
      {slab("fi", L.width, L.wall, `translate3d(${f(-half)}px, ${f(-L.wall)}px, ${f(L.front)}px)`, "dm-cds-wood-in")}
      {slab("fr", W2, t, `translate3d(${f(-half - t)}px, ${f(-L.wall)}px, ${f(L.front + t)}px) rotateX(-90deg)`, "dm-cds-rim")}
      {slab("fo", W2, L.wall, `translate3d(${f(-half - t)}px, ${f(-L.wall)}px, ${f(L.front + t)}px)`, "dm-cds-wood", !L.phone)}
    </>
  );
}

/** A focus that came from the keyboard (a click focuses the sleeve too, but decides by itself). */
function keyboardFocus(el: Element) {
  try {
    return el.matches(":focus-visible");
  } catch {
    return false;
  }
}

/** The back of a sleeve: a few lines like a tracklist and the title small, decorative only. */
function SleeveBack({ index, title, meta, tint }: { index: number; title: string; meta?: string; tint: string }) {
  const rows = [0.72, 0.55, 0.81, 0.46, 0.64];
  return (
    <div className="relative flex h-full flex-col gap-[6%] overflow-hidden p-[7%] text-muted-foreground">
      {/* the back of a sleeve: the round of the record pressed through the card, its label in the sleeve's own ink */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-[18%] top-[46%] block aspect-square w-[64%] rounded-full"
        style={{
          background: `radial-gradient(circle, ${tint} 0 15%, transparent 15.5%), repeating-radial-gradient(circle, color-mix(in srgb, currentColor 9%, transparent) 0 1.2%, transparent 1.2% 3.4%)`,
          boxShadow: "0 0 0 1px color-mix(in srgb, currentColor 22%, transparent)",
          opacity: 0.85,
        }}
      />
      <span className="dm-cds-meta flex justify-between gap-3 font-mono uppercase tracking-[0.12em]">
        <span>{String(index + 1).padStart(2, "0")}</span>
        <span className="min-w-0 truncate">{meta ?? ""}</span>
      </span>
      <span className="dm-cds-meta block truncate font-mono uppercase tracking-[0.12em] text-card-foreground">{title}</span>
      <span className="flex flex-col gap-[9%]" style={{ height: "44%" }}>
        {rows.map((w, r) => (
          <span key={r} className="block h-[7%] min-h-[2px] rounded-full bg-current opacity-30" style={{ width: `${(w * 100).toFixed(0)}%` }} />
        ))}
      </span>
    </div>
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

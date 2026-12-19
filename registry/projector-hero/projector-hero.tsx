"use client";
/**
 * Overhead Projector Hero (Dotmira catalog)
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
export type ProjectorHeroAction = {
  /** Visible text of the link. */
  label: string;
  /** Link target. */
  href: string;
};

export type ProjectorHeroProps = {
  /** Small line above the headline. Default: "Lessons · Pitches · Workshops". */
  eyebrow?: string;
  /** Main headline (the first transparency). Default: "Show the idea, one layer at a time". */
  heading?: string;
  /**
   * A word or short phrase of the headline that the third transparency marks with a highlighter. It must appear in
   * `heading` exactly as written; when it does not, the show runs with two transparencies. Default: "idea".
   */
  highlight?: string;
  /** Short line under the headline. Default: a sentence about notes, arrows and highlights. */
  subheading?: string;
  /** Filled main action; the arrow on the second transparency points at it. Default: { label: "Start a deck", href: "#" }. */
  primaryAction?: ProjectorHeroAction;
  /** Outlined second action. Default: { label: "Watch a lesson", href: "#" }. */
  secondaryAction?: ProjectorHeroAction;
  /** Hand-written note at the tail of the arrow. Default: "Start here". */
  note?: string;
  /**
   * Seconds all transparencies stay on the glass before the presenter takes them off and the show starts again.
   * Values under 4 are raised to 4. Default: 5.
   */
  holdSeconds?: number;
  /**
   * When true, the transparencies come and go by themselves in a loop and the presenter's pen points at the
   * headline and the button. With "reduce motion" switched on in the system, every sheet simply stays on the glass.
   * Default: true.
   */
  autoplay?: boolean;
  /**
   * Let the visitor work the projector: the pen's shadow follows the pointer, a sheet can be dragged across the glass
   * (it lifts off and goes out of focus), a click or tap lays the next sheet or clears the glass; the buttons under the
   * screen do the same from the keyboard. Default: true.
   */
  interactive?: boolean;
  /** Colour of the highlighter (any CSS colour). Default: the theme's --chart-4, else a marker yellow. */
  markerColor?: string;
  /** Colour of the arrow and the note (any CSS colour). Default: the theme's --chart-1, else a marker red. */
  inkColor?: string;
  /** Short note under the screen when interactive; empty to hide. */
  hint?: string;
  /** Text of the button that lays the next sheet (or clears the glass). Default: "Next sheet". */
  nextLabel?: string;
  /** Label of the focus knob. Default: "Focus". */
  focusLabel?: string;
  /** Accessible name of the projector controls. Default: "Projector". */
  controlsLabel?: string;
  /** Names of the three transparencies, announced when a visitor lays them with the button. */
  sheetNames?: [string, string, string];
  /** Announced when the button clears the glass. Default: "Glass cleared". */
  clearedLabel?: string;
  /** Extra classes for the outer section. */
  className?: string;
};

type Rect = { x: number; y: number; w: number; h: number };
type Pose = { x: number; y: number; r: number; o: number };
type Tween = { from: Pose; to: Pose; t0: number; dur: number; travel: boolean };
type Sheet = { on: boolean; pose: Pose; tween: Tween | null; lift: number; liftTarget: number };
type ArrowGeo = { box: Rect; d: string; d2: string; head: string; note: { x: number; y: number } };
type MarkGeo = { box: Rect; d: string };
type Geo = { W: number; H: number; word: Rect | null; btn: Rect | null; arrow: ArrowGeo | null; mark: MarkGeo | null };
type Api = { advance: (announce: boolean) => void; kick: () => void };

const DEFAULT_PRIMARY: ProjectorHeroAction = { label: "Start a deck", href: "#" };
const DEFAULT_SECONDARY: ProjectorHeroAction = { label: "Watch a lesson", href: "#" };
const DEFAULT_NAMES: [string, string, string] = ["Headline sheet", "Arrow sheet", "Highlight sheet"];

/*
 * Keystone: the projector sits below the screen, so the picture is wider at the top. The plane is tilted about its
 * horizontal centre line; pointer coordinates are mapped back through the same perspective (toPlane).
 */
const KEY_DEG = -10;
const KEY_P = 1000;
const KEYSTONE = `perspective(${KEY_P}px) rotateX(${KEY_DEG}deg)`;
const K_SIN = Math.sin((KEY_DEG * Math.PI) / 180);
const K_COS = Math.cos((KEY_DEG * Math.PI) / 180);

/* The show, in seconds of the loop: sheets are laid one by one, held, then pulled off together (top sheet first). */
const LAY_AT = [0, 2, 3.8];
const LAY_DUR = [1, 0.9, 0.8];
const OFF_DUR = 0.85;
const OFF_STAGGER = [0.24, 0.12, 0];
const FADE_DUR = 0.24; // reduced motion: sheets cross-fade instead of travelling
const START = 6.3; // the first paint shows all three sheets; the pen has underlined the word and heads for the button
const HOME_R = [0, -1, 0];
/* Where a sheet comes from and where it is pulled to, in fractions of the glass. */
const ENTRY = [
  { x: 0.16, y: 1.08, r: 6 },
  { x: -0.8, y: 0.3, r: -9 },
  { x: 0.72, y: -0.64, r: 7 },
];
const EXIT = [
  { x: 0.34, y: 1.14, r: 7 },
  { x: -0.12, y: 1.22, r: -5 },
  { x: 0.42, y: 1.28, r: -8 },
];
/* Parallax: a sheet higher in the stack shifts a little more with the pointer, px. */
const DEPTH = [1, 3.5, 6];
const IDLE_MS = 2600;
const DRAG_PX = 6;
const MAX_FOCUS_BLUR = 3.2;

/* Dust on the glass (still) and a few motes drifting in the beam. */
const SPECKS = [
  { l: "13%", t: "19%", s: 5 },
  { l: "84%", t: "27%", s: 3.5 },
  { l: "72%", t: "86%", s: 6 },
  { l: "8%", t: "66%", s: 3 },
  { l: "47%", t: "8%", s: 2.5 },
];
const MOTES = [
  { x: 0.12, y: 0.24, ax: 22, ay: 12, p: 13, ph: 0.3, s: 4 },
  { x: 0.79, y: 0.18, ax: 16, ay: 20, p: 17, ph: 1.7, s: 3 },
  { x: 0.64, y: 0.72, ax: 26, ay: 14, p: 11, ph: 2.9, s: 5 },
  { x: 0.27, y: 0.82, ax: 18, ay: 16, p: 19, ph: 4.1, s: 3 },
  { x: 0.92, y: 0.56, ax: 14, ay: 24, p: 15, ph: 5.3, s: 4 },
];

const STYLES = `
.pj-root{--pj-room:rgba(0,0,0,.05);--pj-lit:rgba(255,255,255,.05);--pj-warm:rgba(255,204,140,.16);--pj-fall:rgba(0,0,0,.14);--pj-speck:rgba(0,0,0,.24);--pj-pen-k:1}
.pj-root[data-pj-dark="0"]{--pj-room:rgba(0,0,0,.065);--pj-lit:rgba(255,255,255,0)}
.pj-root[data-pj-dark="1"]{--pj-room:rgba(0,0,0,.24);--pj-lit:rgba(255,255,255,.11);--pj-warm:rgba(255,214,160,.08);--pj-fall:rgba(0,0,0,.42);--pj-speck:rgba(0,0,0,.55);--pj-pen-k:1.25}
.pj-room{background-color:var(--pj-room);background-image:linear-gradient(to bottom,rgba(0,0,0,.035),transparent 30%,transparent 82%,rgba(0,0,0,.04))}
.pj-case{background-image:linear-gradient(to bottom,color-mix(in oklab,currentColor 30%,transparent),color-mix(in oklab,currentColor 12%,transparent));box-shadow:0 1px 0 color-mix(in oklab,currentColor 10%,transparent),0 6px 14px -6px rgba(0,0,0,.25)}
.pj-plane{transform-origin:50% 50%;-webkit-mask-image:linear-gradient(to right,transparent,#000 16px,#000 calc(100% - 16px),transparent),linear-gradient(to bottom,transparent,#000 12px,#000 calc(100% - 12px),transparent);-webkit-mask-composite:source-in;mask-image:linear-gradient(to right,transparent,#000 16px,#000 calc(100% - 16px),transparent),linear-gradient(to bottom,transparent,#000 12px,#000 calc(100% - 12px),transparent);mask-composite:intersect}
.pj-light{background-color:var(--pj-lit);background-image:radial-gradient(ellipse 58% 62% at 50% 40%,var(--pj-warm),transparent 72%),radial-gradient(ellipse 78% 84% at 50% 44%,transparent 48%,var(--pj-fall) 100%);box-shadow:inset 8px 0 10px -6px rgba(64,128,255,.42),inset -8px 0 10px -6px rgba(255,160,40,.45),inset 0 7px 10px -6px rgba(64,128,255,.26),inset 0 -7px 10px -6px rgba(255,160,40,.3)}
.pj-sheet{will-change:transform;background-color:color-mix(in oklab,currentColor 2.5%,transparent)}
.pj-sheet::before{content:"";position:absolute;inset:0;border-radius:inherit;border:1px solid color-mix(in oklab,currentColor 11%,transparent);pointer-events:none;transition:border-color .18s ease}
.pj-root[data-pj-int="1"] .pj-sheet{cursor:grab}
.pj-root[data-pj-drag="1"],.pj-root[data-pj-drag="1"] *{cursor:grabbing!important}
.pj-ink::before,.pj-mark::before{border-color:color-mix(in oklab,currentColor 7%,transparent)}
.pj-sheet[data-pj-hover="1"]::before{border-color:color-mix(in oklab,currentColor 40%,transparent)}
.pj-tab{color:color-mix(in oklab,currentColor 45%,transparent);transition:color .18s ease}
.pj-sheet[data-pj-hover="1"] .pj-tab{color:currentColor}
.pj-ink{color:var(--pj-ink-c)}
.pj-mark{color:var(--pj-marker);background-color:color-mix(in oklab,currentColor 4%,transparent)}
.pj-mark-fill{fill:currentColor;opacity:.4}
.pj-root[data-pj-dark="0"] .pj-ink,.pj-root[data-pj-dark="0"] .pj-mark{mix-blend-mode:multiply}
.pj-root[data-pj-dark="0"] .pj-mark-fill{opacity:.7}
.pj-root[data-pj-dark="1"] .pj-ink,.pj-root[data-pj-dark="1"] .pj-mark{mix-blend-mode:screen}
.pj-root[data-pj-dark="1"] .pj-mark-fill{opacity:.5}
.pj-speck{background:var(--pj-speck);filter:blur(1px)}
.pj-mote{background:var(--pj-speck);filter:blur(1.2px);will-change:transform}
.pj-pen{color:#000;opacity:calc(var(--pj-pen-o,0) * var(--pj-pen-k));will-change:transform}
.pj-dot{transition:background-color .2s ease}
.pj-dot[data-on="1"]{background-color:currentColor}
@media (prefers-reduced-motion:reduce){.pj-sheet::before,.pj-tab,.pj-dot{transition:none}}
`;

/*
 * Theme tokens come in two formats: whole colours (Tailwind CSS v4 shadcn themes, --chart-1: oklch(…)) and bare HSL
 * numbers (Tailwind CSS v3 themes, --chart-1: 12 76% 61%). The format is checked once after mount.
 */
const HSL_TRIPLET = /^-?[\d.]+(?:deg|rad|grad|turn)?(?:\s+|\s*,\s*)-?[\d.]+%(?:\s+|\s*,\s*)-?[\d.]+%/;
const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const smooth = (u: number) => u * u * (3 - 2 * u);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpPose = (a: Pose, b: Pose, t: number): Pose => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
  r: lerp(a.r, b.r, t),
  o: lerp(a.o, b.o, t),
});
const r1 = (v: number) => Math.round(v * 2) / 2;
const pt = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;

const isControl = (target: EventTarget | null) =>
  target instanceof Element && !!target.closest("a,button,input,select,textarea,label,[role=button]");

/** Layout offset of `el` inside `ancestor` (transforms ignored), or null when it is not inside. */
function offsetIn(el: HTMLElement, ancestor: HTMLElement): Rect | null {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = el;
  while (node && node !== ancestor) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  if (node !== ancestor) return null;
  return { x: r1(x), y: r1(y), w: r1(el.offsetWidth), h: r1(el.offsetHeight) };
}

/** Small seeded random numbers, so the highlighter's ragged edge is the same on every render. */
function seeded(seed: number) {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The highlighter stroke over the word: a band over the lower part of the letters with a ragged felt-tip edge. */
function markGeo(word: Rect): MarkGeo {
  const padX = 14;
  const padY = 8;
  const box = { x: word.x - padX, y: word.y - padY, w: word.w + padX * 2, h: word.h + padY * 2 };
  const x0 = padX - 7;
  const x1 = padX + word.w + 7;
  const y0 = padY + word.h * 0.36;
  const y1 = padY + word.h * 0.96;
  const rand = seeded(Math.round(word.w) + 7);
  const n = Math.max(4, Math.round((x1 - x0) / 24));
  const top: string[] = [];
  const bottom: string[] = [];
  for (let k = 0; k <= n; k += 1) {
    const u = k / n;
    const x = x0 + (x1 - x0) * u;
    top.push(pt(x + (rand() - 0.5) * 4 + (k === 0 ? 5 : 0), y0 + (rand() - 0.5) * 3 - u * 2));
    bottom.push(pt(x + (rand() - 0.5) * 4 - (k === n ? 5 : 0), y1 + (rand() - 0.5) * 3 - u * 2.5));
  }
  return { box, d: `M${top.join(" L")} L${bottom.reverse().join(" L")} Z` };
}

/** The arrow sheet: a note and a hand-drawn arrow that ends at the main button (from its left, or from below). */
function arrowGeo(btn: Rect, W: number): ArrowGeo {
  let box: Rect;
  let S: { x: number; y: number };
  let C1: { x: number; y: number };
  let C2: { x: number; y: number };
  let E: { x: number; y: number };
  let note: { x: number; y: number };
  if (btn.x >= 200) {
    const w = 190;
    const above = 30;
    const h = above + btn.h + 58;
    box = { x: btn.x - w - 4, y: btn.y - above, w, h };
    E = { x: w - 8, y: above + btn.h * 0.5 + 4 };
    S = { x: 72, y: h - 38 };
    C1 = { x: S.x + 4, y: S.y - 36 };
    C2 = { x: E.x - 66, y: E.y + 24 };
    note = { x: 8, y: h - 30 };
  } else {
    const w = Math.max(160, Math.min(240, W - btn.x - 4));
    const h = 92;
    box = { x: btn.x - 6, y: btn.y + btn.h, w, h };
    E = { x: 6 + Math.min(36, btn.w * 0.25), y: 10 };
    S = { x: E.x + 62, y: h - 36 };
    C1 = { x: S.x - 42, y: S.y + 6 };
    C2 = { x: E.x - 6, y: E.y + 38 };
    note = { x: S.x + 8, y: S.y - 9 };
  }
  const d = `M${pt(S.x, S.y)} C${pt(C1.x, C1.y)} ${pt(C2.x, C2.y)} ${pt(E.x, E.y)}`;
  // a second, thinner pass of the marker, slightly off the first one
  const d2 = `M${pt(S.x + 1.5, S.y + 1)} C${pt(C1.x + 2, C1.y + 1.5)} ${pt(C2.x + 1, C2.y + 2)} ${pt(E.x - 1, E.y + 1)}`;
  const a = Math.atan2(E.y - C2.y, E.x - C2.x);
  const L = 15;
  const p1 = pt(E.x - L * Math.cos(a - 0.5), E.y - L * Math.sin(a - 0.5));
  const p2 = pt(E.x - L * Math.cos(a + 0.5), E.y - L * Math.sin(a + 0.5));
  return { box, d, d2, head: `M${p1} L${pt(E.x, E.y)} L${p2}`, note };
}

function sameGeo(a: Geo, b: Geo) {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** True when the colour is dark (the host shows its dark theme). Any CSS colour the browser knows is accepted. */
function isDarkColour(colour: string) {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return false;
    ctx.fillStyle = "#ffffff";
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, alpha] = ctx.getImageData(0, 0, 1, 1).data;
    if (alpha < 16) return false;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b < 118;
  } catch {
    return false;
  }
}

/**
 * First screen shown as an overhead projector on a pull-down screen. The picture is keystoned (wider at the top), has
 * a warm hotspot, light falling off to the corners, soft edges with a blue and amber fringe, dust and grain. Clear
 * transparencies are laid on the glass one by one: the headline, a marker arrow with a note pointing at the main
 * button, and a highlighter stroke over a key word; the presenter's pen points at them; then the sheets are pulled off
 * and the show repeats. The sheets blend like real ink on film (multiply on a light page, screen on a dark one).
 *
 * The visitor works the projector (`interactive`): the pen's shadow follows the pointer or finger (sharp when pressed,
 * soft when hovering), a sheet can be dragged across the glass — it lifts towards the lens, grows a little and goes
 * out of focus, then settles sharp where it is dropped — and a click or tap lays the next sheet or clears the glass.
 * "Next sheet" and the focus knob under the screen are the keyboard path.
 *
 * The headline, text and links are real markup in the projected plane: they stay in the DOM while a sheet is off the
 * glass, and the links sit on the base of the projector, so they never move or blur. With "reduce motion" all sheets
 * stay on the glass and change by a short cross-fade; the pen, dragging and the controls still work. The loop pauses
 * off screen, in a hidden tab, while the visitor is busy and while a control has keyboard focus.
 */
export function ProjectorHero({
  eyebrow = "Lessons · Pitches · Workshops",
  heading = "Show the idea, one layer at a time",
  highlight = "idea",
  subheading = "Stack notes, arrows and highlights over your slides and reveal each one at the moment the room needs it.",
  primaryAction = DEFAULT_PRIMARY,
  secondaryAction = DEFAULT_SECONDARY,
  note = "Start here",
  holdSeconds = 5,
  autoplay = true,
  interactive = true,
  markerColor,
  inkColor,
  hint = "Move to point · drag a sheet · click or tap for the next one",
  nextLabel = "Next sheet",
  focusLabel = "Focus",
  controlsLabel = "Projector",
  sheetNames = DEFAULT_NAMES,
  clearedLabel = "Glass cleared",
  className,
}: ProjectorHeroProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const headingId = `pj-heading-${uid}`;
  const grainId = `pj-grain-${uid}`;

  const rootRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const planeRef = React.useRef<HTMLDivElement>(null);
  const titleRef = React.useRef<HTMLDivElement>(null);
  const arrowRef = React.useRef<HTMLDivElement>(null);
  const markRef = React.useRef<HTMLDivElement>(null);
  const wordRef = React.useRef<HTMLSpanElement>(null);
  const primaryRef = React.useRef<HTMLAnchorElement>(null);
  const penRef = React.useRef<HTMLDivElement>(null);
  const dotsRef = React.useRef<HTMLSpanElement>(null);
  const liveRef = React.useRef<HTMLSpanElement>(null);
  const motesRef = React.useRef<Array<HTMLSpanElement | null>>([]);
  const apiRef = React.useRef<Api | null>(null);
  const focusRef = React.useRef(0);
  const labelsRef = React.useRef({ sheetNames, clearedLabel });

  const [focus, setFocus] = React.useState(0);
  const [hsl, setHsl] = React.useState(false);
  const [geo, setGeo] = React.useState<Geo | null>(null);
  const geoRef = React.useRef<Geo | null>(null);

  const parts = React.useMemo(() => {
    const at = highlight ? heading.indexOf(highlight) : -1;
    if (!highlight || at < 0) return null;
    return [heading.slice(0, at), highlight, heading.slice(at + highlight.length)] as const;
  }, [heading, highlight]);
  const hasMark = parts !== null;

  const rootStyle = React.useMemo(
    () =>
      ({
        "--pj-ink-c": inkColor ?? (hsl ? "hsl(var(--chart-1, 8 78% 54%))" : "var(--chart-1, #e0533a)"),
        "--pj-marker": markerColor ?? (hsl ? "hsl(var(--chart-4, 45 93% 58%))" : "var(--chart-4, #f4c542)"),
      }) as React.CSSProperties,
    [hsl, inkColor, markerColor],
  );

  // Token format and the host's light or dark theme (blend modes and light levels depend on it).
  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    setHsl(HSL_TRIPLET.test(getComputedStyle(root).getPropertyValue("--foreground").trim()));
    let frame = 0;
    const check = () => {
      frame = 0;
      root.dataset.pjDark = isDarkColour(getComputedStyle(root).backgroundColor) ? "1" : "0";
    };
    const later = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    const watch = new MutationObserver(later);
    const options = { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-mode"] };
    watch.observe(document.documentElement, options);
    if (document.body) watch.observe(document.body, options);
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    scheme.addEventListener("change", later);
    return () => {
      watch.disconnect();
      scheme.removeEventListener("change", later);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // Where the key word and the main button sit on the glass: the highlighter and the arrow are drawn to match.
  useIsomorphicLayoutEffect(() => {
    const plane = planeRef.current;
    if (!plane) return;
    let frame = 0;
    let alive = true;
    const measure = () => {
      frame = 0;
      const W = plane.offsetWidth;
      const H = plane.offsetHeight;
      if (!W || !H) return;
      const word = wordRef.current ? offsetIn(wordRef.current, plane) : null;
      const btn = primaryRef.current ? offsetIn(primaryRef.current, plane) : null;
      const next: Geo = {
        W,
        H,
        word,
        btn,
        arrow: btn ? arrowGeo(btn, W) : null,
        mark: word && word.w > 0 ? markGeo(word) : null,
      };
      setGeo((prev) => (prev && sameGeo(prev, next) ? prev : next));
    };
    measure();
    const later = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(later);
    ro?.observe(plane);
    if (titleRef.current) ro?.observe(titleRef.current);
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    fonts?.ready.then(() => {
      if (alive) later();
    });
    return () => {
      alive = false;
      ro?.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [eyebrow, heading, highlight, subheading, primaryAction.label, secondaryAction.label]);

  useIsomorphicLayoutEffect(() => {
    geoRef.current = geo;
  }, [geo]);

  useIsomorphicLayoutEffect(() => {
    labelsRef.current = { sheetNames, clearedLabel };
  }, [sheetNames, clearedLabel]);

  // The projector: one clock for the show, the sheets, the pen and the dust; the pointer layer on top of it.
  React.useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    const plane = planeRef.current;
    if (!root || !stage || !plane) return;
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = reduceQuery.matches;
    const hold = Math.max(4, Number.isFinite(holdSeconds) ? holdSeconds : 5);
    const tLaid = LAY_AT[2] + LAY_DUR[2];
    const tOff = tLaid + hold;
    const cycle = tOff + OFF_STAGGER[0] + OFF_DUR + 0.6;
    const play = autoplay;

    const sheetRefs = [titleRef, arrowRef, markRef];
    const el = (i: number) => sheetRefs[i].current;
    const home = (i: number): Pose => ({ x: 0, y: 0, r: HOME_R[i], o: 1 });
    const size = () => {
      const g = geoRef.current;
      return { W: g?.W || plane.offsetWidth || 800, H: g?.H || plane.offsetHeight || 480 };
    };
    const entry = (i: number): Pose => {
      const { W, H } = size();
      return { x: ENTRY[i].x * W, y: ENTRY[i].y * H, r: ENTRY[i].r, o: 1 };
    };
    const exit = (i: number): Pose => {
      const { W, H } = size();
      return { x: EXIT[i].x * W, y: EXIT[i].y * H, r: EXIT[i].r, o: 1 };
    };
    const sheets: Sheet[] = [0, 1, 2].map((i) => ({ on: true, pose: home(i), tween: null, lift: 0, liftTarget: 0 }));
    const cache: Array<{ el: HTMLElement | null; values: Record<string, string> }> = [0, 1, 2].map(() => ({ el: null, values: {} }));
    const penCache = { t: "", f: "", o: "" };
    const moteCache = ["", "", "", "", ""];

    let clock = START;
    let raf = 0;
    let last = 0;
    let onScreen = true;
    let pageVisible = !document.hidden;
    let engagedUntil = 0;
    let wasEngaged = false;
    let kbFocus = false;
    let hover = -1;

    // The pen: position on the glass (px), height above it (0 = touching, 1 = hovering), visibility.
    const pen = { x: 0, y: 0, h: 1, a: 0 };
    {
      const { W, H } = size();
      pen.x = W + 90;
      pen.y = H + 130;
    }
    const visitor = { x: 0, y: 0, inside: false };
    const parallax = { x: 0, y: 0 };
    let press: {
      id: number;
      i: number;
      sx: number;
      sy: number;
      moved: boolean;
      base: Pose | null;
      mouse: boolean;
    } | null = null;

    const present = (i: number) => !!el(i);
    const now = () => performance.now();

    const report = (announce: boolean, text: string) => {
      const dots = dotsRef.current;
      if (dots) {
        Array.from(dots.children).forEach((child, i) => {
          (child as HTMLElement).dataset.on = sheets[i]?.on ? "1" : "0";
        });
      }
      if (announce && liveRef.current) liveRef.current.textContent = text;
    };

    const lay = (i: number, t: number) => {
      const s = sheets[i];
      if (!present(i) || s.on) return false;
      s.on = true;
      if (reduced) {
        const from = s.tween ? { ...s.pose } : { ...home(i), o: 0 };
        s.tween = { from, to: home(i), t0: t, dur: FADE_DUR, travel: false };
      } else {
        const from = s.tween ? { ...s.pose } : entry(i);
        s.tween = { from, to: home(i), t0: t, dur: LAY_DUR[i], travel: true };
      }
      return true;
    };
    const takeOff = (t: number) => {
      let any = false;
      [2, 1, 0].forEach((i) => {
        const s = sheets[i];
        if (!present(i) || !s.on) return;
        if (press && press.i === i) return; // a sheet in the visitor's hand stays
        any = true;
        s.on = false;
        s.liftTarget = 0;
        if (reduced) s.tween = { from: { ...s.pose }, to: { ...s.pose, o: 0 }, t0: t, dur: FADE_DUR, travel: false };
        else s.tween = { from: { ...s.pose }, to: exit(i), t0: t + OFF_STAGGER[i] * 1000, dur: OFF_DUR, travel: true };
      });
      return any;
    };
    // After the visitor is done, sheets that were pushed aside slide back square on the glass.
    const squareUp = (t: number) => {
      sheets.forEach((s, i) => {
        if (!s.on || s.tween || !present(i)) return;
        const h = home(i);
        if (Math.hypot(s.pose.x - h.x, s.pose.y - h.y) < 1 && Math.abs(s.pose.r - h.r) < 0.2) return;
        s.tween = { from: { ...s.pose }, to: h, t0: t, dur: reduced ? FADE_DUR : 0.7, travel: false };
      });
    };

    const fire = (t: number, from: number, to: number) => {
      for (let i = 0; i < 3; i += 1) if (LAY_AT[i] > from && LAY_AT[i] <= to && lay(i, t)) report(false, "");
      if (tOff > from && tOff <= to && takeOff(t)) report(false, "");
    };
    const runClock = (dt: number, t: number) => {
      const prev = clock;
      clock += dt;
      if (clock >= cycle) {
        fire(t, prev, cycle);
        clock -= cycle;
        fire(t, -1, clock);
      } else fire(t, prev, clock);
    };

    /** One step of the show by hand: lay the next sheet, or clear the glass when all of them are on. */
    const advance = (announce: boolean) => {
      const t = now();
      const next = [0, 1, 2].find((i) => present(i) && !sheets[i].on);
      const names = labelsRef.current.sheetNames;
      if (next !== undefined) {
        lay(next, t);
        clock = LAY_AT[next];
        const total = [0, 1, 2].filter(present).length;
        const count = [0, 1, 2].filter((i) => present(i) && sheets[i].on).length;
        report(announce, `${names[next] ?? ""} · ${count}/${total}`);
      } else {
        takeOff(t);
        clock = tOff;
        report(announce, labelsRef.current.clearedLabel);
      }
      engagedUntil = t + IDLE_MS;
      kick();
    };

    /** Client point → point on the glass (px of the untilted plane), through the preview's zoom and the keystone. */
    const toPlane = (cx: number, cy: number) => {
      const box = stage.getBoundingClientRect();
      const w = stage.offsetWidth;
      const h = stage.offsetHeight;
      const scale = w > 0 && box.width > 0 ? box.width / w : 1;
      const X = (cx - (box.left + box.width / 2)) / scale;
      const Y = (cy - (box.top + box.height / 2)) / scale;
      const denom = KEY_P * K_COS + Y * K_SIN;
      const y = Math.abs(denom) < 1e-3 ? Y : (Y * KEY_P) / denom;
      const x = (X * (KEY_P - y * K_SIN)) / KEY_P;
      return { x: x + w / 2, y: y + h / 2 };
    };

    /** Where the presenter's pen is at loop time c: it points at the arrow, underlines the word, taps the button. */
    const penKey = (c: number) => {
      const g = geoRef.current;
      const { W, H } = size();
      const word = g?.word ?? { x: W * 0.42, y: H * 0.3, w: W * 0.14, h: 56 };
      const btn = g?.btn ?? { x: W * 0.34, y: H * 0.72, w: 150, h: 48 };
      const ox = W + 90;
      const oy = H + 130;
      const wy = word.y + word.h * 0.94;
      const bx = btn.x + btn.w * 0.5;
      const by = btn.y + btn.h * 0.58;
      const keys: Array<[number, number, number, number]> = [
        [0, ox, oy, 1],
        [LAY_AT[1] + 0.4, ox, oy, 1],
        [LAY_AT[1] + 1.3, btn.x - 30, btn.y + btn.h * 0.5 + 6, 1],
        [tLaid + 0.15, word.x - 10, wy - 8, 0.9],
        [tLaid + 0.45, word.x - 2, wy, 0],
        [tLaid + 1.35, word.x + word.w + 2, wy + 1, 0],
        [tLaid + 1.65, word.x + word.w + 16, wy - 14, 1],
        [tLaid + 2.45, bx, by, 1],
        [tLaid + 2.65, bx, by, 0],
        [tLaid + 2.85, bx, by, 1],
        [tLaid + 3.05, bx + 2, by, 0],
        [tLaid + 3.3, bx + 4, by - 2, 1],
        [Math.max(tLaid + 3.9, tOff - 0.5), ox, oy, 1],
        [cycle, ox, oy, 1],
      ];
      for (let k = 1; k < keys.length; k += 1) {
        if (c <= keys[k][0]) {
          const a = keys[k - 1];
          const b = keys[k];
          const u = smooth(clamp((c - a[0]) / Math.max(1e-3, b[0] - a[0]), 0, 1));
          return { x: lerp(a[1], b[1], u), y: lerp(a[2], b[2], u), h: lerp(a[3], b[3], u) };
        }
      }
      return { x: ox, y: oy, h: 1 };
    };

    type StyleKey = "transform" | "filter" | "boxShadow" | "opacity" | "visibility" | "pointerEvents";
    const write = (node: HTMLElement, values: Record<string, string>, key: StyleKey, value: string) => {
      if (values[key] === value) return;
      values[key] = value;
      node.style[key] = value;
    };

    const frame = (t: number) => {
      raf = 0;
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
      last = t;
      const pressing = press !== null;
      const engaged = pressing || t < engagedUntil || kbFocus;
      if (wasEngaged && !engaged) squareUp(t);
      wasEngaged = engaged;
      if (play && !reduced && !engaged) runClock(dt, t);

      const { W, H } = size();
      const visitorOn = interactive && visitor.inside;
      // parallax follows the visitor's pointer and settles back when the pointer leaves
      const tx = visitorOn && !reduced ? clamp((visitor.x / W) * 2 - 1, -1, 1) : 0;
      const ty = visitorOn && !reduced ? clamp((visitor.y / H) * 2 - 1, -1, 1) : 0;
      const kp = 1 - Math.exp(-dt * 6);
      parallax.x += (tx - parallax.x) * kp;
      parallax.y += (ty - parallax.y) * kp;

      let busy = false;
      const fBlur = Math.abs(focusRef.current) * MAX_FOCUS_BLUR;
      for (let i = 0; i < 3; i += 1) {
        const s = sheets[i];
        const node = el(i);
        let travel = 0;
        if (s.tween) {
          busy = true;
          const tw = s.tween;
          const u = clamp((t - tw.t0) / (tw.dur * 1000), 0, 1);
          s.pose = lerpPose(tw.from, tw.to, tw.travel ? ease(u) : smooth(u));
          if (tw.travel) travel = Math.sin(Math.PI * u);
          if (u >= 1) {
            s.tween = null;
            if (!s.on) s.pose = reduced ? { ...home(i), o: 0 } : exit(i);
          }
        }
        const k = 1 - Math.exp(-dt * (s.liftTarget > s.lift ? 18 : 9));
        s.lift += (s.liftTarget - s.lift) * k;
        if (Math.abs(s.liftTarget - s.lift) > 0.002) busy = true;
        else s.lift = s.liftTarget;
        if (!node) continue;
        const c = cache[i];
        if (c.el !== node) {
          c.el = node;
          c.values = {};
        }
        const vals = c.values;
        const visible = s.on || s.tween !== null;
        const L = Math.max(s.lift, travel * 0.85);
        const px = s.pose.x + parallax.x * DEPTH[i];
        const py = s.pose.y + parallax.y * DEPTH[i] * 0.6;
        // The headline sheet holds the page's real h1: off the glass it is only made transparent, so the heading stays
        // in the accessibility tree and in find-in-page; the other sheets are hidden outright
        const keep = i === 0;
        write(node, vals, "visibility", visible || keep ? "" : "hidden");
        if (keep) write(node, vals, "pointerEvents", visible ? "" : "none");
        write(
          node,
          vals,
          "transform",
          `translate3d(${px.toFixed(2)}px,${py.toFixed(2)}px,0) rotate(${s.pose.r.toFixed(2)}deg) scale(${(1 + 0.03 * L).toFixed(4)})`,
        );
        const blur = L * 1.8 + fBlur;
        write(node, vals, "filter", blur > 0.04 ? `blur(${blur.toFixed(2)}px)` : "none");
        write(
          node,
          vals,
          "boxShadow",
          L > 0.02
            ? `0 ${(6 + 16 * L).toFixed(1)}px ${(14 + 26 * L).toFixed(1)}px -10px rgba(0,0,0,${(0.28 * L).toFixed(3)})`
            : "none",
        );
        write(node, vals, "opacity", !visible ? "0" : s.pose.o < 0.999 ? s.pose.o.toFixed(3) : "");
      }

      // The pen follows the visitor (snappy) or the presenter's path (soft); with reduced motion it only fades.
      const penNode = penRef.current;
      if (penNode) {
        let target: { x: number; y: number; h: number } | null = null;
        let k = 7;
        if (visitorOn) {
          target = { x: visitor.x, y: visitor.y, h: pressing ? 0 : 0.85 };
          k = 30;
        } else if (play && !reduced) target = penKey(clock);
        const aTarget = target ? 1 : 0;
        if (target) {
          if (pen.a < 0.01 && (reduced || visitorOn)) {
            pen.x = target.x;
            pen.y = target.y;
          }
          const kk = 1 - Math.exp(-dt * k);
          pen.x += (target.x - pen.x) * kk;
          pen.y += (target.y - pen.y) * kk;
          pen.h += (target.h - pen.h) * (1 - Math.exp(-dt * 16));
          if (Math.hypot(target.x - pen.x, target.y - pen.y) > 0.3 || Math.abs(target.h - pen.h) > 0.01) busy = true;
        }
        const ka = 1 - Math.exp(-dt * (aTarget > pen.a ? 14 : 6));
        pen.a += (aTarget - pen.a) * ka;
        if (Math.abs(aTarget - pen.a) > 0.005) busy = true;
        else pen.a = aTarget;
        const angle = 28 + 12 * clamp(pen.x / W, 0, 1);
        const sx = pen.x + pen.h * 8;
        const sy = pen.y + pen.h * 10;
        const ps = penNode.style;
        const tStr = `translate3d(${sx.toFixed(1)}px,${sy.toFixed(1)}px,0) rotate(${angle.toFixed(1)}deg)`;
        if (penCache.t !== tStr) ps.transform = penCache.t = tStr;
        const fStr = `blur(${(0.5 + pen.h * 2.4).toFixed(2)}px)`;
        if (penCache.f !== fStr) ps.filter = penCache.f = fStr;
        const oStr = (pen.a * (0.4 - 0.14 * pen.h)).toFixed(3);
        if (penCache.o !== oStr) {
          penCache.o = oStr;
          ps.setProperty("--pj-pen-o", oStr);
        }
      }

      // Motes drifting slowly in the beam (still with reduced motion).
      if (!reduced) {
        const secs = t / 1000;
        MOTES.forEach((m, i) => {
          const node = motesRef.current[i];
          if (!node) return;
          const x = m.x * W + m.ax * Math.sin((secs * 2 * Math.PI) / m.p + m.ph);
          const y = m.y * H + m.ay * Math.sin((secs * 2 * Math.PI) / (m.p * 1.37) + m.ph * 1.9);
          const v = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
          if (moteCache[i] !== v) node.style.transform = moteCache[i] = v;
        });
      }

      if (Math.abs(parallax.x - tx) > 0.002 || Math.abs(parallax.y - ty) > 0.002) busy = true;
      if ((play && !reduced) || busy || press || t < engagedUntil) schedule();
    };

    const schedule = () => {
      if (!raf && onScreen && pageVisible) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      schedule();
    };

    // Still motes for reduced motion and for the first paint.
    const placeMotes = () => {
      const { W, H } = size();
      MOTES.forEach((m, i) => {
        const node = motesRef.current[i];
        if (!node) return;
        const v = `translate3d(${(m.x * W).toFixed(1)}px,${(m.y * H).toFixed(1)}px,0)`;
        if (moteCache[i] !== v) node.style.transform = moteCache[i] = v;
      });
    };
    placeMotes();

    const setHover = (i: number) => {
      if (i === hover) return;
      if (hover >= 0) {
        const old = el(hover);
        if (old) delete old.dataset.pjHover;
      }
      hover = i;
      const node = i >= 0 ? el(i) : null;
      if (node) node.dataset.pjHover = "1";
    };
    const sheetOf = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return -1;
      const node = target.closest("[data-pj-sheet]");
      if (!node || !root.contains(node)) return -1;
      const i = Number(node.getAttribute("data-pj-sheet"));
      return Number.isInteger(i) && i >= 0 && i < 3 ? i : -1;
    };

    const blockSelect = (e: Event) => e.preventDefault();
    const lockSelection = () => {
      root.style.userSelect = "none";
      root.style.setProperty("-webkit-user-select", "none");
      document.addEventListener("selectstart", blockSelect, true);
    };
    const unlockSelection = () => {
      root.style.userSelect = "";
      root.style.removeProperty("-webkit-user-select");
      document.removeEventListener("selectstart", blockSelect, true);
    };

    const track = (e: PointerEvent) => {
      const p = toPlane(e.clientX, e.clientY);
      const { W, H } = size();
      visitor.x = p.x;
      visitor.y = p.y;
      visitor.inside = p.x > -10 && p.x < W + 10 && p.y > -10 && p.y < H + 10;
      return p;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (press || (e.pointerType === "mouse" && e.button !== 0) || isControl(e.target)) return;
      const p = track(e);
      const i = sheetOf(e.target);
      press = { id: e.pointerId, i, sx: p.x, sy: p.y, moved: false, base: null, mouse: e.pointerType === "mouse" };
      if (i >= 0) sheets[i].liftTarget = 0.55; // a touch lifts the film a little: it blurs for a moment
      if (press.mouse) lockSelection();
      try {
        root.setPointerCapture(e.pointerId);
      } catch {
        /* capture is a nicety */
      }
      engagedUntil = now() + IDLE_MS;
      kick();
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && !press) return;
      const p = track(e);
      engagedUntil = now() + IDLE_MS;
      if (press && press.id === e.pointerId) {
        const dx = p.x - press.sx;
        const dy = p.y - press.sy;
        if (!press.moved && Math.hypot(dx, dy) > DRAG_PX) {
          press.moved = true;
          if (press.i >= 0) {
            const s = sheets[press.i];
            s.tween = null;
            s.on = true;
            s.pose.o = 1;
            s.liftTarget = 1;
            press.base = { ...s.pose };
            root.dataset.pjDrag = "1";
            report(false, "");
          }
        }
        if (press.moved && press.i >= 0 && press.base) {
          const { W, H } = size();
          const s = sheets[press.i];
          s.pose = {
            x: clamp(press.base.x + dx, -W * 0.42, W * 0.42),
            y: clamp(press.base.y + dy, -H * 0.42, H * 0.42),
            r: press.base.r,
            o: 1,
          };
        }
      } else setHover(visitor.inside ? sheetOf(e.target) : -1);
      kick();
    };
    const finish = (e: PointerEvent, cancelled: boolean) => {
      if (!press || press.id !== e.pointerId) return;
      const done = press;
      press = null;
      if (done.mouse) unlockSelection();
      delete root.dataset.pjDrag;
      if (done.i >= 0) sheets[done.i].liftTarget = 0;
      try {
        root.releasePointerCapture(e.pointerId);
      } catch {
        /* already released */
      }
      if (!cancelled && !done.moved) advance(false);
      if (!done.mouse) {
        visitor.inside = false;
        setHover(-1);
      }
      engagedUntil = now() + IDLE_MS;
      kick();
    };
    const onPointerUp = (e: PointerEvent) => finish(e, false);
    const onPointerCancel = (e: PointerEvent) => finish(e, true);
    const onPointerLeave = (e: PointerEvent) => {
      if (press) return;
      if (e.pointerType === "mouse") {
        visitor.inside = false;
        setHover(-1);
        kick();
      }
    };
    const onFocusIn = (e: FocusEvent) => {
      let visibleFocus = false;
      try {
        visibleFocus = e.target instanceof Element && e.target.matches(":focus-visible");
      } catch {
        visibleFocus = true;
      }
      kbFocus = visibleFocus;
      kick();
    };
    const onFocusOut = (e: FocusEvent) => {
      if (!(e.relatedTarget instanceof Node) || !root.contains(e.relatedTarget)) kbFocus = false;
      kick();
    };

    const onReduce = () => {
      reduced = reduceQuery.matches;
      if (reduced) {
        // the calm variant: every sheet on the glass, square and sharp
        sheets.forEach((s, i) => {
          s.on = true;
          s.tween = null;
          s.pose = home(i);
        });
        placeMotes();
        report(false, "");
      }
      kick();
    };
    const onVisibility = () => {
      pageVisible = !document.hidden;
      last = 0;
      kick();
    };
    const io =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(
            ([entry]) => {
              onScreen = entry.isIntersecting;
              last = 0;
              kick();
            },
            { rootMargin: "64px" },
          );
    io?.observe(root);
    reduceQuery.addEventListener("change", onReduce);
    document.addEventListener("visibilitychange", onVisibility);
    if (interactive) {
      root.addEventListener("pointerdown", onPointerDown);
      root.addEventListener("pointermove", onPointerMove);
      root.addEventListener("pointerup", onPointerUp);
      root.addEventListener("pointercancel", onPointerCancel);
      root.addEventListener("pointerleave", onPointerLeave);
    }
    root.addEventListener("focusin", onFocusIn);
    root.addEventListener("focusout", onFocusOut);
    apiRef.current = { advance, kick };
    report(false, "");
    kick();

    return () => {
      apiRef.current = null;
      if (raf) cancelAnimationFrame(raf);
      io?.disconnect();
      reduceQuery.removeEventListener("change", onReduce);
      document.removeEventListener("visibilitychange", onVisibility);
      root.removeEventListener("pointerdown", onPointerDown);
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerup", onPointerUp);
      root.removeEventListener("pointercancel", onPointerCancel);
      root.removeEventListener("pointerleave", onPointerLeave);
      root.removeEventListener("focusin", onFocusIn);
      root.removeEventListener("focusout", onFocusOut);
      unlockSelection();
      delete root.dataset.pjDrag;
      // leave the sheets square on the glass for whatever renders next
      sheetRefs.forEach((ref) => {
        const node = ref.current;
        if (!node) return;
        node.style.transform = "";
        node.style.filter = "";
        node.style.boxShadow = "";
        node.style.opacity = "";
        node.style.visibility = "";
        node.style.pointerEvents = "";
        delete node.dataset.pjHover;
      });
    };
  }, [autoplay, interactive, holdSeconds]);

  // A newly measured arrow or highlighter sheet is written by the running loop on its next frame.
  React.useEffect(() => {
    apiRef.current?.kick();
  }, [geo]);

  const onFocusChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = clamp(Number(event.target.value) || 0, -10, 10);
    setFocus(value);
    focusRef.current = value / 10;
    apiRef.current?.kick();
  };

  const action =
    "inline-flex h-11 items-center justify-center rounded-[var(--radius)] border px-5 text-[15px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:h-12 sm:px-6";
  const arrow = geo?.arrow ?? null;
  const mark = hasMark ? (geo?.mark ?? null) : null;

  return (
    <section
      ref={rootRef}
      aria-labelledby={headingId}
      data-pj-int={interactive ? "1" : "0"}
      className={cn(
        "pj-root relative isolate flex min-h-full w-full flex-col items-center justify-center overflow-hidden bg-background font-sans text-foreground",
        // touch: a sideways drag moves a sheet, a vertical swipe still scrolls the page
        interactive && "[touch-action:pan-y]",
        className,
      )}
      style={rootStyle}
    >
      <style>{STYLES}</style>
      {/* the room and the pull-down screen's roller case */}
      <div aria-hidden className="pj-room pointer-events-none absolute inset-0" />
      <div aria-hidden className="pj-case pointer-events-none absolute inset-x-0 top-0 h-2.5 sm:h-3" />

      <div className="relative flex w-full max-w-[60rem] flex-col items-center px-4 pb-5 pt-8 sm:px-8 sm:pb-6 sm:pt-10">
        <div ref={stageRef} className="relative w-full">
          <div ref={planeRef} className="pj-plane relative w-full overflow-hidden rounded-[6px]" style={{ transform: KEYSTONE }}>
            {/* the light on the screen: hotspot, fall-off, fringe, grain and dust on the glass */}
            <div aria-hidden className="pointer-events-none absolute inset-0 bg-background">
              <div className="pj-light absolute inset-0" />
              <svg className="absolute inset-0 h-full w-full opacity-[0.07]" focusable="false">
                <filter id={grainId} x="0" y="0" width="100%" height="100%">
                  <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} stitchTiles="stitch" />
                  <feColorMatrix type="saturate" values="0" />
                </filter>
                <rect width="100%" height="100%" filter={`url(#${grainId})`} />
              </svg>
              {SPECKS.map((s, i) => (
                <span
                  key={i}
                  className="pj-speck absolute rounded-full"
                  style={{ left: s.l, top: s.t, width: s.s, height: s.s }}
                />
              ))}
              <svg className="absolute right-[7%] top-[11%] h-8 w-16 [filter:blur(0.5px)]" viewBox="0 0 64 32" fill="none" focusable="false">
                <path
                  d="M2 21c7-13 15 9 25-4s13 8 21-2 9-10 14-8"
                  stroke="var(--pj-speck)"
                  strokeWidth={1.1}
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <div className="flex flex-col items-center px-3 pb-[5.25rem] pt-6 text-center sm:px-10 sm:pt-8">
              {/* sheet 1: the headline — real text, projected */}
              <div
                ref={titleRef}
                data-pj-sheet="0"
                className="pj-sheet relative z-[2] w-full max-w-[46rem] rounded-[3px] px-4 py-5 sm:px-8 sm:py-6"
              >
                <span aria-hidden className="pj-tab absolute left-2 top-1.5 font-mono text-[10px] leading-3 tracking-[0.2em]">
                  01
                </span>
                <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase leading-5 tracking-[0.2em] text-muted-foreground sm:text-xs">
                  <span aria-hidden className="size-1.5 rounded-full bg-primary" />
                  {eyebrow}
                </span>
                <h1
                  id={headingId}
                  className="mx-auto mt-4 max-w-[15em] text-balance text-[2.1rem] font-semibold leading-[1.05] tracking-tight sm:mt-5 sm:text-5xl lg:text-[3.6rem]"
                >
                  {parts ? (
                    <>
                      {parts[0]}
                      <span ref={wordRef} className="whitespace-nowrap">
                        {parts[1]}
                      </span>
                      {parts[2]}
                    </>
                  ) : (
                    heading
                  )}
                </h1>
                {subheading ? (
                  <p className="mx-auto mt-4 max-w-[36rem] text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
                    {subheading}
                  </p>
                ) : null}
              </div>

              {/* the base of the projector: the links never move and never blur */}
              <div className="relative z-[5] mt-6 flex flex-wrap items-center justify-center gap-3">
                <a
                  ref={primaryRef}
                  href={primaryAction.href}
                  className={cn(action, "border-transparent bg-primary text-primary-foreground hover:bg-primary/90")}
                >
                  {primaryAction.label}
                </a>
                <a href={secondaryAction.href} className={cn(action, "border-border bg-background text-foreground hover:bg-muted")}>
                  {secondaryAction.label}
                </a>
              </div>
            </div>

            {/* sheet 2: the marker arrow and the note */}
            {arrow ? (
              <div
                ref={arrowRef}
                data-pj-sheet="1"
                aria-hidden
                className="pj-sheet pj-ink absolute z-[3] rounded-[3px]"
                style={{ left: arrow.box.x, top: arrow.box.y, width: arrow.box.w, height: arrow.box.h }}
              >
                <span className="pj-tab absolute right-2 top-1.5 font-mono text-[10px] leading-3 tracking-[0.2em]">02</span>
                <svg
                  className="absolute inset-0 overflow-visible"
                  width={arrow.box.w}
                  height={arrow.box.h}
                  viewBox={`0 0 ${arrow.box.w} ${arrow.box.h}`}
                  fill="none"
                  focusable="false"
                >
                  <path d={arrow.d} stroke="currentColor" strokeWidth={3.4} strokeLinecap="round" />
                  <path d={arrow.d2} stroke="currentColor" strokeOpacity={0.45} strokeWidth={1.4} strokeLinecap="round" />
                  <path d={arrow.head} stroke="currentColor" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span
                  className="absolute whitespace-nowrap font-mono text-[13px] font-bold uppercase leading-4 tracking-[0.14em]"
                  style={{ left: arrow.note.x, top: arrow.note.y, transform: "rotate(-4deg)", transformOrigin: "0 50%" }}
                >
                  {note}
                </span>
              </div>
            ) : null}

            {/* sheet 3: the highlighter over the key word */}
            {mark ? (
              <div
                ref={markRef}
                data-pj-sheet="2"
                aria-hidden
                className="pj-sheet pj-mark absolute z-[4] rounded-[3px]"
                style={{ left: mark.box.x, top: mark.box.y, width: mark.box.w, height: mark.box.h }}
              >
                <svg
                  className="absolute inset-0 overflow-visible"
                  width={mark.box.w}
                  height={mark.box.h}
                  viewBox={`0 0 ${mark.box.w} ${mark.box.h}`}
                  focusable="false"
                >
                  <path className="pj-mark-fill" d={mark.d} />
                </svg>
              </div>
            ) : null}

            {/* motes in the beam and the presenter's pen (its shadow) */}
            {MOTES.map((m, i) => (
              <span
                key={i}
                ref={(node) => {
                  motesRef.current[i] = node;
                }}
                aria-hidden
                className="pj-mote pointer-events-none absolute left-0 top-0 z-[6] rounded-full opacity-60"
                style={{ width: m.s, height: m.s, marginLeft: -m.s / 2, marginTop: -m.s / 2 }}
              />
            ))}
            <div ref={penRef} aria-hidden className="pj-pen pointer-events-none absolute left-0 top-0 z-[7]">
              <svg
                className="absolute left-0 top-[-70px] overflow-visible"
                width={320}
                height={140}
                viewBox="0 -70 320 140"
                fill="currentColor"
                focusable="false"
              >
                <path d="M0 0L22 -5L250 -6.5Q258 -6.5 258 0Q258 6.5 250 6.5L22 5Z" />
                <ellipse cx={238} cy={18} rx={52} ry={34} />
                <ellipse cx={178} cy={10} rx={30} ry={10} transform="rotate(-6 178 10)" />
                <ellipse cx={198} cy={-10} rx={22} ry={9} transform="rotate(8 198 -10)" />
              </svg>
            </div>
          </div>
        </div>

        {interactive ? (
          <div className="relative mt-5 flex w-full flex-col items-center gap-2.5">
            <div role="group" aria-label={controlsLabel} className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
              <button
                type="button"
                onClick={() => apiRef.current?.advance(true)}
                className="inline-flex h-9 items-center gap-2.5 rounded-[var(--radius)] border border-border bg-background px-3.5 font-mono text-xs uppercase tracking-[0.14em] text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <span aria-hidden className="relative block h-3.5 w-3.5">
                  <span className="absolute left-0 top-0 h-2.5 w-2.5 rounded-[2px] border border-current opacity-50" />
                  <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-[2px] border border-current bg-background" />
                </span>
                {nextLabel}
              </button>
              <label className="inline-flex items-center gap-2.5 font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">
                {focusLabel}
                <input
                  type="range"
                  min={-10}
                  max={10}
                  step={1}
                  value={focus}
                  onChange={onFocusChange}
                  className="h-1.5 w-28 cursor-pointer rounded-full accent-primary outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                />
              </label>
              <span ref={dotsRef} aria-hidden className="inline-flex items-center gap-1.5 text-foreground">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    data-on="1"
                    className={cn("pj-dot block h-2 w-3.5 rounded-[2px] border border-current", i === 2 && !hasMark && "hidden")}
                  />
                ))}
              </span>
            </div>
            {hint ? (
              <p className="text-balance text-center font-mono text-[12px] uppercase leading-5 tracking-[0.16em] text-muted-foreground sm:text-[13px]">
                {hint}
              </p>
            ) : null}
            <span ref={liveRef} aria-live="polite" className="sr-only" />
          </div>
        ) : null}
      </div>
    </section>
  );
}

export default ProjectorHero;

"use client";
/**
 * Trick Shot Hero (Dotmira catalog)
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
export type TrickShotAction = {
  /** Visible text of the link. */
  label: string;
  /** Link target. */
  href: string;
};

export type TrickShotHeroProps = {
  /** Small badge above the headline. Default: "Task planning · for busy teams". */
  eyebrow?: string;
  /** Main headline. Default: "Scattered tasks, sorted in one move". */
  heading?: string;
  /** Short line under the headline; "" hides it. */
  subheading?: string;
  /** Filled main action. Default: { label: "Start planning", href: "#" }. */
  primaryAction?: TrickShotAction;
  /** Outlined second action. Default: { label: "See how it works", href: "#" }. */
  secondaryAction?: TrickShotAction;
  /**
   * The word the balls spell after every break, one ball per letter, the cue ball becomes its full stop. Up to 9
   * letters (longer words are cut with a console warning; put the rest into the headline); a space leaves a gap.
   * Default: "SORTED".
   */
  word?: string;
  /** Seconds the word stays on the table before the rack gathers the balls for the next break. Default: 2.8. */
  holdSeconds?: number;
  /**
   * Breaks by itself in a loop: the rack gathers the balls, the cue strikes from a new spot every time, the balls
   * scatter and roll into the word. With "reduce motion" switched on in the system, the word simply stays. Default: true.
   */
  autoplay?: boolean;
  /**
   * Lets the visitor take the shot: the cue follows the pointer with an aiming line, a click or tap strikes the cue
   * ball from that side, dragging away from the ball pulls the cue back for a harder shot. With keyboard focus on
   * the table ← → aim and Enter or Space strikes. Default: true.
   */
  interactive?: boolean;
  /** Colours of the lettered balls, any CSS colours, used in turn. Default: the theme's --chart-1…--chart-5, else shades of the primary colour. */
  ballColors?: string[];
  /** Short note under the table telling what the pointer does; "" hides it. */
  hint?: string;
  /** Note shown instead of the hint while the table has keyboard focus; also its accessible description. */
  keyboardHint?: string;
  /** Text of the button that gathers the balls and breaks again. Default: "Rack and break". */
  breakLabel?: string;
  /** Accessible name of the table (it is drawn on a canvas). "{word}" is replaced with the word. */
  tableLabel?: string;
  /** Announced when the balls are back in a row after the visitor's shot. "{word}" is replaced with the word. */
  settledLabel?: string;
  /** Extra classes for the outer section. */
  className?: string;
};

type Vec3 = { x: number; y: number; z: number };
type Slot = { kind: "ball"; ch: string } | { kind: "gap" };
type Ball = {
  ch: string;
  cue: boolean;
  tone: number;
  /** order in the row (index into the slot list) */
  slot: number;
  /** place in the rack (index into the rack lattice), −1 for the cue ball */
  rack: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** where the painted label faces (n) and which way its letter reads (e) — the ball's orientation */
  n: Vec3;
  e: Vec3;
  /** the side of the row this ball comes in from, chosen when the guide starts (0 — not yet) */
  side: number;
  /** current target of the guide */
  tx: number;
  ty: number;
};
type Timeline = {
  honest: number;
  ramp: number;
  lane: number;
  laneDur: number;
  soft: number;
  softDur: number;
  snap: number;
  snapDur: number;
  pull: number;
  upright: boolean;
};
type Plan = { side: number; cueAlong: number; cueAcross: number; rackAlong: number; rackAcross: number; aim: number };
type Phase = "hold" | "rack" | "aim" | "run";
type RGB = [number, number, number];
type Palette = {
  balls: string[];
  disc: string;
  letter: string;
  cue: string;
  /** outline of the cue ball, transparent when it stands out by itself */
  cueRing: string;
  spot: string;
  shaft: string;
  ferrule: string;
  tip: string;
  line: string;
  shadow: string;
  dark: boolean;
};
type Controls = { rackAndBreak: () => void; keyboard: (on: boolean) => void };

const DEFAULT_PRIMARY: TrickShotAction = { label: "Start planning", href: "#" };
const DEFAULT_SECONDARY: TrickShotAction = { label: "See how it works", href: "#" };
const DEFAULT_WORD = "SORTED";

const MAX_LETTERS = 9;
/** Widths in ball radii: a ball's place in the row, a gap for a space, the free margin of the table. */
const SLOT_W = 2.3;
const GAP_W = 1.3;
const SIDE_ROOM = 2;
/** The table must be at least this many radii high. */
const HEIGHT_RADII = 9.8;
const R_MAX = 40;
const MAX_DPR = 2;

/* Physics, in table lengths (the long side) and seconds. */
const STEP = 1 / 240;
const BREAK_SPEED = 2.5;
const ROLL_DECEL = 0.6;
const DRAG = 0.3;
const E_BALL = 0.94;
const E_RAIL = 0.76;
const K_GUIDE = 42;
const C_GUIDE = 2 * Math.sqrt(K_GUIDE) * 0.95;
const A_MAX = 3.2;
const LANE = 2.4;
const UPRIGHT_RATE = 5;
const RACK_GAP = 1.004;

/*
 * The run after a strike: plain physics first (`honest`), then the guide fades in (`ramp`); balls come to their column
 * along lanes above and below the row and slide in (`lane`); late overlaps are let through (`soft`) and everything
 * settles exactly (`snap`). Times after `honest`, seconds.
 */
const RUN: Timeline = { honest: 1.2, ramp: 1.6, lane: 1.2, laneDur: 0.9, soft: 2.3, softDur: 0.8, snap: 2.9, snapDur: 0.8, pull: 1, upright: true };
const RUN_CALM: Timeline = { honest: 0.3, ramp: 0.8, lane: 0.5, laneDur: 0.5, soft: 1.2, softDur: 0.5, snap: 1.5, snapDur: 0.5, pull: 1, upright: true };
const RACK: Timeline = { honest: 0, ramp: 0.35, lane: -1, laneDur: 1, soft: 1, softDur: 0.5, snap: 1.1, snapDur: 0.5, pull: 1.6, upright: false };

/* The automatic stroke: the cue comes in, draws back, waits, strikes. Seconds of the aim phase. */
const AIM_IN = 0.25;
const AIM_PULL = 0.65;
const AIM_WAIT = 0.18;
const AIM_STRIKE = 0.07;
const AIM_END = AIM_IN + AIM_PULL + AIM_WAIT + AIM_STRIKE;
/** The very first word: the cue ball rolls in from the far cushion to become its full stop (seconds)… */
const INTRO = 2.2;
/** …and the word then stays this long before the first break, so it is read first. */
const FIRST_HOLD = 1.8;

/* The visitor's cue. */
const IDLE_MS = 2600;
const CLICK_SLOP = 6;
const TAP_POWER = 0.85;
const PULL_MAX = 3.2;
const CALM_POWER = 0.35;
const FOLLOW_MS = 380;
const KEY_STEP = Math.PI / 30;

const BARE_HSL = /^-?[\d.]+(?:deg)?\s+[\d.]+%\s+[\d.]+%(?:\s*\/\s*[\d.]+%?)?$/;

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgb = (c: RGB, alpha = 1) =>
  `rgb(${Math.round(c[0])} ${Math.round(c[1])} ${Math.round(c[2])}${alpha < 1 ? ` / ${alpha.toFixed(3)}` : ""})`;
const distance = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 441.7;
const luma = (c: RGB) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;

const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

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

/** Splits a word into what a reader sees as single letters (accents and emoji stay whole where the browser can tell). */
function letters(text: string): string[] {
  const Seg = typeof Intl !== "undefined" ? Intl.Segmenter : undefined;
  if (typeof Seg === "function") return Array.from(new Seg(undefined, { granularity: "grapheme" }).segment(text), (s) => s.segment);
  return Array.from(text);
}

/** The row: one place per letter, a gap for a space, the full stop (the cue ball) at the end. */
function compileWord(word: string | undefined): { slots: Slot[]; text: string } {
  const source = (word ?? DEFAULT_WORD).replace(/\s+/g, " ").trim();
  const slots: Slot[] = [];
  let count = 0;
  let cut = false;
  for (const ch of letters(source)) {
    if (ch === " ") {
      if (slots.length && slots[slots.length - 1].kind !== "gap") slots.push({ kind: "gap" });
      continue;
    }
    if (count >= MAX_LETTERS) {
      cut = true;
      break;
    }
    slots.push({ kind: "ball", ch });
    count++;
  }
  while (slots.length && slots[slots.length - 1].kind === "gap") slots.pop();
  if (cut && typeof console !== "undefined") {
    console.warn(`TrickShotHero: the word keeps its first ${MAX_LETTERS} letters; put the rest into the headline.`);
  }
  if (!count) return compileWord(DEFAULT_WORD);
  const text = slots.map((s) => (s.kind === "ball" ? s.ch : " ")).join("");
  return { slots, text };
}

/** Width of the row in ball radii, the full stop included. */
const rowUnits = (slots: Slot[]) => slots.reduce((sum, s) => sum + (s.kind === "ball" ? SLOT_W : GAP_W), 0) + SLOT_W;

/** Small seeded random numbers: every break gets its own spot and angle, the same on every reload. */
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

/** Rotates v about the unit axis k by angle a (Rodrigues). */
function rotate(v: Vec3, kx: number, ky: number, kz: number, a: number): Vec3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const dot = kx * v.x + ky * v.y + kz * v.z;
  return {
    x: v.x * c + (ky * v.z - kz * v.y) * s + kx * dot * (1 - c),
    y: v.y * c + (kz * v.x - kx * v.z) * s + ky * dot * (1 - c),
    z: v.z * c + (kx * v.y - ky * v.x) * s + kz * dot * (1 - c),
  };
}
function unit(v: Vec3): Vec3 {
  const l = Math.hypot(v.x, v.y, v.z);
  return l > 1e-6 ? { x: v.x / l, y: v.y / l, z: v.z / l } : { x: 0, y: 0, z: 1 };
}

/**
 * First screen with a trick shot under the headline: a pool table in the theme's colours, seen from above. Lettered
 * balls stand in a rack, the cue strikes, they scatter, collide and bounce off the cushions, and as they slow down they
 * come to rest in one straight row that spells a word, the cue ball becoming its full stop. After a pause the rack
 * gathers them again and the next break comes from a new spot, so the path is never the same. For the first 1.2 s
 * after a strike the table is plain 2D physics (elastic collisions, rolling friction, cushions); then a guide fades
 * in and pulls every ball to its place, so the scatter looks real and the end is always readable. The letters roll
 * with the balls and turn face up at the end.
 *
 * The visitor takes the shot (`interactive`): the cue follows the pointer with an aiming line and a ghost ball where
 * it will hit; a click or tap strikes the cue ball from that side, dragging away from the ball pulls the cue back for
 * a harder shot. With keyboard focus on the table ← → aim and Enter or Space strikes; "Rack and break" under the table
 * starts a new break. While the visitor aims, the loop waits, and it goes on 2.6 s after they stop.
 *
 * With "reduce motion" the balls simply stand in the word: no breaks by themselves, letters stay face up, a visitor's
 * shot is short and soft. The loop pauses off screen and in hidden tabs and sleeps while the word holds. Without
 * canvas the table shows the word as still balls. Colours come from the theme (muted, border, foreground, background,
 * --chart-1…5 or primary), so Tailwind CSS v3 and v4 themes both work, light and dark.
 */
export function TrickShotHero({
  eyebrow = "Task planning · for busy teams",
  heading = "Scattered tasks, sorted in one move",
  subheading = "Collect requests from every channel, let the board put each one where it belongs and watch the week line up before Monday.",
  primaryAction = DEFAULT_PRIMARY,
  secondaryAction = DEFAULT_SECONDARY,
  word = DEFAULT_WORD,
  holdSeconds = 2.8,
  autoplay = true,
  interactive = true,
  ballColors,
  hint = "Move to aim · click or tap to shoot · drag back for power",
  keyboardHint = "← → aim · Enter or Space shoots",
  breakLabel = "Rack and break",
  tableLabel = "Pool table: lettered balls scatter after each break and roll back into the word {word}",
  settledLabel = "Back in order: {word}",
  className,
}: TrickShotHeroProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const headingId = `tsh-heading-${uid}`;
  const hintId = `tsh-hint-${uid}`;

  const rootRef = React.useRef<HTMLElement>(null);
  const tableRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const probeRef = React.useRef<HTMLSpanElement>(null);
  const controlsRef = React.useRef<Controls | null>(null);
  const announceRef = React.useRef<(text: string) => void>(() => {});

  const { slots, text } = React.useMemo(() => compileWord(word), [word]);
  const slotKey = JSON.stringify(slots);
  const colourKey = JSON.stringify(ballColors ?? null);
  const hold = Number.isFinite(holdSeconds) ? Math.min(30, Math.max(0.8, holdSeconds)) : 2.8;
  const units = rowUnits(slots);

  const [drawn, setDrawn] = React.useState(false);
  const [fallback, setFallback] = React.useState(false);
  const [keyboardOn, setKeyboardOn] = React.useState(false);
  const [announce, setAnnounce] = React.useState("");

  const settledText = settledLabel.replace("{word}", text);
  useIsomorphicLayoutEffect(() => {
    announceRef.current = () => setAnnounce((prev) => (prev === settledText ? `${settledText} ` : settledText));
  }, [settledText]);

  React.useEffect(() => {
    if (fallback) return;
    const root = rootRef.current;
    const table = tableRef.current;
    const canvas = canvasRef.current;
    const probe = probeRef.current;
    if (!root || !table || !canvas || !probe) return;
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
    const row = JSON.parse(slotKey) as Slot[];
    const wanted = JSON.parse(colourKey) as string[] | null;
    const rowWidth = rowUnits(row);

    // The balls: one per letter in reading order, then the cue ball (the full stop)
    const rtl = getComputedStyle(root).direction === "rtl";
    const order: number[] = [];
    row.forEach((s, i) => s.kind === "ball" && order.push(i));
    const balls: Ball[] = [];
    const upright = (): { n: Vec3; e: Vec3 } => ({ n: { x: 0, y: 0, z: 1 }, e: { x: 1, y: 0, z: 0 } });
    order.forEach((slot, k) => {
      const s = row[slot];
      balls.push({ ch: s.kind === "ball" ? s.ch : "", cue: false, tone: k, slot, rack: k, x: 0, y: 0, vx: 0, vy: 0, ...upright(), side: 0, tx: 0, ty: 0 });
    });
    const cue: Ball = { ch: "", cue: true, tone: -1, slot: row.length, rack: -1, x: 0, y: 0, vx: 0, vy: 0, n: unit({ x: 0.35, y: -0.3, z: 0.88 }), e: { x: 1, y: 0, z: 0 }, side: 0, tx: 0, ty: 0 };
    balls.push(cue);
    const letterCount = balls.length - 1;
    let rows = 1;
    while ((rows * (rows + 1)) / 2 < letterCount) rows++;

    // Geometry in CSS pixels of the canvas
    let W = 0;
    let H = 0;
    let L = 1;
    let r = 10;
    let dpr = 1;
    let rowY = 0;
    const homeX = new Float64Array(row.length + 1);
    const rackX = new Float64Array(letterCount);
    const rackY = new Float64Array(letterCount);
    const rackCorners: Array<{ x: number; y: number }> = [];
    let rackAxisX = 1;
    let rackAxisY = 0;
    let cueSpotX = 0;
    let cueSpotY = 0;
    let font = "";
    let sprite: HTMLCanvasElement | null = null;

    const rand = seeded(7919 + letterCount * 131);
    let plan: Plan = { side: 1, cueAlong: 0.2, cueAcross: 0.5, rackAlong: 0.7, rackAcross: 0.5, aim: 0 };
    const newPlan = () => {
      plan = {
        side: -plan.side,
        cueAlong: 0.17 + rand() * 0.1,
        cueAcross: 0.24 + rand() * 0.52,
        rackAlong: 0.69 + rand() * 0.05,
        rackAcross: 0.44 + rand() * 0.12,
        aim: (rand() * 2 - 1) * 0.32,
      };
    };

    /** A point of the plan (along the long side of the table, across it) in canvas pixels; `side` mirrors it. */
    const planPoint = (along: number, across: number) => {
      const a = plan.side > 0 ? along : 1 - along;
      return W >= H ? { x: a * W, y: across * H } : { x: across * W, y: (1 - a) * H };
    };

    const layoutRack = () => {
      const cuePt = planPoint(plan.cueAlong, plan.cueAcross);
      const centre = planPoint(plan.rackAlong, plan.rackAcross);
      cueSpotX = Math.min(W - 1.4 * r, Math.max(1.4 * r, cuePt.x));
      cueSpotY = Math.min(H - 1.4 * r, Math.max(1.4 * r, cuePt.y));
      let ux = cueSpotX - centre.x;
      let uy = cueSpotY - centre.y;
      const ul = Math.hypot(ux, uy) || 1;
      ux /= ul;
      uy /= ul;
      rackAxisX = ux;
      rackAxisY = uy;
      const px = -uy;
      const py = ux;
      const D = 2 * r * RACK_GAP;
      const h = (D * Math.sqrt(3)) / 2;
      // apex towards the cue ball; the triangle's centroid sits on the rack spot
      const depth = (rows - 1) * h;
      const apexX = centre.x + ux * (depth * 2) / 3;
      const apexY = centre.y + uy * (depth * 2) / 3;
      let k = 0;
      for (let rIdx = 0; rIdx < rows && k < letterCount; rIdx++) {
        const inRow = Math.min(rIdx + 1, letterCount - k);
        const start = Math.floor((rIdx + 1 - inRow) / 2);
        for (let j = 0; j < inRow; j++, k++) {
          const off = (start + j - rIdx / 2) * D;
          rackX[k] = apexX - ux * rIdx * h + px * off;
          rackY[k] = apexY - uy * rIdx * h + py * off;
        }
      }
      // keep the whole rack on the cloth
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (let i = 0; i < letterCount; i++) {
        minX = Math.min(minX, rackX[i]);
        maxX = Math.max(maxX, rackX[i]);
        minY = Math.min(minY, rackY[i]);
        maxY = Math.max(maxY, rackY[i]);
      }
      const m = 1.5 * r;
      const shiftX = minX < m ? m - minX : maxX > W - m ? W - m - maxX : 0;
      const shiftY = minY < m ? m - minY : maxY > H - m ? H - m - maxY : 0;
      for (let i = 0; i < letterCount; i++) {
        rackX[i] += shiftX;
        rackY[i] += shiftY;
      }
      // the wooden triangle around the full lattice, a little larger than the balls
      rackCorners.length = 0;
      const side = (rows - 1) * D;
      const ax = apexX + shiftX;
      const ay = apexY + shiftY;
      const corners = [
        { x: ax, y: ay },
        { x: ax - ux * depth + px * (side / 2), y: ay - uy * depth + py * (side / 2) },
        { x: ax - ux * depth - px * (side / 2), y: ay - uy * depth - py * (side / 2) },
      ];
      const cx = (corners[0].x + corners[1].x + corners[2].x) / 3;
      const cy = (corners[0].y + corners[1].y + corners[2].y) / 3;
      const inradius = side / (2 * Math.sqrt(3));
      const grow = inradius > 0 ? (inradius + r * 1.2) / inradius : 0;
      for (const c of corners) rackCorners.push({ x: cx + (c.x - cx) * grow, y: cy + (c.y - cy) * grow });
    };

    const buildSprite = (dark: boolean) => {
      const size = Math.max(4, Math.ceil(2 * r * dpr) + 2);
      const sp = document.createElement("canvas");
      sp.width = sp.height = size;
      const s = sp.getContext("2d");
      if (!s) {
        sprite = null;
        return;
      }
      const c = size / 2;
      const R = r * dpr;
      s.beginPath();
      s.arc(c, c, R, 0, Math.PI * 2);
      s.clip();
      const rim = s.createRadialGradient(c, c, R * 0.5, c, c, R);
      rim.addColorStop(0, "rgba(0,0,0,0)");
      rim.addColorStop(1, dark ? "rgba(0,0,0,.42)" : "rgba(0,0,0,.26)");
      s.fillStyle = rim;
      s.fillRect(0, 0, size, size);
      const hx = c - R * 0.36;
      const hy = c - R * 0.42;
      const glow = s.createRadialGradient(hx, hy, 0, hx, hy, R * 0.78);
      glow.addColorStop(0, dark ? "rgba(255,255,255,.34)" : "rgba(255,255,255,.5)");
      glow.addColorStop(1, "rgba(255,255,255,0)");
      s.fillStyle = glow;
      s.fillRect(0, 0, size, size);
      const spec = s.createRadialGradient(hx, hy, 0, hx, hy, R * 0.16);
      spec.addColorStop(0, "rgba(255,255,255,.85)");
      spec.addColorStop(1, "rgba(255,255,255,0)");
      s.fillStyle = spec;
      s.fillRect(0, 0, size, size);
      sprite = sp;
    };

    let palette: Palette = {
      balls: ["#888"],
      disc: "#fff",
      letter: "#111",
      cue: "#111",
      cueRing: "rgba(0,0,0,0)",
      spot: "rgba(255,255,255,.5)",
      shaft: "#333",
      ferrule: "#fff",
      tip: "#36c",
      line: "rgba(0,0,0,.35)",
      shadow: "rgba(0,0,0,.2)",
      dark: false,
    };
    const readColours = () => {
      const read = colourReader();
      const style = getComputedStyle(root);
      const ink = read(style, style.color) ?? [20, 20, 20];
      let paper = read(style, style.backgroundColor);
      if (!paper) paper = luma(ink) > 0.5 ? [10, 10, 10] : [255, 255, 255];
      const cloth = read(style, getComputedStyle(table).backgroundColor) ?? mix(paper, ink, 0.06);
      const primary = read(style, getComputedStyle(probe).backgroundColor) ?? mix(ink, paper, 0.3);
      const dark = luma(paper) < 0.45;
      let tones: RGB[] = [];
      if (wanted && wanted.length) for (const w of wanted) {
        const c = read(style, w);
        if (c) tones.push(c);
      }
      if (!tones.length) {
        for (let k = 1; k <= 5; k++) {
          const c = read(style, `--chart-${k}`);
          if (c) tones.push(c);
        }
      }
      if (tones.length < 2) {
        tones = [primary, mix(primary, ink, 0.45), mix(primary, paper, 0.4), mix(ink, paper, 0.35)];
      }
      // a ball that melts into the cloth gets a little ink
      tones = tones.map((c) => (distance(c, cloth) < 0.14 ? mix(c, ink, 0.35) : c));
      palette = {
        balls: tones.map((c) => rgb(c)),
        disc: rgb(paper),
        letter: rgb(ink),
        // the cue ball is the white one: the paper colour with an ink outline on a light page, the light ink on a dark one
        cue: dark ? rgb(ink) : rgb(mix(paper, ink, 0.03)),
        cueRing: dark ? "rgba(0,0,0,0)" : rgb(ink, 0.6),
        spot: dark ? rgb(paper, 0.55) : rgb(ink, 0.5),
        shaft: rgb(mix(ink, paper, 0.12)),
        ferrule: rgb(paper),
        tip: rgb(primary),
        line: rgb(ink, dark ? 0.45 : 0.38),
        shadow: dark ? "rgba(0,0,0,.4)" : "rgba(0,0,0,.2)",
        dark,
      };
      buildSprite(dark);
    };

    let phase: Phase = "hold";
    let timeline: Timeline = RUN;
    let clock = 0;
    let holdClock = hold - FIRST_HOLD;
    let introLeft = 0; // set once the motion preference is read (below)
    /** The cue ball on its way in at the start: from the far cushion, slowing down, rolling into its place. */
    const introPlace = () => {
      const cue = balls[balls.length - 1];
      if (!cue || introLeft <= 0) return;
      const home = homeX[cue.slot];
      const far = rtl ? r * 1.2 : W - r * 1.2;
      const p = 1 - introLeft / INTRO;
      const x = home + (far - home) * (1 - p) ** 3;
      const moved = x - cue.x;
      cue.x = x;
      cue.y = rowY;
      if (Math.abs(moved) > 1e-3 && Math.abs(moved) < W) {
        const ky = moved > 0 ? 1 : -1;
        cue.n = rotate(cue.n, 0, ky, 0, Math.abs(moved) / r);
        cue.e = rotate(cue.e, 0, ky, 0, Math.abs(moved) / r);
      }
    };
    let aimClock = 0;
    let frameAlpha = 0;
    let frameShift = 0;
    let visitorShot = false;

    const measure = () => {
      const oldW = W;
      const oldH = H;
      const oldR = r;
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const bw = Math.max(1, Math.round(W * dpr));
      const bh = Math.max(1, Math.round(H * dpr));
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
      L = Math.max(1, W, H);
      r = Math.max(4, Math.min(W / (rowWidth + SIDE_ROOM), H / HEIGHT_RADII, R_MAX));
      rowY = H / 2;
      // centres of the row's places, reading order (mirrored on a right-to-left page)
      let x = (W - rowWidth * r) / 2;
      for (let i = 0; i <= row.length; i++) {
        const w = (i < row.length && row[i].kind === "gap" ? GAP_W : SLOT_W) * r;
        const centre = x + w / 2;
        homeX[i] = rtl ? W - centre : centre;
        x += w;
      }
      layoutRack();
      font = `700 ${(r * 0.8).toFixed(2)}px ${getComputedStyle(root).fontFamily || "sans-serif"}`;
      if (oldW > 0 && oldH > 0 && (oldW !== W || oldH !== H || oldR !== r)) {
        const sx = W / oldW;
        const sy = H / oldH;
        for (const b of balls) {
          b.x *= sx;
          b.y *= sy;
          b.vx *= sx;
          b.vy *= sy;
        }
      }
      if (phase === "hold") {
        placeHome();
        introPlace();
      } else if (phase === "aim") placeRack();
      else setTargets();
      readColours();
    };

    const setTargets = () => {
      for (const b of balls) {
        if (phase === "rack") {
          b.tx = b.cue ? cueSpotX : rackX[b.rack];
          b.ty = b.cue ? cueSpotY : rackY[b.rack];
        } else {
          b.tx = homeX[b.slot];
          b.ty = rowY;
        }
      }
    };
    const placeHome = () => {
      for (const b of balls) {
        b.x = b.tx = homeX[b.slot];
        b.y = b.ty = rowY;
        b.vx = b.vy = 0;
        if (!b.cue) Object.assign(b, upright());
      }
    };
    const placeRack = () => {
      for (const b of balls) {
        b.x = b.tx = b.cue ? cueSpotX : rackX[b.rack];
        b.y = b.ty = b.cue ? cueSpotY : rackY[b.rack];
        b.vx = b.vy = 0;
      }
    };

    // ---------------------------------------------------------------- the simulation
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const schemeQuery = window.matchMedia("(prefers-color-scheme: dark)");
    let reduced = reduceQuery.matches;
    introLeft = autoplay && !reduced ? INTRO : 0;

    const step = (h: number) => {
      clock += h;
      const tl = timeline;
      const t = clock - tl.honest;
      const guide = tl.ramp > 0 ? smooth(t / tl.ramp) : 1;
      const lane = tl.lane < 0 ? 1 : smooth((t - tl.lane) / tl.laneDur);
      const solid = 1 - smooth((t - tl.soft) / tl.softDur);
      const settle = smooth((t - tl.snap) / tl.snapDur);
      const decel = ROLL_DECEL * L;
      const amax = A_MAX * L * tl.pull;
      const k = K_GUIDE * tl.pull * tl.pull;
      const c = C_GUIDE * tl.pull;
      for (const b of balls) {
        let ax = 0;
        let ay = 0;
        if (guide > 0) {
          if (tl.lane >= 0 && b.side === 0) {
            const off = b.y - rowY;
            b.side = Math.abs(off) > r * 0.5 ? Math.sign(off) : b.slot % 2 ? 1 : -1;
          }
          const ty = b.ty + (tl.lane >= 0 ? b.side * LANE * r * (1 - lane) : 0);
          ax = guide * (k * (b.tx - b.x) - c * b.vx);
          ay = guide * (k * (ty - b.y) - c * b.vy);
          const a = Math.hypot(ax, ay);
          if (a > amax) {
            ax *= amax / a;
            ay *= amax / a;
          }
        }
        // rolling friction and a little air
        const speed = Math.hypot(b.vx, b.vy);
        if (speed > 0) {
          const drop = Math.min(speed, (decel + DRAG * speed) * h);
          b.vx -= (b.vx / speed) * drop;
          b.vy -= (b.vy / speed) * drop;
        }
        b.vx += ax * h;
        b.vy += ay * h;
        b.x += b.vx * h;
        b.y += b.vy * h;
        // cushions
        if (b.x < r) {
          b.x = r;
          if (b.vx < 0) b.vx = -b.vx * E_RAIL;
        } else if (b.x > W - r) {
          b.x = W - r;
          if (b.vx > 0) b.vx = -b.vx * E_RAIL;
        }
        if (b.y < r) {
          b.y = r;
          if (b.vy < 0) b.vy = -b.vy * E_RAIL;
        } else if (b.y > H - r) {
          b.y = H - r;
          if (b.vy > 0) b.vy = -b.vy * E_RAIL;
        }
      }
      // ball on ball: equal masses, nearly elastic; at the very end late overlaps are let through
      if (solid > 0) {
        const D = 2 * r;
        for (let i = 0; i < balls.length; i++) {
          const a = balls[i];
          for (let j = i + 1; j < balls.length; j++) {
            const b = balls[j];
            let dx = b.x - a.x;
            let dy = b.y - a.y;
            const d2 = dx * dx + dy * dy;
            if (d2 >= D * D) continue;
            let d = Math.sqrt(d2);
            if (d < 1e-6) {
              dx = 1;
              dy = 0;
              d = 1;
            }
            const nx = dx / d;
            const ny = dy / d;
            const push = (D - Math.min(d, D)) * 0.5 * solid;
            a.x -= nx * push;
            a.y -= ny * push;
            b.x += nx * push;
            b.y += ny * push;
            const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
            if (rel < 0) {
              const J = (-(1 + E_BALL) * rel * solid) / 2;
              a.vx -= J * nx;
              a.vy -= J * ny;
              b.vx += J * nx;
              b.vy += J * ny;
            }
          }
        }
      }
      for (const b of balls) {
        if (settle > 0) {
          const f = Math.min(1, h * 7 * settle);
          b.x += (b.tx - b.x) * f;
          b.y += (b.ty - b.y) * f;
          b.vx *= 1 - f;
          b.vy *= 1 - f;
        }
        // the ball rolls without slipping: the label turns about the axis across the motion
        const speed = Math.hypot(b.vx, b.vy);
        if (!reduced && speed > 1e-3) {
          const angle = (speed * h) / r;
          const kx = -b.vy / speed;
          const ky = b.vx / speed;
          b.n = rotate(b.n, kx, ky, 0, angle);
          b.e = rotate(b.e, kx, ky, 0, angle);
        }
        if (tl.upright && !b.cue && t > 1) {
          // letters turn face up as the guide takes over
          const f = 1 - Math.exp(-UPRIGHT_RATE * guide * h);
          let n = { x: b.n.x * (1 - f), y: b.n.y * (1 - f), z: b.n.z * (1 - f) + f };
          if (Math.hypot(n.x, n.y, n.z) < 1e-3) n = { x: 0, y: 0, z: 1 };
          n = unit(n);
          let e = { x: b.e.x + (1 - b.e.x) * f, y: b.e.y * (1 - f), z: b.e.z * (1 - f) };
          const dot = e.x * n.x + e.y * n.y + e.z * n.z;
          e = { x: e.x - n.x * dot, y: e.y - n.y * dot, z: e.z - n.z * dot };
          if (Math.hypot(e.x, e.y, e.z) < 1e-3) e = { x: n.z, y: 0, z: -n.x };
          b.n = n;
          b.e = unit(e);
        } else {
          b.n = unit(b.n);
          b.e = unit(b.e);
        }
      }
    };

    const runEnd = () => timeline.honest + timeline.snap + timeline.snapDur;

    const startRack = () => {
      newPlan();
      layoutRack();
      // rack places are matched to the balls in the order they lie towards the cue spot, so paths rarely cross
      const letterBalls = balls.filter((b) => !b.cue);
      const px = -rackAxisY;
      const py = rackAxisX;
      letterBalls.sort((a, b) => b.x * rackAxisX + b.y * rackAxisY - (a.x * rackAxisX + a.y * rackAxisY));
      let k = 0;
      for (let rIdx = 0; rIdx < rows && k < letterCount; rIdx++) {
        const inRow = Math.min(rIdx + 1, letterCount - k);
        const group = letterBalls.slice(k, k + inRow).sort((a, b) => a.x * px + a.y * py - (b.x * px + b.y * py));
        const places = Array.from({ length: inRow }, (_, j) => k + j).sort((a, b) => rackX[a] * px + rackY[a] * py - (rackX[b] * px + rackY[b] * py));
        group.forEach((b, j) => {
          b.rack = places[j];
        });
        k += inRow;
      }
      phase = "rack";
      timeline = RACK;
      clock = 0;
      for (const b of balls) b.side = 0;
      setTargets();
    };

    const shoot = (dx: number, dy: number, power: number, byVisitor: boolean) => {
      const l = Math.hypot(dx, dy) || 1;
      const calm = reduced;
      const speed = BREAK_SPEED * L * power * (calm ? CALM_POWER : 1);
      if (phase === "hold") for (const b of balls) b.vx = b.vy = 0;
      phase = "run";
      timeline = calm ? RUN_CALM : RUN;
      clock = 0;
      for (const b of balls) b.side = 0;
      setTargets();
      cue.vx = (dx / l) * speed;
      cue.vy = (dy / l) * speed;
      strike = { at: performance.now(), dx: dx / l, dy: dy / l, gap: stick.gap, alpha: Math.max(stick.alpha, byVisitor ? 1 : 0) };
      if (byVisitor) visitorShot = true;
    };

    // ---------------------------------------------------------------- the visitor's cue
    const pointer = { x: 0, y: 0, inside: false, down: false, id: -1, downX: 0, downY: 0, dirX: 1, dirY: 0, pull: 0, moved: false };
    let lastTouch = -1e9;
    let keyboardAim = false;
    let aimAngle = 0;
    let lastDirX = 1;
    let lastDirY = 0;
    let strike: { at: number; dx: number; dy: number; gap: number; alpha: number } | null = null;
    let hiddenUntil = 0;
    const stick = { alpha: 0, dx: 1, dy: 0, gap: 0.5, line: 0 };
    let noSelect = false;
    const keepSelect = { user: "", webkit: "" };

    const visitorBusy = (now: number) => pointer.down || now - lastTouch < IDLE_MS;

    /** Where the letters are, to aim at them when the pointer gives no direction. */
    const towardLetters = () => {
      let x = 0;
      let y = 0;
      for (const b of balls) if (!b.cue) {
        x += b.x;
        y += b.y;
      }
      x = x / Math.max(1, letterCount) - cue.x;
      y = y / Math.max(1, letterCount) - cue.y;
      const l = Math.hypot(x, y);
      return l > 1 ? { x: x / l, y: y / l } : { x: rtl ? -1 : 1, y: 0 };
    };

    /** The cue the visitor holds this frame, if any: direction of the shot and how far the tip stands off the ball. */
    const visitorCue = (now: number) => {
      if (!interactive || now < hiddenUntil) return null;
      if (pointer.down) return { dx: pointer.dirX, dy: pointer.dirY, gap: 0.45 + pointer.pull };
      if (keyboardAim) return { dx: Math.cos(aimAngle), dy: Math.sin(aimAngle), gap: 0.45 };
      if (!pointer.inside || now - lastTouch > IDLE_MS) return null;
      let dx = cue.x - pointer.x;
      let dy = cue.y - pointer.y;
      const l = Math.hypot(dx, dy);
      if (l < r * 0.6) {
        dx = lastDirX;
        dy = lastDirY;
      } else {
        dx /= l;
        dy /= l;
        lastDirX = dx;
        lastDirY = dy;
      }
      return { dx, dy, gap: 0.45 };
    };

    /** The automatic stroke of the aim phase. */
    const autoCue = () => {
      const apex = balls.find((b) => !b.cue && b.rack === 0) ?? balls[0];
      const px = -rackAxisY;
      const py = rackAxisX;
      let dx = apex.x + px * plan.aim * r - cue.x;
      let dy = apex.y + py * plan.aim * r - cue.y;
      const l = Math.hypot(dx, dy) || 1;
      dx /= l;
      dy /= l;
      const t = aimClock;
      let gap = 0.5;
      if (t > AIM_IN) gap += 2.4 * smooth((t - AIM_IN) / AIM_PULL);
      if (t > AIM_IN + AIM_PULL + AIM_WAIT) gap *= 1 - clamp01((t - AIM_IN - AIM_PULL - AIM_WAIT) / AIM_STRIKE);
      return { dx, dy, gap, alpha: smooth(t / AIM_IN) };
    };

    // ---------------------------------------------------------------- drawing
    const ray = (dx: number, dy: number) => {
      // distance from the cue ball along (dx, dy) to the first ball it would touch, or to a cushion
      let best = Infinity;
      let hit: Ball | null = null;
      const D = 2 * r;
      for (const b of balls) {
        if (b === cue) continue;
        const ox = b.x - cue.x;
        const oy = b.y - cue.y;
        const along = ox * dx + oy * dy;
        if (along <= 0) continue;
        const across2 = ox * ox + oy * oy - along * along;
        if (across2 > D * D) continue;
        const s = along - Math.sqrt(D * D - across2);
        if (s > 0 && s < best) {
          best = s;
          hit = b;
        }
      }
      const tx = dx > 1e-6 ? (W - r - cue.x) / dx : dx < -1e-6 ? (r - cue.x) / dx : Infinity;
      const ty = dy > 1e-6 ? (H - r - cue.y) / dy : dy < -1e-6 ? (r - cue.y) / dy : Infinity;
      const wall = Math.max(0, Math.min(tx, ty));
      return hit && best < wall ? { s: best, ball: true } : { s: wall, ball: false };
    };

    const drawStick = (dx: number, dy: number, gap: number, alpha: number) => {
      if (alpha <= 0.01) return;
      const tipX = cue.x - dx * (r + gap * r);
      const tipY = cue.y - dy * (r + gap * r);
      const len = Math.max(9 * r, 0.62 * L);
      const buttX = tipX - dx * len;
      const buttY = tipY - dy * len;
      const nx = -dy;
      const ny = dx;
      const w0 = Math.max(1.6, r * 0.13);
      const w1 = Math.max(3, r * 0.3);
      g.globalAlpha = alpha * (palette.dark ? 0.5 : 0.35);
      g.fillStyle = "rgba(0,0,0,1)";
      const sx = r * 0.28;
      const sy = r * 0.5;
      g.beginPath();
      g.moveTo(tipX + sx + nx * w0, tipY + sy + ny * w0);
      g.lineTo(buttX + sx + nx * w1, buttY + sy + ny * w1);
      g.lineTo(buttX + sx - nx * w1, buttY + sy - ny * w1);
      g.lineTo(tipX + sx - nx * w0, tipY + sy - ny * w0);
      g.closePath();
      g.fill();
      g.globalAlpha = alpha;
      g.fillStyle = palette.shaft;
      g.beginPath();
      g.moveTo(tipX + nx * w0, tipY + ny * w0);
      g.lineTo(buttX + nx * w1, buttY + ny * w1);
      g.lineTo(buttX - nx * w1, buttY - ny * w1);
      g.lineTo(tipX - nx * w0, tipY - ny * w0);
      g.closePath();
      g.fill();
      // ferrule and the chalked tip
      const fl = r * 0.55;
      g.fillStyle = palette.ferrule;
      g.beginPath();
      g.moveTo(tipX + nx * w0, tipY + ny * w0);
      g.lineTo(tipX - dx * fl + nx * w0 * 1.04, tipY - dy * fl + ny * w0 * 1.04);
      g.lineTo(tipX - dx * fl - nx * w0 * 1.04, tipY - dy * fl - ny * w0 * 1.04);
      g.lineTo(tipX - nx * w0, tipY - ny * w0);
      g.closePath();
      g.fill();
      g.fillStyle = palette.tip;
      g.beginPath();
      g.moveTo(tipX + nx * w0, tipY + ny * w0);
      g.lineTo(tipX - dx * r * 0.14 + nx * w0, tipY - dy * r * 0.14 + ny * w0);
      g.lineTo(tipX - dx * r * 0.14 - nx * w0, tipY - dy * r * 0.14 - ny * w0);
      g.lineTo(tipX - nx * w0, tipY - ny * w0);
      g.closePath();
      g.fill();
      g.globalAlpha = 1;
    };

    const drawAim = (dx: number, dy: number, alpha: number) => {
      if (alpha <= 0.01) return;
      const hit = ray(dx, dy);
      const ex = cue.x + dx * hit.s;
      const ey = cue.y + dy * hit.s;
      g.globalAlpha = alpha;
      g.strokeStyle = palette.line;
      g.lineWidth = Math.max(1, r * 0.07);
      g.setLineDash([r * 0.32, r * 0.3]);
      g.beginPath();
      g.moveTo(cue.x + dx * r, cue.y + dy * r);
      g.lineTo(ex, ey);
      g.stroke();
      g.setLineDash([]);
      if (hit.ball) {
        g.beginPath();
        g.arc(ex, ey, r, 0, Math.PI * 2);
        g.stroke();
      }
      g.globalAlpha = 1;
    };

    const drawBall = (b: Ball) => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = b.cue ? palette.cue : palette.balls[b.tone % palette.balls.length];
      g.beginPath();
      g.arc(b.x, b.y, r, 0, Math.PI * 2);
      g.fill();
      if (b.cue && palette.cueRing !== "rgba(0,0,0,0)") {
        g.strokeStyle = palette.cueRing;
        g.lineWidth = Math.max(1, r * 0.09);
        g.beginPath();
        g.arc(b.x, b.y, r - g.lineWidth / 2, 0, Math.PI * 2);
        g.stroke();
      }
      const { n, e } = b;
      const showLabel = b.cue ? n.z > -0.1 : n.z > -0.05;
      if (showLabel) {
        g.save();
        g.beginPath();
        g.arc(b.x, b.y, r, 0, Math.PI * 2);
        g.clip();
        // orthographic view of a flat label lying on the sphere: its two axes are e and n × e, seen from above
        const fx = n.y * e.z - n.z * e.y;
        const fy = n.z * e.x - n.x * e.z;
        g.setTransform(dpr * e.x, dpr * e.y, dpr * fx, dpr * fy, dpr * (b.x + n.x * r), dpr * (b.y + n.y * r));
        if (b.cue) {
          g.fillStyle = palette.spot;
          g.beginPath();
          g.arc(0, 0, r * 0.17, 0, Math.PI * 2);
          g.fill();
        } else {
          g.fillStyle = palette.disc;
          g.beginPath();
          g.arc(0, 0, r * 0.6, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = palette.letter;
          g.fillText(b.ch, 0, r * 0.03, r * 1.02);
        }
        g.restore();
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      if (sprite) g.drawImage(sprite, b.x - (sprite.width / dpr) / 2, b.y - (sprite.height / dpr) / 2, sprite.width / dpr, sprite.height / dpr);
    };

    const drawFrame = () => {
      if (frameAlpha <= 0.01 || !rackCorners.length) return;
      const sx = -rackAxisX * frameShift * r;
      const sy = -rackAxisY * frameShift * r;
      g.globalAlpha = frameAlpha;
      g.strokeStyle = palette.letter;
      g.lineWidth = Math.max(2, r * 0.26);
      g.lineJoin = "round";
      g.beginPath();
      if (rows === 1) {
        g.arc(rackX[0] + sx, rackY[0] + sy, r * 1.55, 0, Math.PI * 2);
      } else {
        rackCorners.forEach((c, i) => (i ? g.lineTo(c.x + sx, c.y + sy) : g.moveTo(c.x + sx, c.y + sy)));
        g.closePath();
      }
      g.globalAlpha = frameAlpha * (palette.dark ? 0.6 : 0.5);
      g.stroke();
      g.globalAlpha = 1;
    };

    const draw = () => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      drawFrame();
      if (stick.line > 0.01) drawAim(stick.dx, stick.dy, stick.line);
      g.fillStyle = palette.shadow;
      for (const b of balls) {
        g.beginPath();
        g.ellipse(b.x + r * 0.16, b.y + r * 0.3, r * 1.02, r * 0.96, 0, 0, Math.PI * 2);
        g.fill();
      }
      g.font = font;
      g.textAlign = "center";
      g.textBaseline = "middle";
      for (const b of balls) drawBall(b);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawStick(stick.dx, stick.dy, stick.gap, stick.alpha);
    };

    // ---------------------------------------------------------------- the loop
    let onScreen = true;
    let lost = false;
    let raf = 0;
    let last = 0;
    let acc = 0;
    let dirty = true;
    let wakeUntil = 0;
    let sleepTimer = 0;
    let sleepFrom = 0;

    const holdRuns = () => autoplay && !reduced && phase === "hold";
    const canRun = () => onScreen && !document.hidden && !lost;
    const needFrames = (now: number) => canRun() && (phase !== "hold" || introLeft > 0 || dirty || now < wakeUntil || pointer.down);

    /** Counts the hold time that passed while the loop slept (the visitor's busy time does not count). */
    const credit = (now: number) => {
      if (!sleepTimer) return;
      clearTimeout(sleepTimer);
      sleepTimer = 0;
      if (holdRuns()) holdClock += Math.max(0, now - Math.max(sleepFrom, lastTouch + IDLE_MS)) / 1000;
    };

    const finishRun = () => {
      for (const b of balls) {
        b.x = b.tx = homeX[b.slot];
        b.y = b.ty = rowY;
        b.vx = b.vy = 0;
        if (!b.cue) Object.assign(b, upright());
      }
      phase = "hold";
      holdClock = 0;
      if (visitorShot) announceRef.current(text);
      visitorShot = false;
    };
    const finishRack = () => {
      placeRack();
      phase = "aim";
      aimClock = 0;
      frameAlpha = 1;
      frameShift = 0;
    };

    const update = (now: number, dt: number) => {
      if (phase === "run" || phase === "rack") {
        acc = Math.min(acc + dt, STEP * 14);
        while (acc >= STEP) {
          step(STEP);
          acc -= STEP;
        }
        if (phase === "rack") {
          frameAlpha = smooth((clock - 0.5) / 0.5);
          frameShift = 0;
          if (clock >= runEnd()) finishRack();
        } else {
          frameAlpha = Math.max(0, frameAlpha - dt * 5);
          if (clock >= runEnd()) finishRun();
        }
      } else if (phase === "aim") {
        // the rack is lifted off, then the cue strikes by itself unless the visitor is aiming
        frameShift += dt * 3;
        frameAlpha = Math.max(0, 1 - smooth(frameShift / 1.3));
        if (visitorBusy(now)) aimClock = 0;
        else {
          aimClock += dt;
          if (aimClock >= AIM_END) {
            const a = autoCue();
            shoot(a.dx, a.dy, 1, false);
          }
        }
      } else if (phase === "hold" && introLeft > 0) {
        introLeft = Math.max(0, introLeft - dt);
        introPlace();
        if (introLeft === 0) {
          const cue = balls[balls.length - 1];
          if (cue) cue.x = homeX[cue.slot];
        }
      } else if (holdRuns() && !visitorBusy(now)) {
        holdClock += dt;
        if (holdClock >= hold) startRack();
      }
      if (phase !== "hold") introLeft = 0;

      // the cue on the table this frame
      const held = visitorCue(now);
      let target = 0;
      let lineTarget = 0;
      if (strike && now - strike.at < FOLLOW_MS) {
        // follow-through: the cue goes on a little and fades
        const p = (now - strike.at) / FOLLOW_MS;
        stick.dx = strike.dx;
        stick.dy = strike.dy;
        stick.gap = strike.gap + (-0.35 - strike.gap) * smooth(p * 4);
        stick.alpha = Math.min(1, strike.alpha) * (1 - smooth((p - 0.25) / 0.75));
        stick.line = Math.max(0, stick.line - dt * 8);
        return;
      }
      strike = null;
      if (held) {
        stick.dx = held.dx;
        stick.dy = held.dy;
        stick.gap = held.gap;
        target = 1;
        lineTarget = 1;
      } else if (phase === "aim" && !reduced) {
        const a = autoCue();
        stick.dx = a.dx;
        stick.dy = a.dy;
        stick.gap = a.gap;
        target = a.alpha;
      }
      const f = Math.min(1, dt * 12);
      stick.alpha += (target - stick.alpha) * (target > stick.alpha && phase === "aim" && !held ? 1 : f);
      stick.line += (lineTarget - stick.line) * f;
      if (Math.abs(target - stick.alpha) > 0.01 || Math.abs(lineTarget - stick.line) > 0.01) wakeUntil = Math.max(wakeUntil, now + 50);
    };

    const frame = (ms: number) => {
      raf = 0;
      const dt = last ? Math.min(0.05, (ms - last) / 1000) : 1 / 60;
      last = ms;
      const now = performance.now();
      update(now, dt);
      draw();
      dirty = false;
      schedule();
    };

    function schedule() {
      const now = performance.now();
      if (raf) return;
      if (needFrames(now)) {
        credit(now);
        raf = requestAnimationFrame(frame);
        return;
      }
      last = 0;
      acc = 0;
      if (!sleepTimer && holdRuns() && canRun()) {
        // nothing moves while the word holds: sleep until the next rack instead of drawing empty frames
        sleepFrom = now;
        const wait = Math.max((hold - holdClock) * 1000, lastTouch + IDLE_MS - now, 16);
        sleepTimer = window.setTimeout(() => {
          const t = performance.now();
          credit(t);
          if (holdRuns() && holdClock >= hold - 0.001) startRack();
          dirty = true;
          schedule();
        }, wait + 8);
      }
    }
    const pause = () => {
      credit(performance.now());
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    };
    const wake = (ms = 500) => {
      wakeUntil = Math.max(wakeUntil, performance.now() + ms);
      dirty = true;
      schedule();
    };

    // ---------------------------------------------------------------- events
    const listeners = new AbortController();
    const { signal } = listeners;
    const quiet = { passive: true, signal };

    // Pointer position in CSS pixels of the canvas, also when an ancestor scales the page (CSS zoom or a transform)
    const locate = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      const zoom = canvas.offsetWidth > 0 ? box.width / canvas.offsetWidth : 1;
      return { x: (e.clientX - box.left) / zoom, y: (e.clientY - box.top) / zoom };
    };
    const allowSelect = () => {
      if (!noSelect) return;
      noSelect = false;
      document.body.style.userSelect = keepSelect.user;
      document.body.style.setProperty("-webkit-user-select", keepSelect.webkit);
    };

    if (interactive) {
      table.addEventListener(
        "pointermove",
        (e) => {
          const at = locate(e);
          pointer.x = at.x;
          pointer.y = at.y;
          pointer.inside = true;
          keyboardAim = false;
          lastTouch = performance.now();
          if (pointer.down && e.pointerId === pointer.id) {
            if (Math.hypot(at.x - pointer.downX, at.y - pointer.downY) > CLICK_SLOP) pointer.moved = true;
            // dragging away from the ball draws the cue back
            const back = -((at.x - pointer.downX) * pointer.dirX + (at.y - pointer.downY) * pointer.dirY) / r;
            pointer.pull = Math.max(0, Math.min(PULL_MAX, back));
          }
          wake(IDLE_MS + 300);
        },
        quiet,
      );
      table.addEventListener(
        "pointerdown",
        (e) => {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          const at = locate(e);
          pointer.x = pointer.downX = at.x;
          pointer.y = pointer.downY = at.y;
          pointer.inside = true;
          pointer.down = true;
          pointer.moved = false;
          pointer.pull = 0;
          pointer.id = e.pointerId;
          keyboardAim = false;
          lastTouch = performance.now();
          let dx = cue.x - at.x;
          let dy = cue.y - at.y;
          const l = Math.hypot(dx, dy);
          if (l < r * 0.6) {
            const t = towardLetters();
            dx = t.x;
            dy = t.y;
          } else {
            dx /= l;
            dy /= l;
          }
          pointer.dirX = lastDirX = dx;
          pointer.dirY = lastDirY = dy;
          try {
            table.setPointerCapture(e.pointerId);
          } catch {
            /* capture is a nicety */
          }
          if (e.pointerType !== "touch" && !noSelect) {
            // a drag that starts on the table must not select the headline it passes over
            noSelect = true;
            keepSelect.user = document.body.style.userSelect;
            keepSelect.webkit = document.body.style.getPropertyValue("-webkit-user-select");
            document.body.style.userSelect = "none";
            document.body.style.setProperty("-webkit-user-select", "none");
          }
          wake(IDLE_MS + 300);
        },
        quiet,
      );
      const release = (e: PointerEvent) => {
        if (!pointer.down || e.pointerId !== pointer.id) return;
        pointer.down = false;
        pointer.id = -1;
        const now = performance.now();
        lastTouch = now;
        if (e.type === "pointerup" && (!pointer.moved || pointer.pull > 0.25)) {
          const power = pointer.pull > 0.25 ? TAP_POWER + (pointer.pull / PULL_MAX) * 0.45 : TAP_POWER;
          stick.gap = 0.45 + pointer.pull;
          shoot(pointer.dirX, pointer.dirY, power, true);
          hiddenUntil = now + 700;
        }
        pointer.pull = 0;
        if (e.pointerType !== "mouse") pointer.inside = false;
        allowSelect();
        wake(IDLE_MS + 300);
      };
      table.addEventListener("pointerup", release, quiet);
      table.addEventListener("pointercancel", release, quiet);
      table.addEventListener(
        "pointerleave",
        () => {
          if (!pointer.down) pointer.inside = false;
          wake();
        },
        quiet,
      );
      table.addEventListener(
        "keydown",
        (e) => {
          if (e.altKey || e.ctrlKey || e.metaKey) return;
          const now = performance.now();
          const turn = e.shiftKey ? KEY_STEP / 5 : KEY_STEP;
          const left = e.key === "ArrowLeft" || e.key === "ArrowUp";
          const right = e.key === "ArrowRight" || e.key === "ArrowDown";
          if (left || right) {
            e.preventDefault();
            if (!keyboardAim) {
              // the first arrow picks up the cue where it points at the letters
              const t = towardLetters();
              aimAngle = Math.atan2(t.y, t.x);
            }
            aimAngle += left ? -turn : turn;
            keyboardAim = true;
            lastTouch = now;
            wake(IDLE_MS + 300);
          } else if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (e.repeat) return;
            stick.gap = 0.45;
            shoot(Math.cos(aimAngle), Math.sin(aimAngle), 0.9, true);
            hiddenUntil = now + 600;
            lastTouch = now;
            wake(IDLE_MS + 300);
            return;
          } else if (e.key === "Escape") {
            keyboardAim = false;
            wake();
          }
        },
        { signal },
      );
      document.addEventListener("selectstart", (e) => noSelect && e.preventDefault(), { signal });
    }

    controlsRef.current = {
      rackAndBreak: () => {
        lastTouch = -1e9;
        if (reduced) {
          const t = towardLetters();
          shoot(t.x, t.y, 1, true);
        } else startRack();
        wake();
      },
      keyboard: (on: boolean) => {
        keyboardAim = on;
        if (on) {
          const t = towardLetters();
          aimAngle = Math.atan2(t.y, t.x);
          lastTouch = performance.now();
        }
        wake(on ? IDLE_MS + 300 : 300);
      },
    };

    const sizeWatch = new ResizeObserver(() => {
      measure();
      draw();
      dirty = false;
      schedule();
    });
    sizeWatch.observe(canvas);

    const screenWatch = new IntersectionObserver(
      (entries) => {
        onScreen = entries.some((entry) => entry.isIntersecting);
        if (!onScreen) pause();
        schedule();
      },
      { rootMargin: "64px" },
    );
    screenWatch.observe(table);

    const recolour = () => {
      readColours();
      draw();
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
        if (reduced && phase !== "run") {
          // the calm view is the word itself
          phase = "hold";
          holdClock = 0;
          placeHome();
        }
        wake();
      },
      { signal },
    );
    document.addEventListener(
      "visibilitychange",
      () => {
        if (document.hidden) pause();
        schedule();
      },
      { signal },
    );
    // A 2D canvas can lose its backing store under memory pressure: pause, then repaint when it is back
    canvas.addEventListener(
      "contextlost",
      () => {
        lost = true;
        pause();
      },
      { signal },
    );
    canvas.addEventListener(
      "contextrestored",
      () => {
        lost = false;
        buildSprite(palette.dark);
        wake();
      },
      { signal },
    );

    measure();
    placeHome();
    draw();
    dirty = false;
    setDrawn(true);
    schedule();

    return () => {
      listeners.abort();
      allowSelect();
      pause();
      if (sleepTimer) clearTimeout(sleepTimer);
      sleepTimer = 0;
      sizeWatch.disconnect();
      screenWatch.disconnect();
      themeWatch.disconnect();
      controlsRef.current = null;
    };
  }, [slotKey, colourKey, hold, autoplay, interactive, fallback, text]);

  const onFocus = (e: React.FocusEvent<HTMLDivElement>) => {
    let visible = true;
    try {
      visible = e.currentTarget.matches(":focus-visible");
    } catch {
      visible = true;
    }
    if (!visible) return;
    setKeyboardOn(true);
    controlsRef.current?.keyboard(true);
  };
  const onBlur = () => {
    setKeyboardOn(false);
    controlsRef.current?.keyboard(false);
  };

  const live = interactive && !fallback;
  const label = tableLabel.replace("{word}", text);
  const showStill = fallback || !drawn;
  const ballSize = `min(calc(200cqw / ${(units + SIDE_ROOM).toFixed(2)}), calc(200cqh / ${HEIGHT_RADII}), ${2 * R_MAX}px)`;

  return (
    <section
      ref={rootRef}
      aria-labelledby={headingId}
      className={cn(
        "relative isolate flex min-h-full w-full flex-col justify-center overflow-hidden bg-background font-sans text-foreground",
        className,
      )}
    >
      {/* resolves the theme's primary colour for the canvas */}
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
          {/* the rails: border colour with a soft shade, three sights on every rail */}
          <div className="relative rounded-[calc(var(--radius)+10px)] border border-border bg-border p-[var(--tsh-rail)] shadow-sm [--tsh-rail:10px] sm:[--tsh-rail:14px]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[inherit] bg-gradient-to-b from-foreground/[0.04] to-foreground/[0.12]"
            />
            <Sights />
            <div
              ref={tableRef}
              role="group"
              aria-label={label}
              aria-describedby={live && (keyboardOn ? keyboardHint : hint) ? hintId : undefined}
              tabIndex={live ? 0 : undefined}
              onFocus={live ? onFocus : undefined}
              onBlur={live ? onBlur : undefined}
              className={cn(
                "relative aspect-[4/5] w-full select-none overflow-hidden rounded-[var(--radius)] bg-muted outline-none sm:aspect-[2.15/1]",
                "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                // touch: a tap shoots and a sideways drag pulls the cue, a vertical swipe still scrolls the page
                live && "cursor-crosshair touch-pan-y [-webkit-tap-highlight-color:transparent]",
              )}
              style={{ containerType: "size" } as React.CSSProperties}
            >
              {/* cushion shade and a soft vignette of the cloth (a separate layer, so the focus ring stays visible) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[inherit]"
                style={{
                  boxShadow: "inset 0 0 0 1px rgba(0,0,0,.06), inset 0 2px 10px rgba(0,0,0,.16)",
                  backgroundImage: "radial-gradient(ellipse 75% 70% at 50% 45%, transparent 55%, rgba(0,0,0,.1))",
                }}
              />
              <canvas ref={canvasRef} aria-hidden="true" className={cn("absolute inset-0 block size-full", fallback && "hidden")} />
              {showStill ? <StillRow slots={slots} size={ballSize} /> : null}
            </div>
          </div>
          {live ? (
            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 sm:justify-between">
              {hint || keyboardHint ? (
                <p id={hintId} className="font-mono text-[11px] uppercase leading-4 tracking-[0.1em] text-muted-foreground sm:text-xs">
                  {keyboardOn ? keyboardHint : hint}
                </p>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => controlsRef.current?.rackAndBreak()}
                className="inline-flex h-8 items-center rounded-full border border-border bg-background px-3 text-xs font-medium text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                {breakLabel}
              </button>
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

/** Three sights on every rail, like the diamonds of a real table. */
function Sights() {
  const at = ["25%", "50%", "75%"];
  const dot = "absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground/25";
  const half = "calc(var(--tsh-rail) / 2)";
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {at.map((p) => (
        <React.Fragment key={p}>
          <span className={dot} style={{ left: p, top: half }} />
          <span className={dot} style={{ left: p, top: `calc(100% - ${half})` }} />
          <span className={dot} style={{ top: p, left: half }} />
          <span className={dot} style={{ top: p, left: `calc(100% - ${half})` }} />
        </React.Fragment>
      ))}
    </div>
  );
}

/**
 * The word as still balls: the server render until the canvas has drawn its first frame, and for good where canvas is
 * missing. Sizes follow the same rule as the canvas (container units of the cloth), so nothing jumps when it takes over.
 */
function StillRow({ slots, size }: { slots: Slot[]; size: string }) {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 flex items-center justify-center"
      style={{ gap: `calc(${size} * 0.15)` }}
    >
      {slots.map((s, i) =>
        s.kind === "gap" ? (
          <span key={i} className="shrink-0" style={{ width: `calc(${size} * 0.5)` }} />
        ) : (
          <span
            key={i}
            className="flex shrink-0 items-center justify-center rounded-full bg-primary shadow-[0_3px_6px_rgba(0,0,0,.18)]"
            style={{ width: size, height: size }}
          >
            <span
              className="flex aspect-square w-[60%] items-center justify-center rounded-full bg-background font-bold leading-none text-foreground"
              style={{ fontSize: `calc(${size} * 0.4)` }}
            >
              {s.ch}
            </span>
          </span>
        ),
      )}
      <span className="shrink-0 rounded-full bg-foreground shadow-[0_3px_6px_rgba(0,0,0,.18)]" style={{ width: size, height: size }} />
    </div>
  );
}

export default TrickShotHero;

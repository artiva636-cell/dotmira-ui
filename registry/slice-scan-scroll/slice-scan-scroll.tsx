"use client";
/**
 * Slice Scan Scroll (Dotmira catalog)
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

/** One substance of a specimen. Materials are painted in their order, so a later one covers an earlier one. */
export type SliceMaterial = {
  /** Stable key (used by `materialNames`). */
  id: string;
  /** Name shown by the probe under the pointer. */
  name: string;
  /** Tone between the page background (0) and the text colour (1). @default 0 */
  shade?: number;
  /** How much of the accent colour is mixed in, 0…1. @default 0 */
  tint?: number;
  /** Cut solids get technical-drawing hatching. @default false */
  hatch?: boolean;
  /** Part of the silhouette drawn for the earlier, translucent slices. @default false */
  shell?: boolean;
};

/**
 * A volumetric object given by signed distance fields. `field` writes, for the point (x, y, z), the signed distance
 * to every material into `out` (negative inside), in the order of `materials`. The object lives in the cube
 * −0.5…0.5 (x to the right, y up, z away from the viewer); `depth` is the z range the scan travels through.
 */
export type SliceSpecimen = {
  materials: SliceMaterial[];
  field: (x: number, y: number, z: number, out: Float32Array) => void;
  /** z range of the scan, front to back. @default [-0.3, 0.3] */
  depth?: [number, number];
};

/** A callout that appears on its own slice. */
export type SliceNote = {
  /** Depth of the slice, 0 (front) … 1 (back). */
  at: number;
  title: string;
  text?: string;
  /** Point of the slice the leader line goes to, in specimen units (−0.5…0.5, y up). */
  x: number;
  y: number;
};

export type SliceSpecimenName = "flask" | "geode";

/** Texts of the component itself, for other languages. */
export type SliceScanScrollLabels = {
  /** Caption of the small side view with the cutting plane. */
  side: string;
  /** Hint under the controls: what the pointer does. */
  hint: string;
  /** The same hint on a touch screen. */
  hintTouch: string;
  /** Accessible names of the controls. */
  previous: string;
  next: string;
  play: string;
  pause: string;
  /** Accessible name of the depth gauge (a slider). */
  depth: string;
  /** What the probe says outside the object. */
  outside: string;
  /** Accessible name of the list of callouts. */
  notes: string;
};

export type SliceScanScrollProps = Omit<React.ComponentPropsWithoutRef<"section">, "children"> & {
  /** The object that is scanned: a built-in one or your own fields. @default "flask" */
  specimen?: SliceSpecimenName | SliceSpecimen;
  /** Callouts along the depth. Defaults to the built-in specimen's own notes (none for your own specimen). */
  notes?: SliceNote[];
  /** Small line over the heading. */
  eyebrow?: string;
  heading?: string;
  /** Paragraph of the section (real text). */
  text?: string;
  /** Depth of the whole scan in `unit`, for the gauge and the probe. */
  depth?: number;
  unit?: string;
  /** Names of materials by id, for other languages. */
  materialNames?: Record<string, string>;
  /** Accent colour of the slices (any CSS colour or a theme variable name). Default: --chart-1, then primary. */
  accentColor?: string;
  /**
   * Scroll length of the whole section (CSS length); the stage stays pinned for this length minus one screen.
   * Viewport units (vh, svh, dvh, lvh) are counted in heights of the pinned stage. @default about 3.6 screens
   */
  height?: string;
  labels?: Partial<SliceScanScrollLabels>;
  /**
   * The scan answers the pointer: moving tilts the cutting plane toward it and a probe names the material under it,
   * dragging scans deeper or back, a click or tap goes to the next callout; buttons and a depth gauge (arrow keys,
   * Page Up/Down, Home, End). Scrolling the page takes control back. @default true
   */
  interactive?: boolean;
  /** When the visitor stops, the plane travels through the object by itself, pausing at every callout. @default true */
  autoPlay?: boolean;
  className?: string;
};

type Geo = { W: number; H: number; S: number; sx: number; sy: number; gx: number; below: boolean };
type Ui = { step: number; note: number };
type Engine = {
  onScroll: () => void;
  grab: () => void;
  scrub: (p: number) => void;
  drop: () => void;
  next: (wrap?: boolean) => void;
  prev: () => void;
  goTo: (p: number) => void;
  /** Moves the depth by d from where it is heading (key repeat adds up). */
  nudge: (d: number) => void;
  toggle: () => void;
  setActive: (on: boolean) => void;
};
type RGB = [number, number, number];

/* ---------------------------------------------------------------- distance fields */

const len2 = (x: number, y: number) => Math.sqrt(x * x + y * y);
const len3 = (x: number, y: number, z: number) => Math.sqrt(x * x + y * y + z * z);

function roundBox(px: number, py: number, pz: number, bx: number, by: number, bz: number, r: number) {
  const qx = Math.abs(px) - bx + r;
  const qy = Math.abs(py) - by + r;
  const qz = Math.abs(pz) - bz + r;
  return len3(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
}

/** Upright cylinder of radius r between heights y0 and y1. */
function cylY(px: number, py: number, pz: number, r: number, y0: number, y1: number) {
  const dx = len2(px, pz) - r;
  const dy = Math.abs(py - (y0 + y1) / 2) - (y1 - y0) / 2;
  return Math.min(Math.max(dx, dy), 0) + len2(Math.max(dx, 0), Math.max(dy, 0));
}

function smin(a: number, b: number, k: number) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

/** A perfume flask: thick glass, the fragrance with a meniscus and bubbles, a dip tube, a metal collar and a cap. */
const FLASK: SliceSpecimen = {
  depth: [-0.165, 0.165],
  materials: [
    { id: "glass", name: "Glass", shade: 0.12, hatch: true, shell: true },
    { id: "air", name: "Air", shade: 0 },
    { id: "liquid", name: "Fragrance", shade: 0.04, tint: 0.55 },
    { id: "bubble", name: "Air bubble", shade: 0 },
    { id: "tube", name: "Dip tube", shade: 0.6 },
    { id: "collar", name: "Metal collar", shade: 0.5, hatch: true, shell: true },
    { id: "cap", name: "Cap", shade: 0.3, hatch: true, shell: true },
    { id: "cap-air", name: "Air", shade: 0 },
    { id: "pump", name: "Pump", shade: 0.66 },
  ],
  field(x, y, z, o) {
    const yy = y + 0.04;
    const body = roundBox(x, yy + 0.08, z, 0.27, 0.27, 0.17, 0.09);
    const neck = cylY(x, yy, z, 0.072, 0.1, 0.29);
    o[0] = smin(body, neck, 0.05);
    const cavity = roundBox(x, yy + 0.055, z, 0.235, 0.215, 0.135, 0.06);
    const air = smin(cavity, cylY(x, yy, z, 0.034, 0.08, 0.3), 0.03);
    o[1] = air;
    // the surface climbs the glass a little at the walls
    const liquid = Math.max(air, yy - 0.02 - 0.016 * Math.exp(Math.min(0, air) / 0.02));
    o[2] = liquid;
    let bubble = len3(x - 0.12, yy + 0.13, z - 0.06) - 0.034;
    bubble = Math.min(bubble, len3(x + 0.09, yy + 0.21, z - 0.095) - 0.022);
    bubble = Math.min(bubble, len3(x - 0.05, yy + 0.03, z + 0.07) - 0.02);
    bubble = Math.min(bubble, len3(x + 0.16, yy + 0.04, z + 0.03) - 0.027);
    bubble = Math.min(bubble, len3(x - 0.17, yy + 0.22, z + 0.04) - 0.018);
    o[3] = Math.max(bubble, liquid);
    o[4] = cylY(x, yy, z, 0.011, -0.255, 0.33);
    o[5] = cylY(x, yy, z, 0.09, 0.262, 0.318);
    o[6] = cylY(x, yy, z, 0.088, 0.335, 0.44) - 0.02;
    o[7] = cylY(x, yy, z, 0.086, 0.318, 0.44);
    o[8] = Math.min(cylY(x, yy, z, 0.03, 0.318, 0.39), cylY(x, yy, z, 0.013, 0.29, 0.33));
  },
};

/** A geode: a rough crust, agate bands that follow the hollow, a lining of quartz and a jagged crystal hollow. */
const GEODE: SliceSpecimen = {
  depth: [-0.3, 0.3],
  materials: [
    { id: "crust", name: "Crust", shade: 0.5, hatch: true, shell: true },
    { id: "agate-1", name: "Agate band", shade: 0.1, tint: 0.35 },
    { id: "agate-2", name: "Agate band", shade: 0.3 },
    { id: "agate-3", name: "Agate band", shade: 0.04, tint: 0.62 },
    { id: "chalcedony", name: "Chalcedony", shade: 0.16 },
    { id: "quartz", name: "Quartz crystals", shade: 0.05, tint: 0.14 },
    { id: "hollow", name: "Hollow", shade: 0 },
  ],
  field(x, y, z, o) {
    const n =
      0.022 * Math.sin(6.1 * x + 1.3) * Math.sin(5.3 * y + 0.4) * Math.sin(5.7 * z + 2.2) +
      0.012 * Math.sin(13.1 * x + 4.7 * z + 0.5) * Math.sin(11.3 * y - 3.1 * x + 1.7) +
      0.005 * Math.sin(29 * x + 17 * y + 23 * z);
    const outer = len3(x * 1.02, y * 1.12, z * 1.06) - 0.34 - n;
    const cx = x - 0.035;
    const cy = y - 0.015;
    const cavity = len3(cx, cy * 1.25, z * 1.1) - 0.15 + 0.012 * Math.sin(9 * x + 2 * z) * Math.sin(8 * y + 1);
    const grown = cavity - 0.07;
    const ripple = 0.004 * Math.sin(23 * x - 19 * y + 7 * z);
    o[0] = outer;
    o[1] = outer + (grown - outer) * 0.16 + ripple;
    o[2] = outer + (grown - outer) * 0.34 - ripple;
    o[3] = outer + (grown - outer) * 0.52 + ripple;
    o[4] = outer + (grown - outer) * 0.74;
    o[5] = cavity - 0.03;
    // crystals point into the hollow: where they stand, the hollow is smaller
    const teeth = Math.abs(Math.sin(31 * cx + 7) * Math.sin(29 * cy + 3) * Math.sin(27 * z + 1));
    o[6] = cavity + 0.05 * Math.sqrt(teeth);
  },
};

type Preset = { specimen: SliceSpecimen; notes: SliceNote[]; eyebrow: string; heading: string; text: string; depth: number };

const PRESETS: Record<SliceSpecimenName, Preset> = {
  flask: {
    specimen: FLASK,
    eyebrow: "Cross-section · 64 mm",
    heading: "What is inside the flask",
    text: "The plane moves through the bottle one millimetre at a time: thick glass, the fragrance, a dip tube thinner than a match and a cap held by a metal collar.",
    depth: 64,
    notes: [
      { at: 0.08, title: "Solid front wall", text: "Five millimetres of glass", x: -0.1, y: -0.08 },
      { at: 0.3, title: "Fragrance", text: "Fifty millilitres, with a meniscus at the glass", x: 0.14, y: -0.16 },
      { at: 0.48, title: "Dip tube", text: "Draws from the very bottom", x: 0, y: -0.12 },
      { at: 0.64, title: "Cap and collar", text: "The pump is sealed in metal", x: 0.085, y: 0.35 },
      { at: 0.79, title: "Air bubble", text: "Trapped since filling", x: -0.09, y: -0.25 },
    ],
  },
  geode: {
    specimen: GEODE,
    eyebrow: "Cross-section · 80 mm",
    heading: "Inside the stone",
    text: "A plain grey nodule on the outside. Slice it and the crust gives way to agate bands that follow the hollow, and to quartz crystals that grew toward its middle.",
    depth: 80,
    notes: [
      { at: 0.1, title: "Weathered crust", text: "Limestone that held the cavity", x: -0.12, y: 0.08 },
      { at: 0.3, title: "Agate bands", text: "Each band is a pulse of silica", x: 0.2, y: -0.08 },
      { at: 0.5, title: "Crystal hollow", text: "Never filled completely", x: 0.035, y: 0.015 },
      { at: 0.68, title: "Quartz lining", text: "Points grow toward the middle", x: -0.06, y: -0.1 },
    ],
  },
};

/* ---------------------------------------------------------------- marching squares */

/**
 * The region where the field is negative and its outline, from a grid of (N+1)² samples, in unit coordinates of the
 * square (y down). Every cell adds its part of the region in the same turning order, rows of full cells as one
 * rectangle, so the whole region fills in one pass without seams; saddles are decided by the cell's centre.
 */
function contour(g: Float32Array, off: number, N: number, fill: Path2D | null, line: Path2D | null) {
  const R = N + 1;
  const k = 1 / N;
  for (let j = 0; j < N; j++) {
    const top = off + j * R;
    const bottom = top + R;
    const y0 = j * k;
    const y1 = y0 + k;
    let run = -1;
    for (let i = 0; i < N; i++) {
      const a = g[top + i];
      const b = g[top + i + 1];
      const c = g[bottom + i + 1];
      const d = g[bottom + i];
      const sa = a < 0;
      const sb = b < 0;
      const sc = c < 0;
      const sd = d < 0;
      const code = (sa ? 8 : 0) | (sb ? 4 : 0) | (sc ? 2 : 0) | (sd ? 1 : 0);
      if (code === 15) {
        if (run < 0) run = i;
        continue;
      }
      if (run >= 0) {
        fill?.rect(run * k, y0, (i - run) * k, k);
        run = -1;
      }
      if (code === 0) continue;
      const x0 = i * k;
      const x1 = x0 + k;
      // crossings, each edge interpolated the same way as in the neighbouring cell
      const T = sa !== sb ? x0 + (a / (a - b)) * k : 0;
      const Rt = sb !== sc ? y0 + (b / (b - c)) * k : 0;
      const B = sd !== sc ? x0 + (d / (d - c)) * k : 0;
      const L = sa !== sd ? y0 + (a / (a - d)) * k : 0;
      const saddle = code === 5 || code === 10;
      const joined = saddle && a + b + c + d < 0;
      if (fill) {
        if (saddle && !joined) {
          if (code === 10) {
            fill.moveTo(x0, y0);
            fill.lineTo(T, y0);
            fill.lineTo(x0, L);
            fill.closePath();
            fill.moveTo(x1, Rt);
            fill.lineTo(x1, y1);
            fill.lineTo(B, y1);
            fill.closePath();
          } else {
            fill.moveTo(T, y0);
            fill.lineTo(x1, y0);
            fill.lineTo(x1, Rt);
            fill.closePath();
            fill.moveTo(B, y1);
            fill.lineTo(x0, y1);
            fill.lineTo(x0, L);
            fill.closePath();
          }
        } else {
          let first = true;
          const put = (x: number, y: number) => {
            if (first) fill.moveTo(x, y);
            else fill.lineTo(x, y);
            first = false;
          };
          if (sa) put(x0, y0);
          if (sa !== sb) put(T, y0);
          if (sb) put(x1, y0);
          if (sb !== sc) put(x1, Rt);
          if (sc) put(x1, y1);
          if (sc !== sd) put(B, y1);
          if (sd) put(x0, y1);
          if (sd !== sa) put(x0, L);
          fill.closePath();
        }
      }
      if (line) {
        if (saddle) {
          if (joined === (code === 10)) {
            line.moveTo(T, y0);
            line.lineTo(x1, Rt);
            line.moveTo(B, y1);
            line.lineTo(x0, L);
          } else {
            line.moveTo(T, y0);
            line.lineTo(x0, L);
            line.moveTo(x1, Rt);
            line.lineTo(B, y1);
          }
        } else {
          let n = 0;
          const seg = (x: number, y: number) => {
            if (n === 0) line.moveTo(x, y);
            else line.lineTo(x, y);
            n++;
          };
          if (sa !== sb) seg(T, y0);
          if (sb !== sc) seg(x1, Rt);
          if (sc !== sd) seg(B, y1);
          if (sd !== sa) seg(x0, L);
        }
      }
    }
    if (run >= 0) fill?.rect(run * k, y0, (N - run) * k, k);
  }
}

/** A cutting plane: its centre on the z axis and two in-plane directions. */
type Plane = { z: number; U: [number, number, number]; V: [number, number, number] };

/** The plane at depth z, turned by a about the vertical axis and by b about the horizontal one. */
function planeAt(z: number, a: number, b: number): Plane {
  const U: [number, number, number] = [Math.cos(a), 0, Math.sin(a)];
  const v0: [number, number, number] = [0, Math.cos(b), Math.sin(b)];
  const dot = v0[0] * U[0] + v0[1] * U[1] + v0[2] * U[2];
  const V: [number, number, number] = [v0[0] - dot * U[0], v0[1] - dot * U[1], v0[2] - dot * U[2]];
  const l = len3(V[0], V[1], V[2]) || 1;
  return { z, U, V: [V[0] / l, V[1] / l, V[2] / l] };
}

/** Samples every material on an (N+1)² grid of the plane: u from left to right, v from top to bottom. */
function sample(spec: SliceSpecimen, plane: Plane, N: number, grid: Float32Array, out: Float32Array) {
  const R = N + 1;
  const RR = R * R;
  const M = spec.materials.length;
  const { U, V, z } = plane;
  for (let j = 0; j <= N; j++) {
    const v = 0.5 - j / N;
    const bx = v * V[0];
    const by = v * V[1];
    const bz = z + v * V[2];
    for (let i = 0; i <= N; i++) {
      const u = i / N - 0.5;
      out.fill(1);
      spec.field(bx + u * U[0], by + u * U[1], bz + u * U[2], out);
      const at = j * R + i;
      for (let m = 0; m < M; m++) grid[m * RR + at] = out[m];
    }
  }
}

/* ---------------------------------------------------------------- colours */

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
const rgba = (c: RGB, alpha = 1) => `rgb(${Math.round(c[0])} ${Math.round(c[1])} ${Math.round(c[2])} / ${alpha})`;
const distance = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 441.7;
const luma = (c: RGB) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;

type Palette = { paper: RGB; ink: RGB; accent: RGB; fills: string[]; font: string };

/* ---------------------------------------------------------------- timing */

const LEVELS = 30; // depths of the translucent earlier slices
const GHOSTS = 6;
const NOTE_WINDOW = 0.08; // a callout is shown this far (in depth) around its slice
const BASE_CELL = 4.5; // grid cell of the live slice in px; grows on a slow device
const MAX_CELL = 9;
const MAX_DPR = 2;
const MAX_TILT = 0.42;
const WOBBLE = 0.08;
const GAUGE_W = 68;
const NOTE_ROOM = 104;

const SWEEP_MS = 10000; // the whole depth by itself
const RETURN_MS = 3200;
const HOLD_STOP_MS = 1500;
const HOLD_END_MS = 2200;
const HOLD_START_MS = 900;
const CALM_STEP_MS = 2400;
const IDLE_HAND_MS = 3000;
const IDLE_SCROLL_MS = 3000;
const FIRST_START_MS = 400;
const BLEND_MS = 450;
const SNAP = 0.035;
const SNAP_MS = 260;
const SCROLL_TAKEBACK = 8;
const DRAG_SLOP = 6;
const PROBE_MS = 2600;
const SCREENS = 2.6;
const VIEWPORT_LENGTH = /^\s*(\d*\.?\d+)\s*(?:vh|svh|dvh|lvh)\s*$/i;
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

const DEFAULT_LABELS: SliceScanScrollLabels = {
  side: "Side",
  hint: "Move to tilt the plane · drag to scan · click for the next layer",
  hintTouch: "Swipe sideways to scan · tap for the next layer",
  previous: "Previous layer",
  next: "Next layer",
  play: "Scan by itself",
  pause: "Pause",
  depth: "Depth",
  outside: "Outside",
  notes: "Layers",
};

const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const inOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const smooth = (t: number) => t * t * (3 - 2 * t);

function watchReducedMotion(onChange: () => void) {
  const mq = window.matchMedia(REDUCED_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function usePrefersReducedMotion(): boolean {
  return React.useSyncExternalStore(
    watchReducedMotion,
    () => window.matchMedia(REDUCED_QUERY).matches,
    () => false,
  );
}

/** Square scan, gauge beside it; on a narrow stage the callouts go under the square. */
function fitScan(W: number, H: number): Geo {
  const avail = Math.max(40, W - GAUGE_W);
  let S = Math.max(40, Math.min(H, avail));
  let below = false;
  if (avail < 520 && H - S >= NOTE_ROOM * 0.8) {
    below = true;
    S = Math.max(40, Math.min(avail, H - NOTE_ROOM));
  }
  const sx = Math.max(0, (avail - S) / 2);
  const sy = below ? Math.max(0, (H - S - NOTE_ROOM) / 2) : Math.max(0, (H - S) / 2);
  return { W, H, S, sx, sy, gx: sx + S, below };
}

/** Where a callout's anchor is, where its label stands and where the leader line ends. */
function notePlace(g: Geo, n: SliceNote) {
  const ax = g.sx + (clamp(n.x, -0.5, 0.5) + 0.5) * g.S;
  const ay = g.sy + (0.5 - clamp(n.y, -0.5, 0.5)) * g.S;
  if (g.below) {
    const top = g.sy + g.S + 10;
    return { ax, ay, ex: ax, ey: top, side: "below" as const, edge: 0, top, width: Math.min(g.S, 360) };
  }
  const left = n.x < 0;
  const edge = left ? g.sx + g.S * 0.24 : g.sx + g.S * 0.76;
  const room = left ? edge - 4 : g.gx - edge - 4;
  const width = clamp(room, 120, 232);
  const top = clamp(ay, g.sy + 40, g.sy + g.S - 40);
  return { ax, ay, ex: edge, ey: top, side: left ? ("left" as const) : ("right" as const), edge, top, width };
}

/* Frame of the pinned stage in container units: copy beside the scan on a landscape stage of 40rem and more,
 * copy above it on a phone. */
const STYLES = `
.dm-ssc-stage{container-type:size}
.dm-ssc-frame{box-sizing:border-box;display:grid;width:100%;height:100%;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,calc(90cqw + 36px)) auto;grid-template-areas:"copy" "scan" "ctrl";align-content:center;gap:2.2cqh;padding:3.5cqh 5cqw 3cqh}
.dm-ssc-left{display:contents}
.dm-ssc-copy{grid-area:copy;display:flex;min-width:0;flex-direction:column;gap:.5rem}
.dm-ssc-ctrl{grid-area:ctrl;min-width:0}
.dm-ssc-scan{grid-area:scan;position:relative;min-width:0;min-height:0}
.dm-ssc-text{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
@container (min-width: 40rem) and (min-aspect-ratio: 1/1){
.dm-ssc-frame{grid-template-columns:minmax(0,30fr) minmax(0,70fr);grid-template-rows:minmax(0,1fr);grid-template-areas:"left scan";align-content:stretch;gap:4cqw;padding:6cqh 5cqw}
.dm-ssc-left{grid-area:left;display:flex;min-width:0;flex-direction:column;justify-content:center;gap:2rem}
.dm-ssc-text{display:block;overflow:visible}
}
.dm-ssc-stage[data-on]{cursor:crosshair;touch-action:pan-y;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.dm-ssc-stage[data-on] [data-ssc-ui]{cursor:auto;-webkit-user-select:text;user-select:text}
.dm-ssc-stage[data-on] [data-ssc-ui] button,.dm-ssc-stage[data-on] [role=slider]{cursor:pointer}
.dm-ssc-stage[data-drag],.dm-ssc-stage[data-drag] *{cursor:grabbing!important}
.dm-ssc-note{will-change:opacity}
.dm-ssc-readout{transition:opacity .15s ease-out}
.dm-ssc-hint{opacity:.55}
.dm-ssc-touch{display:none}
@media (hover: none){.dm-ssc-mouse{display:none}.dm-ssc-touch{display:inline}}
@keyframes dm-ssc-hint{0%,100%{opacity:.35}50%{opacity:.85}}
.dm-ssc-stage[data-live] .dm-ssc-hint{animation:dm-ssc-hint 2.4s ease-in-out infinite}
.dm-ssc-flat .dm-ssc-note{position:static!important;opacity:1!important;visibility:visible!important;transform:none!important;max-width:none!important;width:auto!important}
.dm-ssc-flat{display:flex;flex-direction:column;gap:.5rem;padding:1rem 0}
@media (prefers-reduced-motion: reduce){.dm-ssc-readout{transition:none}.dm-ssc-stage .dm-ssc-hint{animation:none!important}}
`;

/**
 * «Slice scan»: a pinned section where scrolling moves a cutting plane through a solid object, and the screen shows
 * its true cross-section, like one image of a scanner series: the outline and the inner layers, cavities and bubbles
 * change from slice to slice. The object is a set of distance fields, so every frame is a real section (marching
 * squares on a grid that adapts to the device), drawn with technical hatching on cut solids; the slices already passed
 * stay behind it as a faint stack, so the object reads as a volume. A side view shows where the plane is, a depth gauge
 * runs beside the scan, and callouts with leader lines appear on their own slices.
 *
 * The scan answers the pointer (`interactive`): moving tilts the cutting plane toward it and a probe names the
 * material under the cursor, dragging scans deeper or back, a click or tap goes to the next callout; the depth gauge is
 * a slider for the keyboard. When the visitor stops, the plane travels through the object by itself (`autoPlay`),
 * pausing at every callout, and returns. With reduced motion it steps from callout to callout and the plane does not
 * tilt; the probe and the gauge still work.
 *
 * Colours come from the theme (background, foreground, --chart-1 or primary), right in Tailwind CSS v3 (bare HSL
 * tokens) and v4 projects in a light and a dark theme. The section follows the window's own scrolling: place it in the
 * normal flow of the page, not inside an element with its own scrollbar.
 */
export function SliceScanScroll({
  specimen = "flask",
  notes: notesProp,
  eyebrow,
  heading,
  text,
  depth,
  unit = "mm",
  materialNames,
  accentColor,
  height,
  labels: labelsProp,
  interactive = true,
  autoPlay = true,
  className,
  style,
  ...rest
}: SliceScanScrollProps) {
  const reduced = usePrefersReducedMotion();
  const labels = React.useMemo<SliceScanScrollLabels>(() => ({ ...DEFAULT_LABELS, ...labelsProp }), [labelsProp]);
  const preset = typeof specimen === "string" ? (PRESETS[specimen] ?? PRESETS.flask) : null;
  const spec = preset ? preset.specimen : (specimen as SliceSpecimen);
  const notes = React.useMemo(
    () => [...(notesProp ?? preset?.notes ?? [])].map((n) => ({ ...n, at: clamp01(n.at) })).sort((a, b) => a.at - b.at),
    [notesProp, preset],
  );
  const total = depth ?? preset?.depth ?? 100;
  const copy = {
    eyebrow: eyebrow ?? preset?.eyebrow,
    heading: heading ?? preset?.heading ?? "Cross-section",
    text: text ?? preset?.text,
  };
  const stops = React.useMemo(() => {
    const out = [0];
    for (const n of notes) if (n.at - out[out.length - 1] > 0.01) out.push(n.at);
    if (1 - out[out.length - 1] > 0.01) out.push(1);
    return out;
  }, [notes]);

  const sectionRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const scanRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const probeRef = React.useRef<HTMLSpanElement>(null);
  const knobRef = React.useRef<HTMLDivElement>(null);
  const valueRef = React.useRef<HTMLSpanElement>(null);
  const readoutRef = React.useRef<HTMLDivElement>(null);
  const noteRefs = React.useRef<(HTMLLIElement | null)[]>([]);
  const engineRef = React.useRef<Engine | null>(null);
  const wakeRef = React.useRef<() => void>(() => {});
  const geoRef = React.useRef<Geo | null>(null);
  const scrollRef = React.useRef({ p: 0 });
  const autoRef = React.useRef(false);
  const pointerRef = React.useRef({ x: 0, y: 0, on: false, until: 0 });
  const reducedRef = React.useRef(reduced);
  reducedRef.current = reduced;
  const settingsRef = React.useRef({ autoPlay, interactive });
  settingsRef.current = { autoPlay, interactive };
  const viewRef = React.useRef({ notes, stops, total, unit, materialNames, accentColor, outside: labels.outside, side: labels.side });
  viewRef.current = { notes, stops, total, unit, materialNames, accentColor, outside: labels.outside, side: labels.side };

  const [geo, setGeo] = React.useState<Geo | null>(null);
  const [stageHeight, setStageHeight] = React.useState(0);
  const [flat, setFlat] = React.useState(false);
  const [ui, setUi] = React.useState<Ui>({ step: 0, note: -1 });
  const [inView, setInView] = React.useState(false);
  const [pageVisible, setPageVisible] = React.useState(true);
  const [playing, setPlaying] = React.useState(false);

  const progress = useMotionValue(0);
  const { scrollY } = useScroll();

  const fmt = React.useCallback((p: number) => `${(p * total).toFixed(total >= 100 ? 0 : 1)} ${unit}`, [total, unit]);

  /** The gauge's knob and value, the slider's spoken state, and a new frame of the scan. */
  const onProgress = React.useCallback(
    (p: number) => {
      if (knobRef.current) knobRef.current.style.top = `${(p * 100).toFixed(3)}%`;
      if (valueRef.current) valueRef.current.textContent = fmt(p);
      let note = -1;
      let best = NOTE_WINDOW * 0.6;
      notes.forEach((n, i) => {
        const d = Math.abs(n.at - p);
        if (d < best) {
          best = d;
          note = i;
        }
      });
      const step = Math.round(p * total);
      setUi((prev) => (prev.step === step && prev.note === note ? prev : { step, note }));
      wakeRef.current();
    },
    [fmt, notes, total],
  );

  // Progress of the pinned range from the section's own rectangles on every window scroll. While the scan runs by
  // hand or by itself the engine decides what to draw (a real scroll hands control back to the page).
  const syncProgress = React.useCallback(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    const box = section.getBoundingClientRect();
    const range = box.height - stage.getBoundingClientRect().height;
    const p = range > 0 ? clamp01(-box.top / range) : box.top <= 0 ? 1 : 0;
    scrollRef.current = { p };
    if (engineRef.current) engineRef.current.onScroll();
    else progress.set(p);
  }, [progress]);

  const stopsRef = React.useRef(stops);
  stopsRef.current = stops;

  // The engine of scanning by hand and by itself. Created once; reads the stops and the settings through refs.
  React.useEffect(() => {
    let raf = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let tween: { from: number; to: number | null; start: number; dur: number; ease: (k: number) => number; done?: () => void } | null = null;
    let mode: "scroll" | "hand" = "scroll";
    let handY = 0;
    let paused = false;
    let chosen = false; // play was pressed: runs even when autoPlay is off
    let active = false;
    let started = false;
    let dragging = false;

    const calm = () => reducedRef.current;
    const clearTimer = () => {
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
    };
    const cancelTween = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      tween = null;
    };
    const wanted = () => settingsRef.current.autoPlay || chosen;
    const showPlaying = () => {
      const on = mode === "hand" && !paused && wanted();
      autoRef.current = on && active && !dragging;
      setPlaying(on);
    };
    const frame = (now: number) => {
      raf = 0;
      if (!tween) return;
      const k = clamp01((now - tween.start) / tween.dur);
      const to = tween.to ?? scrollRef.current.p;
      progress.set(tween.from + (to - tween.from) * tween.ease(k));
      if (k < 1) {
        raf = requestAnimationFrame(frame);
        return;
      }
      const done = tween.done;
      tween = null;
      done?.();
    };
    const tweenTo = (to: number | null, dur: number, done?: () => void, ease: (k: number) => number = inOut) => {
      cancelTween();
      const from = progress.get();
      const target = to ?? scrollRef.current.p;
      if (dur <= 0 || Math.abs(target - from) < 1e-5) {
        progress.set(target);
        done?.();
        return;
      }
      tween = { from, to, start: performance.now(), dur, ease, done };
      raf = requestAnimationFrame(frame);
    };
    const wait = (ms: number, next: () => void) => {
      clearTimer();
      timer = setTimeout(() => {
        timer = undefined;
        next();
      }, ms);
    };
    const canRun = () => mode === "hand" && !paused && active && !dragging && wanted();

    /** The plane travels to the next callout, waits there, and after the back of the object returns to the front. */
    const autoStep = () => {
      if (!canRun()) return;
      const p = progress.get();
      if (p >= 0.999) {
        tweenTo(0, calm() ? 0 : RETURN_MS, () => wait(HOLD_START_MS, autoStep));
        return;
      }
      const next = stopsRef.current.find((s) => s > p + 1e-4) ?? 1;
      const hold = next >= 0.999 ? HOLD_END_MS : HOLD_STOP_MS;
      if (calm()) {
        tweenTo(next, 0, () => wait(next >= 0.999 ? HOLD_END_MS : CALM_STEP_MS, autoStep));
        return;
      }
      tweenTo(next, Math.max(500, (next - p) * SWEEP_MS), () => wait(hold, autoStep));
    };
    const settle = () => {
      clearTimer();
      if (canRun()) wait(IDLE_HAND_MS, autoStep);
    };
    const armIdle = () => {
      clearTimer();
      const s = settingsRef.current;
      if (mode !== "scroll" || !s.autoPlay || paused || !active) return;
      // the very first start comes quickly, so the preview never rests on the empty front of the object
      wait(started ? IDLE_SCROLL_MS : FIRST_START_MS, () => {
        const stage = stageRef.current;
        if (mode !== "scroll" || tween || !stage) return;
        const box = stage.getBoundingClientRect();
        const seen = Math.min(box.bottom, window.innerHeight) - Math.max(box.top, 0);
        if (box.height <= 0 || seen < box.height * 0.6) {
          armIdle();
          return;
        }
        started = true;
        takeOver();
        showPlaying();
        autoStep();
      });
    };
    const takeOver = () => {
      clearTimer();
      handY = window.scrollY;
      mode = "hand";
    };
    const byHand = () => {
      takeOver();
      chosen = false;
      showPlaying();
    };
    /** Where the depth is heading: the end of a glide in progress, so quick key presses add up. */
    const aim = () => (tween && tween.to !== null ? tween.to : progress.get());
    const timeTo = (to: number) => (calm() ? 0 : Math.round(clamp(Math.abs(to - progress.get()) * SWEEP_MS * 0.45, 300, 1400)));

    const engine: Engine = {
      onScroll() {
        if (mode === "hand") {
          if (Math.abs(window.scrollY - handY) <= SCROLL_TAKEBACK) return;
          mode = "scroll";
          chosen = false;
          showPlaying();
          clearTimer();
          tweenTo(null, calm() ? 0 : BLEND_MS);
        } else if (!tween) progress.set(scrollRef.current.p);
        armIdle();
      },
      grab() {
        byHand();
        cancelTween();
        dragging = true;
        showPlaying();
      },
      scrub(p) {
        progress.set(clamp01(p));
      },
      drop() {
        dragging = false;
        const p = progress.get();
        const near = stopsRef.current.reduce((a, b) => (Math.abs(b - p) < Math.abs(a - p) ? b : a), 0);
        if (Math.abs(near - p) < SNAP) tweenTo(near, calm() ? 0 : SNAP_MS, settle);
        else settle();
        showPlaying();
      },
      next(wrap = true) {
        byHand();
        const p = aim();
        const next = stopsRef.current.find((s) => s > p + 1e-4);
        if (next !== undefined) tweenTo(next, timeTo(next), settle);
        else if (wrap) tweenTo(0, calm() ? 0 : RETURN_MS * 0.5, settle);
        else settle();
      },
      prev() {
        byHand();
        const p = aim();
        const prev = stopsRef.current.filter((s) => s < p - 1e-4).pop();
        if (prev !== undefined) tweenTo(prev, timeTo(prev), settle);
        else settle();
      },
      goTo(to) {
        byHand();
        const target = clamp01(to);
        tweenTo(target, timeTo(target), settle);
      },
      nudge(d) {
        engine.goTo(aim() + d);
      },
      toggle() {
        if (mode === "hand" && !paused && wanted()) {
          paused = true;
          clearTimer();
          cancelTween();
          showPlaying();
          return;
        }
        paused = false;
        takeOver();
        chosen = true;
        showPlaying();
        cancelTween();
        autoStep();
      },
      setActive(on) {
        active = on;
        if (!on) {
          clearTimer();
          if (mode === "hand") cancelTween();
        } else if (mode === "hand") settle();
        else armIdle();
        showPlaying();
      },
    };
    engineRef.current = engine;
    return () => {
      engineRef.current = null;
      autoRef.current = false;
      cancelTween();
      clearTimer();
    };
  }, [progress]);

  useMotionValueEvent(scrollY, "change", syncProgress);
  useMotionValueEvent(progress, "change", onProgress);

  // The scan itself: one canvas, redrawn only while something changes and only on screen.
  React.useEffect(() => {
    const canvas = canvasRef.current;
    const box = scanRef.current;
    const stage = stageRef.current;
    const probe = probeRef.current;
    if (!canvas || !box || !stage || !probe) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = typeof Path2D === "undefined" ? null : canvas.getContext("2d");
    } catch {
      ctx = null;
    }
    if (!ctx) {
      setFlat(true);
      return;
    }
    const pen = ctx;
    setFlat(false);
    const M = spec.materials.length;
    const out = new Float32Array(M);
    let grid = new Float32Array(0);
    let cell = BASE_CELL;
    let dpr = 1;
    let raf = 0;
    let last = 0;
    let lost = false;
    let onScreen = true;
    let palette: Palette | null = null;
    let hatchPath: Path2D | null = null;
    let sliceKey = "";
    let fills: Path2D[] = [];
    let lines: Path2D[] = [];
    let scout: { fills: Path2D[]; lines: Path2D } | null = null;
    const ghosts = new Map<number, Path2D>();
    const tilt = { a: 0, b: 0 };
    let trail = 1;
    let lastP = progress.get();
    let drawnP = -1;
    let drawnKey = "";
    let probeShown = false;
    let probeText = "";
    const noteShown: number[] = [];

    const gridFor = (N: number) => {
      const need = M * (N + 1) * (N + 1);
      if (grid.length < need) grid = new Float32Array(need);
      return grid;
    };

    const readColours = () => {
      const read = colourReader();
      const css = getComputedStyle(stage);
      const ink = read(css, css.color) ?? [20, 20, 20];
      let paper = read(css, css.backgroundColor);
      if (!paper) paper = luma(ink) > 0.5 ? [10, 10, 10] : [255, 255, 255];
      const accentWanted = viewRef.current.accentColor;
      let accent =
        (accentWanted ? read(css, accentWanted) : null) ?? read(css, "--chart-1") ?? read(css, getComputedStyle(probe).backgroundColor);
      // a neutral theme (accent ≈ text or background): a mid tone keeps the layers apart
      if (!accent || distance(accent, ink) < 0.2 || distance(accent, paper) < 0.12) accent = mix(ink, paper, 0.45);
      palette = {
        paper,
        ink,
        accent,
        fills: spec.materials.map((m) => rgba(mix(mix(paper, ink, clamp01(m.shade ?? 0)), accent, clamp01(m.tint ?? 0)))),
        font: getComputedStyle(probe).fontFamily || "monospace",
      };
      scout = null;
      drawnKey = "";
    };

    const measure = () => {
      const W = box.offsetWidth;
      const H = box.offsetHeight;
      if (!W || !H) return;
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const bw = Math.max(1, Math.round(W * dpr));
      const bh = Math.max(1, Math.round(H * dpr));
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
      setStageHeight(stage.offsetHeight);
      const g = fitScan(W, H);
      const prev = geoRef.current;
      if (!prev || prev.W !== g.W || prev.H !== g.H || prev.S !== g.S || prev.sx !== g.sx || prev.sy !== g.sy) {
        geoRef.current = g;
        setGeo(g);
        // hatching: one path of diagonal lines over the square, in stage px
        const h = new Path2D();
        const step = clamp(g.S / 70, 4, 8);
        for (let t = -g.S; t < g.S; t += step) {
          h.moveTo(g.sx + t, g.sy + g.S);
          h.lineTo(g.sx + t + g.S, g.sy);
        }
        hatchPath = h;
        sliceKey = "";
      }
      drawnKey = "";
    };

    /** Outline of the shells at a fixed depth level, for the translucent stack (computed once per level). */
    const ghostAt = (level: number) => {
      let path = ghosts.get(level);
      if (path) return path;
      const N = 56;
      const g = gridFor(N);
      const [z0, z1] = spec.depth ?? [-0.3, 0.3];
      sample(spec, planeAt(z0 + (z1 - z0) * (level / (LEVELS - 1)), 0, 0), N, g, out);
      path = new Path2D();
      const RR = (N + 1) * (N + 1);
      spec.materials.forEach((m, i) => {
        if (m.shell) contour(g, i * RR, N, null, path ?? null);
      });
      ghosts.set(level, path);
      return path;
    };

    /** The side view (x = 0) for the small inset: computed once per theme and specimen. */
    const scoutView = () => {
      if (scout) return scout;
      const N = 48;
      const g = gridFor(N);
      // u runs along z (front on the left), v along y
      sample(spec, { z: 0, U: [0, 0, 1], V: [0, 1, 0] }, N, g, out);
      const RR = (N + 1) * (N + 1);
      const f: Path2D[] = [];
      const l = new Path2D();
      for (let m = 0; m < M; m++) {
        const p = new Path2D();
        contour(g, m * RR, N, p, spec.materials[m].shell ? l : null);
        f.push(p);
      }
      scout = { fills: f, lines: l };
      return scout;
    };

    /** The live slice: fills and outlines of every material, recomputed only when the plane moved. */
    const sliceAt = (plane: Plane, S: number) => {
      const N = clamp(Math.round(S / cell), 40, 150);
      const key = `${plane.z.toFixed(5)}|${plane.U[2].toFixed(4)}|${plane.V[2].toFixed(4)}|${N}`;
      if (key === sliceKey) return;
      const t0 = performance.now();
      const g = gridFor(N);
      sample(spec, plane, N, g, out);
      const RR = (N + 1) * (N + 1);
      fills = [];
      lines = [];
      for (let m = 0; m < M; m++) {
        const f = new Path2D();
        const l = new Path2D();
        contour(g, m * RR, N, f, l);
        fills.push(f);
        lines.push(l);
      }
      sliceKey = key;
      // a slow device gets a coarser grid, a fast one comes back to the fine one
      const spent = performance.now() - t0;
      if (spent > 10) cell = Math.min(MAX_CELL, cell * 1.2);
      else if (spent < 4 && cell > BASE_CELL) cell = Math.max(BASE_CELL, cell / 1.1);
    };

    const materialAt = (plane: Plane, u: number, v: number) => {
      out.fill(1);
      spec.field(u * plane.U[0] + v * plane.V[0], u * plane.U[1] + v * plane.V[1], plane.z + u * plane.U[2] + v * plane.V[2], out);
      for (let m = M - 1; m >= 0; m--) if (out[m] < 0) return m;
      return -1;
    };

    const draw = (now: number) => {
      const g = geoRef.current;
      if (!g || !palette || lost) return false;
      const view = viewRef.current;
      const calm = reducedRef.current;
      const p = progress.get();
      const dt = last ? Math.min(64, now - last) : 16;
      last = now;
      let moving = false;

      // which way the plane travels: the stack trails behind it
      if (Math.abs(p - lastP) > 1e-5) {
        const dir = p > lastP ? 1 : -1;
        trail = calm ? dir : trail + (dir - trail) * (1 - Math.exp(-dt / 140));
        moving = true;
      }
      lastP = p;

      // the plane leans toward the pointer; while it scans by itself it sways a little
      const ptr = pointerRef.current;
      const pointing = ptr.on || ptr.until > now;
      const cx = g.sx + g.S / 2;
      const cy = g.sy + g.S / 2;
      let ta = 0;
      let tb = 0;
      if (!calm) {
        if (pointing) {
          ta = clamp((ptr.x - cx) / (g.S / 2), -1, 1) * MAX_TILT;
          tb = clamp((cy - ptr.y) / (g.S / 2), -1, 1) * MAX_TILT;
        } else if (autoRef.current) {
          ta = Math.sin(now * 0.00071) * WOBBLE;
          tb = Math.sin(now * 0.00053 + 1.1) * WOBBLE * 0.6;
        }
      }
      const ease = calm ? 1 : 1 - Math.exp(-dt / 110);
      tilt.a += (ta - tilt.a) * ease;
      tilt.b += (tb - tilt.b) * ease;
      if (Math.abs(ta - tilt.a) < 0.0015) tilt.a = ta;
      else moving = true;
      if (Math.abs(tb - tilt.b) < 0.0015) tilt.b = tb;
      else moving = true;
      if (!calm && !pointing && autoRef.current) moving = true;

      const [z0, z1] = spec.depth ?? [-0.3, 0.3];
      const plane = planeAt(z0 + (z1 - z0) * p, tilt.a, tilt.b);

      // probe under the pointer, inside the square
      const inside = pointing && ptr.x >= g.sx && ptr.x <= g.sx + g.S && ptr.y >= g.sy && ptr.y <= g.sy + g.S;
      const u = (ptr.x - g.sx) / g.S - 0.5;
      const v = 0.5 - (ptr.y - g.sy) / g.S;

      sliceAt(plane, g.S);
      const hl = inside ? materialAt(plane, u, v) : -2;
      const key = `${sliceKey}|${hl}|${inside ? `${ptr.x.toFixed(1)},${ptr.y.toFixed(1)}` : ""}|${trail.toFixed(3)}`;
      if (key === drawnKey && p === drawnP) return moving;
      drawnKey = key;
      drawnP = p;

      const { S, sx, sy } = g;
      const { paper, ink, accent } = palette;
      const unitTf = (ox = 0, oy = 0) => pen.setTransform(dpr * S, 0, 0, dpr * S, dpr * (sx + ox), dpr * (sy + oy));
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.clearRect(0, 0, canvas.width, canvas.height);
      pen.setTransform(dpr, 0, 0, dpr, 0, 0);

      // the scanner's field: a faint square with a grid and corner marks
      pen.fillStyle = rgba(mix(paper, ink, 0.035));
      pen.fillRect(sx, sy, S, S);
      pen.beginPath();
      for (let k = 1; k < 8; k++) {
        const t = Math.round(sx + (S * k) / 8) + 0.5;
        pen.moveTo(t, sy);
        pen.lineTo(t, sy + S);
        const s = Math.round(sy + (S * k) / 8) + 0.5;
        pen.moveTo(sx, s);
        pen.lineTo(sx + S, s);
      }
      pen.strokeStyle = rgba(ink, 0.06);
      pen.lineWidth = 1;
      pen.stroke();
      const mark = Math.max(10, S * 0.05);
      pen.beginPath();
      for (const [x, y, dx, dy] of [
        [sx, sy, 1, 1],
        [sx + S, sy, -1, 1],
        [sx + S, sy + S, -1, -1],
        [sx, sy + S, 1, -1],
      ]) {
        pen.moveTo(x + dx * mark, y);
        pen.lineTo(x, y);
        pen.lineTo(x, y + dy * mark);
      }
      pen.strokeStyle = rgba(ink, 0.45);
      pen.lineWidth = 1.5;
      pen.stroke();

      pen.save();
      pen.beginPath();
      pen.rect(sx, sy, S, S);
      pen.clip();

      // the slices already passed (and, fainter, the ones ahead), as a stack of outlines leaning away
      const pl = p * (LEVELS - 1);
      const shift = clamp(S * 0.012, 3, 8);
      for (const side of [-1, 1]) {
        const weight = 0.3 + 0.7 * (side < 0 ? (1 + trail) / 2 : (1 - trail) / 2);
        for (let k = GHOSTS - 1; k >= 0; k--) {
          const level = side < 0 ? Math.floor(pl - 1e-6) - k : Math.ceil(pl + 1e-6) + k;
          if (level < 0 || level >= LEVELS) continue;
          const dist = Math.abs(level - pl);
          const alpha = 0.32 * weight * (1 - dist / (GHOSTS + 0.5)) * Math.min(1, dist * 1.4);
          if (alpha <= 0.01) continue;
          const off = (level - pl) * shift;
          unitTf(off, -off);
          pen.lineWidth = 1 / S;
          pen.strokeStyle = rgba(side < 0 ? ink : accent, alpha);
          pen.stroke(ghostAt(level));
        }
      }

      // the live slice: materials in order, hatching on cut solids, the probed material lit
      for (let m = 0; m < M; m++) {
        unitTf();
        pen.fillStyle = palette.fills[m];
        pen.fill(fills[m]);
        if (spec.materials[m].hatch && hatchPath) {
          pen.save();
          pen.clip(fills[m]);
          pen.setTransform(dpr, 0, 0, dpr, 0, 0);
          pen.strokeStyle = rgba(ink, 0.22);
          pen.lineWidth = 1;
          pen.stroke(hatchPath);
          pen.restore();
        }
        if (m === hl) {
          unitTf();
          pen.fillStyle = rgba(accent, 0.2);
          pen.fill(fills[m]);
        }
      }
      unitTf();
      pen.lineJoin = "round";
      pen.lineCap = "round";
      for (let m = 0; m < M; m++) {
        pen.strokeStyle = rgba(ink, spec.materials[m].shell ? 0.75 : 0.5);
        pen.lineWidth = (spec.materials[m].shell ? 1.5 : 1.1) / S;
        pen.stroke(lines[m]);
      }
      if (hl >= 0) {
        pen.strokeStyle = rgba(accent, 1);
        pen.lineWidth = 2.4 / S;
        pen.stroke(lines[hl]);
      }
      pen.restore();
      pen.setTransform(dpr, 0, 0, dpr, 0, 0);

      // side view: where the plane cuts the object
      const sc = scoutView();
      const bs = clamp(S * 0.2, 56, 120);
      const bx = sx + Math.max(8, S * 0.03);
      const by = sy + Math.max(8, S * 0.03);
      pen.fillStyle = rgba(paper, 0.92);
      pen.fillRect(bx, by, bs, bs);
      pen.strokeStyle = rgba(ink, 0.25);
      pen.lineWidth = 1;
      pen.strokeRect(bx + 0.5, by + 0.5, bs - 1, bs - 1);
      pen.save();
      pen.beginPath();
      pen.rect(bx, by, bs, bs);
      pen.clip();
      pen.setTransform(dpr * bs, 0, 0, dpr * bs, dpr * bx, dpr * by);
      for (let m = 0; m < M; m++) {
        pen.fillStyle = palette.fills[m];
        pen.fill(sc.fills[m]);
      }
      pen.strokeStyle = rgba(ink, 0.6);
      pen.lineWidth = 1 / bs;
      pen.stroke(sc.lines);
      pen.setTransform(dpr, 0, 0, dpr, 0, 0);
      // the plane meets x = 0 along z = z(v); u along z, v along y
      const slope = plane.V[2] - (plane.V[0] * plane.U[2]) / (plane.U[0] || 1);
      const ends = [-0.6, 0.6].map((vv) => [bx + (plane.z + vv * slope + 0.5) * bs, by + (0.5 - vv * plane.V[1]) * bs]);
      pen.beginPath();
      pen.moveTo(ends[0][0], ends[0][1]);
      pen.lineTo(ends[1][0], ends[1][1]);
      pen.strokeStyle = rgba(accent, 1);
      pen.lineWidth = 2;
      pen.stroke();
      pen.restore();
      pen.fillStyle = rgba(ink, 0.6);
      pen.font = `500 ${Math.round(clamp(S * 0.018, 9, 11))}px ${palette.font}`;
      pen.textBaseline = "top";
      pen.fillText(view.side.toUpperCase(), bx, by + bs + 5);

      // callouts: anchor dots and leader lines; the labels are DOM text faded by depth
      view.notes.forEach((n, i) => {
        const vis = smooth(clamp01(1 - Math.abs(p - n.at) / NOTE_WINDOW));
        const el = noteRefs.current[i];
        const shown = Math.round(vis * 100) / 100;
        if (el && noteShown[i] !== shown) {
          noteShown[i] = shown;
          el.style.opacity = String(shown);
          el.style.visibility = shown > 0 ? "visible" : "hidden";
        }
        if (vis <= 0.01) return;
        const at = notePlace(g, n);
        pen.beginPath();
        pen.moveTo(at.ax, at.ay);
        if (at.side === "below") pen.lineTo(at.ax, at.ey);
        else {
          const elbow = at.ex + (at.side === "left" ? 14 : -14);
          pen.lineTo(elbow, at.ey);
          pen.lineTo(at.ex, at.ey);
        }
        pen.strokeStyle = rgba(ink, 0.7 * vis);
        pen.lineWidth = 1.25;
        pen.stroke();
        pen.beginPath();
        pen.arc(at.ax, at.ay, 3.5, 0, Math.PI * 2);
        pen.fillStyle = rgba(accent, vis);
        pen.fill();
        pen.beginPath();
        pen.arc(at.ax, at.ay, 7, 0, Math.PI * 2);
        pen.strokeStyle = rgba(accent, 0.6 * vis);
        pen.lineWidth = 1.25;
        pen.stroke();
      });

      // probe: a crosshair through the square and the material named next to the pointer
      const readout = readoutRef.current;
      if (inside) {
        pen.save();
        pen.beginPath();
        pen.rect(sx, sy, S, S);
        pen.clip();
        pen.beginPath();
        pen.moveTo(sx, Math.round(ptr.y) + 0.5);
        pen.lineTo(sx + S, Math.round(ptr.y) + 0.5);
        pen.moveTo(Math.round(ptr.x) + 0.5, sy);
        pen.lineTo(Math.round(ptr.x) + 0.5, sy + S);
        pen.setLineDash([3, 4]);
        pen.strokeStyle = rgba(accent, 0.55);
        pen.lineWidth = 1;
        pen.stroke();
        pen.setLineDash([]);
        pen.beginPath();
        pen.arc(ptr.x, ptr.y, 9, 0, Math.PI * 2);
        pen.strokeStyle = rgba(accent, 1);
        pen.lineWidth = 1.5;
        pen.stroke();
        pen.restore();
        if (readout) {
          const mat = hl >= 0 ? spec.materials[hl] : null;
          const name = mat ? (view.materialNames?.[mat.id] ?? mat.name) : view.outside;
          const textNow = `${name} · ${(p * view.total).toFixed(view.total >= 100 ? 0 : 1)} ${view.unit}`;
          if (textNow !== probeText) {
            probeText = textNow;
            readout.textContent = textNow;
          }
          const flip = ptr.x > sx + S * 0.62;
          readout.style.transform = `translate(${(ptr.x + (flip ? -14 : 14)).toFixed(1)}px, ${(ptr.y + 14).toFixed(1)}px) translateX(${flip ? "-100%" : "0"})`;
          if (!probeShown) {
            probeShown = true;
            readout.style.opacity = "1";
          }
        }
      } else if (readout && probeShown) {
        probeShown = false;
        readout.style.opacity = "0";
      }
      return moving;
    };

    const active = () => onScreen && !document.hidden && !lost;
    const loop = (now: number) => {
      raf = 0;
      const more = draw(now);
      if (more && active()) raf = requestAnimationFrame(loop);
      else last = 0;
    };
    const wake = () => {
      if (!raf && active()) raf = requestAnimationFrame(loop);
    };
    wakeRef.current = wake;

    readColours();
    measure();
    draw(performance.now());
    last = 0;

    const ac = new AbortController();
    const { signal } = ac;
    const sizeWatch = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => {
      measure();
      wake();
    });
    sizeWatch?.observe(box);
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
    screenWatch?.observe(box);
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
    window.addEventListener("resize", () => {
      measure();
      wake();
    }, { signal });
    // a 2D canvas can lose its backing store under memory pressure: pause, then repaint when it is back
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
        sliceKey = "";
        drawnKey = "";
        wake();
      },
      { signal },
    );
    return () => {
      ac.abort();
      sizeWatch?.disconnect();
      screenWatch?.disconnect();
      themeWatch.disconnect();
      if (raf) cancelAnimationFrame(raf);
      wakeRef.current = () => {};
    };
  }, [spec, progress, accentColor]);

  // Props that only change the picture: draw again.
  React.useEffect(() => {
    wakeRef.current();
  }, [notes, total, unit, materialNames, reduced, geo]);

  useIsomorphicLayoutEffect(syncProgress, [geo, stageHeight, syncProgress]);
  useIsomorphicLayoutEffect(() => {
    onProgress(progress.get());
  }, [onProgress, progress, geo]);

  // The scan by itself runs only while the section is on screen and the tab is visible.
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

  /** The pointer in the scan box's own px: a host that scales the preview (CSS zoom, transform) is divided out. */
  const toScan = (e: React.PointerEvent) => {
    const el = scanRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const scale = el.offsetWidth > 0 && r.width > 0 ? r.width / el.offsetWidth : 1;
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale, scale };
  };
  const point = (e: React.PointerEvent, hold: boolean) => {
    const at = toScan(e);
    if (!at) return;
    const ptr = pointerRef.current;
    ptr.x = at.x;
    ptr.y = at.y;
    ptr.on = !hold;
    ptr.until = hold ? performance.now() + PROBE_MS : 0;
    wakeRef.current();
    if (hold) setTimeout(() => wakeRef.current(), PROBE_MS + 30);
  };

  // Drag across the stage to scan deeper (right or down) or back, click or tap for the next callout, move to tilt the
  // plane and probe. A finger that moves up or down still scrolls the page (pan-y).
  const dragRef = React.useRef<{ id: number; x0: number; y0: number; p0: number; touch: boolean; moved: boolean } | null>(null);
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
  const endDrag = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    dragRef.current = null;
    stageRef.current?.removeAttribute("data-drag");
    lockSelection(false);
    if (drag.moved) engineRef.current?.drop();
    else if (!cancelled) {
      if (drag.touch) point(e, true);
      engineRef.current?.next();
    }
  };
  const stageHandlers = interactive
    ? {
        onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          if ((e.target as Element).closest?.("[data-ssc-ui]")) return;
          dragRef.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, p0: progress.get(), touch: e.pointerType === "touch", moved: false };
          if (e.pointerType === "touch") point(e, true);
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            /* capture is a convenience: the drag still works inside the stage */
          }
        },
        onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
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
                drag.p0 = progress.get();
                engineRef.current?.grab();
                stageRef.current?.setAttribute("data-drag", "");
                lockSelection(true);
              }
            }
            if (drag.moved) {
              const at = toScan(e);
              const g = geoRef.current;
              if (!at || !g) return;
              const forward = (e.clientX - drag.x0 + (drag.touch ? 0 : e.clientY - drag.y0)) / at.scale;
              // nine tenths of the square's side scans the whole depth
              engineRef.current?.scrub(drag.p0 + forward / Math.max(1, g.S * 0.9));
              if (!drag.touch) point(e, false);
              return;
            }
          }
          if (e.pointerType === "touch") return;
          point(e, false);
        },
        onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
          endDrag(e, false);
        },
        onPointerCancel(e: React.PointerEvent<HTMLDivElement>) {
          endDrag(e, true);
        },
        onPointerLeave(e: React.PointerEvent<HTMLDivElement>) {
          if (e.pointerType === "touch" || (dragRef.current && dragRef.current.id === e.pointerId)) return;
          pointerRef.current.on = false;
          wakeRef.current();
        },
      }
    : {};
  React.useEffect(() => {
    if (interactive) return;
    pointerRef.current.on = false;
    pointerRef.current.until = 0;
    wakeRef.current();
  }, [interactive]);

  // The depth gauge: press or drag along it to set the depth; arrows a millimetre, Page Up/Down a callout, Home, End.
  const gaugeRef = React.useRef<HTMLDivElement>(null);
  const seekRef = React.useRef<number | null>(null);
  const seek = (e: React.PointerEvent) => {
    const r = gaugeRef.current?.getBoundingClientRect();
    if (!r || r.height <= 0) return;
    engineRef.current?.scrub((e.clientY - r.top) / r.height);
  };
  const onGaugeKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const engine = engineRef.current;
    if (!engine) return;
    const unitStep = 1 / Math.max(10, Math.round(total));
    if (e.key === "ArrowDown" || e.key === "ArrowRight") engine.nudge(unitStep);
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") engine.nudge(-unitStep);
    else if (e.key === "PageDown") engine.next(false);
    else if (e.key === "PageUp") engine.prev();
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

  const activeNote = ui.note >= 0 ? notes[ui.note] : null;
  const valueText = `${labels.depth} ${ui.step} ${unit} / ${Math.round(total)} ${unit}${activeNote ? `, ${activeNote.title}` : ""}`;
  const ticks = 16;

  return (
    <section ref={sectionRef} {...rest} className={cn("relative w-full", className)} style={{ ...style, height: sectionHeight }}>
      <style>{STYLES}</style>
      <div
        ref={stageRef}
        data-live={live ? "" : undefined}
        data-on={interactive ? "" : undefined}
        className="dm-ssc-stage sticky top-0 isolate h-svh w-full overflow-hidden bg-background text-foreground"
        {...stageHandlers}
      >
        <span ref={probeRef} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 size-px bg-primary font-mono opacity-0" />
        <div className="dm-ssc-frame">
          <div className="dm-ssc-left">
            <div data-ssc-ui="" className="dm-ssc-copy">
              {copy.eyebrow ? (
                <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted-foreground">{copy.eyebrow}</p>
              ) : null}
              <h2 className="text-balance text-2xl font-semibold tracking-tight sm:text-4xl">{copy.heading}</h2>
              {copy.text ? <p className="dm-ssc-text text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">{copy.text}</p> : null}
            </div>
            {interactive ? (
              <div data-ssc-ui="" className="dm-ssc-ctrl flex flex-col gap-2">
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
                    {activeNote ? activeNote.title : `${labels.depth} ${ui.step} ${unit}`}
                  </p>
                </div>
                <p aria-hidden="true" className="dm-ssc-hint font-mono text-[11px] leading-snug text-muted-foreground">
                  <span className="dm-ssc-mouse">{labels.hint}</span>
                  <span className="dm-ssc-touch">{labels.hintTouch}</span>
                </p>
              </div>
            ) : null}
          </div>

          <div ref={scanRef} className="dm-ssc-scan">
            <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 block size-full" />

            <ol aria-label={labels.notes} className={cn("pointer-events-none absolute inset-0 m-0 list-none p-0", flat && "dm-ssc-flat")}>
              {notes.map((n, i) => {
                const at = geo ? notePlace(geo, n) : null;
                const pos: React.CSSProperties = !at
                  ? { left: 0, top: 0 }
                  : at.side === "below"
                    ? { left: Math.max(0, Math.min(geo!.sx + geo!.S / 2 - at.width / 2, geo!.W - at.width)), top: at.top, width: at.width }
                    : at.side === "left"
                      ? { right: geo!.W - at.edge, top: at.top, maxWidth: at.width, transform: "translateY(-50%)" }
                      : { left: at.edge, top: at.top, maxWidth: at.width, transform: "translateY(-50%)" };
                return (
                  <li
                    key={`${n.at}-${i}`}
                    ref={(el) => {
                      noteRefs.current[i] = el;
                    }}
                    className={cn(
                      "dm-ssc-note absolute rounded-md border border-border bg-background/90 px-2.5 py-1.5 shadow-sm",
                      at?.side === "below" ? "text-center" : at?.side === "left" ? "text-right" : "text-left",
                    )}
                    style={{ ...pos, opacity: 0, visibility: "hidden" }}
                  >
                    <span className="block font-mono text-[10px] tabular-nums text-muted-foreground">
                      {String(i + 1).padStart(2, "0")} · {fmt(n.at)}
                    </span>
                    <span className="block text-[13px] font-semibold leading-snug">{n.title}</span>
                    {n.text ? <span className="block text-xs leading-snug text-muted-foreground">{n.text}</span> : null}
                  </li>
                );
              })}
            </ol>

            {geo && !flat ? (
              <div
                ref={gaugeRef}
                data-ssc-ui=""
                role="slider"
                tabIndex={interactive ? 0 : -1}
                aria-label={labels.depth}
                aria-orientation="vertical"
                aria-valuemin={0}
                aria-valuemax={Math.round(total)}
                aria-valuenow={ui.step}
                aria-valuetext={valueText}
                aria-disabled={interactive ? undefined : true}
                onKeyDown={interactive ? onGaugeKey : undefined}
                onPointerDown={
                  interactive
                    ? (e) => {
                        if (e.pointerType === "mouse" && e.button !== 0) return;
                        seekRef.current = e.pointerId;
                        try {
                          e.currentTarget.setPointerCapture(e.pointerId);
                        } catch {
                          /* capture is a convenience */
                        }
                        engineRef.current?.grab();
                        seek(e);
                      }
                    : undefined
                }
                onPointerMove={(e) => {
                  if (seekRef.current === e.pointerId) seek(e);
                }}
                onPointerUp={(e) => {
                  if (seekRef.current !== e.pointerId) return;
                  seekRef.current = null;
                  engineRef.current?.drop();
                }}
                onPointerCancel={(e) => {
                  if (seekRef.current !== e.pointerId) return;
                  seekRef.current = null;
                  engineRef.current?.drop();
                }}
                className="absolute touch-none select-none rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                style={{ left: geo.gx, top: geo.sy, width: GAUGE_W, height: geo.S }}
              >
                <div aria-hidden="true" className="absolute inset-y-0 left-[18px] w-px bg-border" />
                {Array.from({ length: ticks + 1 }, (_, k) => (
                  <div
                    key={k}
                    aria-hidden="true"
                    className={cn("absolute left-[18px] h-px bg-foreground/40", k % 4 === 0 ? "w-3" : "w-1.5")}
                    style={{ top: `${(k / ticks) * 100}%` }}
                  />
                ))}
                {notes.map((n, i) => (
                  <span
                    key={i}
                    aria-hidden="true"
                    className={cn(
                      "absolute left-0 flex size-[15px] -translate-y-1/2 items-center justify-center rounded-full border font-mono text-[8px] leading-none tabular-nums transition-colors",
                      ui.note === i ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground",
                    )}
                    style={{ top: `${n.at * 100}%` }}
                  >
                    {i + 1}
                  </span>
                ))}
                <div ref={knobRef} aria-hidden="true" className="absolute left-[12px] right-0 top-0 h-0">
                  <div className="absolute left-0 top-0 h-[2px] w-[22px] -translate-y-1/2 rounded-full bg-primary" />
                  <span
                    ref={valueRef}
                    className="absolute left-[24px] top-0 -translate-y-1/2 whitespace-nowrap font-mono text-[10px] tabular-nums text-foreground"
                  >
                    {fmt(0)}
                  </span>
                </div>
              </div>
            ) : null}

            <div
              ref={readoutRef}
              aria-hidden="true"
              className="dm-ssc-readout pointer-events-none absolute left-0 top-0 z-10 whitespace-nowrap rounded-sm border border-border bg-background/90 px-1.5 py-0.5 font-mono text-[11px] text-foreground shadow-sm"
              style={{ opacity: 0 }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export default SliceScanScroll;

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

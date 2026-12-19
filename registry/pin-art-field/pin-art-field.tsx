"use client";
/**
 * Pin Art Field Background (Dotmira catalog)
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

export type PinArtFieldProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  /**
   * Letters that press into the board from behind, in turn with a ball, a ring and an open palm. Keep it short
   * (1–6 characters) so the letters come out large; `""` leaves only the shapes.
   * @default "PIN"
   */
  word?: string;
  /**
   * Pace of the loop: how often a new shape presses in and how fast the pins settle. `0` keeps one still relief (what
   * visitors who prefer reduced motion see); the visitor can still play with it.
   * @default 1
   */
  speed?: number;
  /**
   * Distance between neighbouring pins in the middle of the board, in CSS pixels (`12`–`48`). Small screens and slow
   * devices get a little fewer pins by themselves.
   * @default 18
   */
  pitch?: number;
  /**
   * How far the pins slide out, as a share of the default (`0.4`–`1.6`).
   * @default 1
   */
  relief?: number;
  /**
   * How obliquely the board is seen, in degrees away from straight on (`35`–`62`). Larger shows more of the pins'
   * length and longer shadows.
   * @default 52
   */
  tilt?: number;
  /**
   * Colour of the metal: a CSS colour or the name of a theme variable. Empty takes a steel tone from the theme's
   * background and foreground.
   * @default ""
   */
  color?: string;
  /**
   * Lets visitors play with the board. Moving the pointer presses pins in like a fingertip, and the dent fills back pin
   * by pin; a click or tap pushes a ball out from behind; dragging (a long press, then a slide on touch screens) draws a
   * raised line from behind. Keyboard: arrows press the pins in, Enter or Space pushes a ball, letter and digit keys
   * press that character. With reduced motion all of this still works, more gently.
   * @default true
   */
  interactive?: boolean;
  /**
   * Accessible name of the board while `interactive` is on (the wrapper is then a focusable group). Write it in the
   * language of your page and keep the keys in it.
   */
  label?: string;
  /**
   * Classes for the wrapper, added after `relative isolate w-full min-h-80 overflow-hidden`: its height, padding and
   * the layout of your content.
   */
  className?: string;
  /** What stands in front of the board: a heading, text, buttons. */
  children?: React.ReactNode;
};

type Rgb = [number, number, number];
type V3 = [number, number, number];

type Settings = {
  word: string;
  speed: number;
  pitch: number;
  relief: number;
  tilt: number;
  color: string;
  interactive: boolean;
};

type Look = {
  dark: boolean;
  board: Rgb;
  boardFar: Rgb;
  metal: Rgb;
  metalDark: Rgb;
  metalLight: Rgb;
  glint: Rgb;
  shadow: Rgb;
  shadowAlpha: number;
};

/** A pinhole camera over the board: the board is the plane z = 0, the pins stick out along +z, 1 unit = pin spacing. */
type Camera = { pos: V3; right: V3; up: V3; fwd: V3; focal: number; w: number; h: number };

/** The pins of one layout. Pin data are indexed by pin; `order` lists them from the far edge to the front. */
type Board = {
  count: number;
  px: Float32Array;
  py: Float32Array;
  /** how far each pin sticks out */
  h: Float32Array;
  /** board time of the last push or press, for the friction delay */
  touched: Float32Array;
  delay: Float32Array;
  rate: Float32Array;
  freq: Float32Array;
  phase: Float32Array;
  /** shadow of taller neighbours lying on the head, 0–1 */
  shade: Float32Array;
  order: Uint32Array;
  /** x, y, height, shade per pin in drawing order, for the renderers */
  packed: Float32Array;
  cols: number;
  rows: number;
  x0: number;
  y0: number;
  cell: Int32Array;
  rest: number;
  top: number;
  version: number;
};

type Scene = { cam: Camera; board: Board; look: Look; dpr: number };

type Renderer = {
  kind: "gl" | "2d";
  render: (scene: Scene) => void;
  release: () => void;
};

type Mask = { data: Float32Array; w: number; h: number };

type BodyKind = "ball" | "ring" | "palm" | "glyph" | "finger";

/** A shape pressing the pins out from behind. Sizes in board units; `fix` stretches it along y so it reads upright. */
type Body = {
  kind: BodyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  amp: number;
  born: number;
  rise: number;
  hold: number;
  fall: number;
  fix: number;
  mask: Mask | null;
  mw: number;
  mh: number;
  reach: number;
  live: boolean;
  ended: number;
};

const DPR_CAP = 2;
const PIXEL_CAP = 2_400_000;
const FOV = (30 * Math.PI) / 180; // vertical field of view
const YAW = (9 * Math.PI) / 180; // the board is turned a little, so the rows run at a slant
const ROW = Math.sqrt(3) / 2; // pins in a hexagonal pattern, like the real toy
const HEAD = 0.36; // head radius
const SHAFT = 0.065; // shaft radius
const THICK = 0.13; // thickness of a head
const REST = 0.7; // how far a free pin sticks out (× relief)
const TOP = 2.6; // the furthest push from behind (× relief)
const MAX_PINS_GL = 8000;
const MAX_PINS_2D = 2600;
const CYCLE = 4; // seconds between the shapes of the loop
// seconds of the loop run before the first frame: the board already carries traces and the word stands out on it
const WARM = 9.2;
const CLICK_GAP_MS = 340; // presses closer together than this push no new ball (at most three a second)
const MAX_BODIES = 8;
const IDLE_AFTER_MS = 2600; // the loop waits this long after the visitor's last touch before the next shape
const LONG_PRESS_MS = 420;
const DEFAULT_LABEL =
  "Pin art board. Arrow keys press the pins in, Enter or Space pushes a ball out from behind, letter and digit keys press that character.";

const norm = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Towards the light: low, from the front left, so the shadows run long to the back right between the pins. */
const LIGHT: V3 = norm([-0.78, -0.4, 0.46]);
const LIGHT_SLOPE = LIGHT[2] / Math.hypot(LIGHT[0], LIGHT[1]); // a shadow drops this much per unit across the board
const RUN_X = -LIGHT[0] / LIGHT[2]; // where the shadow of a point lands, per unit of its height
const RUN_Y = -LIGHT[1] / LIGHT[2];
const TOWARD_X = LIGHT[0] / Math.hypot(LIGHT[0], LIGHT[1]);
const TOWARD_Y = LIGHT[1] / Math.hypot(LIGHT[0], LIGHT[1]);

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const clampTo = (value: number, low: number, high: number, otherwise: number) =>
  Number.isFinite(value) ? Math.min(high, Math.max(low, value)) : otherwise;

function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------------------------------------------
// The camera and the pins

function aimCamera(w: number, h: number, cols: number, tiltDeg: number): Camera {
  const tilt = (tiltDeg * Math.PI) / 180;
  const s = Math.sin(tilt);
  const fwd: V3 = [-s * Math.sin(YAW), s * Math.cos(YAW), -Math.cos(tilt)];
  const right = norm(cross(fwd, [0, 0, 1]));
  const up = cross(right, fwd);
  const focal = h / 2 / Math.tan(FOV / 2);
  const dist = (cols * focal) / w; // the middle of the board shows `cols` pins across
  return { pos: [-fwd[0] * dist, -fwd[1] * dist, -fwd[2] * dist], right, up, fwd, focal, w, h };
}

/** Screen position (CSS px) and depth of a point of the board. */
function project(c: Camera, x: number, y: number, z: number, out: number[]): number[] {
  const dx = x - c.pos[0];
  const dy = y - c.pos[1];
  const dz = z - c.pos[2];
  const depth = Math.max(0.01, dx * c.fwd[0] + dy * c.fwd[1] + dz * c.fwd[2]);
  const k = c.focal / depth;
  out[0] = c.w / 2 + (dx * c.right[0] + dy * c.right[1] + dz * c.right[2]) * k;
  out[1] = c.h / 2 - (dx * c.up[0] + dy * c.up[1] + dz * c.up[2]) * k;
  out[2] = depth;
  return out;
}

function rayOf(c: Camera, sx: number, sy: number): V3 {
  const a = (sx - c.w / 2) / c.focal;
  const b = (c.h / 2 - sy) / c.focal;
  return [c.fwd[0] + c.right[0] * a + c.up[0] * b, c.fwd[1] + c.right[1] * a + c.up[1] * b, c.fwd[2] + c.right[2] * a + c.up[2] * b];
}

/** Where the view ray through a screen point meets the plane at height z (null above the horizon). */
function rayHit(c: Camera, sx: number, sy: number, z: number): [number, number] | null {
  const d = rayOf(c, sx, sy);
  if (d[2] > -1e-4) return null;
  const t = (z - c.pos[2]) / d[2];
  return t > 0 ? [c.pos[0] + d[0] * t, c.pos[1] + d[1] * t] : null;
}

function cellAt(b: Board, x: number, y: number): number {
  const r = Math.round((y - b.y0) / ROW);
  if (r < 0 || r >= b.rows) return -1;
  const c = Math.round(x - b.x0 - (r & 1) * 0.5);
  if (c < 0 || c >= b.cols) return -1;
  return b.cell[r * b.cols + c];
}

/** Lays out the pins that can be seen (a head, a shaft or a shadow); null if there would be more than `limit`. */
function layBoard(cam: Camera, rest: number, top: number, limit: number, version: number): Board | null {
  const m = 30;
  const xs: number[] = [];
  const ys: number[] = [];
  for (const sx of [-m, cam.w / 2, cam.w + m]) {
    for (const sy of [-m, cam.h / 2, cam.h + m]) {
      for (const z of [0, top]) {
        const p = rayHit(cam, sx, sy, z);
        if (p) {
          xs.push(p[0]);
          ys.push(p[1]);
        }
      }
    }
  }
  if (xs.length < 4) return null;
  const reach = top / LIGHT_SLOPE; // longest shadow
  const x0 = Math.min(...xs) - reach * Math.abs(TOWARD_X) - 1;
  const y0 = Math.min(...ys) - reach * Math.abs(TOWARD_Y) - 1;
  const cols = Math.ceil(Math.max(...xs) - x0) + 2;
  const rows = Math.ceil((Math.max(...ys) - y0) / ROW) + 2;
  if (cols * rows > limit * 12) return null;
  const cell = new Int32Array(cols * rows).fill(-1);
  const keepX: number[] = [];
  const keepY: number[] = [];
  const keepRC: number[] = [];
  const p = [0, 0, 0];
  const inside = (q: number[]) => q[0] > -m && q[0] < cam.w + m && q[1] > -m && q[1] < cam.h + m;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = x0 + c + (r & 1) * 0.5;
      const y = y0 + r * ROW;
      const seen =
        inside(project(cam, x, y, 0, p)) ||
        inside(project(cam, x, y, top, p)) ||
        inside(project(cam, x + RUN_X * top, y + RUN_Y * top, 0, p));
      if (!seen) continue;
      cell[r * cols + c] = keepX.length;
      keepX.push(x);
      keepY.push(y);
      keepRC.push(r * cols + c);
      if (keepX.length > limit) return null;
    }
  }
  const count = keepX.length;
  const b: Board = {
    count,
    px: Float32Array.from(keepX),
    py: Float32Array.from(keepY),
    h: new Float32Array(count).fill(rest),
    touched: new Float32Array(count).fill(-100),
    delay: new Float32Array(count),
    rate: new Float32Array(count),
    freq: new Float32Array(count),
    phase: new Float32Array(count),
    shade: new Float32Array(count),
    order: new Uint32Array(count),
    packed: new Float32Array(count * 4),
    cols,
    rows,
    x0,
    y0,
    cell,
    rest,
    top,
    version,
  };
  // every pin has its own friction: how long it sticks before it moves, how fast it slides, how jerky it is
  for (let i = 0; i < count; i++) {
    const rnd = seeded(keepRC[i] * 2654435761 + 20261216);
    b.delay[i] = 0.1 + rnd() ** 1.6 * 1.4;
    b.rate[i] = 0.9 + rnd() * 1.4;
    b.freq[i] = 2 + rnd() * 3.5;
    b.phase[i] = rnd() * 6.2832;
  }
  // far to near, so a nearer pin simply covers the ones behind it
  const far = new Float32Array(count);
  for (let i = 0; i < count; i++) far[i] = Math.hypot(b.px[i] - cam.pos[0], b.py[i] - cam.pos[1]);
  const idx = Array.from({ length: count }, (_, i) => i).sort((a, z) => far[z] - far[a]);
  b.order.set(idx);
  return b;
}

// ---------------------------------------------------------------------------------------------------------------
// Shapes pressing from behind

function capsule(px: number, py: number, ax: number, ay: number, bx: number, by: number, r: number): number {
  const vx = bx - ax;
  const vy = by - ay;
  const t = Math.min(1, Math.max(0, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy || 1)));
  return Math.hypot(px - ax - vx * t, py - ay - vy * t) - r;
}

/** An open hand, fingers away from the viewer; signed distance in shares of its size. */
function palmDistance(x: number, y: number): number {
  let d = capsule(x, y, 0, -0.18, 0, 0.18, 0.42);
  const fingers: Array<[number, number]> = [
    [-0.33, 0.92],
    [-0.11, 1.1],
    [0.11, 1.06],
    [0.32, 0.86],
  ];
  for (const [fx, tip] of fingers) d = Math.min(d, capsule(x, y, fx, 0.4, fx, tip, 0.1));
  return Math.min(d, capsule(x, y, -0.38, -0.08, -0.8, 0.34, 0.11));
}

function sampleMask(m: Mask, u: number, v: number): number {
  if (u <= 0 || v <= 0 || u >= 1 || v >= 1) return 0;
  const x = u * (m.w - 1);
  const y = v * (m.h - 1);
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const i = iy * m.w + ix;
  const a = m.data[i] + (m.data[i + 1] - m.data[i]) * fx;
  const b = m.data[i + m.w] + (m.data[i + m.w + 1] - m.data[i + m.w]) * fx;
  return a + (b - a) * fy;
}

function blur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  const k = 1 / (2 * r + 1);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let d = -r; d <= r; d++) s += src[y * w + Math.min(w - 1, Math.max(0, x + d))];
      tmp[y * w + x] = s * k;
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let d = -r; d <= r; d++) s += tmp[Math.min(h - 1, Math.max(0, y + d)) * w + x];
      out[y * w + x] = s * k;
    }
  }
  return out;
}

/** Bold letters drawn once on a small canvas and softened, cropped to the ink, as a height mask. */
function makeMask(text: string): Mask | null {
  const chip = document.createElement("canvas");
  const ink = chip.getContext("2d", { willReadFrequently: true });
  if (!ink) return null;
  const size = 96;
  const font = `900 ${size}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif`;
  ink.font = font;
  const width = Math.ceil(ink.measureText(text).width);
  if (!(width > 0)) return null;
  chip.width = Math.min(1200, width + 24);
  chip.height = Math.round(size * 1.4);
  ink.font = font; // a new size resets the drawing state
  ink.textAlign = "center";
  ink.textBaseline = "middle";
  ink.fillStyle = "#fff";
  ink.fillText(text, chip.width / 2, chip.height / 2);
  const pixels = ink.getImageData(0, 0, chip.width, chip.height).data;
  const w = chip.width;
  const h = chip.height;
  let [left, right, top, bottom] = [w, -1, h, -1];
  const alpha = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    alpha[i] = pixels[i * 4 + 3] / 255;
    if (alpha[i] > 0.3) {
      const x = i % w;
      const y = (i - x) / w;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  if (right < left) return null;
  const pad = 6;
  const cw = right - left + 1 + pad * 2;
  const ch = bottom - top + 1 + pad * 2;
  const crop = new Float32Array(cw * ch);
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const sx = left - pad + x;
      const sy = top - pad + y;
      crop[y * cw + x] = sx >= 0 && sy >= 0 && sx < w && sy < h ? alpha[sy * w + sx] : 0;
    }
  }
  return { data: blur(crop, cw, ch, 3), w: cw, h: ch };
}

function bodyLevel(b: Body, t: number): number {
  const age = t - b.born;
  if (b.kind === "finger") {
    const up = smooth(0, b.rise, (b.live ? t : b.ended) - b.born);
    return b.live ? up : up * (1 - smooth(0, b.fall, t - b.ended));
  }
  if (!Number.isFinite(b.hold)) return smooth(0, b.rise, age); // the still relief of reduced motion stays
  return smooth(0, b.rise, age) * (1 - smooth(b.rise + b.hold, b.rise + b.hold + b.fall, age));
}

function bodyDone(b: Body, t: number): boolean {
  return b.kind === "finger" ? !b.live && t - b.ended > b.fall : t - b.born > b.rise + b.hold + b.fall;
}

/** Height of a shape at an offset from its centre, 0–1. */
function bodyShape(b: Body, dx: number, dy: number, t: number): number {
  const y = dy / b.fix;
  if (b.kind === "ball" || b.kind === "finger") {
    const q = (dx * dx + y * y) / (b.r * b.r);
    return q < 1 ? Math.sqrt(1 - q) : 0;
  }
  if (b.kind === "ring") {
    const age = t - b.born;
    const radius = b.r * (0.5 + 0.5 * smooth(0, b.rise + b.hold + b.fall, age));
    const q = (Math.hypot(dx, y) - radius) / (b.r * 0.2);
    return q * q < 1 ? Math.sqrt(1 - q * q) : 0;
  }
  if (b.kind === "palm") {
    const d = palmDistance(dx / b.r, y / b.r);
    return d < 0 ? Math.min(1, (-d / 0.12) ** 0.6) : 0;
  }
  return b.mask ? Math.min(1, sampleMask(b.mask, dx / b.mw + 0.5, 0.5 - dy / b.mh) * 1.25) : 0;
}

// ---------------------------------------------------------------------------------------------------------------
// WebGL renderer: every pin is one instance of a shadow, a shaft and a head with its rim

const VERTEX_SOURCE = `
attribute vec3 aCorner;  // part (0 shadow, 1 shaft, 2 rim of the head, 3 top of the head), corner u, v
attribute vec4 aPin;     // x, y on the board, how far the pin sticks out, shadow on its head
uniform vec3 uCam;
uniform vec3 uRight;
uniform vec3 uUp;
uniform vec3 uFwd;
uniform vec4 uLens;      // focal length, half width, half height (CSS px), device pixel ratio
uniform mediump vec3 uLight;  // towards the light (same precision as in the fragment shader)
uniform mediump vec3 uSize;   // head radius, shaft radius, head thickness
varying vec3 vInfo;      // part, shade, height
varying vec2 vUv;
varying vec3 vView;
varying vec3 vEdge;      // board units per device pixel, shadow length, height of the point
varying vec2 vSide;      // shaft: light from the side and from the front

void main() {
  float part = aCorner.x;
  vec2 c = aCorner.yz;
  vec2 base = aPin.xy;
  float h = max(aPin.z, 0.0);
  vec3 p;
  vec2 uv = c;
  float len = 0.0;
  vSide = vec2(0.0);
  if (part < 0.5) {
    vec2 run = -uLight.xy / uLight.z;
    len = h * length(run);
    vec2 ax = normalize(run);
    vec2 bx = vec2(-ax.y, ax.x);
    float pad = uSize.x * 1.3;
    float a = mix(-pad, len + pad, c.x * 0.5 + 0.5);
    float b = c.y * pad;
    p = vec3(base + ax * a + bx * b, 0.0);
    uv = vec2(a, b);
  } else if (part < 1.5) {
    vec2 toward = uCam.xy - base;
    toward /= max(length(toward), 0.0001);
    vec2 side = vec2(-toward.y, toward.x);
    float z = (c.y * 0.5 + 0.5) * max(h - uSize.z, 0.0);
    p = vec3(base + side * c.x * uSize.y * 1.25, z);
    uv = vec2(c.x * 1.25, z);
    vSide = vec2(dot(side, uLight.xy), dot(toward, uLight.xy));
  } else {
    float z = part < 2.5 ? max(h - uSize.z, 0.0) : h;
    p = vec3(base + c * uSize.x * 1.15, z);
    uv = c * 1.15;
  }
  vec3 d = p - uCam;
  float depth = max(dot(d, uFwd), 0.01);
  gl_Position = vec4(dot(d, uRight) * uLens.x / uLens.y, dot(d, uUp) * uLens.x / uLens.z, 0.0, depth);
  vInfo = vec3(part, aPin.w, h);
  vUv = uv;
  vView = -d;
  vEdge = vec3(depth / (uLens.x * uLens.w), len, p.z);
}
`;

const FRAGMENT_SOURCE = `
precision mediump float;
uniform vec3 uLight;
uniform vec3 uSize;
uniform vec3 uMetal;
uniform vec3 uMetalDark;
uniform vec3 uMetalLight;
uniform vec3 uGlint;
uniform vec4 uShadow;
uniform vec2 uSpan;      // height of a free pin, the furthest push
varying vec3 vInfo;
varying vec2 vUv;
varying vec3 vView;
varying vec3 vEdge;
varying vec2 vSide;

void main() {
  float part = vInfo.x;
  float px = vEdge.x;
  if (part < 0.5) {
    // the long shadow of the shaft and of the head on the board, softer further away; the hole the pin sits in
    float a = vUv.x;
    float b = vUv.y;
    float len = vEdge.y;
    float soft = px * 1.5 + 0.04 + 0.05 * max(a, 0.0);
    float shaft = 1.0 - smoothstep(uSize.y - soft, uSize.y + soft, length(vec2(a - clamp(a, 0.0, len), b)));
    float head = (1.0 - smoothstep(uSize.x - soft, uSize.x + soft, length(vec2(a - len, b)))) * smoothstep(0.02, 0.2, vInfo.z);
    float hole = 1.0 - smoothstep(uSize.y * 1.2, uSize.y * 2.2 + px * 1.5, length(vUv));
    float alpha = max(max(shaft * 0.8, head) * (1.0 - 0.35 * smoothstep(0.0, 6.0, a)), hole * 0.9) * uShadow.a;
    gl_FragColor = vec4(uShadow.rgb * alpha, alpha);
    return;
  }
  float shade = 1.0 - 0.32 * vInfo.y;
  if (part < 1.5) {
    // a round shaft: lit from the side the light comes from, darker down by the board
    float u = clamp(vUv.x, -1.0, 1.0);
    float lit = max(u * vSide.x + sqrt(1.0 - u * u) * vSide.y, 0.0) * 1.15;
    float alpha = 1.0 - smoothstep(1.0 - px / uSize.y, 1.0, abs(vUv.x));
    float low = mix(0.5, 1.0, smoothstep(0.0, 0.9, vEdge.z));
    vec3 c = mix(uMetalDark, uMetalLight, 0.2 + 0.6 * lit) * low + uGlint * pow(lit, 18.0) * 0.35;
    c *= mix(1.0, shade, smoothstep(vInfo.z * 0.3, vInfo.z, vEdge.z));
    gl_FragColor = vec4(clamp(c, 0.0, 1.0) * alpha, alpha);
    return;
  }
  float r = length(vUv);
  float edge = px / uSize.x * 1.3;
  float alpha = 1.0 - smoothstep(1.0 - edge, 1.0 + edge * 0.3, r);
  if (alpha <= 0.002) discard;
  if (part < 2.5) {
    // the side of the head, seen under the top as a thin dark crescent
    vec3 c = uMetalDark * (0.85 + 0.3 * clamp(-vUv.x * 0.7 + vUv.y * 0.3, -1.0, 1.0)) * shade;
    gl_FragColor = vec4(c * alpha, alpha);
    return;
  }
  // the flat top of the head, turned on a lathe: a bevelled edge, the room reflected, a glint from the lamp
  vec3 V = normalize(vView);
  vec3 n = normalize(vec3(vUv * smoothstep(0.7, 1.0, r) * 1.7, 1.0));
  float diff = max(dot(n, uLight), 0.0);
  float spec = pow(max(dot(n, normalize(uLight + V)), 0.0), 56.0);
  vec3 R = reflect(-V, n);
  float room = smoothstep(-0.2, 0.9, R.y * 0.5 + R.z * 0.5);
  vec3 c = mix(uMetalDark, uMetalLight, clamp(room * 0.5 + diff * 0.45, 0.0, 1.0));
  c = mix(c, uMetal, 0.3);
  c *= 0.975 + 0.025 * sin(r * 44.0);
  // the lamp stands close in front: pins further out catch more of its light, so a pushed shape reads as a bright relief
  float lift = smoothstep(uSpan.x + 0.1, uSpan.y * 0.75, vInfo.z);
  c = mix(c * 0.84, mix(uMetalLight, uGlint, 0.35), 0.62 * lift);
  c = c * shade + uGlint * spec * 0.8 * (1.0 - 0.85 * vInfo.y);
  gl_FragColor = vec4(clamp(c, 0.0, 1.0) * alpha, alpha);
}
`;

const CONTEXT_OPTIONS: WebGLContextAttributes = {
  alpha: true, // the board itself is a CSS layer under the canvas
  premultipliedAlpha: true,
  antialias: false, // the heads and shafts smooth their own edges
  depth: false,
  stencil: false,
  preserveDrawingBuffer: false,
  powerPreference: "low-power",
};
const ATTRIBUTES = ["aCorner", "aPin"]; // aCorner first: attribute 0 must not be per instance on some WebGL1 drivers
const UNIFORMS = ["uCam", "uRight", "uUp", "uFwd", "uLens", "uLight", "uSize", "uMetal", "uMetalDark", "uMetalLight", "uGlint", "uShadow", "uSpan"];

function buildProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const program = gl.createProgram();
  if (!program) return null;
  const stages: WebGLShader[] = [];
  for (const [stage, text] of [
    [gl.VERTEX_SHADER, VERTEX_SOURCE],
    [gl.FRAGMENT_SHADER, FRAGMENT_SOURCE],
  ] as const) {
    const unit = gl.createShader(stage);
    if (!unit) break;
    gl.shaderSource(unit, text);
    gl.compileShader(unit);
    gl.attachShader(program, unit);
    stages.push(unit);
  }
  ATTRIBUTES.forEach((name, slot) => gl.bindAttribLocation(program, slot, name));
  const compiled = stages.length === 2 && stages.every((unit) => gl.getShaderParameter(unit, gl.COMPILE_STATUS));
  if (compiled) gl.linkProgram(program);
  for (const unit of stages) {
    gl.detachShader(program, unit);
    gl.deleteShader(unit);
  }
  if (compiled && gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  gl.deleteProgram(program);
  return null;
}

function makeGlRenderer(canvas: HTMLCanvasElement): Renderer | null {
  let modern: WebGL2RenderingContext | null = null;
  let legacy: WebGLRenderingContext | null = null;
  try {
    modern = canvas.getContext("webgl2", CONTEXT_OPTIONS);
    legacy = modern ? null : canvas.getContext("webgl", CONTEXT_OPTIONS);
  } catch {
    return null;
  }
  const gl: WebGLRenderingContext | null = modern ?? legacy;
  if (!gl || gl.isContextLost()) return null;

  let perInstance: ((slot: number, divisor: number) => void) | null = null;
  let drawMany: ((first: number, vertices: number, instances: number) => void) | null = null;
  if (modern) {
    const g2 = modern;
    perInstance = (slot, divisor) => g2.vertexAttribDivisor(slot, divisor);
    drawMany = (first, vertices, instances) => g2.drawArraysInstanced(g2.TRIANGLES, first, vertices, instances);
  } else {
    const angle = gl.getExtension("ANGLE_instanced_arrays");
    if (angle) {
      perInstance = (slot, divisor) => angle.vertexAttribDivisorANGLE(slot, divisor);
      drawMany = (first, vertices, instances) => angle.drawArraysInstancedANGLE(gl.TRIANGLES, first, vertices, instances);
    }
  }
  if (!perInstance || !drawMany) return null;
  const program = buildProgram(gl);
  if (!program) return null;

  // four quads per pin: shadow (drawn for all pins first), then shaft, rim and top in one go
  const corners: number[] = [];
  for (let part = 0; part < 4; part++) {
    for (const [u, v] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      corners.push(part, u, v);
    }
  }
  const cornerBuffer = gl.createBuffer();
  const pinBuffer = gl.createBuffer();
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  perInstance(0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, pinBuffer);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
  perInstance(1, 1);
  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const where = new Map<string, WebGLUniformLocation | null>(UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)]));
  const at = (name: string) => where.get(name) ?? null;
  const draw = drawMany;
  let capacity = 0;

  return {
    kind: "gl",
    render({ cam, board, look, dpr }) {
      if (gl.isContextLost()) return; // the restore listener builds a new renderer
      const pxW = Math.max(1, Math.round(cam.w * dpr));
      const pxH = Math.max(1, Math.round(cam.h * dpr));
      if (canvas.width !== pxW || canvas.height !== pxH) {
        canvas.width = pxW;
        canvas.height = pxH;
      }
      gl.viewport(0, 0, pxW, pxH);
      gl.bindBuffer(gl.ARRAY_BUFFER, pinBuffer);
      if (capacity !== board.packed.length) {
        gl.bufferData(gl.ARRAY_BUFFER, board.packed, gl.DYNAMIC_DRAW);
        capacity = board.packed.length;
      } else {
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, board.packed);
      }
      gl.uniform3fv(at("uCam"), cam.pos);
      gl.uniform3fv(at("uRight"), cam.right);
      gl.uniform3fv(at("uUp"), cam.up);
      gl.uniform3fv(at("uFwd"), cam.fwd);
      gl.uniform4f(at("uLens"), cam.focal, cam.w / 2, cam.h / 2, dpr);
      gl.uniform3fv(at("uLight"), LIGHT);
      gl.uniform3f(at("uSize"), HEAD, SHAFT, THICK);
      gl.uniform3fv(at("uMetal"), look.metal);
      gl.uniform3fv(at("uMetalDark"), look.metalDark);
      gl.uniform3fv(at("uMetalLight"), look.metalLight);
      gl.uniform3fv(at("uGlint"), look.glint);
      gl.uniform4f(at("uShadow"), look.shadow[0], look.shadow[1], look.shadow[2], look.shadowAlpha);
      gl.uniform2f(at("uSpan"), board.rest, board.top);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      draw(0, 6, board.count); // shadows on the board under every pin
      draw(6, 18, board.count); // the pins, far to near
    },
    release() {
      if (gl.isContextLost()) return;
      gl.deleteBuffer(cornerBuffer);
      gl.deleteBuffer(pinBuffer);
      gl.deleteProgram(program);
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Renderer without WebGL: the same pins on a 2D canvas, fewer of them

/** "rgb(r g b / a)" from sRGB 0–1. */
const rgba = (c: Rgb, alpha = 1) =>
  `rgb(${c.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255)).join(" ")} / ${Math.min(1, Math.max(0, alpha))})`;

function makeFlatRenderer(canvas: HTMLCanvasElement): Renderer | null {
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext("2d");
  } catch {
    return null;
  }
  if (!ctx) return null;
  const paint = ctx;
  let heads: HTMLCanvasElement[] = [];
  let tone = "";
  const a = [0, 0, 0];
  const b = [0, 0, 0];
  const c = [0, 0, 0];
  const TONES = 10; // brightness steps of a head: darker in a neighbour's shadow, brighter further out
  const SPRITE = 64;
  const RIM = 14; // the side of the head shows as a crescent under the top

  // the heads, drawn once per theme in a few brightness steps and stamped on every pin
  const drawHeads = (look: Look) =>
    Array.from({ length: TONES }, (_, n) => {
      const v = n / (TONES - 1);
      const dim = v < 0.5 ? 0.6 + 0.3 * (v / 0.5) : 0.9;
      const lift = v < 0.5 ? 0 : (v - 0.5);
      const tint = (c: Rgb) => rgba(mixRgb(scaleRgb(c, dim), look.metalLight, lift));
      const chip = document.createElement("canvas");
      chip.width = SPRITE;
      chip.height = SPRITE + RIM;
      const g = chip.getContext("2d");
      if (!g) return chip;
      const half = SPRITE / 2;
      g.fillStyle = tint(look.metalDark);
      g.beginPath();
      g.arc(half, half + RIM, half - 0.5, 0, Math.PI * 2);
      g.fill();
      const fill = g.createRadialGradient(half * 0.75, half * 1.25, 2, half, half, half);
      fill.addColorStop(0, tint(look.metalLight));
      fill.addColorStop(0.55, tint(look.metal));
      fill.addColorStop(0.86, tint(look.metalDark));
      fill.addColorStop(0.95, tint(look.metalLight));
      fill.addColorStop(1, tint(look.metalDark));
      g.fillStyle = fill;
      g.beginPath();
      g.arc(half, half, half - 0.5, 0, Math.PI * 2);
      g.fill();
      return chip;
    });

  return {
    kind: "2d",
    render({ cam, board, look, dpr }) {
      const pxW = Math.max(1, Math.round(cam.w * dpr));
      const pxH = Math.max(1, Math.round(cam.h * dpr));
      if (canvas.width !== pxW || canvas.height !== pxH) {
        canvas.width = pxW;
        canvas.height = pxH;
      }
      const key = `${rgba(look.metal)}${rgba(look.metalLight)}${rgba(look.metalDark)}`;
      if (key !== tone || heads.length === 0) {
        tone = key;
        heads = drawHeads(look);
      }
      paint.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint.clearRect(0, 0, cam.w, cam.h);
      const p = board.packed;
      // all shadows and holes as one shape, filled once, so overlapping shadows do not darken twice
      paint.beginPath();
      for (let j = 0; j < board.count; j++) {
        const x = p[j * 4];
        const y = p[j * 4 + 1];
        const h = p[j * 4 + 2];
        project(cam, x, y, 0, a);
        const k = cam.focal / a[2];
        paint.moveTo(a[0] + SHAFT * 2 * k, a[1]);
        paint.ellipse(a[0], a[1], SHAFT * 2 * k, SHAFT * 1.3 * k, 0, 0, Math.PI * 2);
        if (h < 0.05) continue;
        project(cam, x + RUN_X * h, y + RUN_Y * h, 0, b);
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const l = Math.hypot(dx, dy) || 1;
        const nx = (-dy / l) * SHAFT * k;
        const ny = (dx / l) * SHAFT * k;
        paint.moveTo(a[0] + nx, a[1] + ny);
        paint.lineTo(b[0] + nx, b[1] + ny);
        paint.lineTo(b[0] - nx, b[1] - ny);
        paint.lineTo(a[0] - nx, a[1] - ny);
        paint.closePath();
        const r = HEAD * (cam.focal / b[2]);
        paint.moveTo(b[0] + r, b[1]);
        paint.ellipse(b[0], b[1], r, r * (Math.abs(cam.pos[2]) / Math.hypot(x - cam.pos[0], y - cam.pos[1], cam.pos[2])), 0, 0, Math.PI * 2);
      }
      paint.fillStyle = rgba(look.shadow, look.shadowAlpha * 0.85);
      paint.fill();
      // the pins, far to near, in small batches: the shafts of a batch in one stroke, then its heads
      paint.strokeStyle = rgba(look.metalDark);
      paint.lineCap = "round";
      const BATCH = 48;
      for (let first = 0; first < board.count; first += BATCH) {
        const last = Math.min(board.count, first + BATCH);
        paint.beginPath();
        let width = 0;
        let shafts = 0;
        for (let j = first; j < last; j++) {
          const h = p[j * 4 + 2];
          if (h - THICK < 0.05) continue;
          project(cam, p[j * 4], p[j * 4 + 1], 0, c);
          project(cam, p[j * 4], p[j * 4 + 1], h - THICK, b);
          paint.moveTo(c[0], c[1]);
          paint.lineTo(b[0], b[1]);
          width += SHAFT * 2 * (cam.focal / c[2]);
          shafts++;
        }
        paint.lineWidth = Math.max(1, width / Math.max(1, shafts));
        paint.stroke();
        for (let j = first; j < last; j++) {
          const x = p[j * 4];
          const y = p[j * 4 + 1];
          const h = p[j * 4 + 2];
          project(cam, x, y, h, a);
          const rx = HEAD * (cam.focal / a[2]);
          const ry = rx * (Math.abs(cam.pos[2] - h) / Math.hypot(x - cam.pos[0], y - cam.pos[1], cam.pos[2] - h));
          const lit = 1 - p[j * 4 + 3]; // out of a neighbour's shadow
          const lift = smooth(board.rest + 0.1, board.top * 0.75, h);
          const v = lift > 0.05 ? 0.5 + 0.5 * lift * lit : 0.5 * lit;
          const n = Math.round(Math.min(1, Math.max(0, v)) * (TONES - 1));
          paint.drawImage(heads[n], a[0] - rx, a[1] - ry, rx * 2, ry * 2 * ((SPRITE + RIM) / SPRITE));
        }
      }
    },
    release() {
      paint.setTransform(1, 0, 0, 1, 0, 0);
      paint.clearRect(0, 0, canvas.width, canvas.height);
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Colours from the theme

type ReadColour = (value: string) => Rgb | null;

/**
 * Turns any CSS colour the browser can paint (also oklch, lab, color-mix, and the bare "h s% l%" triples of Tailwind v3
 * themes) into sRGB 0–1 by painting it on a 1×1 canvas and reading the pixel back; null for what does not paint.
 */
function colourReader(): ReadColour {
  const chip = document.createElement("canvas");
  chip.width = chip.height = 1;
  const ink = chip.getContext("2d", { willReadFrequently: true });
  const bareHsl = /^-?[\d.]+(deg)?(\s+[\d.]+%){2}(\s*\/\s*[\d.]+%?)?$/;
  return (value) => {
    const raw = value.trim();
    if (!ink || raw === "") return null;
    ink.globalCompositeOperation = "copy";
    ink.fillStyle = "transparent"; // an unknown value leaves this in place
    ink.fillStyle = bareHsl.test(raw) ? `hsl(${raw})` : raw;
    ink.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ink.getImageData(0, 0, 1, 1).data;
    return a < 128 ? null : [r / 255, g / 255, b / 255];
  };
}

const lum = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const scaleRgb = (a: Rgb, k: number): Rgb => [a[0] * k, a[1] * k, a[2] * k];
const STEEL: Rgb = [0.6, 0.64, 0.7];

function readLook(root: HTMLElement, read: ReadColour, s: Settings): Look {
  const theme = getComputedStyle(root);
  const night = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const resolve = (value: string): Rgb | null =>
    value.trim().startsWith("--") ? read(theme.getPropertyValue(value.trim())) : read(value);
  // the wrapper paints bg-background / text-foreground, so these work with v3 (bare HSL) and v4 (any colour) tokens
  const page: Rgb = read(theme.backgroundColor) ?? resolve("--background") ?? (night ? [0.05, 0.05, 0.06] : [1, 1, 1]);
  const ink: Rgb = read(theme.color) ?? resolve("--foreground") ?? (night ? [0.95, 0.95, 0.95] : [0.05, 0.05, 0.06]);
  const dark = lum(page) <= 0.42;
  const own = s.color.trim() ? resolve(s.color) : null;
  if (dark) {
    const metal = own ?? mixRgb(mixRgb(page, ink, 0.5), STEEL, 0.25);
    return {
      dark,
      board: mixRgb(page, ink, 0.07),
      boardFar: mixRgb(page, ink, 0.03),
      metal,
      metalDark: scaleRgb(metal, 0.42),
      metalLight: mixRgb(metal, ink, 0.55),
      glint: mixRgb(ink, [1, 1, 1], 0.4),
      shadow: [0, 0, 0],
      shadowAlpha: 0.62,
    };
  }
  // On a light page the board is a mid grey, so the pins pushed out and lit bright by the lamp stand out of it
  const metal = own ?? mixRgb(mixRgb(page, ink, 0.5), STEEL, 0.3);
  return {
    dark,
    board: mixRgb(page, ink, 0.4),
    boardFar: mixRgb(page, ink, 0.3),
    metal,
    metalDark: scaleRgb(metal, 0.42),
    metalLight: mixRgb(metal, [1, 1, 1], 0.8),
    glint: [0.98, 0.98, 0.98],
    shadow: scaleRgb(ink, 0.5),
    shadowAlpha: 0.45,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// The board at work: clock, shapes, hand and the page around it

const CONTROLS = "a,button,input,select,textarea,label,summary,[contenteditable],[role=button],[role=link]";

/**
 * What a press landed on: a control keeps its own meaning; text still pushes a ball but is not dragged, so it can be
 * selected; anything else is the board.
 */
function pressedOn(target: EventTarget | null, root: HTMLElement): "control" | "text" | "board" {
  if (!(target instanceof Element) || target === root) return "board";
  if (target.closest(CONTROLS)) return "control";
  const ownText = Array.from(target.childNodes).some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? "").trim() !== "");
  return ownText ? "text" : "board";
}

type Parts = {
  root: HTMLDivElement;
  glCanvas: HTMLCanvasElement;
  flatCanvas: HTMLCanvasElement;
  ground: HTMLDivElement;
  settings: { current: Settings };
  nudge: { current: ((what: { colours: boolean; layout: boolean; word: boolean }) => void) | null };
};

type Drag = {
  id: number;
  touch: boolean;
  sx: number;
  sy: number;
  x: number;
  y: number;
  moved: boolean;
  mode: "pending" | "ridge" | "dent";
  finger: Body | null;
  timer: number;
};

/** Starts the board in its wrapper; returns the cleanup. Runs only in the browser (from an effect). */
function startBoard({ root, glCanvas, flatCanvas, ground, settings, nudge }: Parts): () => void {
  const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
  const read = colourReader();
  const opts = () => settings.current;
  let reduced = reduceQuery.matches;

  const pickRenderer = (): Renderer | null => makeGlRenderer(glCanvas) ?? makeFlatRenderer(flatCanvas);
  let painter = pickRenderer();
  const showCanvas = () => {
    glCanvas.style.display = painter?.kind === "gl" ? "" : "none";
    flatCanvas.style.display = painter?.kind === "2d" ? "" : "none";
  };
  showCanvas();

  let look = readLook(root, read, opts());
  const size = { w: 1, h: 1, dpr: 1 };
  const loop = { raf: 0, tick: 0, drawn: 0, callback: 0, input: -Infinity, onScreen: true, moving: true };
  // weak devices start with fewer pins; if frames keep arriving late, the canvas is drawn at a lower resolution (the
  // pins and the view stay as they are, so nothing jumps)
  const pace = { quality: (navigator.hardwareConcurrency || 8) <= 4 ? 0.75 : 1, scale: 1, gap: 16, slow: 0 };
  const sim = { t: 0, next: 0, turn: 0, lastClick: -Infinity };
  const rnd = seeded(1216);
  let cam = aimCamera(1, 1, 20, opts().tilt);
  let board: Board | null = null;
  let bodies: Body[] = [];
  let held: Body | null = null; // the still relief shown with reduced motion
  let drag: Drag | null = null;
  let selection: { userSelect: string; webkitUserSelect: string; cursor: string } | null = null;
  const hand = { on: false, x: 0, y: 0, lx: 0, ly: 0, fresh: true };
  const masks = new Map<string, Mask | null>();
  const clock = () => performance.now();
  const still = () => reduced || opts().speed <= 0;
  /** world units per CSS px across and along the board, around the stage */
  const stage = { x: 0, y: 0, kx: 0.05, ky: 0.08, span: 40 };

  const maskOf = (text: string) => {
    if (!masks.has(text)) masks.set(text, makeMask(text));
    return masks.get(text) ?? null;
  };

  // --- layout ------------------------------------------------------------------------------------------------------
  const layout = () => {
    const o = opts();
    const flat = painter?.kind === "2d";
    const limit = flat ? MAX_PINS_2D : MAX_PINS_GL;
    const rest = REST * o.relief;
    const top = TOP * o.relief + 0.3;
    // narrow walls (phones) keep enough pins across for the letters to read
    let cols = clampTo(Math.max(size.w / ((o.pitch * (flat ? 1.35 : 1)) / pace.quality), flat ? 20 : 28), 10, 90, 40);
    let next: Board | null = null;
    for (let tries = 0; tries < 8 && !next; tries++) {
      cam = aimCamera(size.w, size.h, cols, o.tilt);
      next = layBoard(cam, rest, top, limit, (board?.version ?? 0) + 1);
      if (!next) cols *= 0.82;
    }
    if (!next) return;
    // the pins keep their heights across a new layout
    if (board) {
      const old = board;
      for (let i = 0; i < next.count; i++) {
        const j = cellAt(old, next.px[i], next.py[i]);
        if (j >= 0) {
          next.h[i] = old.h[j] * (rest / old.rest);
          next.touched[i] = old.touched[j];
        }
      }
    }
    board = next;
    const cx = size.w / 2;
    const cy = size.h * 0.62;
    const mid = rayHit(cam, cx, cy, 0) ?? [0, 0];
    const l = rayHit(cam, cx - 50, cy, 0) ?? mid;
    const r = rayHit(cam, cx + 50, cy, 0) ?? mid;
    const u = rayHit(cam, cx, cy - 50, 0) ?? mid;
    const d = rayHit(cam, cx, cy + 50, 0) ?? mid;
    stage.x = mid[0];
    stage.y = mid[1];
    stage.kx = Math.max(1e-3, Math.hypot(r[0] - l[0], r[1] - l[1]) / 100);
    stage.ky = Math.max(1e-3, Math.hypot(u[0] - d[0], u[1] - d[1]) / 100);
    stage.span = size.w * stage.kx;
  };
  /** Measures the wrapper; lays the pins out again only if its size changed. */
  const resize = (): boolean => {
    const w = Math.max(1, root.clientWidth);
    const h = Math.max(1, root.clientHeight);
    let ratio = Math.min(window.devicePixelRatio || 1, DPR_CAP);
    if (w * h * ratio * ratio > PIXEL_CAP) ratio = Math.sqrt(PIXEL_CAP / (w * h));
    const changed = !board || w !== size.w || h !== size.h;
    size.w = w;
    size.h = h;
    size.dpr = ratio;
    if (changed) layout();
    return changed;
  };
  const paintGround = () => {
    ground.style.background =
      `radial-gradient(120% 90% at 30% 85%, ${rgba(look.board)} 0%, ${rgba(mixRgb(look.board, look.boardFar, 0.5))} 55%, ` +
      `${rgba(look.boardFar)} 100%)`;
  };

  // --- shapes ------------------------------------------------------------------------------------------------------
  const fix = () => stage.ky / stage.kx; // stretch along the board so letters and the hand read upright on screen
  const makeBody = (kind: BodyKind, x: number, y: number, extra: Partial<Body> = {}): Body => {
    const relief = opts().relief;
    const span = stage.span;
    const base: Body = {
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      r: span * 0.12,
      amp: TOP * relief * 0.9,
      born: sim.t,
      rise: 0.9,
      hold: 1.4,
      fall: 0.6,
      fix: 1,
      mask: null,
      mw: 0,
      mh: 0,
      reach: 0,
      live: false,
      ended: 0,
    };
    const b = { ...base, ...extra };
    b.reach = b.kind === "glyph" ? Math.hypot(b.mw, b.mh) / 2 + 1 : b.r * (b.kind === "ball" || b.kind === "finger" ? 1.05 : 1.25) * Math.max(1, b.fix) + 1;
    return b;
  };
  const glyphBody = (text: string, x: number, y: number, screenH: number, extra: Partial<Body> = {}): Body | null => {
    const mask = maskOf(text);
    if (!mask) return null;
    const ratio = mask.w / mask.h;
    let hs = screenH;
    if (hs * ratio > size.w * 0.86) hs = (size.w * 0.86) / ratio;
    return makeBody("glyph", x, y, { mask, mw: hs * ratio * stage.kx, mh: hs * stage.ky, amp: TOP * opts().relief * 0.85, ...extra });
  };
  const add = (b: Body | null) => {
    if (!b) return;
    bodies.push(b);
    if (bodies.length > MAX_BODIES) {
      const oldest = bodies.findIndex((x) => x !== held && !x.live);
      if (oldest >= 0) bodies.splice(oldest, 1);
    }
  };
  const stagePoint = (): [number, number] => {
    const p = rayHit(cam, size.w * (0.5 + (rnd() - 0.5) * 0.3), size.h * (0.62 + (rnd() - 0.5) * 0.14), 0);
    return p ?? [stage.x, stage.y];
  };
  /** The next shape of the loop: a rolling ball, a spreading ring, the word, an open hand. */
  const spawn = () => {
    const word = opts().word.trim();
    const kinds: BodyKind[] = word ? ["ball", "ring", "glyph", "palm"] : ["ball", "ring", "palm"];
    const kind = kinds[sim.turn % kinds.length];
    sim.turn++;
    const [x, y] = stagePoint();
    const span = stage.span;
    if (kind === "ball") {
      const dir = rnd() < 0.5 ? -1 : 1;
      add(makeBody("ball", x - dir * span * 0.1, y, { r: span * 0.12, vx: (dir * span * 0.2) / 2.9, vy: (rnd() - 0.5) * 2 }));
    } else if (kind === "ring") {
      add(makeBody("ring", x, y, { r: span * 0.19, amp: TOP * opts().relief * 0.75, rise: 0.7, hold: 1.6, fall: 0.7 }));
    } else if (kind === "palm") {
      add(makeBody("palm", x, y - span * 0.04, { r: span * 0.15, fix: fix(), vy: 0.8, rise: 1, hold: 1.5, fall: 0.6 }));
    } else {
      add(glyphBody(word, stage.x, stage.y, size.h * 0.42, { rise: 1, hold: 3.4, fall: 0.7 }));
    }
  };
  /** With reduced motion: one relief that stays (the word, or a ball), shown without any movement. */
  const holdStill = () => {
    if (still()) {
      if (held) return;
      const word = opts().word.trim();
      held = (word && glyphBody(word, stage.x, stage.y, size.h * 0.42, { rise: 0.01, hold: Infinity })) ||
        makeBody("ball", stage.x, stage.y, { r: stage.span * 0.12, rise: 0.01, hold: Infinity });
      held.born = sim.t - 1;
      add(held);
    } else if (held) {
      held.hold = Math.max(0, sim.t - held.born - held.rise); // let it go: the pins settle with friction
      held = null;
    }
  };

  // --- the pins ----------------------------------------------------------------------------------------------------
  const press = (x0: number, y0: number, x1: number, y1: number, b: Board) => {
    const radius = Math.max(1.5, stage.span * 0.028);
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.35));
    for (let s = 0; s <= steps; s++) {
      const cx = x0 + ((x1 - x0) * s) / steps;
      const cy = y0 + ((y1 - y0) * s) / steps;
      const r0 = Math.max(0, Math.floor((cy - radius - b.y0) / ROW));
      const r1 = Math.min(b.rows - 1, Math.ceil((cy + radius - b.y0) / ROW));
      for (let r = r0; r <= r1; r++) {
        const c0 = Math.max(0, Math.floor(cx - radius - b.x0 - 1));
        const c1 = Math.min(b.cols - 1, Math.ceil(cx + radius - b.x0 + 1));
        for (let c = c0; c <= c1; c++) {
          const i = b.cell[r * b.cols + c];
          if (i < 0) continue;
          const d = Math.hypot(b.px[i] - cx, b.py[i] - cy);
          if (d >= radius) continue;
          const cap = 0.03 + b.rest * smooth(radius * 0.5, radius, d);
          if (b.h[i] > cap) {
            b.h[i] = cap;
            loop.moving = true;
          }
          b.touched[i] = sim.t;
        }
      }
    }
  };
  const step = (dt: number, withShade: boolean) => {
    const b = board;
    if (!b) return;
    const t = sim.t;
    const gentle = still();
    const rise = 1 - Math.exp(-dt / (gentle ? 0.18 : 0.06));
    const active = bodies.map((body) => {
      const age = Math.min(t - body.born, body.rise + body.hold);
      return {
        body,
        x: body.x + body.vx * Math.max(0, age),
        y: body.y + body.vy * Math.max(0, age),
        level: bodyLevel(body, t) * body.amp * (gentle && body !== held ? 0.6 : 1),
      };
    });
    let moving = false;
    for (let i = 0; i < b.count; i++) {
      const x = b.px[i];
      const y = b.py[i];
      let target = 0;
      for (const a of active) {
        if (a.level <= 0.001) continue;
        const dx = x - a.x;
        const dy = y - a.y;
        if (dx > a.body.reach || dx < -a.body.reach || dy > a.body.reach || dy < -a.body.reach) continue;
        const v = bodyShape(a.body, dx, dy, t) * a.level;
        if (v > target) target = v;
      }
      const h = b.h[i];
      let next = h;
      if (target > h + 2e-3) {
        next = h + (target - h) * rise;
        b.touched[i] = t;
      } else if (target > h) {
        next = target; // close enough: the pin comes to rest on the shape
      } else if (t - b.touched[i] > b.delay[i]) {
        // friction: a pin sticks, slips a little, sticks again
        const slip = 0.2 + 0.8 * smooth(0.3, 0.7, 0.5 + 0.5 * Math.sin(t * b.freq[i] + b.phase[i]));
        if (h > b.rest) next = Math.max(Math.max(target, b.rest), h - dt * b.rate[i] * slip);
        else if (h < b.rest && t - b.touched[i] > b.delay[i] * 0.5 + 0.3)
          next = Math.min(b.rest, h + dt * b.rate[i] * 0.45 * slip);
      }
      if (next !== h) {
        b.h[i] = next;
        if (Math.abs(next - h) > 1e-4) moving = true;
      }
    }
    // the fingertip in front presses the pins back in
    if (hand.on) {
      press(hand.fresh ? hand.x : hand.lx, hand.fresh ? hand.y : hand.ly, hand.x, hand.y, b);
      hand.lx = hand.x;
      hand.ly = hand.y;
      hand.fresh = false;
    }
    loop.moving = loop.moving || moving;
    if (withShade) shadeAndPack(b);
  };
  /** Shadows of taller neighbours on each head, then the pins in drawing order for the renderers. */
  const shadeAndPack = (b: Board) => {
    const reach = Math.min(8, Math.ceil(b.top / LIGHT_SLOPE));
    for (let i = 0; i < b.count; i++) {
      const hi = b.h[i];
      let s = 0;
      for (let k = 1; k <= reach; k++) {
        const j = cellAt(b, b.px[i] + TOWARD_X * k * 0.95, b.py[i] + TOWARD_Y * k * 0.95);
        if (j < 0 || j === i) continue;
        const d = Math.hypot(b.px[j] - b.px[i], b.py[j] - b.py[i]);
        const over = (b.h[j] - d * LIGHT_SLOPE - hi) / 0.9;
        if (over > s) s = over;
      }
      b.shade[i] = Math.min(1, s);
    }
    const p = b.packed;
    for (let j = 0; j < b.count; j++) {
      const i = b.order[j];
      p[j * 4] = b.px[i];
      p[j * 4 + 1] = b.py[i];
      p[j * 4 + 2] = b.h[i];
      p[j * 4 + 3] = b.shade[i];
    }
  };
  const advance = (dt: number, withShade: boolean) => {
    sim.t += dt;
    const t = clock();
    if (!still() && sim.t >= sim.next) {
      if (t - loop.input > IDLE_AFTER_MS || sim.t < WARM) {
        spawn();
        sim.next = sim.t + CYCLE;
      } else {
        sim.next = sim.t + 0.5; // the visitor is playing: the loop waits
      }
    }
    bodies = bodies.filter((b) => !bodyDone(b, sim.t));
    step(dt, withShade);
  };
  const warm = () => {
    // run the loop for a few seconds so the first frame already shows a relief with traces of earlier shapes
    sim.t = 0;
    sim.next = 0;
    if (still()) {
      holdStill();
      for (let i = 0; i < 40; i++) advance(1 / 20, false);
    } else {
      while (sim.t < WARM) advance(1 / 20, false);
    }
    if (board) shadeAndPack(board);
  };

  // --- frames ------------------------------------------------------------------------------------------------------
  const draw = () => {
    loop.drawn = clock();
    if (painter && board) painter.render({ cam, board, look, dpr: size.dpr * pace.scale });
  };
  const settling = () => loop.moving || drag !== null || bodies.some((b) => b !== held);
  const watched = () => loop.onScreen && !document.hidden;

  const frame = (now: number) => {
    loop.raf = 0;
    if (loop.callback && painter?.kind === "gl" && !still()) {
      pace.gap += (now - loop.callback - pace.gap) * 0.05;
      pace.slow = pace.gap > 42 ? pace.slow + 1 : 0;
      if (pace.slow > 90 && size.dpr * pace.scale > 0.8) {
        pace.scale *= 0.8;
        pace.slow = 0;
        pace.gap = 16;
      }
    }
    loop.callback = now;
    // nobody playing: the pins move slowly, 30 frames a second are plenty
    if (now - loop.input > 1500 && !drag && loop.drawn && now - loop.drawn < 30) {
      schedule();
      return;
    }
    const dt = loop.tick ? Math.min(0.1, (now - loop.tick) / 1000) : 1 / 60;
    loop.tick = now;
    loop.moving = false;
    advance(still() ? dt : dt * opts().speed, true);
    draw();
    schedule();
  };
  function schedule() {
    if (loop.raf || !watched()) return;
    if (still() && !settling()) {
      loop.tick = 0;
      loop.callback = 0;
      return;
    }
    loop.raf = requestAnimationFrame(frame);
  }
  const pause = () => {
    if (loop.raf) cancelAnimationFrame(loop.raf);
    loop.raf = 0;
    loop.tick = 0;
    loop.callback = 0;
  };
  const resume = () => {
    if (!watched()) return pause();
    if (!loop.raf) draw();
    loop.moving = true;
    schedule();
  };

  // --- the visitor -------------------------------------------------------------------------------------------------
  const stop = new AbortController();
  const listen = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void, passive = true) =>
    root.addEventListener(type, fn, { passive, signal: stop.signal });
  const enabled = () => opts().interactive;

  /** Pointer position in the wrapper's own CSS pixels, also when an ancestor scales it (CSS zoom or a transform). */
  const toLocal = (e: PointerEvent): [number, number] => {
    const box = root.getBoundingClientRect();
    const zoom = root.offsetWidth > 0 && box.width > 0 ? box.width / root.offsetWidth : 1;
    return [(e.clientX - box.left) / zoom - root.clientLeft, (e.clientY - box.top) / zoom - root.clientTop];
  };
  /** The place on the board under a screen point: where the view ray first meets a pin head. */
  const pick = (sx: number, sy: number): [number, number] => {
    const b = board;
    const fallback = rayHit(cam, sx, sy, b?.rest ?? 0) ?? [stage.x, stage.y];
    if (!b) return fallback;
    const d = rayOf(cam, sx, sy);
    if (d[2] > -1e-4) return fallback;
    const t0 = (b.top - cam.pos[2]) / d[2];
    const t1 = -cam.pos[2] / d[2];
    for (let s = 0; s <= 40; s++) {
      const t = t0 + ((t1 - t0) * s) / 40;
      const x = cam.pos[0] + d[0] * t;
      const y = cam.pos[1] + d[1] * t;
      const z = cam.pos[2] + d[2] * t;
      const i = cellAt(b, x, y);
      if (i >= 0 && z <= b.h[i] + 0.05) return [x, y];
    }
    return fallback;
  };
  const poke = () => {
    loop.input = clock();
    loop.moving = true;
  };
  const handTo = (x: number, y: number) => {
    const [wx, wy] = pick(x, y);
    if (!hand.on) hand.fresh = true;
    hand.on = true;
    hand.x = wx;
    hand.y = wy;
    poke();
  };
  const ball = (wx: number, wy: number) => {
    const t = clock();
    poke();
    if (t - sim.lastClick < CLICK_GAP_MS) return;
    sim.lastClick = t;
    add(makeBody("ball", wx, wy, { r: Math.max(3, stage.span * 0.1), amp: TOP * opts().relief, rise: 0.16, hold: 0.6, fall: 0.35 }));
  };
  const onBoard = (x: number, y: number): [number, number] => rayHit(cam, x, y, board?.rest ?? 0) ?? [stage.x, stage.y];
  const startFinger = (x: number, y: number): Body => {
    const [wx, wy] = onBoard(x, y);
    const f = makeBody("finger", wx, wy, { r: Math.max(2.2, stage.span * 0.045), amp: TOP * opts().relief * 0.8, rise: 0.12, fall: 0.25, live: true });
    add(f);
    return f;
  };
  const moveFinger = (f: Body, x: number, y: number) => {
    [f.x, f.y] = onBoard(x, y);
  };
  const holdSelection = () => {
    if (selection) return;
    selection = {
      userSelect: root.style.getPropertyValue("user-select"),
      webkitUserSelect: root.style.getPropertyValue("-webkit-user-select"),
      cursor: root.style.getPropertyValue("cursor"),
    };
    for (const prop of ["user-select", "-webkit-user-select"]) root.style.setProperty(prop, "none");
    root.style.setProperty("cursor", "grabbing");
  };
  const freeSelection = () => {
    if (!selection) return;
    root.style.setProperty("user-select", selection.userSelect);
    root.style.setProperty("-webkit-user-select", selection.webkitUserSelect);
    root.style.setProperty("cursor", selection.cursor);
    selection = null;
  };
  const endDrag = () => {
    if (!drag) return;
    const { id, finger, timer } = drag;
    window.clearTimeout(timer);
    if (finger) {
      finger.live = false;
      finger.ended = sim.t;
    }
    drag = null;
    if (root.hasPointerCapture?.(id)) {
      try {
        root.releasePointerCapture(id);
      } catch {
        // already released by the browser
      }
    }
    freeSelection();
  };

  listen("pointermove", (e) => {
    if (!enabled()) return;
    const [x, y] = toLocal(e);
    if (drag && drag.id === e.pointerId) {
      drag.x = x;
      drag.y = y;
      if (!drag.moved && Math.hypot(x - drag.sx, y - drag.sy) > 6) drag.moved = true;
      if (drag.mode === "pending" && drag.moved) {
        // a finger sliding on a touch screen presses the pins in, as on the real toy
        drag.mode = "dent";
        window.clearTimeout(drag.timer);
      }
      if (drag.mode === "ridge" && drag.finger) moveFinger(drag.finger, x, y);
      if (drag.mode === "dent") handTo(x, y);
      poke();
    } else if (e.pointerType !== "touch") {
      handTo(x, y);
    }
    schedule();
  });
  listen("pointerdown", (e) => {
    if (!enabled() || (e.pointerType === "mouse" && e.button !== 0)) return;
    const [x, y] = toLocal(e);
    const kind = pressedOn(e.target, root);
    if (kind === "control") return;
    if (kind === "text") {
      const [wx, wy] = pick(x, y);
      ball(wx, wy);
      schedule();
      return;
    }
    endDrag();
    const touch = e.pointerType === "touch";
    drag = { id: e.pointerId, touch, sx: x, sy: y, x, y, moved: false, mode: "pending", finger: null, timer: 0 };
    if (touch) {
      // hold still a moment, then slide: a raised line drawn from behind
      drag.timer = window.setTimeout(() => {
        if (!drag || drag.moved || drag.mode !== "pending") return;
        drag.mode = "ridge";
        drag.finger = startFinger(drag.x, drag.y);
        poke();
        schedule();
      }, LONG_PRESS_MS);
    } else {
      hand.on = false; // the button is down: the finger is behind the board now
      drag.mode = "ridge";
      drag.finger = startFinger(x, y);
    }
    try {
      root.setPointerCapture(e.pointerId);
    } catch {
      // without capture the drag still works while the pointer stays over the board
    }
    holdSelection();
    poke();
    schedule();
  });
  const lift = (e: PointerEvent) => {
    if (drag && drag.id === e.pointerId) {
      const tapped = e.type === "pointerup" && !drag.moved;
      const { x, y, touch } = drag;
      endDrag();
      if (tapped) {
        const [wx, wy] = pick(x, y);
        ball(wx, wy);
      }
      if (touch) hand.on = false;
    } else if (e.type !== "pointerup") {
      hand.on = false;
    }
    if (e.pointerType === "touch") hand.on = false;
    poke();
    schedule();
  };
  listen("pointerup", lift);
  listen("pointercancel", lift);
  listen("pointerleave", (e) => {
    if (!drag || drag.id !== e.pointerId) hand.on = false;
  });
  listen("lostpointercapture", (e) => {
    if (drag && drag.id === e.pointerId) endDrag();
  });
  listen("selectstart", (e) => selection && e.preventDefault(), false);
  listen(
    "keydown",
    (e) => {
      if (!enabled() || e.target !== root || e.altKey || e.ctrlKey || e.metaKey) return;
      const dx = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
      const dy = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0;
      if (!hand.on && (dx || dy || e.key === "Enter" || e.key === " ")) {
        hand.x = stage.x;
        hand.y = stage.y;
        hand.fresh = true;
      }
      if (dx || dy) {
        hand.on = true;
        hand.x += dx * Math.max(1.2, stage.span * 0.035);
        hand.y += dy * Math.max(1.2, stage.span * 0.035) * fix();
      } else if (e.key === "Enter" || e.key === " ") {
        hand.on = false; // the fingertip lets go, so it does not press the new ball back in
        ball(hand.x, hand.y);
      } else if (e.key === "Escape" && hand.on) {
        hand.on = false;
      } else if (e.key.length === 1 && /[\p{L}\p{N}]/u.test(e.key)) {
        if (clock() - sim.lastClick < CLICK_GAP_MS) {
          e.preventDefault();
          return;
        }
        sim.lastClick = clock();
        add(glyphBody(e.key.toUpperCase(), hand.on ? hand.x : stage.x, hand.on ? hand.y : stage.y, size.h * 0.3, { rise: 0.3, hold: 1, fall: 0.5 }));
      } else {
        return;
      }
      e.preventDefault();
      poke();
      schedule();
    },
    false,
  );
  listen("blur", () => {
    hand.on = false;
  });

  // --- the page around it ------------------------------------------------------------------------------------------
  const sizeWatch = new ResizeObserver(() => {
    if (resize() && board) shadeAndPack(board);
    if (!loop.raf && watched()) draw();
  });
  const screenWatch = new IntersectionObserver(
    (seen) => {
      loop.onScreen = seen.some((entry) => entry.isIntersecting);
      resume();
    },
    { rootMargin: "80px" },
  );
  const recolour = () => {
    look = readLook(root, read, opts());
    paintGround();
    if (!loop.raf && watched()) draw();
  };
  const themeWatch = new MutationObserver(recolour);
  sizeWatch.observe(root);
  screenWatch.observe(root);
  const themed = { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-mode"] };
  themeWatch.observe(document.documentElement, themed);
  if (document.body) themeWatch.observe(document.body, themed);
  themeWatch.observe(root, { attributes: true, attributeFilter: ["class"] });
  const signal = stop.signal;
  darkQuery.addEventListener("change", recolour, { signal });
  reduceQuery.addEventListener(
    "change",
    () => {
      reduced = reduceQuery.matches;
      holdStill();
      resume();
    },
    { signal },
  );
  document.addEventListener("visibilitychange", resume, { signal });
  glCanvas.addEventListener(
    "webglcontextlost",
    (e) => {
      e.preventDefault(); // lets the browser hand the context back
      pause();
    },
    { signal },
  );
  glCanvas.addEventListener(
    "webglcontextrestored",
    () => {
      const wasFlat = painter?.kind === "2d";
      painter?.release();
      painter = pickRenderer();
      showCanvas();
      if (wasFlat !== (painter?.kind === "2d")) layout();
      if (board) shadeAndPack(board);
      resume();
    },
    { signal },
  );

  nudge.current = ({ colours, layout: relay, word }) => {
    if (colours) look = readLook(root, read, opts());
    if (word && held) {
      bodies = bodies.filter((b) => b !== held);
      held = null;
    }
    if (relay) layout();
    holdStill();
    paintGround();
    if (!opts().interactive) {
      hand.on = false;
      endDrag();
    }
    if (board) shadeAndPack(board);
    resume();
  };

  resize();
  paintGround();
  warm();
  draw();
  schedule();

  return () => {
    stop.abort();
    endDrag();
    pause();
    nudge.current = null;
    sizeWatch.disconnect();
    screenWatch.disconnect();
    themeWatch.disconnect();
    painter?.release();
    glCanvas.style.display = "";
    flatCanvas.style.display = "";
    ground.style.background = "";
  };
}

/**
 * Background of a pin art toy seen at an angle: a dense board of metal pins with flat heads and long shadows. Unseen
 * shapes press in from behind — a ball, a ring, an open hand, your word — and the pins slide out at once, then sink
 * back one by one with friction, so traces of earlier shapes stay under the new ones. The pointer presses pins in like
 * a fingertip, a click pushes a ball out, dragging draws a raised line. Renders `children` above the board; WebGL with
 * a 2D canvas fallback.
 */
export function PinArtField({
  word = "PIN",
  speed = 1,
  pitch = 18,
  relief = 1,
  tilt = 52,
  color = "",
  interactive = true,
  label = DEFAULT_LABEL,
  className,
  style,
  children,
  ...rest
}: PinArtFieldProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const glRef = React.useRef<HTMLCanvasElement>(null);
  const flatRef = React.useRef<HTMLCanvasElement>(null);
  const groundRef = React.useRef<HTMLDivElement>(null);
  const current: Settings = {
    word: Array.from(String(word ?? "")).slice(0, 12).join(""),
    speed: clampTo(speed, 0, 4, 1),
    pitch: clampTo(pitch, 12, 48, 18),
    relief: clampTo(relief, 0.4, 1.6, 1),
    tilt: clampTo(tilt, 35, 62, 52),
    color: String(color ?? ""),
    interactive,
  };
  const settingsRef = React.useRef(current);
  const nudgeRef = React.useRef<((what: { colours: boolean; layout: boolean; word: boolean }) => void) | null>(null);

  // new props reach the running board without restarting it
  React.useEffect(() => {
    const was = settingsRef.current;
    settingsRef.current = current;
    const layout = was.pitch !== current.pitch || was.tilt !== current.tilt || was.relief !== current.relief;
    const changed =
      layout || was.color !== current.color || was.word !== current.word || was.speed !== current.speed || was.interactive !== current.interactive;
    if (changed) nudgeRef.current?.({ colours: was.color !== current.color, layout, word: was.word !== current.word });
  });

  React.useEffect(() => {
    const [root, glCanvas, flatCanvas, ground] = [rootRef.current, glRef.current, flatRef.current, groundRef.current];
    if (!root || !glCanvas || !flatCanvas || !ground) return;
    return startBoard({ root, glCanvas, flatCanvas, ground, settings: settingsRef, nudge: nudgeRef });
  }, []);

  return (
    <div
      ref={rootRef}
      role={interactive ? "group" : undefined}
      aria-label={interactive ? label : undefined}
      tabIndex={interactive ? 0 : undefined}
      className={cn(
        "relative isolate min-h-80 w-full overflow-hidden bg-background text-foreground",
        interactive &&
          "cursor-crosshair focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground",
        className,
      )}
      // horizontal slides press the pins on touch screens; vertical swipes still scroll the page; a long press draws,
      // so it opens no callout
      style={
        interactive
          ? { touchAction: "pan-y pinch-zoom", WebkitTapHighlightColor: "transparent", WebkitTouchCallout: "none", ...style }
          : style
      }
      {...rest}
    >
      <div ref={groundRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      <canvas ref={glRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 block size-full" />
      <canvas ref={flatRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 block size-full" />
      {children}
    </div>
  );
}

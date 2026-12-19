"use client";
/**
 * Shibori Dye Background (Dotmira catalog)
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

/** The three ways of binding the cloth: folded and clamped between boards, pinched and bound, wrapped on a pole. */
export type ShiboriTechnique = "itajime" | "kumo" | "arashi";

export type ShiboriDyeProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "color"> & {
  /**
   * Colour of the dye: a CSS colour (`#23407a`, `oklch(0.4 0.12 262)`) or a theme variable name such as `--primary`.
   * It is deepened to a dye tone. By default it is indigo, leaning towards the theme's `--primary` when that colour
   * is saturated.
   */
  color?: string;
  /**
   * Which binding the cloth gets before each dip: `itajime` (folded and clamped between boards: white diamonds,
   * squares or discs on a grid of dyed creases), `kumo` (pinched and bound: white spider circles with dyed rays) or
   * `arashi` (wrapped round a pole: fine broken diagonal stripes). `cycle` changes the technique with every dip.
   * Changing it dips the cloth again.
   * @default "cycle"
   */
  technique?: ShiboriTechnique | "cycle";
  /**
   * Size of one fold of the cloth in CSS pixels: the board is folded into panels of this width, a spider circle
   * takes about this much room. It shrinks a little on phones.
   * @default 150
   */
  cellSize?: number;
  /**
   * Strength of the cotton weave (threads, slubs), from `0` (smooth cloth) to `1`.
   * @default 0.6
   */
  weave?: number;
  /**
   * Pace of the dipping: the vat line rising, the dye creeping into the folds, the pause before the next dip. `0`
   * keeps the cloth still (the visitor still wets and dyes it, and a new technique fades in), `2` is twice as fast.
   * @default 1
   */
  speed?: number;
  /**
   * The visitor works the cloth: the pointer wets it and dye creeps into the white under it, dragging paints indigo,
   * a click or tap drops dye that spreads along the threads; keys work from the hint button. Also works with reduced
   * motion.
   * @default true
   */
  interactive?: boolean;
  /**
   * Short line at the bottom edge telling the visitor how to play; it is also the keyboard entry point. An empty
   * string hides it until it gets keyboard focus.
   * @default "Move to wet the cloth · drag to paint indigo · tap to drop dye"
   */
  hint?: string;
  /**
   * Keyboard instructions read by screen readers for the hint button.
   * @default "Arrow keys move the dye point, Shift takes bigger steps, Enter or Space drops dye there, N dips the cloth again, 1, 2 and 3 pick itajime, kumo or arashi, Escape rinses your dye out."
   */
  keyboardHelp?: string;
  /** Change this value (a counter, say) to dip the cloth again from a control of your own. */
  dipKey?: string | number;
  /** Classes for the wrapper (`relative w-full min-h-80` by default); set height and layout here. */
  className?: string;
  /** Content drawn above the cloth. */
  children?: React.ReactNode;
};

type Vec3 = [number, number, number];

/** One binding of the cloth: technique (0 itajime, 1 kumo, 2 arashi), its variant, turn, size and where it lies. */
type Pattern = { mode: number; variant: number; angle: number; size: number; ox: number; oy: number };

/** Colours of the cloth, in sRGB from 0 to 1. */
type Tones = {
  /** undyed cotton: the white of the resists on a light page, a soft light grey on a dark one */
  cloth: Vec3;
  /** the dye at full depth */
  dye: Vec3;
  /** freshly dyed cloth before the air turns it (indigo comes out of the vat greenish) */
  fresh: Vec3;
  /** how much wet cloth darkens */
  wet: number;
  /** how much of the fresh tint shows (full for blue dyes, little for others) */
  ox: number;
  /** depth of one dip; the visitor's dye takes the cloth deeper than that */
  base: number;
};

/** The visitor's dye: a coarse grid of how much extra dye soaked into each spot, spreading along the cloth. */
type Stain = {
  cols: number;
  rows: number;
  /** CSS pixels per cell */
  size: number;
  data: Float32Array;
  spare: Float32Array;
  bytes: Uint8Array;
  version: number;
};

/**
 * One picture of the cloth. Lengths are CSS pixels of the wrapper (y down); pattern lengths are folds (`cell` px).
 */
type Scene = {
  w: number;
  h: number;
  cell: number;
  /** the cloth already dyed and the one being dipped */
  old: Pattern;
  next: Pattern;
  /** seconds since this dip began (the vat line rises from the bottom) */
  cycle: number;
  /** >= 0: still cloth, share of the new pattern (a cross-fade); < 0: the dip runs */
  fade: number;
  /** whether the old cloth still shows anywhere */
  oldOn: boolean;
  /** wet spot under the pointer: x, y, radius, strength 0–1 */
  lens: [number, number, number, number];
  weave: number;
  stain: Stain;
  tones: Tones;
};

/** Draws the cloth into the canvas: WebGL, or Canvas 2D on a coarser grid. */
type Painter = {
  /** Size in CSS pixels and the device pixel ratio. */
  fit(cssW: number, cssH: number, dpr: number): void;
  paint(scene: Scene): void;
  drop(): void;
};

const ITAJIME = 0;
const KUMO = 1;
const ARASHI = 2;
const TECHNIQUES: ShiboriTechnique[] = ["itajime", "kumo", "arashi"];
const SWEEP = 4.5; // the vat line takes this long to rise across the cloth (seconds)
const DYE = 7; // and the dye this long to soak from the open cloth into the folds
const TAU_CAP = 1; // how far the dyeing goes (in DYE units): the white cores of the resists stay white
const PASS_MAX = 1.2; // the vat line reaches the top at most this many SWEEPs after the dip began
const FRESH_SECONDS = 1.6; // freshly dyed cloth turns from a faint green to blue in this time
const HOLD_START = SWEEP * PASS_MAX + DYE * TAU_CAP + FRESH_SECONDS; // from here on the cloth is finished
const CYCLE = HOLD_START + 3.5; // then it rests a little before the next dip
const HURRY = 10; // a dip asked for while one is running finishes the running one this much faster
const CALM_FADE = 0.9; // still cloth: a new pattern fades in over this many seconds
const OLD_FADE_FROM = 0.3; // the old pattern starts to wash out this long after the vat line passes
const OLD_FADE = 3.2; // and is gone this long after it (the new dye arrives meanwhile, so the cloth never blanks)
const WASH_UNTIL = 1.2; // the visitor's dye is washed out of the cloth while the vat line passes (until this long after)
const HOVER_RATE = 0.45; // dye a second soaked in under the resting pointer
const HOVER_PER_PX = 0.004; // and per CSS px it travels (a faint trail)
const PAINT_RATE = 1.2; // dye a second under a pressed, resting pointer
const PAINT_PER_PX = 0.034; // and per CSS px of a stroke (about one full dose along its line)
const DROP_AMOUNT = 2.4; // a tapped drop
const DROP_SECONDS = 0.45; // soaks in over this time (no sudden blot)
const DROP_GAP_MS = 350;
const STAIN_MAX = 2;
const SPREAD = 540; // how fast the visitor's dye spreads, CSS px² a second (about 4 cm in 3 s)
const CALM_SPREAD = 150;
const LENS_RATE = 900; // the wet spot follows the pointer no faster than this (CSS px a second)
const LENS_LAG = 0.12;
const KEY_STEP = 26;
const TAP_SLOP = 8;
const TAP_MS = 450;
const GL_DPR_MAX = 2;
const GL_PIXELS_MAX = 1_800_000;
const CPU_CELL = 6; // CSS pixels per cell of the Canvas 2D fallback
const CPU_CELLS_MAX = 190;
const THREAD = 3.2; // width of a thread of the weave, CSS px

const VERTEX_SHADER = `
attribute vec2 aSpot;
varying vec2 vUv;
void main() {
  vUv = aSpot * 0.5 + 0.5;
  gl_Position = vec4(aSpot, 0.0, 1.0);
}
`;

const f3 = (x: number) => x.toFixed(3);

// The cloth. Each binding gives every point an arrival time of the dye: early on the open cloth and along the creases,
// late (or never) deep inside a clamped, bound or wrapped part. The fibres feather the edges, the soak is uneven. The
// vat line rises from the bottom; behind it the old pattern washes out and the new one is dyed, front by front. The
// visitor's dye (a grid texture) adds to the time, so the white under it gives way; the weave shades the threads.
const CLOTH_SHADER = `
varying vec2 vUv;
uniform vec2 uSize;
uniform float uCell;
uniform float uDpr;
uniform vec4 uOldA;
uniform vec2 uOldB;
uniform vec4 uNewA;
uniform vec2 uNewB;
uniform float uCycle;
uniform float uFade;
uniform float uOldOn;
uniform vec4 uLens;
uniform float uWeave;
uniform sampler2D uStain;
uniform vec2 uStainScale;
uniform vec3 uCloth;
uniform vec3 uDyeTone;
uniform vec3 uFresh;
uniform float uWet;
uniform float uOx;
uniform float uBase;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  return 0.5333 * noise(p) + 0.2667 * noise(p * 2.03 + 17.1) + 0.2 * noise(p * 4.01 + 41.7);
}

// folded into panels like a fan both ways and clamped between boards: a white board shape in every panel, dye along
// the creases, the inner layers of the stack a little paler
vec2 itajime(vec2 q, float variant, float size) {
  vec2 m = 1.0 - abs(mod(q, 2.0) - 1.0);
  vec2 e = min(m, 1.0 - m);
  float crease = min(e.x, e.y);
  float sd;
  if (variant < 0.5) sd = abs(m.x - 0.5) + abs(m.y - 0.5) - size;
  else if (variant < 1.5) sd = max(m.x, m.y) - size;
  else sd = length(m - 0.5) - size;
  float inner = smoothstep(0.0, 0.45, crease);
  float a = 0.05 + 0.34 * inner;
  if (sd < 0.0) {
    float d = -sd;
    a = max(a, 0.72 + 5.5 * d) - 0.8 * exp(-crease * crease / 0.0016) * smoothstep(0.0, 0.05, d);
  }
  return vec2(a, 1.0 - 0.12 * inner);
}

// pinched into points and bound with thread: white spider circles with a dyed tip, dyed rays along the pleats,
// ribs where the thread was wound, a paler halo where the cloth was gathered
vec2 kumo(vec2 q, float size) {
  vec2 w = q + 0.06 * (vec2(noise(q * 3.1), noise(q * 3.1 + 9.2)) - 0.5);
  vec2 cell = floor(w);
  float best = 9.0;
  vec2 toC = vec2(1.0, 0.0);
  float radius = size;
  float seed = 0.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = cell + vec2(float(i), float(j));
      vec2 c = g + 0.5 + (vec2(hash(g), hash(g + 31.7)) - 0.5) * 0.46;
      float r = size * (0.78 + 0.44 * hash(g + 7.3));
      vec2 d = w - c;
      float n = length(d) / r;
      if (n < best) {
        best = n;
        toC = d;
        radius = r;
        seed = hash(g + 3.9);
      }
    }
  }
  float n = best;
  if (n >= 1.0) {
    float halo = exp(-(n - 1.0) * 4.0);
    return vec2(0.06 + 0.42 * halo, 1.0 - 0.16 * halo);
  }
  if (n < 0.2) return vec2(0.3, 1.0);
  float ang = atan(toC.y, toC.x);
  float rays = 8.0 + floor(seed * 6.0);
  float fold = abs(sin(ang * rays * 0.5 + 1.8 * noise(vec2(ang * 1.6 + seed * 20.0, n * 2.5))));
  float ray = smoothstep(0.9, 0.995, fold) * smoothstep(0.18, 0.4, n);
  float rib = (0.5 + 0.5 * cos(n * 44.0 + seed * 6.0)) * smoothstep(0.28, 0.36, n) * (1.0 - smoothstep(0.55, 0.68, n));
  return vec2(0.72 + 5.5 * min(n - 0.2, 1.0 - n) * radius + 0.18 * rib - 0.75 * ray, 1.0);
}

// wrapped round a pole and pushed together: fine broken diagonal lines, a second finer set in one variant
vec2 arashi(vec2 q, float variant, float size) {
  float y = q.y * 2.6 + 0.38 * noise(vec2(q.x * 0.8, q.y * 1.4)) + 0.1 * sin(q.x * 1.9 + q.y * 0.5);
  float band = floor(y);
  float d = abs(fract(y) - 0.5) / 2.6;
  float gate = smoothstep(0.2, 0.55, noise(vec2(q.x * 0.9, band * 5.7 + 11.0)));
  float sd = d - size * gate * (0.35 + 0.65 * noise(vec2(q.x * 1.6, band * 3.1)));
  if (variant > 0.5) {
    float y2 = q.y * 6.1 + q.x * 0.42 + 0.25 * noise(q * vec2(1.2, 2.2));
    float d2 = abs(fract(y2) - 0.5) / 6.1;
    sd = min(sd, d2 - 0.032 * smoothstep(0.35, 0.6, noise(vec2(q.x * 1.3, floor(y2) * 4.3))));
  }
  float a = 0.06 + 0.26 * noise(q * vec2(0.7, 3.0));
  if (sd < 0.0) a = max(a, 0.72 + 8.0 * (-sd));
  return vec2(a, 0.9 + 0.1 * noise(vec2(q.x * 0.5, y * 0.7)));
}

// arrival time of the dye (x) and its depth (y) at a point of the screen for one binding
vec2 arrival(vec2 p, vec4 a, vec2 o) {
  vec2 c = (p - 0.5 * uSize) / uCell;
  float s = sin(a.z);
  float k = cos(a.z);
  vec2 q = vec2(k * c.x - s * c.y, s * c.x + k * c.y) + o;
  vec2 r;
  if (a.x < 0.5) r = itajime(q, a.y, a.w);
  else if (a.x < 1.5) r = kumo(q, a.w);
  else r = arashi(q, a.y, a.w);
  float soak = fbm(q * 0.9 + o * 0.37);
  return vec2(r.x + 0.1 * soak, r.y * (0.9 + 0.1 * soak));
}

float dyed(float a, float t) {
  return 0.3 * smoothstep(a - 0.36, a, t) + 0.7 * smoothstep(a - 0.18, a + 0.14, t);
}

float stainAt(vec2 uv) {
  return texture2D(uStain, uv).r * ${f3(STAIN_MAX)};
}

void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uSize;
  // the fibres: dye runs a little further along the warp and the weft (soft streaks a few threads wide)
  float fibre = 0.08 * (noise(p * vec2(0.11, 0.009)) + noise(p * vec2(0.009, 0.11) + 5.3) - 1.0);
  vec2 sUv = p * uStainScale;
  float st = stainAt(sUv);
  float extra = 1.1 * st;

  vec2 an = arrival(p, uNewA, uNewB);
  an.x += fibre;
  vec2 ao = an;
  float dOld = 0.0;
  if (uOldOn > 0.5) {
    ao = arrival(p, uOldA, uOldB);
    ao.x += fibre;
    dOld = dyed(ao.x, ${f3(TAU_CAP)} + extra);
  }
  float dye;
  float share;
  float fresh = 0.0;
  float front = 0.0;
  if (uFade >= 0.0) {
    share = uFade;
    dye = mix(dOld, dyed(an.x, ${f3(TAU_CAP)} + extra), share);
  } else {
    float pass = ${f3(SWEEP)} * (0.08 + 1.0 - p.y / uSize.y + 0.06 * sin(p.x * 0.011 + uCycle * 0.7) + 0.05 * noise(vec2(p.x * 0.006, uCycle * 0.25)));
    float since = uCycle - pass;
    // the vat wets the cloth first: the new dye fades in over 0.4 s behind the line, never in one step
    float dNew = since > 0.0 ? dyed(an.x, min(since / ${f3(DYE)}, ${f3(TAU_CAP)}) + extra) * smoothstep(0.0, 0.4, since) : 0.0;
    share = smoothstep(${f3(OLD_FADE_FROM)}, ${f3(OLD_FADE)}, since);
    dye = max(dOld * (1.0 - share), dNew);
    fresh = since > 0.0 ? dNew * (1.0 - smoothstep(0.0, ${f3(FRESH_SECONDS)}, since - clamp(an.x, 0.0, ${f3(TAU_CAP)}) * ${f3(DYE)})) : 0.0;
    front = exp(-(since - 0.25) * (since - 0.25) / 0.2);
  }
  float depth = mix(ao.y, an.y, share);
  float amount = clamp(dye * depth * uBase * (1.0 + 0.45 * min(st, 1.0)), 0.0, 1.0);
  vec3 col = mix(uCloth, mix(uDyeTone, uFresh, fresh * uOx), amount);

  // a tide line where the visitor's dye stops spreading: a dark rim on the white, a pale bleed ring on the indigo
  vec2 t3 = uStainScale * 5.0;
  float gx = stainAt(sUv + vec2(t3.x, 0.0)) - stainAt(sUv - vec2(t3.x, 0.0));
  float gy = stainAt(sUv + vec2(0.0, t3.y)) - stainAt(sUv - vec2(0.0, t3.y));
  float tide = clamp(length(vec2(gx, gy)) * 2.4, 0.0, 1.0);
  col = mix(col, uDyeTone, 0.3 * tide * (1.0 - dye));
  col = mix(col, uCloth, 0.5 * tide * clamp(amount * 1.4, 0.0, 1.0));

  // plain weave: warp and weft take turns on top; slubs along each thread; faded out where threads get too fine
  vec2 u = p / ${f3(THREAD)};
  vec2 cellW = floor(u);
  vec2 fu = fract(u);
  float over = mod(cellW.x + cellW.y, 2.0);
  float top = mix(sin(3.14159 * fu.y), sin(3.14159 * fu.x), over);
  float slub = mix(noise(vec2(u.x * 0.09, cellW.y * 7.3)), noise(vec2(cellW.x * 7.1, u.y * 0.09)), over);
  float fine = uWeave * smoothstep(1.4, 2.6, ${f3(THREAD)} * uDpr);
  col *= 1.0 - fine * (0.065 * (1.0 - top) + 0.045 * slub);
  col = mix(col, uCloth, fine * 0.08 * top * amount);

  // wet cloth is darker: under the pointer and along the rising vat line
  vec2 dl = p - uLens.xy;
  float wet = uLens.w * exp(-dot(dl, dl) / (uLens.z * uLens.z)) + 0.3 * front;
  col *= 1.0 - uWet * min(wet, 1.0);
  // the edge of the wet spot: water pushes the dye out into a pale ring that follows the pointer
  float rr = length(dl) / max(uLens.z, 1.0);
  float rim = uLens.w * exp(-(rr - 1.2) * (rr - 1.2) / 0.025);
  col = mix(col, uCloth, 0.42 * rim * clamp(amount * 1.4, 0.0, 1.0));

  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  col += (grain - 0.5) / 255.0;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

// ---- the same cloth on the CPU (fallback and the visitor's tap) ----

const fract = (x: number) => x - Math.floor(x);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ease = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

function within(value: number, min: number, max: number, fallback: number): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

function hash(x: number, y: number): number {
  let px = fract(x * 123.34);
  let py = fract(y * 456.21);
  const d = px * (px + 45.32) + py * (py + 45.32);
  px += d;
  py += d;
  return fract(px * py);
}

function noise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  return mix(mix(hash(ix, iy), hash(ix + 1, iy), ux), mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), ux), uy);
}

const fbm = (x: number, y: number) =>
  0.5333 * noise(x, y) + 0.2667 * noise(x * 2.03 + 17.1, y * 2.03 + 17.1) + 0.2 * noise(x * 4.01 + 41.7, y * 4.01 + 41.7);

const gmod = (x: number, y: number) => x - y * Math.floor(x / y);

function itajimeAt(qx: number, qy: number, variant: number, size: number): [number, number] {
  const mx = 1 - Math.abs(gmod(qx, 2) - 1);
  const my = 1 - Math.abs(gmod(qy, 2) - 1);
  const crease = Math.min(mx, 1 - mx, my, 1 - my);
  const sd =
    variant < 0.5
      ? Math.abs(mx - 0.5) + Math.abs(my - 0.5) - size
      : variant < 1.5
        ? Math.max(mx, my) - size
        : Math.hypot(mx - 0.5, my - 0.5) - size;
  const inner = ease(0, 0.45, crease);
  let a = 0.05 + 0.34 * inner;
  if (sd < 0) {
    const d = -sd;
    a = Math.max(a, 0.72 + 5.5 * d) - 0.8 * Math.exp((-crease * crease) / 0.0016) * ease(0, 0.05, d);
  }
  return [a, 1 - 0.12 * inner];
}

function kumoAt(qx: number, qy: number, size: number): [number, number] {
  const wx = qx + 0.06 * (noise(qx * 3.1, qy * 3.1) - 0.5);
  const wy = qy + 0.06 * (noise(qx * 3.1 + 9.2, qy * 3.1 + 9.2) - 0.5);
  const cx0 = Math.floor(wx);
  const cy0 = Math.floor(wy);
  let best = 9;
  let tx = 1;
  let ty = 0;
  let radius = size;
  let seed = 0;
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      const gx = cx0 + i;
      const gy = cy0 + j;
      const cx = gx + 0.5 + (hash(gx, gy) - 0.5) * 0.46;
      const cy = gy + 0.5 + (hash(gx + 31.7, gy + 31.7) - 0.5) * 0.46;
      const r = size * (0.78 + 0.44 * hash(gx + 7.3, gy + 7.3));
      const n = Math.hypot(wx - cx, wy - cy) / r;
      if (n < best) {
        best = n;
        tx = wx - cx;
        ty = wy - cy;
        radius = r;
        seed = hash(gx + 3.9, gy + 3.9);
      }
    }
  }
  const n = best;
  if (n >= 1) {
    const halo = Math.exp(-(n - 1) * 4);
    return [0.06 + 0.42 * halo, 1 - 0.16 * halo];
  }
  if (n < 0.2) return [0.3, 1];
  const ang = Math.atan2(ty, tx);
  const rays = 8 + Math.floor(seed * 6);
  const fold = Math.abs(Math.sin(ang * rays * 0.5 + 1.8 * noise(ang * 1.6 + seed * 20, n * 2.5)));
  const ray = ease(0.9, 0.995, fold) * ease(0.18, 0.4, n);
  const rib = (0.5 + 0.5 * Math.cos(n * 44 + seed * 6)) * ease(0.28, 0.36, n) * (1 - ease(0.55, 0.68, n));
  return [0.72 + 5.5 * Math.min(n - 0.2, 1 - n) * radius + 0.18 * rib - 0.75 * ray, 1];
}

function arashiAt(qx: number, qy: number, variant: number, size: number): [number, number] {
  const y = qy * 2.6 + 0.38 * noise(qx * 0.8, qy * 1.4) + 0.1 * Math.sin(qx * 1.9 + qy * 0.5);
  const band = Math.floor(y);
  const d = Math.abs(fract(y) - 0.5) / 2.6;
  const gate = ease(0.2, 0.55, noise(qx * 0.9, band * 5.7 + 11));
  let sd = d - size * gate * (0.35 + 0.65 * noise(qx * 1.6, band * 3.1));
  if (variant > 0.5) {
    const y2 = qy * 6.1 + qx * 0.42 + 0.25 * noise(qx * 1.2, qy * 2.2);
    const d2 = Math.abs(fract(y2) - 0.5) / 6.1;
    sd = Math.min(sd, d2 - 0.032 * ease(0.35, 0.6, noise(qx * 1.3, Math.floor(y2) * 4.3)));
  }
  let a = 0.06 + 0.26 * noise(qx * 0.7, qy * 3);
  if (sd < 0) a = Math.max(a, 0.72 + 8 * -sd);
  return [a, 0.9 + 0.1 * noise(qx * 0.5, y * 0.7)];
}

/** Arrival time of the dye and its depth at a screen point for one binding (same as `arrival` in the shader). */
function arrivalAt(x: number, y: number, w: number, h: number, cell: number, pat: Pattern): [number, number] {
  const cx = (x - w / 2) / cell;
  const cy = (y - h / 2) / cell;
  const s = Math.sin(pat.angle);
  const k = Math.cos(pat.angle);
  const qx = k * cx - s * cy + pat.ox;
  const qy = s * cx + k * cy + pat.oy;
  const r =
    pat.mode === ITAJIME
      ? itajimeAt(qx, qy, pat.variant, pat.size)
      : pat.mode === KUMO
        ? kumoAt(qx, qy, pat.size)
        : arashiAt(qx, qy, pat.variant, pat.size);
  const soak = fbm(qx * 0.9 + pat.ox * 0.37, qy * 0.9 + pat.oy * 0.37);
  return [r[0] + 0.1 * soak, r[1] * (0.9 + 0.1 * soak)];
}

const fibreAt = (x: number, y: number) => 0.08 * (noise(x * 0.11, y * 0.009) + noise(x * 0.009 + 5.3, y * 0.11 + 5.3) - 1);

const dyed = (a: number, t: number) => 0.3 * ease(a - 0.36, a, t) + 0.7 * ease(a - 0.18, a + 0.14, t);

/** When the rising vat line reaches a point, seconds after the dip began (the shader adds a little noise). */
const passAt = (x: number, y: number, h: number, cycle: number) =>
  SWEEP * (0.08 + 1 - y / h + 0.06 * Math.sin(x * 0.011 + cycle * 0.7));

/** A binding for a dip: each dip of the same technique gets its own variant, turn and place. */
function makePattern(mode: number, seed: number): Pattern {
  const r = (k: number) => fract(Math.sin((seed + 1) * 12.9898 + k * 78.233) * 43758.5453);
  const ox = r(5) * 40 - 20;
  const oy = r(6) * 40 - 20;
  if (mode === ITAJIME) {
    const variant = seed === 0 ? 1 : Math.floor(r(1) * 3) % 3; // the first dip: squares across the creases
    return {
      mode,
      variant,
      size: [0.3, 0.42, 0.3][variant] + (r(2) - 0.5) * 0.04,
      angle: (r(3) < 0.5 ? 0 : Math.PI / 4) + (r(4) - 0.5) * 0.06,
      ox,
      oy,
    };
  }
  if (mode === KUMO) return { mode, variant: 0, size: 0.38 + (r(2) - 0.5) * 0.06, angle: r(3), ox, oy };
  return {
    mode: ARASHI,
    variant: r(1) < 0.5 ? 0 : 1,
    size: 0.14 + (r(2) - 0.5) * 0.03,
    angle: (r(3) < 0.5 ? -1 : 1) * (0.62 + r(4) * 0.2),
    ox,
    oy,
  };
}

const GL_OPTIONS: WebGLContextAttributes = {
  alpha: false,
  depth: false,
  stencil: false,
  antialias: false,
  premultipliedAlpha: false,
  powerPreference: "low-power",
};

/** A WebGL2 context if there is one, else WebGL1, else nothing. */
function openGl(sheet: HTMLCanvasElement): WebGLRenderingContext | null {
  for (const kind of ["webgl2", "webgl"] as const) {
    try {
      const ctx = sheet.getContext(kind, GL_OPTIONS) as WebGLRenderingContext | null;
      if (ctx && !ctx.isContextLost()) return ctx;
    } catch {
      /* try the next kind */
    }
  }
  return null;
}

/** Compiles and links the cloth program (highp where the fragment stage has it); null on any failure. */
function linkCloth(gl: WebGLRenderingContext): WebGLProgram | null {
  const fmt = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  const head = fmt && fmt.precision > 0 ? "precision highp float;\n" : "precision mediump float;\n";
  const program = gl.createProgram();
  if (!program) return null;
  const stages: [number, string][] = [
    [gl.VERTEX_SHADER, VERTEX_SHADER],
    [gl.FRAGMENT_SHADER, head + CLOTH_SHADER],
  ];
  const made: WebGLShader[] = [];
  let fine = true;
  for (const [stage, source] of stages) {
    const unit = gl.createShader(stage);
    if (!unit) {
      fine = false;
      break;
    }
    made.push(unit);
    gl.shaderSource(unit, source);
    gl.compileShader(unit);
    if (!gl.getShaderParameter(unit, gl.COMPILE_STATUS)) {
      fine = false;
      break;
    }
    gl.attachShader(program, unit);
  }
  if (fine) {
    gl.bindAttribLocation(program, 0, "aSpot");
    gl.linkProgram(program);
    fine = !!gl.getProgramParameter(program, gl.LINK_STATUS);
  }
  for (const unit of made) gl.deleteShader(unit);
  if (fine) return program;
  gl.deleteProgram(program);
  return null;
}

/** The cloth on the GPU: one program, one triangle over the canvas, the visitor's dye as a small grey texture. */
function clothOnGpu(sheet: HTMLCanvasElement): Painter | null {
  const gl = openGl(sheet);
  if (!gl) return null;
  const program = linkCloth(gl);
  if (!program) return null;
  gl.useProgram(program);

  const triangle = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, triangle);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  // the visitor's dye: one byte per grid cell, filtered linearly, clamped at the edges (fine for WebGL1 too)
  const dyeMap = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, dyeMap);
  for (const [key, value] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ]) {
    gl.texParameteri(gl.TEXTURE_2D, key, value);
  }
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 1, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, new Uint8Array(1));
  const sent = { cols: 1, rows: 1, version: -1 };

  const spots = new Map<string, WebGLUniformLocation | null>();
  const where = (name: string) => {
    if (!spots.has(name)) spots.set(name, gl.getUniformLocation(program, name));
    return spots.get(name) ?? null;
  };
  let ratio = 1;

  return {
    fit(w, h, dpr) {
      const area = Math.max(1, w) * Math.max(1, h);
      ratio = Math.min(dpr, GL_DPR_MAX, Math.sqrt(GL_PIXELS_MAX / area));
      const pw = Math.max(1, Math.round(Math.max(1, w) * ratio));
      const ph = Math.max(1, Math.round(Math.max(1, h) * ratio));
      if (sheet.width !== pw) sheet.width = pw;
      if (sheet.height !== ph) sheet.height = ph;
    },
    paint(scene) {
      if (gl.isContextLost()) return;
      const grid = scene.stain;
      const tone = scene.tones;
      gl.useProgram(program);
      gl.viewport(0, 0, sheet.width, sheet.height);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, dyeMap);
      if (grid.version !== sent.version || grid.cols !== sent.cols || grid.rows !== sent.rows) {
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        if (grid.cols === sent.cols && grid.rows === sent.rows) {
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, grid.cols, grid.rows, gl.LUMINANCE, gl.UNSIGNED_BYTE, grid.bytes);
        } else {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, grid.cols, grid.rows, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, grid.bytes);
          sent.cols = grid.cols;
          sent.rows = grid.rows;
        }
        sent.version = grid.version;
      }
      const was = scene.old;
      const now = scene.next;
      gl.uniform1i(where("uStain"), 0);
      gl.uniform2f(where("uStainScale"), 1 / (grid.cols * grid.size), 1 / (grid.rows * grid.size));
      gl.uniform2f(where("uSize"), scene.w, scene.h);
      gl.uniform1f(where("uDpr"), ratio);
      gl.uniform1f(where("uCell"), scene.cell);
      gl.uniform4f(where("uOldA"), was.mode, was.variant, was.angle, was.size);
      gl.uniform2f(where("uOldB"), was.ox, was.oy);
      gl.uniform4f(where("uNewA"), now.mode, now.variant, now.angle, now.size);
      gl.uniform2f(where("uNewB"), now.ox, now.oy);
      gl.uniform1f(where("uOldOn"), scene.oldOn ? 1 : 0);
      gl.uniform1f(where("uCycle"), scene.cycle);
      gl.uniform1f(where("uFade"), scene.fade);
      gl.uniform4fv(where("uLens"), scene.lens);
      gl.uniform1f(where("uWeave"), scene.weave);
      gl.uniform3fv(where("uCloth"), tone.cloth);
      gl.uniform3fv(where("uDyeTone"), tone.dye);
      gl.uniform3fv(where("uFresh"), tone.fresh);
      gl.uniform1f(where("uBase"), tone.base);
      gl.uniform1f(where("uWet"), tone.wet);
      gl.uniform1f(where("uOx"), tone.ox);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    drop() {
      if (gl.isContextLost()) return;
      gl.deleteTexture(dyeMap);
      gl.deleteBuffer(triangle);
      gl.deleteProgram(program);
    },
  };
}

/** Bilinear read of the visitor's dye at a CSS point. */
function stainAt(s: Stain, x: number, y: number): number {
  const fx = Math.min(s.cols - 1, Math.max(0, x / s.size - 0.5));
  const fy = Math.min(s.rows - 1, Math.max(0, y / s.size - 0.5));
  const i = Math.floor(fx);
  const j = Math.floor(fy);
  const i2 = Math.min(s.cols - 1, i + 1);
  const j2 = Math.min(s.rows - 1, j + 1);
  const kx = fx - i;
  const ky = fy - j;
  const d = s.data;
  return mix(mix(d[j * s.cols + i], d[j * s.cols + i2], kx), mix(d[j2 * s.cols + i], d[j2 * s.cols + i2], kx), ky);
}

/**
 * The cloth without WebGL: the same bindings, dip, visitor's dye and wet spot computed on the CPU for cells of 6 CSS
 * pixels (at most 190 on the long side) into a small canvas the browser scales up smoothly. The arrival times of a
 * binding are computed once per binding and size; the weave and the tide lines are left out.
 */
function clothOnCpu(canvas: HTMLCanvasElement): Painter | null {
  const pen = canvas.getContext("2d");
  if (!pen) return null;
  let cols = 0;
  let rows = 0;
  let picture: ImageData | null = null;
  let fibre: Float32Array | null = null;
  const cache = new Map<Pattern, { key: string; a: Float32Array; d: Float32Array }>();

  const fieldFor = (scene: Scene, pat: Pattern) => {
    const key = `${cols}x${rows}:${scene.w}x${scene.h}:${scene.cell}`;
    const kept = cache.get(pat);
    if (kept && kept.key === key) return kept;
    const a = new Float32Array(cols * rows);
    const d = new Float32Array(cols * rows);
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const x = ((i + 0.5) / cols) * scene.w;
        const y = ((j + 0.5) / rows) * scene.h;
        const [ai, di] = arrivalAt(x, y, scene.w, scene.h, scene.cell, pat);
        a[j * cols + i] = ai + (fibre ? fibre[j * cols + i] : 0);
        d[j * cols + i] = di;
      }
    }
    const made = { key, a, d };
    cache.set(pat, made);
    // keep only the bindings still on screen
    for (const k of Array.from(cache.keys())) if (k !== scene.old && k !== scene.next && k !== pat) cache.delete(k);
    return made;
  };

  return {
    fit(w, h) {
      let c = Math.max(8, Math.round(w / CPU_CELL));
      let r = Math.max(8, Math.round(h / CPU_CELL));
      const over = Math.max(c, r) / CPU_CELLS_MAX;
      if (over > 1) {
        c = Math.max(8, Math.round(c / over));
        r = Math.max(8, Math.round(r / over));
      }
      if (c === cols && r === rows && picture) return;
      cols = c;
      rows = r;
      canvas.width = c;
      canvas.height = r;
      picture = pen.createImageData(c, r);
      fibre = null;
      cache.clear();
    },
    paint(scene) {
      if (!picture) return;
      if (!fibre) {
        fibre = new Float32Array(cols * rows);
        for (let j = 0; j < rows; j++) {
          for (let i = 0; i < cols; i++) {
            fibre[j * cols + i] = fibreAt(((i + 0.5) / cols) * scene.w, ((j + 0.5) / rows) * scene.h);
          }
        }
      }
      const fn = fieldFor(scene, scene.next);
      const fo = scene.oldOn ? fieldFor(scene, scene.old) : fn;
      const out = picture.data;
      const t = scene.tones;
      const [lx, ly, lr, lw] = scene.lens;
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const k = j * cols + i;
          const x = ((i + 0.5) / cols) * scene.w;
          const y = ((j + 0.5) / rows) * scene.h;
          const st = stainAt(scene.stain, x, y);
          const extra = 1.1 * st;
          const an = fn.a[k];
          const dOld = scene.oldOn ? dyed(fo.a[k], TAU_CAP + extra) : 0;
          let dye: number;
          let share: number;
          let fresh = 0;
          let front = 0;
          if (scene.fade >= 0) {
            share = scene.fade;
            dye = mix(dOld, dyed(an, TAU_CAP + extra), share);
          } else {
            const since = scene.cycle - passAt(x, y, scene.h, scene.cycle);
            const dNew = since > 0 ? dyed(an, Math.min(since / DYE, TAU_CAP) + extra) * ease(0, 0.4, since) : 0;
            share = ease(OLD_FADE_FROM, OLD_FADE, since);
            dye = Math.max(dOld * (1 - share), dNew);
            fresh = since > 0 ? dNew * (1 - ease(0, FRESH_SECONDS, since - Math.min(Math.max(an, 0), TAU_CAP) * DYE)) : 0;
            front = Math.exp(-((since - 0.25) * (since - 0.25)) / 0.2);
          }
          const depth = mix(fo.d[k], fn.d[k], share);
          const amount = clamp01(dye * depth * t.base * (1 + 0.45 * Math.min(st, 1)));
          const dx = x - lx;
          const dy = y - ly;
          const wet = Math.min(1, lw * Math.exp(-(dx * dx + dy * dy) / (lr * lr)) + 0.3 * front);
          const tint = fresh * t.ox;
          for (let ch = 0; ch < 3; ch++) {
            const dyeTone = mix(t.dye[ch], t.fresh[ch], tint);
            out[k * 4 + ch] = Math.round(clamp01(mix(t.cloth[ch], dyeTone, amount) * (1 - t.wet * wet)) * 255);
          }
          out[k * 4 + 3] = 255;
        }
      }
      pen.putImageData(picture, 0, 0);
    },
    drop() {
      picture = null;
      fibre = null;
      cache.clear();
    },
  };
}

// ---- theme colours ----

const BARE_HSL = /^-?[\d.]+(?:deg)?\s+[\d.]+%\s+[\d.]+%(?:\s*\/\s*[\d.]+%?)?$/;

/**
 * Reads a CSS colour, a theme variable (`--primary` or `var(--primary)`) or a bare shadcn v3 triple (`222 47% 11%`) into
 * sRGB through a 1×1 canvas. Mostly transparent colours count as none.
 */
function colourReader(): (input: string | undefined, styles: CSSStyleDeclaration) => Vec3 | null {
  const swatch = document.createElement("canvas");
  swatch.width = swatch.height = 1;
  const ink = swatch.getContext("2d", { willReadFrequently: true });
  return (input, styles) => {
    if (!ink || !input) return null;
    let value = input.trim();
    const variable = value.startsWith("--") ? value : /^var\(\s*(--[\w-]+)/.exec(value)?.[1];
    if (variable) value = styles.getPropertyValue(variable).trim();
    if (!value) return null;
    if (BARE_HSL.test(value)) value = `hsl(${value})`;
    if (typeof CSS !== "undefined" && typeof CSS.supports === "function" && !CSS.supports("color", value)) return null;
    ink.clearRect(0, 0, 1, 1);
    ink.fillStyle = "#000";
    ink.fillStyle = value;
    ink.fillRect(0, 0, 1, 1);
    const px = ink.getImageData(0, 0, 1, 1).data;
    return px[3] < 128 ? null : [px[0] / 255, px[1] / 255, px[2] / 255];
  };
}

const linear = (v: number) => (v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92);
/** relative luminance (WCAG) */
const luminance = ([r, g, b]: Vec3) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
const mixRgb = (from: Vec3, to: Vec3, k: number): Vec3 => [mix(from[0], to[0], k), mix(from[1], to[1], k), mix(from[2], to[2], k)];
const INDIGO: Vec3 = [0.16, 0.25, 0.55];
const CREAM: Vec3 = [0.97, 0.955, 0.92];

/** The same hue at a given relative luminance: blended towards black or white until it matches. */
function atBrightness(c: Vec3, target: number): Vec3 {
  const toward: Vec3 = luminance(c) > target ? [0, 0, 0] : [1, 1, 1];
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) / 2;
    const b = luminance(mixRgb(c, toward, mid));
    if (toward[0] === 0 ? b > target : b < target) lo = mid;
    else hi = mid;
  }
  return mixRgb(c, toward, (lo + hi) / 2);
}

function hueOf([r, g, b]: Vec3): { hue: number; chroma: number } {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const c = max - min;
  if (c < 1e-6) return { hue: 0, chroma: 0 };
  const h = max === r ? ((g - b) / c) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4;
  return { hue: (h * 60 + 360) % 360, chroma: c };
}

/**
 * The cloth's colours from the page. On a light page: cotton white with a warm hint, dye deep (luminance ~0.045). On
 * a dark page the pattern turns over, as in the concept: the dyed cloth is a deep tone just above the page, the
 * resists a soft light grey (luminance ~0.3), so the white shapes glow on indigo.
 */
function tonesFor(page: Vec3, source: Vec3): Tones {
  const { hue } = hueOf(source);
  const ox = hue >= 170 && hue <= 290 ? 1 : 0.35;
  const greenish: Vec3 = [0.2, 0.52, 0.4];
  if (luminance(page) > 0.3) {
    const dye = atBrightness(source, 0.045);
    return {
      cloth: mixRgb(page, CREAM, 0.7),
      dye,
      fresh: atBrightness(mixRgb(dye, greenish, 0.2), 0.055),
      wet: 0.24,
      ox,
      base: 0.86,
    };
  }
  const deep = atBrightness(source, 0.03);
  const dye = mixRgb(page, deep, 0.85);
  return {
    cloth: atBrightness(mixRgb(CREAM, source, 0.08), 0.3),
    dye,
    fresh: mixRgb(page, atBrightness(mixRgb(deep, greenish, 0.2), 0.032), 0.85),
    wet: 0.3,
    ox,
    base: 0.9,
  };
}

const CONTROLS = "a,button,input,select,textarea,label,summary,[role=button],[role=link]";
const READABLE = `${CONTROLS},[contenteditable='true'],p,h1,h2,h3,h4,h5,h6,li,dt,dd,blockquote,pre,code,figcaption`;

/** Where a press must keep its usual meaning: on controls (click) and on text (select). Elsewhere it dyes the cloth. */
function keepsPress(target: EventTarget | null, readable: boolean): boolean {
  if (!(target instanceof Element) || target.closest("[data-shibori-hint]")) return false;
  if (target.closest(readable ? READABLE : CONTROLS)) return true;
  return readable && Array.from(target.childNodes).some((n) => n.nodeType === Node.TEXT_NODE && !!n.textContent?.trim());
}

/**
 * Shibori dye background: cotton dipped in an indigo vat after being folded and clamped between boards (itajime),
 * pinched and bound (kumo) or wrapped round a pole (arashi). Where the cloth was pressed tight the dye cannot reach,
 * so white shapes stay, with soft feathered edges along the threads and an uneven soak. The vat line rises from the
 * bottom, the old pattern washes out and the new one is dyed, creeping from the open cloth into the folds; then the
 * cloth rests and is dipped again. The pointer wets the cloth and the dye creeps into the white under it, dragging
 * paints indigo, a click or tap drops dye that spreads; keys work from the hint button. WebGL with a Canvas 2D
 * fallback; renders `children` on top.
 */
export function ShiboriDye({
  color,
  technique = "cycle",
  cellSize = 150,
  weave = 0.6,
  speed = 1,
  interactive = true,
  hint = "Move to wet the cloth · drag to paint indigo · tap to drop dye",
  keyboardHelp = "Arrow keys move the dye point, Shift takes bigger steps, Enter or Space drops dye there, N dips the cloth again, 1, 2 and 3 pick itajime, kumo or arashi, Escape rinses your dye out.",
  dipKey,
  className,
  style,
  children,
  ...rest
}: ShiboriDyeProps) {
  const hostRef = React.useRef<HTMLDivElement>(null);
  const sheetRef = React.useRef<HTMLCanvasElement>(null);
  const [backend, setBackend] = React.useState<"webgl" | "canvas2d">("webgl");
  const describedBy = React.useId();

  // the running cloth talks to React through these hooks (null while it is not running)
  const hooks = React.useRef<{
    onKey: ((e: React.KeyboardEvent<HTMLButtonElement>) => void) | null;
    onFocus: ((focused: boolean) => void) | null;
    retune: (() => void) | null;
    redip: ((mode: number | null, fromProps: boolean) => void) | null;
  }>({ onKey: null, onFocus: null, retune: null, redip: null });

  const props = {
    color: color ?? "",
    mode: TECHNIQUES.indexOf(technique as ShiboriTechnique),
    cell: within(cellSize, 60, 600, 150),
    weave: within(weave, 0, 1, 0.6),
    speed: within(speed, 0, 10, 1),
    interactive,
  };
  const live = React.useRef(props);
  React.useEffect(() => {
    live.current = props;
  });

  React.useEffect(() => {
    hooks.current.retune?.();
  }, [props.color, props.cell, props.weave, props.speed, props.interactive]);

  // a new technique or a new dipKey dips the cloth again; the first render does not
  const lastAsk = React.useRef({ mode: props.mode, dipKey });
  React.useEffect(() => {
    if (lastAsk.current.mode === props.mode && lastAsk.current.dipKey === dipKey) return;
    lastAsk.current = { mode: props.mode, dipKey };
    hooks.current.redip?.(props.mode >= 0 ? props.mode : null, true);
  }, [props.mode, dipKey]);

  React.useEffect(() => {
    const host = hostRef.current;
    const sheet = sheetRef.current;
    if (!host || !sheet) return;
    let art: Painter | null = backend === "webgl" ? clothOnGpu(sheet) : clothOnCpu(sheet);
    if (!art) {
      if (backend === "webgl") setBackend("canvas2d");
      return;
    }

    const stop = new AbortController();
    const listen = <K extends keyof HTMLElementEventMap>(
      type: K,
      fn: (e: HTMLElementEventMap[K]) => void,
      passive = true,
    ) => host.addEventListener(type, fn, { signal: stop.signal, passive });
    const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const darkPrefs = window.matchMedia("(prefers-color-scheme: dark)");
    const readColour = colourReader();

    const view = { w: 1, h: 1, visible: true };
    const clock = { frame: 0, lastMs: 0, input: -1e9, key: -1e9, drop: -1e9 };
    let reduced = lessMotion.matches;
    let tones: Tones = tonesFor([1, 1, 1], INDIGO);
    let seed = 0;
    let picked: number | null = null; // a technique chosen with the keys 1–3 wins over the prop until the prop changes
    const spot = { x: 0, y: 0, amount: 0 };
    const hand = { over: false, x: 0, y: 0, held: false, painting: false, moved: false, x0: 0, y0: 0, t0: 0, mouse: true, id: -1 };
    const keyboard = { active: false, x: -1, y: -1 };
    const trail = { x: 0, y: 0, on: false };
    let drops: { x: number; y: number; at: number }[] = [];
    let rinse = 0;
    let savedSelect: string | null = null;
    let stain: Stain = { cols: 1, rows: 1, size: 6, data: new Float32Array(1), spare: new Float32Array(1), bytes: new Uint8Array(1), version: 0 };
    let soaking = false;

    const foldPx = () => live.current.cell * within(Math.min(view.w, view.h) / 560, 0.62, 1.15, 1);
    const wetRadius = () => Math.max(34, foldPx() * 0.32);
    const isStill = () => reduced || live.current.speed <= 0;
    const shown = () => view.visible && !document.hidden;
    /** the technique of the dip that follows one of `mode` */
    const after = (mode: number) => {
      const fixed = live.current.mode;
      return fixed >= 0 ? (picked ?? fixed) : (mode + 1) % 3;
    };

    // the dip: the cloth already dyed (old) and the one going into the vat (next)
    const opening = props.mode >= 0 ? props.mode : ITAJIME;
    const vat = { old: makePattern(opening, seed++), next: makePattern(opening, 0), cycle: 0, fade: 1, want: null as number | null, still: isStill() };
    if (vat.still) vat.next = vat.old;
    else {
      vat.next = makePattern(after(opening), seed++);
      vat.fade = -1;
    }
    const nextDip = (mode: number) => {
      vat.old = vat.next;
      vat.next = makePattern(mode, seed++);
      vat.cycle = 0;
      vat.fade = -1;
    };
    // the keyboard plays just above the hint, clear of content centred in the wrapper, until the arrows move it
    const keyAt = (): [number, number] =>
      keyboard.x < 0 ? [view.w / 2, view.h - Math.min(110, view.h * 0.22)] : [keyboard.x, keyboard.y];

    const readTheme = () => {
      const css = getComputedStyle(host);
      const page = readColour(css.backgroundColor, css) ?? readColour("--background", css) ?? (darkPrefs.matches ? [0.04, 0.04, 0.05] : [1, 1, 1]);
      let dye = readColour(live.current.color, css);
      if (!dye) {
        const primary = readColour("--primary", css);
        dye = primary && hueOf(primary).chroma > 0.12 ? mixRgb(primary, INDIGO, 0.25) : INDIGO;
      }
      tones = tonesFor(page, dye);
    };

    // ---- the visitor's dye ----

    const newStain = (w: number, h: number): Stain => {
      const size = within(Math.round(Math.min(w, h) / 90), 4, 10, 6);
      const cols = Math.max(2, Math.ceil(w / size) + 1);
      const rows = Math.max(2, Math.ceil(h / size) + 1);
      const cells = cols * rows;
      return { cols, rows, size, data: new Float32Array(cells), spare: new Float32Array(cells), bytes: new Uint8Array(cells), version: stain.version + 1 };
    };

    const soak = (x: number, y: number, sigma: number, amount: number) => {
      const g = stain;
      const reach = 2.5 * sigma;
      const fromI = Math.max(0, Math.floor((x - reach) / g.size));
      const toI = Math.min(g.cols - 1, Math.ceil((x + reach) / g.size));
      const fromJ = Math.max(0, Math.floor((y - reach) / g.size));
      const toJ = Math.min(g.rows - 1, Math.ceil((y + reach) / g.size));
      const inv = 1 / (sigma * sigma);
      for (let j = fromJ; j <= toJ; j++) {
        const dy = (j + 0.5) * g.size - y;
        for (let i = fromI; i <= toI; i++) {
          const dx = (i + 0.5) * g.size - x;
          const cell = j * g.cols + i;
          g.data[cell] = Math.min(STAIN_MAX, g.data[cell] + amount * Math.exp(-(dx * dx + dy * dy) * inv));
        }
      }
      soaking = true;
    };

    // one step of the visitor's dye: it spreads (diffusion), dries very slowly, is rinsed out on Escape, and is washed
    // out of the cloth where the rising vat line passes
    const spread = (dt: number, dipDt: number, fed: boolean) => {
      if (!soaking) return;
      const g = stain;
      const { cols, rows, data, spare } = g;
      const k = Math.min(0.24, ((isStill() ? CALM_SPREAD : SPREAD) * dt) / (g.size * g.size));
      const keep = Math.exp(-dt / 120) * (rinse > 0 ? Math.exp(-dt * 4) : 1);
      const dipping = vat.fade < 0;
      const washing = Math.exp(-dipDt * 3.5);
      let peak = 0;
      let moved = 0;
      for (let j = 0; j < rows; j++) {
        const yc = (j + 0.5) * g.size;
        const above = (j > 0 ? j - 1 : j) * cols;
        const below = (j < rows - 1 ? j + 1 : j) * cols;
        let rowWashes = false;
        if (dipping) {
          const rowSince = vat.cycle - passAt(view.w / 2, yc, view.h, vat.cycle);
          rowWashes = rowSince > -0.3 - SWEEP * 0.12 && rowSince < WASH_UNTIL + SWEEP * 0.12;
        }
        const row = j * cols;
        for (let i = 0; i < cols; i++) {
          const here = data[row + i];
          const sides = data[row + (i > 0 ? i - 1 : i)] + data[row + (i < cols - 1 ? i + 1 : i)] + data[above + i] + data[below + i];
          let next = (here + k * (sides - 4 * here)) * keep;
          if (rowWashes) {
            const since = vat.cycle - passAt((i + 0.5) * g.size, yc, view.h, vat.cycle);
            if (since > -0.3 && since < WASH_UNTIL) next *= washing;
          }
          if (next < 0.002) next = 0;
          spare[row + i] = next;
          if (next > peak) peak = next;
          moved = Math.max(moved, Math.abs(next - here));
        }
      }
      g.data = spare;
      g.spare = data;
      const toByte = 255 / STAIN_MAX;
      for (let n = 0; n < g.bytes.length; n++) g.bytes[n] = Math.min(255, Math.round(g.data[n] * toByte));
      g.version++;
      if (peak <= 0) soaking = false;
      else if (!fed && moved < 0.0008 && rinse <= 0 && !(dipping && !isStill())) soaking = false;
    };

    const scene = (): Scene => ({
      w: view.w,
      h: view.h,
      cell: foldPx(),
      old: vat.old,
      next: vat.next,
      cycle: vat.cycle,
      fade: vat.fade,
      oldOn: vat.fade >= 0 ? vat.fade < 1 && vat.old !== vat.next : vat.cycle < SWEEP * PASS_MAX + OLD_FADE + 0.2,
      lens: [spot.x, spot.y, wetRadius(), spot.amount],
      weave: live.current.weave,
      stain,
      tones,
    });

    /** Advances the dip, the wet spot and the visitor's dye; true while anything is still on its way. */
    const advance = (dt: number, now: number): boolean => {
      const p = live.current;
      const still = isStill();
      if (still !== vat.still) {
        // reduced motion or speed 0 switched on or off: the finished cloth stays, the dip starts again or stops
        vat.still = still;
        vat.old = vat.next;
        if (still) vat.fade = 1;
        else {
          vat.next = makePattern(after(vat.old.mode), seed++);
          vat.cycle = 0;
          vat.fade = -1;
        }
      }
      let dipDt = 0;
      if (still) {
        if (vat.fade < 1) vat.fade = Math.min(1, vat.fade + dt / CALM_FADE);
        else if (vat.want !== null) {
          vat.old = vat.next;
          vat.next = makePattern(vat.want, seed++);
          vat.want = null;
          vat.fade = 0;
        }
      } else if (vat.want !== null && vat.cycle >= HOLD_START) {
        nextDip(vat.want);
        vat.want = null;
      } else {
        // a dip asked for while one is running: the running one finishes HURRY times faster first
        dipDt = dt * (vat.want === null ? p.speed : HURRY);
        vat.cycle += dipDt;
        if (vat.cycle >= CYCLE) {
          nextDip(vat.want ?? after(vat.next.mode));
          vat.want = null;
        }
      }

      // the wet spot follows the pointer (or the keyboard point) with a short lag and a capped pace
      let aim: [number, number, number, number] = [spot.x, spot.y, 0, 0.3];
      if (p.interactive && hand.over) aim = [hand.x, hand.y, 1, hand.painting ? 0.05 : LENS_LAG];
      else if (p.interactive && keyboard.active) aim = [...keyAt(), 1, 0.15];
      const [ax, ay, wantWet, lag] = aim;
      const pull = 1 - Math.exp(-dt / lag);
      let mx = (ax - spot.x) * pull;
      let my = (ay - spot.y) * pull;
      const far = Math.hypot(mx, my);
      if (far > LENS_RATE * dt) {
        mx *= (LENS_RATE * dt) / far;
        my *= (LENS_RATE * dt) / far;
      }
      spot.x += mx;
      spot.y += my;
      spot.amount += (wantWet - spot.amount) * (1 - Math.exp(-dt / 0.2));

      // the visitor's dye: a dose for the time spent and for the way travelled, laid along the way. A resting keyboard
      // point does not keep soaking, and nothing soaks while the visitor's dye is being rinsed out
      let fed = false;
      const soakingNow = (hand.over || now - clock.key < 900) && rinse <= 0;
      if (p.interactive && wantWet > 0 && spot.amount > 0.05 && soakingNow) {
        const sigma = wetRadius() * (hand.painting ? 0.42 : 0.55);
        const way = trail.on ? Math.hypot(spot.x - trail.x, spot.y - trail.y) : 0;
        const dose = ((hand.painting ? PAINT_RATE : HOVER_RATE) * dt + (hand.painting ? PAINT_PER_PX : HOVER_PER_PX) * way) * spot.amount;
        const parts = trail.on ? Math.max(1, Math.min(40, Math.ceil(way / (sigma * 0.5)))) : 1;
        for (let n = 1; n <= parts; n++) {
          const f = trail.on ? n / parts : 1;
          soak(mix(trail.x, spot.x, f), mix(trail.y, spot.y, f), sigma, dose / parts);
        }
        Object.assign(trail, { x: spot.x, y: spot.y, on: true });
        fed = true;
      } else trail.on = false;
      drops = drops.filter((d) => now - d.at < DROP_SECONDS * 1000);
      for (const d of drops) {
        soak(d.x, d.y, Math.max(20, foldPx() * 0.19), (DROP_AMOUNT * dt) / DROP_SECONDS);
        fed = true;
      }
      rinse = Math.max(0, rinse - dt);
      spread(dt, dipDt, fed);

      return (
        vat.want !== null ||
        (still && vat.fade < 1) ||
        Math.abs(wantWet - spot.amount) > 0.004 ||
        (wantWet > 0 && Math.hypot(ax - spot.x, ay - spot.y) > 0.4) ||
        soaking ||
        drops.length > 0
      );
    };

    const render = () => art?.paint(scene());

    const loop = (ms: number) => {
      clock.frame = 0;
      if (!art || !shown()) return;
      // the Canvas 2D fallback draws about 30 frames a second
      if (backend === "canvas2d" && clock.lastMs && ms - clock.lastMs < 31) {
        clock.frame = requestAnimationFrame(loop);
        return;
      }
      // a stalled or backwards timestamp never makes the cloth jump
      const dt = clock.lastMs ? Math.min(0.05, Math.max(0, (ms - clock.lastMs) / 1000)) : 1 / 60;
      clock.lastMs = ms;
      const now = performance.now();
      const busy = advance(dt, now);
      render();
      const dipping = !isStill() && live.current.speed > 0;
      if (dipping || busy || hand.over || keyboard.active || now - clock.input < 300) clock.frame = requestAnimationFrame(loop);
      else clock.lastMs = 0;
    };
    const resume = () => {
      if (!clock.frame && art && shown()) clock.frame = requestAnimationFrame(loop);
    };
    const pause = () => {
      if (clock.frame) cancelAnimationFrame(clock.frame);
      clock.frame = 0;
      clock.lastMs = 0;
    };
    const touched = () => {
      clock.input = performance.now();
      resume();
    };

    const resize = () => {
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      if (w !== view.w || h !== view.h || stain.cols < 2) {
        view.w = w;
        view.h = h;
        stain = newStain(w, h);
        soaking = false;
      }
      art?.fit(view.w, view.h, window.devicePixelRatio || 1);
    };

    // ---- the visitor ----

    /** Pointer position in the wrapper's own CSS pixels, also when the page or the preview is scaled (zoom, transform). */
    const inside = (e: PointerEvent): [number, number] => {
      const box = host.getBoundingClientRect();
      const sx = host.offsetWidth > 0 ? box.width / host.offsetWidth : 1;
      const sy = host.offsetHeight > 0 ? box.height / host.offsetHeight : sx;
      return [(e.clientX - box.left) / (sx || 1) - host.clientLeft, (e.clientY - box.top) / (sy || 1) - host.clientTop];
    };
    const freeSelection = () => {
      if (savedSelect === null) return;
      host.style.userSelect = savedSelect;
      host.style.removeProperty("-webkit-user-select");
      savedSelect = null;
    };
    const release = (lifted: boolean) => {
      if (hand.id >= 0) {
        try {
          if (host.hasPointerCapture(hand.id)) host.releasePointerCapture(hand.id);
        } catch {
          /* the pointer is already gone */
        }
        hand.id = -1;
      }
      hand.held = false;
      hand.painting = false;
      host.removeAttribute("data-painting");
      freeSelection();
      if (lifted) hand.over = false;
    };
    const canPlay = () => live.current.interactive && art !== null;
    const dropDye = (x: number, y: number) => {
      const now = performance.now();
      if (now - clock.drop < DROP_GAP_MS) return;
      clock.drop = now;
      drops = [...drops.slice(-5), { x, y, at: now }];
    };

    listen("pointermove", (e) => {
      if (!canPlay()) return;
      const [x, y] = inside(e);
      if (hand.held && !hand.moved && Math.hypot(x - hand.x0, y - hand.y0) > TAP_SLOP) hand.moved = true;
      Object.assign(hand, { x, y, over: true });
      touched();
    });
    listen("pointerdown", (e) => {
      if (!canPlay() || (e.pointerType === "mouse" && e.button !== 0)) return;
      const [x, y] = inside(e);
      Object.assign(hand, { x, y, x0: x, y0: y, over: true, held: true, moved: false, t0: performance.now(), mouse: e.pointerType === "mouse" });
      hand.painting = !keepsPress(e.target, true);
      if (hand.painting) {
        host.setAttribute("data-painting", "");
        if (hand.mouse) {
          // no text gets selected by a stroke, and a stroke that leaves the wrapper keeps painting until let go
          if (savedSelect === null) {
            savedSelect = host.style.userSelect;
            host.style.userSelect = "none";
            host.style.setProperty("-webkit-user-select", "none");
          }
          try {
            host.setPointerCapture(e.pointerId);
            hand.id = e.pointerId;
          } catch {
            /* capture is optional */
          }
        }
      }
      touched();
    });
    listen("pointerup", (e) => {
      if (!canPlay()) return;
      const tap = hand.held && !hand.moved && performance.now() - hand.t0 < TAP_MS;
      if (tap && !keepsPress(e.target, false)) dropDye(hand.x0, hand.y0);
      release(e.pointerType !== "mouse");
      touched();
    });
    listen("pointercancel", () => release(true));
    listen("pointerleave", () => {
      if (hand.id >= 0 && hand.held) return; // a captured stroke ends on pointerup
      release(true);
    });
    listen("selectstart", (e) => {
      if (savedSelect !== null) e.preventDefault();
    }, false);

    hooks.current.onFocus = (focused) => {
      let fromKeys = focused;
      if (focused) {
        try {
          fromKeys = !!document.activeElement?.matches(":focus-visible");
        } catch {
          fromKeys = true;
        }
      }
      keyboard.active = fromKeys;
      touched();
    };
    hooks.current.redip = (mode, fromProps) => {
      if (fromProps) picked = null;
      vat.want = mode ?? after(vat.next.mode);
      touched();
    };
    hooks.current.onKey = (e) => {
      if (!canPlay()) return;
      const step = KEY_STEP * (e.shiftKey ? 3 : 1);
      const [kx, ky] = keyAt();
      const arrow = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
      if (arrow) {
        keyboard.x = within(kx + arrow[0] * step, 8, view.w - 8, view.w / 2);
        keyboard.y = within(ky + arrow[1] * step, 8, view.h - 8, view.h / 2);
      } else if (e.key === "Enter" || e.key === " ") dropDye(kx, ky);
      else if (e.key.toLowerCase() === "n") hooks.current.redip?.(null, false);
      else if (e.key === "1" || e.key === "2" || e.key === "3") {
        picked = Number(e.key) - 1;
        hooks.current.redip?.(picked, false);
      } else if (e.key === "Escape") {
        rinse = 1.2;
        soaking = true;
        keyboard.x = keyboard.y = -1;
      } else return;
      e.preventDefault();
      keyboard.active = true;
      clock.key = e.key === "Escape" ? -1e9 : performance.now();
      touched();
    };

    // ---- lifecycle ----

    hooks.current.retune = () => {
      readTheme();
      if (!clock.frame) render();
      resume();
    };
    const themeChanged = () => {
      readTheme();
      if (!clock.frame) render();
    };

    const sizeWatch = new ResizeObserver(() => {
      resize();
      if (!clock.frame) render();
    });
    sizeWatch.observe(host);
    const viewWatch = new IntersectionObserver(
      (entries) => {
        view.visible = entries.some((entry) => entry.isIntersecting);
        if (shown()) resume();
        else pause();
      },
      { rootMargin: "64px" },
    );
    viewWatch.observe(host);
    const themeWatch = new MutationObserver(themeChanged);
    for (const node of [document.documentElement, document.body]) {
      if (node) themeWatch.observe(node, { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-mode"] });
    }
    const opts = { signal: stop.signal };
    document.addEventListener("visibilitychange", () => (shown() ? resume() : pause()), opts);
    darkPrefs.addEventListener("change", themeChanged, opts);
    lessMotion.addEventListener(
      "change",
      () => {
        reduced = lessMotion.matches;
        clock.lastMs = 0;
        resume();
      },
      opts,
    );

    if (backend === "webgl") {
      sheet.addEventListener(
        "webglcontextlost",
        (e) => {
          e.preventDefault(); // so the browser may hand the context back
          pause();
          art = null;
        },
        opts,
      );
      sheet.addEventListener(
        "webglcontextrestored",
        () => {
          art = clothOnGpu(sheet);
          if (!art) {
            setBackend("canvas2d");
            return;
          }
          stain.version++; // upload the visitor's dye again
          art.fit(view.w, view.h, window.devicePixelRatio || 1);
          render();
          resume();
        },
        opts,
      );
    }

    readTheme();
    resize();
    spot.x = view.w / 2;
    spot.y = view.h / 2;
    render();
    resume();

    return () => {
      pause();
      stop.abort();
      sizeWatch.disconnect();
      viewWatch.disconnect();
      themeWatch.disconnect();
      freeSelection();
      host.removeAttribute("data-painting");
      hooks.current = { onKey: null, onFocus: null, retune: null, redip: null };
      art?.drop();
      art = null;
    };
  }, [backend]);

  return (
    <div
      ref={hostRef}
      {...rest}
      className={cn(
        "relative isolate min-h-80 w-full overflow-hidden bg-background text-foreground",
        interactive && "cursor-crosshair",
        className,
      )}
      style={interactive ? { touchAction: "pan-y pinch-zoom", ...style } : style}
    >
      <canvas key={backend} ref={sheetRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 block h-full w-full" />
      {children}
      {interactive ? (
        <div className="pointer-events-none absolute right-4 bottom-3 left-4 flex justify-center">
          <button
            type="button"
            data-shibori-hint=""
            aria-describedby={describedBy}
            onKeyDown={(e) => hooks.current.onKey?.(e)}
            onFocus={() => hooks.current.onFocus?.(true)}
            onBlur={() => hooks.current.onFocus?.(false)}
            className={cn(
              "pointer-events-auto max-w-full rounded-full border border-border/70 bg-background/80 px-3 py-1 text-center font-mono text-[11px] leading-5 tracking-wide text-muted-foreground shadow-sm backdrop-blur-sm select-none",
              "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              hint ? "cursor-crosshair" : "sr-only focus-visible:not-sr-only",
            )}
          >
            {hint || "Dye the cloth"}
          </button>
          <span id={describedBy} className="sr-only">
            {keyboardHelp}
          </span>
        </div>
      ) : null}
    </div>
  );
}

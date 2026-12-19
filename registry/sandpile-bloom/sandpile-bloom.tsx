"use client";
/**
 * Sandpile Bloom Background (Dotmira catalog)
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

export type SandpileBloomProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  /**
   * Size of one cell of the sand grid in CSS pixels. On very large areas the cells grow so that the
   * grid never has more than 181 cells along its long side.
   * @default 6
   */
  cellSize?: number;
  /**
   * Empty space between neighbouring cells in CSS pixels. A cell that is spilling its sand closes the gap.
   * @default 1
   */
  gap?: number;
  /**
   * Corner rounding of each cell, from `0` (square) to `1` (round).
   * @default 0.4
   */
  roundness?: number;
  /**
   * Pace of the whole cycle (pouring, avalanches, fading): `2` is twice as fast. `0` shows one finished
   * pattern without motion, the same still frame that visitors who prefer reduced motion see.
   * @default 1
   */
  speed?: number;
  /**
   * Four colours for cells holding 0, 1, 2 and 3 grains: any CSS colour or the name of a theme
   * variable (for example `"--chart-1"`). Missing entries use the theme's foreground colour at four
   * strengths, from a faint board to nearly solid.
   */
  colors?: readonly string[];
  /**
   * Colour that softly lights up a cell while it spills sand onto its neighbours, so avalanches are visible,
   * and tints the glass around the pointer: a CSS colour or a theme variable name. Defaults to the theme's
   * foreground colour.
   */
  accent?: string;
  /**
   * The sand answers the pointer and touch: a glass follows the cursor and lifts the cells under it, moving
   * sprinkles a thin line of sand along the path (it sets off avalanches through the lace), dragging with the
   * button held or a finger draws a thick trail, holding still pours a stream, and a click or tap drops a
   * handful with a soft ring. On touch screens horizontal drags draw and vertical swipes still scroll the
   * page. With reduced motion or `speed={0}` the glass, the trail and the handfuls still work: the sand
   * settles at once and fades in, without rings.
   * @default true
   */
  interactive?: boolean;
  /**
   * Extra classes for the outer element, merged after its defaults (`relative isolate w-full min-h-80
   * overflow-hidden`): give it a height, padding or a flex or grid layout for the content.
   */
  className?: string;
  /** Your content (heading, buttons…), placed in the outer element over the sand. */
  children?: React.ReactNode;
};

type RGBA = [number, number, number, number];

type Options = {
  cellSize: number;
  gap: number;
  roundness: number;
  speed: number;
  interactive: boolean;
};

const MAX_DPR = 2;
const MAX_PIXELS = 4_000_000; // drawing buffer cap for very large screens
const MAX_CELLS = 181; // long side of the grid, in cells
const OPENING_SHARE = 0.75; // share of the first pile settled on the CPU before the first frame
const OPENING_MAX_MS = 300; // time budget for that; whatever is left topples on screen
const MAX_SOURCES = 16; // three piles of a cycle, a trail of twelve points under the pointer and its stream
const CYCLE_SOURCES = 3;
const MAX_TRAIL = 12;
// Seconds of one cycle at speed 1: sand pours, the avalanches settle, single handfuls send slow waves through the
// finished lace, the edges fade inwards
const PHASES = [10, 2.5, 6, 2.6] as const;
// How far a spilling cell leans towards the accent colour in each phase: a soft tint, never a flash. While sand
// pours most of the pile moves, so the tint is weakest there.
const GLOW = [0.06, 0.1, 0.14, 0.14] as const;
// Toppling steps per second. While sand pours: fast, so every pour settles soon after it lands and the lace rests
// crisp until the next one (the shown tones ease, so a fast avalanche reads as one soft cross-fade, not a flicker);
// a pile takes at most a third of what the steps could carry, as a pour onto a grown pile needs a step per grain and
// more. Afterwards slow, so every avalanche rolls across the lace as a visible wave.
const SPS_POUR = 2400;
const POUR_HEADROOM = 3;
const SPS_CALM = 140;
const MAX_STEPS = 40; // toppling steps per frame, at most
const STILL_STEPS = 160; // per frame after a visitor's sand lands on the still pattern: it settles at once
const POUR_EVERY = 1.6; // seconds between pours while the pile grows: a soft wave, then rest
const DROP_EVERY = 1.2; // seconds between handfuls in the third phase: under one wave per second
const DROP = 4; // grains in a handful: enough to make the cell under it spill
// Calm display: what a cell shows eases towards what it holds instead of jumping every frame, so fast toppling
// reads as a soft wave and no area flickers (well under three luminance flips per second)
const TONE_TAU = 0.22; // seconds
const STILL_TONE_TAU = 0.45;
// While the visitor plays (and a moment after), their sand topples at the pouring rate; the tones ease a little
// slower then, so single cells in those quick avalanches never blink (well under three flips a second)
const PLAY_TONE_TAU = 0.34;
const PLAY_CALM_MS = 2500;
const GLOW_TAU = 0.14;
const LIT_SECONDS = 0.5; // a spilled cell keeps its tint this long, whatever the step rate
// Pointer: sand along the path (a sprinkle of four grains every few cells while moving, so each lands as a small
// spilling cross; a dense line while dragging), the stream while pressed or resting, a handful per tap, as shares of
// the still pattern's grains where noted
const HOVER_DROP = 4;
const HOVER_SPACING = 3; // cells
const DRAG_PER_CELL = 22;
const POUR_REST = 0.008; // per second, for a moment after the pointer stops
const POUR_PRESS = 0.05; // per second while pressed
const POUR_TAP = 0.015; // once per tap
const REST_MS = 1500;
const LENS_PX = 76; // radius of the glass around the pointer, in CSS pixels
const LENS_MIX = 0.2; // tint inside the glass
const RIM_MIX = 0.52; // its thin rim: strong enough to read over the busy middle of the lace
const RING_MIX = 0.28;
const RIPPLES = 3;
const RIPPLE_LIFE = 1.3; // seconds
const RIPPLE_SPEED = 150; // CSS pixels per second
const RIPPLE_GAP_MS = 340; // at most about three rings a second
const STILL_WAKE_MS = 2600; // frames drawn after an input on the still pattern, for the fade
// Default tones: the theme's foreground at four strengths. Most of a settled pile holds three grains, so
// three is light and one is darkest: the rarer cells draw the lines of the lace over a pale field.
const STRENGTHS = [0.05, 0.78, 0.48, 0.23] as const;
// Where sand falls in each cycle, as fractions of the grid (x, y from the top-left), and how far each pile
// should reach, as a fraction of the grid's short side: one centre, two piles whose patterns meet in a seam,
// three piles, one off-centre pile. Portrait areas swap x and y.
type Layout = { reach: number; points: ReadonlyArray<readonly [number, number]> };
const LAYOUTS: readonly Layout[] = [
  { reach: 0.56, points: [[0.5, 0.5]] },
  { reach: 0.48, points: [[0.3, 0.52], [0.7, 0.48]] },
  { reach: 0.4, points: [[0.5, 0.3], [0.29, 0.69], [0.71, 0.69]] },
  { reach: 0.6, points: [[0.38, 0.42]] },
];
const DENSITY = 2.1; // grains per cell in a settled pile: a pile of radius r holds about 2.1·π·r² grains

type Grid = { gw: number; gh: number; cell: number; ox: number; oy: number };

/** Grid of square cells covering the area, centred, with an odd number of cells so there is a middle cell. */
function makeGrid(width: number, height: number, cellSize: number): Grid {
  const cell = Math.max(cellSize, Math.max(width, height) / MAX_CELLS);
  const odd = (n: number) => {
    const c = Math.max(3, Math.ceil(n - 1e-6));
    return c % 2 ? c : c + 1;
  };
  const gw = Math.min(MAX_CELLS, odd(width / cell));
  const gh = Math.min(MAX_CELLS, odd(height / cell));
  return { gw, gh, cell, ox: (width - gw * cell) / 2, oy: (height - gh * cell) / 2 };
}

type Plan = { reset: boolean; steps: number; sources: number[]; erase: number; glow: number };

type Director = {
  /** Grains of the still pattern (one pile in the centre), also the scale for pointer pouring. */
  grains: number;
  band: number;
  /** `hold`: a visitor is playing with the sand, so the cycle waits in its handful phase instead of fading. */
  advance: (dt: number, hold: boolean) => Plan;
  /**
   * Sources ([x, y, grains, …]) of the very first handful, to be settled before the first frame so the
   * page opens on a finished lace that keeps growing. Empty after the first cycle has started.
   */
  opening: () => number[];
};

/** Grains for one pile that reaches `reach` of the short side, never wider than the long side. */
function pileGrains(gw: number, gh: number, reach: number): number {
  const r = Math.min(reach * Math.min(gw, gh), 0.5 * Math.max(gw, gh));
  return Math.round(DENSITY * Math.PI * r * r);
}

/**
 * The loop of the background: which cells receive sand in a frame, how many toppling steps run, and
 * how far the fading circle has closed in. Shared by the WebGL and the canvas renderers.
 */
function createDirector(gw: number, gh: number): Director {
  const fadeFrom = 0.5 * Math.hypot(gw, gh) + 1;
  const band = Math.max(4, 0.22 * fadeFrom);
  let cycle = 0;
  let phase = 0;
  let time = 0;
  let fresh = true;
  let stepCarry = 0;
  let dropClock = 0;
  let pourClock = 0;
  let pre = 0.3;
  let each = 0; // grains per pile this cycle
  let points: Array<[number, number]> = [];
  let carry: number[] = [];

  const begin = () => {
    const layout = LAYOUTS[cycle % LAYOUTS.length];
    const portrait = gh > gw * 1.15;
    points = layout.points.map(([fx, fy]) => {
      const [u, v] = portrait ? [fy, fx] : [fx, fy];
      return [Math.round(u * (gw - 1)), Math.round(v * (gh - 1))];
    });
    carry = points.map(() => 0);
    each = pileGrains(gw, gh, layout.reach);
    // Every pile topples in parallel, so the step rate follows one pile. What the pour phase cannot take at the calm
    // rate is settled before the first frame (first cycle) or poured at once at the start and blooms out of its point.
    const pourable = (SPS_POUR * PHASES[0]) / POUR_HEADROOM;
    const share = 1 - pourable / each;
    pre = cycle === 0 ? Math.min(0.9, Math.max(OPENING_SHARE, share)) : Math.min(0.85, Math.max(0.1, share));
    dropClock = 0;
    pourClock = POUR_EVERY; // the first pour goes at once
  };

  return {
    grains: pileGrains(gw, gh, LAYOUTS[0].reach),
    opening() {
      if (cycle !== 0 || !fresh) return [];
      begin();
      fresh = false; // the field is filled by the caller: no reset, no handful poured at once
      return points.flatMap(([x, y]) => [x, y, Math.round(each * pre)]);
    },
    band,
    advance(dt, hold) {
      const plan: Plan = { reset: false, steps: 0, sources: [], erase: Infinity, glow: 1 };
      if (fresh) {
        fresh = false;
        begin();
        plan.reset = true;
        // The first handful is poured at once (one entry per pile, so every pile gets the same grains)
        carry = points.map(() => each * pre);
      }
      if (!(hold && phase === 2)) time += dt;
      while (time >= PHASES[phase]) {
        time -= PHASES[phase];
        phase += 1;
        if (phase === PHASES.length) {
          phase = 0;
          time = 0;
          cycle += 1;
          fresh = true;
          break;
        }
      }
      plan.glow = GLOW[phase];
      if (phase === 0) {
        // Sand gathers continuously and lands in pours, each settling before the next
        const rate = fresh ? 0 : (each * (1 - pre)) / PHASES[0];
        pourClock += dt;
        const pour = pourClock >= POUR_EVERY;
        if (pour) pourClock %= POUR_EVERY;
        points.forEach(([x, y], i) => {
          carry[i] += rate * dt;
          if (!pour) return;
          const amount = Math.floor(carry[i]);
          carry[i] -= amount;
          if (amount > 0) plan.sources.push(x, y, amount);
        });
      }
      if (phase === 2) {
        dropClock += dt;
        if (dropClock >= DROP_EVERY) {
          dropClock -= DROP_EVERY;
          for (const [x, y] of points) plan.sources.push(x, y, DROP);
        }
      }
      if (phase === 3) {
        const u = Math.min(1, time / PHASES[3]);
        plan.erase = (fadeFrom + band) * (1 - u * u * (3 - 2 * u));
      }
      if (fresh) plan.erase = 0; // the cycle is over: the last frame clears the field
      stepCarry += (phase <= 1 ? SPS_POUR : SPS_CALM) * dt;
      const steps = Math.floor(stepCarry);
      stepCarry -= steps;
      plan.steps += Math.min(steps, MAX_STEPS);
      return plan;
    },
  };
}

type Sandpile = {
  heights: Int32Array;
  activity: Uint8Array;
  pending: () => number;
  clear: () => void;
  add: (x: number, y: number, amount: number) => void;
  step: () => number;
  erase: (radius: number) => void;
  load: (heights: Int32Array) => void;
};

/**
 * Abelian sandpile on the CPU with the same synchronous rule as the shader: every cell holding four or
 * more grains gives a quarter of them (rounded down) to each neighbour; sand leaving the grid is lost.
 * Only cells that can change are visited.
 */
function createSandpile(gw: number, gh: number): Sandpile {
  const n = gw * gh;
  const heights = new Int32Array(n);
  const activity = new Uint8Array(n);
  const mark = new Int32Array(n);
  const topI = new Int32Array(n);
  const topQ = new Int32Array(n);
  let cur = new Int32Array(n);
  let next = new Int32Array(n);
  let curLen = 0;
  let stamp = 1;

  return {
    heights,
    activity,
    pending: () => curLen,
    clear() {
      heights.fill(0);
      activity.fill(0);
      curLen = 0;
      stamp += 1;
    },
    add(x, y, amount) {
      if (x < 0 || y < 0 || x >= gw || y >= gh || amount <= 0) return;
      const i = y * gw + x;
      heights[i] = Math.min(heights[i] + amount, 65535);
      if (mark[i] !== stamp) {
        mark[i] = stamp;
        cur[curLen++] = i;
      }
    },
    step() {
      let m = 0;
      for (let k = 0; k < curLen; k++) {
        const i = cur[k];
        const v = heights[i];
        if (v >= 4) {
          heights[i] = v & 3;
          topI[m] = i;
          topQ[m] = v >> 2;
          activity[i] = 255;
          m++;
        }
      }
      stamp += 1;
      let len = 0;
      for (let k = 0; k < m; k++) {
        const i = topI[k];
        const q = topQ[k];
        const x = i % gw;
        if (x > 0) {
          heights[i - 1] += q;
          if (mark[i - 1] !== stamp) { mark[i - 1] = stamp; next[len++] = i - 1; }
        }
        if (x < gw - 1) {
          heights[i + 1] += q;
          if (mark[i + 1] !== stamp) { mark[i + 1] = stamp; next[len++] = i + 1; }
        }
        if (i >= gw) {
          heights[i - gw] += q;
          if (mark[i - gw] !== stamp) { mark[i - gw] = stamp; next[len++] = i - gw; }
        }
        if (i + gw < n) {
          heights[i + gw] += q;
          if (mark[i + gw] !== stamp) { mark[i + gw] = stamp; next[len++] = i + gw; }
        }
        if (mark[i] !== stamp) { mark[i] = stamp; next[len++] = i; }
      }
      const swap = cur;
      cur = next;
      next = swap;
      curLen = len;
      return m;
    },
    erase(radius) {
      if (radius <= 0) {
        heights.fill(0);
        activity.fill(0);
        return;
      }
      const r2 = radius * radius;
      for (let y = 0; y < gh; y++) {
        const dy = y + 0.5 - gh / 2;
        for (let x = 0; x < gw; x++) {
          const dx = x + 0.5 - gw / 2;
          if (dx * dx + dy * dy > r2) {
            heights[y * gw + x] = 0;
            activity[y * gw + x] = 0;
          }
        }
      }
    },
    load(source) {
      heights.set(source);
      activity.fill(0);
      curLen = 0;
      stamp += 1;
    },
  };
}

type View = {
  width: number;
  height: number;
  grid: Grid;
  dpr: number;
  gap: number;
  roundness: number;
  tones: RGBA[];
  accent: RGBA;
  fade: [number, number]; // radius and band of the fading circle, in cells
  glow: number; // how far spilling cells lean towards the accent, 0-1
  /** Share of the way each cell's shown tone moves towards its sand this frame: 0 keeps it, 1 snaps to it. */
  smooth: number;
  glowSmooth: number;
  /** Glass around the pointer: x, y and radius in cells, strength 0-1. */
  lens: [number, number, number, number];
  /** RIPPLES rings, each x, y, radius in cells and strength 0-1. */
  ripples: number[];
};

type Engine = {
  setGrid: (gw: number, gh: number) => void;
  clear: () => void;
  run: (steps: number, sources: number[], erase: number, decay: number) => void;
  load: (heights: Int32Array) => void;
  draw: (view: View) => void;
  dispose: () => void;
};

const VERTEX = `
IN_ATTR vec2 aCorner;
void main() { gl_Position = vec4(aCorner, 0.0, 1.0); }
`;

// A cell's height is stored in red (low byte) and green (high byte) of an RGBA8 texture; blue is how
// recently it spilled. Pouring sand is its own pass, so the toppling pass reads only five texels.
const INJECT = `
uniform sampler2D uState;
uniform vec2 uGrid;
uniform vec3 uSrc[${MAX_SOURCES}];

void main() {
  vec2 c = floor(gl_FragCoord.xy);
  vec4 s = TEX(uState, (c + 0.5) / uGrid);
  float h = floor(s.r * 255.0 + 0.5) + 256.0 * floor(s.g * 255.0 + 0.5);
  for (int i = 0; i < ${MAX_SOURCES}; i++) {
    if (c.x == uSrc[i].x && c.y == uSrc[i].y) h += uSrc[i].z;
  }
  h = min(h, 65535.0);
  float hi = floor(h / 256.0);
  FRAG_COLOR = vec4((h - 256.0 * hi) / 255.0, hi / 255.0, s.b, 1.0);
}
`;

// One toppling step for every cell at once: a cell holding four or more grains gives a quarter of them
// (rounded down) to each neighbour; sand leaving the grid is lost. Outside the fading circle cells are emptied.
const STEP = `
uniform sampler2D uState;
uniform vec2 uGrid;
uniform float uDecay;
uniform vec3 uErase;

float spill(vec2 c) {
  if (c.x < 0.0 || c.y < 0.0 || c.x >= uGrid.x || c.y >= uGrid.y) return 0.0;
  vec4 s = TEX(uState, (c + 0.5) / uGrid);
  return floor((floor(s.r * 255.0 + 0.5) + 256.0 * floor(s.g * 255.0 + 0.5)) / 4.0);
}

void main() {
  vec2 c = floor(gl_FragCoord.xy);
  vec4 s = TEX(uState, (c + 0.5) / uGrid);
  float h = floor(s.r * 255.0 + 0.5) + 256.0 * floor(s.g * 255.0 + 0.5);
  float q = floor(h / 4.0);
  float n = h - 4.0 * q + spill(c + vec2(1.0, 0.0)) + spill(c - vec2(1.0, 0.0))
          + spill(c + vec2(0.0, 1.0)) + spill(c - vec2(0.0, 1.0));
  float lit = q > 0.0 ? 255.0 : max(floor(s.b * 255.0 + 0.5) - uDecay, 0.0);
  if (length(c + 0.5 - uErase.xy) > uErase.z) {
    n = 0.0;
    lit = 0.0;
  }
  n = min(n, 65535.0);
  float hi = floor(n / 256.0);
  FRAG_COLOR = vec4((n - 256.0 * hi) / 255.0, hi / 255.0, lit / 255.0, 1.0);
}
`;

// What each cell shows, eased once per frame towards what it holds: red, green and blue are the weights of the
// tones for 1, 2 and 3 grains (the rest is the empty board), alpha is the accent tint of a recent spill. Every
// channel moves a share of the way and at least one level, so it always arrives and never jumps.
const SMOOTH = `
uniform sampler2D uState;
uniform sampler2D uShown;
uniform vec2 uGrid;
uniform vec2 uRate;

void main() {
  vec2 uv = (floor(gl_FragCoord.xy) + 0.5) / uGrid;
  vec4 s = TEX(uState, uv);
  vec4 d = TEX(uShown, uv);
  float h = floor(s.r * 255.0 + 0.5) + 256.0 * floor(s.g * 255.0 + 0.5);
  float lit = s.b * s.b * (3.0 - 2.0 * s.b);
  vec4 target = vec4(
    h > 0.5 && h < 1.5 ? 1.0 : 0.0,
    h > 1.5 && h < 2.5 ? 1.0 : 0.0,
    h > 2.5 ? 1.0 : 0.0,
    lit
  );
  vec4 delta = target - d;
  vec4 rate = vec4(uRate.x, uRate.x, uRate.x, uRate.y);
  vec4 move = min(abs(delta), max(abs(delta) * rate, vec4(1.0 / 255.0)));
  FRAG_COLOR = clamp(d + sign(delta) * move, 0.0, 1.0);
}
`;

// Draws every cell as a rounded square in the blend of tones it shows; a recent spill leans towards the accent
// and closes the gap, the fading circle returns cells to the board, and the glass around the pointer and the
// rings of taps lift the cells under them.
const RENDER = `
uniform sampler2D uShown;
uniform vec2 uGrid;
uniform vec2 uRes;
uniform vec2 uOrigin;
uniform float uCell;
uniform float uGapPx;
uniform float uRound;
uniform vec4 uTone0;
uniform vec4 uTone1;
uniform vec4 uTone2;
uniform vec4 uTone3;
uniform vec4 uAccent;
uniform vec2 uFade;
uniform float uGlow;
uniform vec4 uLens;
uniform vec4 uRipple[${RIPPLES}];

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) - uOrigin;
  vec2 cell = floor(p / uCell);
  if (cell.x < 0.0 || cell.y < 0.0 || cell.x >= uGrid.x || cell.y >= uGrid.y) {
    FRAG_COLOR = vec4(0.0);
    return;
  }
  vec2 cc = cell + 0.5;
  vec4 w = TEX(uShown, cc / uGrid);
  float w0 = max(0.0, 1.0 - w.r - w.g - w.b);
  vec4 col = uTone0 * w0 + uTone1 * w.r + uTone2 * w.g + uTone3 * w.b;
  float glow = w.a * uGlow;
  col = mix(col, uAccent, glow);
  float keep = 1.0 - smoothstep(uFade.x - uFade.y, uFade.x, length(cc - 0.5 * uGrid));
  col = mix(uTone0, col, keep);
  glow *= keep;
  float dl = length(cc - uLens.xy);
  float lens = uLens.w * (1.0 - smoothstep(0.3 * uLens.z, uLens.z, dl));
  float rim = (dl - uLens.z) / 0.9;
  rim = uLens.w * exp(-rim * rim);
  float ring = 0.0;
  for (int i = 0; i < ${RIPPLES}; i++) {
    float off = (length(cc - uRipple[i].xy) - uRipple[i].z) / 1.8;
    ring = max(ring, uRipple[i].w * exp(-off * off));
  }
  col = mix(col, uAccent, max(${LENS_MIX.toFixed(2)} * lens, max(${RIM_MIX.toFixed(2)} * rim, ${RING_MIX.toFixed(2)} * ring)));
  float close = max(glow, max(0.75 * lens, max(rim, ring)));
  vec2 local = p - cc * uCell;
  float hs = max(0.5, 0.5 * uCell - 0.5 * uGapPx * (1.0 - close));
  float r = hs * uRound;
  vec2 k = abs(local) - vec2(hs - r);
  float sdf = length(max(k, 0.0)) + min(max(k.x, k.y), 0.0) - r;
  FRAG_COLOR = col * (1.0 - smoothstep(-0.6, 0.6, sdf));
}
`;

/**
 * The shaders above are written once; this header adapts them to GLSL ES 3.00 (WebGL2) or 1.00 (WebGL1)
 * through the IN_ATTR, TEX and FRAG_COLOR macros.
 */
function glslHeader(webgl2: boolean, stage: "vertex" | "fragment"): string {
  const lines: string[] = webgl2 ? ["#version 300 es"] : [];
  if (stage === "vertex") {
    lines.push(webgl2 ? "#define IN_ATTR in" : "#define IN_ATTR attribute");
  } else if (webgl2) {
    lines.push("precision highp float;", "#define TEX texture", "#define FRAG_COLOR outColor", "out vec4 outColor;");
  } else {
    lines.push("precision highp float;", "#define TEX texture2D", "#define FRAG_COLOR gl_FragColor");
  }
  return lines.join("\n") + "\n";
}

/** Vertex stage + one fragment body → a linked program, or null after any compile or link error (nothing leaks). */
function makeProgram(gl: WebGLRenderingContext, webgl2: boolean, fragmentBody: string): WebGLProgram | null {
  const stages: WebGLShader[] = [];
  const addStage = (kind: number, text: string) => {
    const unit = gl.createShader(kind);
    if (!unit) return false;
    stages.push(unit);
    gl.shaderSource(unit, text);
    gl.compileShader(unit);
    return Boolean(gl.getShaderParameter(unit, gl.COMPILE_STATUS));
  };
  let program: WebGLProgram | null = null;
  if (
    addStage(gl.VERTEX_SHADER, glslHeader(webgl2, "vertex") + VERTEX) &&
    addStage(gl.FRAGMENT_SHADER, glslHeader(webgl2, "fragment") + fragmentBody)
  ) {
    program = gl.createProgram();
  }
  if (program) {
    for (const unit of stages) gl.attachShader(program, unit);
    gl.bindAttribLocation(program, 0, "aCorner");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      program = null;
    }
  }
  for (const unit of stages) gl.deleteShader(unit); // a linked program keeps what it needs
  return program;
}

/** The first context the browser gives: WebGL2, then WebGL1 under both of its names. */
function openGl(canvas: HTMLCanvasElement): { gl: WebGLRenderingContext; webgl2: boolean } | null {
  const settings: WebGLContextAttributes = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false };
  for (const kind of ["webgl2", "webgl", "experimental-webgl"] as const) {
    let found: RenderingContext | null = null;
    try {
      found = canvas.getContext(kind, settings);
    } catch {
      found = null;
    }
    if (found) return { gl: found as WebGLRenderingContext, webgl2: kind === "webgl2" };
  }
  return null;
}

const premultiplied = (c: RGBA): RGBA => [c[0] * c[3], c[1] * c[3], c[2] * c[3], c[3]];

/**
 * WebGL2 (or WebGL1) engine: the sandpile lives in two RGBA8 textures that take turns as source and
 * target of the toppling shader, and what the cells show in two more that ease towards it frame by frame.
 * Returns null when WebGL, high float precision or render-to-texture is missing.
 */
function createGlEngine(canvas: HTMLCanvasElement): Engine | null {
  const opened = openGl(canvas);
  if (!opened) return null;
  const { gl: ctx, webgl2 } = opened;
  const precision = ctx.getShaderPrecisionFormat(ctx.FRAGMENT_SHADER, ctx.HIGH_FLOAT);
  // heights up to 65535 must stay exact integers inside the shaders
  if (!precision || precision.precision < 20) return null;

  const programs = [INJECT, STEP, SMOOTH, RENDER].map((body) => makeProgram(ctx, webgl2, body));
  if (programs.some((program) => !program)) {
    for (const program of programs) if (program) ctx.deleteProgram(program);
    return null;
  }
  const [injectProgram, stepProgram, smoothProgram, renderProgram] = programs as WebGLProgram[];

  // Every pass draws one oversized triangle that covers the viewport
  const buffer = ctx.createBuffer();
  ctx.bindBuffer(ctx.ARRAY_BUFFER, buffer);
  ctx.bufferData(ctx.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), ctx.STATIC_DRAW);
  ctx.enableVertexAttribArray(0);
  ctx.vertexAttribPointer(0, 2, ctx.FLOAT, false, 0, 0);

  // uniform name → location; array uniforms are addressed by their first element
  const arrays = new Set(["uSrc", "uRipple"]);
  const locate = (program: WebGLProgram, names: string) =>
    Object.fromEntries(
      names.split(" ").map((name) => [name, ctx.getUniformLocation(program, arrays.has(name) ? `${name}[0]` : name)]),
    ) as Record<string, WebGLUniformLocation | null>;
  const iu = locate(injectProgram, "uState uGrid uSrc");
  const su = locate(stepProgram, "uState uGrid uDecay uErase");
  const mu = locate(smoothProgram, "uState uShown uGrid uRate");
  const ru = locate(
    renderProgram,
    "uShown uGrid uRes uOrigin uCell uGapPx uRound uTone0 uTone1 uTone2 uTone3 uAccent uFade uGlow uLens uRipple",
  );

  // 0-1: the sand (ping-pong), 2-3: what the cells show (ping-pong)
  const textures: WebGLTexture[] = [];
  const framebuffers: WebGLFramebuffer[] = [];
  let current = 0;
  let shown = 0;
  let gw = 1;
  let gh = 1;
  const sources = new Float32Array(MAX_SOURCES * 3);

  const release = () => {
    for (const t of textures) ctx.deleteTexture(t);
    for (const f of framebuffers) ctx.deleteFramebuffer(f);
    textures.length = 0;
    framebuffers.length = 0;
  };
  const clearTargets = (from: number, to: number) => {
    ctx.clearColor(0, 0, 0, 0);
    for (let i = from; i < to && i < framebuffers.length; i++) {
      ctx.bindFramebuffer(ctx.FRAMEBUFFER, framebuffers[i]);
      ctx.clear(ctx.COLOR_BUFFER_BIT);
    }
    ctx.bindFramebuffer(ctx.FRAMEBUFFER, null);
  };
  const ready = () => !ctx.isContextLost() && textures.length === 4;

  const engine: Engine = {
    setGrid(w, h) {
      if (ctx.isContextLost()) return;
      release();
      gw = w;
      gh = h;
      let complete = true;
      for (let i = 0; i < 4; i++) {
        const texture = ctx.createTexture()!;
        ctx.bindTexture(ctx.TEXTURE_2D, texture);
        ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_MIN_FILTER, ctx.NEAREST);
        ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_MAG_FILTER, ctx.NEAREST);
        ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_WRAP_S, ctx.CLAMP_TO_EDGE);
        ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_WRAP_T, ctx.CLAMP_TO_EDGE);
        ctx.texImage2D(ctx.TEXTURE_2D, 0, ctx.RGBA, gw, gh, 0, ctx.RGBA, ctx.UNSIGNED_BYTE, null);
        const fb = ctx.createFramebuffer()!;
        ctx.bindFramebuffer(ctx.FRAMEBUFFER, fb);
        ctx.framebufferTexture2D(ctx.FRAMEBUFFER, ctx.COLOR_ATTACHMENT0, ctx.TEXTURE_2D, texture, 0);
        complete = complete && ctx.checkFramebufferStatus(ctx.FRAMEBUFFER) === ctx.FRAMEBUFFER_COMPLETE;
        textures.push(texture);
        framebuffers.push(fb);
      }
      ctx.bindFramebuffer(ctx.FRAMEBUFFER, null);
      current = 0;
      shown = 0;
      clearTargets(0, 4);
      if (!complete) throw new Error("sandpile-bloom: render to texture is not supported");
    },
    clear() {
      if (ctx.isContextLost()) return;
      clearTargets(0, 2); // only the sand: what the cells show eases out on its own
    },
    run(steps, list, erase, decay) {
      if (!ready()) return;
      // One pass draws the state from one texture into the other, which becomes the current one
      const pass = () => {
        ctx.bindFramebuffer(ctx.FRAMEBUFFER, framebuffers[1 - current]);
        ctx.bindTexture(ctx.TEXTURE_2D, textures[current]);
        ctx.drawArrays(ctx.TRIANGLES, 0, 3);
        current = 1 - current;
      };
      ctx.viewport(0, 0, gw, gh);
      ctx.activeTexture(ctx.TEXTURE0);
      if (list.length >= 3) {
        sources.fill(-1);
        for (let i = 0; i < Math.min(MAX_SOURCES, Math.floor(list.length / 3)) * 3; i++) sources[i] = list[i];
        ctx.useProgram(injectProgram);
        ctx.uniform1i(iu.uState, 0);
        ctx.uniform2f(iu.uGrid, gw, gh);
        ctx.uniform3fv(iu.uSrc, sources);
        pass();
      }
      if (steps > 0) {
        ctx.useProgram(stepProgram);
        ctx.uniform1i(su.uState, 0);
        ctx.uniform2f(su.uGrid, gw, gh);
        ctx.uniform1f(su.uDecay, decay);
        // A radius of 0 or less clears every cell, the middle one too
        ctx.uniform3f(su.uErase, gw / 2, gh / 2, Number.isFinite(erase) ? (erase > 0 ? erase : -1) : 1e6);
        for (let s = 0; s < steps; s++) pass();
      }
      ctx.bindFramebuffer(ctx.FRAMEBUFFER, null);
    },
    load(heights) {
      if (!ready()) return;
      const data = new Uint8Array(gw * gh * 4);
      for (let i = 0; i < gw * gh; i++) {
        const v = Math.min(heights[i], 65535);
        data[i * 4] = v & 255;
        data[i * 4 + 1] = v >> 8;
        data[i * 4 + 3] = 255;
      }
      ctx.activeTexture(ctx.TEXTURE0);
      ctx.bindTexture(ctx.TEXTURE_2D, textures[current]);
      ctx.texImage2D(ctx.TEXTURE_2D, 0, ctx.RGBA, gw, gh, 0, ctx.RGBA, ctx.UNSIGNED_BYTE, data);
    },
    draw(v) {
      if (!ready()) return;
      const { grid, dpr } = v;
      if (v.smooth > 0 || v.glowSmooth > 0) {
        ctx.bindFramebuffer(ctx.FRAMEBUFFER, framebuffers[3 - shown]);
        ctx.viewport(0, 0, gw, gh);
        ctx.useProgram(smoothProgram);
        ctx.activeTexture(ctx.TEXTURE1);
        ctx.bindTexture(ctx.TEXTURE_2D, textures[2 + shown]);
        ctx.activeTexture(ctx.TEXTURE0);
        ctx.bindTexture(ctx.TEXTURE_2D, textures[current]);
        ctx.uniform1i(mu.uState, 0);
        ctx.uniform1i(mu.uShown, 1);
        ctx.uniform2f(mu.uGrid, gw, gh);
        ctx.uniform2f(mu.uRate, Math.min(1, v.smooth), Math.min(1, v.glowSmooth));
        ctx.drawArrays(ctx.TRIANGLES, 0, 3);
        shown = 1 - shown;
        // the next pass may write the texture just read: leave nothing of it bound
        ctx.activeTexture(ctx.TEXTURE1);
        ctx.bindTexture(ctx.TEXTURE_2D, null);
      }
      ctx.bindFramebuffer(ctx.FRAMEBUFFER, null);
      ctx.viewport(0, 0, v.width, v.height);
      ctx.clearColor(0, 0, 0, 0);
      ctx.clear(ctx.COLOR_BUFFER_BIT);
      ctx.useProgram(renderProgram);
      ctx.activeTexture(ctx.TEXTURE0);
      ctx.bindTexture(ctx.TEXTURE_2D, textures[2 + shown]);
      ctx.uniform1i(ru.uShown, 0);
      ctx.uniform2f(ru.uGrid, gw, gh);
      ctx.uniform2f(ru.uRes, v.width, v.height);
      ctx.uniform2f(ru.uOrigin, grid.ox * dpr, grid.oy * dpr);
      ctx.uniform1f(ru.uCell, grid.cell * dpr);
      ctx.uniform1f(ru.uGapPx, v.gap * dpr);
      ctx.uniform1f(ru.uRound, v.roundness);
      ctx.uniform4fv(ru.uTone0, premultiplied(v.tones[0]));
      ctx.uniform4fv(ru.uTone1, premultiplied(v.tones[1]));
      ctx.uniform4fv(ru.uTone2, premultiplied(v.tones[2]));
      ctx.uniform4fv(ru.uTone3, premultiplied(v.tones[3]));
      ctx.uniform4fv(ru.uAccent, premultiplied(v.accent));
      ctx.uniform2f(ru.uFade, Number.isFinite(v.fade[0]) ? v.fade[0] : 1e6, v.fade[1]);
      ctx.uniform1f(ru.uGlow, v.glow);
      ctx.uniform4fv(ru.uLens, v.lens);
      ctx.uniform4fv(ru.uRipple, v.ripples);
      ctx.drawArrays(ctx.TRIANGLES, 0, 3);
    },
    dispose() {
      if (!ctx.isContextLost()) {
        release();
        ctx.deleteBuffer(buffer);
        for (const program of [injectProgram, stepProgram, smoothProgram, renderProgram]) ctx.deleteProgram(program);
      }
    },
  };
  return engine;
}

const mixRgba = (a: RGBA, b: RGBA, t: number): RGBA => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
  a[3] + (b[3] - a[3]) * t,
];
const cssRgba = (c: RGBA) =>
  `rgba(${Math.round(c[0] * 255)}, ${Math.round(c[1] * 255)}, ${Math.round(c[2] * 255)}, ${c[3].toFixed(3)})`;

const LIFT_STEP = 0.11; // accent share of one lift level of the canvas sprites
const LIFT_LEVELS = 6;
const FADE_LEVELS = 6;
const BLEND_LEVELS = 7;
const easeStep = (edge0: number, edge1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

/**
 * Canvas 2D engine for browsers without WebGL: the same sandpile on the CPU, cells drawn from
 * pre-rendered rounded squares and cross-faded between tones, and only the cells whose look changed are repainted.
 */
function createCanvasEngine(canvas: HTMLCanvasElement): Engine | null {
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext("2d");
  } catch {
    ctx = null;
  }
  if (!ctx) return null;
  const g = ctx;
  let pile = createSandpile(1, 1);
  let gw = 1;
  let gh = 1;
  let shown = new Uint16Array(1).fill(65535);
  let from = new Uint8Array(1);
  let to = new Uint8Array(1);
  let blend = new Float32Array(1).fill(1);
  let tint = new Float32Array(1);
  let lastSteps = 0;
  let lastDecay = 255;
  let spriteKey = "";
  let sprites: HTMLCanvasElement[] = [];
  let spriteSize = 1;

  const buildSprites = (v: View, size: number) => {
    sprites = [];
    spriteSize = size;
    for (let tone = 0; tone < 4; tone++) {
      for (let level = 0; level < LIFT_LEVELS; level++) {
        const sprite = document.createElement("canvas");
        sprite.width = sprite.height = size;
        const s = sprite.getContext("2d");
        if (s) {
          const close = level / (LIFT_LEVELS - 1);
          const hs = Math.max(0.5, 0.5 * size - 0.5 * v.gap * v.dpr * (1 - close));
          const r = hs * v.roundness;
          s.fillStyle = cssRgba(mixRgba(v.tones[tone], v.accent, level * LIFT_STEP));
          s.beginPath();
          const x = size / 2 - hs;
          if (typeof s.roundRect === "function") s.roundRect(x, x, hs * 2, hs * 2, r);
          else s.rect(x, x, hs * 2, hs * 2);
          s.fill();
        }
        sprites.push(sprite);
      }
    }
  };

  return {
    setGrid(w, h) {
      gw = w;
      gh = h;
      pile = createSandpile(gw, gh);
      shown = new Uint16Array(gw * gh).fill(65535);
      from = new Uint8Array(gw * gh);
      to = new Uint8Array(gw * gh);
      blend = new Float32Array(gw * gh).fill(1);
      tint = new Float32Array(gw * gh);
      spriteKey = "";
    },
    clear() {
      pile.clear();
    },
    run(steps, list, erase, decay) {
      for (let i = 0; i + 2 < list.length; i += 3) pile.add(list[i], list[i + 1], list[i + 2]);
      for (let s = 0; s < steps; s++) {
        if (!pile.step() && !pile.pending()) break;
      }
      if (Number.isFinite(erase)) pile.erase(erase);
      lastSteps += steps;
      lastDecay = decay;
    },
    load(heights) {
      pile.load(heights);
      lastSteps = 0;
    },
    draw(v) {
      const { grid, dpr } = v;
      const cell = grid.cell * dpr;
      const size = Math.ceil(cell) + 1;
      const key = [v.width, v.height, size, v.gap, v.roundness, dpr, ...v.tones.flat(), ...v.accent].join(",");
      if (key !== spriteKey) {
        spriteKey = key;
        buildSprites(v, size);
        shown.fill(65535);
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, v.width, v.height);
      }
      const ox = grid.ox * dpr;
      const oy = grid.oy * dpr;
      const decay = Math.min(255, lastSteps * lastDecay);
      const rate = Math.min(1, v.smooth);
      const glowRate = Math.min(1, v.glowSmooth);
      const [radius, band] = v.fade;
      const fading = Number.isFinite(radius);
      const [lx, ly, lr, ls] = v.lens;
      const rings = v.ripples;
      const { heights, activity } = pile;
      const base = sprites[0];
      for (let y = 0; y < gh; y++) {
        const top = Math.round(oy + y * cell);
        const bottom = Math.round(oy + (y + 1) * cell);
        if (bottom <= 0 || top >= v.height) continue;
        const cy = y + 0.5;
        const dy = cy - gh / 2;
        for (let x = 0; x < gw; x++) {
          const i = y * gw + x;
          const cx = x + 0.5;
          // ease the shown tone towards the sand: a cross-fade between the previous and the new tone
          const tone = Math.min(heights[i], 3);
          if (tone !== to[i]) {
            if (tone === from[i]) {
              from[i] = to[i];
              blend[i] = 1 - blend[i];
            } else if (blend[i] >= 0.5) {
              from[i] = to[i];
              blend[i] = 0;
            }
            to[i] = tone;
          }
          if (rate >= 1) blend[i] = 1;
          else if (rate > 0 && blend[i] < 1) {
            const b = blend[i] + (1 - blend[i]) * rate + 0.004;
            blend[i] = b >= 0.985 ? 1 : b;
          }
          if (blend[i] === 1) from[i] = to[i];
          const lit = activity[i];
          const f = lit / 255;
          if (glowRate > 0) tint[i] += ((lit ? f * f * (3 - 2 * f) : 0) - tint[i]) * glowRate;
          if (lit) activity[i] = lit > decay ? lit - decay : 0;
          let keep = FADE_LEVELS;
          if (fading) {
            const d = Math.sqrt((cx - gw / 2) ** 2 + dy * dy);
            keep = Math.round(easeStep(0, 1, (radius - d) / band) * FADE_LEVELS);
          }
          let lift = tint[i] * v.glow * (keep / FADE_LEVELS);
          if (ls > 0.001) {
            const d = Math.hypot(cx - lx, cy - ly);
            if (d < lr) lift = Math.max(lift, LENS_MIX * ls * (1 - easeStep(0.3 * lr, lr, d)));
            const rim = (d - lr) / 0.9;
            if (rim * rim < 9) lift = Math.max(lift, RIM_MIX * ls * Math.exp(-rim * rim));
          }
          for (let k = 0; k + 3 < rings.length; k += 4) {
            if (rings[k + 3] <= 0) continue;
            const off = (Math.hypot(cx - rings[k], cy - rings[k + 1]) - rings[k + 2]) / 1.8;
            if (off * off < 9) lift = Math.max(lift, RING_MIX * rings[k + 3] * Math.exp(-off * off));
          }
          const level = Math.min(LIFT_LEVELS - 1, Math.round(lift / LIFT_STEP));
          const step = blend[i] >= 1 ? BLEND_LEVELS : Math.min(BLEND_LEVELS - 1, Math.floor(blend[i] * BLEND_LEVELS));
          const code = from[i] | (to[i] << 2) | (step << 4) | (level << 7) | (keep << 9);
          if (shown[i] === code) continue;
          shown[i] = code;
          const left = Math.round(ox + x * cell);
          const right = Math.round(ox + (x + 1) * cell);
          const sx = (left + right) / 2 - spriteSize / 2;
          const sy = (top + bottom) / 2 - spriteSize / 2;
          g.clearRect(left, top, right - left, bottom - top);
          g.globalAlpha = 1;
          g.drawImage(base, sx, sy);
          const k = level ? 1 : keep / FADE_LEVELS;
          const p = step / BLEND_LEVELS;
          if (k && p < 1 && (from[i] || level)) {
            g.globalAlpha = k * (1 - p);
            g.drawImage(sprites[from[i] * LIFT_LEVELS + level], sx, sy);
          }
          if (k && p > 0 && (to[i] || level)) {
            g.globalAlpha = k * p;
            g.drawImage(sprites[to[i] * LIFT_LEVELS + level], sx, sy);
          }
        }
      }
      g.globalAlpha = 1;
      lastSteps = 0;
    },
    dispose() {
      sprites = [];
    },
  };
}

// A bare shadcn (Tailwind v3) token: "222.2 84% 4.9%", optionally with "/ alpha"
const BARE_HSL = /^-?[\d.]+(?:deg)?\s+[\d.]+%\s+[\d.]+%(?:\s*\/\s*[\d.]+%?)?$/;

/**
 * Colour reader: the browser parses the value (any syntax it supports, including oklch() and color-mix()),
 * a 1×1 canvas hands back the sRGB numbers. Accepts a CSS colour, a theme variable name ("--chart-1") or
 * var(--chart-1); returns null for an empty, unknown or fully transparent value.
 */
function colorReader(): (style: CSSStyleDeclaration, value: string | undefined) => RGBA | null {
  const pixel = document.createElement("canvas");
  pixel.width = 1;
  pixel.height = 1;
  const pen = pixel.getContext("2d", { willReadFrequently: true });
  const canParse = (text: string) =>
    typeof CSS === "undefined" || typeof CSS.supports !== "function" || CSS.supports("color", text);
  return (style, value) => {
    let text = (value ?? "").trim();
    const named = /^var\(\s*(--[\w-]+)\s*(?:,[^)]*)?\)$/.exec(text)?.[1] ?? (text.startsWith("--") ? text : "");
    if (named) text = style.getPropertyValue(named).trim();
    if (BARE_HSL.test(text)) text = `hsl(${text})`;
    if (!pen || !text || !canParse(text)) return null;
    pen.clearRect(0, 0, 1, 1);
    pen.fillStyle = text;
    pen.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data;
    return a ? [r / 255, g / 255, b / 255, a / 255] : null;
  };
}

/** True when a press lands on text or a control: there the browser keeps selecting and clicking as usual. */
function onText(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest("a,button,input,select,textarea,label,[contenteditable],[role=button],h1,h2,h3,h4,h5,h6,p,li,dt,dd,blockquote,pre,code")) {
    return true;
  }
  return Array.from(target.childNodes).some((n) => n.nodeType === 3 && (n.textContent ?? "").trim() !== "");
}

function clampNumber(value: number, min: number, max: number, fallback: number): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

/**
 * Background grown from the abelian sandpile rule: sand falls onto one, two or three points, any cell
 * holding four grains spills one onto each neighbour, and avalanches build a symmetric lace of triangles.
 * Cell tones show the grains each cell holds and ease from one to the next, so the motion stays calm;
 * spilling cells take a soft tint. The pattern grows, rests while single handfuls send slow waves through it,
 * fades from the edges inwards and grows again from new points. The visitor plays with the sand: a glass
 * follows the pointer, moving sprinkles a line of sand, dragging draws a trail, a click or tap drops a handful.
 * WebGL with a canvas 2D fallback; renders `children` on top.
 */
export function SandpileBloom({
  cellSize = 6,
  gap = 1,
  roundness = 0.4,
  speed = 1,
  colors,
  accent,
  interactive = true,
  className,
  style,
  children,
  ...rest
}: SandpileBloomProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = React.useState(false);

  const safeCell = clampNumber(cellSize, 2, 64, 6);
  const opts: Options = {
    cellSize: safeCell,
    gap: clampNumber(gap, 0, safeCell * 0.6, Math.min(1, safeCell * 0.6)),
    roundness: clampNumber(roundness, 0, 1, 0.4),
    speed: clampNumber(speed, 0, 10, 1),
    interactive,
  };
  const optsRef = React.useRef(opts);
  const colorsRef = React.useRef({ colors, accent });
  const colorKey = JSON.stringify([colors ?? null, accent ?? null]);
  const redrawRef = React.useRef<((colorsChanged: boolean) => void) | null>(null);
  const lastColorKey = React.useRef(colorKey);

  React.useEffect(() => {
    optsRef.current = opts;
    colorsRef.current = { colors, accent };
    const changed = lastColorKey.current !== colorKey;
    lastColorKey.current = colorKey;
    redrawRef.current?.(changed);
  });

  React.useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;

    let engine: Engine | null = fallback ? createCanvasEngine(canvas) : createGlEngine(canvas);
    if (!engine) {
      if (!fallback) setFallback(true);
      return;
    }

    const colorOf = colorReader();

    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const schemeQuery = window.matchMedia("(prefers-color-scheme: dark)");
    let reduced = reduceQuery.matches;
    let still = false;
    let visible = true;
    let raf = 0;
    let last = 0;
    let cssW = 0;
    let cssH = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let grid: Grid = makeGrid(1, 1, optsRef.current.cellSize);
    let director = createDirector(grid.gw, grid.gh);
    let erase = Infinity;
    let glow: number = GLOW[0];
    let tones: RGBA[] = STRENGTHS.map((s) => [0.1, 0.1, 0.1, s] as RGBA);
    let accentColor: RGBA = [0.1, 0.1, 0.1, 1];
    let stillTimer = 0;
    let gridTimer = 0;
    let wakeUntil = 0; // the still pattern draws frames until then, after an input
    let pouredAt = -1e9; // when the visitor last added sand to the still pattern
    // Pointer in CSS pixels of the canvas; `sx`, `sy`: where the last frame's trail ended, in cells
    // `walk`: cells travelled since the last drop of the trail
    const pointer = { x: 0, y: 0, inside: false, pressed: false, moved: -1e9, burst: 0, carry: 0, sx: 0, sy: 0, sampled: false, walk: 0 };
    let playedAt = -1e9;
    // A mouse press that starts off the text draws sand, so it must not select the copy it drags across
    let noSelect = false;
    const keepSelect = { user: "", webkit: "" };
    const lens = { x: 0, y: 0, s: 0 };
    const ripples: Array<{ x: number; y: number; born: number }> = [];
    let lastRipple = -1e9;

    // Cell tones: the props when given, otherwise the theme's foreground (or the text colour) at four strengths
    const readColors = () => {
      const style = getComputedStyle(root);
      const ink: RGBA = colorOf(style, "--foreground") ?? colorOf(style, style.color) ?? [0.1, 0.1, 0.1, 1];
      const chosen = colorsRef.current;
      tones = STRENGTHS.map((strength, k) => colorOf(style, chosen.colors?.[k]) ?? [ink[0], ink[1], ink[2], ink[3] * strength]);
      accentColor = colorOf(style, chosen.accent) ?? ink;
    };

    // The canvas fills the padding box: clientWidth/Height exclude borders and ignore CSS transforms
    const measure = () => {
      cssW = root.clientWidth;
      cssH = root.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const area = cssW * cssH * dpr * dpr;
      if (area > MAX_PIXELS) dpr *= Math.sqrt(MAX_PIXELS / area);
      width = Math.max(1, Math.round(cssW * dpr));
      height = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
    };

    // `smooth`/`glowSmooth`: how far the shown cells move towards their sand in this draw (0: not at all, 1: snap)
    const render = (smooth = 0, glowSmooth = 0) => {
      if (!engine) return;
      const now = performance.now();
      const ringData: number[] = [];
      for (let k = 0; k < RIPPLES; k++) {
        const ring = ripples[k];
        if (!ring) {
          ringData.push(0, 0, 0, 0);
          continue;
        }
        const age = (now - ring.born) / 1000;
        const u = Math.min(1, age / RIPPLE_LIFE);
        ringData.push(ring.x, ring.y, (age * RIPPLE_SPEED) / grid.cell, (1 - u) * (1 - u) * Math.min(1, age * 8));
      }
      engine.draw({
        width,
        height,
        grid,
        dpr,
        gap: optsRef.current.gap,
        roundness: optsRef.current.roundness,
        tones,
        accent: accentColor,
        fade: [erase, director.band],
        glow: still ? 0 : glow,
        smooth,
        glowSmooth,
        lens: [lens.x, lens.y, LENS_PX / grid.cell, lens.s],
        ripples: ringData,
      });
    };

    // Piles settled on the CPU in slices of about 10 ms, so a large one never blocks the page: the still frame
    // (reduced motion or speed 0, one finished pile in the centre) and the opening handful of the animation.
    let opening = false;
    const cancelStill = () => {
      if (stillTimer) window.clearTimeout(stillTimer);
      stillTimer = 0;
      opening = false;
    };
    const settleInSlices = (pile: Sandpile, budgetMs: number, done: () => void) => {
      const began = performance.now();
      const slice = () => {
        stillTimer = 0;
        const from = performance.now();
        while (pile.pending() && performance.now() - from < 10) {
          for (let k = 0; k < 32 && pile.pending(); k++) pile.step();
        }
        if (pile.pending() && performance.now() - began < budgetMs) stillTimer = window.setTimeout(slice, 0);
        else done();
      };
      slice();
    };
    // `snap`: show the finished pattern at once (a fresh grid); otherwise it cross-fades in over a moment
    const startStill = (snap: boolean) => {
      cancelStill();
      erase = Infinity;
      engine?.clear();
      const pile = createSandpile(grid.gw, grid.gh);
      pile.add((grid.gw - 1) / 2, (grid.gh - 1) / 2, director.grains);
      settleInSlices(pile, Infinity, () => {
        engine?.load(pile.heights);
        if (snap) render(1, 1);
        else {
          wake();
          render();
        }
      });
    };
    const startOpening = () => {
      cancelStill();
      const handful = director.opening();
      if (!handful.length) return;
      opening = true;
      engine?.clear();
      const pile = createSandpile(grid.gw, grid.gh);
      for (let k = 0; k + 2 < handful.length; k += 3) pile.add(handful[k], handful[k + 1], handful[k + 2]);
      settleInSlices(pile, OPENING_MAX_MS, () => {
        opening = false;
        engine?.load(pile.heights); // anything still unsettled keeps toppling on screen
        render();
        update(); // the lace blooms in over the first frames
      });
    };

    const wantStill = () => reduced || optsRef.current.speed === 0;

    // New grid (first layout, a resize that changes the cell count, another cellSize): start over
    const restart = () => {
      if (!engine) return;
      grid = makeGrid(cssW, cssH, optsRef.current.cellSize);
      try {
        engine.setGrid(grid.gw, grid.gh);
      } catch {
        engine.dispose();
        engine = null;
        stop();
        if (!fallback) setFallback(true);
        return;
      }
      director = createDirector(grid.gw, grid.gh);
      erase = Infinity;
      pointer.carry = 0;
      pointer.burst = 0;
      pointer.sampled = false;
      ripples.length = 0;
      still = wantStill();
      if (still) startStill(true);
      else startOpening();
    };

    const gridFor = () => makeGrid(cssW, cssH, optsRef.current.cellSize);
    const sameGrid = () => {
      const next = gridFor();
      return next.gw === grid.gw && next.gh === grid.gh && Math.abs(next.cell - grid.cell) < 1e-6;
    };
    // Same cell count, new size: only the centring offset moves
    const realign = () => {
      const next = gridFor();
      grid = { ...grid, ox: next.ox, oy: next.oy };
    };

    const playing = (now: number) =>
      optsRef.current.interactive && pointer.inside && (pointer.pressed || now - pointer.moved < REST_MS);

    // Sand the pointer adds this frame ([x, y, grains, …]): a line along the path since the last frame (thin while
    // moving, thick while dragging), a stream where it is, and the handful of a tap
    const pointerSources = (dt: number, animated: boolean): number[] => {
      if (!optsRef.current.interactive || !pointer.inside) {
        pointer.carry = 0;
        pointer.burst = 0;
        pointer.sampled = false;
        pointer.walk = 0;
        return [];
      }
      const out: number[] = [];
      const onGrid = (x: number, y: number) => x >= 0 && y >= 0 && x < grid.gw && y < grid.gh;
      const cx = (pointer.x - grid.ox) / grid.cell;
      const cy = (pointer.y - grid.oy) / grid.cell;
      const fromX = pointer.sampled ? pointer.sx : cx;
      const fromY = pointer.sampled ? pointer.sy : cy;
      pointer.sx = cx;
      pointer.sy = cy;
      pointer.sampled = true;
      const trail = pointer.pressed || animated;
      const dist = Math.hypot(cx - fromX, cy - fromY);
      if (trail && dist > 0) {
        let spacing = pointer.pressed ? 1 : HOVER_SPACING;
        let grains = pointer.pressed ? DRAG_PER_CELL : HOVER_DROP;
        // a fast stroke spreads at most MAX_TRAIL drops over its length, with the same sand per cell
        const drops = Math.floor((pointer.walk + dist) / spacing);
        if (drops > MAX_TRAIL) {
          grains = Math.round((grains * (pointer.walk + dist)) / spacing / MAX_TRAIL);
          spacing = (pointer.walk + dist) / MAX_TRAIL;
        }
        for (let t = spacing - pointer.walk; t <= dist + 1e-6; t += spacing) {
          const x = Math.floor(fromX + ((cx - fromX) * t) / dist);
          const y = Math.floor(fromY + ((cy - fromY) * t) / dist);
          if (onGrid(x, y)) out.push(x, y, grains);
          if (out.length >= MAX_TRAIL * 3) break;
        }
        pointer.walk = (pointer.walk + dist) % spacing;
      }
      const resting = animated && performance.now() - pointer.moved < REST_MS;
      const rate = pointer.pressed ? POUR_PRESS : resting ? POUR_REST : 0;
      pointer.carry += rate * director.grains * dt + pointer.burst;
      pointer.burst = 0;
      const grains = Math.min(Math.floor(pointer.carry), 20000);
      pointer.carry -= grains;
      const x = Math.floor(cx);
      const y = Math.floor(cy);
      if (grains > 0 && onGrid(x, y)) out.push(x, y, grains);
      return out;
    };

    const tick = (ms: number) => {
      raf = 0;
      if (!engine) return;
      const now = ms / 1000;
      const dt = last ? Math.min(now - last, 0.05) : 1 / 60;
      last = now;
      const o = optsRef.current;
      const clock = performance.now();
      let steps: number;
      let decay = 255;
      let sources: number[];
      if (!still) {
        const plan = director.advance(dt * o.speed, playing(clock));
        if (plan.reset) engine.clear();
        erase = plan.erase;
        glow = plan.glow;
        sources = plan.sources.slice(0, CYCLE_SOURCES * 3);
        const own = erase > 0 ? pointerSources(dt, true) : [];
        sources.push(...own);
        steps = plan.steps;
        // the visitor's sand topples at the pouring rate in every phase, so it never piles into a blob
        if (own.length || pointer.pressed) steps = Math.max(steps, Math.min(MAX_STEPS, Math.round(SPS_POUR * dt)));
        if (steps > 0) decay = Math.max(1, Math.ceil((255 * dt) / (steps * LIT_SECONDS)));
      } else {
        sources = pointerSources(dt, false);
        if (sources.length) pouredAt = clock;
        steps = clock - pouredAt < 1200 ? STILL_STEPS : 0;
      }
      engine.run(steps, sources, erase, decay);

      // The glass follows the pointer closely and fades in and out; rings live a little over a second
      const target = o.interactive && pointer.inside ? 1 : 0;
      const px = (pointer.x - grid.ox) / grid.cell;
      const py = (pointer.y - grid.oy) / grid.cell;
      if (lens.s < 0.01) {
        lens.x = px;
        lens.y = py;
      } else {
        const follow = 1 - Math.exp(-dt / 0.05);
        lens.x += (px - lens.x) * follow;
        lens.y += (py - lens.y) * follow;
      }
      lens.s += (target - lens.s) * (1 - Math.exp(-dt / (target > lens.s ? 0.12 : 0.35)));
      if (lens.s < 0.003) lens.s = 0;
      while (ripples.length && clock - ripples[0].born > RIPPLE_LIFE * 1000) ripples.shift();

      if (playing(clock)) playedAt = clock;
      const tau = still ? STILL_TONE_TAU : clock - playedAt < PLAY_CALM_MS ? PLAY_TONE_TAU : TONE_TAU;
      render(1 - Math.exp(-dt / tau), 1 - Math.exp(-dt / GLOW_TAU));
      schedule();
    };

    const running = () =>
      !opening && visible && !document.hidden && (!still || performance.now() < wakeUntil || ripples.length > 0);

    function schedule() {
      if (!raf && running()) raf = requestAnimationFrame(tick);
    }

    function stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    }

    const update = () => {
      if (running()) schedule();
      else {
        stop();
        render();
      }
    };

    // The still pattern draws frames for a moment after an input, so new sand settles and fades in
    function wake() {
      wakeUntil = performance.now() + STILL_WAKE_MS;
      schedule();
    }

    const switchMode = () => {
      const next = wantStill();
      if (next === still) return;
      still = next;
      stop();
      ripples.length = 0;
      if (still) {
        pointer.pressed = false;
        startStill(false);
      } else {
        director = createDirector(grid.gw, grid.gh);
        erase = Infinity;
        startOpening();
      }
    };

    // Prop change: new grid, new mode or new colours, then draw at once
    redrawRef.current = (colorsChanged) => {
      if (colorsChanged) readColors();
      if (!sameGrid()) restart();
      else switchMode();
      if (!raf) render();
      update();
    };

    // Every listener below is registered with this signal; one abort() in the cleanup removes them all
    const listeners = new AbortController();
    const { signal } = listeners;

    // Pointer and touch, heard on the wrapper so the content above the canvas does not block them. The position is
    // kept in the canvas's CSS pixels, also when an ancestor scales the element (CSS zoom or a transform).
    const track = (e: PointerEvent) => {
      const box = root.getBoundingClientRect();
      const zoom = root.offsetWidth > 0 ? box.width / root.offsetWidth : 1;
      pointer.x = (e.clientX - box.left) / zoom - root.clientLeft;
      pointer.y = (e.clientY - box.top) / zoom - root.clientTop;
      pointer.inside = true;
      pointer.moved = performance.now();
      wake();
    };
    const plays = () => optsRef.current.interactive && !opening;
    const allowSelect = () => {
      if (!noSelect) return;
      noSelect = false;
      root.style.userSelect = keepSelect.user;
      root.style.setProperty("-webkit-user-select", keepSelect.webkit);
    };
    const release = (e: PointerEvent) => {
      pointer.pressed = false;
      allowSelect();
      if (e.type !== "pointerup" || e.pointerType !== "mouse") {
        pointer.inside = false;
        pointer.sampled = false;
      }
      wake(); // the glass fades out
    };
    const quiet = { passive: true, signal };
    root.addEventListener("pointermove", (e) => plays() && track(e), quiet);
    root.addEventListener(
      "pointerdown",
      (e) => {
        if (!plays()) return;
        if (e.pointerType === "mouse" && e.button !== 0) return;
        track(e);
        pointer.pressed = true;
        if (e.pointerType === "mouse" && !onText(e.target) && !noSelect) {
          noSelect = true;
          keepSelect.user = root.style.userSelect;
          keepSelect.webkit = root.style.getPropertyValue("-webkit-user-select");
          root.style.userSelect = "none";
          root.style.setProperty("-webkit-user-select", "none");
        }
        pointer.burst += POUR_TAP * director.grains;
        const now = performance.now();
        if (!still && now - lastRipple > RIPPLE_GAP_MS) {
          lastRipple = now;
          ripples.push({ x: (pointer.x - grid.ox) / grid.cell, y: (pointer.y - grid.oy) / grid.cell, born: now });
          if (ripples.length > RIPPLES) ripples.shift();
        }
      },
      quiet,
    );
    for (const type of ["pointerup", "pointercancel", "pointerleave"] as const) {
      root.addEventListener(type, release, quiet);
    }
    root.addEventListener("selectstart", (e) => noSelect && e.preventDefault(), { signal });

    // Size: the same cell count only re-centres; a new count restarts once a resize has settled (140 ms)
    const sizeWatch = new ResizeObserver(() => {
      measure();
      const changed = !sameGrid();
      realign();
      if (!raf) render();
      if (!changed) return;
      if (gridTimer) window.clearTimeout(gridTimer);
      gridTimer = window.setTimeout(() => {
        gridTimer = 0;
        restart();
        render();
        update();
      }, 140);
    });
    sizeWatch.observe(root);

    // Off screen (with a 64 px margin) the loop sleeps
    const screenWatch = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        update();
      },
      { rootMargin: "64px" },
    );
    screenWatch.observe(root);

    // Theme: class, style or data attributes of <html> and <body>, and the system colour scheme
    const recolor = () => {
      readColors();
      if (!raf) render();
    };
    const themeWatch = new MutationObserver(recolor);
    for (const node of [document.documentElement, document.body]) {
      if (node) themeWatch.observe(node, { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-mode"] });
    }
    schemeQuery.addEventListener("change", recolor, { signal });
    reduceQuery.addEventListener(
      "change",
      () => {
        reduced = reduceQuery.matches;
        switchMode();
        update();
      },
      { signal },
    );
    document.addEventListener("visibilitychange", update, { signal });

    // WebGL context lost (GPU reset, too many contexts): pause; restored: a new engine and a fresh start
    canvas.addEventListener(
      "webglcontextlost",
      (e) => {
        e.preventDefault();
        stop();
        cancelStill();
      },
      { signal },
    );
    canvas.addEventListener(
      "webglcontextrestored",
      () => {
        engine = createGlEngine(canvas);
        if (!engine) {
          setFallback(true);
          return;
        }
        restart();
        render();
        update();
      },
      { signal },
    );

    readColors();
    measure();
    restart();
    render();
    update();

    return () => {
      listeners.abort();
      allowSelect();
      stop();
      cancelStill();
      if (gridTimer) window.clearTimeout(gridTimer);
      redrawRef.current = null;
      sizeWatch.disconnect();
      screenWatch.disconnect();
      themeWatch.disconnect();
      engine?.dispose();
      engine = null;
    };
  }, [fallback]);

  return (
    <div
      ref={rootRef}
      className={cn("relative isolate min-h-80 w-full overflow-hidden bg-background text-foreground", className)}
      // Horizontal drags draw with sand on touch screens; vertical swipes still scroll the page
      style={interactive ? { cursor: "crosshair", touchAction: "pan-y pinch-zoom", WebkitTapHighlightColor: "transparent", ...style } : style}
      {...rest}
    >
      <canvas
        key={fallback ? "canvas-2d" : "webgl"}
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 block size-full"
      />
      {children}
    </div>
  );
}

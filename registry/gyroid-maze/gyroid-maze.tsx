"use client";
/**
 * Gyroid Maze Background (Dotmira catalog)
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

export type GyroidMazeProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "color"> & {
  /**
   * Tint of the first network of channels: a CSS colour (`#2a7f8f`, `oklch(0.6 0.1 200)`) or a theme variable name
   * such as `--primary` or `--chart-1`. Defaults to the theme's `--primary`.
   */
  color?: string;
  /**
   * Tint of the second network, the one on the other side of the surface. Same formats as `color`. Defaults to the
   * theme's `--muted-foreground`.
   */
  secondColor?: string;
  /**
   * Width of one period of the surface in CSS pixels: smaller makes a denser maze. It shrinks a little on phones.
   * @default 170
   */
  cellSize?: number;
  /**
   * Thickness of the walls, from `0.1` (thin ridges, wide channels) to `0.7` (thick walls, narrow channels).
   * @default 0.32
   */
  wall?: number;
  /**
   * Strength of the fine contour lines on the channel floors, from `0` (none) to `1`.
   * @default 0.6
   */
  contours?: number;
  /**
   * Pace of the drifting cut, the slow turn of the plane and the gliding light: `0` stops them (the visitor still
   * bends, moves and inks the maze), `2` is twice as fast.
   * @default 1
   */
  speed?: number;
  /**
   * The visitor plays with the maze: the pointer bends the cut under it and carries a lamp, dragging moves the cut
   * deeper or back (and tilts it with a mouse), a click or tap pours ink into the channel under it; arrow keys work
   * from the hint button. Also works with reduced motion.
   * @default true
   */
  interactive?: boolean;
  /**
   * Short line at the bottom edge telling the visitor how to play; it is also the keyboard entry point. An empty
   * string hides it until it gets keyboard focus.
   * @default "Move to bend the maze · drag to cut deeper · tap to pour ink"
   */
  hint?: string;
  /**
   * Keyboard instructions read by screen readers for the hint button.
   * @default "Left and Right arrows move the cut deeper or back, Up and Down tilt it, Shift takes bigger steps, Enter or Space pours ink just above the hint, Escape returns to the slow drift."
   */
  keyboardHelp?: string;
  /** Classes for the wrapper (`relative w-full min-h-80` by default); set height and layout here. */
  className?: string;
  /** Content drawn above the maze. */
  children?: React.ReactNode;
};

type Vec3 = [number, number, number];

/** Colours of the maze, in sRGB from 0 to 1. */
type Tones = {
  floorA: Vec3;
  floorB: Vec3;
  wall: Vec3;
  lit: Vec3;
  shade: Vec3;
  inkA: Vec3;
  inkB: Vec3;
  line: Vec3;
  /** how much the lamp brightens the floor (only on dark pages) */
  glow: number;
};

/**
 * One picture of the maze: where the cutting plane lies in the gyroid's space and everything that bends or colours it.
 * Lengths on screen are CSS pixels of the wrapper (y down); lengths in the surface's space are "world" units, where one
 * period of the gyroid is 2π.
 */
type Cut = {
  w: number;
  h: number;
  /** world units per CSS pixel */
  scale: number;
  /** half thickness of a wall, world units */
  half: number;
  /** the plane: two directions along the screen, its normal, and the point under the centre of the screen */
  u: Vec3;
  v: Vec3;
  n: Vec3;
  o: Vec3;
  /** lens: x, y, radius (CSS px), how far it pushes the cut along the normal (world) */
  lens: [number, number, number, number];
  /** lamp at the pointer: x, y, strength 0–1 */
  lamp: [number, number, number];
  /** direction towards the low sun on screen (unit vector) */
  sun: [number, number];
  /** depth ripple of the ink rings, world units at full strength (0 with reduced motion) */
  ripple: number;
  lines: number;
  /** ink rings: x, y, radius, strength per slot (strength 0 = empty) */
  waves: Float32Array;
  /** which network each ring inks: 1 or -1 */
  sides: Float32Array;
  tones: Tones;
};

/** Draws the maze into the canvas: WebGL, or Canvas 2D on a coarser grid. */
type Painter = {
  /** Size in CSS pixels and the device pixel ratio. */
  fit(cssW: number, cssH: number, dpr: number): void;
  paint(cut: Cut): void;
  drop(): void;
};

const WAVES = 6; // ink rings at once
const WAVE_SECONDS = 2.4; // a ring spreads and fades in this time
const WAVE_GAP_MS = 500; // at most two rings a second: no fast pulsing of colour (WCAG 2.3.1)
const RIPPLE = 0.42; // a passing ring lifts the cut this far (world units)
const DRIFT = 0.13; // the cut moves through the surface this fast (world units a second; a period takes ~48 s)
const BASE_TILT = 0.64; // the plane is oblique to the surface's axes, so the section never looks like a plain grid
const BASE_YAW = 0.41;
const BASE_TURN = 0.22;
const ORIGIN: Vec3 = [0.7, 1.9, 0.35];
const PUSH = 1.3; // how far the lens pushes the cut under the pointer (a fifth of a period)
const THIN = 0.32; // under the pointer the walls get this much thinner, so the channels open up around it
const GHOST_PUSH = 0.62; // the slow wandering lens of the self-running loop is gentler
const GHOST_WAIT_MS = 1600; // the wandering lens comes back this long after the visitor's last input
const SCRUB_PER_PX = 0.0105; // a horizontal drag of 100 px moves the cut by about a sixth of a period
const TILT_PER_PX = 0.0004; // the plane turns about the centre: far edges move ~18 times further than this angle
const TILT_MAX = 0.14;
const SCRUB_RATE = 0.9; // the cut follows a drag no faster than this (world units a second): a wall passes a point at most ~1.5 times a second
const TILT_RATE = 0.07; // radians a second (about a world unit a second at the far edges)
const LENS_RATE = 900; // the lens follows the pointer no faster than this (CSS px a second)
const LENS_LAG = 0.14; // and with this time constant: a pointer shaken 3 times a second moves it a third as far
const TAP_SLOP = 8;
const TAP_MS = 450;
const GL_DPR_MAX = 2;
const GL_PIXELS_MAX = 2_200_000;
const CPU_CELL = 5; // CSS pixels per cell of the Canvas 2D fallback
const CPU_CELLS_MAX = 220;
const TAU = Math.PI * 2;

const VERTEX_SHADER = `
attribute vec2 aSpot;
varying vec2 vUv;
void main() {
  vUv = aSpot * 0.5 + 0.5;
  gl_Position = vec4(aSpot, 0.0, 1.0);
}
`;

// The section. The gyroid sin x cos y + sin y cos z + sin z cos x = 0 is thickened into a wall of constant thickness
// (distance |f| / |grad f| in its own space) and cut by the plane; the wall is drawn as a rounded ridge lit by a low
// sun and by the lamp at the pointer, the two sides of the surface are the floors of two separate networks of
// channels. Contour lines of f run along the floors, walls cast short shadows away from the light, ink rings tint the
// network they were poured into.
const MAZE_SHADER = `
varying vec2 vUv;
uniform vec2 uSize;
uniform float uScale;
uniform float uHalf;
uniform float uDpr;
uniform vec3 uU;
uniform vec3 uV;
uniform vec3 uN;
uniform vec3 uO;
uniform vec4 uLens;
uniform vec3 uLamp;
uniform vec2 uSun;
uniform float uRipple;
uniform float uLines;
uniform float uGlow;
uniform vec4 uWave[${WAVES}];
uniform float uSide[${WAVES}];
uniform vec3 uFloorA;
uniform vec3 uFloorB;
uniform vec3 uWallTone;
uniform vec3 uLit;
uniform vec3 uShade;
uniform vec3 uInkA;
uniform vec3 uInkB;
uniform vec3 uLine;

float gyroid(vec3 q) {
  return dot(sin(q), cos(q.yzx));
}

vec3 gyroidSlope(vec3 q) {
  vec3 s = sin(q);
  vec3 c = cos(q);
  return c * c.yzx - s.zxy * s;
}

// how far the cut is pushed along its normal at p: the lens under the pointer and the rings of ink
float lift(vec2 p, out vec2 bend) {
  vec2 d = p - uLens.xy;
  float k = 1.0 / (uLens.z * uLens.z);
  float bulge = uLens.w * exp(-dot(d, d) * k);
  bend = -2.0 * k * bulge * d;
  float rings = 0.0;
  for (int i = 0; i < ${WAVES}; i++) {
    vec4 wv = uWave[i];
    if (wv.w <= 0.0) continue;
    float e = (length(p - wv.xy) - wv.z) / 52.0;
    rings += wv.w * exp(-e * e);
  }
  return bulge + uRipple * rings;
}

vec3 onPlane(vec2 p, float depth) {
  vec2 c = (p - 0.5 * uSize) * uScale;
  return uO + uU * c.x + uV * c.y + uN * depth;
}

// half thickness of the wall at p: thinner under the pointer
float wallHalf(vec2 p) {
  vec2 d = p - uLens.xy;
  return uHalf * (1.0 - ${THIN} * uLamp.z * exp(-dot(d, d) / (uLens.z * uLens.z)));
}

float solidAt(vec2 p) {
  vec2 bend;
  vec3 q = onPlane(p, lift(p, bend));
  float w = abs(gyroid(q)) / max(length(gyroidSlope(q)), 0.05);
  float h = wallHalf(p);
  return 1.0 - smoothstep(h * 0.8, h * 1.15, w);
}

void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uSize;
  vec2 bend;
  vec3 q = onPlane(p, lift(p, bend));
  float f = gyroid(q);
  vec3 g = gyroidSlope(q);
  float gLen = max(length(g), 0.05);
  // change of f per CSS pixel along the screen, the lens bend included
  vec2 gs = vec2(dot(g, uU), dot(g, uV)) * uScale + dot(g, uN) * bend;
  float side = f >= 0.0 ? 1.0 : -1.0;
  float w = abs(f) / gLen;
  vec2 dw = side * gs / gLen;

  // the wall is a rounded ridge: height 1 - t^2 across it, its own height in CSS pixels
  float wallW = wallHalf(p);
  float tall = 1.6 * uHalf / uScale;
  float t = min(w / wallW, 1.0);
  vec3 nrm = normalize(vec3(2.0 * tall * t / wallW * dw, 1.0));

  vec3 sun = normalize(vec3(uSun * 0.92, 0.36));
  vec2 toLamp = uLamp.xy - p;
  float lampW = uLamp.z * (1.0 - smoothstep(uLens.z * 0.2, uLens.z * 2.8, length(toLamp)));
  vec3 lamp = normalize(vec3(toLamp, uLens.z * 0.32));
  vec3 L = normalize(mix(sun, lamp, lampW));

  float facing = (dot(nrm, L) - L.z) * (1.0 + 0.6 * lampW);
  vec3 wallCol = facing > 0.0 ? mix(uWallTone, uLit, min(1.0, facing * 1.6)) : mix(uWallTone, uShade, min(1.0, -facing * 1.6));
  float spec = pow(max(dot(reflect(-L, nrm), vec3(0.0, 0.0, 1.0)), 0.0), 18.0);
  wallCol = mix(wallCol, uLit, spec * (0.18 + 0.3 * lampW));

  vec3 floorCol = side > 0.0 ? uFloorA : uFloorB;
  float ink = 0.0;
  for (int i = 0; i < ${WAVES}; i++) {
    vec4 wv = uWave[i];
    if (wv.w <= 0.0 || uSide[i] * side <= 0.0) continue;
    float r = length(p - wv.xy);
    float e = (r - wv.z) / 64.0;
    ink += wv.w * (0.6 * exp(-e * e) + 0.45 * (1.0 - smoothstep(wv.z * 0.7, wv.z + 24.0, r)));
  }
  // the lamp is a pool of the network's own colour under the pointer, then the ink rings
  floorCol = mix(floorCol, side > 0.0 ? uInkA : uInkB, min(0.3 * lampW + ink, 1.0));

  // contour lines of f every 0.5, faded where they would crowd
  float gap = 0.5 / max(length(gs), 1e-5);
  float off = abs(fract(f * 2.0 + 0.5) - 0.5) * gap * uDpr;
  float line = (1.0 - smoothstep(0.35, 1.25, off)) * smoothstep(6.0, 14.0, gap) * uLines;
  floorCol = mix(floorCol, uLine, 0.5 * line);

  // the foot of a wall is darker, and walls between a point and the light shade it
  float foot = 1.0 - smoothstep(wallW, wallW * 2.4, w);
  vec2 toward = L.xy / max(length(L.xy), 1e-4);
  float reach = tall * min(length(L.xy) / max(L.z, 0.15), 3.2);
  float shadowed = max(solidAt(p + toward * reach * 0.45), solidAt(p + toward * reach * 0.9));
  floorCol = mix(floorCol, uShade, min(1.0, 0.24 * foot + 0.32 * shadowed));
  floorCol += (uLit - floorCol) * uGlow * lampW;

  float edge = clamp((wallW - w) / max(length(dw) / uDpr, 1e-4) + 0.5, 0.0, 1.0);
  vec3 col = mix(floorCol, wallCol, edge);
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  col += (grain - 0.5) / 255.0;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

const ease = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function within(value: number, min: number, max: number, fallback: number): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

/** Moves `now` towards `goal` by a share of the gap, but no faster than `most` in this step. */
function glide(now: number, goal: number, share: number, most: number): number {
  const step = (goal - now) * share;
  return now + Math.max(-most, Math.min(most, step));
}

/** The plane's axes: R = Rz(c) · Ry(b) · Rx(a) applied to x, y and z. */
function orient(a: number, b: number, c: number): [Vec3, Vec3, Vec3] {
  const [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)];
  return [
    [cc * cb, sc * cb, -sb],
    [cc * sb * sa - sc * ca, sc * sb * sa + cc * ca, cb * sa],
    [cc * sb * ca + sc * sa, sc * sb * ca - cc * sa, cb * ca],
  ];
}

const gyroidAt = (x: number, y: number, z: number) =>
  Math.sin(x) * Math.cos(y) + Math.sin(y) * Math.cos(z) + Math.sin(z) * Math.cos(x);

/** How far the cut is pushed at a point (same formula as `lift` in the shader); `bend` gets its gradient. */
function liftAt(cut: Cut, x: number, y: number, bend?: [number, number]): number {
  const [lx, ly, lr, lp] = cut.lens;
  const k = 1 / (lr * lr);
  const dx = x - lx;
  const dy = y - ly;
  const bulge = lp * Math.exp(-(dx * dx + dy * dy) * k);
  if (bend) {
    bend[0] = -2 * k * bulge * dx;
    bend[1] = -2 * k * bulge * dy;
  }
  let rings = 0;
  for (let i = 0; i < WAVES; i++) {
    const s = cut.waves[i * 4 + 3];
    if (s <= 0) continue;
    const e = (Math.hypot(x - cut.waves[i * 4], y - cut.waves[i * 4 + 1]) - cut.waves[i * 4 + 2]) / 52;
    rings += s * Math.exp(-e * e);
  }
  return bulge + cut.ripple * rings;
}

/** The point of the surface's space under a screen point. */
function spaceAt(cut: Cut, x: number, y: number, depth: number): Vec3 {
  const cx = (x - cut.w / 2) * cut.scale;
  const cy = (y - cut.h / 2) * cut.scale;
  return [
    cut.o[0] + cut.u[0] * cx + cut.v[0] * cy + cut.n[0] * depth,
    cut.o[1] + cut.u[1] * cx + cut.v[1] * cy + cut.n[1] * depth,
    cut.o[2] + cut.u[2] * cx + cut.v[2] * cy + cut.n[2] * depth,
  ];
}

/** Which side of the surface (which network of channels) lies under a screen point: 1 or -1. */
function sideAt(cut: Cut, x: number, y: number): number {
  const [a, b, c] = spaceAt(cut, x, y, liftAt(cut, x, y));
  return gyroidAt(a, b, c) >= 0 ? 1 : -1;
}

/** Half thickness of the wall at a screen point: thinner under the pointer (same formula as `wallHalf` in the shader). */
function halfAt(cut: Cut, x: number, y: number): number {
  const dx = x - cut.lens[0];
  const dy = y - cut.lens[1];
  return cut.half * (1 - THIN * cut.lamp[2] * Math.exp(-(dx * dx + dy * dy) / (cut.lens[2] * cut.lens[2])));
}

/** The maze on the GPU: WebGL2 if possible, else WebGL1; one program, one triangle over the whole canvas. */
function paintOnGpu(canvas: HTMLCanvasElement): Painter | null {
  const wanted: WebGLContextAttributes = {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
    preserveDrawingBuffer: false,
    powerPreference: "low-power",
  };
  let found: WebGLRenderingContext | null = null;
  try {
    found = (canvas.getContext("webgl2", wanted) as WebGLRenderingContext | null) ?? canvas.getContext("webgl", wanted);
  } catch {
    found = null;
  }
  if (!found || found.isContextLost()) return null;
  const gl = found;

  const high = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  const precision = `precision ${high && high.precision > 0 ? "highp" : "mediump"} float;\n`;
  const make = (type: number, text: string) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    gl.deleteShader(shader);
    return null;
  };
  const vs = make(gl.VERTEX_SHADER, VERTEX_SHADER);
  const fs = make(gl.FRAGMENT_SHADER, precision + MAZE_SHADER);
  const program = vs && fs ? gl.createProgram() : null;
  if (program && vs && fs) {
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.bindAttribLocation(program, 0, "aSpot");
    gl.linkProgram(program);
  }
  if (vs) gl.deleteShader(vs);
  if (fs) gl.deleteShader(fs);
  if (!program || !gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (program) gl.deleteProgram(program);
    return null;
  }

  const spots = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, spots);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.useProgram(program);

  const names = [
    "uSize", "uScale", "uHalf", "uDpr", "uU", "uV", "uN", "uO", "uLens", "uLamp", "uSun", "uRipple", "uLines", "uGlow",
    "uWave[0]", "uSide[0]", "uFloorA", "uFloorB", "uWallTone", "uLit", "uShade", "uInkA", "uInkB", "uLine",
  ] as const;
  const at = {} as Record<(typeof names)[number], WebGLUniformLocation | null>;
  for (const name of names) at[name] = gl.getUniformLocation(program, name);

  let cssW = 1;
  let cssH = 1;

  return {
    fit(w, h, dpr) {
      cssW = Math.max(1, w);
      cssH = Math.max(1, h);
      let ratio = Math.min(dpr, GL_DPR_MAX);
      if (cssW * cssH * ratio * ratio > GL_PIXELS_MAX) ratio = Math.sqrt(GL_PIXELS_MAX / (cssW * cssH));
      const pw = Math.max(1, Math.round(cssW * ratio));
      const ph = Math.max(1, Math.round(cssH * ratio));
      if (canvas.width !== pw) canvas.width = pw;
      if (canvas.height !== ph) canvas.height = ph;
    },
    paint(cut) {
      if (gl.isContextLost()) return;
      const t = cut.tones;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(program);
      gl.uniform2f(at.uSize, cut.w, cut.h);
      gl.uniform1f(at.uScale, cut.scale);
      gl.uniform1f(at.uHalf, cut.half);
      gl.uniform1f(at.uDpr, canvas.width / cssW);
      gl.uniform3fv(at.uU, cut.u);
      gl.uniform3fv(at.uV, cut.v);
      gl.uniform3fv(at.uN, cut.n);
      gl.uniform3fv(at.uO, cut.o);
      gl.uniform4fv(at.uLens, cut.lens);
      gl.uniform3fv(at.uLamp, cut.lamp);
      gl.uniform2fv(at.uSun, cut.sun);
      gl.uniform1f(at.uRipple, cut.ripple);
      gl.uniform1f(at.uLines, cut.lines);
      gl.uniform1f(at.uGlow, t.glow);
      gl.uniform4fv(at["uWave[0]"], cut.waves);
      gl.uniform1fv(at["uSide[0]"], cut.sides);
      gl.uniform3fv(at.uFloorA, t.floorA);
      gl.uniform3fv(at.uFloorB, t.floorB);
      gl.uniform3fv(at.uWallTone, t.wall);
      gl.uniform3fv(at.uLit, t.lit);
      gl.uniform3fv(at.uShade, t.shade);
      gl.uniform3fv(at.uInkA, t.inkA);
      gl.uniform3fv(at.uInkB, t.inkB);
      gl.uniform3fv(at.uLine, t.line);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    drop() {
      if (gl.isContextLost()) return;
      gl.deleteBuffer(spots);
      gl.deleteProgram(program);
    },
  };
}

/**
 * The maze without WebGL: the same section, walls, light, shadows and ink computed on the CPU for cells of 5 CSS
 * pixels (at most 220 on the long side) and drawn into a small canvas that the browser scales up smoothly. Contour
 * lines and the crest highlight are left out.
 */
function paintOnCpu(canvas: HTMLCanvasElement): Painter | null {
  const pen = canvas.getContext("2d");
  if (!pen) return null;
  let cols = 0;
  let rows = 0;
  let picture: ImageData | null = null;
  const bend: [number, number] = [0, 0];
  const spare: [number, number] = [0, 0];

  // wall coverage at a point, for shadows
  const solid = (cut: Cut, x: number, y: number) => {
    const [a, b, c] = spaceAt(cut, x, y, liftAt(cut, x, y, spare));
    const g = slope(a, b, c);
    const w = Math.abs(gyroidAt(a, b, c)) / Math.max(Math.hypot(g[0], g[1], g[2]), 0.05);
    const h = halfAt(cut, x, y);
    return 1 - ease(h * 0.8, h * 1.15, w);
  };

  function slope(x: number, y: number, z: number): Vec3 {
    const [sx, sy, sz, cx, cy, cz] = [Math.sin(x), Math.sin(y), Math.sin(z), Math.cos(x), Math.cos(y), Math.cos(z)];
    return [cx * cy - sz * sx, cy * cz - sx * sy, cz * cx - sy * sz];
  }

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
    },
    paint(cut) {
      if (!picture) return;
      const out = picture.data;
      const t = cut.tones;
      const tall = (1.6 * cut.half) / cut.scale;
      const cellPx = cut.w / cols;
      const [sunX, sunY] = cut.sun;
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const x = ((i + 0.5) / cols) * cut.w;
          const y = ((j + 0.5) / rows) * cut.h;
          const [a, b, c] = spaceAt(cut, x, y, liftAt(cut, x, y, bend));
          const f = gyroidAt(a, b, c);
          const g = slope(a, b, c);
          const gLen = Math.max(Math.hypot(g[0], g[1], g[2]), 0.05);
          const gn = g[0] * cut.n[0] + g[1] * cut.n[1] + g[2] * cut.n[2];
          const gx = (g[0] * cut.u[0] + g[1] * cut.u[1] + g[2] * cut.u[2]) * cut.scale + gn * bend[0];
          const gy = (g[0] * cut.v[0] + g[1] * cut.v[1] + g[2] * cut.v[2]) * cut.scale + gn * bend[1];
          const side = f >= 0 ? 1 : -1;
          const w = Math.abs(f) / gLen;
          const dwx = (side * gx) / gLen;
          const dwy = (side * gy) / gLen;
          const half = halfAt(cut, x, y);
          const tt = Math.min(w / half, 1);
          let nx = ((2 * tall * tt) / half) * dwx;
          let ny = ((2 * tall * tt) / half) * dwy;
          let nz = 1;
          const nl = Math.hypot(nx, ny, nz);
          nx /= nl;
          ny /= nl;
          nz /= nl;

          const sl = Math.hypot(sunX * 0.92, sunY * 0.92, 0.36);
          const tx = cut.lamp[0] - x;
          const ty = cut.lamp[1] - y;
          const td = Math.hypot(tx, ty);
          const lampW = cut.lamp[2] * (1 - ease(cut.lens[2] * 0.2, cut.lens[2] * 2.8, td));
          const ll = Math.hypot(tx, ty, cut.lens[2] * 0.32);
          let lx = ((sunX * 0.92) / sl) * (1 - lampW) + (tx / ll) * lampW;
          let ly = ((sunY * 0.92) / sl) * (1 - lampW) + (ty / ll) * lampW;
          let lz = (0.36 / sl) * (1 - lampW) + ((cut.lens[2] * 0.32) / ll) * lampW;
          const lm = Math.hypot(lx, ly, lz);
          lx /= lm;
          ly /= lm;
          lz /= lm;
          const facing = (nx * lx + ny * ly + nz * lz - lz) * (1 + 0.6 * lampW);

          let ink = 0;
          for (let k = 0; k < WAVES; k++) {
            const s = cut.waves[k * 4 + 3];
            if (s <= 0 || cut.sides[k] * side <= 0) continue;
            const r = Math.hypot(x - cut.waves[k * 4], y - cut.waves[k * 4 + 1]);
            const e = (r - cut.waves[k * 4 + 2]) / 64;
            ink += s * (0.6 * Math.exp(-e * e) + 0.45 * (1 - ease(cut.waves[k * 4 + 2] * 0.7, cut.waves[k * 4 + 2] + 24, r)));
          }
          ink = Math.min(1, 0.3 * lampW + ink);
          const foot = 1 - ease(half, half * 2.4, w);
          const lxy = Math.hypot(lx, ly) || 1;
          const reach = tall * Math.min(lxy / Math.max(lz, 0.15), 3.2);
          const cast = solid(cut, x + (lx / lxy) * reach * 0.7, y + (ly / lxy) * reach * 0.7);
          const dark = Math.min(1, 0.24 * foot + 0.32 * cast);
          const edge = Math.min(1, Math.max(0, (half - w) / Math.max(Math.hypot(dwx, dwy) * cellPx, 1e-4) + 0.5));

          const o = (j * cols + i) * 4;
          for (let ch = 0; ch < 3; ch++) {
            const wallTone =
              facing > 0
                ? t.wall[ch] + (t.lit[ch] - t.wall[ch]) * Math.min(1, facing * 1.6)
                : t.wall[ch] + (t.shade[ch] - t.wall[ch]) * Math.min(1, -facing * 1.6);
            let floor = side > 0 ? t.floorA[ch] : t.floorB[ch];
            floor += ((side > 0 ? t.inkA[ch] : t.inkB[ch]) - floor) * ink;
            floor += (t.shade[ch] - floor) * dark;
            floor += (t.lit[ch] - floor) * t.glow * lampW;
            out[o + ch] = Math.round(Math.min(1, Math.max(0, floor + (wallTone - floor) * edge)) * 255);
          }
          out[o + 3] = 255;
        }
      }
      pen.putImageData(picture, 0, 0);
    },
    drop() {
      picture = null;
    },
  };
}

// ---- theme colours ----

const BARE_HSL = /^-?[\d.]+(?:deg)?\s+[\d.]+%\s+[\d.]+%(?:\s*\/\s*[\d.]+%?)?$/;

/** Reads a CSS colour, a theme variable name (`--primary`, `var(--primary)`) or a bare shadcn v3 triple into sRGB. */
function colourProbe(): (value: string | undefined, scope: CSSStyleDeclaration) => [Vec3, number] | null {
  const dot = document.createElement("canvas");
  dot.width = 1;
  dot.height = 1;
  const pen = dot.getContext("2d", { willReadFrequently: true });
  return (value, scope) => {
    let text = (value ?? "").trim();
    const name = /^var\(\s*(--[\w-]+)/.exec(text)?.[1] ?? (text.startsWith("--") ? text : null);
    if (name) text = scope.getPropertyValue(name).trim();
    if (!text || !pen) return null;
    if (BARE_HSL.test(text)) text = `hsl(${text})`;
    if (typeof CSS !== "undefined" && CSS.supports && !CSS.supports("color", text)) return null;
    pen.clearRect(0, 0, 1, 1);
    pen.fillStyle = "#000";
    pen.fillStyle = text;
    pen.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data;
    return a ? [[r / 255, g / 255, b / 255], a / 255] : null;
  };
}

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const brightness = (c: Vec3) => 0.2126 * toLinear(c[0]) + 0.7152 * toLinear(c[1]) + 0.0722 * toLinear(c[2]);
const blend = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/**
 * The maze's colours from the page: floors are the page tinted by the two colours (two networks, two tones), walls
 * lean towards the text colour; on a light page the lit flank of a wall is near white and the shaded one grey, on a
 * dark page the lit flank is a soft grey. Contrasts stay moderate, so nothing on the cloth of the maze can flash.
 */
function tonesFor(page: Vec3, ink: Vec3, a: Vec3, b: Vec3): Tones {
  const white: Vec3 = [1, 1, 1];
  if (brightness(page) > 0.3) {
    const wall = blend(page, ink, 0.09);
    return {
      floorA: blend(page, a, 0.17),
      floorB: blend(page, b, 0.14),
      wall,
      lit: blend(wall, white, 0.92),
      shade: blend(page, ink, 0.4),
      inkA: blend(page, a, 0.46),
      inkB: blend(page, b, 0.44),
      line: blend(page, ink, 0.3),
      glow: 0,
    };
  }
  return {
    floorA: blend(page, a, 0.17),
    floorB: blend(page, b, 0.12),
    wall: blend(page, ink, 0.2),
    lit: blend(page, ink, 0.66),
    shade: blend(page, [0, 0, 0], 0.55),
    inkA: blend(page, a, 0.52),
    inkB: blend(page, b, 0.48),
    line: blend(page, ink, 0.3),
    glow: 0.08,
  };
}

/** A press on a control or on text keeps its usual meaning (click, select); a press elsewhere moves the cut. */
function pressedOnText(target: EventTarget | null): boolean {
  if (!(target instanceof Element) || target.closest("[data-gyroid-hint]")) return false;
  if (target.closest("a,button,input,select,textarea,label,[contenteditable='true'],[role=button],p,h1,h2,h3,h4,h5,h6,li,blockquote,pre,code")) {
    return true;
  }
  return Array.from(target.childNodes).some((n) => n.nodeType === Node.TEXT_NODE && !!n.textContent?.trim());
}

function onControl(target: EventTarget | null): boolean {
  return (
    target instanceof Element &&
    !target.closest("[data-gyroid-hint]") &&
    !!target.closest("a,button,input,select,textarea,label,[role=button]")
  );
}

/**
 * Gyroid maze background: a flat cut drifts slowly through a gyroid, the triply periodic minimal surface, and its
 * section is a maze of smooth channels that merge, break and braid as the cut moves. The section is exact, so the
 * channels always read as one architecture of two separate networks; the walls are lit as rounded ridges by a gliding
 * low light, with short shadows and fine contour lines on the floors. The pointer bends the cut under it and carries a
 * lamp, dragging moves the cut deeper, a click or tap pours ink into the network under it; arrow keys work from the
 * hint button. WebGL with a Canvas 2D fallback; renders `children` on top.
 */
export function GyroidMaze({
  color,
  secondColor,
  cellSize = 170,
  wall = 0.32,
  contours = 0.6,
  speed = 1,
  interactive = true,
  hint = "Move to bend the maze · drag to cut deeper · tap to pour ink",
  keyboardHelp = "Left and Right arrows move the cut deeper or back, Up and Down tilt it, Shift takes bigger steps, Enter or Space pours ink just above the hint, Escape returns to the slow drift.",
  className,
  style,
  children,
  ...rest
}: GyroidMazeProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const keysRef = React.useRef<((e: React.KeyboardEvent<HTMLButtonElement>) => void) | null>(null);
  const focusRef = React.useRef<((on: boolean) => void) | null>(null);
  const nudgeRef = React.useRef<(() => void) | null>(null);
  const [engine, setEngine] = React.useState<"gpu" | "cpu">("gpu");
  const helpId = React.useId();

  const tuning = {
    color: color ?? "",
    secondColor: secondColor ?? "",
    cell: within(cellSize, 40, 800, 170),
    wall: within(wall, 0.1, 0.7, 0.32),
    contours: within(contours, 0, 1, 0.6),
    speed: within(speed, 0, 10, 1),
    interactive,
  };
  const tuningRef = React.useRef(tuning);

  React.useEffect(() => {
    tuningRef.current = tuning;
  });

  React.useEffect(() => {
    nudgeRef.current?.();
  }, [tuning.color, tuning.secondColor, tuning.cell, tuning.wall, tuning.contours, tuning.speed, tuning.interactive]);

  React.useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    let painter: Painter | null = engine === "gpu" ? paintOnGpu(canvas) : paintOnCpu(canvas);
    if (!painter) {
      if (engine === "gpu") setEngine("cpu");
      return;
    }

    const quit = new AbortController();
    const on = { signal: quit.signal };
    const soft = { signal: quit.signal, passive: true };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const darkScheme = window.matchMedia("(prefers-color-scheme: dark)");
    const probe = colourProbe();

    let calm = reduce.matches;
    let onScreen = true;
    let raf = 0;
    let lastMs = 0;
    let clock = 0;
    let cssW = 1;
    let cssH = 1;
    let lastInput = -1e9;
    let lastWave = -1e9;
    let tones: Tones = tonesFor([1, 1, 1], [0.1, 0.1, 0.12], [0.3, 0.5, 0.6], [0.5, 0.5, 0.5]);
    // what the visitor changed: shown values glide towards the goals at a capped pace
    const user = { depth: 0, depthGoal: 0, tilt: 0, tiltGoal: 0 };
    const lens = { x: 0, y: 0, amount: 0, placed: false };
    const pointer = { inside: false, x: 0, y: 0, down: false, pressed: false, dragged: false, downX: 0, downY: 0, downAt: 0, mouse: true };
    const keyLens = { on: false };
    let waves: { x: number; y: number; at: number; side: number }[] = [];
    let selectHeld: string | null = null;
    const waveData = new Float32Array(WAVES * 4);
    const sideData = new Float32Array(WAVES);

    const cellPx = () => tuningRef.current.cell * within(Math.min(cssW, cssH) / 560, 0.62, 1.15, 1);
    const lensRadius = () => Math.max(70, cellPx() * 0.85);
    // where the keyboard plays: just above the hint button, clear of content centred in the wrapper
    const keyPoint = (): [number, number] => [cssW / 2, cssH - Math.min(110, cssH * 0.22)];
    const live = () => onScreen && !document.hidden;
    const drifting = () => !calm && tuningRef.current.speed > 0;
    const ghostAt = (): [number, number] => {
      const t = clock;
      return [
        (0.5 + 0.33 * Math.sin(0.23 * t + 2.2) + 0.06 * Math.sin(0.61 * t)) * cssW,
        (0.5 + 0.3 * Math.sin(0.17 * t + 0.4) + 0.05 * Math.cos(0.53 * t)) * cssH,
      ];
    };

    const repaint = () => {
      const css = getComputedStyle(root);
      let page = probe(css.backgroundColor, css);
      if (!page || page[1] < 0.5) page = probe("--background", css);
      const pageRgb: Vec3 = page ? page[0] : darkScheme.matches ? [0.04, 0.04, 0.05] : [1, 1, 1];
      const plain: Vec3 = brightness(pageRgb) > 0.3 ? [0.1, 0.1, 0.12] : [0.95, 0.95, 0.96];
      const text = probe(css.color, css)?.[0] ?? probe("--foreground", css)?.[0] ?? plain;
      const first = probe(tuningRef.current.color, css)?.[0] ?? probe("--primary", css)?.[0] ?? text;
      const second = probe(tuningRef.current.secondColor, css)?.[0] ?? probe("--muted-foreground", css)?.[0] ?? text;
      tones = tonesFor(pageRgb, text, first, second);
    };

    // Everything that shapes this frame
    const frame = (now: number): Cut => {
      const t = tuningRef.current;
      const scale = TAU / cellPx();
      // the plane turns about the centre of the screen, and its far edges lie ~18 world units away: the turns stay
      // slow (under 0.1 world units a second there), the drift along the normal carries the change
      const a = BASE_TILT + user.tilt + 0.07 * Math.sin(0.045 * clock);
      const b = BASE_YAW + 0.05 * Math.sin(0.031 * clock + 1.3);
      const c = BASE_TURN + 0.0035 * clock;
      const [u, v, n] = orient(a, b, c);
      const depth = DRIFT * clock + user.depth;
      // the surface repeats every 2π along each axis, so the origin stays small (precision on mediump GPUs)
      const o = ORIGIN.map((x, i) => {
        const p = x + n[i] * depth;
        return p - TAU * Math.floor(p / TAU);
      }) as Vec3;
      const sunAngle = -2.35 + 0.42 * Math.sin(0.05 * clock);
      waveData.fill(0);
      sideData.fill(0);
      const reach = within(0.34 * Math.max(cssW, cssH), 160, 440, 260);
      waves.forEach((wv, i) => {
        const age = (now - wv.at) / 1000;
        const k = Math.min(1, age / WAVE_SECONDS);
        const radius = calm ? reach : reach * (1 - (1 - k) ** 3);
        const strength = ease(0, calm ? 0.45 : 0.25, age) * (1 - ease(0.8, WAVE_SECONDS, age));
        waveData.set([wv.x, wv.y, radius, strength], i * 4);
        sideData[i] = wv.side;
      });
      return {
        w: cssW,
        h: cssH,
        scale,
        half: t.wall,
        u,
        v,
        n,
        o,
        lens: [lens.x, lens.y, lensRadius(), lens.amount],
        lamp: [lens.x, lens.y, Math.min(1, lens.amount / PUSH)],
        sun: [Math.cos(sunAngle), Math.sin(sunAngle)],
        ripple: calm ? 0 : RIPPLE,
        lines: t.contours,
        waves: waveData,
        sides: sideData,
        tones,
      };
    };
    let lastCut: Cut | null = null;

    // Moves the clock, the visitor's goals and the lens; true while anything is still on its way
    const step = (dt: number, now: number): boolean => {
      const t = tuningRef.current;
      if (drifting()) clock += dt * t.speed;
      const share = 1 - Math.exp(-dt / 0.18);
      user.depth = glide(user.depth, user.depthGoal, share, SCRUB_RATE * dt);
      user.tilt = glide(user.tilt, user.tiltGoal, share, TILT_RATE * dt);
      let goalX = lens.x;
      let goalY = lens.y;
      let goalAmount = 0;
      let tau = 0.3;
      if (pointer.inside && t.interactive) {
        [goalX, goalY, goalAmount, tau] = [pointer.x, pointer.y, PUSH, LENS_LAG];
      } else if (keyLens.on && t.interactive) {
        [goalX, goalY, goalAmount, tau] = [...keyPoint(), PUSH, 0.2];
      } else if (drifting() && now - lastInput > GHOST_WAIT_MS) {
        [goalX, goalY] = ghostAt();
        [goalAmount, tau] = [GHOST_PUSH, 0.6];
      }
      if (!lens.placed) {
        lens.x = goalX;
        lens.y = goalY;
        lens.placed = true;
      }
      const follow = 1 - Math.exp(-dt / tau);
      const dx = (goalX - lens.x) * follow;
      const dy = (goalY - lens.y) * follow;
      const most = LENS_RATE * dt;
      const len = Math.hypot(dx, dy);
      const k = len > most ? most / len : 1;
      lens.x += dx * k;
      lens.y += dy * k;
      lens.amount += (goalAmount - lens.amount) * (1 - Math.exp(-dt / 0.28));
      waves = waves.filter((wv) => now - wv.at < WAVE_SECONDS * 1000);
      return (
        Math.abs(user.depthGoal - user.depth) > 1e-3 ||
        Math.abs(user.tiltGoal - user.tilt) > 1e-4 ||
        Math.abs(goalAmount - lens.amount) > 0.004 ||
        Math.hypot(goalX - lens.x, goalY - lens.y) > 0.4 ||
        waves.length > 0
      );
    };

    const draw = (now: number) => {
      if (!painter) return;
      lastCut = frame(now);
      painter.paint(lastCut);
    };

    const tick = (ms: number) => {
      raf = 0;
      if (!painter || !live()) return;
      if (engine === "cpu" && lastMs && ms - lastMs < 31) {
        raf = requestAnimationFrame(tick); // the Canvas 2D fallback draws about 30 frames a second
        return;
      }
      const dt = lastMs ? Math.max(0, Math.min(0.05, (ms - lastMs) / 1000)) : 1 / 60; // never backwards, never a jump
      lastMs = ms;
      const now = performance.now();
      const moving = step(dt, now);
      draw(now);
      if (drifting() || moving || now - lastInput < 300) raf = requestAnimationFrame(tick);
      else lastMs = 0;
    };

    const wake = () => {
      if (!raf && painter && live()) raf = requestAnimationFrame(tick);
    };
    const halt = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      lastMs = 0;
    };
    const redraw = () => {
      if (!raf && painter) draw(performance.now());
    };

    const measure = () => {
      cssW = Math.max(1, root.clientWidth);
      cssH = Math.max(1, root.clientHeight);
      painter?.fit(cssW, cssH, window.devicePixelRatio || 1);
    };

    // The first frame: the wandering lens already rests on the maze (none with reduced motion or speed 0)
    const start = () => {
      if (drifting()) {
        [lens.x, lens.y] = ghostAt();
        lens.amount = GHOST_PUSH;
      } else {
        [lens.x, lens.y] = [cssW / 2, cssH / 2];
        lens.amount = 0;
      }
      lens.placed = true;
    };

    // ---- the visitor ----

    const local = (e: PointerEvent): [number, number] => {
      const box = root.getBoundingClientRect();
      const zx = root.offsetWidth ? box.width / root.offsetWidth : 1;
      const zy = root.offsetHeight ? box.height / root.offsetHeight : zx;
      return [(e.clientX - box.left) / (zx || 1) - root.clientLeft, (e.clientY - box.top) / (zy || 1) - root.clientTop];
    };
    const noted = () => {
      lastInput = performance.now();
      wake();
    };
    const lockSelect = () => {
      if (selectHeld !== null) return;
      selectHeld = root.style.userSelect;
      root.style.userSelect = "none";
      root.style.setProperty("-webkit-user-select", "none");
    };
    const unlockSelect = () => {
      if (selectHeld === null) return;
      root.style.userSelect = selectHeld;
      root.style.removeProperty("-webkit-user-select");
      selectHeld = null;
    };
    let captured = -1;
    const letGo = (lift: boolean) => {
      if (captured >= 0) {
        try {
          if (root.hasPointerCapture(captured)) root.releasePointerCapture(captured);
        } catch {
          /* the pointer is gone */
        }
        captured = -1;
      }
      pointer.down = false;
      pointer.pressed = false;
      root.removeAttribute("data-pressing");
      unlockSelect();
      if (lift) pointer.inside = false;
    };
    const plays = () => tuningRef.current.interactive && !!painter;
    const pour = (x: number, y: number) => {
      const now = performance.now();
      if (now - lastWave < WAVE_GAP_MS) return;
      lastWave = now;
      const cut = lastCut ?? frame(now);
      waves = [...waves, { x, y, at: now, side: sideAt(cut, x, y) }].slice(-WAVES);
    };

    root.addEventListener(
      "pointermove",
      (e) => {
        if (!plays()) return;
        const [x, y] = local(e);
        if (pointer.down && pointer.pressed) {
          if (!pointer.dragged && Math.hypot(x - pointer.downX, y - pointer.downY) > TAP_SLOP) pointer.dragged = true;
          if (pointer.dragged) {
            user.depthGoal += (x - pointer.x) * SCRUB_PER_PX;
            if (pointer.mouse) user.tiltGoal = within(user.tiltGoal + (y - pointer.y) * TILT_PER_PX, -TILT_MAX, TILT_MAX, 0);
          }
        } else if (pointer.down && Math.hypot(x - pointer.downX, y - pointer.downY) > TAP_SLOP) {
          pointer.dragged = true;
        }
        pointer.x = x;
        pointer.y = y;
        pointer.inside = true;
        noted();
      },
      soft,
    );
    root.addEventListener(
      "pointerdown",
      (e) => {
        if (!plays() || (e.pointerType === "mouse" && e.button !== 0)) return;
        const [x, y] = local(e);
        pointer.x = pointer.downX = x;
        pointer.y = pointer.downY = y;
        pointer.inside = true;
        pointer.down = true;
        pointer.dragged = false;
        pointer.mouse = e.pointerType === "mouse";
        pointer.downAt = performance.now();
        pointer.pressed = !pressedOnText(e.target);
        if (pointer.pressed) {
          root.setAttribute("data-pressing", "");
          if (pointer.mouse) {
            lockSelect();
            // a drag that runs past the edge keeps cutting until the button is let go
            try {
              root.setPointerCapture(e.pointerId);
              captured = e.pointerId;
            } catch {
              /* capture is a nicety */
            }
          }
        }
        noted();
      },
      soft,
    );
    root.addEventListener(
      "pointerup",
      (e) => {
        if (!plays()) return;
        if (pointer.down && !pointer.dragged && performance.now() - pointer.downAt < TAP_MS && !onControl(e.target)) {
          pour(pointer.downX, pointer.downY);
        }
        letGo(e.pointerType !== "mouse");
        noted();
      },
      soft,
    );
    root.addEventListener("pointercancel", () => letGo(true), soft);
    root.addEventListener(
      "pointerleave",
      () => {
        if (captured >= 0 && pointer.down) return; // still dragging: pointerup ends it
        letGo(true);
      },
      soft,
    );
    root.addEventListener("selectstart", (e) => selectHeld !== null && e.preventDefault(), on);

    focusRef.current = (focused) => {
      let keyboard = focused;
      if (focused) {
        try {
          keyboard = !!document.activeElement?.matches(":focus-visible");
        } catch {
          keyboard = true;
        }
      }
      keyLens.on = keyboard;
      noted();
    };
    keysRef.current = (e) => {
      if (!plays()) return;
      const big = e.shiftKey ? 3 : 1;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        user.depthGoal += (e.key === "ArrowRight" ? 0.35 : -0.35) * big;
      } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        user.tiltGoal = within(user.tiltGoal + (e.key === "ArrowDown" ? 0.02 : -0.02) * big, -TILT_MAX, TILT_MAX, 0);
      } else if (e.key === "Enter" || e.key === " ") {
        pour(...keyPoint());
      } else if (e.key === "Escape") {
        user.depthGoal = 0;
        user.tiltGoal = 0;
      } else return;
      e.preventDefault();
      keyLens.on = true;
      noted();
    };

    // ---- lifecycle ----

    nudgeRef.current = () => {
      repaint();
      redraw();
      wake();
    };

    const sizes = new ResizeObserver(() => {
      measure();
      redraw();
    });
    sizes.observe(root);

    const sight = new IntersectionObserver(
      (entries) => {
        onScreen = entries.some((entry) => entry.isIntersecting);
        if (live()) wake();
        else halt();
      },
      { rootMargin: "64px" },
    );
    sight.observe(root);

    document.addEventListener("visibilitychange", () => (live() ? wake() : halt()), on);
    reduce.addEventListener(
      "change",
      () => {
        calm = reduce.matches;
        lastMs = 0;
        redraw();
        wake();
      },
      on,
    );
    const themeChanged = () => {
      repaint();
      redraw();
    };
    darkScheme.addEventListener("change", themeChanged, on);
    const themeWatch = new MutationObserver(themeChanged);
    const watched = { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-mode"] };
    themeWatch.observe(document.documentElement, watched);
    if (document.body) themeWatch.observe(document.body, watched);

    if (engine === "gpu") {
      canvas.addEventListener(
        "webglcontextlost",
        (e) => {
          e.preventDefault(); // lets the browser give the context back
          halt();
          painter = null;
        },
        on,
      );
      canvas.addEventListener(
        "webglcontextrestored",
        () => {
          painter = paintOnGpu(canvas);
          if (!painter) {
            setEngine("cpu");
            return;
          }
          measure();
          draw(performance.now());
          wake();
        },
        on,
      );
    }

    repaint();
    measure();
    start();
    draw(performance.now());
    wake();

    return () => {
      halt();
      quit.abort();
      sizes.disconnect();
      sight.disconnect();
      themeWatch.disconnect();
      unlockSelect();
      root.removeAttribute("data-pressing");
      keysRef.current = null;
      focusRef.current = null;
      nudgeRef.current = null;
      painter?.drop();
      painter = null;
    };
  }, [engine]);

  return (
    <div
      ref={rootRef}
      className={cn(
        "relative isolate min-h-80 w-full overflow-hidden bg-background text-foreground",
        interactive && "cursor-grab data-[pressing]:cursor-grabbing",
        className,
      )}
      style={interactive ? { touchAction: "pan-y pinch-zoom", ...style } : style}
      {...rest}
    >
      <canvas
        key={engine}
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 block size-full"
      />
      {children}
      {interactive && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-4">
          <button
            type="button"
            data-gyroid-hint=""
            aria-describedby={helpId}
            onKeyDown={(e) => keysRef.current?.(e)}
            onFocus={() => focusRef.current?.(true)}
            onBlur={() => focusRef.current?.(false)}
            className={cn(
              "pointer-events-auto max-w-full cursor-grab rounded-full border border-border/70 bg-background/75 px-3 py-1 text-center font-mono text-[11px] leading-5 tracking-wide text-muted-foreground backdrop-blur-sm outline-none select-none",
              "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              !hint && "sr-only focus-visible:not-sr-only",
            )}
          >
            {hint || "Play with the maze"}
          </button>
          <span id={helpId} className="sr-only">
            {keyboardHelp}
          </span>
        </div>
      )}
    </div>
  );
}

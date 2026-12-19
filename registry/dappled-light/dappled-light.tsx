"use client";
/**
 * Dappled Light Background (Dotmira catalog)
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

export type DappledLightProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  /**
   * Pace of the breeze, the gusts and the slow drift of the sun: `2` is twice as fast. `0` holds one still
   * frame (the same calm view that visitors who prefer reduced motion get); the visitor can still play with it.
   * @default 1
   */
  speed?: number;
  /**
   * How strongly the light stands out from the shaded wall, from `0` (barely there) to `1`.
   * @default 1
   */
  intensity?: number;
  /**
   * Size of one leaf of the procedural canopy in CSS pixels (10–60). The sun spots, the gusts and the opening
   * under the pointer grow with it.
   * @default 22
   */
  leafSize?: number;
  /**
   * Colour of the sunlight on a light theme: any CSS colour or the name of a theme variable such as
   * `"--chart-4"`. It is mixed into the theme background, so the wall keeps the page's own tone.
   * @default "#ffcf70"
   */
  sunColor?: string;
  /**
   * Colour of the moonlight on a dark theme: any CSS colour or the name of a theme variable.
   * @default "#a9c2ff"
   */
  moonColor?: string;
  /**
   * The light falls through a window: its frame and cross bar cast sharp shadows and the bright pane leans as the
   * sun moves. `false` dapples the whole wall.
   * @default true
   */
  windowFrame?: boolean;
  /**
   * The wall answers the visitor: the pointer or a finger parts the leaves so a pool of light opens under it, a
   * click or tap sends a gust of wind that spreads from that point, and dragging (a horizontal swipe on touch
   * screens) turns the sun, so the spots stretch and the pane leans. When the wrapper has keyboard focus the
   * arrow keys turn the sun and Enter or Space sends a gust. Works with reduced motion too, with gentler gusts.
   * @default true
   */
  interactive?: boolean;
  /**
   * Accessible name of the wrapper when `interactive` is on (it is then a focusable group); say how the keys
   * work in the language of your page.
   */
  label?: string;
  /**
   * Extra classes for the outer element, merged after its defaults (`relative isolate w-full min-h-80
   * overflow-hidden`): give it a height, padding or a flex or grid layout for the content.
   */
  className?: string;
  /** Your content (heading, buttons…), placed in the outer element above the light. */
  children?: React.ReactNode;
};

type Rgb = [number, number, number];

type Options = {
  speed: number;
  intensity: number;
  leafSize: number;
  sunColor: string;
  moonColor: string;
  windowFrame: boolean;
  interactive: boolean;
};

/** One frame of the scene, in CSS pixels of the wall (x to the right, y down). */
type Scene = {
  width: number;
  height: number;
  dpr: number;
  leaf: number;
  /** where the canopy is seen from a point of the wall: the canopy point is the wall point plus this shift */
  shift: [number, number];
  /** wall pixels → sun-disc units: the inverse of the ellipse one gap throws on the wall (2×2, column-major) */
  unit: [number, number, number, number];
  /** side of the cell that holds the gaps of one canopy layer, px */
  cell: number;
  azimuth: number;
  stretch: number;
  sunRadius: number;
  wave: [number, number, number, number];
  wind: [number, number, number, number];
  front: [number, number, number, number];
  rings: Float32Array;
  hand: [number, number, number, number];
  drift: [number, number];
  pane: [number, number, number, number];
  frame: [number, number, number, number];
  shade: Rgb;
  lit: Rgb;
  ambient: number;
  gain: number;
};

type Painter = {
  kind: "webgl" | "dom";
  paint: (scene: Scene) => boolean;
  dispose: () => void;
};

const TAU = Math.PI * 2;
const MAX_DPR = 1.5; // the spots are soft-edged: more pixels cost battery and add nothing visible
const MAX_PIXELS = 1_800_000;
const RINGS = 4; // gusts sent by the visitor that can be under way at once
const START_CLOCK = 41.3; // the first frame (and a still poster) already shows a swaying canopy
const FIRST_GUST = 1.6; // seconds of wind time before the first gust crosses the wall
const SHIFT_LEAVES = 5; // greatest offset between the canopy and the wall, in leaves
const SUN_LEAVES = 1.4; // radius of a sun spot thrown by one gap, in leaves
const MAX_TILT = 0.95;
const MAX_TURN = 1.6; // how far the visitor can turn the sun from its own path, radians
const STRETCH = 0.85; // how much a spot lengthens at the steepest sun (1 + STRETCH * tilt)
// A layer keeps its gaps in square cells, at 0.15–0.85 across. The longest spot reaches 1.81 (stretch) × 1.12 (size)
// × 1.14 (rim) ≈ 2.31 sun radii from its gap, so the 3×3 cells around a point hold every spot that can cover it while
// 1.15 × cell ≥ 2.31 radii
const CELL_SUNS = 2.05;
const IDLE_RETURN_MS = 3500; // after this long without input the sun goes back to its own slow path
const DEFAULT_LABEL = "Dappled light. Arrow keys turn the sun; Enter or Space sends a gust of wind.";

// ---------------------------------------------------------------------------------------------------------------
// Shader (GLSL ES 1.00: valid in WebGL1 and WebGL2)

const VERTEX = `
attribute vec2 aCorner;
void main() { gl_Position = vec4(aCorner, 0.0, 1.0); }
`;

// Every gap in the canopy is a pinhole: it throws an image of the sun disc on the wall, an ellipse stretched along
// the rays, with a soft rim (penumbra). The light at a point of the wall is the sum of the images that cover it,
// read through the canopy (the wall point plus the shift). Two layers of gaps sway at different depths; branch masses
// decide where the foliage is thick and the spots thin out. The window frame is close to the wall, so its shadow is
// crisp.
const LIGHT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
const float TAU = 6.2831853;
uniform vec2 uCanvas;
uniform float uDpr;
uniform vec2 uShift;
uniform vec4 uUnit;
uniform vec2 uCell;      // gap cell px, sun spot radius px
uniform vec4 uWave;      // phases of the sway, radians
uniform vec4 uWind;      // direction xy, sway px, flutter 0..1
uniform vec4 uFront;     // passing gust: direction xy, front position px, push px
uniform vec4 uRing[${RINGS}];  // the visitor's gusts: centre xy, radius px, push px (canopy coordinates)
uniform vec4 uHand;      // the visitor's hand: centre xy (canopy), radius px, how open 0..1
uniform vec2 uDrift;
uniform vec4 uPane;      // window pane: centre xy, half size xy
uniform vec4 uFrame;     // lean, bar half width, penumbra, frame on
uniform vec3 uShade;
uniform vec3 uLit;
uniform float uAmbient;
uniform float uGain;

float rnd(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float softNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(rnd(i), rnd(i + vec2(1.0, 0.0)), f.x), mix(rnd(i + vec2(0.0, 1.0)), rnd(i + vec2(1.0, 1.0)), f.x), f.y);
}

// How far the foliage at canopy point a is carried: the breeze, a gust front crossing the wall, the visitor's gusts.
// stir: how hard the leaves flap there.
vec2 windAt(vec2 a, float depth, out float stir) {
  float n1 = softNoise(a * 0.0042 + vec2(depth * 5.3, 1.7));
  float n2 = softNoise(a * 0.0091 + vec2(9.1, depth * 3.1));
  vec2 dir = uWind.xy;
  vec2 side = vec2(-dir.y, dir.x);
  float lean = 0.62 * sin(uWave.x + n1 * TAU) + 0.38 * sin(uWave.y + n2 * TAU + depth);
  vec2 d = (dir * lean + side * 0.4 * sin(uWave.z + n2 * 7.0)) * uWind.z * (0.6 + 0.6 * depth);
  // a gust front: quick rise ahead of it, long tail behind
  float s = dot(a, uFront.xy) - uFront.z;
  float w = s > 0.0 ? 150.0 : 430.0;
  float g = exp(-s * s / (w * w));
  d += uFront.xy * g * uFront.w * (0.7 + 0.5 * depth);
  stir = g * min(uFront.w / uCell.y, 1.0) * 0.35;
  for (int i = 0; i < ${RINGS}; i++) {
    vec4 r = uRing[i];
    vec2 off = a - r.xy;
    float l = length(off) + 0.001;
    float k = (l - r.z) / (uCell.y * 3.2);
    float e = exp(-k * k) * r.w;
    d += off / l * e * (0.7 + 0.5 * depth);
    stir += e / uCell.y * 0.3;
  }
  return d;
}

float gaps(vec2 c, float seed, float flutter, mat2 unit) {
  vec2 base = floor(c / uCell.x);
  float sum = 0.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 id = base + vec2(float(i), float(j));
      vec2 key = id + seed;
      float h1 = rnd(key);
      float h2 = rnd(key + 17.31);
      float h3 = rnd(key + 41.97);
      float h4 = rnd(key + 73.13);
      for (int k = 0; k < 2; k++) {
        float fk = float(k);
        float alive = step(0.5 + 0.4 * fk, h3);
        vec2 at = (id + 0.15 + 0.7 * fract(vec2(h1, h2) * (1.0 + 2.71 * fk) + 0.43 * fk)) * uCell.x;
        float size = 0.8 + 0.32 * fract(h4 * (3.0 + 7.0 * fk));
        float rim = 0.07 + 0.1 * fract(h1 * 11.0 + fk * 0.5);
        float shine = 0.45 + 0.55 * fract(h2 * 5.0 + fk * 0.31);
        // a leaf flapping across the gap dims its spot now and then
        shine *= 1.0 - flutter * (0.5 + 0.5 * sin(uWave.w * (0.75 + 0.5 * h4) + h1 * TAU + fk * 2.1));
        float r = length(unit * (c - at)) / size;
        sum += alive * shine * (1.0 - smoothstep(1.0 - rim, 1.0 + rim, r));
      }
    }
  }
  return sum;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uCanvas.y - gl_FragCoord.y) / uDpr;
  float pane = 1.0;
  if (uFrame.w > 0.5) {
    vec2 q = p - uPane.xy;
    q.x -= uFrame.x * q.y;
    vec2 inside = uPane.zw - abs(q);
    float pen = uFrame.z;
    pane = smoothstep(-pen, pen, min(inside.x, inside.y));
    pane *= smoothstep(uFrame.y - pen, uFrame.y + pen, abs(q.x));
    pane *= smoothstep(uFrame.y - pen, uFrame.y + pen, abs(q.y + uPane.w * 0.18));
  }
  float lit = 0.0;
  float sky = 1.0;
  float hot = 0.0;
  if (pane > 0.002) {
    mat2 unit = mat2(uUnit.xy, uUnit.zw);
    vec2 c = p + uShift;
    vec2 off = c - uHand.xy;
    float hr = length(off) / max(uHand.z, 1.0);
    // the hand spreads the foliage: spots near it are pushed out to the rim of its pool
    vec2 cw = uHand.xy + off * (1.0 - 0.5 * uHand.w * exp(-hr * hr));
    float stirA;
    float stirB;
    vec2 dA = windAt(cw, 1.0, stirA);
    vec2 dB = windAt(cw, 0.5, stirB);
    vec2 cA = cw - dA;
    vec2 cB = cw - dB;
    float thinA = smoothstep(0.26, 0.78, softNoise(cA * 0.0026 + uDrift));
    float thinB = smoothstep(0.35, 0.85, softNoise(cB * 0.0021 + uDrift.yx + 3.7));
    float sum = thinA * gaps(cA, 0.0, min(uWind.w + stirA, 0.75), unit);
    sum += thinB * gaps(cB, 57.0, min(uWind.w * 0.8 + stirB, 0.75), unit);
    // the opening under the hand, seen through the sun disc: a pool stretched like the spots, with the parted
    // leaves crowding into a dark band just outside its rim
    float hd = length(unit * off) * uCell.y / max(uHand.z, 1.0);
    float crowd = smoothstep(0.96, 1.04, hd) * (1.0 - smoothstep(1.12, 1.55, hd));
    sum *= 1.0 - 0.9 * uHand.w * crowd;
    sum += uHand.w * 4.0 * (1.0 - smoothstep(0.9, 1.0, hd));
    // a visitor's gust opens the canopy along its front: a band of light runs outwards with it
    for (int i = 0; i < ${RINGS}; i++) {
      vec4 r = uRing[i];
      float k = (length(cw - r.xy) - r.z) / (uCell.y * 1.6);
      sum += 1.1 * exp(-k * k) * r.w / uCell.y;
    }
    lit = 1.0 - exp(-uGain * sum);
    // the rim of the pool catches the most light: a thin brighter ring
    float rim = (hd - 0.97) / 0.05;
    hot = uHand.w * exp(-rim * rim);
    // a little skylight filters through where the foliage is thin
    sky = 0.55 + 0.9 * thinA;
  }
  float light = pane * (uAmbient * sky + (1.0 - uAmbient * sky) * lit);
  vec3 col = mix(uShade, uLit, light);
  col = mix(col, min(uLit * 1.08 + 0.06, vec3(1.0)), pane * hot * 0.8);
  col += (rnd(gl_FragCoord.xy) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}
`;

// ---------------------------------------------------------------------------------------------------------------
// WebGL painter

function buildProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const parts: WebGLShader[] = [];
  for (const [kind, code] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, LIGHT],
  ] as const) {
    const shader = gl.createShader(kind);
    if (!shader) break;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      break;
    }
    parts.push(shader);
  }
  const program = parts.length === 2 ? gl.createProgram() : null;
  if (program) {
    for (const shader of parts) gl.attachShader(program, shader);
    gl.bindAttribLocation(program, 0, "aCorner");
    gl.linkProgram(program);
  }
  for (const shader of parts) {
    if (program) gl.detachShader(program, shader);
    gl.deleteShader(shader);
  }
  if (program && !gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

function createGlPainter(canvas: HTMLCanvasElement): Painter | null {
  const attributes: WebGLContextAttributes = {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
    powerPreference: "low-power",
  };
  let gl: WebGLRenderingContext | null = null;
  try {
    gl = (canvas.getContext("webgl2", attributes) as WebGLRenderingContext | null) ?? canvas.getContext("webgl", attributes);
  } catch {
    gl = null;
  }
  if (!gl || gl.isContextLost()) return null;
  const high = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  if (!high || high.precision < 16) return null; // wall coordinates and the gap hash need real floats
  const program = buildProgram(gl);
  if (!program) return null;

  const ctx = gl;
  const corners = ctx.createBuffer();
  ctx.bindBuffer(ctx.ARRAY_BUFFER, corners);
  // one oversized triangle covers the canvas
  ctx.bufferData(ctx.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), ctx.STATIC_DRAW);
  ctx.enableVertexAttribArray(0);
  ctx.vertexAttribPointer(0, 2, ctx.FLOAT, false, 0, 0);
  ctx.useProgram(program);
  const spots = new Map<string, WebGLUniformLocation | null>();
  const at = (name: string) => {
    if (!spots.has(name)) spots.set(name, ctx.getUniformLocation(program, name));
    return spots.get(name) ?? null;
  };
  const canopyRings = new Float32Array(RINGS * 4);

  return {
    kind: "webgl",
    paint(s) {
      if (ctx.isContextLost()) return true; // the context-loss handler takes over
      const cw = Math.max(1, Math.round(s.width * s.dpr));
      const ch = Math.max(1, Math.round(s.height * s.dpr));
      if (canvas.width !== cw) canvas.width = cw;
      if (canvas.height !== ch) canvas.height = ch;
      const [sx, sy] = s.shift;
      // the visitor's gusts and hand act where the wall sees the canopy: their wall position plus the shift
      canopyRings.set(s.rings);
      for (let i = 0; i < RINGS; i++) {
        canopyRings[i * 4] += sx;
        canopyRings[i * 4 + 1] += sy;
      }
      ctx.viewport(0, 0, cw, ch);
      ctx.uniform2f(at("uCanvas"), cw, ch);
      ctx.uniform1f(at("uDpr"), cw / s.width);
      ctx.uniform2f(at("uShift"), sx, sy);
      ctx.uniform4f(at("uUnit"), ...s.unit);
      ctx.uniform2f(at("uCell"), s.cell, s.sunRadius);
      ctx.uniform4f(at("uWave"), ...s.wave);
      ctx.uniform4f(at("uWind"), ...s.wind);
      ctx.uniform4f(at("uFront"), ...s.front);
      ctx.uniform4fv(at("uRing[0]"), canopyRings);
      ctx.uniform4f(at("uHand"), s.hand[0] + sx, s.hand[1] + sy, s.hand[2], s.hand[3]);
      ctx.uniform2f(at("uDrift"), ...s.drift);
      ctx.uniform4f(at("uPane"), ...s.pane);
      ctx.uniform4f(at("uFrame"), ...s.frame);
      ctx.uniform3f(at("uShade"), ...s.shade);
      ctx.uniform3f(at("uLit"), ...s.lit);
      ctx.uniform1f(at("uAmbient"), s.ambient);
      ctx.uniform1f(at("uGain"), s.gain);
      ctx.drawArrays(ctx.TRIANGLES, 0, 3);
      return true;
    },
    dispose() {
      if (ctx.isContextLost()) return;
      ctx.deleteBuffer(corners);
      ctx.deleteProgram(program);
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Painter without WebGL: soft CSS spots in a leaning pane, moved by the same breeze, gusts and hand

type Spot = { el: HTMLDivElement; x: number; y: number; size: number; glow: number; phase: number };

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function cssRgb([r, g, b]: Rgb, alpha = 1): string {
  const to = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255);
  return `rgb(${to(r)} ${to(g)} ${to(b)} / ${alpha.toFixed(3)})`;
}

function createDomPainter(layer: HTMLDivElement): Painter {
  const make = (css: string) => {
    const el = document.createElement("div");
    el.style.cssText = `position:absolute;pointer-events:none;${css}`;
    return el;
  };
  const shade = make("inset:0;");
  const pane = make("overflow:hidden;transform-origin:50% 50%;");
  const pool = make("left:0;top:0;border-radius:9999px;will-change:transform,opacity;");
  const barV = make("top:-4%;bottom:-4%;");
  const barH = make("left:-4%;right:-4%;");
  layer.replaceChildren(shade, pane);
  let spots: Spot[] = [];
  let built = "";
  let litCss = "";

  const build = (w: number, h: number, leaf: number) => {
    const key = `${Math.round(w / 40)}x${Math.round(h / 40)}x${Math.round(leaf)}`;
    if (key === built) return;
    built = key;
    const rand = seeded(7919 + Math.round(w) * 31 + Math.round(h));
    const count = Math.round(Math.min(72, Math.max(18, (w * h) / 6500)));
    spots = Array.from({ length: count }, () => {
      const el = make("left:0;top:0;border-radius:9999px;will-change:transform;");
      return { el, x: rand(), y: rand(), size: 0.55 + 0.75 * rand(), glow: 0.45 + 0.55 * rand(), phase: rand() * TAU };
    });
    pane.replaceChildren(...spots.map((s) => s.el), pool, barV, barH);
    litCss = "";
  };

  return {
    kind: "dom",
    paint(s) {
      build(s.width, s.height, s.leaf);
      const framed = s.frame[3] > 0.5;
      const [cx, cy, hw, hh] = framed ? s.pane : [s.width / 2, s.height / 2, s.width / 2 + 2, s.height / 2 + 2];
      const lean = framed ? s.frame[0] : 0;
      shade.style.background = cssRgb(s.shade);
      pane.style.left = `${cx - hw}px`;
      pane.style.top = `${cy - hh}px`;
      pane.style.width = `${hw * 2}px`;
      pane.style.height = `${hh * 2}px`;
      pane.style.transform = `skewX(${Math.atan(lean)}rad)`;
      const mix = (k: number): Rgb => [0, 1, 2].map((i) => s.shade[i] + (s.lit[i] - s.shade[i]) * k) as Rgb;
      pane.style.background = cssRgb(mix(s.ambient));
      const pen = s.frame[2];
      barV.style.display = barH.style.display = framed ? "block" : "none";
      for (const bar of [barV, barH]) {
        bar.style.background = cssRgb(s.shade);
        bar.style.filter = `blur(${(pen * 0.6).toFixed(1)}px)`;
      }
      barV.style.left = `${hw - s.frame[1]}px`;
      barV.style.width = `${s.frame[1] * 2}px`;
      barH.style.top = `${hh * 0.82 - s.frame[1]}px`;
      barH.style.height = `${s.frame[1] * 2}px`;

      const nextLit = cssRgb(s.lit);
      if (nextLit !== litCss) {
        litCss = nextLit;
        const glow = `radial-gradient(closest-side, ${cssRgb(s.lit)} 0%, ${cssRgb(s.lit)} 45%, ${cssRgb(s.lit, 0)} 100%)`;
        for (const spot of spots) spot.el.style.background = glow;
        pool.style.background = glow;
      }

      // pane-local position of a wall point (the pane is skewed about its centre)
      const local = (x: number, y: number): [number, number] => [x - (cx - hw) - lean * (y - cy), y - (cy - hh)];
      const [wx, wy, sway] = s.wind;
      const r = s.sunRadius;
      const turn = `rotate(${s.azimuth}rad) scale(${s.stretch}, 1)`;
      for (const spot of spots) {
        let x = cx - hw + spot.x * hw * 2;
        let y = cy - hh + spot.y * hh * 2;
        const lean2 = Math.sin(s.wave[0] + spot.phase) * 0.62 + Math.sin(s.wave[1] + spot.phase * 1.7) * 0.38;
        x += wx * lean2 * sway * 1.6;
        y += wy * lean2 * sway * 1.6;
        const along = x * s.front[0] + y * s.front[1] - s.front[2];
        const g = Math.exp(-(along * along) / (along > 0 ? 150 * 150 : 430 * 430)) * s.front[3] * 1.2;
        x += s.front[0] * g;
        y += s.front[1] * g;
        for (let i = 0; i < RINGS; i++) {
          const rx = x - s.rings[i * 4];
          const ry = y - s.rings[i * 4 + 1];
          const l = Math.hypot(rx, ry) + 0.001;
          const k = (l - s.rings[i * 4 + 2]) / (r * 3.2);
          const e = Math.exp(-k * k) * s.rings[i * 4 + 3] * 1.2;
          x += (rx / l) * e;
          y += (ry / l) * e;
        }
        // the hand pushes spots out of its pool
        const hx = x - s.hand[0];
        const hy = y - s.hand[1];
        const hl = Math.hypot(hx, hy) + 0.001;
        const push = s.hand[3] * s.hand[2] * 0.8 * Math.exp(-((hl / s.hand[2]) ** 2));
        x += (hx / hl) * push;
        y += (hy / hl) * push;
        const flicker = 0.85 + 0.15 * Math.sin(s.wave[3] * 0.5 + spot.phase * 3);
        const size = r * 2 * spot.size;
        const [lx, ly] = local(x, y);
        spot.el.style.width = spot.el.style.height = `${size}px`;
        spot.el.style.opacity = (spot.glow * flicker).toFixed(3);
        spot.el.style.transform = `translate(${(lx - size / 2).toFixed(1)}px, ${(ly - size / 2).toFixed(1)}px) ${turn}`;
      }
      const poolSize = s.hand[2] * 2.1;
      const [px, py] = local(s.hand[0], s.hand[1]);
      pool.style.width = pool.style.height = `${poolSize}px`;
      pool.style.opacity = s.hand[3].toFixed(3);
      pool.style.transform = `translate(${(px - poolSize / 2).toFixed(1)}px, ${(py - poolSize / 2).toFixed(1)}px)`;
      return true;
    },
    dispose() {
      layer.replaceChildren();
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Colours

const BARE_HSL = /^-?[\d.]+(?:deg)?\s+[\d.]+%\s+[\d.]+%(?:\s*\/\s*[\d.]+%?)?$/;

/** Any CSS colour (also a bare shadcn "h s% l%" triple) as sRGB 0–1 with alpha, through a 1×1 canvas. */
function readPaint(probe: CanvasRenderingContext2D | null, value: string): [number, number, number, number] | null {
  const text = value.trim();
  if (!probe || !text) return null;
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = "rgba(0, 0, 0, 0)";
  probe.fillStyle = BARE_HSL.test(text) ? `hsl(${text})` : text;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
  return a ? [r / 255, g / 255, b / 255, a / 255] : null;
}

function luminance([r, g, b]: Rgb): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function blend(a: Rgb, b: Rgb, k: number): Rgb {
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

type Palette = { shade: Rgb; lit: Rgb; ambient: number; gain: number };

function readPalette(root: HTMLElement, probe: CanvasRenderingContext2D | null, o: Options): Palette {
  const style = getComputedStyle(root);
  const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const solid = (value: string) => {
    const c = readPaint(probe, value);
    return c && c[3] >= 0.5 ? ([c[0], c[1], c[2]] as Rgb) : null;
  };
  const token = (name: string) => solid(style.getPropertyValue(name));
  const named = (value: string) => (value.trim().startsWith("--") ? token(value.trim()) : solid(value));
  const bg = solid(style.backgroundColor) ?? token("--background") ?? (dark ? [0.04, 0.04, 0.05] : [1, 1, 1]);
  const fg = solid(style.color) ?? token("--foreground") ?? (dark ? [0.96, 0.96, 0.96] : [0.04, 0.04, 0.05]);
  const k = o.intensity;
  if (luminance(bg) > 0.42) {
    // day: the wall is in shade, the sun comes in warm
    const sunny = named(o.sunColor) ?? [1, 0.81, 0.44];
    // a clean, light shade and a saturated warm light: the spots read by colour as well as by brightness
    const shade = blend(bg, fg, 0.17 * k);
    return {
      shade: [shade[0], shade[1] * 0.995, shade[2] * 0.985],
      lit: blend(bg, sunny, 0.82 * k),
      ambient: 0.08,
      gain: 1.8,
    };
  }
  // night: cool, quiet moonlight on a dark wall
  const moon = named(o.moonColor) ?? [0.66, 0.76, 1];
  return { shade: blend(bg, fg, 0.025 * k), lit: blend(bg, moon, 0.36 * k), ambient: 0.1, gain: 1.7 };
}

// ---------------------------------------------------------------------------------------------------------------
// Helpers

function clamp(value: number, min: number, max: number, fallback: number): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

/** True when the press starts on a control: it keeps its own meaning (no gust, no drag). */
function pressOnControl(target: EventTarget | null, root: HTMLElement): boolean {
  if (!(target instanceof Element) || target === root) return false;
  return !!target.closest("a,button,input,select,textarea,label,summary,[contenteditable],[role=button],[role=link]");
}

/** True when the press starts on text: it still sends a gust, but does not drag, so the text stays selectable. */
function pressOnText(target: EventTarget | null, root: HTMLElement): boolean {
  if (!(target instanceof Element) || target === root) return false;
  return Array.from(target.childNodes).some((n) => n.nodeType === 3 && (n.textContent ?? "").trim() !== "");
}

/**
 * Background of sunlight falling on a wall through the leaves of a tree (komorebi). Every gap in the canopy is a
 * pinhole that throws an image of the sun disc: soft ellipses stretched by the angle of the rays, with real
 * penumbra; a window frame close to the wall casts crisp bars. A breeze sways the foliage and gusts cross the wall
 * as a front. On a dark theme the light is cool moonlight. The pointer parts the leaves, a click sends a gust,
 * dragging turns the sun. Renders `children` on top; WebGL with a CSS fallback.
 */
export function DappledLight({
  speed = 1,
  intensity = 1,
  leafSize = 22,
  sunColor = "#ffcf70",
  moonColor = "#a9c2ff",
  windowFrame = true,
  interactive = true,
  label = DEFAULT_LABEL,
  className,
  style,
  children,
  ...rest
}: DappledLightProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const layerRef = React.useRef<HTMLDivElement>(null);
  const options: Options = {
    speed: clamp(speed, 0, 4, 1),
    intensity: clamp(intensity, 0, 1, 1),
    leafSize: clamp(leafSize, 10, 60, 22),
    sunColor,
    moonColor,
    windowFrame,
    interactive,
  };
  const optionsRef = React.useRef(options);
  const pokeRef = React.useRef<((recolor: boolean) => void) | null>(null);

  React.useEffect(() => {
    const before = optionsRef.current;
    optionsRef.current = options;
    pokeRef.current?.(
      before.sunColor !== options.sunColor ||
        before.moonColor !== options.moonColor ||
        before.intensity !== options.intensity,
    );
  });

  React.useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const layer = layerRef.current;
    if (!root || !canvas || !layer) return;

    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const schemeQuery = window.matchMedia("(prefers-color-scheme: dark)");
    let reduced = reduceQuery.matches;
    const probeCanvas = document.createElement("canvas");
    probeCanvas.width = probeCanvas.height = 1;
    const probe = probeCanvas.getContext("2d", { willReadFrequently: true });

    let painter: Painter = createGlPainter(canvas) ?? createDomPainter(layer);
    const switchToDom = () => {
      painter.dispose();
      painter = createDomPainter(layer);
      canvas.style.display = "none";
    };
    if (painter.kind === "dom") canvas.style.display = "none";

    let palette = readPalette(root, probe, optionsRef.current);
    let width = 1;
    let height = 1;
    let dpr = 1;
    let clock = START_CLOCK;
    let nextGust = START_CLOCK + FIRST_GUST;
    let gust: { dx: number; dy: number; from: number; to: number; born: number; power: number } | null = null;
    const rings: { x: number; y: number; born: number; power: number; pace: number }[] = [];
    const hand = { x: 0, y: 0, tx: 0, ty: 0, open: 0, target: 0, inside: false, letGoAt: 0 };
    const sun = { az: 0, tilt: 0, goalAz: 0, goalTilt: 0 };
    let drag: { id: number; x: number; y: number; az: number; tilt: number; moved: boolean } | null = null;
    let lastInput = -Infinity;
    let onScreen = true;
    let raf = 0;
    let lastTick = 0;
    let lastPaint = 0;
    let noSelect: { user: string; webkit: string; cursor: string } | null = null;
    const ringData = new Float32Array(RINGS * 4);

    const calm = () => reduced || optionsRef.current.speed <= 0;
    const leaf = () => optionsRef.current.leafSize;
    const now = () => performance.now();

    const measure = () => {
      width = Math.max(1, root.clientWidth);
      height = Math.max(1, root.clientHeight);
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      if (width * height * dpr * dpr > MAX_PIXELS) dpr = Math.sqrt(MAX_PIXELS / (width * height));
    };

    // The sun's own slow path (a day compressed into about a minute), plus whatever the visitor turned it by
    const sunPath = () => {
      const t = clock; // stands still with reduced motion or speed 0
      return {
        az: 0.9 + 0.45 * Math.sin((t * TAU) / 57),
        tilt: 0.5 + 0.18 * Math.sin((t * TAU) / 83 + 1.1),
      };
    };

    const scene = (): Scene => {
      const L = leaf();
      const path = sunPath();
      const az = path.az + sun.az;
      const tilt = Math.min(MAX_TILT, Math.max(0.05, path.tilt + sun.tilt));
      const ux = Math.cos(az);
      const uy = Math.sin(az);
      const stretch = 1 + STRETCH * tilt;
      const radius = SUN_LEAVES * L;
      // a round beam landing on the wall at a slant: the spot is an ellipse stretched along the rays; this is the
      // inverse of that ellipse (wall pixels → units of the sun disc)
      const along = 1 / (stretch * radius);
      const across = 1 / radius;
      const n00 = along * ux * ux + across * uy * uy;
      const n01 = (along - across) * ux * uy;
      const n11 = along * uy * uy + across * ux * ux;
      const t = clock;
      const windAngle = 0.2 + 0.3 * Math.sin((t * TAU) / 97);
      const wx = Math.cos(windAngle);
      const wy = Math.sin(windAngle);
      const still = calm();
      const breeze = still ? 0 : L * (0.34 + 0.12 * Math.sin((t * TAU) / 23));
      const flutter = still ? 0 : 0.22 + 0.08 * Math.sin((t * TAU) / 31);
      const wrap = (v: number) => v % TAU;
      let front: [number, number, number, number] = [1, 0, -1e5, 0];
      if (gust) {
        const along = gust.from + (clock - gust.born) * 420;
        front = [gust.dx, gust.dy, along, gust.power];
      }
      ringData.fill(0);
      const ms = now();
      rings.forEach((r, i) => {
        const age = (ms - r.born) / 1000;
        const rise = Math.min(1, age / 0.15);
        ringData.set([r.x, r.y, age * r.pace, r.power * rise * rise * (3 - 2 * rise) * Math.exp(-age / 1.1)], i * 4);
      });
      const framed = optionsRef.current.windowFrame;
      const pane: [number, number, number, number] = [width * 0.52, height * 0.5, width * 0.42, height * 0.41];
      // the pane leans with the sun; on a tall, narrow wall the lean is capped so the window keeps its shape
      const leanCap = (0.3 * pane[2]) / pane[3];
      const lean = Math.max(-leanCap, Math.min(leanCap, 0.55 * tilt * ux));
      return {
        width,
        height,
        dpr,
        leaf: L,
        shift: [SHIFT_LEAVES * L * tilt * ux, SHIFT_LEAVES * L * tilt * uy],
        unit: [n00, n01, n01, n11],
        cell: CELL_SUNS * radius,
        azimuth: az,
        stretch,
        sunRadius: radius,
        wave: [wrap(t * TAU * 0.21), wrap(t * TAU * 0.13), wrap(t * TAU * 0.17), wrap(t * TAU * 0.9)],
        wind: [wx, wy, breeze, flutter],
        front,
        rings: ringData,
        hand: [hand.x, hand.y, Math.max(100, 6.4 * L), hand.open],
        drift: [0.45 * Math.sin(t * 0.031), 0.45 * Math.cos(t * 0.023)],
        pane,
        frame: [lean, Math.max(4, 0.26 * L), 1 + 2.5 * tilt, framed ? 1 : 0],
        shade: palette.shade,
        lit: palette.lit,
        ambient: palette.ambient,
        gain: palette.gain,
      };
    };

    const draw = () => {
      lastPaint = now();
      if (!painter.paint(scene())) {
        switchToDom();
        painter.paint(scene());
      }
    };

    // Is anything still moving that needs another frame?
    const busy = () => {
      if (!calm()) return true;
      const sunMoving = Math.abs(sun.az - sun.goalAz) > 1e-3 || Math.abs(sun.tilt - sun.goalTilt) > 1e-3;
      const handMoving =
        Math.abs(hand.open - hand.target) > 0.003 ||
        (!hand.inside && hand.target > 0) || // a finger's pool waits a moment, then closes
        Math.abs(hand.x - hand.tx) + Math.abs(hand.y - hand.ty) > 0.5;
      return rings.length > 0 || handMoving || sunMoving || drag !== null;
    };
    const awake = () => onScreen && !document.hidden;

    const tick = (ms: number) => {
      raf = 0;
      const recent = ms - lastInput < 1500 || rings.length > 0;
      // the breeze is slow: without input 30 frames a second are plenty
      if (!recent && lastPaint && ms - lastPaint < 30) {
        schedule();
        return;
      }
      const dt = lastTick ? Math.min(0.05, (ms - lastTick) / 1000) : 0;
      lastTick = ms;
      const o = optionsRef.current;
      if (!calm()) {
        clock += dt * o.speed;
        if (!gust && clock >= nextGust) {
          // a gust roughly along the wind, crossing the whole wall
          const a = 0.2 + 0.3 * Math.sin((clock * TAU) / 97) + (Math.random() - 0.5) * 0.7;
          const dx = Math.cos(a);
          const dy = Math.sin(a);
          const L = leaf();
          const ends = [0, width].flatMap((x) => [0, height].map((y) => x * dx + y * dy));
          gust = {
            dx,
            dy,
            from: Math.min(...ends) - 600,
            to: Math.max(...ends) + 600,
            born: clock,
            power: L * (1.2 + 0.6 * Math.random()),
          };
        }
        if (gust && gust.from + (clock - gust.born) * 420 > gust.to) {
          gust = null;
          nextGust = clock + 6 + 5 * Math.random();
        }
      }
      // the visitor's gusts fade out after three seconds
      for (let i = rings.length - 1; i >= 0; i--) if (ms - rings[i].born > 3200) rings.splice(i, 1);
      // the hand: follows the pointer quickly, opens and closes softly
      if (!hand.inside && hand.target > 0 && ms >= hand.letGoAt) hand.target = 0;
      const follow = 1 - Math.exp(-dt / 0.05);
      hand.x += (hand.tx - hand.x) * follow;
      hand.y += (hand.ty - hand.y) * follow;
      hand.open += (hand.target - hand.open) * (1 - Math.exp(-dt / 0.2));
      if (Math.abs(hand.open - hand.target) <= 0.003) hand.open = hand.target;
      // the sun: back to its own path some time after the visitor lets go
      if (!drag && ms - lastInput > IDLE_RETURN_MS) {
        sun.goalAz *= Math.exp(-dt / 2.5);
        sun.goalTilt *= Math.exp(-dt / 2.5);
      }
      const ease = 1 - Math.exp(-dt / (drag ? 0.08 : 0.35));
      sun.az += (sun.goalAz - sun.az) * ease;
      sun.tilt += (sun.goalTilt - sun.tilt) * ease;
      if (Math.abs(sun.goalAz) < 1e-3 && Math.abs(sun.az) < 1e-3) sun.az = sun.goalAz = 0;
      if (Math.abs(sun.goalTilt) < 1e-3 && Math.abs(sun.tilt) < 1e-3) sun.tilt = sun.goalTilt = 0;
      draw();
      schedule();
    };

    function schedule() {
      if (raf || !awake() || !busy()) {
        if (!busy()) lastTick = 0;
        return;
      }
      raf = requestAnimationFrame(tick);
    }
    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      lastTick = 0;
    };
    const refresh = () => {
      if (!awake()) {
        stop();
        return;
      }
      if (!raf) draw();
      schedule();
    };

    pokeRef.current = (recolor) => {
      if (recolor) palette = readPalette(root, probe, optionsRef.current);
      if (!optionsRef.current.interactive) {
        hand.inside = false;
        hand.target = 0;
        endDrag();
      }
      refresh();
    };

    // --- the visitor ---------------------------------------------------------------------------------------------
    const listeners = new AbortController();
    const { signal } = listeners;
    const plays = () => optionsRef.current.interactive;

    // Pointer position in the wrapper's CSS pixels, also when an ancestor scales it (CSS zoom or a transform)
    const locate = (e: PointerEvent): [number, number] => {
      const box = root.getBoundingClientRect();
      const zoom = root.offsetWidth > 0 ? box.width / root.offsetWidth : 1;
      return [(e.clientX - box.left) / zoom - root.clientLeft, (e.clientY - box.top) / zoom - root.clientTop];
    };
    const touchHand = (x: number, y: number) => {
      if (!hand.inside && hand.open < 0.05) {
        hand.x = x;
        hand.y = y;
      }
      hand.tx = x;
      hand.ty = y;
      hand.inside = true;
      hand.target = 1;
      lastInput = now();
    };
    const sendGust = (x: number, y: number) => {
      const L = leaf();
      const gentle = calm();
      rings.push({ x, y, born: now(), power: L * (gentle ? 0.6 : 2.4), pace: gentle ? 200 : 380 });
      if (rings.length > RINGS) rings.shift();
      lastInput = now();
    };
    const keepSelection = () => {
      if (!noSelect) return;
      root.style.userSelect = noSelect.user;
      root.style.setProperty("-webkit-user-select", noSelect.webkit);
      root.style.cursor = noSelect.cursor;
      noSelect = null;
    };
    const endDrag = () => {
      if (drag) {
        try {
          if (root.hasPointerCapture(drag.id)) root.releasePointerCapture(drag.id);
        } catch {
          // the pointer is already gone
        }
      }
      drag = null;
      keepSelection();
    };

    root.addEventListener(
      "pointermove",
      (e) => {
        if (!plays()) return;
        const [x, y] = locate(e);
        if (drag && e.pointerId === drag.id) {
          const dx = x - drag.x;
          const dy = y - drag.y;
          if (!drag.moved && Math.hypot(dx, dy) > 4) drag.moved = true;
          if (drag.moved) {
            sun.goalAz = Math.max(-MAX_TURN, Math.min(MAX_TURN, drag.az - dx * 0.006));
            sun.goalTilt = Math.max(-0.45, Math.min(0.45, drag.tilt + dy * 0.003));
          }
        }
        touchHand(x, y);
        schedule();
      },
      { passive: true, signal },
    );
    root.addEventListener(
      "pointerdown",
      (e) => {
        if (!plays()) return;
        if (e.pointerType === "mouse" && e.button !== 0) return;
        const [x, y] = locate(e);
        touchHand(x, y);
        if (pressOnControl(e.target, root)) {
          schedule();
          return;
        }
        sendGust(x, y);
        if (pressOnText(e.target, root)) {
          schedule();
          return;
        }
        drag = { id: e.pointerId, x, y, az: sun.goalAz, tilt: sun.goalTilt, moved: false };
        try {
          root.setPointerCapture(e.pointerId);
        } catch {
          // capture is a nicety: the drag still works inside the wrapper
        }
        if (!noSelect) {
          noSelect = {
            user: root.style.userSelect,
            webkit: root.style.getPropertyValue("-webkit-user-select"),
            cursor: root.style.cursor,
          };
          root.style.userSelect = "none";
          root.style.setProperty("-webkit-user-select", "none");
          root.style.cursor = "grabbing";
        }
        schedule();
      },
      { passive: true, signal },
    );
    const letGo = (e: PointerEvent) => {
      if (drag && e.pointerId === drag.id) endDrag();
      const mouseStillOver = e.pointerType === "mouse" && e.type === "pointerup";
      if (!mouseStillOver) {
        hand.inside = false;
        // a finger leaves its pool of light open a little longer
        hand.letGoAt = now() + (e.pointerType === "mouse" ? 0 : 700);
      }
      lastInput = now();
      schedule();
    };
    for (const type of ["pointerup", "pointercancel", "pointerleave"] as const) {
      root.addEventListener(type, letGo, { passive: true, signal });
    }
    root.addEventListener("lostpointercapture", (e) => drag && e.pointerId === drag.id && endDrag(), { passive: true, signal });
    root.addEventListener("selectstart", (e) => noSelect && e.preventDefault(), { signal });
    root.addEventListener(
      "keydown",
      (e) => {
        if (!plays() || e.target !== root || e.altKey || e.ctrlKey || e.metaKey) return;
        const step: Record<string, [number, number]> = {
          ArrowLeft: [0.16, 0],
          ArrowRight: [-0.16, 0],
          ArrowUp: [0, -0.08],
          ArrowDown: [0, 0.08],
        };
        if (e.key in step) {
          const [da, dt] = step[e.key];
          sun.goalAz = Math.max(-MAX_TURN, Math.min(MAX_TURN, sun.goalAz + da));
          sun.goalTilt = Math.max(-0.45, Math.min(0.45, sun.goalTilt + dt));
        } else if (e.key === "Enter" || e.key === " ") {
          sendGust(hand.inside ? hand.x : width * 0.5, hand.inside ? hand.y : height * 0.5);
        } else return;
        e.preventDefault();
        lastInput = now();
        schedule();
      },
      { signal },
    );

    // --- the page around it ---------------------------------------------------------------------------------------
    const sizeWatch = new ResizeObserver(() => {
      measure();
      if (!raf && awake()) draw();
    });
    sizeWatch.observe(root);

    const screenWatch = new IntersectionObserver(
      (entries) => {
        onScreen = entries.some((entry) => entry.isIntersecting);
        refresh();
      },
      { rootMargin: "80px" },
    );
    screenWatch.observe(root);

    const recolor = () => {
      palette = readPalette(root, probe, optionsRef.current);
      if (!raf && awake()) draw();
    };
    const themeWatch = new MutationObserver(recolor);
    for (const node of [document.documentElement, document.body]) {
      if (node) themeWatch.observe(node, { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-mode"] });
    }
    themeWatch.observe(root, { attributes: true, attributeFilter: ["class"] });
    schemeQuery.addEventListener("change", recolor, { signal });
    reduceQuery.addEventListener(
      "change",
      () => {
        reduced = reduceQuery.matches;
        gust = null;
        refresh();
      },
      { signal },
    );
    document.addEventListener("visibilitychange", refresh, { signal });

    canvas.addEventListener(
      "webglcontextlost",
      (e) => {
        e.preventDefault(); // lets the browser give the context back
        stop();
      },
      { signal },
    );
    canvas.addEventListener(
      "webglcontextrestored",
      () => {
        painter.dispose();
        painter = createGlPainter(canvas) ?? createDomPainter(layer);
        if (painter.kind === "dom") canvas.style.display = "none";
        refresh();
      },
      { signal },
    );

    measure();
    draw();
    schedule();

    return () => {
      listeners.abort();
      endDrag();
      stop();
      pokeRef.current = null;
      sizeWatch.disconnect();
      screenWatch.disconnect();
      themeWatch.disconnect();
      painter.dispose();
      canvas.style.display = "";
    };
  }, []);

  return (
    <div
      ref={rootRef}
      role={interactive ? "group" : undefined}
      aria-label={interactive ? label : undefined}
      tabIndex={interactive ? 0 : undefined}
      className={cn(
        "relative isolate min-h-80 w-full overflow-hidden bg-background text-foreground",
        // an outline, not a ring: an inset shadow would sit under the light
        interactive &&
          "cursor-grab focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground",
        className,
      )}
      // Horizontal drags turn the sun on touch screens; vertical swipes still scroll the page
      style={interactive ? { touchAction: "pan-y pinch-zoom", WebkitTapHighlightColor: "transparent", ...style } : style}
      {...rest}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 block size-full" />
      <div ref={layerRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" />
      {children}
    </div>
  );
}

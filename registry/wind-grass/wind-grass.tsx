"use client";
/**
 * Wind Through Grass Background (Dotmira catalog)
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

export type WindGrassProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  /**
   * Pace of the wind: how fast the gusts run over the field and the blades flutter. `0` holds the field still (what
   * visitors who prefer reduced motion see); the visitor can still play with it.
   * @default 1
   */
  speed?: number;
  /**
   * Strength and direction of the wind, from `-2` to `2`: positive blows to the right, negative to the left, `0` is a
   * calm day with only a light flutter.
   * @default 0.7
   */
  wind?: number;
  /**
   * How thick the grass grows, from `0.25` to `2`. The number of blades also follows the size of the field and the
   * power of the device, and drops by itself if drawing gets slow.
   * @default 1
   */
  density?: number;
  /**
   * Height of the nearest blades as a share of the default (about half of the wall), from `0.4` to `1.6`.
   * @default 1
   */
  grassHeight?: number;
  /**
   * Where the far edge of the field lies, as a share of the height from the top (`0.15`–`0.8`). Above it is open sky
   * for your content.
   * @default 0.46
   */
  horizon?: number;
  /**
   * Colour of the blades: a CSS colour or the name of a theme variable. On a dark theme it is dimmed into a night
   * field by itself.
   * @default "#4f8a3a"
   */
  color?: string;
  /**
   * Colour of the dry tips and seed heads of some blades: a CSS colour or the name of a theme variable.
   * @default "#d8c27c"
   */
  tipColor?: string;
  /**
   * Lets visitors play with the field. Moving the pointer (or a finger) parts the grass like a hand, and the parted
   * trail closes slowly behind it; a click or tap sends a gust that spreads out in a ring; dragging sideways (a
   * horizontal swipe on touch screens) turns the wind. Keyboard: the arrow keys part the grass, Shift with left or right
   * turns the wind, Enter or Space sends a gust. With reduced motion all of this still works, more gently.
   * @default true
   */
  interactive?: boolean;
  /**
   * Accessible name of the field while `interactive` is on (the wrapper is then a focusable group). Write it in the
   * language of your page and keep the keys in it.
   */
  label?: string;
  /**
   * Classes for the wrapper, added after `relative isolate w-full min-h-80 overflow-hidden`: its height, padding and
   * the layout of your content.
   */
  className?: string;
  /** What stands in front of the field: a heading, text, buttons. */
  children?: React.ReactNode;
};

type Rgb = [number, number, number];

type Settings = {
  speed: number;
  wind: number;
  density: number;
  grassHeight: number;
  horizon: number;
  color: string;
  tipColor: string;
  interactive: boolean;
};

type Look = {
  dark: boolean;
  sky: Rgb;
  /** the sky just above the far edge of the field; far blades fade into it */
  haze: Rgb;
  /** shadow between the stems */
  soil: Rgb;
  blade: Rgb;
  /** a second, drier tone some blades lean to */
  blade2: Rgb;
  tip: Rgb;
  /** light caught by a bent blade */
  sheen: Rgb;
  hazeAmount: number;
  tipAmount: number;
  /** how dark a blade is at its root, 0–1 */
  rootShade: number;
};

/** Blades of one planting, sorted from the far edge to the front. */
type Field = { data: Float32Array; count: number; version: number };

/** One frame, in CSS pixels of the wrapper (x to the right, y down). */
type Frame = {
  width: number;
  height: number;
  dpr: number;
  horizonY: number;
  maxHeight: number;
  bladeWidth: number;
  time: number;
  wind: number;
  gust: number;
  phase: number;
  flutter: number;
  /** x, y, strength, radius for every point of the hand's trail */
  trail: Float32Array;
  /** x, y, radius, strength for every gust ring */
  rings: Float32Array;
  field: Field;
  look: Look;
};

type Renderer = {
  kind: "gl" | "css";
  render: (frame: Frame) => void;
  release: () => void;
};

const TRAIL = 16; // points of the hand's trail kept at once (the newest is the hand itself)
const RINGS = 4; // gust rings sent by clicks
const SEGMENTS = 7; // a blade is a strip of this many segments
const DPR_CAP = 2;
const PIXEL_CAP = 2_400_000;
const AREA_PER_BLADE = 80; // CSS px² of the wall per blade at density 1
const MIN_BLADES = 500;
const MAX_BLADES = 16_000;
const TRAIL_LIFE = 2.6; // seconds for a parted trail to close
const TRAIL_STEP_PX = 10;
const TRAIL_STEP_MS = 45;
const RING_LIFE = 2.4;
const RING_GAP_MS = 340; // presses closer together than this send no new gust (at most three gusts a second)
const STEER_MAX = 2.2;
const FIRST_PHASE = 1.3; // the first frame (and a still poster) shows a gust front in the middle of the field
const FIRST_TIME = 4.2;
const FRONT_SCALE = 800; // px of the field per unit of the gust pattern
const DEFAULT_LABEL =
  "Field of grass in the wind. Arrow keys part the grass, Shift with left or right turns the wind, Enter or Space sends a gust.";

// ---------------------------------------------------------------------------------------------------------------
// The wind, shared by the shader and the fallback (the GLSL below mirrors these lines)

/** One running front of the gust pattern: a soft crest that comes round once per unit of k·g − v·phase. */
function crest(g: number, k: number, v: number, phase: number, offset: number, sharp: number): number {
  return (0.5 + 0.5 * Math.sin(6.2831853 * (g * k - phase * v + offset))) ** sharp;
}

/** Gust pressure at a place of the field: x in CSS px, depth 0 (far edge) to 1 (front). */
function gustAt(x: number, depth: number, phase: number): number {
  const g = x / FRONT_SCALE + depth * 0.18;
  return (
    crest(g, 1.2, 0.48, phase, 0, 6) + 0.65 * crest(g, 0.7, 0.3, phase, 0.41, 4) + 0.3 * crest(g + depth * 0.6, 2.6, 0.9, phase, 0.17, 3)
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Shaders (GLSL ES 1.00, run on WebGL2 and on WebGL1 with ANGLE_instanced_arrays)

const VERTEX_SOURCE = `
attribute vec2 aVert;    // along the blade 0..1, across -1..1
attribute vec4 aBlade;   // x 0..1, depth 0..1 (far..front), height factor, width factor
attribute vec4 aTrait;   // stiffness, phase 0..1, hue 0..1, tip 0..1
uniform vec2 uView;      // CSS px
uniform vec4 uField;     // horizon y, tallest blade, blade width, time
uniform vec4 uWind;      // wind (signed), gust amount, gust phase, flutter
uniform vec4 uTrail[${TRAIL}];  // x, y, strength, radius
uniform vec4 uRing[${RINGS}];   // x, y, radius, strength
varying float vT;
varying float vSide;
varying float vDepth;
varying float vHue;
varying float vTip;
varying float vSheen;
varying float vTurn;

float crest(float g, float k, float v, float off, float sharp) {
  return pow(0.5 + 0.5 * sin(6.2831853 * (g * k - uWind.z * v + off)), sharp);
}

void main() {
  float u = aBlade.y;
  float s = mix(0.2, 1.0, u);
  vec2 root = vec2(aBlade.x * uView.x, mix(uField.x, uView.y * 1.1, u));
  float H = uField.y * s * aBlade.z;

  // the wind: a steady push, gust fronts running over the field, a little flutter of each blade
  float g = root.x / ${FRONT_SCALE.toFixed(1)} + u * 0.18;
  float gust = crest(g, 1.2, 0.48, 0.0, 6.0) + 0.65 * crest(g, 0.7, 0.3, 0.41, 4.0) + 0.3 * crest(g + u * 0.6, 2.6, 0.9, 0.17, 3.0);
  float w = uWind.x;
  float flutter = sin(uField.w * (1.6 + aTrait.y * 1.3) + aTrait.y * 6.2831853 + root.x * 0.013);
  float force = w * (0.32 + uWind.y * gust) + uWind.w * flutter * (0.6 + 0.6 * gust) * (0.25 + 0.3 * abs(w));
  float press = 0.0;

  // the hand parts the grass; its trail closes slowly
  vec2 mid = root - vec2(0.0, H * 0.5);
  for (int i = 0; i < ${TRAIL}; i++) {
    vec4 p = uTrail[i];
    vec2 d = mid - p.xy;
    float r = max(p.w, 1.0);
    float near = p.z * exp(-(d.x * d.x + d.y * d.y * 0.3) / (r * r));
    force += near * 1.5 * d.x / (abs(d.x) + 0.18 * r);
    press += abs(near) * 0.7;
  }
  // gust rings run outwards from a click, flattened by the perspective of the field
  for (int i = 0; i < ${RINGS}; i++) {
    vec4 q = uRing[i];
    vec2 e = vec2(root.x - q.x, (root.y - q.y) * 2.4);
    float len = length(e) + 0.001;
    float x = (len - q.z) / max(24.0, q.z * 0.22);
    float hit = q.w * exp(-x * x);
    force += hit * 1.6 * e.x / len;
    press += hit * abs(e.y) / len * 0.9;
  }

  // a bent blade keeps its length: an arc of constant curvature; tall blades give way more easily
  float theta = clamp(force * mix(0.85, 1.2, aBlade.z - 0.6) / aTrait.x, -1.45, 1.45);
  float squash = 1.0 - 0.45 * clamp(press, 0.0, 1.0);
  float t = aVert.x;
  float a = theta * t;
  vec2 along = abs(theta) < 0.001 ? vec2(0.0, -t) : vec2((1.0 - cos(a)) / theta, -sin(a) / theta);
  along *= H;
  along.y *= squash;
  vec2 across = normalize(vec2(cos(a), sin(a) * squash));
  float width = uField.z * mix(0.4, 1.0, s) * aBlade.w * pow(1.0 - t, 0.75);
  vec2 pos = root + along + across * aVert.y * max(width, 0.55 * (1.0 - t)) * 0.5;

  gl_Position = vec4(pos.x / uView.x * 2.0 - 1.0, 1.0 - pos.y / uView.y * 2.0, 0.0, 1.0);
  vT = t;
  vSide = aVert.y;
  vDepth = u;
  vHue = aTrait.z;
  vTip = aTrait.w;
  vSheen = clamp(abs(theta) * 0.72 + clamp(press, 0.0, 1.0) * 0.45, 0.0, 1.0);
  vTurn = theta < 0.0 ? -1.0 : 1.0;
}
`;

const FRAGMENT_SOURCE = `
precision mediump float;
uniform vec3 uBlade;
uniform vec3 uBlade2;
uniform vec3 uTip;
uniform vec3 uSheen;
uniform vec3 uHaze;
uniform vec3 uTone;      // haze amount, tip amount, root shade
varying float vT;
varying float vSide;
varying float vDepth;
varying float vHue;
varying float vTip;
varying float vSheen;
varying float vTurn;

void main() {
  vec3 c = mix(uBlade, uBlade2, vHue);
  c *= mix(uTone.z, 1.0, smoothstep(0.0, 0.55, vT));                  // shade down among the stems
  c = mix(c, uTip, smoothstep(0.55, 1.0, vT) * vTip * uTone.y);        // dry tips and seed heads
  c *= 0.93 + 0.09 * vSide * vTurn;                                    // folded along the midrib
  c += uSheen * pow(vSheen, 1.4) * smoothstep(0.15, 0.85, vT);         // a bent blade shows its pale side
  float far = 1.0 - vDepth;
  c = mix(c, uHaze, far * far * uTone.x);
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}
`;

// ---------------------------------------------------------------------------------------------------------------
// Planting: the blades of a field, from a fixed seed so the field looks the same on every load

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

function plant(count: number, version: number): Field {
  const rnd = seeded(20261211);
  const rows: number[][] = [];
  for (let i = 0; i < count; i++) {
    const depth = rnd() ** 1.7; // far rows look smaller, so they need more blades
    const tall = 0.62 + rnd() * 0.55;
    rows.push([
      -0.04 + rnd() * 1.08,
      depth,
      tall,
      0.7 + rnd() * 0.6,
      (0.8 + rnd() * 0.5) * (1.2 - 0.3 * tall),
      rnd(),
      rnd(),
      rnd() < 0.35 ? 0.55 + rnd() * 0.45 : rnd() * 0.2,
    ]);
  }
  rows.sort((a, b) => a[1] - b[1]);
  const data = new Float32Array(count * 8);
  rows.forEach((row, i) => data.set(row, i * 8));
  return { data, count, version };
}

// ---------------------------------------------------------------------------------------------------------------
// WebGL renderer: every blade is one instance of a short strip, bent in the vertex shader

const CONTEXT_OPTIONS: WebGLContextAttributes = {
  alpha: true, // the sky and the shadow between the stems are a CSS layer under the canvas
  premultipliedAlpha: true,
  antialias: true, // far blades are a pixel or two wide
  depth: false,
  stencil: false,
  preserveDrawingBuffer: false,
  powerPreference: "low-power",
};
const ATTRIBUTES = ["aVert", "aBlade", "aTrait"]; // aVert first: attribute 0 must not be per instance on some WebGL1 drivers
const UNIFORMS = ["uView", "uField", "uWind", "uTrail[0]", "uRing[0]", "uBlade", "uBlade2", "uTip", "uSheen", "uHaze", "uTone"];

/** Compiles both shaders and links them; null if the driver refuses either. */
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

  // one strip, many blades: WebGL2 does it natively, WebGL1 through its (nearly universal) extension
  let perInstance: ((slot: number, divisor: number) => void) | null = null;
  let drawMany: ((vertices: number, instances: number) => void) | null = null;
  if (modern) {
    const g2 = modern;
    perInstance = (slot, divisor) => g2.vertexAttribDivisor(slot, divisor);
    drawMany = (vertices, instances) => g2.drawArraysInstanced(g2.TRIANGLE_STRIP, 0, vertices, instances);
  } else {
    const angle = gl.getExtension("ANGLE_instanced_arrays");
    if (angle) {
      perInstance = (slot, divisor) => angle.vertexAttribDivisorANGLE(slot, divisor);
      drawMany = (vertices, instances) => angle.drawArraysInstancedANGLE(gl.TRIANGLE_STRIP, 0, vertices, instances);
    }
  }
  if (!perInstance || !drawMany) return null;
  const program = buildProgram(gl);
  if (!program) return null;

  // the strip: SEGMENTS + 1 pairs of points from the root (t = 0) to the tip (t = 1), left and right of the midrib
  const strip = new Float32Array((SEGMENTS + 1) * 4);
  for (let i = 0; i <= SEGMENTS; i++) strip.set([i / SEGMENTS, -1, i / SEGMENTS, 1], i * 4);
  const stripVertices = (SEGMENTS + 1) * 2;
  const stripBuffer = gl.createBuffer();
  const bladeBuffer = gl.createBuffer();
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, stripBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, strip, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  perInstance(0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, bladeBuffer);
  for (const slot of [1, 2]) {
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, 4, gl.FLOAT, false, 32, (slot - 1) * 16); // 8 floats per blade
    perInstance(slot, 1);
  }
  gl.disable(gl.DEPTH_TEST); // blades are planted far to near, so later ones simply cover earlier ones
  gl.disable(gl.BLEND);
  const where = new Map<string, WebGLUniformLocation | null>(UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)]));
  const at = (name: string) => where.get(name) ?? null;
  let planted = -1;
  const draw = drawMany;

  return {
    kind: "gl",
    render(f) {
      if (gl.isContextLost()) return; // the restore listener builds a new renderer
      const pxW = Math.max(1, Math.round(f.width * f.dpr));
      const pxH = Math.max(1, Math.round(f.height * f.dpr));
      if (canvas.width !== pxW || canvas.height !== pxH) {
        canvas.width = pxW;
        canvas.height = pxH;
      }
      gl.viewport(0, 0, pxW, pxH);
      if (planted !== f.field.version) {
        gl.bindBuffer(gl.ARRAY_BUFFER, bladeBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, f.field.data, gl.STATIC_DRAW);
        planted = f.field.version;
      }
      const tone = f.look;
      gl.uniform2f(at("uView"), f.width, f.height);
      gl.uniform4f(at("uField"), f.horizonY, f.maxHeight, f.bladeWidth, f.time);
      gl.uniform4f(at("uWind"), f.wind, f.gust, f.phase, f.flutter);
      gl.uniform4fv(at("uTrail[0]"), f.trail);
      gl.uniform4fv(at("uRing[0]"), f.rings);
      gl.uniform3fv(at("uBlade"), tone.blade);
      gl.uniform3fv(at("uBlade2"), tone.blade2);
      gl.uniform3fv(at("uTip"), tone.tip);
      gl.uniform3fv(at("uSheen"), tone.sheen);
      gl.uniform3fv(at("uHaze"), tone.haze);
      gl.uniform3f(at("uTone"), tone.hazeAmount, tone.tipAmount, tone.rootShade);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      draw(stripVertices, f.field.count);
    },
    release() {
      if (gl.isContextLost()) return;
      gl.deleteBuffer(stripBuffer);
      gl.deleteBuffer(bladeBuffer);
      gl.deleteProgram(program);
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Renderer without WebGL: bands of SVG grass in tiles, each tile leaning with the wind at its place

/** "rgb(r g b / a)" from sRGB 0–1. */
const rgba = (c: Rgb, alpha = 1) =>
  `rgb(${c.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255)).join(" ")} / ${Math.min(1, Math.max(0, alpha))})`;

const lum = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const scaleRgb = (a: Rgb, k: number): Rgb => [a[0] * k, a[1] * k, a[2] * k];
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const BANDS = [0.02, 0.15, 0.36, 0.62, 0.92]; // depth of each band of tiles in the fallback
let fallbackIds = 0;

/** Bend of a blade at a place, as in the vertex shader: angle (radians, positive leans right) and press 0–1. */
function bendAt(f: Frame, x: number, depth: number, tall: number): [number, number] {
  const rootY = f.horizonY + (f.height * 1.1 - f.horizonY) * depth;
  const H = f.maxHeight * (0.2 + 0.8 * depth) * tall;
  const gust = gustAt(x, depth, f.phase);
  let force = f.wind * (0.32 + f.gust * gust) + f.flutter * Math.sin(f.time * 2.2 + x * 0.013) * (0.6 + 0.6 * gust) * (0.25 + 0.3 * Math.abs(f.wind));
  let press = 0;
  const midY = rootY - H * 0.5;
  for (let i = 0; i < TRAIL; i++) {
    const r = Math.max(1, f.trail[i * 4 + 3]);
    const dx = x - f.trail[i * 4];
    const dy = midY - f.trail[i * 4 + 1];
    const near = f.trail[i * 4 + 2] * Math.exp(-(dx * dx + dy * dy * 0.3) / (r * r));
    force += (near * 1.5 * dx) / (Math.abs(dx) + 0.18 * r);
    press += Math.abs(near) * 0.7;
  }
  for (let i = 0; i < RINGS; i++) {
    const ex = x - f.rings[i * 4];
    const ey = (rootY - f.rings[i * 4 + 1]) * 2.4;
    const len = Math.hypot(ex, ey) + 0.001;
    const q = (len - f.rings[i * 4 + 2]) / Math.max(24, f.rings[i * 4 + 2] * 0.22);
    const hit = f.rings[i * 4 + 3] * Math.exp(-q * q);
    force += (hit * 1.6 * ex) / len;
    press += (hit * Math.abs(ey)) / len * 0.9;
  }
  return [Math.min(1.45, Math.max(-1.45, force)), Math.min(1, press)];
}

function makeCssRenderer(host: HTMLDivElement): Renderer {
  type Tile = { el: HTMLDivElement; sheen: SVGPathElement | null; x: number; depth: number };
  let tiles: Tile[] = [];
  let laid = "";
  let painted = "";
  const uid = `wg${++fallbackIds}`;

  const lay = (f: Frame) => {
    const columns = Math.max(5, Math.min(14, Math.round(f.width / 80)));
    const step = f.width / columns;
    const rnd = seeded(7 + columns);
    const parts: string[] = [];
    const where: Array<{ x: number; depth: number }> = [];
    BANDS.forEach((depth, b) => {
      const rootY = f.horizonY + (f.height * 1.1 - f.horizonY) * depth;
      const H = f.maxHeight * (0.2 + 0.8 * depth) * 1.12;
      const blades = Math.round(22 + (1 - depth) * 26);
      for (let c = -1; c <= columns; c++) {
        const left = (c - 0.3) * step;
        let d = "";
        for (let i = 0; i < blades; i++) {
          const bx = rnd() * 100;
          const top = 100 - (58 + rnd() * 42);
          const lean = (rnd() - 0.5) * 9;
          const w = (1.1 + rnd() * 1.4) * (0.5 + depth);
          d +=
            `M${(bx - w).toFixed(1)} 100Q${(bx + lean * 0.3).toFixed(1)} ${(top + 40).toFixed(1)} ${(bx + lean).toFixed(1)} ${top.toFixed(1)}` +
            `Q${(bx + lean * 0.3 + w * 0.4).toFixed(1)} ${(top + 40).toFixed(1)} ${(bx + w).toFixed(1)} 100Z`;
        }
        const gid = `${uid}-${b}`;
        parts.push(
          `<div style="position:absolute;left:${left.toFixed(1)}px;top:${(rootY - H).toFixed(1)}px;width:${(step * 1.6).toFixed(1)}px;` +
            `height:${(H + 2).toFixed(1)}px;transform-origin:50% 100%;will-change:transform;">` +
            `<svg viewBox="0 0 100 100" preserveAspectRatio="none" style="display:block;width:100%;height:100%;overflow:visible">` +
            `<path d="${d}" fill="url(#${gid})"/><path d="${d}" fill="url(#${uid}-s)" data-sheen="" opacity="0"/></svg></div>`,
        );
        where.push({ x: left + step * 0.8, depth });
      }
    });
    // blades rise out of the shadow between the stems (no hard line at the root); the sheen lies on their upper part
    const defs =
      BANDS.map(
        (_, b) =>
          `<linearGradient id="${uid}-${b}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-opacity="0"/>` +
          `<stop offset="0.22"/><stop offset="0.6"/><stop offset="1"/></linearGradient>`,
      ).join("") +
      `<linearGradient id="${uid}-s" x1="0" y1="1" x2="0" y2="0"><stop offset="0.3" stop-opacity="0"/><stop offset="1"/></linearGradient>`;
    host.innerHTML = `<svg aria-hidden="true" width="0" height="0" style="position:absolute"><defs>${defs}</defs></svg>${parts.join("")}`;
    const els = Array.from(host.children).slice(1) as HTMLDivElement[];
    tiles = els.map((el, i) => ({ el, sheen: el.querySelector("path[data-sheen]"), x: where[i].x, depth: where[i].depth }));
    painted = "";
  };

  return {
    kind: "css",
    render(f) {
      const grid = `${Math.round(f.width)}:${Math.round(f.height)}:${Math.round(f.horizonY)}:${Math.round(f.maxHeight)}`;
      if (grid !== laid) {
        laid = grid;
        lay(f);
      }
      const k = f.look;
      const tone = `${rgba(k.blade)}${rgba(k.tip)}${rgba(k.haze)}${rgba(k.sheen)}`;
      if (tone !== painted) {
        painted = tone;
        const svg = host.firstElementChild;
        BANDS.forEach((depth, b) => {
          const far = (1 - depth) ** 2 * k.hazeAmount;
          const body = mixRgb(mixRgb(k.blade, k.blade2, 0.35), k.haze, far);
          const stops = svg?.querySelectorAll(`#${uid}-${b} stop`);
          const shade = mixRgb(scaleRgb(body, k.rootShade), k.haze, far);
          const colours = [shade, shade, body, mixRgb(mixRgb(body, k.tip, 0.45 * k.tipAmount), k.haze, far)];
          stops?.forEach((stop, i) => stop.setAttribute("stop-color", rgba(colours[i])));
        });
        svg?.querySelectorAll(`#${uid}-s stop`).forEach((stop) => stop.setAttribute("stop-color", rgba(k.sheen)));
      }
      for (const tile of tiles) {
        const [theta, press] = bendAt(f, tile.x, tile.depth, 1);
        const lean = theta * 0.62;
        tile.el.style.transform = `skewX(${(-lean * 57.2958).toFixed(2)}deg) scaleY(${(Math.cos(lean * 0.6) * (1 - 0.4 * press)).toFixed(3)})`;
        tile.sheen?.setAttribute("opacity", (Math.min(1, Math.abs(theta) * 0.72 + press * 0.45) ** 1.4 * 0.55).toFixed(3));
      }
    },
    release() {
      host.replaceChildren();
      tiles = [];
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

function readLook(root: HTMLElement, read: ReadColour, s: Settings): Look {
  const theme = getComputedStyle(root);
  const night = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const resolve = (value: string): Rgb | null =>
    value.trim().startsWith("--") ? read(theme.getPropertyValue(value.trim())) : read(value);
  // the wrapper paints bg-background / text-foreground, so these work with v3 (bare HSL) and v4 (any colour) tokens
  const page: Rgb = read(theme.backgroundColor) ?? resolve("--background") ?? (night ? [0.05, 0.05, 0.06] : [1, 1, 1]);
  const ink: Rgb = read(theme.color) ?? resolve("--foreground") ?? (night ? [0.95, 0.95, 0.95] : [0.05, 0.05, 0.06]);
  const grass: Rgb = resolve(s.color) ?? [0.31, 0.54, 0.23];
  const straw: Rgb = resolve(s.tipColor) ?? [0.85, 0.76, 0.49];
  const dark = lum(page) <= 0.42;
  if (dark) {
    // a moonlit field: blades a little dimmer than by day, a cool silver sheen on the bends, a dark sky with a faint
    // glow over the horizon, so every stroke of the wind still reads against the page
    return {
      dark,
      sky: mixRgb(page, mixRgb(ink, [0.62, 0.74, 0.92], 0.5), 0.09),
      haze: mixRgb(mixRgb(page, ink, 0.2), mixRgb(grass, [0.62, 0.74, 0.92], 0.4), 0.18),
      soil: mixRgb(page, scaleRgb(grass, 0.2), 0.5),
      blade: scaleRgb(grass, 0.82),
      blade2: scaleRgb(mixRgb(grass, straw, 0.32), 0.78),
      tip: scaleRgb(straw, 0.86),
      sheen: scaleRgb(mixRgb(ink, [0.72, 0.84, 1], 0.5), 0.58),
      hazeAmount: 0.5,
      tipAmount: 0.95,
      rootShade: 0.4,
    };
  }
  // a summer day: a pale sky with a touch of blue, warm light on the bends
  return {
    dark,
    sky: mixRgb(page, [0.86, 0.92, 0.97], 0.22),
    haze: mixRgb(mixRgb(page, grass, 0.16), [0.82, 0.88, 0.94], 0.3),
    soil: mixRgb(scaleRgb(grass, 0.42), ink, 0.12),
    blade: grass,
    blade2: mixRgb(grass, straw, 0.38),
    tip: straw,
    sheen: [0.4, 0.4, 0.33],
    hazeAmount: 0.58,
    tipAmount: 1,
    rootShade: 0.5,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// The field at work: clock, wind, hand, gusts and the page around it

const clampTo = (value: number, low: number, high: number, otherwise: number) =>
  Number.isFinite(value) ? Math.min(high, Math.max(low, value)) : otherwise;

const CONTROLS = "a,button,input,select,textarea,label,summary,[contenteditable],[role=button],[role=link]";

/**
 * What a press landed on: a control keeps its own meaning (no gust, no steering); text still sends a gust but is not
 * dragged, so it can be selected; anything else is the field.
 */
function pressedOn(target: EventTarget | null, root: HTMLElement): "control" | "text" | "field" {
  if (!(target instanceof Element) || target === root) return "field";
  if (target.closest(CONTROLS)) return "control";
  const ownText = Array.from(target.childNodes).some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? "").trim() !== "");
  return ownText ? "text" : "field";
}

type Mark = { x: number; y: number; born: number };

type Parts = {
  root: HTMLDivElement;
  canvas: HTMLCanvasElement;
  host: HTMLDivElement;
  ground: HTMLDivElement;
  settings: { current: Settings };
  nudge: { current: ((recolour: boolean) => void) | null };
};

/** Starts the field in its wrapper; returns the cleanup. Runs only in the browser (from an effect). */
function startField({ root, canvas, host, ground, settings, nudge }: Parts): () => void {
  const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
  const read = colourReader();
  const opts = () => settings.current;
  let reduced = reduceQuery.matches;

  let painter: Renderer = makeGlRenderer(canvas) ?? makeCssRenderer(host);
  const showCanvas = () => {
    canvas.style.display = painter.kind === "gl" ? "" : "none";
  };
  showCanvas();

  let look = readLook(root, read, opts());
  const size = { w: 1, h: 1, dpr: 1 };
  const air = { time: FIRST_TIME, phase: FIRST_PHASE, wind: opts().wind, steer: 0 };
  const hand = { x: 0, y: 0, tx: 0, ty: 0, inside: false, power: 0 };
  const loop = { raf: 0, tick: 0, drawn: 0, callback: 0, input: -Infinity, onScreen: true };
  const pace = { quality: (navigator.hardwareConcurrency || 8) <= 4 ? 0.7 : 1, gap: 16, slow: 0 };
  let field: Field = { data: new Float32Array(0), count: 0, version: 0 };
  let drag: { id: number; x: number; moved: boolean } | null = null;
  let held: { userSelect: string; webkitUserSelect: string; cursor: string } | null = null;
  const marks: Mark[] = [];
  const gusts: Mark[] = [];
  const trail = new Float32Array(TRAIL * 4);
  const rings = new Float32Array(RINGS * 4);
  const clock = () => performance.now();
  const still = () => reduced || opts().speed <= 0;
  const handReach = () => Math.max(36, Math.min(90, Math.min(size.w, size.h) * 0.11));

  const replant = (force = false) => {
    const o = opts();
    const target = Math.round(clampTo((size.w * size.h * o.density * pace.quality) / AREA_PER_BLADE, MIN_BLADES, MAX_BLADES, 4000));
    // small changes of size keep the planting (the blades are placed in shares of the field, not in pixels)
    if (!force && field.count > 0 && Math.abs(target - field.count) < field.count * 0.15) return;
    field = plant(target, field.version + 1);
  };
  const resize = () => {
    size.w = Math.max(1, root.clientWidth);
    size.h = Math.max(1, root.clientHeight);
    let ratio = Math.min(window.devicePixelRatio || 1, DPR_CAP);
    if (size.w * size.h * ratio * ratio > PIXEL_CAP) ratio = Math.sqrt(PIXEL_CAP / (size.w * size.h));
    size.dpr = ratio;
    replant();
  };
  const paintGround = () => {
    const h = opts().horizon * 100;
    ground.style.background =
      `linear-gradient(to bottom, ${rgba(look.sky)} 0%, ${rgba(look.haze)} ${h.toFixed(1)}%, ` +
      `${rgba(mixRgb(look.haze, look.soil, 0.6))} ${(h + (100 - h) * 0.14).toFixed(1)}%, ${rgba(look.soil)} 100%)`;
  };

  // A trail mark rises in 0.12 s (no snapping), holds, then closes over TRAIL_LIFE with a small swing past upright
  const markPower = (age: number) => {
    const rise = smooth(0, 0.12, age);
    const swing = age > 0.6 ? -0.14 * Math.sin((age - 0.6) * 4.2) * Math.exp(-(age - 0.6) * 1.6) : 0;
    return rise * (1 - smooth(0.25, TRAIL_LIFE, age) + swing);
  };
  const gustPower = (age: number) => smooth(0, 0.08, age) * (1 - smooth(0.2, RING_LIFE, age)) * (still() ? 0.6 : 1);

  const compose = (): Frame => {
    const o = opts();
    const t = clock();
    const r = handReach();
    trail.fill(0);
    trail.set([hand.x, hand.y, hand.power, r], 0); // the hand itself, then its trail from the newest mark back
    for (let i = 1; i < TRAIL && i <= marks.length; i++) {
      const m = marks[marks.length - i];
      trail.set([m.x, m.y, markPower((t - m.born) / 1000) * 0.85, r], i * 4);
    }
    rings.fill(0);
    gusts.forEach((g, i) => {
      const age = (t - g.born) / 1000;
      rings.set([g.x, g.y, age * Math.max(size.w, size.h) * 0.55, gustPower(age)], i * 4);
    });
    return {
      width: size.w,
      height: size.h,
      dpr: size.dpr,
      horizonY: size.h * o.horizon,
      maxHeight: size.h * 0.5 * o.grassHeight,
      bladeWidth: Math.max(2.6, Math.min(5.2, size.w / 230)),
      time: air.time,
      wind: air.wind,
      gust: 0.55 + 0.3 * Math.min(1.5, Math.abs(air.wind)),
      phase: air.phase,
      flutter: still() ? 0.06 : 0.12,
      trail,
      rings,
      field,
      look,
    };
  };
  const draw = () => {
    loop.drawn = clock();
    painter.render(compose());
  };

  // with reduced motion the field only moves while something the visitor did is still settling
  const settling = () => {
    const t = clock();
    return (
      drag !== null ||
      gusts.length > 0 ||
      marks.some((m) => t - m.born < (TRAIL_LIFE + 1.6) * 1000) ||
      air.steer !== 0 ||
      Math.abs(air.wind - (opts().wind + air.steer)) > 0.002 ||
      Math.abs(hand.power - (hand.inside ? 1 : 0)) > 0.004 ||
      Math.abs(hand.tx - hand.x) + Math.abs(hand.ty - hand.y) > 0.3
    );
  };
  const watched = () => loop.onScreen && !document.hidden;

  const frame = (now: number) => {
    loop.raf = 0;
    // keep within the power of the device: when frames keep arriving late, plant fewer blades
    if (loop.callback && painter.kind === "gl" && !still()) {
      pace.gap += (now - loop.callback - pace.gap) * 0.05;
      pace.slow = pace.gap > 42 ? pace.slow + 1 : 0;
      if (pace.slow > 90 && pace.quality > 0.36) {
        pace.quality *= 0.72;
        pace.slow = 0;
        pace.gap = 16;
        replant(true);
      }
    }
    loop.callback = now;
    // nobody playing: the sway is slow, 30 frames a second are plenty
    if (now - loop.input > 1500 && !drag && loop.drawn && now - loop.drawn < 30) {
      schedule();
      return;
    }
    const dt = loop.tick ? Math.min(0.05, (now - loop.tick) / 1000) : 0;
    loop.tick = now;
    const o = opts();
    if (!still()) {
      air.time += dt * o.speed;
      air.phase += dt * o.speed * air.wind; // the gust fronts travel the way the wind blows
    }
    if (!drag) {
      air.steer *= Math.exp(-dt / 2.6); // a turned wind slowly goes back to its own way
      if (Math.abs(air.steer) < 0.004) air.steer = 0;
    }
    const aim = clampTo(o.wind + air.steer, -STEER_MAX, STEER_MAX, 0);
    air.wind += (aim - air.wind) * (1 - Math.exp(-dt / 0.35));
    const glide = 1 - Math.exp(-dt / 0.05);
    hand.x += (hand.tx - hand.x) * glide;
    hand.y += (hand.ty - hand.y) * glide;
    hand.power += ((hand.inside ? 1 : 0) - hand.power) * (1 - Math.exp(-dt / (hand.inside ? 0.12 : 0.6)));
    const t = clock();
    while (marks.length > 0 && t - marks[0].born > (TRAIL_LIFE + 1.6) * 1000) marks.shift();
    while (gusts.length > 0 && t - gusts[0].born > RING_LIFE * 1000) gusts.shift();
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
  let lastMark: Mark = { x: -1e4, y: -1e4, born: -Infinity };
  const touch = (x: number, y: number, jump: boolean) => {
    hand.tx = x;
    hand.ty = y;
    if (jump) {
      hand.x = x;
      hand.y = y;
    }
    hand.inside = true;
    const t = clock();
    loop.input = t;
    if (Math.hypot(x - lastMark.x, y - lastMark.y) > TRAIL_STEP_PX || t - lastMark.born > TRAIL_STEP_MS) {
      lastMark = { x, y, born: t };
      marks.push(lastMark);
      if (marks.length > TRAIL * 2) marks.splice(0, marks.length - TRAIL * 2);
    }
  };
  const letGo = () => {
    if (!hand.inside) return;
    hand.inside = false;
    lastMark = { x: hand.x, y: hand.y, born: clock() }; // the hand's last place closes like the rest of the trail
    marks.push(lastMark);
  };
  let lastGust = -Infinity;
  const gustFrom = (x: number, y: number) => {
    const t = clock();
    loop.input = t;
    if (t - lastGust < RING_GAP_MS) return;
    lastGust = t;
    if (gusts.length >= RINGS) gusts.shift();
    gusts.push({ x, y, born: t });
  };
  // while a drag is on, nothing on the page gets selected; the wrapper's own styles come back afterwards
  const holdSelection = () => {
    if (held) return;
    held = {
      userSelect: root.style.getPropertyValue("user-select"),
      webkitUserSelect: root.style.getPropertyValue("-webkit-user-select"),
      cursor: root.style.getPropertyValue("cursor"),
    };
    for (const prop of ["user-select", "-webkit-user-select"]) root.style.setProperty(prop, "none");
    root.style.setProperty("cursor", "grabbing");
  };
  const freeSelection = () => {
    if (!held) return;
    root.style.setProperty("user-select", held.userSelect);
    root.style.setProperty("-webkit-user-select", held.webkitUserSelect);
    root.style.setProperty("cursor", held.cursor);
    held = null;
  };
  const endDrag = () => {
    const id = drag?.id;
    drag = null;
    if (id !== undefined && root.hasPointerCapture?.(id)) {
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
      const dx = x - drag.x;
      if (Math.abs(dx) > 4) drag.moved = true;
      // dragging turns the wind the way the hand goes
      if (drag.moved) air.steer = clampTo(air.steer + (dx / size.w) * 5, -STEER_MAX, STEER_MAX, 0);
      drag.x = x;
    }
    touch(x, y, !hand.inside);
    schedule();
  });
  listen("pointerdown", (e) => {
    if (!enabled() || (e.pointerType === "mouse" && e.button !== 0)) return;
    const [x, y] = toLocal(e);
    touch(x, y, !hand.inside);
    const kind = pressedOn(e.target, root);
    if (kind !== "control") gustFrom(x, y);
    if (kind === "field") {
      drag = { id: e.pointerId, x, moved: false };
      try {
        root.setPointerCapture(e.pointerId);
      } catch {
        // without capture the wind still turns while the pointer stays over the field
      }
      holdSelection();
    }
    schedule();
  });
  const lift = (e: PointerEvent) => {
    if (drag && drag.id === e.pointerId) endDrag();
    // a lifted finger or a mouse gone: the parted grass closes behind
    if (e.pointerType !== "mouse" || e.type !== "pointerup") letGo();
    loop.input = clock();
    schedule();
  };
  listen("pointerup", lift);
  listen("pointercancel", lift);
  listen("pointerleave", lift);
  listen("lostpointercapture", (e) => {
    if (drag && drag.id === e.pointerId) endDrag();
  });
  listen("selectstart", (e) => held && e.preventDefault(), false);
  listen(
    "keydown",
    (e) => {
      if (!enabled() || e.target !== root || e.altKey || e.ctrlKey || e.metaKey) return;
      const o = opts();
      const sx = hand.inside ? hand.tx : size.w / 2;
      const sy = hand.inside ? hand.ty : size.h * (o.horizon + (1 - o.horizon) * 0.55);
      const dx = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
      const dy = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
      if (dx && e.shiftKey) {
        air.steer = clampTo(air.steer + dx * 0.6, -STEER_MAX, STEER_MAX, 0);
      } else if (dx || dy) {
        if (!hand.inside) touch(sx, sy, true);
        const nx = clampTo(sx + dx * Math.max(24, size.w / 12), 0, size.w, size.w / 2);
        const ny = clampTo(sy + dy * Math.max(16, size.h / 14), 0, size.h, size.h / 2);
        touch(nx, ny, false);
      } else if (e.key === "Enter" || e.key === " ") {
        gustFrom(sx, sy);
      } else if (e.key === "Escape" && hand.inside) {
        letGo();
      } else {
        return;
      }
      e.preventDefault();
      loop.input = clock();
      schedule();
    },
    false,
  );
  listen("blur", letGo);

  // --- the page around it ------------------------------------------------------------------------------------------
  const sizeWatch = new ResizeObserver(() => {
    resize();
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
      resume();
    },
    { signal },
  );
  document.addEventListener("visibilitychange", resume, { signal });
  canvas.addEventListener(
    "webglcontextlost",
    (e) => {
      e.preventDefault(); // lets the browser hand the context back
      pause();
    },
    { signal },
  );
  canvas.addEventListener(
    "webglcontextrestored",
    () => {
      painter.release();
      painter = makeGlRenderer(canvas) ?? makeCssRenderer(host);
      showCanvas();
      resume();
    },
    { signal },
  );

  nudge.current = (colours) => {
    if (colours) look = readLook(root, read, opts());
    paintGround();
    replant();
    if (!opts().interactive) {
      hand.inside = false;
      endDrag();
    }
    resume();
  };

  resize();
  paintGround();
  hand.x = hand.tx = size.w / 2;
  hand.y = hand.ty = size.h * 0.7;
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
    painter.release();
    canvas.style.display = "";
    ground.style.background = "";
  };
}

/**
 * Background of a field of tall grass seen from the side and a little above. Thousands of blades sway, gusts run over
 * the field in fronts and the bent blades show their pale side. The pointer parts the grass like a hand and the trail
 * slowly closes, a click sends a gust spreading in a ring, dragging turns the wind. Renders `children` above the
 * field; WebGL with a CSS fallback.
 */
export function WindGrass({
  speed = 1,
  wind = 0.7,
  density = 1,
  grassHeight = 1,
  horizon = 0.46,
  color = "#4f8a3a",
  tipColor = "#d8c27c",
  interactive = true,
  label = DEFAULT_LABEL,
  className,
  style,
  children,
  ...rest
}: WindGrassProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const hostRef = React.useRef<HTMLDivElement>(null);
  const groundRef = React.useRef<HTMLDivElement>(null);
  const current: Settings = {
    speed: clampTo(speed, 0, 4, 1),
    wind: clampTo(wind, -2, 2, 0.7),
    density: clampTo(density, 0.25, 2, 1),
    grassHeight: clampTo(grassHeight, 0.4, 1.6, 1),
    horizon: clampTo(horizon, 0.15, 0.8, 0.46),
    color,
    tipColor,
    interactive,
  };
  const settingsRef = React.useRef(current);
  const nudgeRef = React.useRef<((recolour: boolean) => void) | null>(null);

  // new props reach the running field without restarting it
  React.useEffect(() => {
    const was = settingsRef.current;
    settingsRef.current = current;
    nudgeRef.current?.(was.color !== current.color || was.tipColor !== current.tipColor);
  });

  React.useEffect(() => {
    const [root, canvas, host, ground] = [rootRef.current, canvasRef.current, hostRef.current, groundRef.current];
    if (!root || !canvas || !host || !ground) return;
    return startField({ root, canvas, host, ground, settings: settingsRef, nudge: nudgeRef });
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
      // horizontal drags turn the wind on touch screens; vertical swipes still scroll the page
      style={interactive ? { touchAction: "pan-y pinch-zoom", WebkitTapHighlightColor: "transparent", ...style } : style}
      {...rest}
    >
      <div ref={groundRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 block size-full" />
      <div ref={hostRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" />
      {children}
    </div>
  );
}

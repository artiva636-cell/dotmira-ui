"use client";
/**
 * Glass Block Wall Background (Dotmira catalog)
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

export type GlassBlockWallProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  /**
   * Pace of the shapes drifting behind the wall and of the torch that wanders there on its own: `2` is twice as
   * fast. `0` holds a still scene (what visitors who prefer reduced motion see); the visitor can still play with it.
   * @default 1
   */
  speed?: number;
  /**
   * Side of one glass block in CSS pixels, mortar joint included (40–200). On a narrow wall the blocks shrink so
   * that at least four and a half fit across.
   * @default 96
   */
  blockSize?: number;
  /**
   * How strongly every block bends what is behind it, from `0` (flat clear glass) to `1` (thick pressed glass
   * with a pillow face, a bevelled rim and a wavy pattern).
   * @default 1
   */
  refraction?: number;
  /**
   * Colours of the soft shapes drifting behind the glass: CSS colours or names of theme variables. Up to six are
   * used, in turn.
   * @default ["--chart-1", "--chart-2", "--chart-3", "--chart-4", "--chart-5"]
   */
  colors?: string[];
  /**
   * Colour of the torch behind the wall: a CSS colour or the name of a theme variable.
   * @default "#ffd98a"
   */
  lampColor?: string;
  /**
   * The wall answers the visitor: the pointer or a finger carries the torch behind the glass, a click or tap
   * drops a new patch of colour that blooms behind the blocks, and dragging (a horizontal swipe on touch screens)
   * stirs the shapes. With keyboard focus the arrow keys move the torch and Enter or Space drops a colour. Works with
   * reduced motion too, more gently.
   * @default true
   */
  interactive?: boolean;
  /**
   * Accessible name of the wrapper when `interactive` is on (it is then a focusable group); say how the keys work
   * in the language of your page.
   */
  label?: string;
  /**
   * Extra classes for the outer element, merged after its defaults (`relative isolate w-full min-h-80
   * overflow-hidden`): give it a height, padding or a flex or grid layout for the content.
   */
  className?: string;
  /** Your content (heading, buttons…), placed above the wall. */
  children?: React.ReactNode;
};

type Rgb = [number, number, number];

type Settings = {
  speed: number;
  blockSize: number;
  refraction: number;
  colors: string[];
  lampColor: string;
  interactive: boolean;
};

type Look = {
  dark: boolean;
  /** what the wall shows where nothing drifts behind it */
  base: Rgb;
  mortar: Rgb;
  hues: Rgb[];
  /** how strongly a shape covers the base, 0–1 */
  cover: number;
  lamp: Rgb;
  /** brightness of the scene away from the torch, 0–1 */
  dim: number;
  /** how much colour the torch adds */
  glow: number;
  /** tint of the glass itself */
  glass: Rgb;
  sheen: number;
};

/** One frame, in CSS pixels of the wall (x to the right, y down). */
type Frame = {
  width: number;
  height: number;
  dpr: number;
  block: number;
  joint: number;
  origin: [number, number];
  bend: number;
  /** x, y, radius, cover for every shape slot */
  shapes: Float32Array;
  /** rgb for every shape slot */
  tints: Float32Array;
  /** x, y, radius, power */
  torch: [number, number, number, number];
  look: Look;
};

type Renderer = {
  kind: "gl" | "css";
  render: (frame: Frame) => boolean;
  release: () => void;
};

const SHAPES = 6; // shapes drifting behind the wall by themselves
const DROPS = 6; // slots for the patches of colour the visitor dropped (at most LIVE_DROPS fresh, the rest fading)
const LIVE_DROPS = 4;
const DROP_GAP_MS = 120; // presses closer together than this add no new colour
const SLOTS = SHAPES + DROPS;
const DPR_CAP = 2; // the mortar joints are thin lines: keep them crisp, but not at any price
const PIXEL_CAP = 2_200_000;
const FIRST_CLOCK = 31.5; // the first frame (and a still poster) shows the shapes spread out and the torch clear of the middle
const HAND_HOLD_MS = 2200; // after this long without input the torch goes back to wandering by itself
const DROP_LIFE = 7; // seconds a dropped colour stays before it fades
const DROP_FADE = 2.6;
const QUICK_FADE = 0.7; // a drop pushed out by a newer one fades this fast
const LENS = -1.2; // a thick pillow face shows a small, upside-down picture of a wider patch of what is behind it
const DEFAULT_COLORS = ["--chart-1", "--chart-2", "--chart-3", "--chart-4", "--chart-5"];
const LIGHT_FALLBACK: Rgb[] = [
  [0.95, 0.45, 0.2],
  [0.16, 0.62, 0.62],
  [0.3, 0.38, 0.75],
  [0.95, 0.76, 0.2],
  [0.82, 0.32, 0.55],
];
const DARK_FALLBACK: Rgb[] = [
  [0.27, 0.42, 0.98],
  [0.2, 0.78, 0.55],
  [0.98, 0.66, 0.2],
  [0.66, 0.36, 0.98],
  [0.98, 0.36, 0.42],
];
const DEFAULT_LABEL = "Glass block wall. Arrow keys move the torch behind the glass; Enter or Space drops a colour.";

// ---------------------------------------------------------------------------------------------------------------
// Shader (GLSL ES 1.00, runs on WebGL2 and WebGL1)

const VERTEX_SOURCE = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

// Behind the wall: a base tone, soft shapes in the theme colours and a torch. In front: square glass blocks laid in
// mortar. Every block is a thick lens with a pillow face, a bevelled rim and a pressed wave pattern turned its own
// way, so each one shows its own small, bent picture of the scene; the rim catches a room light from the upper left.
const FRAGMENT_SOURCE = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uSize;        // drawing buffer, device px
uniform float uScale;      // device px per CSS px
uniform vec4 uWall;        // block px, joint px, grid origin xy
uniform float uBend;       // 0..1
uniform float uLens;
uniform vec4 uShape[${SLOTS}];   // x, y, radius, cover
uniform vec3 uTint[${SLOTS}];
uniform vec4 uTorch;       // x, y, radius, power
uniform vec3 uBase;
uniform vec3 uMortar;
uniform vec3 uLamp;
uniform vec3 uGlass;
uniform vec4 uMood;        // dim, glow, sheen, dark 0/1

float hash12(vec2 p) {
  p = fract(p * vec2(443.897, 441.423));
  p += dot(p, p.yx + 19.19);
  return fract(p.x * p.y);
}

vec3 scene(vec2 q) {
  vec3 c = uBase;
  for (int i = 0; i < ${SLOTS}; i++) {
    vec4 s = uShape[i];
    vec2 d = q - s.xy;
    float k = s.w * exp(-dot(d, d) / max(s.z * s.z, 1.0));
    c = mix(c, uTint[i], k);
  }
  vec2 t = q - uTorch.xy;
  float d2 = dot(t, t);
  float r2 = max(uTorch.z * uTorch.z, 1.0);
  float lift = uTorch.w * exp(-d2 / (r2 * 2.4));   // the torch lifts the scene out of the dusk around it
  float beam = uTorch.w * exp(-d2 / r2);
  float core = uTorch.w * exp(-d2 / (r2 * 0.08));
  c *= uMood.x + (1.0 - uMood.x) * lift;
  c += uLamp * (beam * uMood.y + core * 0.6);
  return c;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) / uScale;
  float B = uWall.x;
  float J = uWall.y;
  vec2 cell = floor((p - uWall.zw) / B);
  vec2 mid = uWall.zw + (cell + 0.5) * B;
  vec2 q = p - mid;
  float h = 0.5 * (B - J);
  float corner = h * 0.17;
  vec2 w = abs(q) - vec2(h - corner);
  float sd = length(max(w, 0.0)) + min(max(w.x, w.y), 0.0) - corner;  // < 0 on the glass
  vec2 sg = vec2(q.x < 0.0 ? -1.0 : 1.0, q.y < 0.0 ? -1.0 : 1.0);
  vec2 rim = (w.x > 0.0 && w.y > 0.0) ? normalize(w) : (w.x > w.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0));
  rim *= sg;                                                         // outwards, across the nearest edge
  float aa = 0.7 / uScale;
  float onGlass = 1.0 - smoothstep(-aa, aa, sd);

  // the character of this block
  float r1 = hash12(cell + 0.37);
  float r2 = hash12(cell + 11.71);
  float r3 = hash12(cell + 23.53);
  float r4 = hash12(cell + 47.09);
  vec2 s = q / h;
  float depth = clamp(-sd / h, 0.0, 1.0);   // 0 at the rim, about 1 in the middle
  // slope: the direction the surface falls away, scaled like a gradient
  vec2 slope = s * (0.4 + 0.15 * r1);                               // the pillow
  float b = clamp(depth / 0.2, 0.0, 1.0);
  slope += rim * 1.9 * b * (1.0 - b) * (0.85 + 0.3 * r2);            // the bevel
  float seam = clamp((depth - 0.24) / 0.07, 0.0, 1.0);
  slope += rim * 1.1 * seam * (1.0 - seam);                          // the step where the two pressed halves meet
  float turn = mod(cell.x + cell.y, 2.0) * 1.5708 + (r2 - 0.5) * 0.45; // pressed waves, laid crosswise
  vec2 dir = vec2(cos(turn), sin(turn));
  float waves = 2.0 + floor(r3 * 3.0);
  float relief = step(0.2, r4) * (0.16 + 0.12 * r1) * smoothstep(0.12, 0.4, depth);
  slope += dir * relief * cos(dot(s, dir) * waves * 3.14159 + r3 * 6.2832);

  float lens = mix(1.0, uLens * (0.9 + 0.2 * r4), uBend);
  vec2 look = mid + q * lens + slope * h * 0.85 * uBend;
  vec2 split = slope * h * 0.07 * uBend;
  vec3 seen = vec3(scene(look + split).r, scene(look).g, scene(look - split).b);

  // light on the glass: a room light from the upper left
  vec3 n = normalize(vec3(slope * 1.15, 1.0));
  vec3 L = normalize(vec3(-0.5, -0.66, 0.72));
  float facing = dot(n, L) - L.z;
  float spec = pow(max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 60.0);
  vec3 col = seen * uGlass * (0.97 + 0.55 * facing);
  col += uMood.z * spec;
  float e = (sd + 1.2) / 0.9;
  float lip = exp(-e * e);                                           // the thin lip of the glass at the rim
  col = mix(col, col + vec3(uMood.z * 0.35), lip);
  col += (hash12(p * 1.37 + r1) - 0.5) * 0.025;                      // a faint frost

  // mortar: a concave joint, shaded next to the glass, warmed by the torch leaking round the blocks
  float j = clamp(sd / max(0.5 * J, 0.5), 0.0, 1.0);
  vec3 mortar = uMortar * (0.8 + 0.2 * sqrt(j));
  vec2 t = p - uTorch.xy;
  mortar += uLamp * uTorch.w * exp(-dot(t, t) / max(uTorch.z * uTorch.z, 1.0)) * (0.08 + 0.1 * uMood.w);
  mortar += (hash12(floor(p * uScale * 0.7)) - 0.5) * 0.035;

  col = mix(mortar, col, onGlass);
  col += (hash12(gl_FragCoord.xy) - 0.5) / 255.0;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

// ---------------------------------------------------------------------------------------------------------------
// WebGL renderer

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

function makeGlRenderer(canvas: HTMLCanvasElement): Renderer | null {
  const wanted: WebGLContextAttributes = {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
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
  const precise = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  if (!precise || precise.precision < 16) return null; // the block hash and wall coordinates need real floats

  const vs = compile(gl, gl.VERTEX_SHADER, VERTEX_SOURCE);
  const fs = vs ? compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SOURCE) : null;
  const program = vs && fs ? gl.createProgram() : null;
  if (program && vs && fs) {
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.bindAttribLocation(program, 0, "aPos");
    gl.linkProgram(program);
    gl.detachShader(program, vs);
    gl.detachShader(program, fs);
  }
  if (vs) gl.deleteShader(vs);
  if (fs) gl.deleteShader(fs);
  if (!program) return null;
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }

  const triangle = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, triangle);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.useProgram(program);
  const names = [
    "uSize",
    "uScale",
    "uWall",
    "uBend",
    "uLens",
    "uShape[0]",
    "uTint[0]",
    "uTorch",
    "uBase",
    "uMortar",
    "uLamp",
    "uGlass",
    "uMood",
  ] as const;
  const loc = {} as Record<(typeof names)[number], WebGLUniformLocation | null>;
  for (const name of names) loc[name] = gl.getUniformLocation(program, name);

  return {
    kind: "gl",
    render(f) {
      if (gl.isContextLost()) return true; // the context-loss listener takes it from here
      const bw = Math.max(1, Math.round(f.width * f.dpr));
      const bh = Math.max(1, Math.round(f.height * f.dpr));
      if (canvas.width !== bw) canvas.width = bw;
      if (canvas.height !== bh) canvas.height = bh;
      gl.viewport(0, 0, bw, bh);
      const k = f.look;
      gl.uniform2f(loc.uSize, bw, bh);
      gl.uniform1f(loc.uScale, bw / f.width);
      gl.uniform4f(loc.uWall, f.block, f.joint, f.origin[0], f.origin[1]);
      gl.uniform1f(loc.uBend, f.bend);
      gl.uniform1f(loc.uLens, LENS);
      gl.uniform4fv(loc["uShape[0]"], f.shapes);
      gl.uniform3fv(loc["uTint[0]"], f.tints);
      gl.uniform4f(loc.uTorch, ...f.torch);
      gl.uniform3f(loc.uBase, ...k.base);
      gl.uniform3f(loc.uMortar, ...k.mortar);
      gl.uniform3f(loc.uLamp, ...k.lamp);
      gl.uniform3f(loc.uGlass, ...k.glass);
      gl.uniform4f(loc.uMood, k.dim, k.glow, k.sheen, k.dark ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    },
    release() {
      if (gl.isContextLost()) return;
      gl.deleteBuffer(triangle);
      gl.deleteProgram(program);
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Renderer without WebGL: soft CSS shapes behind a grid of blocks that blur what is behind them

function css([r, g, b]: Rgb, alpha = 1): string {
  const byte = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255);
  return `rgb(${byte(r)} ${byte(g)} ${byte(b)} / ${Math.min(1, Math.max(0, alpha)).toFixed(3)})`;
}

function makeCssRenderer(host: HTMLDivElement): Renderer {
  const div = (rule: string) => {
    const el = document.createElement("div");
    el.style.cssText = `position:absolute;pointer-events:none;${rule}`;
    return el;
  };
  const ground = div("inset:0;");
  const blobs = Array.from({ length: SLOTS }, () => div("left:0;top:0;border-radius:50%;will-change:transform,opacity;"));
  const veil = div("inset:0;");
  const glow = div("left:0;top:0;border-radius:50%;will-change:transform,opacity;");
  const blocks = div("inset:0;");
  const joints = div("inset:0;");
  host.replaceChildren(ground, ...blobs, veil, glow, blocks, joints);
  let laid = "";
  let painted = "";

  return {
    kind: "css",
    render(f) {
      const k = f.look;
      const B = f.block;
      const J = f.joint;
      const [ox, oy] = f.origin;
      const grid = `${Math.round(f.width)}:${Math.round(f.height)}:${B.toFixed(2)}`;
      if (grid !== laid) {
        laid = grid;
        painted = "";
        const cells: HTMLDivElement[] = [];
        for (let y = oy - B; y < f.height; y += B) {
          for (let x = ox - B; x < f.width; x += B) {
            const cellEl = div(
              `left:${(x + J / 2).toFixed(1)}px;top:${(y + J / 2).toFixed(1)}px;width:${(B - J).toFixed(1)}px;` +
                `height:${(B - J).toFixed(1)}px;border-radius:${Math.max(2, (B - J) * 0.06).toFixed(1)}px;` +
                `-webkit-backdrop-filter:blur(${(B * 0.07).toFixed(1)}px) saturate(1.35);` +
                `backdrop-filter:blur(${(B * 0.07).toFixed(1)}px) saturate(1.35);`,
            );
            cells.push(cellEl);
          }
        }
        blocks.replaceChildren(...cells);
        joints.style.backgroundSize = `${B}px ${B}px`;
        joints.style.backgroundPosition = `${(ox - J / 2).toFixed(1)}px ${(oy - J / 2).toFixed(1)}px`;
      }
      const tone = `${css(k.mortar)}|${css(k.base)}|${k.sheen}`;
      if (tone !== painted) {
        painted = tone;
        ground.style.background = css(k.base);
        const m = css(k.mortar);
        joints.style.backgroundImage =
          `linear-gradient(to right, ${m} ${J}px, transparent ${J}px),` +
          `linear-gradient(to bottom, ${m} ${J}px, transparent ${J}px)`;
        const face =
          `radial-gradient(ellipse 60% 50% at 34% 30%, rgb(255 255 255 / ${(k.sheen * 0.55).toFixed(2)}), transparent 70%),` +
          `linear-gradient(135deg, rgb(255 255 255 / 0.16), rgb(0 0 0 / ${k.dark ? 0.22 : 0.1}))`;
        const edge =
          `inset 0 0 0 1px rgb(255 255 255 / ${k.dark ? 0.12 : 0.35}),` +
          `inset ${(B * 0.05).toFixed(1)}px ${(B * 0.05).toFixed(1)}px ${(B * 0.08).toFixed(1)}px rgb(255 255 255 / 0.22),` +
          `inset -${(B * 0.06).toFixed(1)}px -${(B * 0.06).toFixed(1)}px ${(B * 0.1).toFixed(1)}px rgb(0 0 0 / ${k.dark ? 0.35 : 0.16})`;
        for (const el of blocks.children) {
          (el as HTMLDivElement).style.background = face;
          (el as HTMLDivElement).style.boxShadow = edge;
        }
      }
      blobs.forEach((el, i) => {
        const r = f.shapes[i * 4 + 2];
        const cover = f.shapes[i * 4 + 3];
        const size = Math.max(1, r * 3.2);
        const tint: Rgb = [f.tints[i * 3], f.tints[i * 3 + 1], f.tints[i * 3 + 2]];
        el.style.width = el.style.height = `${size.toFixed(1)}px`;
        el.style.background = `radial-gradient(closest-side, ${css(tint)} 0%, ${css(tint, 0.55)} 45%, ${css(tint, 0)} 100%)`;
        el.style.opacity = cover.toFixed(3);
        el.style.transform = `translate(${(f.shapes[i * 4] - size / 2).toFixed(1)}px, ${(f.shapes[i * 4 + 1] - size / 2).toFixed(1)}px)`;
      });
      const [tx, ty, tr, power] = f.torch;
      veil.style.background = `radial-gradient(circle ${(tr * 1.8).toFixed(0)}px at ${tx.toFixed(1)}px ${ty.toFixed(1)}px, transparent 0%, rgb(0 0 0 / ${((1 - k.dim) * 0.6).toFixed(3)}) 100%)`;
      const g = tr * 2.6;
      glow.style.width = glow.style.height = `${g.toFixed(1)}px`;
      glow.style.background = `radial-gradient(closest-side, ${css(k.lamp, 0.9)} 0%, ${css(k.lamp, 0.35)} 40%, ${css(k.lamp, 0)} 100%)`;
      glow.style.opacity = (power * Math.min(1, k.glow + 0.25)).toFixed(3);
      glow.style.transform = `translate(${(tx - g / 2).toFixed(1)}px, ${(ty - g / 2).toFixed(1)}px)`;
      return true;
    },
    release() {
      host.replaceChildren();
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Colours from the theme

const HSL_TRIPLE = /^-?[\d.]+(?:deg)?\s+[\d.]+%\s+[\d.]+%(?:\s*\/\s*[\d.]+%?)?$/;

/** A CSS colour (or a bare Tailwind v3 "h s% l%" triple) as sRGB 0–1, read back from a 1×1 canvas; null if unreadable. */
function toRgb(pad: CanvasRenderingContext2D | null, value: string): Rgb | null {
  const text = value.trim();
  if (!pad || !text) return null;
  pad.clearRect(0, 0, 1, 1);
  pad.fillStyle = "rgba(0, 0, 0, 0)";
  pad.fillStyle = HSL_TRIPLE.test(text) ? `hsl(${text})` : text;
  pad.fillRect(0, 0, 1, 1);
  const px = pad.getImageData(0, 0, 1, 1).data;
  return px[3] >= 128 ? [px[0] / 255, px[1] / 255, px[2] / 255] : null;
}

const lum = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function readLook(root: HTMLElement, pad: CanvasRenderingContext2D | null, s: Settings): Look {
  const cs = getComputedStyle(root);
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const pick = (value: string) => {
    const v = value.trim();
    return v.startsWith("--") ? toRgb(pad, cs.getPropertyValue(v)) : toRgb(pad, v);
  };
  const bg = toRgb(pad, cs.backgroundColor) ?? pick("--background") ?? (prefersDark ? [0.05, 0.05, 0.06] : [1, 1, 1]);
  const fg = toRgb(pad, cs.color) ?? pick("--foreground") ?? (prefersDark ? [0.95, 0.95, 0.95] : [0.05, 0.05, 0.06]);
  const dark = lum(bg) <= 0.42;
  let hues = s.colors.slice(0, SHAPES).map(pick).filter((c): c is Rgb => c !== null);
  if (hues.length < 2) hues = dark ? DARK_FALLBACK : LIGHT_FALLBACK;
  const lamp = pick(s.lampColor) ?? [1, 0.85, 0.54];
  if (dark) {
    return {
      dark,
      base: mixRgb(bg, fg, 0.24),
      mortar: mixRgb(bg, fg, 0.07),
      hues,
      cover: 0.88,
      lamp,
      dim: 0.72,
      glow: 0.9,
      glass: [0.92, 1, 0.97],
      sheen: 0.32,
    };
  }
  return {
    dark,
    base: mixRgb(bg, fg, 0.12),
    mortar: mixRgb(bg, fg, 0.05),
    hues,
    cover: 0.74,
    lamp,
    dim: 0.66,
    glow: 0.42,
    glass: [0.95, 1, 0.98],
    sheen: 0.42,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Helpers

function within(value: number, min: number, max: number, fallback: number): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

/** A press on a link, button or field keeps its own meaning: no colour drop, no stirring. */
function onControl(target: EventTarget | null, root: HTMLElement): boolean {
  return (
    target instanceof Element &&
    target !== root &&
    target.closest("a,button,input,select,textarea,label,summary,[contenteditable],[role=button],[role=link]") !== null
  );
}

/** A press on text still drops a colour but does not stir, so the text can be selected. */
function onText(target: EventTarget | null, root: HTMLElement): boolean {
  if (!(target instanceof Element) || target === root) return false;
  for (const node of Array.from(target.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE && (node.textContent ?? "").trim()) return true;
  }
  return false;
}

const easeOut = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

type Body = { x: number; y: number; vx: number; vy: number };
type Drift = Body & { cx: number; cy: number; ax: number; ay: number; fx: number; fy: number; phase: number; size: number };
type Drop = Body & { born: number; hue: number; ending: number; fade: number };

/**
 * Background of a wall of glass blocks, as in an old stairwell or bathroom. Soft shapes in the theme colours drift
 * behind it and a torch wanders there; every block is a thick lens with a pillow face, a bevelled rim and a pressed
 * wave pattern of its own, so each one bends the scene its own way, between mortar joints. The pointer carries the
 * torch, a click drops a colour, dragging stirs the shapes. Renders `children` on top; WebGL with a CSS fallback.
 */
export function GlassBlockWall({
  speed = 1,
  blockSize = 96,
  refraction = 1,
  colors = DEFAULT_COLORS,
  lampColor = "#ffd98a",
  interactive = true,
  label = DEFAULT_LABEL,
  className,
  style,
  children,
  ...rest
}: GlassBlockWallProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const hostRef = React.useRef<HTMLDivElement>(null);
  const settings: Settings = {
    speed: within(speed, 0, 4, 1),
    blockSize: within(blockSize, 40, 200, 96),
    refraction: within(refraction, 0, 1, 1),
    colors: Array.isArray(colors) ? colors : DEFAULT_COLORS,
    lampColor,
    interactive,
  };
  const settingsRef = React.useRef(settings);
  const nudgeRef = React.useRef<((recolour: boolean) => void) | null>(null);
  const colourKey = settings.colors.join("|") + "|" + lampColor;

  React.useEffect(() => {
    const before = settingsRef.current;
    settingsRef.current = settings;
    nudgeRef.current?.(before.colors.join("|") + "|" + before.lampColor !== colourKey);
  });

  React.useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!root || !canvas || !host) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const schemeQuery = window.matchMedia("(prefers-color-scheme: dark)");
    let still = motionQuery.matches;
    const padCanvas = document.createElement("canvas");
    padCanvas.width = padCanvas.height = 1;
    const pad = padCanvas.getContext("2d", { willReadFrequently: true });

    let renderer: Renderer = makeGlRenderer(canvas) ?? makeCssRenderer(host);
    const switchToCss = () => {
      renderer.release();
      renderer = makeCssRenderer(host);
      canvas.style.display = "none";
    };
    if (renderer.kind === "css") canvas.style.display = "none";

    let look = readLook(root, pad, settingsRef.current);
    let width = 1;
    let height = 1;
    let dpr = 1;
    let clock = FIRST_CLOCK;
    let raf = 0;
    let lastTick = 0;
    let lastFrame = 0;
    let lastInput = -Infinity;
    let visible = true;
    let nextHue = 0;
    let freeze: { select: string; webkit: string; cursor: string } | null = null;
    let stir: { id: number; x: number; y: number; moved: boolean } | null = null;
    const torch = { x: 0, y: 0, hold: 0, power: 0 };
    const hand = { x: 0, y: 0, inside: false };
    const shapes = new Float32Array(SLOTS * 4);
    const tints = new Float32Array(SLOTS * 3);

    // Six shapes, each on its own slow loop over the wall; a visitor's push sets them swinging back home
    const drifts: Drift[] = Array.from({ length: SHAPES }, (_, i) => {
      const a = (i * 2.39996) % (Math.PI * 2);
      return {
        cx: 0.5 + 0.3 * Math.cos(a),
        cy: 0.5 + 0.28 * Math.sin(a),
        ax: 0.16 + 0.05 * ((i * 7) % 3),
        ay: 0.14 + 0.05 * ((i * 5) % 3),
        fx: 0.07 + 0.023 * i,
        fy: 0.055 + 0.019 * ((i * 3) % 5),
        phase: i * 1.7,
        size: 1.4 + 0.3 * ((i * 4) % 3),
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
      };
    });
    const drops: Drop[] = [];

    const calm = () => still || settingsRef.current.speed <= 0;
    const block = () => Math.max(40, Math.min(settingsRef.current.blockSize, width / 4.5));
    const now = () => performance.now();

    const measure = () => {
      width = Math.max(1, root.clientWidth);
      height = Math.max(1, root.clientHeight);
      dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
      if (width * height * dpr * dpr > PIXEL_CAP) dpr = Math.sqrt(PIXEL_CAP / (width * height));
    };

    // Where the torch goes when nobody holds it: someone slowly walking along the other side of the wall
    const wander = (): [number, number] => {
      const t = clock;
      return [
        width * (0.5 + 0.36 * Math.sin(t * 0.23 + 0.6) + 0.06 * Math.sin(t * 0.61)),
        height * (0.5 + 0.28 * Math.sin(t * 0.31 + 2.1)),
      ];
    };

    const home = (d: Drift, t: number): [number, number] => [
      width * (d.cx + d.ax * Math.sin(t * d.fx + d.phase)),
      height * (d.cy + d.ay * Math.sin(t * d.fy + d.phase * 1.3)),
    ];
    // a dropped colour blooms in 0.9 s, stays, then fades smoothly (quickly when a newer one pushes it out)
    const dropCover = (d: Drop, ms: number) => {
      const k = Math.min(1, Math.max(0, (ms - d.born) / 900));
      const rise = k * k * (3 - 2 * k);
      const gone = Math.min(1, Math.max(0, (ms - d.ending) / (d.fade * 1000)));
      return Math.min(0.92, look.cover + 0.22) * rise * (1 - gone * gone * (3 - 2 * gone));
    };

    const frame = (): Frame => {
      const B = block();
      const J = Math.max(3, B * 0.075);
      const mod = (v: number) => ((v % B) + B) % B;
      const ms = now();
      const t = clock;
      drifts.forEach((d, i) => {
        const [hx, hy] = home(d, t);
        shapes.set([hx + d.x, hy + d.y, B * d.size, look.cover], i * 4);
        tints.set(look.hues[i % look.hues.length], i * 3);
      });
      for (let i = 0; i < DROPS; i++) {
        const slot = (SHAPES + i) * 4;
        const drop = drops[i];
        if (!drop) {
          shapes.set([0, 0, 1, 0], slot);
          continue;
        }
        const age = (ms - drop.born) / 1000;
        shapes.set([drop.x, drop.y, B * (0.5 + 1.1 * easeOut(age / 1.1)), dropCover(drop, ms)], slot);
        tints.set(look.hues[drop.hue % look.hues.length], (SHAPES + i) * 3);
      }
      return {
        width,
        height,
        dpr,
        block: B,
        joint: J,
        origin: [mod(width / 2 - B / 2), mod(height / 2 - B / 2)],
        bend: settingsRef.current.refraction,
        shapes,
        tints,
        torch: [torch.x, torch.y, B * 1.25, torch.power],
        look,
      };
    };

    const paint = () => {
      lastFrame = now();
      if (!renderer.render(frame())) {
        switchToCss();
        renderer.render(frame());
      }
    };

    const restless = (b: Body) => Math.abs(b.vx) + Math.abs(b.vy) > 0.5 || Math.abs(b.x) + Math.abs(b.y) > 0.5;
    const target = (): [number, number] => {
      const [wx, wy] = wander();
      return [wx + (hand.x - wx) * torch.hold, wy + (hand.y - wy) * torch.hold];
    };
    const held = () => hand.inside || now() - lastInput < HAND_HOLD_MS;
    const busy = () => {
      if (!calm()) return true;
      const [gx, gy] = target();
      return (
        drops.length > 0 ||
        stir !== null ||
        Math.abs(torch.hold - (held() ? 1 : 0)) > 0.002 ||
        Math.abs(torch.x - gx) + Math.abs(torch.y - gy) > 0.4 ||
        drifts.some(restless)
      );
    };
    const awake = () => visible && !document.hidden;

    const step = (ms: number) => {
      raf = 0;
      const lively = ms - lastInput < 1500 || stir !== null;
      // the drift is slow: 30 frames a second are plenty when nobody plays
      if (!lively && lastFrame && ms - lastFrame < 30) {
        queue();
        return;
      }
      const dt = lastTick ? Math.min(0.05, (ms - lastTick) / 1000) : 0;
      lastTick = ms;
      if (!calm()) clock += dt * settingsRef.current.speed;

      // pushed shapes swing back to their loops (a soft spring); dropped colours coast and slow down
      for (const d of drifts) {
        d.vx += (-2.2 * d.x - 2.6 * d.vx) * dt;
        d.vy += (-2.2 * d.y - 2.6 * d.vy) * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
      }
      for (const d of drops) {
        const drag = Math.exp(-dt * 1.4);
        d.vx *= drag;
        d.vy *= drag;
        d.x += d.vx * dt;
        d.y += (d.vy - (calm() ? 0 : 7)) * dt; // warm colour rises a little
      }
      const wall = now();
      for (let i = drops.length - 1; i >= 0; i--) {
        if (wall - drops[i].ending > drops[i].fade * 1000) drops.splice(i, 1);
      }

      // the torch: the visitor's hand takes it quickly, gives it back slowly
      const goal = held() ? 1 : 0;
      torch.hold += (goal - torch.hold) * (1 - Math.exp(-dt / (goal ? 0.18 : 0.9)));
      if (Math.abs(goal - torch.hold) < 0.002) torch.hold = goal;
      const [gx, gy] = target();
      const follow = 1 - Math.exp(-dt / 0.06);
      torch.x += (gx - torch.x) * follow;
      torch.y += (gy - torch.y) * follow;
      torch.power += (0.85 + 0.15 * torch.hold - torch.power) * (1 - Math.exp(-dt / 0.3));
      paint();
      queue();
    };

    function queue() {
      if (raf || !awake()) return;
      if (!busy()) {
        lastTick = 0;
        return;
      }
      raf = requestAnimationFrame(step);
    }
    const halt = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      lastTick = 0;
    };
    const wake = () => {
      if (!awake()) {
        halt();
        return;
      }
      if (!raf) paint();
      queue();
    };

    // --- the visitor -----------------------------------------------------------------------------------------------
    const ac = new AbortController();
    const { signal } = ac;
    const playing = () => settingsRef.current.interactive;

    /** Pointer position in the wrapper's own CSS pixels, also when a parent scales it (CSS zoom or a transform). */
    const where = (e: PointerEvent): [number, number] => {
      const box = root.getBoundingClientRect();
      const scale = root.offsetWidth > 0 ? box.width / root.offsetWidth : 1;
      const s = scale > 0 ? scale : 1;
      return [(e.clientX - box.left) / s - root.clientLeft, (e.clientY - box.top) / s - root.clientTop];
    };
    const moveHand = (x: number, y: number) => {
      hand.x = x;
      hand.y = y;
      hand.inside = true;
      lastInput = now();
    };
    const push = (x: number, y: number, dx: number, dy: number, gain: number) => {
      const B = block();
      const reach = B * 2.4;
      const k = gain * (calm() ? 0.4 : 1);
      const kick = (b: Body, bx: number, by: number) => {
        const d2 = (bx - x) ** 2 + (by - y) ** 2;
        const f = Math.exp(-d2 / (reach * reach)) * k;
        b.vx = within(b.vx + dx * f, -900, 900, 0);
        b.vy = within(b.vy + dy * f, -900, 900, 0);
      };
      for (const d of drifts) {
        const [hx, hy] = home(d, clock);
        kick(d, hx + d.x, hy + d.y);
      }
      for (const d of drops) kick(d, d.x, d.y);
    };
    let lastDrop = -Infinity;
    const dropColour = (x: number, y: number) => {
      const ms = now();
      lastInput = ms;
      if (ms - lastDrop < DROP_GAP_MS) return;
      lastDrop = ms;
      const live = drops.filter((d) => d.ending > ms);
      if (live.length >= LIVE_DROPS) {
        // the oldest colour makes room, fading out quickly but smoothly
        live[0].ending = ms;
        live[0].fade = QUICK_FADE;
      }
      if (drops.length >= DROPS) {
        // every slot is taken: the faintest one goes (it is nearly gone by then)
        let faintest = 0;
        drops.forEach((d, i) => {
          if (dropCover(d, ms) < dropCover(drops[faintest], ms)) faintest = i;
        });
        drops.splice(faintest, 1);
      }
      drops.push({ x, y, vx: 0, vy: 0, born: ms, ending: ms + DROP_LIFE * 1000, fade: DROP_FADE, hue: nextHue++ });
    };
    const unfreeze = () => {
      if (!freeze) return;
      root.style.userSelect = freeze.select;
      root.style.setProperty("-webkit-user-select", freeze.webkit);
      root.style.cursor = freeze.cursor;
      freeze = null;
    };
    const stopStir = () => {
      if (stir) {
        try {
          if (root.hasPointerCapture(stir.id)) root.releasePointerCapture(stir.id);
        } catch {
          // the pointer is already gone
        }
      }
      stir = null;
      unfreeze();
    };

    root.addEventListener(
      "pointermove",
      (e) => {
        if (!playing()) return;
        const [x, y] = where(e);
        const dx = x - hand.x;
        const dy = y - hand.y;
        const fresh = !hand.inside;
        moveHand(x, y);
        if (stir && e.pointerId === stir.id) {
          if (!stir.moved && Math.hypot(x - stir.x, y - stir.y) > 4) stir.moved = true;
          if (stir.moved) push(x, y, dx * 9, dy * 9, 1);
        } else if (!fresh && e.pointerType === "mouse") {
          push(x, y, dx * 2.5, dy * 2.5, 1); // shapes give way a little around the moving torch
        }
        queue();
      },
      { passive: true, signal },
    );
    root.addEventListener(
      "pointerdown",
      (e) => {
        if (!playing()) return;
        if (e.pointerType === "mouse" && e.button !== 0) return;
        const [x, y] = where(e);
        moveHand(x, y);
        if (onControl(e.target, root)) {
          queue();
          return;
        }
        dropColour(x, y);
        if (onText(e.target, root)) {
          queue();
          return;
        }
        stir = { id: e.pointerId, x, y, moved: false };
        try {
          root.setPointerCapture(e.pointerId);
        } catch {
          // without capture the stirring still works inside the wall
        }
        if (!freeze) {
          freeze = {
            select: root.style.userSelect,
            webkit: root.style.getPropertyValue("-webkit-user-select"),
            cursor: root.style.cursor,
          };
          root.style.userSelect = "none";
          root.style.setProperty("-webkit-user-select", "none");
          root.style.cursor = "grabbing";
        }
        queue();
      },
      { passive: true, signal },
    );
    const release = (e: PointerEvent) => {
      if (stir && e.pointerId === stir.id) stopStir();
      // a finger lifted or the mouse gone: the torch stays a moment, then wanders off by itself
      if (!(e.pointerType === "mouse" && e.type === "pointerup")) hand.inside = false;
      lastInput = now();
      queue();
    };
    for (const type of ["pointerup", "pointercancel", "pointerleave"] as const) {
      root.addEventListener(type, release, { passive: true, signal });
    }
    root.addEventListener("lostpointercapture", (e) => stir && e.pointerId === stir.id && stopStir(), { passive: true, signal });
    root.addEventListener("selectstart", (e) => freeze && e.preventDefault(), { signal });
    root.addEventListener(
      "keydown",
      (e) => {
        if (!playing() || e.target !== root || e.altKey || e.ctrlKey || e.metaKey) return;
        const B = block();
        const moves: Record<string, [number, number]> = {
          ArrowLeft: [-B, 0],
          ArrowRight: [B, 0],
          ArrowUp: [0, -B],
          ArrowDown: [0, B],
        };
        const fromX = torch.hold > 0.5 ? hand.x : torch.x;
        const fromY = torch.hold > 0.5 ? hand.y : torch.y;
        const move = moves[e.key];
        if (move) {
          const x = within(fromX + move[0], 0, width, width / 2);
          const y = within(fromY + move[1], 0, height, height / 2);
          push(x, y, move[0] * 2, move[1] * 2, 1);
          hand.x = x;
          hand.y = y;
        } else if (e.key === "Enter" || e.key === " ") {
          hand.x = fromX;
          hand.y = fromY;
          dropColour(fromX, fromY);
        } else return;
        e.preventDefault();
        lastInput = now();
        queue();
      },
      { signal },
    );

    // --- the page around it ------------------------------------------------------------------------------------------
    const resizeWatch = new ResizeObserver(() => {
      measure();
      if (!raf && awake()) paint();
    });
    resizeWatch.observe(root);

    const viewWatch = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        wake();
      },
      { rootMargin: "80px" },
    );
    viewWatch.observe(root);

    const retheme = () => {
      look = readLook(root, pad, settingsRef.current);
      if (!raf && awake()) paint();
    };
    const themeWatch = new MutationObserver(retheme);
    for (const node of [document.documentElement, document.body]) {
      if (node) themeWatch.observe(node, { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-mode"] });
    }
    themeWatch.observe(root, { attributes: true, attributeFilter: ["class"] });
    schemeQuery.addEventListener("change", retheme, { signal });
    motionQuery.addEventListener(
      "change",
      () => {
        still = motionQuery.matches;
        wake();
      },
      { signal },
    );
    document.addEventListener("visibilitychange", wake, { signal });

    canvas.addEventListener(
      "webglcontextlost",
      (e) => {
        e.preventDefault(); // asks the browser to give the context back
        halt();
      },
      { signal },
    );
    canvas.addEventListener(
      "webglcontextrestored",
      () => {
        renderer.release();
        renderer = makeGlRenderer(canvas) ?? makeCssRenderer(host);
        if (renderer.kind === "css") canvas.style.display = "none";
        wake();
      },
      { signal },
    );

    nudgeRef.current = (recolour) => {
      if (recolour) look = readLook(root, pad, settingsRef.current);
      if (!settingsRef.current.interactive) {
        hand.inside = false;
        stopStir();
      }
      wake();
    };

    measure();
    const [sx, sy] = wander();
    torch.x = hand.x = sx;
    torch.y = hand.y = sy;
    torch.power = 0.85;
    paint();
    queue();

    return () => {
      ac.abort();
      stopStir();
      halt();
      nudgeRef.current = null;
      resizeWatch.disconnect();
      viewWatch.disconnect();
      themeWatch.disconnect();
      renderer.release();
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
        // an outline rather than a ring: an inset shadow would sit under the glass
        interactive &&
          "cursor-grab focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground",
        className,
      )}
      // horizontal drags stir the shapes on touch screens; vertical swipes still scroll the page
      style={interactive ? { touchAction: "pan-y pinch-zoom", WebkitTapHighlightColor: "transparent", ...style } : style}
      {...rest}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 block size-full" />
      <div ref={hostRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" />
      {children}
    </div>
  );
}

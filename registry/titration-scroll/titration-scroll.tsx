"use client";
/**
 * Titration Scroll (Dotmira catalog)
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

/** One point of the story: a division of the burette scale. */
export type TitrationStep = {
  title: string;
  text?: string;
  /** Burette reading in mL where this point stands. By default the points are spread from 0 to one mL before the endpoint. */
  volume?: number;
};

/** The call to action at the endpoint: a link with `href`, otherwise a button. */
export type TitrationAction = {
  label: string;
  href?: string;
  onClick?: () => void;
};

/** Texts of the component itself, for other languages. */
export type TitrationScrollLabels = {
  /** Hint under the controls: what the mouse does. */
  hint: string;
  /** The same hint on a touch screen. */
  hintTouch: string;
  previous: string;
  next: string;
  play: string;
  pause: string;
  /** The button that lets one drop fall. */
  drop: string;
  /** Accessible name of the apparatus (a slider of the titrant volume). */
  burette: string;
  /** Accessible name of the list of steps. */
  steps: string;
  /** Word over the last row before the colour has turned. */
  endpoint: string;
  /** Unit of the volume. */
  unit: string;
};

export type TitrationScrollProps = Omit<React.ComponentPropsWithoutRef<"section">, "children"> & {
  /** Points of the story, one per division of the scale (sorted by volume). */
  steps?: TitrationStep[];
  /** Small line over the heading. */
  eyebrow?: string;
  heading?: string;
  /** Paragraph of the section (real text). */
  text?: string;
  /** What appears when the whole flask turns: the last row of the list. */
  result?: { title: string; text?: string };
  /** Call to action in the last row. */
  action?: TitrationAction;
  /** Burette reading at the equivalence point, mL. @default 25 */
  endpoint?: number;
  /** Volume of one drop, mL. @default 0.05 */
  dropVolume?: number;
  /** Capacity of the burette, mL (the length of its scale). @default 50 */
  capacity?: number;
  /** Colour the indicator turns: any CSS colour or a theme variable name. Default: primary (a pink in a neutral theme). */
  indicatorColor?: string;
  /** Speed of the magnetic stirrer, 0 — off. @default 1 */
  stir?: number;
  /**
   * Scroll length of the whole section (CSS length); the stage stays pinned for this length minus one screen.
   * Viewport units (vh, svh, dvh, lvh) are counted in heights of the pinned stage. @default about 0.7 screen per step
   */
  height?: string;
  labels?: Partial<TitrationScrollLabels>;
  /**
   * The apparatus answers the visitor: a click or tap lets one drop fall, holding pours a stream, dragging opens and
   * closes the tap (down or right — more), the pointer over the flask stirs the liquid like a glass rod; the apparatus
   * is a slider for the keyboard and every step is a button. Scrolling the page takes control back. @default true
   */
  interactive?: boolean;
  /** When the visitor stops, the titration runs by itself, turns the colour and starts over. @default true */
  autoPlay?: boolean;
  className?: string;
};

type RGB = [number, number, number];
type Ui = { step: number; done: boolean };
type Engine = {
  onScroll: () => void;
  grab: () => void;
  scrub: (v: number) => void;
  drop: () => void;
  next: (wrap?: boolean) => void;
  prev: () => void;
  goTo: (v: number) => void;
  /** One drop (or a step of the keyboard) from where the volume is heading. */
  nudge: (d: number) => void;
  /** Holding the tap open: the volume runs on until it is let go. */
  pour: (on: boolean) => void;
  toggle: () => void;
  setActive: (on: boolean) => void;
};

/* ---------------------------------------------------------------- apparatus (viewBox units, y down) */

const VB_W = 240;
const VB_H = 360;
const CX = 120;
const TUBE_L = 112;
const TUBE_R = 128;
const TUBE_TOP = 6;
const SCALE_TOP = 14; // the 0 mL line
const SCALE_BOT = 134; // the capacity line
const TUBE_BOT = 146;
const TIP_Y = 206;
const NECK = 16; // half-width of the neck
const BODY = 92; // half-width of the flask at its base
const SH = 236; // where the neck opens into the cone
const BASE = 330;
const LEVEL0 = 288; // surface of the liquid before the first drop
const LEVEL_RISE = 14; // units the surface rises over a full burette
const GRAVITY = 1000; // units per s²
const DROP_R = 2.7;

const halfW = (y: number) => NECK + (BODY - NECK) * clamp01((y - SH) / (BASE - SH));

/* ---------------------------------------------------------------- chemistry */

const KW = 1e-14;
const CONC = 0.1; // mol/L of the acid in the flask and of the base in the burette
const WATER = 25; // mL of water added to the flask
const P_KIN = 9.3; // the indicator turns around this pH

/** pH of the flask after v mL of base, for a strong acid that needs `eq` mL (exact charge balance). */
function phOf(v: number, eq: number) {
  const excess = (CONC * (eq - v)) / (eq + WATER + Math.max(0, v));
  const h = (excess + Math.sqrt(excess * excess + 4 * KW)) / 2;
  return -Math.log10(h);
}
/** Share of the indicator in its coloured form at a pH. */
const indicatorOf = (ph: number) => 1 / (1 + 10 ** (P_KIN - ph));

/* ---------------------------------------------------------------- colours */

const BARE_HSL = /^-?[\d.]+(?:deg)?\s+[\d.]+%\s+[\d.]+%(?:\s*\/\s*[\d.]+%?)?$/;

/** Turns a theme value (a variable name, var(--x), bare Tailwind v3 HSL or any CSS colour) into RGB through one pixel. */
function makeColourProbe() {
  const cell = document.createElement("canvas");
  cell.width = 1;
  cell.height = 1;
  const pen = cell.getContext("2d", { willReadFrequently: true });
  return (style: CSSStyleDeclaration, raw: string | null | undefined): RGB | null => {
    if (!pen) return null;
    let value = (raw ?? "").trim();
    const variable = /^var\(\s*(--[\w-]+)/.exec(value)?.[1] ?? (value.startsWith("--") ? value : "");
    if (variable) value = style.getPropertyValue(variable).trim();
    if (!value) return null;
    if (BARE_HSL.test(value)) value = `hsl(${value})`;
    if (typeof CSS !== "undefined" && typeof CSS.supports === "function" && !CSS.supports("color", value)) return null;
    pen.clearRect(0, 0, 1, 1);
    pen.fillStyle = "#000";
    pen.fillStyle = value;
    pen.fillRect(0, 0, 1, 1);
    const d = pen.getImageData(0, 0, 1, 1).data;
    return d[3] > 8 ? [d[0], d[1], d[2]] : null;
  };
}

const blend = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgb = (c: RGB, alpha = 1) => `rgb(${Math.round(c[0])} ${Math.round(c[1])} ${Math.round(c[2])} / ${alpha.toFixed(3)})`;
const gap = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 441.7;
const lightness = (c: RGB) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
const unit3 = (c: RGB): [number, number, number] => [c[0] / 255, c[1] / 255, c[2] / 255];

type Palette = { paper: RGB; ink: RGB; clear: RGB; tint: RGB; hi: RGB; dark: boolean };

/* ---------------------------------------------------------------- the picture: one frame for either painter */

/** Five floats per dot: x, y (units), size (units), alpha, kind (0 a cloud in the liquid, 1 a drop, 2 the liquid). */
const STRIDE = 5;
const MAX_PUFFS = 150;
const MAX_DOTS = 3 + MAX_PUFFS + 24 + 48;

type Frame = {
  w: number;
  h: number;
  ox: number;
  oy: number;
  s: number;
  level: number;
  dip: number;
  axis: number;
  slosh: number;
  time: number;
  spin: number;
  mix: number;
  ripple: [number, number, number];
  rod: [number, number, number];
  palette: Palette;
  dots: Float32Array;
  count: number;
};

type Painter = {
  kind: "webgl" | "canvas2d";
  fit: (w: number, h: number, dpr: number) => void;
  paint: (f: Frame) => void;
  dispose: () => void;
};

const VERTEX_SHADER = `
attribute vec2 aPos;
attribute vec3 aDot;
uniform vec4 uMap;
uniform vec2 uSize;
uniform float uMaxPoint;
varying float vAlpha;
varying float vKind;
void main() {
  vKind = aDot.z;
  vAlpha = aDot.y;
  if (aDot.z > 1.5) {
    gl_Position = vec4(aPos, 0.0, 1.0);
    gl_PointSize = 1.0;
  } else {
    vec2 px = uMap.xy + aPos * uMap.z;
    gl_Position = vec4(px.x / uSize.x * 2.0 - 1.0, 1.0 - px.y / uSize.y * 2.0, 0.0, 1.0);
    gl_PointSize = clamp(aDot.x * uMap.z, 1.0, uMaxPoint);
  }
}`;

/* The liquid is a cone of an Erlenmeyer flask under a surface with the stirrer's funnel; its tint follows Beer–Lambert
 * through the thickness of the liquid, faint bands turn with the vortex. Clouds are soft points clipped to the liquid. */
const FRAGMENT_SHADER = `
uniform vec4 uMap;
uniform vec2 uSize;
uniform float uLevel;
uniform float uDip;
uniform float uAxis;
uniform float uSlosh;
uniform float uTime;
uniform float uSpin;
uniform float uMix;
uniform vec3 uRipple;
uniform vec3 uRod;
uniform vec3 uClear;
uniform vec3 uTint;
uniform vec3 uInk;
uniform vec3 uHi;
varying float vAlpha;
varying float vKind;
const float CX = ${CX.toFixed(1)};
const float SH = ${SH.toFixed(1)};
const float BASE = ${BASE.toFixed(1)};
const float NECK = ${NECK.toFixed(1)};
const float BODY = ${BODY.toFixed(1)};
const float SLOPE = ${((BASE - SH) / Math.hypot(BASE - SH, BODY - NECK)).toFixed(4)};
const float CORNER = 7.0;
float halfW(float y) { return NECK + (BODY - NECK) * clamp((y - SH) / (BASE - SH), 0.0, 1.0); }
float flaskDist(vec2 p) {
  float side = (abs(p.x - CX) - halfW(p.y)) * SLOPE;
  vec2 q = vec2(side, p.y - BASE) + CORNER;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - CORNER;
}
float surfaceY(float x) {
  float d = (x - uAxis) / 11.0;
  float y = uLevel + uDip * exp(-d * d);
  float rx = abs(x - uRipple.x);
  y += uRipple.z * exp(-uRipple.y * 2.4) * sin(rx * 0.7 - uRipple.y * 13.0) * exp(-rx * 0.05);
  float b = (x - uRod.x) / 12.0;
  y -= uRod.z * 1.4 * exp(-b * b);
  y += uSlosh * sin((x - CX) * 0.06 + uTime * 1.3);
  return y;
}
void main() {
  vec2 p = vec2(gl_FragCoord.x - uMap.x, uSize.y - gl_FragCoord.y - uMap.y) / uMap.z;
  float px = 0.9 / uMap.z;
  float surf = surfaceY(p.x);
  float inside = (1.0 - smoothstep(-px, px, flaskDist(p))) * smoothstep(-px, px, p.y - surf);
  if (vKind > 1.5) {
    if (inside < 0.002) discard;
    float hw = max(1.0, halfW(p.y));
    float xr = clamp((p.x - uAxis) / hw, -0.999, 0.999);
    float thick = sqrt(1.0 - xr * xr);
    float tint = 1.0 - exp(-uMix * (1.2 + 2.6 * thick));
    vec3 col = mix(uClear, uTint, tint);
    float depth = clamp((p.y - uLevel) / max(1.0, BASE - uLevel), 0.0, 1.0);
    col = mix(col, uInk, 0.06 * depth);
    float band = sin(asin(xr) * 4.0 + uSpin - (p.y - uLevel) * 0.12) * thick;
    col = mix(col, uHi, 0.05 + 0.045 * band);
    float s = p.y - surf;
    col = mix(col, uHi, 0.5 * exp(-s * s * 0.45));
    float u = s - 1.8;
    col = mix(col, uInk, 0.12 * exp(-u * u * 0.7));
    if (uRod.z > 0.0) {
      float r = (length(p - uRod.xy) - 7.0) / 1.4;
      col = mix(col, uHi, 0.55 * uRod.z * exp(-r * r));
    }
    float a = inside * 0.95;
    gl_FragColor = vec4(col * a, a);
  } else if (vKind > 0.5) {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c) * 2.0;
    float a = (1.0 - smoothstep(0.78, 1.0, d)) * vAlpha;
    vec3 col = mix(uClear, uInk, 0.2 + 0.3 * smoothstep(0.45, 1.0, d));
    vec2 g = c - vec2(-0.16, -0.2);
    col = mix(col, uHi, 0.75 * exp(-dot(g, g) * 60.0));
    gl_FragColor = vec4(col * a, a);
  } else {
    vec2 c = gl_PointCoord - 0.5;
    float d2 = dot(c, c) * 4.0;
    float a = exp(-d2 * 3.0) * (1.0 - smoothstep(0.75, 1.0, d2)) * vAlpha * inside;
    gl_FragColor = vec4(uTint * a, a);
  }
}`;

const GL_OPTIONS: WebGLContextAttributes = {
  alpha: true,
  depth: false,
  stencil: false,
  antialias: false,
  premultipliedAlpha: true,
  powerPreference: "low-power",
};
const MAX_DPR = 2;
const MAX_PIXELS = 1_600_000;

function openGl(canvas: HTMLCanvasElement): WebGLRenderingContext | null {
  for (const kind of ["webgl2", "webgl"] as const) {
    try {
      const ctx = canvas.getContext(kind, GL_OPTIONS) as WebGLRenderingContext | null;
      if (ctx && !ctx.isContextLost()) return ctx;
    } catch {
      /* try the next kind */
    }
  }
  return null;
}

function linkProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const fmt = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  const head = fmt && fmt.precision > 0 ? "precision highp float;\n" : "precision mediump float;\n";
  const program = gl.createProgram();
  if (!program) return null;
  const made: WebGLShader[] = [];
  let fine = true;
  for (const [stage, source] of [
    [gl.VERTEX_SHADER, VERTEX_SHADER],
    [gl.FRAGMENT_SHADER, head + FRAGMENT_SHADER],
  ] as const) {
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
    gl.bindAttribLocation(program, 0, "aPos");
    gl.bindAttribLocation(program, 1, "aDot");
    gl.linkProgram(program);
    fine = !!gl.getProgramParameter(program, gl.LINK_STATUS);
  }
  for (const unit of made) gl.deleteShader(unit);
  if (fine) return program;
  gl.deleteProgram(program);
  return null;
}

/** The liquid, the clouds and the drops on the GPU: one program, one buffer, one triangle and a batch of points. */
function paintWithGl(canvas: HTMLCanvasElement): Painter | null {
  const gl = openGl(canvas);
  if (!gl) return null;
  const program = linkProgram(gl);
  if (!program) return null;
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, MAX_DOTS * STRIDE * 4, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, STRIDE * 4, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, STRIDE * 4, 8);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const range = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE) as Float32Array | null;
  const maxPoint = range && range.length > 1 ? Math.max(1, range[1]) : 64;
  const spots = new Map<string, WebGLUniformLocation | null>();
  const where = (name: string) => {
    if (!spots.has(name)) spots.set(name, gl.getUniformLocation(program, name));
    return spots.get(name) ?? null;
  };
  let ratio = 1;
  return {
    kind: "webgl",
    fit(w, h, dpr) {
      ratio = Math.min(dpr, MAX_DPR, Math.sqrt(MAX_PIXELS / Math.max(1, w * h)));
      const pw = Math.max(1, Math.round(w * ratio));
      const ph = Math.max(1, Math.round(h * ratio));
      if (canvas.width !== pw) canvas.width = pw;
      if (canvas.height !== ph) canvas.height = ph;
    },
    paint(f) {
      if (gl.isContextLost()) return;
      const k = canvas.width / Math.max(1, f.w);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, f.dots.subarray(0, f.count * STRIDE));
      const p = f.palette;
      gl.uniform4f(where("uMap"), f.ox * k, f.oy * k, f.s * k, 0);
      gl.uniform2f(where("uSize"), canvas.width, canvas.height);
      gl.uniform1f(where("uMaxPoint"), maxPoint);
      gl.uniform1f(where("uLevel"), f.level);
      gl.uniform1f(where("uDip"), f.dip);
      gl.uniform1f(where("uAxis"), f.axis);
      gl.uniform1f(where("uSlosh"), f.slosh);
      gl.uniform1f(where("uTime"), f.time);
      gl.uniform1f(where("uSpin"), f.spin);
      gl.uniform1f(where("uMix"), f.mix);
      gl.uniform3f(where("uRipple"), f.ripple[0], f.ripple[1], f.ripple[2]);
      gl.uniform3f(where("uRod"), f.rod[0], f.rod[1], f.rod[2]);
      gl.uniform3fv(where("uClear"), unit3(p.clear));
      gl.uniform3fv(where("uTint"), unit3(p.tint));
      gl.uniform3fv(where("uInk"), unit3(p.ink));
      gl.uniform3fv(where("uHi"), unit3(p.hi));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (f.count > 3) gl.drawArrays(gl.POINTS, 3, f.count - 3);
    },
    dispose() {
      if (gl.isContextLost()) return;
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}

/** The same picture without WebGL: the liquid as a path, clouds as soft radial discs, drops as small circles. */
function paintWith2d(canvas: HTMLCanvasElement): Painter | null {
  let pen: CanvasRenderingContext2D | null = null;
  try {
    pen = canvas.getContext("2d");
  } catch {
    pen = null;
  }
  if (!pen) return null;
  const ctx = pen;
  let ratio = 1;
  const surfaceAt = (f: Frame, x: number) => {
    const d = (x - f.axis) / 11;
    const rx = Math.abs(x - f.ripple[0]);
    const b = (x - f.rod[0]) / 12;
    return (
      f.level +
      f.dip * Math.exp(-d * d) +
      f.ripple[2] * Math.exp(-f.ripple[1] * 2.4) * Math.sin(rx * 0.7 - f.ripple[1] * 13) * Math.exp(-rx * 0.05) -
      f.rod[2] * 1.4 * Math.exp(-b * b) +
      f.slosh * Math.sin((x - CX) * 0.06 + f.time * 1.3)
    );
  };
  return {
    kind: "canvas2d",
    fit(w, h, dpr) {
      ratio = Math.min(dpr, MAX_DPR);
      const pw = Math.max(1, Math.round(w * ratio));
      const ph = Math.max(1, Math.round(h * ratio));
      if (canvas.width !== pw) canvas.width = pw;
      if (canvas.height !== ph) canvas.height = ph;
    },
    paint(f) {
      const p = f.palette;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(ratio * f.s, 0, 0, ratio * f.s, ratio * f.ox, ratio * f.oy);
      // the inside of the cone
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(CX - NECK, SH - 40);
      ctx.lineTo(CX - NECK, SH);
      ctx.lineTo(CX - halfW(BASE - 7), BASE - 7);
      ctx.quadraticCurveTo(CX - BODY, BASE, CX - BODY + 8, BASE);
      ctx.lineTo(CX + BODY - 8, BASE);
      ctx.quadraticCurveTo(CX + BODY, BASE, CX + halfW(BASE - 7), BASE - 7);
      ctx.lineTo(CX + NECK, SH);
      ctx.lineTo(CX + NECK, SH - 40);
      ctx.closePath();
      ctx.clip();
      ctx.beginPath();
      ctx.moveTo(CX - BODY - 2, BASE + 2);
      for (let x = CX - BODY - 2; x <= CX + BODY + 2; x += 3) ctx.lineTo(x, surfaceAt(f, x));
      ctx.lineTo(CX + BODY + 2, BASE + 2);
      ctx.closePath();
      ctx.fillStyle = rgb(blend(p.clear, p.tint, Math.min(1, f.mix * 0.9)), 0.95);
      ctx.fill();
      ctx.strokeStyle = rgb(p.hi, 0.6);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = CX - BODY; x <= CX + BODY; x += 3) {
        const y = surfaceAt(f, x) + 0.6;
        if (x === CX - BODY) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      const d = f.dots;
      for (let i = 3; i < f.count; i++) {
        const o = i * STRIDE;
        if (d[o + 4] > 0.5) continue;
        const x = d[o];
        const y = d[o + 1];
        const r = d[o + 2] / 2;
        if (y < surfaceAt(f, x) - r) continue;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, rgb(p.tint, d[o + 3]));
        g.addColorStop(1, rgb(p.tint, 0));
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      ctx.restore();
      for (let i = 3; i < f.count; i++) {
        const o = i * STRIDE;
        if (d[o + 4] < 0.5) continue;
        ctx.beginPath();
        ctx.arc(d[o], d[o + 1], d[o + 2] / 2, 0, Math.PI * 2);
        ctx.fillStyle = rgb(blend(p.clear, p.ink, 0.3), d[o + 3]);
        ctx.fill();
      }
    },
    dispose() {
      /* nothing to free */
    },
  };
}

/* ---------------------------------------------------------------- timing */

const MAX_DROPS_PER_S = 16;
const RACK_PER_ENDPOINT = 5200; // ms to run the whole endpoint volume by itself
const FINAL_MS = 3800; // the approach to the endpoint: a run, then one swelling drop
const RETURN_MS = 2600;
const HOLD_MS = 1700;
const HOLD_END_MS = 3800;
const HOLD_FIRST_MS = 1000;
const CALM_STEP_MS = 2600;
const IDLE_HAND_MS = 3000;
const IDLE_SCROLL_MS = 3000;
const FIRST_START_MS = 400;
const BLEND_MS = 420;
const HOLD_TO_POUR_MS = 280;
const POUR_START = 0.7; // mL/s
const POUR_ACCEL = 1.8; // mL/s²
const POUR_MAX = 3.2; // mL/s
const SCROLL_TAKEBACK = 8;
const DRAG_SLOP = 6;
const COLOUR_TAU = 0.32; // s, the colour of the flask eases toward the chemistry
const COLOUR_RATE = 1.2; // share per second at most: a full turn takes longer than 0.8 s, never a flash
const SCREENS_PER_STEP = 0.7;
const VIEWPORT_LENGTH = /^\s*(\d*\.?\d+)\s*(?:vh|svh|dvh|lvh)\s*$/i;
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

const DEFAULT_LABELS: TitrationScrollLabels = {
  hint: "Click for one drop · hold to pour · drag to open the tap · move over the flask to stir",
  hintTouch: "Tap for one drop · hold to pour · swipe sideways to open the tap",
  previous: "Previous step",
  next: "Next step",
  play: "Run by itself",
  pause: "Pause",
  drop: "One drop",
  burette: "Titrant added",
  steps: "Steps",
  endpoint: "Endpoint",
  unit: "mL",
};

const DEFAULT_STEPS: TitrationStep[] = [
  { title: "Measure where you start", text: "Interviews and numbers before anything changes.", volume: 0 },
  { title: "Add one change at a time", text: "Small releases, each one checked on its own.", volume: 6 },
  { title: "Stir it into the work", text: "Every change mixed into the daily routine.", volume: 12 },
  { title: "Watch what lingers", text: "The effect stays a little longer each time.", volume: 18 },
  { title: "Slow down near the end", text: "Drop by drop, so nothing overshoots.", volume: 24 },
];
const DEFAULT_RESULT = { title: "The whole thing turns", text: "One last step, and the result is plain to everyone." };

const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

function clamp01(v: number) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const smooth = (t: number) => t * t * (3 - 2 * t);

function subscribeReduced(onChange: () => void) {
  const mq = window.matchMedia(REDUCED_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function usePrefersReducedMotion(): boolean {
  return React.useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED_QUERY).matches,
    () => false,
  );
}

/** Scroll progress of the pinned range → burette reading: the volume rests on every division for a while. */
function scrollToVolume(p: number, stops: number[]) {
  const n = stops.length;
  if (n === 0) return 0;
  if (n === 1) return stops[0];
  const at = clamp01(p) * (n - 1);
  const i = Math.min(n - 2, Math.floor(at));
  const k = smooth(clamp01((at - i - 0.14) / 0.72));
  return stops[i] + (stops[i + 1] - stops[i]) * k;
}

const formatVolume = (v: number) => (Math.max(0, v) < 10 ? `0${Math.max(0, v).toFixed(2)}` : v.toFixed(2));

/* Frame of the pinned stage in container units: apparatus beside the copy on a landscape stage of 40rem and more,
 * copy, apparatus and steps one under another on a phone. */
const STYLES = `
.dm-tts-stage{container-type:size;--tts-accent:currentColor}
.dm-tts-frame{box-sizing:border-box;display:grid;width:100%;height:100%;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto auto;grid-template-areas:"copy" "scene" "list" "ctrl";gap:1.6cqh;padding:3cqh 5cqw 2.5cqh}
.dm-tts-right{display:contents}
.dm-tts-copy{grid-area:copy;display:flex;min-width:0;flex-direction:column;gap:.4rem}
.dm-tts-list{grid-area:list;min-width:0}
.dm-tts-ctrl{grid-area:ctrl;min-width:0}
.dm-tts-scene{grid-area:scene;position:relative;min-width:0;min-height:0;border-radius:calc(var(--radius) + 6px);outline:none}
.dm-tts-text{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.dm-tts-h{font-size:clamp(22px,6cqw,30px)}
.dm-tts-step:not([data-now]) .dm-tts-body{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.dm-tts-res-more{display:none}
.dm-tts-result[data-done] .dm-tts-res-more{display:flex}
@container (min-width: 40rem) and (min-aspect-ratio: 1/1){
.dm-tts-frame{grid-template-columns:minmax(0,46fr) minmax(0,54fr);grid-template-rows:minmax(0,1fr);grid-template-areas:"scene right";gap:0 4cqw;padding:4cqh 5cqw}
.dm-tts-right{grid-area:right;display:flex;min-width:0;min-height:0;flex-direction:column;justify-content:center;gap:clamp(10px,2.4cqh,26px)}
.dm-tts-h{font-size:clamp(24px,min(4cqw,6cqh),44px)}
.dm-tts-text{display:block;overflow:visible}
.dm-tts-res-more{display:flex}
.dm-tts-result:not([data-done]) .dm-tts-res-more{visibility:hidden}
}
@container (min-width: 40rem) and (min-aspect-ratio: 1/1) and (min-height: 680px){
.dm-tts-step:not([data-now]) .dm-tts-body{position:static;width:auto;height:auto;overflow:visible;clip:auto;white-space:normal}
}
.dm-tts-step,.dm-tts-result{transition:opacity .45s ease,color .45s ease}
.dm-tts-step{opacity:.5}
.dm-tts-step[data-past]{opacity:.78}
.dm-tts-step[data-now]{opacity:1}
.dm-tts-mark{transition:background-color .45s ease,border-color .45s ease,transform .45s ease}
.dm-tts-step[data-past] .dm-tts-mark,.dm-tts-step[data-now] .dm-tts-mark{background:var(--tts-accent);border-color:var(--tts-accent)}
.dm-tts-step[data-now] .dm-tts-mark{transform:scale(1.35)}
.dm-tts-result{opacity:.5}
.dm-tts-result[data-done]{opacity:1}
.dm-tts-result[data-done] .dm-tts-mark{background:var(--tts-accent);border-color:var(--tts-accent);transform:scale(1.35)}
.dm-tts-cta{background:var(--tts-accent);color:var(--tts-on-accent,#fff)}
.dm-tts-stage[data-on] .dm-tts-scene{cursor:pointer;touch-action:pan-y;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
.dm-tts-stage[data-drag],.dm-tts-stage[data-drag] *{cursor:grabbing!important}
.dm-tts-touch{display:none}
@media (hover: none){.dm-tts-mouse{display:none}.dm-tts-touch{display:inline}}
@keyframes dm-tts-hint{0%,100%{opacity:.72}50%{opacity:1}}
.dm-tts-hint{opacity:.85}
.dm-tts-stage[data-live] .dm-tts-hint{animation:dm-tts-hint 2.4s ease-in-out infinite}
@media (prefers-reduced-motion: reduce){.dm-tts-stage .dm-tts-hint{animation:none!important}.dm-tts-step,.dm-tts-result,.dm-tts-mark{transition:none!important}}
`;

/**
 * «Titration»: a pinned section with a burette over an Erlenmeyer flask on a magnetic stirrer. Scrolling opens the
 * tap: drops fall, each one blooms into a pink cloud that the vortex winds into its funnel and the acid clears again.
 * The divisions of the scale are the points of the story, and the text of each one lights up on the right as the
 * burette passes it. The colour follows a real titration curve (strong acid and base, exact pH, an indicator that turns
 * around pH 9.3): for a long time almost nothing changes, the clouds only linger longer and longer, then a single drop
 * turns the whole flask — the endpoint, where the result and the call to action stand. Scrolling back clears it again.
 *
 * The apparatus answers the visitor (`interactive`): a click or tap lets one drop fall, holding pours a stream, dragging
 * runs the tap (down or right — more), and the pointer over the flask stirs the liquid like a glass rod; the apparatus
 * is a slider for the keyboard (arrows — a drop, Page Up/Down — a step, Home, End) and every step is a button. When
 * the visitor stops, the titration runs by itself (`autoPlay`), turns the colour and starts over. With reduced motion
 * there are no drops or vortex: the colour changes calmly with the volume, and every control still works.
 *
 * The liquid is drawn with WebGL (WebGL2 or WebGL1), with a Canvas 2D fallback; colours come from the theme
 * (background, foreground, primary) in Tailwind CSS v3 (bare HSL tokens) and v4 projects, light and dark. The section
 * follows the window's own scrolling: place it in the normal flow of the page, not inside an element with its own scrollbar.
 */
export function TitrationScroll({
  steps: stepsProp,
  eyebrow = "From first test to result",
  heading = "Nothing, nothing… then everything",
  text = "Most of the work changes nothing you can see. Each step only lingers a little longer, until one last drop turns the whole flask.",
  result = DEFAULT_RESULT,
  action,
  endpoint = 25,
  dropVolume = 0.05,
  capacity = 50,
  indicatorColor,
  stir = 1,
  height,
  labels: labelsProp,
  interactive = true,
  autoPlay = true,
  className,
  style,
  ...rest
}: TitrationScrollProps) {
  const reduced = usePrefersReducedMotion();
  const labels = React.useMemo<TitrationScrollLabels>(() => ({ ...DEFAULT_LABELS, ...labelsProp }), [labelsProp]);

  const cap = Math.max(5, Number.isFinite(capacity) ? capacity : 50);
  const dv = clamp(Number.isFinite(dropVolume) ? dropVolume : 0.05, 0.01, 1);
  const eq = clamp(Number.isFinite(endpoint) ? endpoint : 25, dv * 6, cap * 0.85);
  /* The last stop lets exactly one drop fall past the equivalence point (the drops are counted whole). */
  const vEnd = (Math.ceil(eq / dv - 1e-9) + 1.02) * dv;
  const vMax = Math.min(cap, eq + Math.max(3, eq * 0.15));

  const steps = React.useMemo(() => {
    const list = stepsProp && stepsProp.length > 0 ? stepsProp : DEFAULT_STEPS;
    const n = list.length;
    const top = Math.max(0, eq - Math.max(1, dv * 4));
    return list
      .map((s, i) => {
        const spread = n > 1 ? (top * i) / (n - 1) : 0;
        const v = clamp(Number.isFinite(s.volume) ? (s.volume as number) : spread, 0, eq - dv * 2);
        return { ...s, v, key: `${i}-${s.title}` };
      })
      .sort((a, b) => a.v - b.v);
  }, [stepsProp, eq, dv]);
  const stops = React.useMemo(() => [...steps.map((s) => s.v), vEnd], [steps, vEnd]);

  const sectionRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const sceneRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const probeRef = React.useRef<HTMLSpanElement>(null);
  const columnRef = React.useRef<SVGRectElement>(null);
  const meniscusRef = React.useRef<SVGPathElement>(null);
  const handleRef = React.useRef<SVGGElement>(null);
  const barRef = React.useRef<SVGRectElement>(null);
  const knobRef = React.useRef<SVGLineElement>(null);
  const ledRef = React.useRef<SVGCircleElement>(null);
  const plainRef = React.useRef<SVGPathElement>(null);
  const readRef = React.useRef<HTMLSpanElement>(null);
  const engineRef = React.useRef<Engine | null>(null);
  const wakeRef = React.useRef<() => void>(() => {});
  const scrollRef = React.useRef({ p: 0 });
  const autoRef = React.useRef(false);
  const pointerRef = React.useRef({ x: 0, y: 0, vx: 0, vy: 0, t: 0, on: false });
  const reducedRef = React.useRef(reduced);
  reducedRef.current = reduced;
  const settingsRef = React.useRef({ autoPlay, interactive });
  settingsRef.current = { autoPlay, interactive };
  const stopsRef = React.useRef(stops);
  stopsRef.current = stops;
  const viewRef = React.useRef({ eq, dv, cap, vMax, stir, indicatorColor, steps, unit: labels.unit, resultTitle: result.title });
  viewRef.current = { eq, dv, cap, vMax, stir, indicatorColor, steps, unit: labels.unit, resultTitle: result.title };

  const [backend, setBackend] = React.useState<"webgl" | "canvas2d" | "none">("webgl");
  const [stageHeight, setStageHeight] = React.useState(0);
  const [ui, setUi] = React.useState<Ui>({ step: 0, done: false });
  const [inView, setInView] = React.useState(false);
  const [pageVisible, setPageVisible] = React.useState(true);
  const [playing, setPlaying] = React.useState(false);

  const volume = useMotionValue(stops[0] ?? 0);
  const { scrollY } = useScroll();

  // Progress of the pinned range from the section's own rectangles on every window scroll. While the tap is run by
  // hand or by itself the engine decides (a real scroll hands control back to the page).
  const syncScroll = React.useCallback(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    const box = section.getBoundingClientRect();
    const range = box.height - stage.getBoundingClientRect().height;
    const p = range > 0 ? clamp01(-box.top / range) : box.top <= 0 ? 1 : 0;
    scrollRef.current = { p };
    if (engineRef.current) engineRef.current.onScroll();
    else volume.set(scrollToVolume(p, stopsRef.current));
  }, [volume]);

  // The hand on the tap: scroll mode follows the page, hand mode is moved by the visitor or runs by itself.
  React.useEffect(() => {
    let raf = 0;
    let pourRaf = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    type Glide = { from: number; to: number | null; start: number; dur: number; ease: (t: number) => number; done?: () => void };
    let glide: Glide | null = null;
    let mode: "scroll" | "hand" = "scroll";
    let handY = 0;
    let paused = false;
    let chosen = false; // play was pressed: runs even with autoPlay off
    let active = false;
    let started = false;
    let holding = false; // a drag or a pour is in progress
    let pourRate = 0;
    let pourLast = 0;

    const calm = () => reducedRef.current;
    const scrollTarget = () => scrollToVolume(scrollRef.current.p, stopsRef.current);
    const stopTimer = () => {
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
    };
    const stopGlide = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      glide = null;
    };
    const stopPour = () => {
      if (pourRaf) cancelAnimationFrame(pourRaf);
      pourRaf = 0;
    };
    const wanted = () => settingsRef.current.autoPlay || chosen;
    const report = () => {
      const on = mode === "hand" && !paused && wanted();
      autoRef.current = on && active && !holding;
      setPlaying(on);
    };
    const step = (now: number) => {
      raf = 0;
      if (!glide) return;
      const k = clamp01((now - glide.start) / glide.dur);
      const to = glide.to ?? scrollTarget();
      volume.set(glide.from + (to - glide.from) * glide.ease(k));
      if (k < 1) {
        raf = requestAnimationFrame(step);
        return;
      }
      const done = glide.done;
      glide = null;
      done?.();
    };
    const glideTo = (to: number | null, dur: number, done?: () => void, ease: (t: number) => number = easeInOut) => {
      stopGlide();
      const from = volume.get();
      const target = to ?? scrollTarget();
      if (dur <= 0 || Math.abs(target - from) < 1e-6) {
        volume.set(target);
        done?.();
        return;
      }
      glide = { from, to, start: performance.now(), dur, ease, done };
      raf = requestAnimationFrame(step);
    };
    const after = (ms: number, then: () => void) => {
      stopTimer();
      timer = setTimeout(() => {
        timer = undefined;
        then();
      }, ms);
    };
    const runTime = (from: number, to: number) =>
      calm() ? 0 : Math.round(clamp((Math.abs(to - from) / viewRef.current.eq) * RACK_PER_ENDPOINT, 800, 2200));
    /** A move asked for by the visitor is quicker than the run by itself. */
    const pullTime = (from: number, to: number) =>
      calm() ? 0 : Math.round(clamp((Math.abs(to - from) / viewRef.current.eq) * RACK_PER_ENDPOINT * 0.55, 180, 1300));
    const canRun = () => mode === "hand" && !paused && active && !holding && wanted();

    /** The approach to the endpoint: a quick run to the last whole drop before it, then one drop swells and falls. */
    const finalEase = (from: number, to: number) => {
      const knee = to - 1.02 * viewRef.current.dv;
      const share = to - from > 1e-6 ? clamp01((knee - from) / (to - from)) : 0;
      return (t: number) => (t < 0.55 ? share * easeOut(t / 0.55) : share + (1 - share) * smooth((t - 0.55) / 0.45));
    };

    /** The tap runs to the next division, rests, and after the endpoint the flask is emptied and the run starts over. */
    const walk = () => {
      if (!canRun()) return;
      const s = stopsRef.current;
      if (s.length === 0) return;
      const v = volume.get();
      const last = s[s.length - 1];
      if (v >= last - 1e-4) {
        glideTo(s[0], calm() ? 0 : RETURN_MS, () => after(calm() ? CALM_STEP_MS : HOLD_FIRST_MS, walk));
        return;
      }
      const next = s.find((x) => x > v + 1e-4) ?? last;
      const isLast = next >= last - 1e-4;
      const hold = isLast ? HOLD_END_MS : HOLD_MS;
      const then = () => after(calm() ? Math.max(hold, CALM_STEP_MS) : hold, walk);
      if (isLast && !calm()) glideTo(next, FINAL_MS, then, finalEase(v, next));
      else glideTo(next, runTime(v, next), then);
    };
    const settle = () => {
      stopTimer();
      if (canRun()) after(IDLE_HAND_MS, walk);
    };
    const armIdle = () => {
      stopTimer();
      if (mode !== "scroll" || !settingsRef.current.autoPlay || paused || !active) return;
      // the first start comes quickly, so the preview never rests on a still picture
      after(started ? IDLE_SCROLL_MS : FIRST_START_MS, () => {
        const stage = stageRef.current;
        if (mode !== "scroll" || glide || !stage) return;
        const box = stage.getBoundingClientRect();
        const seen = Math.min(box.bottom, window.innerHeight) - Math.max(box.top, 0);
        if (box.height <= 0 || seen < box.height * 0.6) {
          armIdle();
          return;
        }
        started = true;
        takeOver();
        report();
        walk();
      });
    };
    const takeOver = () => {
      stopTimer();
      handY = window.scrollY;
      mode = "hand";
    };
    const byHand = () => {
      takeOver();
      chosen = false;
      report();
    };
    const aim = () => (glide && glide.to !== null ? glide.to : volume.get());
    const pourStep = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - pourLast) / 1000));
      pourLast = now;
      pourRate = Math.min(POUR_MAX, pourRate + POUR_ACCEL * dt);
      volume.set(clamp(volume.get() + pourRate * dt, 0, viewRef.current.vMax));
      pourRaf = requestAnimationFrame(pourStep);
    };

    const engine: Engine = {
      onScroll() {
        if (mode === "hand") {
          if (Math.abs(window.scrollY - handY) <= SCROLL_TAKEBACK || holding) return;
          mode = "scroll";
          chosen = false;
          report();
          stopTimer();
          glideTo(null, calm() ? 0 : BLEND_MS);
        } else if (!glide) volume.set(scrollTarget());
        armIdle();
      },
      grab() {
        byHand();
        stopGlide();
        holding = true;
        report();
      },
      scrub(v) {
        volume.set(clamp(v, 0, viewRef.current.vMax));
      },
      drop() {
        holding = false;
        settle();
        report();
      },
      next(wrap = true) {
        byHand();
        const v = aim();
        const s = stopsRef.current;
        const next = s.find((x) => x > v + 1e-4);
        if (next !== undefined) glideTo(next, pullTime(volume.get(), next), settle);
        else if (wrap && s.length > 0) glideTo(s[0], calm() ? 0 : RETURN_MS * 0.6, settle);
        else settle();
      },
      prev() {
        byHand();
        const v = aim();
        const prev = stopsRef.current.filter((x) => x < v - 1e-4).pop();
        if (prev !== undefined) glideTo(prev, pullTime(volume.get(), prev), settle);
        else settle();
      },
      goTo(to) {
        byHand();
        const target = clamp(to, 0, viewRef.current.vMax);
        glideTo(target, pullTime(volume.get(), target), settle);
      },
      nudge(d) {
        byHand();
        const target = clamp(aim() + d, 0, viewRef.current.vMax);
        glideTo(target, calm() ? 0 : 160, settle, (t) => t);
      },
      pour(on) {
        if (on) {
          byHand();
          stopGlide();
          stopPour();
          holding = true;
          pourRate = POUR_START;
          pourLast = performance.now();
          pourRaf = requestAnimationFrame(pourStep);
          report();
          return;
        }
        stopPour();
        holding = false;
        settle();
        report();
      },
      toggle() {
        if (mode === "hand" && !paused && wanted()) {
          paused = true;
          stopTimer();
          stopGlide();
          report();
          return;
        }
        paused = false;
        takeOver();
        chosen = true;
        report();
        stopGlide();
        walk();
      },
      setActive(on) {
        active = on;
        if (!on) {
          stopTimer();
          if (mode === "hand") stopGlide();
        } else if (mode === "hand") settle();
        else armIdle();
        report();
      },
    };
    engineRef.current = engine;
    return () => {
      engineRef.current = null;
      autoRef.current = false;
      stopGlide();
      stopPour();
      stopTimer();
    };
  }, [volume]);

  useMotionValueEvent(scrollY, "change", syncScroll);
  useMotionValueEvent(volume, "change", () => wakeRef.current());

  // The picture: drops, clouds, the vortex and the colour of the flask; the burette column, the tap and the stirrer in
  // the SVG; the readout, the slider's spoken value and the step in focus. Runs only on screen and in a visible tab.
  useIsomorphicLayoutEffect(() => {
    const scene = sceneRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const probe = probeRef.current;
    if (!scene || !stage || !probe) return;

    let painter: Painter | null = null;
    if (canvas && backend === "webgl") {
      painter = paintWithGl(canvas);
      if (!painter) {
        setBackend("canvas2d");
        return;
      }
    } else if (canvas && backend === "canvas2d") {
      painter = paintWith2d(canvas);
      if (!painter) {
        setBackend("none");
        return;
      }
    }

    const dots = new Float32Array(MAX_DOTS * STRIDE);
    let palette: Palette | null = null;
    let W = 0;
    let H = 0;
    let fit = { ox: 0, oy: 0, s: 1 };
    let raf = 0;
    let last = 0;
    let time = 0;
    let onScreen = true;
    let lost = false;

    // the titration itself: drops are counted whole, so the endpoint always comes with exactly one drop
    let emitted = 0; // drops that have left the tip
    let landed = 0; // drops in the flask
    let lastDrop = -1e9;
    let flow = 0; // mL/s, smoothed: turns the tap's handle
    let stream = 0; // 0..1, a thin stream when the drops cannot keep up
    let prevV = volume.get();
    let shownMix = -1;
    let spin = 0;
    let barAngle = 0;
    let stirNow = 0;
    let lean = 0;
    let rodOn = 0;
    const ripple: [number, number, number] = [CX, 9, 0];
    type Drop = { y: number; vy: number; n: number };
    type Puff = { x: number; y: number; z: number; vy: number; age: number; size0: number; str: number; tau: number };
    let drops: Drop[] = [];
    let puffs: Puff[] = [];
    let seed = 20261216;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    let readText = "";
    let ariaNow = "";
    let ariaText = "";
    let shownStep = -2;
    let shownDone: boolean | null = null;
    let svgKey = "";

    const readColours = () => {
      const probeColour = makeColourProbe();
      const look = getComputedStyle(stage);
      const ink = probeColour(look, look.color) ?? [20, 20, 20];
      const paper = probeColour(look, look.backgroundColor) ?? (lightness(ink) > 0.5 ? [10, 10, 10] : [255, 255, 255]);
      const dark = lightness(paper) < 0.45;
      const wanted = viewRef.current.indicatorColor;
      let tint = (wanted ? probeColour(look, wanted) : null) ?? probeColour(look, getComputedStyle(probe).backgroundColor);
      // a neutral theme (primary ≈ text or background): the classic pink of the indicator, a little softened
      if (!tint || gap(tint, ink) < 0.2 || gap(tint, paper) < 0.15) tint = blend([214, 58, 146], paper, dark ? 0.08 : 0.04);
      const clear = blend(blend(paper, ink, dark ? 0.13 : 0.06), [120, 170, 214], dark ? 0.1 : 0.12);
      const hi: RGB = dark ? blend(paper, [255, 255, 255], 0.4) : [255, 255, 255];
      palette = { paper, ink, clear, tint, hi, dark };
      stage.style.setProperty("--tts-accent", rgb(tint));
      stage.style.setProperty("--tts-titrant", rgb(blend(clear, ink, dark ? 0.08 : 0.1)));
      stage.style.setProperty("--tts-on-accent", lightness(tint) > 0.62 ? rgb(blend(ink, [0, 0, 0], dark ? 0.6 : 0)) : "#fff");
      shownMix = -1;
      svgKey = "";
    };

    const measure = () => {
      W = scene.offsetWidth;
      H = scene.offsetHeight;
      setStageHeight(stage.offsetHeight);
      if (!W || !H) return;
      const s = Math.min(W / VB_W, H / VB_H);
      fit = { s, ox: (W - VB_W * s) / 2, oy: (H - VB_H * s) / 2 };
      painter?.fit(W, H, window.devicePixelRatio || 1);
    };

    const levelOf = (vInFlask: number) => LEVEL0 - (clamp(vInFlask, 0, viewRef.current.cap) / viewRef.current.cap) * LEVEL_RISE;

    const spawnPuffs = (n: number, level: number) => {
      const v = viewRef.current;
      const near = clamp01((landed * v.dv) / v.eq);
      const turned = shownMix > 0.5;
      const tau = turned ? 1.4 : 0.45 + 4.4 * near ** 4;
      const str = (turned ? 0.35 : 0.85) * Math.min(1.6, Math.sqrt(n));
      for (let i = 0; i < 5; i++) {
        if (puffs.length >= MAX_PUFFS) puffs.shift();
        const a = rnd() * Math.PI * 2;
        const r = 1 + rnd() * 3;
        puffs.push({
          x: Math.cos(a) * r - lean,
          y: level + 1.5 + i * 1.6,
          z: Math.sin(a) * r,
          vy: 18 + rnd() * 16,
          age: 0,
          size0: 6 + rnd() * 4,
          str: str * (0.7 + rnd() * 0.3),
          tau,
        });
      }
    };

    const draw = (now: number) => {
      const v = viewRef.current;
      const calm = reducedRef.current;
      const dt = last ? Math.min(0.064, (now - last) / 1000) : 1 / 60;
      last = now;
      let moving = false;
      const V = volume.get();
      const dropsWanted = Math.floor(V / v.dv + 1e-6);

      // the tap: drops leave the tip (at most 16 a second, a stream beyond that), land and bloom
      if (calm || !painter) {
        emitted = dropsWanted;
        landed = dropsWanted;
        drops = [];
        puffs = [];
        stream = 0;
        flow = 0;
      } else {
        if (dropsWanted < emitted) {
          // scrolling back: the drops in the air and the flask's share go back with the burette
          emitted = dropsWanted;
          drops = [];
          landed = Math.min(landed, dropsWanted);
          for (const p of puffs) p.tau = Math.min(p.tau, 0.35);
        }
        const owed = dropsWanted - emitted;
        if (owed > 0 && now - lastDrop >= 1000 / MAX_DROPS_PER_S) {
          const n = owed >= 2 ? owed : 1;
          emitted += n;
          lastDrop = now;
          drops.push({ y: TIP_Y + DROP_R * 0.6, vy: 14, n });
        }
        const rate = Math.max(0, (V - prevV) / dt);
        flow += (rate - flow) * (1 - Math.exp(-dt / 0.15));
        stream += (clamp01((flow / v.dv - 12) / 10) - stream) * (1 - Math.exp(-dt / 0.12));
      }
      prevV = V;

      const level = levelOf(landed * v.dv);
      const keep: Drop[] = [];
      for (const d of drops) {
        d.vy += GRAVITY * dt;
        d.y += d.vy * dt;
        if (d.y >= level - 1) {
          landed += d.n;
          ripple[0] = CX + lean;
          ripple[1] = 0;
          ripple[2] = 0.9 + Math.min(1.1, d.n * 0.1);
          spawnPuffs(d.n, level);
        } else keep.push(d);
      }
      drops = keep;
      if (landed > emitted) landed = emitted;

      // the colour of the flask: the indicator at the pH of what has landed, eased and never faster than a slow turn
      const ph = phOf(landed * v.dv, v.eq);
      const target = indicatorOf(ph);
      if (shownMix < 0) shownMix = target;
      else {
        const want = (target - shownMix) * (1 - Math.exp(-dt / COLOUR_TAU));
        const step = clamp(want, -COLOUR_RATE * dt, COLOUR_RATE * dt);
        shownMix += step;
        if (Math.abs(target - shownMix) > 0.002) moving = true;
        else shownMix = target;
      }

      // the stirrer and the visitor's rod
      const ptr = pointerRef.current;
      const inLiquid = ptr.on && ptr.y > level - 6 && ptr.y < BASE && Math.abs(ptr.x - CX) < halfW(ptr.y);
      if (calm) {
        stirNow = 0;
        lean = 0;
        rodOn = 0;
      } else {
        const stirWanted = Math.max(0, v.stir) * (ptr.on ? 1.6 : 1);
        stirNow += (stirWanted - stirNow) * (1 - Math.exp(-dt / 0.5));
        const leanWanted = ptr.on ? clamp((ptr.x - CX) / (BODY * 0.9), -1, 1) * 12 : 0;
        lean += (leanWanted - lean) * (1 - Math.exp(-dt / 0.35));
        rodOn += ((inLiquid ? 1 : 0) - rodOn) * (1 - Math.exp(-dt / 0.15));
      }
      if (!calm) {
        time += dt;
        spin += dt * stirNow * 3.4;
        barAngle += dt * stirNow * Math.PI * 2 * 1.8;
        ripple[1] += dt;
        if (ripple[1] > 4) ripple[2] = 0;
        if (stirNow > 0.01 || rodOn > 0.01 || drops.length || puffs.length || stream > 0.01) moving = true;
      }

      // clouds: carried round the axis (faster near it), down the funnel, out along the bottom, up the walls
      const axis = CX + lean;
      const keepPuffs: Puff[] = [];
      const omegaMax = 2.6 * stirNow;
      const flowA = 9 * stirNow;
      for (const p of puffs) {
        p.age += dt;
        const r = Math.hypot(p.x, p.z) || 1e-3;
        const om = omegaMax / (1 + (r / 14) ** 2);
        const c = Math.cos(om * dt);
        const sn = Math.sin(om * dt);
        const nx = p.x * c - p.z * sn;
        const nz = p.x * sn + p.z * c;
        p.x = nx;
        p.z = nz;
        const hw = halfW(p.y);
        const h = clamp01((p.y - level) / Math.max(1, BASE - level));
        const q = clamp01(r / Math.max(1, hw));
        const vr = -flowA * Math.sin(Math.PI * q) * Math.cos(Math.PI * h);
        const vy = flowA * 0.9 * Math.cos(Math.PI * q) * Math.sin(Math.PI * h);
        p.x += (p.x / r) * vr * dt;
        p.z += (p.z / r) * vr * dt;
        p.vy *= Math.exp(-dt * 2.2);
        p.y += (vy + p.vy) * dt;
        // the rod: clouds curl around the pointer and are dragged along with it
        if (rodOn > 0.05) {
          const sx = axis + p.x;
          const dx = sx - ptr.x;
          const dy = p.y - ptr.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 30) {
            const fall = (1 - dist / 30) ** 2 * rodOn;
            p.x += (-dy / Math.max(4, dist)) * 34 * fall * dt + ptr.vx * 0.5 * fall * dt;
            p.y += (dx / Math.max(4, dist)) * 34 * fall * dt + ptr.vy * 0.5 * fall * dt;
          }
        }
        const rr = Math.hypot(p.x, p.z);
        const lim = Math.max(2, halfW(p.y) - 4);
        if (rr > lim) {
          p.x *= lim / rr;
          p.z *= lim / rr;
        }
        p.y = clamp(p.y, level + 1, BASE - 3);
        if (p.str * Math.exp(-p.age / p.tau) > 0.012) keepPuffs.push(p);
      }
      puffs = keepPuffs;

      // the dots for the painter
      let count = 0;
      const put = (x: number, y: number, size: number, alpha: number, kind: number) => {
        if (count >= MAX_DOTS) return;
        const o = count * STRIDE;
        dots[o] = x;
        dots[o + 1] = y;
        dots[o + 2] = size;
        dots[o + 3] = alpha;
        dots[o + 4] = kind;
        count++;
      };
      put(-1, -1, 0, 1, 2);
      put(3, -1, 0, 1, 2);
      put(-1, 3, 0, 1, 2);
      for (const p of puffs) {
        const size = Math.min(44, p.size0 + 11 * Math.sqrt(p.age));
        const depth = clamp(p.z / Math.max(1, halfW(p.y)), -1, 1);
        const alpha = p.str * Math.exp(-p.age / p.tau) * (p.size0 / size) ** 0.45 * (0.82 + 0.18 * depth);
        put(axis + p.x, p.y, size * (1 + 0.08 * depth), Math.min(1, alpha), 0);
      }
      if (stream > 0.02) {
        for (let y = TIP_Y + 2; y < level; y += 3) put(CX, y, 1.9, 0.75 * stream, 1);
      }
      for (const d of drops) put(CX, d.y, DROP_R * 2 * Math.min(1.8, Math.cbrt(d.n)), 0.95, 1);
      // a drop swelling at the tip
      const hanging = calm || !painter ? 0 : clamp01(V / v.dv - dropsWanted);
      if (hanging > 0.25 && stream < 0.3) {
        const r = DROP_R * Math.cbrt(hanging);
        put(CX, TIP_Y + r * 0.8, r * 2, 0.95, 1);
      }

      if (painter && palette && !lost && W && H) {
        painter.paint({
          w: W,
          h: H,
          ox: fit.ox,
          oy: fit.oy,
          s: fit.s,
          level,
          dip: calm ? 1.5 : 2 + 5 * stirNow,
          axis,
          slosh: calm ? 0 : 0.35 * stirNow,
          time,
          spin,
          mix: clamp01(shownMix),
          ripple,
          rod: [ptr.x, ptr.y, calm ? 0 : rodOn],
          palette,
          dots,
          count,
        });
      }

      // the SVG: the column in the burette, the tap's handle, the stir bar, the knob; a plain liquid without a canvas
      const y = SCALE_TOP + (clamp(V, 0, v.cap) / v.cap) * (SCALE_BOT - SCALE_TOP);
      const open = clamp01(flow / 1.4) * 72 + (stream > 0.3 ? 10 : 0);
      const bar = Math.abs(Math.cos(barAngle));
      const key = `${y.toFixed(2)}|${open.toFixed(1)}|${bar.toFixed(3)}|${stirNow.toFixed(2)}|${shownMix.toFixed(3)}|${level.toFixed(2)}`;
      if (key !== svgKey) {
        svgKey = key;
        columnRef.current?.setAttribute("y", y.toFixed(2));
        columnRef.current?.setAttribute("height", Math.max(0, TUBE_BOT - y).toFixed(2));
        meniscusRef.current?.setAttribute("d", `M${TUBE_L + 1.5} ${(y - 0.6).toFixed(2)} Q${CX} ${(y + 2.6).toFixed(2)} ${TUBE_R - 1.5} ${(y - 0.6).toFixed(2)}`);
        handleRef.current?.setAttribute("transform", `rotate(${open.toFixed(1)} ${CX} 154)`);
        const len = 6 + 28 * bar;
        barRef.current?.setAttribute("x", (CX - len / 2).toFixed(2));
        barRef.current?.setAttribute("width", len.toFixed(2));
        const knob = -2.2 + Math.min(2, stirNow) * 1.6;
        knobRef.current?.setAttribute("x2", (204 + Math.cos(knob) * 4.4).toFixed(2));
        knobRef.current?.setAttribute("y2", (344 + Math.sin(knob) * 4.4).toFixed(2));
        ledRef.current?.setAttribute("opacity", (0.35 + 0.5 * clamp01(stirNow)).toFixed(2));
        if (plainRef.current && palette) {
          const ly = level.toFixed(1);
          plainRef.current.setAttribute(
            "d",
            `M${(CX - halfW(level)).toFixed(1)} ${ly} H${(CX + halfW(level)).toFixed(1)} L${(CX + halfW(BASE - 7)).toFixed(1)} ${BASE - 7} Q${CX + BODY} ${BASE} ${CX + BODY - 8} ${BASE} H${CX - BODY + 8} Q${CX - BODY} ${BASE} ${(CX - halfW(BASE - 7)).toFixed(1)} ${BASE - 7}Z`,
          );
          plainRef.current.style.fill = rgb(blend(palette.clear, palette.tint, clamp01(shownMix) * 0.9));
        }
      }

      // words: the readout, the slider's spoken value, the step in focus and the endpoint
      const read = `${formatVolume(V)} ${v.unit} · pH ${ph.toFixed(2)}`;
      if (readRef.current && read !== readText) {
        readText = read;
        readRef.current.textContent = read;
      }
      let current = -1;
      v.steps.forEach((s, i) => {
        if (V >= s.v - 1e-4) current = i;
      });
      const done = shownMix > 0.5;
      const now2 = V.toFixed(2);
      if (now2 !== ariaNow) {
        ariaNow = now2;
        scene.setAttribute("aria-valuenow", now2);
      }
      const said = done ? v.resultTitle : current >= 0 ? v.steps[current].title : "";
      const spoken = `${V.toFixed(2)} ${v.unit}, pH ${ph.toFixed(1)}${said ? `, ${said}` : ""}`;
      if (spoken !== ariaText) {
        ariaText = spoken;
        scene.setAttribute("aria-valuetext", spoken);
      }
      if (current !== shownStep || done !== shownDone) {
        shownStep = current;
        shownDone = done;
        setUi({ step: current, done });
      }
      return moving;
    };

    const live = () => onScreen && !document.hidden && !lost;
    const loop = (now: number) => {
      raf = 0;
      const more = draw(now);
      if (more && live()) raf = requestAnimationFrame(loop);
      else last = 0;
    };
    const wake = () => {
      if (!raf && live()) raf = requestAnimationFrame(loop);
    };
    wakeRef.current = wake;

    readColours();
    measure();
    draw(performance.now());
    last = 0;
    wake();

    const ac = new AbortController();
    const { signal } = ac;
    const sizeWatch =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            measure();
            svgKey = "";
            wake();
          });
    sizeWatch?.observe(scene);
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
    screenWatch?.observe(scene);
    const recolour = () => {
      readColours();
      wake();
    };
    const themeWatch = new MutationObserver(recolour);
    for (const node of [document.documentElement, document.body]) {
      if (node) themeWatch.observe(node, { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-mode"] });
    }
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", recolour, { signal });
    window.matchMedia(REDUCED_QUERY).addEventListener("change", wake, { signal });
    document.addEventListener("visibilitychange", wake, { signal });
    window.addEventListener(
      "resize",
      () => {
        measure();
        wake();
      },
      { signal },
    );
    if (canvas && painter?.kind === "webgl") {
      // the GPU can take the context away: pause, then build the painter again, or fall back to Canvas 2D
      canvas.addEventListener(
        "webglcontextlost",
        (e) => {
          e.preventDefault();
          lost = true;
          if (raf) cancelAnimationFrame(raf);
          raf = 0;
        },
        { signal },
      );
      canvas.addEventListener(
        "webglcontextrestored",
        () => {
          const again = paintWithGl(canvas);
          if (!again) {
            setBackend("canvas2d");
            return;
          }
          painter = again;
          lost = false;
          measure();
          wake();
        },
        { signal },
      );
    }
    return () => {
      ac.abort();
      sizeWatch?.disconnect();
      screenWatch?.disconnect();
      themeWatch.disconnect();
      if (raf) cancelAnimationFrame(raf);
      painter?.dispose();
      wakeRef.current = () => {};
    };
  }, [volume, backend, indicatorColor]);

  // Props that only change the picture: draw again.
  React.useEffect(() => {
    wakeRef.current();
  }, [steps, eq, dv, cap, stir, reduced, labels]);

  useIsomorphicLayoutEffect(syncScroll, [stageHeight, syncScroll]);

  // The titration runs by itself only while the section is on screen and the tab is visible.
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

  /* ------------------------------------------------------------ the visitor */

  /** Pointer in apparatus units: a host that scales the preview (CSS zoom, transform) is divided out. */
  const inApparatus = (e: React.PointerEvent) => {
    const el = sceneRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const scale = el.offsetWidth > 0 && r.width > 0 ? r.width / el.offsetWidth : 1;
    const x = (e.clientX - r.left) / scale;
    const y = (e.clientY - r.top) / scale;
    const W = el.offsetWidth;
    const H = el.offsetHeight;
    const s = Math.min(W / VB_W, H / VB_H) || 1;
    return { ux: (x - (W - VB_W * s) / 2) / s, uy: (y - (H - VB_H * s) / 2) / s, scale, s, h: H };
  };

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

  // A press: a short one lets one drop fall, a long one pours; a drag runs the tap (down or right — more).
  const pressRef = React.useRef<{ id: number; x0: number; y0: number; v0: number; touch: boolean; moved: boolean; pouring: boolean } | null>(null);
  const pourTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const dropPourTimer = () => {
    if (pourTimer.current !== undefined) clearTimeout(pourTimer.current);
    pourTimer.current = undefined;
  };
  React.useEffect(() => dropPourTimer, []);
  const endPress = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const press = pressRef.current;
    if (!press || press.id !== e.pointerId) return;
    pressRef.current = null;
    dropPourTimer();
    stageRef.current?.removeAttribute("data-drag");
    lockSelection(false);
    if (press.pouring) engineRef.current?.pour(false);
    else if (press.moved) engineRef.current?.drop();
    else if (!cancelled) engineRef.current?.nudge(dv);
  };
  const sceneHandlers = interactive
    ? {
        onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          const press = { id: e.pointerId, x0: e.clientX, y0: e.clientY, v0: volume.get(), touch: e.pointerType === "touch", moved: false, pouring: false };
          pressRef.current = press;
          dropPourTimer();
          pourTimer.current = setTimeout(() => {
            pourTimer.current = undefined;
            if (pressRef.current !== press || press.moved) return;
            press.pouring = true;
            stageRef.current?.setAttribute("data-drag", "");
            engineRef.current?.pour(true);
          }, HOLD_TO_POUR_MS);
        },
        onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
          const at = inApparatus(e);
          const press = pressRef.current;
          if (press && press.id === e.pointerId && !press.pouring && at) {
            const dx = e.clientX - press.x0;
            const dy = e.clientY - press.y0;
            if (!press.moved) {
              const far = press.touch ? Math.abs(dx) > DRAG_SLOP && Math.abs(dx) > Math.abs(dy) : Math.hypot(dx, dy) > DRAG_SLOP;
              if (far) {
                press.moved = true;
                press.x0 = e.clientX;
                press.y0 = e.clientY;
                press.v0 = volume.get();
                dropPourTimer();
                engineRef.current?.grab();
                stageRef.current?.setAttribute("data-drag", "");
                lockSelection(true);
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  /* capture is a convenience: the drag still works inside the scene */
                }
              }
            }
            if (press.moved) {
              const forward = (e.clientX - press.x0 + (press.touch ? 0 : e.clientY - press.y0)) / at.scale;
              // the height of the scene runs the burette from empty past the endpoint
              engineRef.current?.scrub(press.v0 + (forward / Math.max(1, at.h * 0.9)) * viewRef.current.vMax);
            }
          }
          if (e.pointerType === "touch" || !at) return;
          const p = pointerRef.current;
          const t = performance.now();
          const k = p.on && t - p.t < 100 ? 1000 / Math.max(8, t - p.t) : 0;
          p.vx = clamp((at.ux - p.x) * k, -400, 400);
          p.vy = clamp((at.uy - p.y) * k, -400, 400);
          p.x = at.ux;
          p.y = at.uy;
          p.t = t;
          p.on = true;
          wakeRef.current();
        },
        onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
          endPress(e, false);
        },
        onPointerCancel(e: React.PointerEvent<HTMLDivElement>) {
          endPress(e, true);
        },
        onPointerLeave(e: React.PointerEvent<HTMLDivElement>) {
          if (e.pointerType === "touch") return;
          const press = pressRef.current;
          if (press && press.id === e.pointerId && press.pouring) endPress(e, true);
          if (press && press.moved) return;
          pointerRef.current.on = false;
          wakeRef.current();
        },
        onContextMenu(e: React.MouseEvent<HTMLDivElement>) {
          if (pressRef.current) e.preventDefault();
        },
        onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
          const engine = engineRef.current;
          if (!engine) return;
          const big = e.shiftKey ? 20 : 1;
          if (e.key === "ArrowRight" || e.key === "ArrowUp") engine.nudge(dv * big);
          else if (e.key === "ArrowLeft" || e.key === "ArrowDown") engine.nudge(-dv * big);
          else if (e.key === "PageUp") engine.next(false);
          else if (e.key === "PageDown") engine.prev();
          else if (e.key === "Home") engine.goTo(0);
          else if (e.key === "End") engine.goTo(stopsRef.current[stopsRef.current.length - 1] ?? 0);
          else if (e.key === "Enter" || e.key === " ") engine.nudge(dv);
          else return;
          e.preventDefault();
        },
      }
    : {};
  React.useEffect(() => {
    if (interactive) return;
    pointerRef.current.on = false;
    wakeRef.current();
  }, [interactive]);

  const screens = height ? VIEWPORT_LENGTH.exec(height) : null;
  const travel = Math.max(1.6, (stops.length - 1) * SCREENS_PER_STEP);
  const sectionHeight = height
    ? screens && stageHeight > 0
      ? Math.max(1, Number(screens[1]) / 100) * stageHeight
      : height
    : stageHeight > 0
      ? (1 + travel) * stageHeight
      : `${((1 + travel) * 100).toFixed(0)}svh`;

  const StepTag = interactive ? "button" : "div";
  const majors = Array.from({ length: Math.floor(cap / 5) + 1 }, (_, i) => i * 5);
  const minors = Array.from({ length: Math.floor(cap) + 1 }, (_, i) => i).filter((m) => m % 5 !== 0);
  const yOf = (v: number) => SCALE_TOP + (clamp(v, 0, cap) / cap) * (SCALE_BOT - SCALE_TOP);
  const actionClass =
    "dm-tts-cta inline-flex h-9 items-center justify-center rounded-[var(--radius)] px-4 text-sm font-medium shadow-sm transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

  return (
    <section ref={sectionRef} {...rest} className={cn("relative w-full", className)} style={{ ...style, height: sectionHeight }}>
      <style>{STYLES}</style>
      <div
        ref={stageRef}
        data-live={live ? "" : undefined}
        data-on={interactive ? "" : undefined}
        className="dm-tts-stage sticky top-0 isolate h-svh w-full overflow-hidden bg-background text-foreground"
      >
        <span ref={probeRef} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 size-px bg-primary opacity-0" />
        <div className="dm-tts-frame">
          <div
            ref={sceneRef}
            className="dm-tts-scene focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            role="slider"
            tabIndex={interactive ? 0 : -1}
            aria-label={labels.burette}
            aria-orientation="vertical"
            aria-valuemin={0}
            aria-valuemax={Number(vMax.toFixed(2))}
            aria-disabled={interactive ? undefined : true}
            {...sceneHandlers}
          >
            {backend !== "none" ? (
              <canvas key={backend} ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 block size-full" />
            ) : null}
            <svg
              viewBox={`0 0 ${VB_W} ${VB_H}`}
              preserveAspectRatio="xMidYMid meet"
              aria-hidden="true"
              focusable="false"
              className="pointer-events-none absolute inset-0 block size-full overflow-visible"
            >
              {backend === "none" ? <path ref={plainRef} opacity="0.95" /> : null}
              {/* stand and clamp */}
              <rect x="19" y="4" width="4.5" height="330" rx="2" fill="currentColor" fillOpacity="0.16" />
              <rect x="21" y="137" width="90" height="5" rx="2" fill="currentColor" fillOpacity="0.2" />
              <rect x="107" y="133" width="26" height="12" rx="3" fill="none" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.4" />
              {/* burette: glass, the titrant column, the meniscus */}
              <rect ref={columnRef} x={TUBE_L + 1} y={SCALE_TOP} width={TUBE_R - TUBE_L - 2} height={TUBE_BOT - SCALE_TOP} style={{ fill: "var(--tts-titrant, currentColor)" }} />
              <path ref={meniscusRef} fill="none" stroke="currentColor" strokeOpacity="0.7" strokeWidth="1.1" />
              <path
                d={`M${TUBE_L} ${TUBE_TOP} V${TUBE_BOT} L${CX - 3} 150 V158 L${CX - 1.6} ${TIP_Y} H${CX + 1.6} L${CX + 3} 158 V150 L${TUBE_R} ${TUBE_BOT} V${TUBE_TOP}`}
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.62"
                strokeWidth="1.3"
                strokeLinejoin="round"
              />
              <path d={`M${CX - 2.2} 150 V158 L${CX - 0.9} ${TIP_Y - 1} H${CX + 0.9} L${CX + 2.2} 158 V150Z`} style={{ fill: "var(--tts-titrant, currentColor)" }} />
              <line x1={TUBE_L + 3} x2={TUBE_L + 3} y1={TUBE_TOP + 4} y2={TUBE_BOT - 4} stroke="currentColor" strokeOpacity="0.14" strokeWidth="1.2" />
              {/* scale: mL every 1, numbers every 5 */}
              <g stroke="currentColor" strokeOpacity="0.5" strokeWidth="0.6">
                {minors.map((m) => (
                  <line key={`n${m}`} x1={TUBE_R - 4} x2={TUBE_R} y1={yOf(m)} y2={yOf(m)} />
                ))}
                {majors.map((m) => (
                  <line key={`j${m}`} x1={TUBE_R - 7} x2={TUBE_R} y1={yOf(m)} y2={yOf(m)} strokeWidth="0.9" />
                ))}
              </g>
              <g fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fontSize="5.6" fill="currentColor" fillOpacity="0.62" dominantBaseline="middle">
                {majors.map((m) => (
                  <text key={`t${m}`} x={TUBE_R + 2.5} y={yOf(m)}>
                    {m}
                  </text>
                ))}
              </g>
              {/* the divisions of the story */}
              <g>
                {steps.map((s, i) => {
                  const y = yOf(s.v);
                  const on = ui.step >= i;
                  return (
                    <g key={s.key}>
                      <line x1={TUBE_L - 12} x2={TUBE_L} y1={y} y2={y} strokeWidth="1.4" style={{ stroke: "var(--tts-accent)" }} opacity={on ? 1 : 0.45} />
                      <circle cx={TUBE_L - 17} cy={y} r="4.4" style={{ fill: on ? "var(--tts-accent)" : "none", stroke: "var(--tts-accent)" }} strokeWidth="1" opacity={on ? 1 : 0.6} />
                      <text
                        x={TUBE_L - 17}
                        y={y + 0.3}
                        fontSize="5"
                        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        className={on ? "fill-background" : "fill-current"}
                      >
                        {i + 1}
                      </text>
                    </g>
                  );
                })}
                <line x1={TUBE_L - 12} x2={TUBE_L} y1={yOf(eq)} y2={yOf(eq)} strokeWidth="1.4" strokeDasharray="2 1.4" style={{ stroke: "var(--tts-accent)" }} opacity={ui.done ? 1 : 0.6} />
              </g>
              {/* stopcock: the barrel and a handle that turns open with the flow */}
              <circle cx={CX} cy="154" r="5.4" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.2" />
              <g ref={handleRef}>
                <rect x={CX - 15} y="152.4" width="30" height="3.2" rx="1.6" fill="currentColor" fillOpacity="0.55" />
              </g>
              {/* Erlenmeyer flask */}
              <path
                d={`M${CX - NECK - 3} 194 H${CX + NECK + 3} M${CX - NECK} 194 V${SH} L${CX - halfW(BASE - 7)} ${BASE - 7} Q${CX - BODY} ${BASE} ${CX - BODY + 8} ${BASE} H${CX + BODY - 8} Q${CX + BODY} ${BASE} ${CX + halfW(BASE - 7)} ${BASE - 7} L${CX + NECK} ${SH} V194`}
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.62"
                strokeWidth="1.5"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              <path d={`M${CX - NECK + 4} 202 V${SH - 2} L${CX - 52} 286`} fill="none" stroke="currentColor" strokeOpacity="0.12" strokeWidth="2" strokeLinecap="round" />
              {/* stir bar and stirrer */}
              <rect ref={barRef} x={CX - 17} y={BASE - 9} width="34" height="5" rx="2.5" fill="currentColor" fillOpacity="0.75" />
              <rect x="14" y="332" width="212" height="24" rx="5" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
              <circle cx="204" cy="344" r="6" fill="none" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.2" />
              <line ref={knobRef} x1="204" y1="344" x2="200" y2="340" stroke="currentColor" strokeOpacity="0.8" strokeWidth="1.4" strokeLinecap="round" />
              <circle ref={ledRef} cx="36" cy="344" r="2.4" style={{ fill: "var(--tts-accent)" }} opacity="0.6" />
            </svg>
          </div>

          <div className="dm-tts-right">
            <div className="dm-tts-copy">
              {eyebrow ? <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted-foreground">{eyebrow}</p> : null}
              <h2 className="dm-tts-h text-balance font-semibold leading-[1.08] tracking-tight">{heading}</h2>
              {text ? <p className="dm-tts-text text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">{text}</p> : null}
            </div>

            <ol aria-label={labels.steps} className="dm-tts-list m-0 flex list-none flex-col gap-[clamp(2px,0.9cqh,10px)] p-0">
              {steps.map((s, i) => {
                const now = ui.step === i && !ui.done;
                const past = ui.step > i || (ui.done && ui.step >= i);
                return (
                  <li key={s.key}>
                    <StepTag
                      {...(interactive
                        ? {
                            type: "button" as const,
                            "aria-current": now ? ("step" as const) : undefined,
                            onClick: () => engineRef.current?.goTo(s.v),
                          }
                        : {})}
                      data-now={now ? "" : undefined}
                      data-past={past ? "" : undefined}
                      className="dm-tts-step grid w-full grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 rounded-[var(--radius)] px-1.5 py-0.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                    >
                      <span aria-hidden="true" className="dm-tts-mark relative top-[-1px] inline-block size-2 rounded-full border border-current" />
                      <span className="flex min-w-0 flex-col">
                        <span className="flex min-w-0 items-baseline gap-2">
                          <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
                            {formatVolume(s.v)} {labels.unit}
                          </span>
                          <span className="truncate text-sm font-semibold sm:text-[15px]">{s.title}</span>
                        </span>
                        {s.text ? <span className="dm-tts-body text-[13px] leading-snug text-muted-foreground sm:text-sm">{s.text}</span> : null}
                      </span>
                    </StepTag>
                  </li>
                );
              })}
              <li data-done={ui.done ? "" : undefined} className="dm-tts-result grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 px-1.5 pt-1">
                <span aria-hidden="true" className="dm-tts-mark relative top-[-1px] inline-block size-2 rounded-full border border-current" />
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="flex min-w-0 items-baseline gap-2">
                    <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
                      {formatVolume(eq)} {labels.unit}
                    </span>
                    <span className="truncate text-sm font-semibold sm:text-[15px]">{ui.done ? result.title : labels.endpoint}</span>
                  </span>
                  <span className="dm-tts-res-more flex-col items-start gap-2">
                    {result.text ? <span className="text-[13px] leading-snug text-muted-foreground sm:text-sm">{result.text}</span> : null}
                    {action ? (
                      action.href ? (
                        <a href={action.href} onClick={action.onClick} className={actionClass}>
                          {action.label}
                        </a>
                      ) : (
                        <button type="button" onClick={action.onClick} className={actionClass}>
                          {action.label}
                        </button>
                      )
                    ) : null}
                  </span>
                </span>
              </li>
            </ol>

            <div className="dm-tts-ctrl flex flex-col gap-2">
              {interactive ? (
                <div className="flex flex-wrap items-center gap-1.5">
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
                  <button
                    type="button"
                    onClick={() => engineRef.current?.nudge(dv)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius)] border border-border bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  >
                    <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true" focusable="false">
                      <path d="M6 1.2C4.6 3.4 3 5.2 3 7.2a3 3 0 0 0 6 0c0-2-1.6-3.8-3-6z" className="fill-current" />
                    </svg>
                    {labels.drop}
                  </button>
                  <span ref={readRef} aria-hidden="true" className="ml-1 min-w-0 truncate font-mono text-xs tabular-nums text-muted-foreground" />
                </div>
              ) : (
                <span ref={readRef} aria-hidden="true" className="font-mono text-xs tabular-nums text-muted-foreground" />
              )}
              {interactive ? (
                <p aria-hidden="true" className="dm-tts-hint font-mono text-[12px] leading-snug text-muted-foreground sm:text-[13px]">
                  <span className="dm-tts-mouse">{labels.hint}</span>
                  <span className="dm-tts-touch">{labels.hintTouch}</span>
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default TitrationScroll;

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

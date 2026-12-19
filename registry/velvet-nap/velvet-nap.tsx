"use client";
/**
 * Velvet Nap Background (Dotmira catalog)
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

export type VelvetNapProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "color"> & {
  /**
   * Dye of the velvet: a CSS colour (`#1f6f5c`, `oklch(0.5 0.1 170)`) or a theme variable name such as `--primary`
   * or `--chart-2`. The fabric keeps its hue and takes the lightness of the theme: deep on a dark page, pale on a
   * light one. Defaults to the theme's `--primary`.
   */
  color?: string;
  /**
   * How strongly the light follows the pile, from `0` (a matte cloth) to `1` (brushed areas turn bright with the
   * pile and dark against it).
   * @default 0.9
   */
  sheen?: number;
  /**
   * Radius of the hand that strokes the pile, in CSS pixels. It grows a little on large areas and shrinks on phones.
   * @default 70
   */
  brushSize?: number;
  /**
   * Seconds a trace takes to lift back into the resting pile. With reduced motion traces stay until Escape smooths
   * them, as on real velvet.
   * @default 10
   */
  recovery?: number;
  /**
   * Pace of the invisible hand and of the slow drape: `0` stops both (the pointer still brushes), `2` is twice as
   * fast.
   * @default 1
   */
  speed?: number;
  /**
   * The visitor brushes the velvet: moving the pointer lays the pile along the stroke, pressing and dragging presses
   * it flat, a click or tap leaves a swirl; arrow keys stroke from the hint button. Also works with reduced motion.
   * @default true
   */
  interactive?: boolean;
  /**
   * Short line at the bottom edge telling the visitor how to play; it is also the keyboard entry point. An empty
   * string hides it until it gets keyboard focus.
   * @default "Move to brush the velvet · drag to press · tap for a swirl"
   */
  hint?: string;
  /**
   * Keyboard instructions read by screen readers for the hint button.
   * @default "Arrow keys stroke the pile, Shift makes longer strokes, Enter or Space leaves a swirl, Escape smooths the velvet."
   */
  keyboardHelp?: string;
  /** Classes for the wrapper (`relative w-full min-h-80` by default); set height and layout here. */
  className?: string;
  /** Content drawn above the velvet. */
  children?: React.ReactNode;
};

type Rgb = [number, number, number];

/** One pass of a brush over the pile: a capsule from a to b (CSS pixels of the wrapper). */
type Stroke = {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  radius: number;
  /** share of the way the pile turns towards the stroke in this pass, 0–1 */
  amount: number;
  /** how flat the pile is pressed, 0–1 */
  press: number;
  /** a swirl around a instead of a straight stroke */
  swirl: boolean;
};

type Palette = { shadow: Rgb; base: Rgb; sheen: Rgb; grain: number };

type Look = Palette & { lightX: number; lightY: number; clock: number; contrast: number };

/** A piece of velvet: the pile field (direction and pressure per cell) plus the way it is lit. */
type Loom = {
  /** Size in CSS pixels and device pixel ratio; false when the GPU could not allocate the field. */
  fit(cssW: number, cssH: number, dpr: number): boolean;
  /** Moves the pile back towards rest by `relax` (at least `floor` per channel), then applies the strokes. */
  advance(strokes: Stroke[], relax: number, floor: number): void;
  /**
   * Moves what is shown a share of the way towards the pile (1 copies it). This low-pass keeps every change of
   * brightness gradual: even a fast back-and-forth scrub cannot make the cloth flicker.
   */
  follow(rate: number): void;
  show(look: Look): void;
  drop(): void;
};

const SLOTS = 4; // strokes per GPU pass
const REST_LENGTH = 0.5; // how far the resting pile leans along its direction (1 is lying flat)
const LIGHT_ANGLE = -0.46; // light comes from the right and a little from above (CSS y points down)
const GL_DPR_MAX = 2;
const GL_PIXELS_MAX = 2_100_000;
const GL_CELL = 4; // CSS pixels per pile cell on the GPU
const GL_CELLS_MAX = 320;
const CPU_CELL = 8;
const CPU_CELLS_MAX = 170;
const HAND_PACE = 2; // the hand's clock runs this much faster than the drape and the light
const START_CLOCK = 12.6; // by now the hand has pressed for six seconds in a wide loop, so the first frame shows a long trace
const WARM_SECONDS = 6; // the hand strokes this long before the first frame
const HAND_WAIT_MS = 1400; // the hand comes back this long after the visitor's last touch
const SWIRL_MS = 450; // a swirl is laid down over this time, never in one frame
const FOLLOW_SECONDS = 0.16; // time constant of what is shown following the pile (a scrub at 3 Hz shows at a quarter)
const TAP_SLOP = 9;
const TAP_MS = 450;

// Shared by both GPU programs: one triangle larger than the screen, uv from 0 to 1
const CORNER_SHADER = `
attribute vec2 aCorner;
varying vec2 vUv;
void main() {
  vUv = aCorner * 0.5 + 0.5;
  gl_Position = vec4(aCorner, 0.0, 1.0);
}
`;

// The pile field. Each cell keeps the direction the fibres lean (rg, length = how far they lean) and how flat they
// are pressed (b). Every frame the pile lifts back towards its resting lean, then each brush stroke turns the cells
// under it towards the stroke direction (or around a swirl) and presses them.
const PILE_SHADER = `
varying vec2 vUv;
uniform sampler2D uPile;
uniform vec2 uCss;
uniform float uRelax;
uniform float uFloor;
uniform float uReset;
uniform vec4 uPath[${SLOTS}];
uniform vec4 uHand[${SLOTS}];

vec2 restingLean(vec2 p) {
  float wander = 0.24 * sin(p.y * 0.0045 + p.x * 0.0021) + 0.1 * sin(p.x * 0.011 - p.y * 0.003);
  return normalize(vec2(wander, 1.0)) * ${REST_LENGTH.toFixed(2)};
}

void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uCss;
  vec3 rest = vec3(restingLean(p), 0.0);
  vec4 cell = texture2D(uPile, vUv);
  vec3 pile = mix(vec3(cell.rg * 2.0 - 1.0, cell.b), rest, uReset);

  // lift back: a share of the way, but at least one 8-bit step, so the last traces do not stall
  vec3 gap = rest - pile;
  pile += sign(gap) * min(abs(gap), max(abs(gap) * uRelax, vec3(uFloor)));

  for (int i = 0; i < ${SLOTS}; i++) {
    vec4 path = uPath[i];
    vec4 hand = uHand[i];
    if (hand.y <= 0.0) continue;
    vec2 along = path.zw - path.xy;
    float span = dot(along, along);
    float k = span > 0.0 ? clamp(dot(p - path.xy, along) / span, 0.0, 1.0) : 0.0;
    float reach = length(p - path.xy - along * k);
    float touch = hand.y * (1.0 - smoothstep(hand.x * 0.3, hand.x, reach));
    if (touch <= 0.0) continue;
    vec2 lean = pile.xy;
    if (hand.w > 0.5) {
      vec2 away = p - path.xy;
      float r = length(away);
      touch *= smoothstep(0.0, hand.x * 0.22, r);
      away = r > 0.001 ? away / r : vec2(0.0, 1.0);
      lean = away * 0.5 + vec2(-away.y, away.x) * 0.866;
    } else if (span > 0.0) {
      lean = along * inversesqrt(span);
    }
    pile.xy = mix(pile.xy, lean, touch);
    pile.z = mix(pile.z, max(pile.z, hand.z), touch);
  }

  float l = length(pile.xy);
  if (l > 1.0) pile.xy /= l;
  gl_FragColor = vec4(pile.xy * 0.5 + 0.5, clamp(pile.z, 0.0, 1.0), 1.0);
}
`;

// What is shown follows the pile a share of the way each frame (at least one 8-bit step, so it always arrives)
const FOLLOW_SHADER = `
varying vec2 vUv;
uniform sampler2D uShown;
uniform sampler2D uPile;
uniform float uRate;
void main() {
  vec4 shown = texture2D(uShown, vUv);
  vec4 pile = texture2D(uPile, vUv);
  vec4 gap = pile - shown;
  vec4 next = shown + sign(gap) * min(abs(gap), max(abs(gap) * uRate, vec4(1.0 / 255.0)));
  gl_FragColor = uRate >= 1.0 ? pile : next;
}
`;

// The cloth. Light catches fibres that lie towards it (bright) and misses fibres that lie away (dark); standing
// fibres show the deep dye. A slow drape adds soft folds whose flanks glow, as velvet does at grazing angles, and a
// fine grain runs along the pile.
const CLOTH_SHADER = `
varying vec2 vUv;
uniform sampler2D uPile;
uniform vec2 uCss;
uniform vec3 uShadow;
uniform vec3 uBase;
uniform vec3 uSheen;
uniform vec2 uLight;
uniform float uClock;
uniform float uContrast;
uniform float uGrain;

float hash(vec2 q) {
  vec3 r = fract(vec3(q.xyx) * 0.1031);
  r += dot(r, r.yzx + 33.33);
  return fract((r.x + r.y) * r.z);
}

float lump(vec2 x) {
  vec2 i = floor(x);
  vec2 f = x - i;
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

float drape(vec2 q, float t) {
  return 0.5 * sin(1.7 * q.x + 0.6 * sin(1.1 * q.y + 0.4 * t) + 0.25 * t)
    + 0.35 * sin(2.6 * q.y - 0.8 * q.x + 0.5 * sin(0.9 * q.x - 0.3 * t) - 0.2 * t);
}

// fine streaks along one fixed axis; four of them are blended by the pile direction, so the grain turns with the
// pile without ever sliding
float fibres(vec2 p, vec2 axis) {
  return lump(vec2(dot(p, vec2(-axis.y, axis.x)) * 0.75, dot(p, axis) * 0.08));
}

void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uCss;
  vec4 cell = texture2D(uPile, vUv);
  vec2 lean = cell.rg * 2.0 - 1.0;
  float len = length(lean);
  vec2 dir = len > 0.02 ? lean / len : vec2(0.0, 1.0);
  float lie = clamp(len * 0.8 + cell.b * 0.5, 0.0, 1.0);

  vec2 q = p / min(uCss.x, uCss.y) * 1.6;
  float h0 = drape(q, uClock);
  vec2 slope = vec2(drape(q + vec2(0.02, 0.0), uClock) - h0, drape(q + vec2(0.0, 0.02), uClock) - h0) / 0.02;
  float fold = clamp(-dot(slope, uLight) * 0.07, -0.14, 0.14);
  float rim = smoothstep(0.4, 2.2, length(slope)) * 0.2;

  // pressed pile shines whatever its direction; the direction then decides between bright and dark
  float tone = 0.5 + uContrast * (0.5 * lie * dot(dir, uLight) + 0.3 * cell.b) + fold + (lump(p * 0.011) - 0.5) * 0.06;
  tone = clamp(tone, 0.0, 1.0);
  vec3 col = tone < 0.5 ? mix(uShadow, uBase, tone * 2.0) : mix(uBase, uSheen, tone * 2.0 - 1.0);
  col = mix(col, uSheen, rim * (0.35 + 0.65 * lie));

  vec2 d2 = dir * dir;
  float diag = 0.5 * (dir.x + dir.y) * (dir.x + dir.y);
  float anti = 0.5 * (dir.x - dir.y) * (dir.x - dir.y);
  vec4 w = vec4(d2.x * d2.x, d2.y * d2.y, diag * diag, anti * anti);
  float grain = (fibres(p, vec2(1.0, 0.0)) * w.x + fibres(p, vec2(0.0, 1.0)) * w.y
    + fibres(p, vec2(0.7071, 0.7071)) * w.z + fibres(p, vec2(0.7071, -0.7071)) * w.w) / (w.x + w.y + w.z + w.w);
  col *= 1.0 + (grain - 0.5) * uGrain * (0.55 + 0.9 * lie);
  col += (hash(p * 1.37 + 17.0) - 0.5) / 255.0;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

const ease = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function fieldSize(cssW: number, cssH: number, cell: number, most: number): [number, number] {
  let w = Math.max(8, Math.round(cssW / cell));
  let h = Math.max(8, Math.round(cssH / cell));
  const over = Math.max(w, h) / most;
  if (over > 1) {
    w = Math.max(8, Math.round(w / over));
    h = Math.max(8, Math.round(h / over));
  }
  return [w, h];
}

/** The resting lean of the pile at a point, the same formula as in PILE_SHADER. */
function restingLean(x: number, y: number): [number, number] {
  const wander = 0.24 * Math.sin(y * 0.0045 + x * 0.0021) + 0.1 * Math.sin(x * 0.011 - y * 0.003);
  const n = Math.hypot(wander, 1);
  return [(wander / n) * REST_LENGTH, (1 / n) * REST_LENGTH];
}

/** The velvet on the GPU: WebGL2 if possible, else WebGL1; the field lives in two RGBA8 textures (ping-pong). */
function weaveOnGpu(canvas: HTMLCanvasElement): Loom | null {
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
  const prelude = `precision ${high && high.precision > 0 ? "highp" : "mediump"} float;\n`;
  const compiled: WebGLShader[] = [];
  const stage = (type: number, text: string) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    compiled.push(shader);
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
  };
  const link = (fragment: string) => {
    const vs = stage(gl.VERTEX_SHADER, CORNER_SHADER);
    const fs = stage(gl.FRAGMENT_SHADER, prelude + fragment);
    const program = vs && fs ? gl.createProgram() : null;
    if (!program || !vs || !fs) return null;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.bindAttribLocation(program, 0, "aCorner");
    gl.linkProgram(program);
    if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
    gl.deleteProgram(program);
    return null;
  };
  const pileProgram = link(PILE_SHADER);
  const followProgram = pileProgram ? link(FOLLOW_SHADER) : null;
  const clothProgram = followProgram ? link(CLOTH_SHADER) : null;
  for (const shader of compiled) gl.deleteShader(shader); // linked programs keep what they need
  if (!pileProgram || !followProgram || !clothProgram) {
    if (pileProgram) gl.deleteProgram(pileProgram);
    if (followProgram) gl.deleteProgram(followProgram);
    return null;
  }

  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const where = (program: WebGLProgram, names: string[]) =>
    Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(program, n)])) as Record<string, WebGLUniformLocation | null>;
  const pu = where(pileProgram, ["uPile", "uCss", "uRelax", "uFloor", "uReset", "uPath[0]", "uHand[0]"]);
  const fu = where(followProgram, ["uShown", "uPile", "uRate"]);
  const cu = where(clothProgram, ["uPile", "uCss", "uShadow", "uBase", "uSheen", "uLight", "uClock", "uContrast", "uGrain"]);

  type Sheet = { texture: WebGLTexture; frame: WebGLFramebuffer };
  const sheet = (w: number, h: number): Sheet | null => {
    const texture = gl.createTexture();
    const frame = gl.createFramebuffer();
    if (!texture || !frame) return null;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (complete) return { texture, frame };
    gl.deleteTexture(texture);
    gl.deleteFramebuffer(frame);
    return null;
  };
  const tear = (pair: Sheet[]) => {
    for (const s of pair) {
      gl.deleteTexture(s.texture);
      gl.deleteFramebuffer(s.frame);
    }
  };

  // 0 and 1: the pile (ping-pong); 2 and 3: what is shown (ping-pong)
  let sheets: Sheet[] = [];
  let front = 0;
  let seen = 2;
  let cols = 0;
  let rows = 0;
  let cssW = 1;
  let cssH = 1;
  const paths = new Float32Array(SLOTS * 4);
  const hands = new Float32Array(SLOTS * 4);

  const pass = (source: WebGLTexture, target: Sheet, strokes: Stroke[], relax: number, floor: number, reset: number) => {
    paths.fill(0);
    hands.fill(0);
    strokes.slice(0, SLOTS).forEach((s, i) => {
      paths.set([s.ax, s.ay, s.bx, s.by], i * 4);
      hands.set([s.radius, s.amount, s.press, s.swirl ? 1 : 0], i * 4);
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
    gl.viewport(0, 0, cols, rows);
    gl.useProgram(pileProgram);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, source);
    gl.uniform1i(pu.uPile, 0);
    gl.uniform2f(pu.uCss, cssW, cssH);
    gl.uniform1f(pu.uRelax, relax);
    gl.uniform1f(pu.uFloor, floor);
    gl.uniform1f(pu.uReset, reset);
    gl.uniform4fv(pu["uPath[0]"], paths);
    gl.uniform4fv(pu["uHand[0]"], hands);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };

  const trace = (shown: WebGLTexture, pile: WebGLTexture, target: Sheet, rate: number) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
    gl.viewport(0, 0, cols, rows);
    gl.useProgram(followProgram);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, shown);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, pile);
    gl.uniform1i(fu.uShown, 0);
    gl.uniform1i(fu.uPile, 1);
    gl.uniform1f(fu.uRate, rate);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.activeTexture(gl.TEXTURE0);
  };

  return {
    fit(w, h, dpr) {
      if (gl.isContextLost()) return true;
      cssW = Math.max(1, w);
      cssH = Math.max(1, h);
      let scale = Math.min(dpr, GL_DPR_MAX);
      if (cssW * cssH * scale * scale > GL_PIXELS_MAX) scale = Math.sqrt(GL_PIXELS_MAX / (cssW * cssH));
      const pw = Math.max(1, Math.round(cssW * scale));
      const ph = Math.max(1, Math.round(cssH * scale));
      if (canvas.width !== pw) canvas.width = pw;
      if (canvas.height !== ph) canvas.height = ph;
      const [c, r] = fieldSize(cssW, cssH, GL_CELL, GL_CELLS_MAX);
      if (c === cols && r === rows && sheets.length) return true;
      const fresh: Sheet[] = [];
      for (let i = 0; i < 4; i++) {
        const made = sheet(c, r);
        if (!made) {
          tear(fresh);
          return false;
        }
        fresh.push(made);
      }
      const old = sheets;
      const [oldFront, oldSeen] = [front, seen];
      cols = c;
      rows = r;
      sheets = fresh;
      front = 0;
      seen = 2;
      // a new size keeps the strokes: the old pile and the old view are resampled into the new ones (uv-based)
      if (old.length) {
        pass(old[oldFront].texture, sheets[0], [], 0, 0, 0);
        trace(old[oldSeen].texture, old[oldSeen].texture, sheets[2], 1);
      } else {
        pass(sheets[1].texture, sheets[0], [], 0, 0, 1);
        trace(sheets[0].texture, sheets[0].texture, sheets[2], 1);
      }
      tear(old);
      return true;
    },
    advance(strokes, relax, floor) {
      if (gl.isContextLost() || !sheets.length) return;
      for (let i = 0; i < Math.max(1, strokes.length); i += SLOTS) {
        const first = i === 0;
        pass(sheets[front].texture, sheets[1 - front], strokes.slice(i, i + SLOTS), first ? relax : 0, first ? floor : 0, 0);
        front = 1 - front;
      }
    },
    follow(rate) {
      if (gl.isContextLost() || !sheets.length) return;
      trace(sheets[seen].texture, sheets[front].texture, sheets[5 - seen], rate);
      seen = 5 - seen;
    },
    show(look) {
      if (gl.isContextLost() || !sheets.length) return;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(clothProgram);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, sheets[seen].texture);
      gl.uniform1i(cu.uPile, 0);
      gl.uniform2f(cu.uCss, cssW, cssH);
      gl.uniform3fv(cu.uShadow, look.shadow);
      gl.uniform3fv(cu.uBase, look.base);
      gl.uniform3fv(cu.uSheen, look.sheen);
      gl.uniform2f(cu.uLight, look.lightX, look.lightY);
      gl.uniform1f(cu.uClock, look.clock);
      gl.uniform1f(cu.uContrast, look.contrast);
      gl.uniform1f(cu.uGrain, look.grain);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    drop() {
      if (gl.isContextLost()) return;
      tear(sheets);
      sheets = [];
      gl.deleteBuffer(corners);
      gl.deleteProgram(pileProgram);
      gl.deleteProgram(followProgram);
      gl.deleteProgram(clothProgram);
    },
  };
}

/**
 * The velvet without WebGL: the same pile rule on the CPU on a coarser grid (8 CSS pixels a cell), lit by the same
 * formula without the grain and drawn into a small canvas that the browser scales up smoothly. The grain is a still
 * texture above it.
 */
function weaveOnCpu(canvas: HTMLCanvasElement): Loom | null {
  const pen = canvas.getContext("2d");
  if (!pen) return null;
  let cols = 0;
  let rows = 0;
  let cssW = 1;
  let cssH = 1;
  let pile = new Float32Array(0);
  let shown = new Float32Array(0);
  let picture: ImageData | null = null;

  const centre = (i: number, j: number): [number, number] => [((i + 0.5) / cols) * cssW, ((j + 0.5) / rows) * cssH];

  return {
    fit(w, h) {
      cssW = Math.max(1, w);
      cssH = Math.max(1, h);
      const [c, r] = fieldSize(cssW, cssH, CPU_CELL, CPU_CELLS_MAX);
      if (c === cols && r === rows && picture) return true;
      const next = new Float32Array(c * r * 3);
      const nextShown = new Float32Array(c * r * 3);
      for (let j = 0; j < r; j++) {
        for (let i = 0; i < c; i++) {
          const o = (j * c + i) * 3;
          if (cols && rows) {
            // nearest cell of the old grid keeps the strokes across a resize
            const oi = Math.min(cols - 1, Math.floor(((i + 0.5) / c) * cols));
            const oj = Math.min(rows - 1, Math.floor(((j + 0.5) / r) * rows));
            const from = (oj * cols + oi) * 3;
            next.set(pile.subarray(from, from + 3), o);
            nextShown.set(shown.subarray(from, from + 3), o);
          } else {
            const [lx, ly] = restingLean(((i + 0.5) / c) * cssW, ((j + 0.5) / r) * cssH);
            next[o] = nextShown[o] = lx;
            next[o + 1] = nextShown[o + 1] = ly;
          }
        }
      }
      cols = c;
      rows = r;
      pile = next;
      shown = nextShown;
      canvas.width = c;
      canvas.height = r;
      picture = pen.createImageData(c, r);
      return true;
    },
    advance(strokes, relax, floor) {
      const step = (now: number, goal: number) => {
        const gap = goal - now;
        return now + Math.sign(gap) * Math.min(Math.abs(gap), Math.max(Math.abs(gap) * relax, floor));
      };
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const o = (j * cols + i) * 3;
          const [px, py] = centre(i, j);
          let x = pile[o];
          let y = pile[o + 1];
          let z = pile[o + 2];
          if (relax > 0 || floor > 0) {
            const [gx, gy] = restingLean(px, py);
            x = step(x, gx);
            y = step(y, gy);
            z = step(z, 0);
          }
          for (const s of strokes) {
            const ex = s.bx - s.ax;
            const ey = s.by - s.ay;
            const span = ex * ex + ey * ey;
            const k = span > 0 ? Math.min(1, Math.max(0, ((px - s.ax) * ex + (py - s.ay) * ey) / span)) : 0;
            const reach = Math.hypot(px - s.ax - ex * k, py - s.ay - ey * k);
            let touch = s.amount * (1 - ease(s.radius * 0.3, s.radius, reach));
            if (touch <= 0) continue;
            let lx = x;
            let ly = y;
            if (s.swirl) {
              const ax = px - s.ax;
              const ay = py - s.ay;
              const r = Math.hypot(ax, ay);
              touch *= ease(0, s.radius * 0.22, r);
              const ux = r > 0.001 ? ax / r : 0;
              const uy = r > 0.001 ? ay / r : 1;
              lx = ux * 0.5 - uy * 0.866;
              ly = uy * 0.5 + ux * 0.866;
            } else if (span > 0) {
              const n = Math.sqrt(span);
              lx = ex / n;
              ly = ey / n;
            }
            x += (lx - x) * touch;
            y += (ly - y) * touch;
            z += (Math.max(z, s.press) - z) * touch;
          }
          const l = Math.hypot(x, y);
          if (l > 1) {
            x /= l;
            y /= l;
          }
          pile[o] = x;
          pile[o + 1] = y;
          pile[o + 2] = Math.min(1, Math.max(0, z));
        }
      }
    },
    follow(rate) {
      for (let k = 0; k < shown.length; k++) {
        const gap = pile[k] - shown[k];
        shown[k] += rate >= 1 ? gap : Math.sign(gap) * Math.min(Math.abs(gap), Math.max(Math.abs(gap) * rate, 0.004));
      }
    },
    show(look) {
      if (!picture) return;
      const out = picture.data;
      const unit = Math.min(cssW, cssH);
      const drape = (qx: number, qy: number, t: number) =>
        0.5 * Math.sin(1.7 * qx + 0.6 * Math.sin(1.1 * qy + 0.4 * t) + 0.25 * t) +
        0.35 * Math.sin(2.6 * qy - 0.8 * qx + 0.5 * Math.sin(0.9 * qx - 0.3 * t) - 0.2 * t);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const o = (j * cols + i) * 3;
          const [px, py] = centre(i, j);
          const len = Math.hypot(shown[o], shown[o + 1]);
          const dx = len > 0.02 ? shown[o] / len : 0;
          const dy = len > 0.02 ? shown[o + 1] / len : 1;
          const lie = Math.min(1, len * 0.8 + shown[o + 2] * 0.5);
          const qx = (px / unit) * 1.6;
          const qy = (py / unit) * 1.6;
          const h0 = drape(qx, qy, look.clock);
          const sx = (drape(qx + 0.02, qy, look.clock) - h0) / 0.02;
          const sy = (drape(qx, qy + 0.02, look.clock) - h0) / 0.02;
          const fold = Math.min(0.14, Math.max(-0.14, -(sx * look.lightX + sy * look.lightY) * 0.07));
          const rim = ease(0.4, 2.2, Math.hypot(sx, sy)) * 0.2 * (0.35 + 0.65 * lie);
          const facing = dx * look.lightX + dy * look.lightY;
          const tone = Math.min(1, Math.max(0, 0.5 + look.contrast * (0.5 * lie * facing + 0.3 * shown[o + 2]) + fold));
          const p = (j * cols + i) * 4;
          for (let ch = 0; ch < 3; ch++) {
            const lit =
              tone < 0.5
                ? look.shadow[ch] + (look.base[ch] - look.shadow[ch]) * tone * 2
                : look.base[ch] + (look.sheen[ch] - look.base[ch]) * (tone * 2 - 1);
            out[p + ch] = Math.round((lit + (look.sheen[ch] - lit) * rim) * 255);
          }
          out[p + 3] = 255;
        }
      }
      pen.putImageData(picture, 0, 0);
    },
    drop() {
      pile = new Float32Array(0);
      shown = new Float32Array(0);
      picture = null;
    },
  };
}

/** Where the invisible hand is at time t: slow wide loops with small curls, never quite repeating. */
function handAt(clock: number, w: number, h: number): [number, number] {
  const t = clock * HAND_PACE;
  const u = 0.5 + 0.34 * Math.sin(0.23 * t + 0.7) + 0.07 * Math.sin(0.67 * t + 2.1) + 0.06 * Math.cos(1.13 * t);
  const v =
    0.5 + 0.3 * Math.sin(0.31 * t + 0.2) * Math.cos(0.11 * t + 1) + 0.09 * Math.sin(0.57 * t + 0.4) + 0.06 * Math.sin(1.13 * t);
  return [u * w, v * h];
}

/** How hard the hand presses at time t: it lifts off now and then, so the trace breaks into separate strokes. */
function handWeight(clock: number): number {
  const t = clock * HAND_PACE;
  return ease(0.04, 0.3, 0.5 + 0.5 * Math.sin(0.41 * t + 1.7 * Math.sin(0.16 * t)));
}

// ---- theme colours ----

const BARE_TRIPLE = /^-?[\d.]+(?:deg)?\s+[\d.]+%\s+[\d.]+%(?:\s*\/\s*[\d.]+%?)?$/;

/** Reads any CSS colour, a theme variable name (`--primary`, `var(--primary)`) or a bare shadcn v3 triple. */
function colourReader(): (value: string, scope: CSSStyleDeclaration) => [number, number, number, number] | null {
  const dot = document.createElement("canvas");
  dot.width = 1;
  dot.height = 1;
  const ink = dot.getContext("2d", { willReadFrequently: true });
  return (value, scope) => {
    let text = value.trim();
    const variable = /^var\(\s*(--[\w-]+)/.exec(text)?.[1] ?? (text.startsWith("--") ? text : null);
    if (variable) text = scope.getPropertyValue(variable).trim();
    if (!text || !ink) return null;
    if (BARE_TRIPLE.test(text)) text = `hsl(${text})`;
    if (typeof CSS !== "undefined" && CSS.supports && !CSS.supports("color", text)) return null;
    ink.clearRect(0, 0, 1, 1);
    ink.fillStyle = "#000";
    ink.fillStyle = text;
    ink.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ink.getImageData(0, 0, 1, 1).data;
    return a ? [r / 255, g / 255, b / 255, a / 255] : null;
  };
}

const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gamma = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const luminance = (c: Rgb) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** The dye at a given relative luminance, keeping its hue: scaled in linear light, topped up with white if needed. */
function dyeAt(dye: Rgb, target: number): Rgb {
  let lin = dye.map(linear) as Rgb;
  if (luminance(lin) < 1e-4) lin = [1, 1, 1];
  let scaled = lin.map((c) => (c * target) / luminance(lin)) as Rgb;
  const peak = Math.max(...scaled);
  if (peak > 1) {
    scaled = scaled.map((c) => c / peak) as Rgb;
    const y = luminance(scaled);
    const m = y < 1 ? (target - y) / (1 - y) : 0;
    scaled = scaled.map((c) => c + (1 - c) * m) as Rgb;
  }
  return scaled.map((c) => gamma(Math.min(1, Math.max(0, c)))) as Rgb;
}

function velvetPalette(dye: Rgb, lightPage: boolean): Palette {
  const whiten = (c: Rgb, k: number) => c.map((v) => v + (1 - v) * k) as Rgb;
  // on a light page a fully saturated dye would shout: take a fifth of its colour out first
  const grey = luminance(dye.map(linear) as Rgb) ** (1 / 2.2);
  const soft = dye.map((v) => v + (grey - v) * 0.2) as Rgb;
  return lightPage
    ? { shadow: dyeAt(soft, 0.2), base: dyeAt(soft, 0.34), sheen: whiten(dyeAt(soft, 0.6), 0.15), grain: 0.12 }
    : { shadow: dyeAt(dye, 0.05), base: dyeAt(dye, 0.1), sheen: whiten(dyeAt(dye, 0.38), 0.12), grain: 0.3 };
}

/** A still fibre texture for the canvas fallback (vertical streaks, generated here, no files). */
function fibreTile(): string {
  const tile = document.createElement("canvas");
  tile.width = 96;
  tile.height = 96;
  const ink = tile.getContext("2d");
  if (!ink) return "";
  let seed = 0x2f6b9d;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const columns = Array.from({ length: 96 }, rand);
  const img = ink.createImageData(96, 96);
  for (let y = 0; y < 96; y++) {
    for (let x = 0; x < 96; x++) {
      const v = Math.round((columns[x] * 0.7 + rand() * 0.3) * 255);
      const o = (y * 96 + x) * 4;
      img.data[o] = img.data[o + 1] = img.data[o + 2] = v;
      img.data[o + 3] = 255;
    }
  }
  ink.putImageData(img, 0, 0);
  return tile.toDataURL();
}

/** A press on a control or on text keeps its usual meaning (click, select); a press elsewhere brushes. */
function pressedOnText(target: EventTarget | null): boolean {
  if (!(target instanceof Element) || target.closest("[data-velvet-hint]")) return false;
  if (target.closest("a,button,input,select,textarea,label,[contenteditable='true'],[role=button],p,h1,h2,h3,h4,h5,h6,li,blockquote,pre,code")) {
    return true;
  }
  return Array.from(target.childNodes).some((n) => n.nodeType === Node.TEXT_NODE && !!n.textContent?.trim());
}

function onControl(target: EventTarget | null): boolean {
  return (
    target instanceof Element &&
    !target.closest("[data-velvet-hint]") &&
    !!target.closest("a,button,input,select,textarea,label,[role=button]")
  );
}

function within(value: number, min: number, max: number, fallback: number): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

/**
 * Velvet background: an invisible hand strokes the fabric in slow loops and the pile lies down along its path,
 * leaving light and dark traces that slowly lift back. The sheen depends on the direction of the pile in every
 * point (kept in a GPU field), so it reads as real cloth rather than a cursor trail. The visitor brushes it too:
 * moving lays the pile, pressing and dragging presses it flat, a click or tap leaves a swirl; arrow keys work from
 * the hint button. WebGL with a canvas 2D fallback; renders `children` on top.
 */
export function VelvetNap({
  color,
  sheen = 0.9,
  brushSize = 70,
  recovery = 10,
  speed = 1,
  interactive = true,
  hint = "Move to brush the velvet · drag to press · tap for a swirl",
  keyboardHelp = "Arrow keys stroke the pile, Shift makes longer strokes, Enter or Space leaves a swirl, Escape smooths the velvet.",
  className,
  style,
  children,
  ...rest
}: VelvetNapProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const grainRef = React.useRef<HTMLDivElement>(null);
  const markRef = React.useRef<HTMLDivElement>(null);
  const keysRef = React.useRef<((e: React.KeyboardEvent<HTMLButtonElement>) => void) | null>(null);
  const focusRef = React.useRef<((on: boolean) => void) | null>(null);
  const nudgeRef = React.useRef<(() => void) | null>(null);
  const [engine, setEngine] = React.useState<"gpu" | "cpu">("gpu");
  const helpId = React.useId();

  const tuning = {
    color: color ?? "",
    sheen: within(sheen, 0, 1, 0.9),
    brush: within(brushSize, 12, 400, 70),
    recovery: within(recovery, 0.5, 120, 10),
    speed: within(speed, 0, 10, 1),
    interactive,
  };
  const tuningRef = React.useRef(tuning);

  React.useEffect(() => {
    tuningRef.current = tuning;
  });

  React.useEffect(() => {
    nudgeRef.current?.();
  }, [tuning.color, tuning.speed, tuning.interactive, tuning.sheen]);

  React.useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    let loom: Loom | null = engine === "gpu" ? weaveOnGpu(canvas) : weaveOnCpu(canvas);
    if (!loom) {
      if (engine === "gpu") setEngine("cpu");
      return;
    }
    if (engine === "cpu" && grainRef.current) grainRef.current.style.backgroundImage = `url(${fibreTile()})`;

    const quit = new AbortController();
    const on = { signal: quit.signal };
    const soft = { signal: quit.signal, passive: true };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const dark = window.matchMedia("(prefers-color-scheme: dark)");
    const read = colourReader();

    let calm = reduce.matches;
    let onScreen = true;
    let raf = 0;
    let lastMs = 0;
    let clock = START_CLOCK;
    let cssW = 1;
    let cssH = 1;
    let gate = 1; // 1: the hand strokes, 0: it waits for the visitor
    let lastInput = -1e9;
    let smoothUntil = 0;
    let palette: Palette = velvetPalette([0.4, 0.4, 0.45], false);
    const pointer = { inside: false, down: false, pressed: false, dragged: false, downX: 0, downY: 0, downAt: 0 };
    let trail: number[] = [];
    let swirls: { x: number; y: number; at: number }[] = [];
    let queued: Stroke[] = [];
    const keyHand = { x: 0, y: 0, placed: false };
    let selectHeld: string | null = null;

    const brush = () => tuningRef.current.brush * within(Math.min(cssW, cssH) / 460, 0.7, 1.25, 1);
    const live = () => onScreen && !document.hidden;
    const busy = (now: number) =>
      (!calm && tuningRef.current.speed > 0) ||
      pointer.pressed ||
      swirls.length > 0 ||
      queued.length > 0 ||
      now < smoothUntil ||
      now - lastInput < (calm ? 900 : tuningRef.current.recovery * 1100);

    const repaint = () => {
      const style = getComputedStyle(root);
      let page = read(style.backgroundColor, style);
      if (!page || page[3] < 0.5) page = read("--background", style);
      const lightPage = page ? luminance([page[0], page[1], page[2]].map(linear) as Rgb) > 0.3 : !dark.matches;
      const dye =
        read(tuningRef.current.color, style) ?? read("--primary", style) ?? read("--foreground", style) ?? [0.4, 0.4, 0.45, 1];
      palette = velvetPalette([dye[0], dye[1], dye[2]], lightPage);
    };

    const look = (): Look => {
      const angle = LIGHT_ANGLE + (calm ? 0 : 0.2 * Math.sin(clock * 0.07));
      return { ...palette, lightX: Math.cos(angle), lightY: Math.sin(angle), clock, contrast: tuningRef.current.sheen };
    };

    const feed = (strokes: Stroke[], relax: number) => {
      if (!loom || (!strokes.length && relax <= 0)) return;
      loom.advance(strokes, relax, relax > 0 ? 1 / 255 : 0);
    };

    // What touches the pile this frame: the hand, the visitor's pointer, swirls in progress, keyboard strokes
    const gather = (dt: number, now: number): Stroke[] => {
      const out: Stroke[] = [];
      const t = tuningRef.current;
      const b = brush();
      const share = (a: number) => 1 - Math.pow(1 - a, dt * 60);
      if (!calm && t.speed > 0) {
        const from = clock;
        clock += dt * t.speed;
        const waiting = pointer.pressed || now - lastInput < HAND_WAIT_MS;
        gate += ((waiting ? 0 : 1) - gate) * (1 - Math.exp(-dt / 0.5));
        const weight = handWeight(clock) * gate;
        if (weight > 0.01) {
          const [ax, ay] = handAt(from, cssW, cssH);
          const [bx, by] = handAt(clock, cssW, cssH);
          out.push({ ax, ay, bx, by, radius: b * (1.05 + 0.3 * weight), amount: share(0.2 * weight), press: 0.9 * weight, swirl: false });
        }
      }
      if (trail.length >= 4) {
        const n = trail.length / 2;
        const mid = Math.floor(n / 2) * 2;
        const ends: [number, number][] = [
          [0, mid],
          [mid, trail.length - 2],
        ];
        for (const [i, j] of ends) {
          if (i === j) continue;
          out.push({
            ax: trail[i],
            ay: trail[i + 1],
            bx: trail[j],
            by: trail[j + 1],
            radius: b * (pointer.pressed ? 1.3 : 1.25),
            amount: share(pointer.pressed ? 0.42 : 0.36),
            press: pointer.pressed ? 0.9 : 0.62,
            swirl: false,
          });
        }
        trail = trail.slice(-2);
      } else if (pointer.pressed && trail.length === 2) {
        out.push({ ax: trail[0], ay: trail[1], bx: trail[0], by: trail[1], radius: b * 1.1, amount: share(0.05), press: 0.9, swirl: false });
      }
      swirls = swirls.filter((s) => now - s.at < SWIRL_MS);
      for (const s of swirls) {
        out.push({ ax: s.x, ay: s.y, bx: s.x, by: s.y, radius: b * 1.7, amount: share(0.14), press: 0.8, swirl: true });
      }
      out.push(...queued);
      queued = [];
      return out;
    };

    const tick = (ms: number) => {
      raf = 0;
      if (!loom || !live()) return;
      if (engine === "cpu" && lastMs && ms - lastMs < 31) {
        raf = requestAnimationFrame(tick); // the CPU fallback draws about 30 frames a second
        return;
      }
      const dt = lastMs ? Math.min(0.05, (ms - lastMs) / 1000) : 1 / 60;
      lastMs = ms;
      const now = performance.now();
      const strokes = gather(dt, now);
      const tau = now < smoothUntil ? 0.3 : calm ? 0 : tuningRef.current.recovery / 3;
      feed(strokes, tau > 0 ? 1 - Math.exp(-dt / tau) : 0);
      loom.follow(1 - Math.exp(-dt / FOLLOW_SECONDS));
      loom.show(look());
      if (busy(now)) raf = requestAnimationFrame(tick);
      else lastMs = 0;
    };

    const wake = () => {
      if (!raf && loom && live() && busy(performance.now())) raf = requestAnimationFrame(tick);
    };
    const halt = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      lastMs = 0;
    };
    const redraw = () => {
      if (!raf && loom) loom.show(look());
    };

    // The first frame already carries traces: the hand has been at work for a few seconds (with reduced motion or
    // speed 0, one long S-shaped stroke instead)
    const warm = () => {
      if (!loom) return;
      const b = brush();
      if (calm || tuningRef.current.speed <= 0) {
        let [px, py] = [0.1 * cssW, 0.62 * cssH];
        for (let i = 1; i <= 48; i++) {
          const k = i / 48;
          const nx = (0.1 + 0.8 * k) * cssW;
          const ny = (0.5 + 0.2 * Math.sin(k * Math.PI * 2 - 0.9)) * cssH;
          feed([{ ax: px, ay: py, bx: nx, by: ny, radius: b * 1.1, amount: 0.35, press: 0.75, swirl: false }], 0);
          [px, py] = [nx, ny];
        }
        loom.follow(1);
        return;
      }
      const dt = 1 / 30;
      const relax = 1 - Math.exp(-dt / (tuningRef.current.recovery / 3));
      clock = START_CLOCK - WARM_SECONDS;
      while (clock < START_CLOCK) {
        const from = clock;
        clock += dt;
        const w = handWeight(clock);
        const [ax, ay] = handAt(from, cssW, cssH);
        const [bx, by] = handAt(clock, cssW, cssH);
        const strokes =
          w > 0.01 ? [{ ax, ay, bx, by, radius: b * (1.05 + 0.3 * w), amount: 1 - Math.pow(1 - 0.2 * w, 2), press: 0.9 * w, swirl: false }] : [];
        feed(strokes, relax);
      }
      clock = START_CLOCK;
      loom.follow(1);
    };

    const measure = () => {
      cssW = Math.max(1, root.clientWidth);
      cssH = Math.max(1, root.clientHeight);
      return loom ? loom.fit(cssW, cssH, window.devicePixelRatio || 1) : true;
    };

    const goCpu = () => {
      halt();
      loom?.drop();
      loom = null;
      setEngine("cpu");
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
    const letGo = (lift: boolean) => {
      pointer.down = false;
      pointer.pressed = false;
      root.removeAttribute("data-pressing");
      unlockSelect();
      if (lift) {
        pointer.inside = false;
        trail = [];
      }
    };
    const plays = () => tuningRef.current.interactive && !!loom;

    root.addEventListener(
      "pointermove",
      (e) => {
        if (!plays()) return;
        const [x, y] = local(e);
        if (!pointer.inside || !trail.length) trail = [x, y];
        else trail.push(x, y);
        if (trail.length > 80) trail = [...trail.slice(0, 2), ...trail.slice(-60)];
        pointer.inside = true;
        if (pointer.down && Math.hypot(x - pointer.downX, y - pointer.downY) > TAP_SLOP) pointer.dragged = true;
        noted();
      },
      soft,
    );
    root.addEventListener(
      "pointerdown",
      (e) => {
        if (!plays() || (e.pointerType === "mouse" && e.button !== 0)) return;
        const [x, y] = local(e);
        trail = [x, y];
        pointer.inside = true;
        pointer.down = true;
        pointer.dragged = false;
        pointer.downX = x;
        pointer.downY = y;
        pointer.downAt = performance.now();
        pointer.pressed = !pressedOnText(e.target);
        if (pointer.pressed) {
          root.setAttribute("data-pressing", "");
          if (e.pointerType === "mouse") lockSelect();
        }
        noted();
      },
      soft,
    );
    root.addEventListener(
      "pointerup",
      (e) => {
        if (!plays()) return;
        const now = performance.now();
        if (pointer.down && !pointer.dragged && now - pointer.downAt < TAP_MS && !onControl(e.target)) {
          swirls = [...swirls, { x: pointer.downX, y: pointer.downY, at: now }].slice(-3);
        }
        letGo(e.pointerType !== "mouse");
        noted();
      },
      soft,
    );
    root.addEventListener("pointercancel", () => letGo(true), soft);
    root.addEventListener("pointerleave", () => letGo(true), soft);
    root.addEventListener("selectstart", (e) => selectHeld !== null && e.preventDefault(), on);

    const showMark = (visible: boolean) => {
      const mark = markRef.current;
      if (!mark) return;
      const r = brush();
      mark.style.width = mark.style.height = `${2 * r}px`;
      mark.style.transform = `translate(${keyHand.x - r}px, ${keyHand.y - r}px)`;
      mark.style.opacity = visible ? "1" : "0";
    };
    focusRef.current = (focused) => {
      if (focused && !keyHand.placed) {
        keyHand.x = cssW / 2;
        keyHand.y = cssH / 2;
        keyHand.placed = true;
      }
      let keyboard = focused;
      if (focused) {
        try {
          keyboard = !!document.activeElement?.matches(":focus-visible");
        } catch {
          keyboard = true;
        }
      }
      showMark(keyboard && tuningRef.current.interactive);
    };
    keysRef.current = (e) => {
      if (!plays()) return;
      const b = brush();
      const reach = Math.max(22, Math.min(cssW, cssH) * 0.07) * (e.shiftKey ? 2.2 : 1);
      if (!keyHand.placed) {
        keyHand.x = cssW / 2;
        keyHand.y = cssH / 2;
        keyHand.placed = true;
      }
      const moves: Record<string, [number, number]> = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      };
      const move = moves[e.key];
      if (move) {
        const nx = within(keyHand.x + move[0] * reach, 0, cssW, cssW / 2);
        const ny = within(keyHand.y + move[1] * reach, 0, cssH, cssH / 2);
        const stroke = { ax: keyHand.x, ay: keyHand.y, bx: nx, by: ny, radius: b * 1.15, amount: 0.45, press: 0.85, swirl: false };
        queued.push(stroke, { ...stroke, amount: 0.35 });
        keyHand.x = nx;
        keyHand.y = ny;
      } else if (e.key === "Enter" || e.key === " ") {
        swirls = [...swirls, { x: keyHand.x, y: keyHand.y, at: performance.now() }].slice(-3);
      } else if (e.key === "Escape") {
        smoothUntil = performance.now() + 1600;
      } else return;
      e.preventDefault();
      showMark(true);
      noted();
    };

    // ---- lifecycle ----

    nudgeRef.current = () => {
      repaint();
      redraw();
      wake();
    };

    const sizes = new ResizeObserver(() => {
      if (!measure()) {
        goCpu();
        return;
      }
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
    dark.addEventListener("change", themeChanged, on);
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
          loom = null;
        },
        on,
      );
      canvas.addEventListener(
        "webglcontextrestored",
        () => {
          loom = weaveOnGpu(canvas);
          if (!loom || !measure()) {
            goCpu();
            return;
          }
          warm();
          loom.show(look());
          wake();
        },
        on,
      );
    }

    repaint();
    if (!measure()) {
      goCpu();
      return () => {
        quit.abort();
        sizes.disconnect();
        sight.disconnect();
        themeWatch.disconnect();
      };
    }
    warm();
    loom.show(look());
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
      loom?.drop();
      loom = null;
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
      {engine === "cpu" && (
        <div
          ref={grainRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 opacity-30 mix-blend-soft-light"
        />
      )}
      {children}
      <div
        ref={markRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 rounded-full border-2 border-dashed border-foreground/60 opacity-0 transition-[transform,opacity] duration-150 ease-out motion-reduce:transition-none"
      />
      {interactive && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-4">
          <button
            type="button"
            data-velvet-hint=""
            aria-describedby={helpId}
            onKeyDown={(e) => keysRef.current?.(e)}
            onFocus={() => focusRef.current?.(true)}
            onBlur={() => focusRef.current?.(false)}
            className={cn(
              "pointer-events-auto max-w-full cursor-grab rounded-full border border-border/70 bg-background/70 px-3 py-1 text-center font-mono text-[11px] leading-5 tracking-wide text-muted-foreground backdrop-blur-sm outline-none select-none",
              "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              !hint && "sr-only focus-visible:not-sr-only",
            )}
          >
            {hint || "Brush the velvet"}
          </button>
          <span id={helpId} className="sr-only">
            {keyboardHelp}
          </span>
        </div>
      )}
    </div>
  );
}

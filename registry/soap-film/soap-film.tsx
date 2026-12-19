"use client";
/**
 * Soap Film Background (Dotmira catalog)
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

export type SoapFilmProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  /**
   * Film thickness near the bottom edge, in nanometres (the top drains to a black film of about 10 nm).
   * Every ~200 nm adds one more order of interference colours: 600 gives a few broad bands, 2000 many fine ones.
   * Clamped to 200–3000.
   * @default 1100
   */
  thickness?: number;
  /**
   * Speed of the flow and of the drainage: `0` freezes the film (it still swirls under the pointer), `2` is twice
   * as fast.
   * @default 1
   */
  speed?: number;
  /**
   * Strength of the interference colours on a dark background, from `0` to `1`.
   * @default 0.9
   */
  intensity?: number;
  /**
   * Strength of the colours on a light background, from `0` to `1`. Kept lower than `intensity` by default, so
   * the bright bands stay muted under text on a light theme.
   * @default 0.55
   */
  lightIntensity?: number;
  /**
   * The pointer stirs the film into a swirl and leaves eddies behind; a tap or click drops a strong eddy.
   * Ignored when the visitor prefers reduced motion.
   * @default true
   */
  interactive?: boolean;
  /**
   * Classes for the wrapper. It is `relative w-full min-h-80` by default; set your own height, border (it reads
   * as the wire frame) or layout here.
   */
  className?: string;
  /** Content drawn above the film, laid out directly inside the wrapper. */
  children?: React.ReactNode;
};

type Settings = {
  thickness: number;
  speed: number;
  intensity: number;
  lightIntensity: number;
  interactive: boolean;
};

const DPR_LIMIT = 1.5; // the film is smooth: more pixels cost battery and add nothing visible
const PIXEL_BUDGET = 1_600_000;
const START_TIME = 26; // the first frame (and the poster) shows well-formed swirls at once
const STILL_TIME = 31; // the single frame shown with reduced motion
const EDDY_SLOTS = 6; // 2 ambient eddies, 1 under the pointer, 3 left behind
const TRAIL_LIFE = 4; // seconds an eddy left behind keeps turning
const LIGHT_SURFACE = 0.45; // relative luminance above which the background counts as light

// Film units: the short side of the canvas is 1, origin in the centre, y up.
// Thickness is carried by a swirling flow (curl of a noise stream function plus eddies): every pixel traces the
// flow back in time and takes the thickness found there, so the drainage profile and the falling ripples are
// wound into spirals. Colour is thin-film interference of that thickness, computed per wavelength.
const FILM_SHADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uSize;
uniform float uClock;
uniform float uBottomNm;
uniform float uGain;
uniform float uLight;
uniform vec4 uEddies[${EDDY_SLOTS}];

float permute(float x) { return mod((34.0 * x + 1.0) * x, 289.0); }

float latticeValue(vec2 c) { return permute(mod(permute(c.x) + c.y, 289.0)) / 289.0; }

// Value noise and its gradient. The lattice repeats every 289 cells, so the inputs are wrapped there and stay
// precise however long the film keeps flowing.
vec3 noiseGrad(vec2 x) {
  x = mod(x, 289.0);
  vec2 c = floor(x);
  vec2 f = x - c;
  vec2 c1 = mod(c + 1.0, 289.0);
  vec2 s = f * f * (3.0 - 2.0 * f);
  vec2 ds = 6.0 * f * (1.0 - f);
  float v00 = latticeValue(c);
  float v10 = latticeValue(vec2(c1.x, c.y));
  float v01 = latticeValue(vec2(c.x, c1.y));
  float v11 = latticeValue(c1);
  float twist = v00 - v10 - v01 + v11;
  return vec3(
    v00 + (v10 - v00) * s.x + (v01 - v00) * s.y + twist * s.x * s.y,
    ds * vec2(v10 - v00 + twist * s.y, v01 - v00 + twist * s.x)
  );
}

vec2 velocity(vec2 p, float t, float lower) {
  vec3 big = noiseGrad(p * 1.5 + vec2(3.7, t * 0.045));
  vec3 small = noiseGrad(p * 3.2 + vec2(-t * 0.06, 11.3));
  vec2 g = big.yz * 1.5 + small.yz * 1.44;
  // the thick lower film convects harder than the thin upper film
  vec2 v = vec2(g.y, -g.x) * mix(0.022, 0.07, lower);
  for (int i = 0; i < ${EDDY_SLOTS}; i++) {
    vec4 e = uEddies[i];
    vec2 r = p - e.xy;
    v += e.w * vec2(-r.y, r.x) * exp(-dot(r, r) / (e.z * e.z));
  }
  return v;
}

// Drained film: almost nothing at the top, a wedge that thickens towards the bottom
float profile(float h) {
  float s = clamp((0.96 - h) / 0.96, 0.0, 1.0);
  return s * sqrt(s);
}

// Reflected intensity of a film of thickness d (nm) and index 1.33: the two reflections differ by the optical
// path 2 n d cos(theta) and by half a wave (phase flip at the front surface), so R ~ sin^2(pi * path / lambda).
// Each channel averages three wavelengths of its band, which washes the high orders out to pastels as in a real film.
vec3 interference(float d, float cosT) {
  float path = 2.0 * 1.33 * d * cosT;
  vec3 sum = vec3(0.0);
  for (int k = -1; k <= 1; k++) {
    vec3 lambda = vec3(640.0, 540.0, 455.0) + float(k) * vec3(27.0, 22.0, 17.0);
    vec3 w = sin(3.14159265 * path / lambda);
    sum += w * w;
  }
  return sum / 3.0;
}

void main() {
  float unit = min(uSize.x, uSize.y);
  vec2 p = (gl_FragCoord.xy - 0.5 * uSize) / unit;

  vec2 q = p;
  for (int i = 0; i < 6; i++) {
    float lower = clamp(0.5 - q.y * unit / uSize.y, 0.0, 1.0);
    q -= velocity(q, uClock - float(i) * 0.45, lower) * 0.45;
  }

  float h = gl_FragCoord.y / uSize.y + (q.y - p.y) * unit / uSize.y;
  float d = uBottomNm * profile(h);

  // ripples of thickness that keep sliding down the film
  vec2 r = q * vec2(2.1, 1.25) + vec2(0.0, uClock * 0.06);
  float n = noiseGrad(r).x * 0.62 + noiseGrad(r * 2.4 + 5.1).x * 0.38;
  d = d * (0.7 + 0.6 * n) + 40.0 * (n - 0.5);

  // the film thickens into a meniscus along the frame (least where the lower film is thick already)
  vec2 edge = min(gl_FragCoord.xy, uSize - gl_FragCoord.xy) / unit;
  d += 420.0 * exp(-min(edge.x, edge.y * 1.3) / 0.045) * (1.0 - 0.75 * clamp(1.0 - h, 0.0, 1.0));

  // below ~55 nm the film snaps to the stable black film
  d = mix(10.0, d, smoothstep(38.0, 72.0, d));

  // light arrives a little more obliquely towards the sides
  float st = sin(0.42 * p.x) / 1.33;
  vec3 c = interference(max(d, 0.0), sqrt(1.0 - st * st));
  c = pow(c, vec3(0.85));

  float hi = max(c.r, max(c.g, c.b));
  float lo = min(c.r, min(c.g, c.b));
  // dark background: the reflected light adds up; light background: only the colour shows, deeper and muted
  vec4 onDark = vec4(c, hi) * uGain;
  float a = clamp((hi - lo) * 1.15, 0.0, 1.0) * uGain;
  vec4 onLight = vec4(c * 0.88 * a, a);
  vec4 col = mix(onDark, onLight, uLight);

  // a whisper of dither against banding in the slow gradients
  float grain = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  gl_FragColor = vec4(col.rgb + grain * col.a, col.a);
}
`;

const QUAD_SHADER = `
attribute vec2 aCorner;
void main() { gl_Position = vec4(aCorner, 0.0, 1.0); }
`;

type FilmFrame = {
  width: number;
  height: number;
  clock: number;
  bottomNm: number;
  gain: number;
  light: number;
  eddies: Float32Array;
};

type FilmGL = {
  paint: (frame: FilmFrame) => void;
  release: () => void;
};

function buildShader(gl: WebGLRenderingContext, kind: number, code: string): WebGLShader | null {
  const shader = gl.createShader(kind);
  if (!shader) return null;
  gl.shaderSource(shader, code);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

/** WebGL2 when available, else WebGL1 (the shaders are GLSL ES 1.00, valid in both). Null without WebGL. */
function openFilm(canvas: HTMLCanvasElement): FilmGL | null {
  const options: WebGLContextAttributes = {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "low-power",
  };
  let gl: WebGLRenderingContext | null = null;
  try {
    gl = (canvas.getContext("webgl2", options) as WebGLRenderingContext | null) ?? canvas.getContext("webgl", options);
  } catch {
    gl = null;
  }
  if (!gl || gl.isContextLost()) return null;

  const vertex = buildShader(gl, gl.VERTEX_SHADER, QUAD_SHADER);
  const fragment = vertex ? buildShader(gl, gl.FRAGMENT_SHADER, FILM_SHADER) : null;
  if (!vertex || !fragment) {
    if (vertex) gl.deleteShader(vertex);
    return null;
  }
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.bindAttribLocation(program, 0, "aCorner");
  gl.linkProgram(program);
  gl.detachShader(program, vertex);
  gl.detachShader(program, fragment);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }

  // one oversized triangle covers the whole canvas
  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.useProgram(program);

  const at = (name: string) => gl.getUniformLocation(program, name);
  const u = {
    size: at("uSize"),
    clock: at("uClock"),
    bottomNm: at("uBottomNm"),
    gain: at("uGain"),
    light: at("uLight"),
    eddies: at("uEddies[0]"),
  };
  const context = gl;

  return {
    paint(frame) {
      if (context.isContextLost()) return;
      context.viewport(0, 0, frame.width, frame.height);
      context.uniform2f(u.size, frame.width, frame.height);
      context.uniform1f(u.clock, frame.clock);
      context.uniform1f(u.bottomNm, frame.bottomNm);
      context.uniform1f(u.gain, frame.gain);
      context.uniform1f(u.light, frame.light);
      context.uniform4fv(u.eddies, frame.eddies);
      context.drawArrays(context.TRIANGLES, 0, 3);
    },
    release() {
      if (context.isContextLost()) return;
      context.deleteBuffer(corners);
      context.deleteProgram(program);
    },
  };
}

const BARE_HSL = /^-?\d*\.?\d+(?:deg)?\s+\d*\.?\d+%\s+\d*\.?\d+%(?:\s*\/\s*\d*\.?\d+%?)?$/;

/** Any CSS colour (oklch, hsl, hex, or a bare shadcn "h s% l%" token) as straight sRGB 0–1, or null. */
function resolveColor(ctx: CanvasRenderingContext2D, css: string): [number, number, number, number] | null {
  const value = css.trim();
  if (!value) return null;
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = "rgba(0, 0, 0, 0)";
  ctx.fillStyle = BARE_HSL.test(value) ? `hsl(${value})` : value; // an invalid colour leaves it transparent
  ctx.fillRect(0, 0, 1, 1);
  const px = ctx.getImageData(0, 0, 1, 1).data;
  return px[3] ? [px[0] / 255, px[1] / 255, px[2] / 255, px[3] / 255] : null;
}

/**
 * Whether the film lies on a light surface: the wrapper's own background, else the --background token, else the
 * system colour scheme.
 */
function onLightSurface(el: HTMLElement, ctx: CanvasRenderingContext2D | null): boolean {
  if (ctx) {
    const style = getComputedStyle(el);
    let rgba = resolveColor(ctx, style.backgroundColor);
    if (!rgba || rgba[3] < 0.5) rgba = resolveColor(ctx, style.getPropertyValue("--background")) ?? rgba;
    if (rgba && rgba[3] >= 0.5) return 0.2126 * rgba[0] + 0.7152 * rgba[1] + 0.0722 * rgba[2] > LIGHT_SURFACE;
  }
  return !window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function between(value: number, min: number, max: number, fallback: number): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

/** The shader's colour for a film thickness, as a CSS colour for the fallback (same physics, sampled in JS). */
function filmCss(nm: number, light: boolean, gain: number): string {
  const c = [640, 540, 455].map((lambda, i) => {
    const step = [27, 22, 17][i];
    let sum = 0;
    for (let k = -1; k <= 1; k++) sum += Math.sin((Math.PI * 2 * 1.33 * nm) / (lambda + k * step)) ** 2;
    return (sum / 3) ** 0.85;
  });
  const hi = Math.max(...c);
  const lo = Math.min(...c);
  const alpha = light ? Math.min(1, (hi - lo) * 1.15) * gain : hi * gain;
  // straight-alpha version of the shader's premultiplied output
  const rgb = light ? c.map((v) => v * 0.88) : c.map((v) => (hi > 0 ? v / hi : 0));
  const [r, g, b] = rgb.map((v) => Math.round(Math.min(1, v) * 255));
  return `rgb(${r} ${g} ${b} / ${alpha.toFixed(3)})`;
}

/**
 * Animated soap film background: interference colours of a thin film that drains under gravity — black at the top,
 * bands of colour in the middle, thick swirls at the bottom — computed from the film's thickness for each wavelength.
 * The pointer stirs it. Renders `children` on top; colours adapt to a light or dark background, and a CSS film
 * stands in without WebGL.
 */
export function SoapFilm({
  thickness = 1100,
  speed = 1,
  intensity = 0.9,
  lightIntensity = 0.55,
  interactive = true,
  className,
  children,
  ...rest
}: SoapFilmProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [noWebGL, setNoWebGL] = React.useState(false);
  const [light, setLight] = React.useState(false);
  const lightRef = React.useRef(false);
  const repaintRef = React.useRef<(() => void) | null>(null);

  const settings: Settings = {
    thickness: between(thickness, 200, 3000, 1100),
    speed: between(speed, 0, 10, 1),
    intensity: between(intensity, 0, 1, 0.9),
    lightIntensity: between(lightIntensity, 0, 1, 0.55),
    interactive,
  };
  const settingsRef = React.useRef(settings);

  React.useEffect(() => {
    settingsRef.current = settings;
    repaintRef.current?.();
  });

  // Light or dark surface: read now (before the first WebGL frame) and again whenever the theme can change
  React.useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const probe = document.createElement("canvas");
    probe.width = probe.height = 1;
    const ctx = probe.getContext("2d", { willReadFrequently: true });
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    const check = () => {
      const next = onLightSurface(root, ctx);
      if (next === lightRef.current) return;
      lightRef.current = next;
      setLight(next);
      repaintRef.current?.();
    };
    lightRef.current = onLightSurface(root, ctx);
    setLight(lightRef.current);
    const watch = new MutationObserver(check);
    const attrs = { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-mode"] };
    watch.observe(document.documentElement, attrs);
    if (document.body) watch.observe(document.body, attrs);
    watch.observe(root, { attributes: true, attributeFilter: ["class", "style"] });
    scheme.addEventListener("change", check);
    return () => {
      watch.disconnect();
      scheme.removeEventListener("change", check);
    };
  }, []);

  React.useEffect(() => {
    if (noWebGL) return;
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    let film = openFilm(canvas);
    if (!film) {
      setNoWebGL(true);
      return;
    }

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let calm = motion.matches;
    let onScreen = true;
    let frameId = 0;
    let lastMs = 0;
    let clock = START_TIME;
    let width = 1;
    let height = 1;
    let dpr = 1;
    const eddies = new Float32Array(EDDY_SLOTS * 4);
    // the eddy under the pointer, in film units; spin in radians per second (positive: counter-clockwise)
    const stir = { x: 0, y: 0, tx: 0, ty: 0, spin: 0, pace: 0, turn: -1, inside: false, lastAt: 0, dropX: 0, dropY: 0 };
    let trail: { x: number; y: number; spin: number; born: number }[] = [];
    let tapTurn = 1;

    const seconds = () => performance.now() / 1000;
    const unit = () => Math.min(width, height);

    const fit = () => {
      const w = root.clientWidth;
      const h = root.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, DPR_LIMIT);
      if (w * h * dpr * dpr > PIXEL_BUDGET) dpr = Math.sqrt(PIXEL_BUDGET / (w * h));
      width = Math.max(1, Math.round(w * dpr));
      height = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
    };

    const packEddies = (t: number, now: number) => {
      const ax = (0.5 * width) / unit();
      const ay = (0.5 * height) / unit();
      // two slow eddies wander through the thick lower film, so the swirls are there without any input
      const ambient = [
        [ax * 0.55 * Math.sin(t * 0.061), -ay * 0.38 + ay * 0.1 * Math.sin(t * 0.093), 0.22, 1.25],
        [-ax * 0.5 * Math.cos(t * 0.047 + 1.3), -ay * 0.62 + ay * 0.08 * Math.cos(t * 0.071), 0.18, -1.5],
      ];
      const live = [stir.x, stir.y, 0.2, calm ? 0 : stir.spin];
      const left = [0, 1, 2].map((i) => {
        const e = trail[i];
        if (!e || calm) return [0, 0, 0.1, 0];
        return [e.x, e.y, 0.16, e.spin * Math.exp(-(now - e.born) / 1.1)];
      });
      [...ambient, live, ...left].forEach((e, i) => eddies.set(e, i * 4));
    };

    const paint = () => {
      if (!film) return;
      const s = settingsRef.current;
      const t = calm ? STILL_TIME : clock;
      const lightNow = lightRef.current;
      packEddies(t, seconds());
      film.paint({
        width,
        height,
        clock: t,
        bottomNm: s.thickness,
        gain: lightNow ? s.lightIntensity : s.intensity,
        light: lightNow ? 1 : 0,
        eddies,
      });
    };

    // Nothing moves (speed 0, the pointer eddy has died down, trail gone): the last frame can stay on screen
    const settled = () => {
      const now = seconds();
      return (
        settingsRef.current.speed === 0 &&
        Math.abs(stir.spin) < 0.01 &&
        trail.every((e) => Math.abs(e.spin) * Math.exp(-(now - e.born) / 1.1) < 0.01)
      );
    };

    const live = () => !calm && onScreen && !document.hidden;

    const step = (ms: number) => {
      frameId = 0;
      // The film drifts slowly: with no pointer over it about 30 frames a second are enough, half the GPU work
      if (lastMs && !stir.inside && ms - lastMs < 30) {
        request();
        return;
      }
      const dt = lastMs ? Math.min((ms - lastMs) / 1000, 0.05) : 0;
      lastMs = ms;
      clock += dt * settingsRef.current.speed;

      const ease = 1 - Math.exp(-dt * 10);
      stir.x += (stir.tx - stir.x) * ease;
      stir.y += (stir.ty - stir.y) * ease;
      stir.pace *= Math.exp(-dt * 3); // without move events the stirring slows down
      const goal = stir.inside && settingsRef.current.interactive ? stir.turn * Math.min(stir.pace / 1.1, 1) * 1.5 : 0;
      stir.spin += (goal - stir.spin) * (1 - Math.exp(-dt * 6));
      const now = seconds();
      trail = trail.filter((e) => now - e.born < TRAIL_LIFE);

      paint();
      if (settled()) {
        stir.spin = 0;
        lastMs = 0;
        return;
      }
      request();
    };

    function request() {
      if (!frameId && live()) frameId = requestAnimationFrame(step);
    }

    const halt = () => {
      if (frameId) cancelAnimationFrame(frameId);
      frameId = 0;
      lastMs = 0;
    };

    const refresh = () => {
      if (!live()) {
        halt();
        paint();
      } else if (settled()) paint();
      else request();
    };

    repaintRef.current = () => {
      if (frameId) return;
      paint();
      if (!settled()) request();
    };

    // Pointer position in film units, also when an ancestor scales the element (zoom, transform)
    const toFilm = (e: PointerEvent): [number, number] => {
      const box = root.getBoundingClientRect();
      const scale = root.offsetWidth ? box.width / root.offsetWidth : 1;
      const x = ((e.clientX - box.left) / scale - root.clientLeft) * dpr;
      const y = ((e.clientY - box.top) / scale - root.clientTop) * dpr;
      return [(x - 0.5 * width) / unit(), (0.5 * height - y) / unit()];
    };
    const canStir = () => settingsRef.current.interactive && !calm;

    const onMove = (e: PointerEvent) => {
      if (!canStir()) return;
      const [x, y] = toFilm(e);
      const now = seconds();
      if (stir.inside && stir.lastAt) {
        const dt = Math.max(now - stir.lastAt, 1 / 240);
        const vx = (x - stir.tx) / dt;
        stir.pace = Math.max(stir.pace * 0.6, Math.hypot(vx, (y - stir.ty) / dt));
        if (Math.abs(vx) > 0.05) stir.turn = vx > 0 ? -1 : 1; // moving right winds the film clockwise
      } else {
        stir.x = stir.dropX = x;
        stir.y = stir.dropY = y;
      }
      stir.tx = x;
      stir.ty = y;
      stir.lastAt = now;
      stir.inside = true;
      // a fast stroke leaves eddies along its path
      if (Math.abs(stir.spin) > 0.4 && Math.hypot(x - stir.dropX, y - stir.dropY) > 0.22) {
        trail = [...trail, { x: stir.x, y: stir.y, spin: stir.spin * 0.85, born: now }].slice(-3);
        stir.dropX = x;
        stir.dropY = y;
      }
      request();
    };
    const onDown = (e: PointerEvent) => {
      if (!canStir()) return;
      const [x, y] = toFilm(e);
      tapTurn = -tapTurn;
      trail = [...trail, { x, y, spin: 1.6 * tapTurn, born: seconds() }].slice(-3);
      request();
    };
    const onOut = () => {
      stir.inside = false;
      stir.lastAt = 0;
      request();
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") onOut();
    };
    const passive = { passive: true } as const;
    root.addEventListener("pointermove", onMove, passive);
    root.addEventListener("pointerdown", onDown, passive);
    root.addEventListener("pointerup", onUp, passive);
    root.addEventListener("pointerleave", onOut, passive);
    root.addEventListener("pointercancel", onOut, passive);

    const sizes = new ResizeObserver(() => {
      fit();
      paint();
    });
    sizes.observe(root);

    const sight = new IntersectionObserver(
      (entries) => {
        onScreen = entries.some((entry) => entry.isIntersecting);
        refresh();
      },
      { rootMargin: "80px" },
    );
    sight.observe(root);

    const onMotion = () => {
      calm = motion.matches;
      if (calm) {
        stir.spin = 0;
        stir.inside = false;
        trail = [];
      }
      refresh();
    };
    motion.addEventListener("change", onMotion);
    document.addEventListener("visibilitychange", refresh);

    const onLost = (e: Event) => {
      e.preventDefault(); // allows the browser to restore the context
      halt();
      film = null;
    };
    const onRestored = () => {
      film = openFilm(canvas);
      if (film) refresh();
      else setNoWebGL(true);
    };
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);

    fit();
    paint();
    refresh();

    return () => {
      halt();
      repaintRef.current = null;
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointerleave", onOut);
      root.removeEventListener("pointercancel", onOut);
      sizes.disconnect();
      sight.disconnect();
      motion.removeEventListener("change", onMotion);
      document.removeEventListener("visibilitychange", refresh);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      film?.release();
      film = null;
    };
  }, [noWebGL]);

  return (
    <div
      ref={rootRef}
      className={cn("relative isolate min-h-80 w-full overflow-hidden bg-background text-foreground", className)}
      {...rest}
    >
      {noWebGL ? (
        <FilmFallback
          thickness={settings.thickness}
          light={light}
          gain={light ? settings.lightIntensity : settings.intensity}
          rootRef={rootRef}
        />
      ) : (
        <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 block size-full" />
      )}
      {children}
    </div>
  );
}

const FALLBACK_CSS = `
@keyframes dotmira-soap-film-turn { to { transform: rotate(1turn); } }
@keyframes dotmira-soap-film-sink { from { background-position: 0 0; } to { background-position: 0 360px; } }
.dotmira-soap-film-swirl { animation: dotmira-soap-film-turn 52s linear infinite; }
.dotmira-soap-film-swirl[data-reverse] { animation-duration: 71s; animation-direction: reverse; }
.dotmira-soap-film-ripples { animation: dotmira-soap-film-sink 34s linear infinite; }
[data-soap-paused] .dotmira-soap-film-swirl,
[data-soap-paused] .dotmira-soap-film-ripples { animation-play-state: paused; }
@media (prefers-reduced-motion: reduce) {
  .dotmira-soap-film-swirl, .dotmira-soap-film-ripples { animation: none; }
}
`;

/**
 * The film without WebGL: the drainage profile as a vertical gradient of the same interference colours (computed
 * in JS), ripples sliding down, and two slowly turning conic swirls at the bottom. Still with reduced motion,
 * paused off-screen.
 */
function FilmFallback({
  thickness,
  light,
  gain,
  rootRef,
}: {
  thickness: number;
  light: boolean;
  gain: number;
  rootRef: React.RefObject<HTMLDivElement | null>;
}) {
  const layerRef = React.useRef<HTMLDivElement>(null);

  const look = React.useMemo(() => {
    const profile: string[] = [];
    for (let i = 0; i <= 40; i++) {
      const h = 1 - i / 40; // top to bottom
      const s = Math.min(1, Math.max(0, (0.96 - h) / 0.96));
      const nm = thickness * s * Math.sqrt(s);
      const k = Math.min(1, Math.max(0, (nm - 38) / 34));
      const film = 10 + (nm - 10) * k * k * (3 - 2 * k); // the same snap to black film as the shader
      profile.push(`${filmCss(film, light, gain)} ${(i * 2.5).toFixed(1)}%`);
    }
    const ripple: string[] = [];
    for (let i = 0; i <= 12; i++) ripple.push(`${filmCss(thickness * (0.3 + 0.35 * Math.sin(i * 0.52) ** 2), light, gain)} ${i * 30}px`);
    const swirl: string[] = [];
    for (let i = 0; i <= 16; i++) swirl.push(filmCss(thickness * (0.45 + 0.5 * (i % 8) / 8), light, gain));
    swirl.push(swirl[0]);
    return {
      profile: `linear-gradient(to bottom, ${profile.join(", ")})`,
      ripples: `repeating-linear-gradient(to bottom, ${ripple.join(", ")})`,
      swirl: `conic-gradient(from 20deg, ${swirl.join(", ")})`,
    };
  }, [thickness, light, gain]);

  React.useEffect(() => {
    const root = rootRef.current;
    const layer = layerRef.current;
    if (!root || !layer) return;
    const sync = (visible: boolean) => {
      if (visible && !document.hidden) layer.removeAttribute("data-soap-paused");
      else layer.setAttribute("data-soap-paused", "");
    };
    let visible = true;
    const sight = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      sync(visible);
    });
    sight.observe(root);
    const onVisibility = () => sync(visible);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      sight.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [rootRef]);

  const ripplesMask = "linear-gradient(to bottom, transparent 18%, #000 55%, #000 100%)";
  const swirlBase: React.CSSProperties = {
    position: "absolute",
    aspectRatio: "1",
    borderRadius: "9999px",
    backgroundImage: look.swirl,
    filter: "blur(16px)",
    opacity: 0.9,
  };
  return (
    <div ref={layerRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <style>{FALLBACK_CSS}</style>
      <div className="absolute -inset-[6%]" style={{ backgroundImage: look.profile, transform: "rotate(-2.5deg)" }} />
      <div
        className="dotmira-soap-film-ripples absolute inset-0"
        style={{ backgroundImage: look.ripples, opacity: 0.45, maskImage: ripplesMask, WebkitMaskImage: ripplesMask }}
      />
      <div className="dotmira-soap-film-swirl" style={{ ...swirlBase, width: "74%", left: "-12%", bottom: "-46%" }} />
      <div
        className="dotmira-soap-film-swirl"
        data-reverse=""
        style={{ ...swirlBase, width: "58%", right: "-10%", bottom: "-34%" }}
      />
    </div>
  );
}

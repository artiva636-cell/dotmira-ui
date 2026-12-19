"use client";
/**
 * Halftone Light Field (Dotmira catalog)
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

export type HalftoneFieldProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  /**
   * Largest dot diameter in CSS pixels, reached where the light is brightest.
   * Clamped to `gap`, so neighbouring dots touch but never overlap.
   * @default 13
   */
  dotSize?: number;
  /**
   * Distance between dot centres in CSS pixels (the screen ruling of the print).
   * @default 14
   */
  gap?: number;
  /**
   * Drift speed of the light field: `0` freezes it, `2` is twice as fast. A frozen field stops redrawing
   * once the pointer glow has settled, and wakes up on pointer input or a prop change.
   * @default 1
   */
  speed?: number;
  /**
   * How strongly the light changes dot sizes, from `0` to `1`: `0` gives an even grid of
   * medium dots, `1` runs from pin-pricks in the shadows to full dots in the light.
   * @default 0.85
   */
  intensity?: number;
  /**
   * Rotation of the dot grid in degrees, like the screen angle of a printing plate.
   * @default 15
   */
  angle?: number;
  /**
   * Pointer and touch add a soft bloom of light that grows the dots around them; a tap or
   * click also sends a ring of light outwards. Ignored when the visitor prefers reduced motion.
   * @default true
   */
  interactive?: boolean;
  /**
   * Classes for the wrapper. It is `relative w-full min-h-80` by default; set your own height
   * or layout here (for example `min-h-[460px] flex items-center justify-center`).
   */
  className?: string;
  /** Content drawn above the background, laid out directly inside the wrapper. */
  children?: React.ReactNode;
};

type Options = Required<Pick<HalftoneFieldProps, "dotSize" | "gap" | "speed" | "intensity" | "angle" | "interactive">>;

type Ring = { x: number; y: number; born: number };

const MAX_DPR = 2;
const MAX_PIXELS = 4_000_000; // drawing buffer cap for very large screens
const STILL_TIME = 6.4; // the frame shown with reduced motion: a well-composed moment of the drift
const RING_LIFE = 1.7; // seconds
const RING_SPEED = 460; // CSS px per second
const MAX_RINGS = 3;

const VERTEX = `
IN_ATTR vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

// One dot per grid cell. The light field is sampled at the cell centre, so every dot is a clean
// circle whose area follows the brightness there, as in a printed halftone.
const FRAGMENT = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uGap;
uniform float uMaxR;
uniform float uIntensity;
uniform vec2 uRot;
uniform vec3 uPointer;
uniform float uBloom;
uniform vec4 uRings[${MAX_RINGS}];
uniform float uRingWidth;
uniform vec4 uInk;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

// uv: short side of the canvas = 1, origin in the centre
float light(vec2 uv, vec2 extent, float t) {
  float n = noise(uv * 2.3 + vec2(t * 0.31, -t * 0.19)) * 0.62
          + noise(uv * 5.1 - vec2(t * 0.17, t * 0.37)) * 0.38;
  float pools = 0.0;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    vec2 c = vec2(sin(t * (0.41 + 0.09 * fi) + fi * 1.9) * extent.x,
                  cos(t * (0.33 + 0.08 * fi) + fi * 2.6) * extent.y) * 0.82;
    float r = 0.23 + 0.07 * sin(t * 0.7 + fi * 1.3);
    vec2 d = uv - c;
    pools += exp(-dot(d, d) / (r * r));
  }
  // smoothstep keeps real shadows (pin-prick dots) between the pools of light
  return smoothstep(0.04, 0.96, 0.08 + 0.6 * pools + 0.72 * (n - 0.5));
}

void main() {
  vec2 p = gl_FragCoord.xy - 0.5 * uRes;
  vec2 q = vec2(uRot.x * p.x + uRot.y * p.y, -uRot.y * p.x + uRot.x * p.y);
  vec2 cell = floor(q / uGap) + 0.5;
  vec2 local = q - cell * uGap;
  vec2 cq = cell * uGap;
  vec2 centre = vec2(uRot.x * cq.x - uRot.y * cq.y, uRot.y * cq.x + uRot.x * cq.y);
  float m = min(uRes.x, uRes.y);

  float v = mix(0.5, light(centre / m, 0.5 * uRes / m, uTime), uIntensity);

  vec2 screen = centre + 0.5 * uRes;
  vec2 dp = screen - uPointer.xy;
  v += uPointer.z * 0.85 * exp(-dot(dp, dp) / (uBloom * uBloom));
  for (int i = 0; i < ${MAX_RINGS}; i++) {
    vec4 ring = uRings[i];
    float k = (length(screen - ring.xy) - ring.z) / uRingWidth;
    v += ring.w * exp(-k * k);
  }
  v = clamp(v, 0.0, 1.0);

  float r = uGap * uMaxR * max(sqrt(v), 0.14);
  float a = 1.0 - smoothstep(r - 0.75, r + 0.75, length(local));
  FRAG_COLOR = vec4(uInk.rgb, 1.0) * (uInk.a * a);
}
`;

const PREFIX_GL2 = {
  vertex: "#version 300 es\n#define IN_ATTR in\n",
  fragment: "#version 300 es\n#define FRAG_COLOR fragColor\nprecision highp float;\nout vec4 fragColor;\n",
};
const PREFIX_GL1 = {
  vertex: "#define IN_ATTR attribute\n",
  fragment: "#define FRAG_COLOR gl_FragColor\n",
};

const UNIFORMS = ["uRes", "uTime", "uGap", "uMaxR", "uIntensity", "uRot", "uPointer", "uBloom", "uRings", "uRingWidth", "uInk"] as const;
type UniformName = (typeof UNIFORMS)[number];

type Renderer = {
  draw: (frame: Frame) => void;
  dispose: () => void;
};

type Frame = {
  width: number;
  height: number;
  dpr: number;
  time: number;
  opts: Options;
  ink: [number, number, number, number];
  pointer: [number, number, number];
  rings: number[];
};

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/** Creates the WebGL2 (or WebGL1) renderer; returns null when WebGL is unavailable or fails. */
function createRenderer(canvas: HTMLCanvasElement): Renderer | null {
  const attrs: WebGLContextAttributes = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false };
  let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;
  let prefix = PREFIX_GL2;
  try {
    gl = canvas.getContext("webgl2", attrs);
    if (!gl) {
      prefix = PREFIX_GL1;
      gl = (canvas.getContext("webgl", attrs) ?? canvas.getContext("experimental-webgl", attrs)) as WebGLRenderingContext | null;
    }
  } catch {
    gl = null;
  }
  if (!gl) return null;

  const vs = compile(gl, gl.VERTEX_SHADER, prefix.vertex + VERTEX);
  const fs = compile(gl, gl.FRAGMENT_SHADER, prefix.fragment + FRAGMENT);
  const program = vs && fs ? gl.createProgram() : null;
  if (!vs || !fs || !program) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.bindAttribLocation(program, 0, "aPos");
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  // A single triangle that covers the whole viewport
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.useProgram(program);

  const loc = {} as Record<UniformName, WebGLUniformLocation | null>;
  for (const name of UNIFORMS) loc[name] = gl.getUniformLocation(program, name === "uRings" ? "uRings[0]" : name);

  const ctx = gl;
  return {
    draw(f) {
      if (ctx.isContextLost()) return;
      const gap = f.opts.gap * f.dpr;
      const rad = (f.opts.angle * Math.PI) / 180;
      ctx.viewport(0, 0, f.width, f.height);
      ctx.clearColor(0, 0, 0, 0);
      ctx.clear(ctx.COLOR_BUFFER_BIT);
      ctx.uniform2f(loc.uRes, f.width, f.height);
      ctx.uniform1f(loc.uTime, f.time);
      ctx.uniform1f(loc.uGap, gap);
      ctx.uniform1f(loc.uMaxR, (0.5 * f.opts.dotSize) / f.opts.gap);
      ctx.uniform1f(loc.uIntensity, f.opts.intensity);
      ctx.uniform2f(loc.uRot, Math.cos(rad), Math.sin(rad));
      ctx.uniform3f(loc.uPointer, f.pointer[0], f.pointer[1], f.pointer[2]);
      ctx.uniform1f(loc.uBloom, Math.max(90 * f.dpr, Math.min(f.width, f.height) * 0.26));
      ctx.uniform4fv(loc.uRings, f.rings);
      ctx.uniform1f(loc.uRingWidth, gap * 2.6);
      ctx.uniform4f(loc.uInk, f.ink[0], f.ink[1], f.ink[2], f.ink[3]);
      ctx.drawArrays(ctx.TRIANGLES, 0, 3);
    },
    dispose() {
      if (!ctx.isContextLost()) {
        ctx.deleteBuffer(buffer);
        ctx.deleteProgram(program);
      }
    },
  };
}

/**
 * Turns any CSS colour (oklch(), hsl(), hex, a bare shadcn v3 "h s% l%" triple) into sRGB
 * components 0–1 by painting it into a 1×1 canvas and reading the pixel back.
 */
function cssColorToRgba(probe: CanvasRenderingContext2D, value: string): [number, number, number, number] | null {
  const raw = value.trim();
  if (!raw) return null;
  const css = /^-?[\d.]+(?:deg)?\s+[\d.]+%\s+[\d.]+%(?:\s*\/\s*[\d.]+%?)?$/.test(raw) ? `hsl(${raw})` : raw;
  const sentinel = "#010203";
  probe.fillStyle = sentinel;
  probe.fillStyle = css;
  if (String(probe.fillStyle).toLowerCase() === sentinel && css.toLowerCase() !== sentinel) return null;
  probe.clearRect(0, 0, 1, 1);
  probe.fillRect(0, 0, 1, 1);
  const d = probe.getImageData(0, 0, 1, 1).data;
  const a = d[3] / 255;
  if (a === 0) return null;
  // getImageData returns un-premultiplied values
  return [d[0] / 255, d[1] / 255, d[2] / 255, a];
}

function clampNumber(value: number, min: number, max: number, fallback: number): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

/**
 * Full-bleed animated halftone background: a grid of dots in the theme's foreground colour whose
 * sizes follow a slowly drifting field of light. Pointer and touch brighten the field locally.
 * Renders `children` on top. Falls back to a static CSS halftone without WebGL.
 */
export function HalftoneField({
  dotSize = 13,
  gap = 14,
  speed = 1,
  intensity = 0.85,
  angle = 15,
  interactive = true,
  className,
  children,
  ...rest
}: HalftoneFieldProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = React.useState(false);

  const safeGap = clampNumber(gap, 4, 200, 14);
  const opts: Options = {
    gap: safeGap,
    dotSize: clampNumber(dotSize, 1, safeGap, Math.min(13, safeGap)),
    speed: clampNumber(speed, 0, 10, 1),
    intensity: clampNumber(intensity, 0, 1, 0.85),
    angle: Number.isFinite(angle) ? angle : 15,
    interactive,
  };
  const optsRef = React.useRef(opts);
  const redrawRef = React.useRef<(() => void) | null>(null);

  React.useEffect(() => {
    optsRef.current = opts;
    redrawRef.current?.();
  });

  React.useEffect(() => {
    if (fallback) return;
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;

    let renderer = createRenderer(canvas);
    if (!renderer) {
      setFallback(true);
      return;
    }

    const probeCanvas = document.createElement("canvas");
    probeCanvas.width = probeCanvas.height = 1;
    const probe = probeCanvas.getContext("2d", { willReadFrequently: true });

    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const schemeQuery = window.matchMedia("(prefers-color-scheme: dark)");
    let reduced = reduceQuery.matches;
    let visible = true;
    let raf = 0;
    let last = 0;
    let time = 3 + Math.random() * 40; // each mount starts at another moment of the drift
    let width = 0;
    let height = 0;
    let dpr = 1;
    let ink: [number, number, number, number] = [0.1, 0.1, 0.1, 1];
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, strength: 0, active: false, placed: false };
    let rings: Ring[] = [];
    const ringData = new Array(MAX_RINGS * 4).fill(0);

    const readInk = () => {
      if (!probe) return;
      const style = getComputedStyle(root);
      ink = cssColorToRgba(probe, style.getPropertyValue("--foreground")) ?? cssColorToRgba(probe, style.color) ?? ink;
    };

    // The canvas fills the padding box: clientWidth/Height exclude borders and ignore CSS transforms
    const resize = () => {
      const w = root.clientWidth;
      const h = root.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const area = w * h * dpr * dpr;
      if (area > MAX_PIXELS) dpr *= Math.sqrt(MAX_PIXELS / area);
      width = Math.max(1, Math.round(w * dpr));
      height = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
    };

    const now = () => performance.now() / 1000;

    const render = () => {
      if (!renderer) return;
      const t = now();
      rings = rings.filter((r) => t - r.born < RING_LIFE);
      for (let i = 0; i < MAX_RINGS; i++) {
        const r = rings[i];
        const age = r ? t - r.born : 0;
        const fade = r ? (1 - age / RING_LIFE) ** 2 : 0;
        ringData[i * 4] = r ? r.x * dpr : 0;
        ringData[i * 4 + 1] = r ? height - r.y * dpr : 0;
        ringData[i * 4 + 2] = r ? age * RING_SPEED * dpr : 0;
        ringData[i * 4 + 3] = r ? 0.7 * fade : 0;
      }
      renderer.draw({
        width,
        height,
        dpr,
        time: reduced ? STILL_TIME : time,
        opts: optsRef.current,
        ink,
        pointer: [pointer.x * dpr, height - pointer.y * dpr, reduced ? 0 : pointer.strength],
        rings: ringData,
      });
    };

    const tick = (ms: number) => {
      raf = 0;
      const t = ms / 1000;
      const dt = last ? Math.min(t - last, 0.05) : 0;
      last = t;
      time += dt * optsRef.current.speed;
      const follow = 1 - Math.exp(-dt * 9);
      pointer.x += (pointer.tx - pointer.x) * follow;
      pointer.y += (pointer.ty - pointer.y) * follow;
      const goal = pointer.active && optsRef.current.interactive ? 1 : 0;
      pointer.strength += (goal - pointer.strength) * (1 - Math.exp(-dt * (goal ? 5 : 2.5)));
      render();
      if (idle()) {
        // Nothing can change until the next input or prop change: stop the loop, the last frame stays on screen
        last = 0;
        return;
      }
      schedule();
    };

    // Still field (speed 0), pointer glow settled (gone, or resting under a still pointer) and no rings left:
    // there is no reason to redraw every frame
    const idle = () => {
      const goal = pointer.active && optsRef.current.interactive ? 1 : 0;
      return (
        optsRef.current.speed === 0 &&
        Math.abs(pointer.strength - goal) < 0.002 &&
        (goal === 0 || (Math.abs(pointer.tx - pointer.x) < 0.05 && Math.abs(pointer.ty - pointer.y) < 0.05)) &&
        rings.every((r) => now() - r.born >= RING_LIFE)
      );
    };

    const running = () => !reduced && visible && !document.hidden;

    function schedule() {
      if (!raf && running()) raf = requestAnimationFrame(tick);
    }

    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    };

    const update = () => {
      if (running()) {
        if (idle()) render();
        else schedule();
      } else {
        stop();
        render();
      }
    };

    // Prop change: draw at once, and wake the loop if the new props move the field again
    redrawRef.current = () => {
      if (raf) return;
      render();
      if (!idle()) schedule();
    };

    // Pointer and touch: the wrapper listens, so content above the canvas does not block it
    const place = (e: PointerEvent) => {
      const rect = root.getBoundingClientRect();
      // Pointer in the canvas's CSS pixels, also when an ancestor scales the element (zoom, transform)
      const scale = root.offsetWidth ? rect.width / root.offsetWidth : 1;
      pointer.tx = (e.clientX - rect.left) / scale - root.clientLeft;
      pointer.ty = (e.clientY - rect.top) / scale - root.clientTop;
      if (!pointer.placed || pointer.strength < 0.02) {
        pointer.x = pointer.tx;
        pointer.y = pointer.ty;
      }
      pointer.placed = true;
    };
    const allowed = () => optsRef.current.interactive && !reduced;
    const onMove = (e: PointerEvent) => {
      if (!allowed()) return;
      place(e);
      pointer.active = true;
      schedule();
    };
    const onDown = (e: PointerEvent) => {
      if (!allowed()) return;
      place(e);
      pointer.active = true;
      rings = [...rings, { x: pointer.tx, y: pointer.ty, born: now() }].slice(-MAX_RINGS);
      schedule();
    };
    // Releasing or leaving fades the glow out, so the loop must run again even if it was idle
    const onUp = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") pointer.active = false;
      schedule();
    };
    const onLeave = () => {
      pointer.active = false;
      schedule();
    };
    const passive = { passive: true } as const;
    root.addEventListener("pointermove", onMove, passive);
    root.addEventListener("pointerdown", onDown, passive);
    root.addEventListener("pointerup", onUp, passive);
    root.addEventListener("pointercancel", onLeave, passive);
    root.addEventListener("pointerleave", onLeave, passive);

    const resizeObserver = new ResizeObserver(() => {
      resize();
      render();
    });
    resizeObserver.observe(root);

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        update();
      },
      { rootMargin: "64px" },
    );
    io.observe(root);

    // Theme changes: class/style/data attributes on <html> or <body>, or the system scheme
    const onTheme = () => {
      readInk();
      render();
    };
    const themeObserver = new MutationObserver(onTheme);
    const themeAttrs = { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-mode"] };
    themeObserver.observe(document.documentElement, themeAttrs);
    if (document.body) themeObserver.observe(document.body, themeAttrs);

    const onReduce = () => {
      reduced = reduceQuery.matches;
      if (reduced) {
        pointer.active = false;
        pointer.strength = 0;
        rings = [];
      }
      update();
    };
    reduceQuery.addEventListener("change", onReduce);
    schemeQuery.addEventListener("change", onTheme);
    document.addEventListener("visibilitychange", update);

    const onLost = (e: Event) => {
      e.preventDefault();
      stop();
    };
    const onRestored = () => {
      renderer = createRenderer(canvas);
      if (!renderer) setFallback(true);
      else update();
    };
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);

    readInk();
    resize();
    render();
    update();

    return () => {
      stop();
      redrawRef.current = null;
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointercancel", onLeave);
      root.removeEventListener("pointerleave", onLeave);
      resizeObserver.disconnect();
      io.disconnect();
      themeObserver.disconnect();
      reduceQuery.removeEventListener("change", onReduce);
      schemeQuery.removeEventListener("change", onTheme);
      document.removeEventListener("visibilitychange", update);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      renderer?.dispose();
      renderer = null;
    };
  }, [fallback]);

  return (
    <div
      ref={rootRef}
      className={cn("relative isolate min-h-80 w-full overflow-hidden bg-background text-foreground", className)}
      {...rest}
    >
      {fallback ? (
        <HalftoneFallback gap={opts.gap} dotSize={opts.dotSize} angle={opts.angle} />
      ) : (
        <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 block size-full" />
      )}
      {children}
    </div>
  );
}

/**
 * Static CSS halftone shown without WebGL: fine dots everywhere on a half-cell offset grid, and full-size
 * dots on the main grid under soft pools of light (the two grids never overlap, so no dot sits in another).
 */
function HalftoneFallback({ gap, dotSize, angle }: { gap: number; dotSize: number; angle: number }) {
  const screen = (radius: number, offset: number): React.CSSProperties => ({
    transform: `rotate(${angle}deg)`,
    backgroundImage: `radial-gradient(circle, currentColor ${radius}px, transparent ${radius + 0.75}px)`,
    backgroundSize: `${gap}px ${gap}px`,
    backgroundPosition: `calc(50% + ${offset}px) calc(50% + ${offset}px)`,
  });
  const pools =
    "radial-gradient(40% 50% at 24% 30%, #000 0%, #000 32%, rgb(0 0 0 / 0.45) 62%, transparent 100%), " +
    "radial-gradient(36% 46% at 80% 72%, #000 0%, #000 32%, rgb(0 0 0 / 0.45) 62%, transparent 100%), " +
    "radial-gradient(26% 30% at 62% 12%, #000 0%, rgb(0 0 0 / 0.5) 50%, transparent 100%)";
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute -inset-1/2" style={screen(Math.max(0.8, gap * 0.1), gap / 2)} />
      <div className="absolute inset-0" style={{ maskImage: pools, WebkitMaskImage: pools }}>
        <div className="absolute -inset-1/2" style={screen(dotSize * 0.42, 0)} />
      </div>
    </div>
  );
}


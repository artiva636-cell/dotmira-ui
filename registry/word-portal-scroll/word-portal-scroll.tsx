"use client";
/**
 * Word Portal Scroll (Dotmira catalog)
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
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from "motion/react";

import { cn } from "@/lib/utils";

export type WordPortalScrollProps = Omit<
  React.ComponentPropsWithoutRef<"section">,
  "children"
> & {
  /**
   * The word that turns into a window. Short words (3–8 letters) in capitals read best; the word is
   * measured and sized to fit the stage width on every screen.
   * @default "INSIDE"
   */
  word?: string;
  /**
   * Scroll length of the whole section (CSS length). The stage stays pinned for this length minus one
   * screen. Viewport units (vh, svh, dvh, lvh) are counted in heights of the pinned stage, so the length
   * stays right when the address bar of a phone browser hides or shows.
   * @default "300vh"
   */
  height?: string;
  /**
   * Where the camera flies in. "auto" picks the thickest stroke closest to the middle of the word;
   * a number picks a letter by its index (0 is the first letter) and flies through its thickest stroke.
   * @default "auto"
   */
  focus?: "auto" | number;
  /** Extra classes for the outer `<section>`. */
  className?: string;
  /**
   * The content revealed behind the word. It fills a pinned panel exactly one screen high (use `h-full`
   * on your root element and keep it within one screen); it becomes clickable once the word is gone.
   * The section has to scroll with the window, and no ancestor may set `overflow: hidden`, which would
   * break `position: sticky`.
   */
  children?: React.ReactNode;
};

/* Scroll timeline, in fractions of the section's pinned scroll range. */
const FILL_FADE = [0.05, 0.2] as const; // the solid letters turn into windows
const ZOOM = [0.08, 0.8] as const; // flight through the focus stroke
const EDGE_IN = [0.06, 0.2] as const; // hairline around the windows appears…
const EDGE_OUT = [0.55, 0.76] as const; // …and leaves before the end of the flight
const COVER_FADE = [0.72, 0.86] as const; // whatever is left of the cover fades away
const REVEAL = 0.86; // from here the content is fully shown and interactive
const SHEEN_MS = 2800; // one pass of the light across the letters
const REF_SIZE = 200; // font size used for measuring
const RASTER_PAD = 4;
const VIEWPORT_LENGTH = /^\s*(\d*\.?\d+)\s*(?:vh|svh|dvh|lvh)\s*$/i;
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Stage geometry in CSS pixels of the pinned stage. */
type Geometry = {
  width: number;
  height: number;
  fontSize: number;
  /** Text origin: start anchor, alphabetic baseline. */
  x: number;
  y: number;
  inkLeft: number;
  inkWidth: number;
  /** Focus point inside a stroke and the stroke's half-thickness there. */
  fx: number;
  fy: number;
  maxScale: number;
};

type InkBox = { left: number; right: number; ascent: number; descent: number };

let scratch: CanvasRenderingContext2D | null | undefined;

/** A private 2D context for measuring and rasterising the word (never attached to the page). */
function scratchContext(): CanvasRenderingContext2D | null {
  if (scratch === undefined) {
    try {
      scratch = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    } catch {
      scratch = null;
    }
  }
  return scratch;
}

function inkBox(ctx: CanvasRenderingContext2D, text: string, size: number): InkBox {
  const m = ctx.measureText(text);
  const ok = (v: number) => Number.isFinite(v) && (v !== 0 || m.width === 0);
  return {
    left: Number.isFinite(m.actualBoundingBoxLeft) ? m.actualBoundingBoxLeft : 0,
    right: ok(m.actualBoundingBoxRight) ? m.actualBoundingBoxRight : m.width,
    ascent: ok(m.actualBoundingBoxAscent) ? m.actualBoundingBoxAscent : size * 0.72,
    descent: Number.isFinite(m.actualBoundingBoxDescent) ? m.actualBoundingBoxDescent : 0,
  };
}

/**
 * Fits the word into the stage and finds the point to fly through: the word is rasterised once, a
 * chamfer distance transform gives every ink pixel its distance to the nearest edge, and the deepest
 * pixel of a straight stroke (weighted toward the middle, or inside the chosen letter) becomes the focus.
 */
function measureWord(
  width: number,
  height: number,
  font: (size: number) => string,
  word: string,
  focus: "auto" | number,
): Geometry {
  const halfDiagonal = Math.hypot(width, height) / 2;
  const ctx = scratchContext();
  const fallback = (): Geometry => {
    const fontSize = Math.min((width * 0.9) / Math.max(1, word.length * 0.7), height * 0.5);
    const inkWidth = Math.min(width * 0.9, fontSize * 0.7 * word.length);
    return {
      width,
      height,
      fontSize,
      x: (width - inkWidth) / 2,
      y: height / 2 + fontSize * 0.36,
      inkLeft: (width - inkWidth) / 2,
      inkWidth,
      fx: width / 2,
      fy: height / 2,
      maxScale: 40,
    };
  };
  if (!ctx) return fallback();

  ctx.font = font(REF_SIZE);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const box = inkBox(ctx, word, REF_SIZE);
  const inkW = box.left + box.right;
  const inkH = box.ascent + box.descent;
  if (!(inkW > 0 && inkH > 0)) return fallback();

  const k = Math.min((width * 0.9) / inkW, (height * 0.56) / inkH);
  const fontSize = REF_SIZE * k;
  const x = (width - inkW * k) / 2 + box.left * k;
  const y = (height - inkH * k) / 2 + box.ascent * k;
  const base: Geometry = {
    width,
    height,
    fontSize,
    x,
    y,
    inkLeft: x - box.left * k,
    inkWidth: inkW * k,
    fx: x - box.left * k + (inkW * k) / 2,
    fy: y - box.ascent * k + (inkH * k) / 2,
    maxScale: 40,
  };

  // Raster of about 560×220 px: enough to find a stroke centre, cheap to scan.
  const rk = Math.min(560 / inkW, 220 / inkH);
  const rw = Math.ceil(inkW * rk) + RASTER_PAD * 2;
  const rh = Math.ceil(inkH * rk) + RASTER_PAD * 2;
  const ox = RASTER_PAD + box.left * rk;
  const oy = RASTER_PAD + box.ascent * rk;
  let alpha: Uint8ClampedArray;
  try {
    ctx.canvas.width = rw;
    ctx.canvas.height = rh;
    ctx.font = font(REF_SIZE * rk);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#000";
    ctx.clearRect(0, 0, rw, rh);
    ctx.fillText(word, ox, oy);
    alpha = ctx.getImageData(0, 0, rw, rh).data;
  } catch {
    return base;
  }

  const n = rw * rh;
  const dist = new Float32Array(n);
  for (let i = 0; i < n; i++) dist[i] = alpha[i * 4 + 3] >= 128 ? 1e6 : 0;
  const D = Math.SQRT2;
  for (let py = 1; py < rh - 1; py++) {
    for (let px = 1; px < rw - 1; px++) {
      const i = py * rw + px;
      if (dist[i] === 0) continue;
      dist[i] = Math.min(dist[i], dist[i - 1] + 1, dist[i - rw] + 1, dist[i - rw - 1] + D, dist[i - rw + 1] + D);
    }
  }
  for (let py = rh - 2; py > 0; py--) {
    for (let px = rw - 2; px > 0; px--) {
      const i = py * rw + px;
      if (dist[i] === 0) continue;
      dist[i] = Math.min(dist[i], dist[i + 1] + 1, dist[i + rw] + 1, dist[i + rw + 1] + D, dist[i + rw - 1] + D);
    }
  }

  // Columns allowed for the focus: the whole word, or one letter.
  let fromX = 0;
  let toX = rw;
  const letters = Array.from(word);
  if (typeof focus === "number" && Number.isFinite(focus) && letters.length > 0) {
    const index = Math.min(letters.length - 1, Math.max(0, Math.round(focus)));
    const start = ctx.measureText(letters.slice(0, index).join("")).width;
    const end = ctx.measureText(letters.slice(0, index + 1).join("")).width;
    fromX = Math.max(0, Math.floor(ox + start));
    toX = Math.min(rw, Math.ceil(ox + end));
  }
  // Length of the vertical ink run through every pixel: straight stems (I, N, D, E…) open into a clean
  // full-screen window, curves and diagonals leave odd slivers, so long runs score higher.
  const run = new Float32Array(n);
  for (let px = 0; px < rw; px++) {
    let py = 0;
    while (py < rh) {
      if (dist[py * rw + px] === 0) {
        py++;
        continue;
      }
      let end = py;
      while (end < rh && dist[end * rw + px] !== 0) end++;
      for (let q = py; q < end; q++) run[q * rw + px] = end - py;
      py = end;
    }
  }
  const tall = Math.max(1, inkH * rk * 0.85);
  const cx = RASTER_PAD + (inkW * rk) / 2;
  const cy = RASTER_PAD + (inkH * rk) / 2;
  const auto = typeof focus !== "number";
  let best = -1;
  let bx = 0;
  let by = 0;
  let bd = 0;
  for (let py = 1; py < rh - 1; py++) {
    const vy = 1 - 0.35 * Math.min(1, Math.abs(py - cy) / (rh / 2));
    for (let px = fromX; px < toX; px++) {
      const d = dist[py * rw + px];
      if (d === 0) continue;
      const vx = auto ? 1 - 0.55 * Math.min(1, Math.abs(px - cx) / (rw / 2)) : 1;
      const score = d * vx * vy * (0.55 + 0.45 * Math.min(1, run[py * rw + px] / tall));
      if (score > best) {
        best = score;
        bx = px;
        by = py;
        bd = d;
      }
    }
  }
  if (bd <= 0) return base;

  const toStage = k / rk;
  const radius = Math.max(1, bd * toStage);
  return {
    ...base,
    fx: x + (bx + 0.5 - ox) * toStage,
    fy: y + (by + 0.5 - oy) * toStage,
    maxScale: Math.min(140, Math.max(10, (halfDiagonal * 1.08) / radius)),
  };
}

/** Camera transform at scroll progress p: fly into the focus stroke and bring it to the stage centre. */
function cameraAt(p: number, g: Geometry): string {
  const t = clamp01((p - ZOOM[0]) / (ZOOM[1] - ZOOM[0]));
  const scale = Math.pow(g.maxScale, smooth(t));
  const pan = smooth(clamp01(t * 1.7));
  const px = g.fx + (g.width / 2 - g.fx) * pan;
  const py = g.fy + (g.height / 2 - g.fy) * pan;
  return `translate(${px.toFixed(2)} ${py.toFixed(2)}) scale(${scale.toFixed(4)}) translate(${(-g.fx).toFixed(2)} ${(-g.fy).toFixed(2)})`;
}

function watchReducedMotion(onChange: () => void) {
  const mq = window.matchMedia(REDUCED_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function usePrefersReducedMotion(): boolean {
  return React.useSyncExternalStore(
    watchReducedMotion,
    () => window.matchMedia(REDUCED_QUERY).matches,
    () => false,
  );
}

/**
 * «Through the word»: a pinned stage shows one huge word; scrolling through the section flies the camera
 * into one of its letters. The letters work as windows onto the content behind them, so the reader
 * passes through the word into the next section. With reduced motion the word stays still and the
 * content simply fades in.
 *
 * Colours come from the theme tokens. The cover, the letters before they are measured and the hairline use
 * Tailwind utilities (fill-background, fill-foreground, stroke-foreground), right in either token format from the
 * first paint. Only the light sheen across the letters reads the tokens at runtime: on Tailwind CSS v3 themes
 * (bare HSL tokens) it is drawn after hydration.
 */
export function WordPortalScroll({
  word = "INSIDE",
  height = "300vh",
  focus = "auto",
  ...rest
}: WordPortalScrollProps) {
  const reduced = usePrefersReducedMotion();
  const text = word.trim();
  if (reduced || !text) return <StillPortal word={text} {...rest} />;
  return <FlyingPortal word={text} height={height} focus={focus} {...rest} />;
}

export default WordPortalScroll;

type InnerProps = Omit<WordPortalScrollProps, "word"> & { word: string };

function StillPortal({ word, className, children, height: _height, focus: _focus, ...rest }: InnerProps) {
  return (
    <section {...rest} className={cn("relative w-full bg-background text-foreground", className)}>
      {word ? (
        <div className="flex min-h-[60svh] items-center justify-center overflow-hidden px-4 py-16">
          <p className="max-w-full font-sans text-[clamp(3rem,17vw,15rem)] font-black leading-none tracking-tight text-foreground [overflow-wrap:anywhere]">
            {word}
          </p>
        </div>
      ) : null}
      <motion.div
        className="relative h-svh w-full overflow-hidden"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ amount: 0.25 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      >
        {children}
      </motion.div>
    </section>
  );
}

/*
 * Theme tokens come in two formats. shadcn themes for Tailwind CSS v4 keep whole colours
 * (--foreground: oklch(0.145 0 0)); themes for Tailwind CSS v3 keep bare HSL numbers
 * (--foreground: 222.2 84% 4.9%). The component checks the format once after mount and wraps
 * the tokens in hsl() when needed, so its own colours work in both kinds of project.
 */
const HSL_TRIPLET = /^-?[\d.]+(?:deg|rad|grad|turn)?(?:\s+|\s*,\s*)-?[\d.]+%(?:\s+|\s*,\s*)-?[\d.]+%/;

/** Returns tok(name, fallback?): a CSS colour for the theme token `--name` in the host project's format. */
function useThemeToken(ref: React.RefObject<HTMLElement | null>) {
  const [hsl, setHsl] = React.useState(false);
  useIsomorphicLayoutEffect(() => {
    const el = ref.current;
    if (el) setHsl(HSL_TRIPLET.test(getComputedStyle(el).getPropertyValue("--foreground").trim()));
  }, [ref]);
  return React.useCallback(
    (name: string, fallback?: string) => {
      const value = fallback ? `var(--${name}, var(--${fallback}))` : `var(--${name})`;
      return hsl ? `hsl(${value})` : value;
    },
    [hsl],
  );
}

function FlyingPortal({ word, height = "300vh", focus = "auto", className, style, children, ...rest }: InnerProps) {
  const sectionRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const probeRef = React.useRef<SVGTextElement>(null);
  const maskRef = React.useRef<SVGGElement>(null);
  const fillRef = React.useRef<SVGGElement>(null);
  const edgeRef = React.useRef<SVGGElement>(null);
  const sheenRef = React.useRef<SVGLinearGradientElement>(null);
  const geometryRef = React.useRef<Geometry | null>(null);
  const sheenClock = React.useRef(0);
  const tok = useThemeToken(stageRef);
  const tokens = {
    "--wp-fg": tok("foreground"),
    "--wp-muted-fg": tok("muted-foreground"),
  } as React.CSSProperties;

  const [geometry, setGeometry] = React.useState<Geometry | null>(null);
  const [stageHeight, setStageHeight] = React.useState(0);
  const [inView, setInView] = React.useState(false);
  const [pageVisible, setPageVisible] = React.useState(true);
  const [solid, setSolid] = React.useState(true); // letters still filled: the sheen is worth drawing

  const rawId = React.useId();
  const uid = `wps${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  // Progress through the pinned range, read from the section's own rectangles on every window scroll
  // (rectangles stay consistent when an ancestor is zoomed, unlike offsets mixed with scroll positions).
  const { scrollY } = useScroll();
  const progress = useMotionValue(0);
  const syncProgress = React.useCallback(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    const box = section.getBoundingClientRect();
    const range = box.height - stage.getBoundingClientRect().height;
    progress.set(range > 0 ? clamp01(-box.top / range) : box.top <= 0 ? 1 : 0);
  }, [progress]);
  const fillOpacity = useTransform(progress, [...FILL_FADE], [1, 0]);
  const edgeOpacity = useTransform(progress, [EDGE_IN[0], EDGE_IN[1], EDGE_OUT[0], EDGE_OUT[1]], [0, 1, 1, 0]);
  const coverOpacity = useTransform(progress, [...COVER_FADE], [1, 0]);
  const contentScale = useTransform(progress, [ZOOM[0], REVEAL], [1.28, 1]);
  const cueOpacity = useTransform(progress, [0, 0.05], [1, 0]);
  const pointerEvents = useTransform(progress, (p): "auto" | "none" => (p >= REVEAL ? "auto" : "none"));
  const coverVisibility = useTransform(progress, (p): "visible" | "hidden" =>
    p >= COVER_FADE[1] ? "hidden" : "visible",
  );

  const applyCamera = React.useCallback((p: number) => {
    const g = geometryRef.current;
    if (!g) return;
    const transform = cameraAt(p, g);
    for (const el of [maskRef.current, fillRef.current, edgeRef.current]) el?.setAttribute("transform", transform);
  }, []);

  useMotionValueEvent(scrollY, "change", syncProgress);
  // The section's height follows the measured stage: re-read the progress once it has been applied.
  useIsomorphicLayoutEffect(syncProgress, [stageHeight, syncProgress]);
  useMotionValueEvent(progress, "change", (p) => {
    applyCamera(p);
    setSolid(p < FILL_FADE[1]);
  });

  // Fit the word to the stage and find the focus; again on resize and when web fonts arrive.
  useIsomorphicLayoutEffect(() => {
    const stage = stageRef.current;
    const probe = probeRef.current;
    if (!stage || !probe) return;
    let frame = 0;
    const measure = () => {
      const width = stage.clientWidth;
      const stageH = stage.clientHeight;
      if (!width || !stageH) return;
      const cs = getComputedStyle(probe);
      const font = (size: number) =>
        `${cs.fontStyle} ${cs.fontWeight} ${size.toFixed(2)}px ${cs.fontFamily || "sans-serif"}`;
      const next = measureWord(width, stageH, font, word, focus);
      geometryRef.current = next;
      setGeometry(next);
      setStageHeight(stageH);
      applyCamera(progress.get());
      syncProgress();
    };
    measure();
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    ro?.observe(stage);
    const fonts = typeof document !== "undefined" ? document.fonts : undefined;
    let alive = true;
    fonts?.ready.then(() => alive && schedule()).catch(() => {});
    fonts?.addEventListener?.("loadingdone", schedule);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      ro?.disconnect();
      fonts?.removeEventListener?.("loadingdone", schedule);
    };
  }, [word, focus, applyCamera, progress, syncProgress]);

  // Pause the sheen when the section is off screen or the tab is hidden.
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

  // The light that runs across the solid letters before the flight starts.
  const sheenOn = Boolean(geometry) && inView && pageVisible && solid;
  React.useEffect(() => {
    const grad = sheenRef.current;
    const g = geometryRef.current;
    if (!sheenOn || !grad || !g) return;
    let raf = 0;
    const start = performance.now() - sheenClock.current;
    const tick = (now: number) => {
      const elapsed = now - start;
      sheenClock.current = elapsed;
      const phase = (elapsed % SHEEN_MS) / SHEEN_MS;
      grad.setAttribute("gradientTransform", `translate(${((phase * 1.3 - 0.65) * g.inkWidth).toFixed(1)} 0)`);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [sheenOn, geometry]);

  // Keyboard users who tab into the content before it is revealed are taken straight to the reveal.
  const onFocusCapture = React.useCallback(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage || progress.get() >= REVEAL) return;
    const range = section.offsetHeight - stage.offsetHeight;
    const top = window.scrollY + section.getBoundingClientRect().top + range * Math.min(1, REVEAL + 0.04);
    window.scrollTo({ top, behavior: "auto" });
  }, [progress]);

  const screens = VIEWPORT_LENGTH.exec(height);
  const sectionHeight =
    screens && stageHeight > 0 ? Math.max(1, Number(screens[1]) / 100) * stageHeight : height;

  const textProps = geometry
    ? {
        x: geometry.x,
        y: geometry.y,
        fontSize: geometry.fontSize,
        textAnchor: "start" as const,
        style: {} as React.CSSProperties,
      }
    : {
        x: "50%",
        y: "50%",
        textAnchor: "middle" as const,
        dominantBaseline: "central" as const,
        style: { fontSize: "clamp(4rem, 18vw, 16rem)" } as React.CSSProperties,
      };

  return (
    <section
      ref={sectionRef}
      {...rest}
      className={cn("relative w-full", className)}
      style={{ ...style, height: sectionHeight }}
    >
      <div ref={stageRef} style={tokens} className="sticky top-0 isolate h-svh w-full overflow-hidden bg-background text-foreground">
        <span className="sr-only">{word}</span>

        {/* What lies behind the word */}
        <motion.div
          className="absolute inset-0 overflow-hidden bg-background"
          style={{ scale: contentScale, pointerEvents }}
          onFocusCapture={onFocusCapture}
        >
          {children}
        </motion.div>

        {/* The word: a cover with letter-shaped windows, solid letters on top before the flight */}
        <motion.svg
          aria-hidden="true"
          focusable="false"
          className="pointer-events-none absolute inset-0 size-full fill-foreground font-sans font-black"
          style={{ opacity: coverOpacity, visibility: coverVisibility }}
        >
          <defs>
            <mask id={`${uid}-mask`} maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
              <rect width="100%" height="100%" fill="#fff" />
              <g ref={maskRef}>
                <text ref={probeRef} {...textProps} fill="#000">
                  {word}
                </text>
              </g>
            </mask>
            {geometry ? (
              <linearGradient
                ref={sheenRef}
                id={`${uid}-sheen`}
                gradientUnits="userSpaceOnUse"
                x1={geometry.inkLeft}
                x2={geometry.inkLeft + geometry.inkWidth}
                y1="0"
                y2="0"
              >
                <stop offset="0" style={{ stopColor: "var(--wp-fg)" }} />
                <stop offset="0.36" style={{ stopColor: "var(--wp-fg)" }} />
                <stop offset="0.47" style={{ stopColor: "var(--wp-muted-fg)" }} />
                <stop offset="0.5" style={{ stopColor: "var(--wp-muted-fg)" }} />
                <stop offset="0.53" style={{ stopColor: "var(--wp-muted-fg)" }} />
                <stop offset="0.64" style={{ stopColor: "var(--wp-fg)" }} />
                <stop offset="1" style={{ stopColor: "var(--wp-fg)" }} />
              </linearGradient>
            ) : null}
            <pattern
              id={`${uid}-grain`}
              patternUnits="userSpaceOnUse"
              width="6"
              height="6"
              patternTransform="rotate(45)"
            >
              <line x1="0" y1="0" x2="0" y2="6" strokeWidth="1" strokeOpacity={0.1} className="stroke-background" />
            </pattern>
          </defs>

          <rect width="100%" height="100%" mask={`url(#${uid}-mask)`} className="fill-background" />

          <motion.g style={{ opacity: fillOpacity }}>
            <g ref={fillRef}>
              <text {...textProps} style={{ ...textProps.style, fill: geometry ? `url(#${uid}-sheen)` : undefined }}>
                {word}
              </text>
              <text {...textProps} style={{ ...textProps.style, fill: `url(#${uid}-grain)` }}>
                {word}
              </text>
            </g>
          </motion.g>

          <motion.g style={{ opacity: edgeOpacity }}>
            <g ref={edgeRef}>
              <text
                {...textProps}
                vectorEffect="non-scaling-stroke"
                strokeWidth="1.25"
                className="stroke-foreground"
                style={{ ...textProps.style, fill: "none", strokeOpacity: 0.35 }}
              >
                {word}
              </text>
            </g>
          </motion.g>
        </motion.svg>

        {/* Scroll cue */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-6 flex justify-center"
          style={{ opacity: cueOpacity }}
        >
          <span
            className={cn(
              "flex size-10 items-center justify-center rounded-full border border-border bg-background/80 text-muted-foreground",
              sheenOn && "motion-safe:animate-bounce",
            )}
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 5v14M6 13l6 6 6-6" />
            </svg>
          </span>
        </motion.div>
      </div>
    </section>
  );
}

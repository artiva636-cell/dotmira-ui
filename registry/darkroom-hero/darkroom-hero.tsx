"use client";
/**
 * Darkroom Print Hero (Dotmira catalog)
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

/** A call-to-action link of the hero. */
export type DarkroomHeroAction = {
  /** Visible text of the link. */
  label: string;
  /** Link target. */
  href: string;
};

/** Words on the darkroom timer, one per stage of the loop. Shown in capitals. */
export type DarkroomTimerLabels = {
  develop: string;
  fix: string;
  wash: string;
};

export type DarkroomHeroProps = {
  /** Small badge above the headline. Default: "Contact sheets 2.0". */
  eyebrow?: string;
  /** Main headline. Default: "Let every detail come through". */
  heading?: string;
  /** Short line under the headline. Default: a sentence about sorting a roll of film. */
  subheading?: string;
  /** Filled main action. Default: { label: "Start a roll", href: "#" }. */
  primaryAction?: DarkroomHeroAction;
  /** Outlined second action. Default: { label: "See how it works", href: "#" }. */
  secondaryAction?: DarkroomHeroAction;
  /**
   * Colour of the darkroom lamp, any CSS colour. The paper and the ink of the developing print are mixed from it;
   * the section itself always settles in the theme colours. Default: "#e0402c".
   */
  safelight?: string;
  /**
   * Strength in px of the ripple that runs over the print while the tray rocks. Drawn only on screens at least 480px
   * wide with a mouse or trackpad (an SVG displacement filter); 0 switches it off. Default: 4.
   */
  ripple?: number;
  /** Seconds the fixed section stays in theme colours before the next sheet goes into the tray. Default: 4.5. */
  holdSeconds?: number;
  /** Shows the small darkroom timer in the corner while the lamp is on. Default: true. */
  timer?: boolean;
  /** Words on the timer. Default: { develop: "dev", fix: "fix", wash: "wash" }. */
  timerLabels?: DarkroomTimerLabels;
  /**
   * Lets the visitor work the tray. Under the lamp the pointer (or a finger dragged across) stirs the developer: the
   * print comes through at full contrast under it and in a fading trail behind it, rings spread over the surface and
   * stirring speeds the developing up. A click or tap rocks the tray (rings, a swing of the developer that sloshes the
   * image and sweeps the sheen, a burst of developing); while the
   * section is fixed it puts the next sheet in at once. With the lamp out, the pointer carries a small safelight: the
   * red print shows in a circle around it (not over a link). The loop keeps running underneath. Default: true.
   */
  interactive?: boolean;
  /** Small note on the paper while the lamp is on, telling what the pointer does; "" hides it. Shown in capitals. */
  hint?: string;
  /** Extra classes for the outer section. */
  className?: string;
};

type Variant = "live" | "print";
/** 0 — paper, 1 — highlights, 2 — midtones, 3 — shadows. */
type Tone = 0 | 1 | 2 | 3;
type Stage = keyof DarkroomTimerLabels;

const DEFAULT_PRIMARY: DarkroomHeroAction = { label: "Start a roll", href: "#" };
const DEFAULT_SECONDARY: DarkroomHeroAction = { label: "See how it works", href: "#" };
const DEFAULT_LABELS: DarkroomTimerLabels = { develop: "dev", fix: "fix", wash: "wash" };

/*
 * One loop, in seconds: develop → fix (the lamp goes out, the theme colours come in) → hold → dip (the lamp comes
 * back on over the finished print) → wash (a wave of developer clears the sheet) → rest on blank paper → develop…
 * The section mounts in the middle of developing, so the first frame already shows a faint image, never a blank sheet.
 */
const DEVELOP = 6.4;
const FIX = 1.5;
const DIP = 0.8;
const WASH = 1.3;
const REST = 0.45;
// 0.9 s: the first frame already shows a faint image, and the red print stays on screen for the next six seconds
const START = 0.9;
/** How long one tray rock lasts: the sheen and the ripple swing with it. */
const ROCK = 3.4;

/*
 * Characteristic curves of the three tone groups. Every group starts after the same short induction time; light
 * tones reach their final density quickly, shadows keep building until the end of developing. So the image first
 * shows up flat and pale and gains contrast as it develops, like a real print: highlights before shadows.
 */
const INDUCTION = 0.3;
const CURVES: { peak: number; tau: number }[] = [
  { peak: 0.17, tau: 0.8 },
  { peak: 0.58, tau: 1.6 },
  { peak: 0.93, tau: 2.8 },
];

type Timeline = { fixEnd: number; holdEnd: number; dipEnd: number; washEnd: number; total: number };
type Frame = {
  /** Opacity of the print (the lamp on): 1 — red print, 0 — theme colours. */
  print: number;
  /** Ink density of highlights, midtones and shadows. */
  ink: [number, number, number];
  /** Position of the wave front in % of the width while the sheet is washed, else null. */
  front: number | null;
  /** 0…1, scaled by the `ripple` prop. */
  ripple: number;
  /** −1…1, the tray rock. */
  rock: number;
  stage: Stage | null;
  seconds: number;
};

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const easeInOut = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(x));

function timeline(hold: number): Timeline {
  const fixEnd = DEVELOP + FIX;
  const holdEnd = fixEnd + Math.max(0, hold);
  const dipEnd = holdEnd + DIP;
  const washEnd = dipEnd + WASH;
  return { fixEnd, holdEnd, dipEnd, washEnd, total: washEnd + REST };
}

function density(t: number, curve: { peak: number; tau: number }) {
  const grow = (x: number) => 1 - Math.exp(-Math.pow(Math.max(0, x) / curve.tau, 1.5));
  return (curve.peak * grow(t - INDUCTION)) / grow(DEVELOP - INDUCTION);
}

const PEAKS: [number, number, number] = [CURVES[0].peak, CURVES[1].peak, CURVES[2].peak];

/** The state of the darkroom at time t of the loop. Pure, so the server render and the first client frame agree. */
function sample(t: number, tl: Timeline): Frame {
  const rock = Math.sin((2 * Math.PI * t) / ROCK);
  if (t < DEVELOP) {
    const swing = 0.4 + 0.6 * Math.pow(Math.sin((Math.PI * t) / (ROCK / 2)), 2);
    // The ripple settles well before the end of developing, so the image is sharp by the time it is fully dark
    const envelope = smooth(t / 0.9) * (1 - smooth((t - (DEVELOP - 2.8)) / 1.6));
    return {
      print: 1,
      ink: [density(t, CURVES[0]), density(t, CURVES[1]), density(t, CURVES[2])],
      front: null,
      ripple: envelope * swing,
      rock,
      stage: "develop",
      seconds: t,
    };
  }
  if (t < tl.fixEnd) {
    const u = t - DEVELOP;
    return { print: 1 - easeInOut((u - 0.4) / (FIX - 0.4)), ink: PEAKS, front: null, ripple: 0, rock, stage: "fix", seconds: u };
  }
  if (t < tl.holdEnd) return { print: 0, ink: PEAKS, front: null, ripple: 0, rock, stage: null, seconds: 0 };
  if (t < tl.dipEnd) {
    const u = t - tl.holdEnd;
    return { print: easeInOut(u / DIP), ink: PEAKS, front: null, ripple: 0, rock, stage: "wash", seconds: u };
  }
  if (t < tl.washEnd) {
    const u = t - tl.dipEnd;
    return {
      print: 1,
      ink: PEAKS,
      front: 112 - 124 * easeInOut(u / WASH),
      ripple: 1.25 * Math.sin((Math.PI * u) / WASH),
      rock,
      stage: "wash",
      seconds: DIP + u,
    };
  }
  return { print: 1, ink: [0, 0, 0], front: null, ripple: 0, rock, stage: "develop", seconds: 0 };
}

/** Darkroom clocks run for a minute or two: the loop's seconds are shown ten times longer. */
function clockText(frame: Frame, labels: DarkroomTimerLabels) {
  if (!frame.stage) return "";
  const total = Math.floor(frame.seconds * 10);
  const mm = String(Math.floor(total / 60)).padStart(2, "0");
  const ss = String(total % 60).padStart(2, "0");
  return `${labels[frame.stage]} ${mm}:${ss}`;
}

/** True when the colour is dark (the host shows its dark theme). Any CSS colour the browser knows is accepted. */
function isDarkColour(colour: string) {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return false;
    ctx.fillStyle = "#ffffff";
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    if (a < 16) return false;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b < 118;
  } catch {
    return false;
  }
}

/*
 * The print's own palette, mixed from the lamp colour. Ink densities come from three custom properties that the
 * loop updates (--drk-d1…--drk-d3), so the print is repainted from plain colours — no CSS filter on the text.
 */
const STYLES = `
.drk-root{--drk-paper:color-mix(in oklab,var(--drk-lamp) 84%,#fff);--drk-ink:color-mix(in oklab,var(--drk-lamp) 14%,#070101);--drk-edge:color-mix(in oklab,var(--drk-lamp) 46%,#0a0101)}
.drk-root[data-drk-dark="1"]{--drk-paper:color-mix(in oklab,var(--drk-lamp) 80%,#000);--drk-edge:color-mix(in oklab,var(--drk-lamp) 30%,#030000)}
.drk-print,.drk-boost{--drk-c1:color-mix(in srgb,var(--drk-ink) calc(var(--drk-d1) * 100%),transparent);--drk-c2:color-mix(in srgb,var(--drk-ink) calc(var(--drk-d2) * 100%),transparent);--drk-c3:color-mix(in srgb,var(--drk-ink) calc(var(--drk-d3) * 100%),transparent)}
.drk-print{animation:drk-settle 1.2s ease-in-out 7s forwards}
.drk-print,.drk-boost{-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat}
.drk-boost{--drk-paper:color-mix(in oklab,var(--drk-lamp) 52%,#fff)}
.drk-root[data-drk-dark="1"] .drk-boost{--drk-paper:color-mix(in oklab,var(--drk-lamp) 88%,#fff)}
.drk-ring{position:absolute;border-radius:9999px;pointer-events:none;border:5px solid color-mix(in oklab,#fff 80%,transparent);box-shadow:0 0 0 4px color-mix(in oklab,var(--drk-edge) 55%,transparent),inset 0 0 0 3px color-mix(in oklab,var(--drk-edge) 40%,transparent),0 0 28px -4px color-mix(in oklab,#fff 60%,transparent);opacity:0}
.drk-hint{color:color-mix(in oklab,var(--drk-ink) 70%,transparent)}
.drk-bg0{background-color:var(--drk-paper)}.drk-bg1{background-color:var(--drk-c1)}.drk-bg2{background-color:var(--drk-c2)}.drk-bg3{background-color:var(--drk-c3)}
.drk-tx0{color:var(--drk-paper)}.drk-tx1{color:var(--drk-c1)}.drk-tx2{color:var(--drk-c2)}.drk-tx3{color:var(--drk-c3)}
.drk-bd1{border-color:var(--drk-c1)}.drk-bd2{border-color:var(--drk-c2)}.drk-bd3{border-color:var(--drk-c3)}
.drk-keep{box-shadow:0 0 0 2px var(--drk-paper),0 0 0 4px var(--drk-c3)}
.drk-paper{background-color:var(--drk-paper);background-image:radial-gradient(ellipse 75% 65% at 50% 38%,transparent 35%,color-mix(in oklab,var(--drk-edge) 55%,transparent) 100%)}
.drk-vignette{box-shadow:inset 0 0 0 1px color-mix(in oklab,var(--drk-edge) 70%,transparent),inset 0 0 90px -10px color-mix(in oklab,var(--drk-edge) 75%,transparent)}
.drk-sheen{background-image:linear-gradient(105deg,transparent 30%,color-mix(in oklab,#fff 16%,transparent) 46%,color-mix(in oklab,#fff 5%,transparent) 54%,transparent 70%)}
.drk-front{background-image:linear-gradient(to right,transparent,color-mix(in oklab,#fff 22%,transparent) 42%,color-mix(in oklab,var(--drk-edge) 40%,transparent) 58%,transparent)}
.drk-clock{background-color:color-mix(in oklab,var(--drk-ink) 88%,transparent);color:color-mix(in oklab,var(--drk-lamp) 55%,#fff);box-shadow:0 0 0 1px color-mix(in oklab,var(--drk-lamp) 35%,transparent),0 0 18px -4px var(--drk-lamp)}
@keyframes drk-settle{to{opacity:0;visibility:hidden}}
@media (prefers-reduced-motion:reduce){.drk-root:not([data-drk-lit="1"]) .drk-print{display:none}}
`;

/** How long a stirred spot keeps its full contrast after the pointer has moved on, ms. */
const TRAIL_MS = 1500;
/** At most this many spots in the trail (each is one radial gradient of the mask). */
const TRAIL_MAX = 18;
/** How fast a stir or a rock dies away, ms. */
const STIR_MS = 800;
/** Developing runs up to this many times faster while the tray is stirred. */
const STIR_SPEED = 2.4;
/** A click rocks the tray: a damped swing of the developer (sheen, ripple and the image slosh), ms. */
const KICK_MS = 1100;
const KICK_PERIOD = 620;

/*
 * Ink densities of a stirred spot: fresh developer pushes it a little past the normal print (highlights, midtones,
 * shadows) on brighter paper (.drk-boost), so the spot stands out at every moment the lamp is on, even over the
 * finished print.
 */
const STIRRED_STYLE = {
  "--drk-d1": "0.3",
  "--drk-d2": "0.82",
  "--drk-d3": "1",
  visibility: "hidden",
} as React.CSSProperties;

const isControl = (target: EventTarget | null) =>
  target instanceof Element && !!target.closest("a,button,input,select,textarea,label,[role=button]");

const spot = (x: number, y: number, r: number, alpha: number) =>
  `radial-gradient(circle ${r.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px, rgba(0,0,0,${alpha.toFixed(3)}) 0%, rgba(0,0,0,${(alpha * 0.9).toFixed(3)}) 48%, rgba(0,0,0,0) 100%)`;

const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

/**
 * First screen that develops like a photographic print. Under a red darkroom lamp the section starts as a pale
 * sheet; its headline, links and app window come through along a developing curve (light tones first, then the
 * shadows deepen), while a ripple from the rocking tray runs over it. Then the print is fixed: the lamp goes out and
 * the section settles in the theme colours. After a pause the next sheet goes into the tray and the loop repeats.
 *
 * The visitor works the tray (`interactive`): moving the pointer over the print, or dragging a finger across it,
 * stirs the developer — the image comes through at full contrast under the pointer and in a fading trail, rings run
 * over the surface and developing speeds up; a click or tap rocks the tray, and while the section is fixed it puts
 * the next sheet in. With the lamp out the pointer carries a small safelight that shows the red print around it.
 *
 * The real section (headline, text, links) is always in the DOM and always clickable; the print on top of it is the
 * same layout drawn in ink, aria-hidden and transparent to the pointer. With "reduce motion" the fixed section is shown
 * at once; the safelight still follows the pointer and a click switches the lamp on or off, without any movement.
 * The loop pauses off-screen and in hidden tabs, and holds the fixed section while a link has keyboard focus.
 * Theme colours come from Tailwind utilities on the shadcn tokens, so Tailwind CSS v3 and v4 themes both work.
 */
export function DarkroomHero({
  eyebrow = "Contact sheets 2.0",
  heading = "Let every detail come through",
  subheading = "Sort a roll, mark the keepers and send prints to the lab from one calm contact sheet. Nothing to install, nothing to learn.",
  primaryAction = DEFAULT_PRIMARY,
  secondaryAction = DEFAULT_SECONDARY,
  safelight = "#e0402c",
  ripple = 4,
  holdSeconds = 4.5,
  timer = true,
  timerLabels = DEFAULT_LABELS,
  interactive = true,
  hint = "Move or drag to stir · click or tap to rock",
  className,
}: DarkroomHeroProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const headingId = `drk-heading-${uid}`;
  const filterId = `drk-ripple-${uid}`;

  const rootRef = React.useRef<HTMLElement>(null);
  const printRef = React.useRef<HTMLDivElement>(null);
  const inkRef = React.useRef<HTMLDivElement>(null);
  const frontRef = React.useRef<HTMLDivElement>(null);
  const sheenRef = React.useRef<HTMLDivElement>(null);
  const clockRef = React.useRef<HTMLSpanElement>(null);
  const boostRef = React.useRef<HTMLDivElement>(null);
  const ringsRef = React.useRef<HTMLDivElement>(null);
  const displaceRef = React.useRef<SVGFEDisplacementMapElement>(null);
  const shiftRef = React.useRef<SVGFEOffsetElement>(null);

  const { develop: labelDevelop, fix: labelFix, wash: labelWash } = timerLabels;

  // The server render and the first client paint show the same frame: a print in the middle of developing.
  const first = React.useMemo(() => sample(START, timeline(holdSeconds)), [holdSeconds]);
  const rootStyle = React.useMemo(
    () =>
      ({
        "--drk-lamp": safelight,
        "--drk-d1": first.ink[0].toFixed(3),
        "--drk-d2": first.ink[1].toFixed(3),
        "--drk-d3": first.ink[2].toFixed(3),
      }) as React.CSSProperties,
    [safelight, first],
  );
  const firstClock = clockText(first, { develop: labelDevelop, fix: labelFix, wash: labelWash });

  // Paper under the lamp is dimmer when the host shows a dark theme.
  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let frame = 0;
    const check = () => {
      frame = 0;
      root.dataset.drkDark = isDarkColour(getComputedStyle(root).backgroundColor) ? "1" : "0";
    };
    const later = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    const watch = new MutationObserver(later);
    const options = { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-mode"] };
    watch.observe(document.documentElement, options);
    if (document.body) watch.observe(document.body, options);
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    scheme.addEventListener("change", later);
    return () => {
      watch.disconnect();
      scheme.removeEventListener("change", later);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // The loop: one clock, written to a handful of custom properties and styles; idle while the section is fixed.
  // On top of it the pointer layer: a stirred spot (and its trail) at full contrast, rings, the hand safelight.
  React.useEffect(() => {
    const root = rootRef.current;
    const print = printRef.current;
    const ink = inkRef.current;
    const front = frontRef.current;
    const sheen = sheenRef.current;
    if (!root || !print || !ink || !front || !sheen) return;
    const boost = interactive ? boostRef.current : null;
    const boostInner = boost ? (boost.lastElementChild as HTMLElement | null) : null;
    const ringLayer = interactive ? ringsRef.current : null;
    const labels: DarkroomTimerLabels = { develop: labelDevelop, fix: labelFix, wash: labelWash };
    const tl = timeline(holdSeconds);
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const rippleQuery = window.matchMedia("(min-width: 480px) and (pointer: fine)");
    let reduced = reduceQuery.matches;
    let rippleOn = ripple > 0 && rippleQuery.matches;
    let clock = START;
    let last = 0;
    let painted = -Infinity;
    let raf = 0;
    let wake: ReturnType<typeof setTimeout> | undefined;
    let wokeAt = 0;
    let onScreen = true;
    let pinned = false;
    const written = new Map<string, string>();

    // Pointer layer state. Coordinates: client (cx, cy) and local to the print (lx, ly).
    let framePrint = 1;
    let lamp = false; // reduced motion: the lamp switched on by a click
    let pointerIn = false;
    let touching = false;
    let overControl = false;
    let cx = 0;
    let cy = 0;
    let lx = 0;
    let ly = 0;
    let travel = 0;
    let brushR = 110;
    let peekMax = 160;
    let peekR = 0;
    let fxRaf = 0;
    let fxLast = 0;
    let lastDot = { x: -1e6, y: -1e6 };
    let lastRing = { x: -1e6, y: -1e6, at: 0 };
    let stirAmp = 0;
    let stirAt = 0;
    let kickAmp = 0;
    let kickAt = 0;
    let release: ReturnType<typeof setTimeout> | undefined;
    const dots: { x: number; y: number; born: number }[] = [];
    const animations = new Set<Animation>();

    // The JS loop takes over from the CSS safety fade (it only matters when scripts never run).
    print.style.animation = "none";

    const write = (key: string, value: string, apply: (value: string) => void) => {
      if (written.get(key) === value) return;
      written.set(key, value);
      apply(value);
    };
    const stirLevel = (now: number) => (stirAmp > 0 ? stirAmp * Math.exp(-(now - stirAt) / STIR_MS) : 0);
    const stir = (amount: number, cap = 1) => {
      if (reduced) return;
      const now = performance.now();
      const level = stirLevel(now);
      // a gentle move never calms a tray that a click has just rocked harder
      stirAmp = Math.max(level, Math.min(cap, level + amount));
      stirAt = now;
    };
    /** The swing of a click-rocked tray, −1…1, dying away over KICK_MS. */
    const kickLevel = (now: number) => {
      if (kickAmp <= 0 || reduced) return 0;
      const t = now - kickAt;
      if (t > KICK_MS * 3) return 0;
      return kickAmp * Math.exp(-t / KICK_MS) * Math.sin((2 * Math.PI * t) / KICK_PERIOD);
    };

    /** The print layer: the loop's lamp, and around the pointer the hand safelight while the lamp is out. */
    const paintPrint = () => {
      const base = reduced ? (lamp ? 1 : 0) : framePrint;
      const r = pinned ? 0 : peekR;
      const peek = r >= 1 && base < 0.999;
      const opacity = peek ? 1 : base;
      write("print", opacity.toFixed(3), (v) => {
        print.style.opacity = v;
        print.style.visibility = Number(v) > 0 ? "visible" : "hidden";
      });
      const mask = peek
        ? `radial-gradient(circle ${r.toFixed(1)}px at ${lx.toFixed(1)}px ${ly.toFixed(1)}px, #000 55%, rgba(0,0,0,${base.toFixed(3)}) 100%)`
        : "none";
      write("pmask", mask, (v) => {
        print.style.setProperty("mask-image", v);
        print.style.setProperty("-webkit-mask-image", v);
      });
      write("lit", opacity > 0 ? "1" : "0", (v) => (root.dataset.drkLit = v));
    };
    /** The stirred spots: the same print at full density, seen through a mask of fading circles. */
    const paintBoost = (now: number) => {
      if (!boost) return;
      while (dots.length && now - dots[0].born > TRAIL_MS) dots.shift();
      const layers: string[] = [];
      if (!reduced && framePrint > 0.001) {
        for (const d of dots) {
          const a = 1 - (now - d.born) / TRAIL_MS;
          layers.push(spot(d.x, d.y, brushR * (0.72 + 0.28 * a), a * a));
        }
        if (pointerIn) layers.push(spot(lx, ly, brushR, 1));
      }
      const mask = layers.length ? layers.join(",") : "none";
      write("bmask", mask, (v) => {
        boost.style.setProperty("mask-image", v);
        boost.style.setProperty("-webkit-mask-image", v);
      });
      write("bvis", layers.length ? "visible" : "hidden", (v) => (boost.style.visibility = v));
    };
    /** One ring on the surface of the developer, spreading from (x, y). */
    const ring = (x: number, y: number, r: number, duration: number, delay = 0) => {
      if (!ringLayer || reduced || typeof ringLayer.animate !== "function" || ringLayer.childElementCount > 14) return;
      const el = document.createElement("span");
      el.className = "drk-ring";
      el.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${(2 * r).toFixed(1)}px;height:${(2 * r).toFixed(1)}px;margin:${(-r).toFixed(1)}px 0 0 ${(-r).toFixed(1)}px`;
      ringLayer.appendChild(el);
      const animation = el.animate(
        [
          { transform: "scale(0.06)", opacity: 0 },
          { transform: "scale(0.3)", opacity: 1, offset: 0.14 },
          { transform: "scale(1)", opacity: 0 },
        ],
        { duration, delay, easing: "cubic-bezier(0.2, 0.6, 0.3, 1)", fill: "both" },
      );
      animations.add(animation);
      const done = () => {
        animations.delete(animation);
        el.remove();
      };
      animation.onfinish = done;
      animation.oncancel = done;
    };

    const render = (f: Frame) => {
      write("d1", f.ink[0].toFixed(3), (v) => root.style.setProperty("--drk-d1", v));
      write("d2", f.ink[1].toFixed(3), (v) => root.style.setProperty("--drk-d2", v));
      write("d3", f.ink[2].toFixed(3), (v) => root.style.setProperty("--drk-d3", v));
      framePrint = f.print;
      paintPrint();
      const mask =
        f.front === null
          ? "none"
          : `linear-gradient(to right, #000 ${(f.front - 7).toFixed(2)}%, transparent ${(f.front + 7).toFixed(2)}%)`;
      write("mask", mask, (v) => {
        ink.style.setProperty("mask-image", v);
        ink.style.setProperty("-webkit-mask-image", v);
      });
      write("front", f.front === null ? "off" : f.front.toFixed(2), (v) => {
        front.style.opacity = v === "off" ? "0" : "1";
        if (v !== "off") front.style.left = `${v}%`;
      });
      const now = performance.now();
      const wet = f.print > 0.5 && (f.stage === "develop" || f.stage === "wash");
      // A click-rocked tray: the sheen swings wide and the image sloshes a few pixels with the developer.
      const kick = wet ? kickLevel(now) : 0;
      write("sheen", ((f.rock + 2.4 * kick) * 7).toFixed(2), (v) => (sheen.style.transform = `translate3d(${v}%, 0, 0)`));
      const slosh = kick === 0 ? "" : `translate3d(${(kick * 7).toFixed(1)}px, ${(Math.abs(kick) * -2).toFixed(1)}px, 0)`;
      write("slosh", slosh, (v) => {
        ink.style.transform = v;
        if (boostInner) boostInner.style.transform = v;
      });
      // Stirring the tray swells the ripple while the lamp is on.
      const stirred = wet ? Math.max(0.9 * stirLevel(now), 1.2 * Math.abs(kick)) : 0;
      const strength = rippleOn && !reduced ? ripple * Math.max(f.ripple, stirred) : 0;
      const displace = displaceRef.current;
      const shift = shiftRef.current;
      if (strength > 0.2 && displace && shift) {
        write("filter", `url(#${filterId})`, (v) => (ink.style.filter = v));
        write("scale", strength.toFixed(2), (v) => displace.setAttribute("scale", v));
        write("dx", (f.rock * 20).toFixed(1), (v) => shift.setAttribute("dx", v));
      } else {
        write("filter", "none", () => (ink.style.filter = ""));
      }
      const readout = clockRef.current;
      if (readout) {
        const text = clockText(f, labels);
        write("clock", text, (v) => (readout.textContent = v));
        // no stage, no timer: the lamp held on by a click (reduced motion) or the hand safelight shows no empty pill
        const pill = readout.parentElement;
        if (pill) write("clockvis", text ? "" : "hidden", (v) => (pill.style.visibility = v));
      }
    };

    const inHold = () => clock >= tl.fixEnd && clock < tl.holdEnd;
    const running = () => onScreen && !document.hidden && !reduced && !pinned;
    const tick = (now: number) => {
      raf = 0;
      let dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      // A stirred developer works faster: the image deepens visibly under the visitor's hand.
      if (clock < DEVELOP) dt *= 1 + STIR_SPEED * stirLevel(now);
      clock = (clock + dt) % tl.total;
      last = now;
      // About 30 paints a second are plenty for a slow fade; the hold frame is always painted.
      if (now - painted >= 30 || inHold()) {
        painted = now;
        render(sample(clock, tl));
        paintBoost(now);
      }
      next();
    };
    const next = () => {
      if (!running()) return;
      if (inHold()) {
        // Nothing moves while the section is fixed: sleep until the next sheet instead of running frames.
        wokeAt = performance.now();
        wake = setTimeout(() => {
          wake = undefined;
          clock = tl.holdEnd;
          last = performance.now();
          raf = requestAnimationFrame(tick);
        }, (tl.holdEnd - clock) * 1000);
      } else {
        raf = requestAnimationFrame(tick);
      }
    };
    const start = () => {
      if (raf || wake || !running()) return;
      last = performance.now();
      next();
    };
    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (wake) {
        clearTimeout(wake);
        wake = undefined;
        clock = Math.min(tl.holdEnd - 0.001, clock + (performance.now() - wokeAt) / 1000);
      }
    };
    const showFixed = () => {
      stop();
      clock = tl.fixEnd;
      render(sample(clock, tl));
      paintBoost(performance.now());
    };

    // --- pointer layer -------------------------------------------------------------------------------------------
    const fxFrame = (now: number) => {
      fxRaf = 0;
      const dt = fxLast ? Math.min(64, now - fxLast) : 16;
      fxLast = now;
      // Client coordinates are in zoomed frame points; the masks and rings are drawn in the print's own CSS pixels,
      // so a host page that scales the preview (CSS zoom, transform) is divided out here.
      const box = print.getBoundingClientRect();
      const width = print.offsetWidth;
      const scale = width > 0 && box.width > 0 ? box.width / width : 1;
      if (width > 0) {
        brushR = Math.min(190, Math.max(72, width * 0.14));
        peekMax = Math.min(230, Math.max(100, width * 0.19));
      }
      if (pointerIn) {
        lx = (cx - box.left) / scale;
        ly = (cy - box.top) / scale;
        if (!reduced && Math.hypot(lx - lastDot.x, ly - lastDot.y) > brushR * 0.22) {
          dots.push({ x: lx, y: ly, born: now });
          if (dots.length > TRAIL_MAX) dots.shift();
          lastDot = { x: lx, y: ly };
        }
        // A light ring now and then while the pointer moves through the developer.
        if (framePrint > 0.5 && now - lastRing.at > 170 && Math.hypot(lx - lastRing.x, ly - lastRing.y) > 30) {
          ring(lx, ly, brushR * 0.85, 950);
          lastRing = { x: lx, y: ly, at: now };
        }
      }
      const target = pointerIn && !overControl && !pinned ? peekMax : 0;
      peekR = reduced ? target : peekR + (target - peekR) * (1 - Math.exp(-dt / 110));
      if (Math.abs(target - peekR) < 0.5) peekR = target;
      paintBoost(now);
      paintPrint();
      if (dots.length || peekR !== target) requestFx();
      else fxLast = 0;
    };
    const requestFx = () => {
      if (!fxRaf) fxRaf = requestAnimationFrame(fxFrame);
    };
    const localPoint = (event: MouseEvent) => {
      const box = print.getBoundingClientRect();
      const scale = print.offsetWidth > 0 && box.width > 0 ? box.width / print.offsetWidth : 1;
      return { x: (event.clientX - box.left) / scale, y: (event.clientY - box.top) / scale };
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch" && !touching) return;
      if (pointerIn) {
        const moved = Math.hypot(event.clientX - cx, event.clientY - cy);
        // a press that travels is a drag, not a click
        if (touching || event.buttons) travel += moved;
        stir(moved / 900);
      }
      cx = event.clientX;
      cy = event.clientY;
      pointerIn = true;
      overControl = isControl(event.target);
      requestFx();
    };
    const onPointerDown = (event: PointerEvent) => {
      travel = 0;
      cx = event.clientX;
      cy = event.clientY;
      overControl = isControl(event.target);
      if (event.pointerType === "touch") {
        touching = true;
        clearTimeout(release);
        release = undefined;
      }
      pointerIn = true;
      requestFx();
    };
    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;
      touching = false;
      // The finger is gone: leave the safelight on a moment, then let the trail fade.
      clearTimeout(release);
      release = setTimeout(() => {
        release = undefined;
        if (touching) return;
        pointerIn = false;
        requestFx();
      }, 650);
    };
    const onPointerLeave = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      pointerIn = false;
      requestFx();
    };
    // A click or tap rocks the tray; while the section is fixed it puts the next sheet in.
    const onClick = (event: MouseEvent) => {
      if (isControl(event.target) || travel > 14) return;
      if (reduced) {
        lamp = !lamp;
        paintPrint();
        return;
      }
      if (pinned) return;
      const at = localPoint(event);
      ring(at.x, at.y, brushR * 1.5, 1300);
      ring(at.x, at.y, brushR * 1.15, 1150, 140);
      ring(at.x, at.y, brushR * 0.8, 1000, 280);
      if (clock >= DEVELOP && clock < tl.holdEnd) {
        stop();
        clock = tl.holdEnd;
        render(sample(clock, tl));
        start();
      } else {
        stir(1, 1.4);
        kickAmp = 1;
        kickAt = performance.now();
        start();
      }
    };

    const onReduce = () => {
      reduced = reduceQuery.matches;
      lamp = false;
      if (reduced) {
        for (const a of Array.from(animations)) a.cancel();
        dots.length = 0;
        showFixed();
      } else start();
      requestFx();
    };
    const onRipple = () => {
      rippleOn = ripple > 0 && rippleQuery.matches;
      render(sample(clock, tl));
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    // A link with keyboard focus must never sit under the red print: hold the fixed section until focus leaves.
    const onFocusIn = (event: FocusEvent) => {
      const el = event.target instanceof HTMLElement ? event.target : null;
      if (!el) return;
      let keyboard = true;
      try {
        keyboard = el.matches(":focus-visible");
      } catch {
        keyboard = true;
      }
      if (!keyboard) return;
      pinned = true;
      lamp = false;
      showFixed();
    };
    const onFocusOut = (event: FocusEvent) => {
      if (event.relatedTarget instanceof Node && root.contains(event.relatedTarget)) return;
      if (!pinned) return;
      pinned = false;
      paintPrint();
      start();
    };

    if (reduced) showFixed();
    else render(sample(clock, tl));
    start();

    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry ? entry.isIntersecting : true;
      if (onScreen) start();
      else stop();
    });
    io.observe(root);
    reduceQuery.addEventListener("change", onReduce);
    rippleQuery.addEventListener("change", onRipple);
    document.addEventListener("visibilitychange", onVisibility);
    root.addEventListener("focusin", onFocusIn);
    root.addEventListener("focusout", onFocusOut);
    if (interactive) {
      root.addEventListener("pointermove", onPointerMove, { passive: true });
      root.addEventListener("pointerdown", onPointerDown, { passive: true });
      root.addEventListener("pointerup", onPointerUp, { passive: true });
      root.addEventListener("pointercancel", onPointerUp, { passive: true });
      root.addEventListener("pointerleave", onPointerLeave, { passive: true });
      root.addEventListener("click", onClick);
    }

    return () => {
      stop();
      if (fxRaf) cancelAnimationFrame(fxRaf);
      clearTimeout(release);
      for (const a of Array.from(animations)) a.cancel();
      if (ringLayer) ringLayer.textContent = "";
      io.disconnect();
      reduceQuery.removeEventListener("change", onReduce);
      rippleQuery.removeEventListener("change", onRipple);
      document.removeEventListener("visibilitychange", onVisibility);
      root.removeEventListener("focusin", onFocusIn);
      root.removeEventListener("focusout", onFocusOut);
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerdown", onPointerDown);
      root.removeEventListener("pointerup", onPointerUp);
      root.removeEventListener("pointercancel", onPointerUp);
      root.removeEventListener("pointerleave", onPointerLeave);
      root.removeEventListener("click", onClick);
    };
  }, [holdSeconds, ripple, filterId, labelDevelop, labelFix, labelWash, interactive]);

  const content = { eyebrow, heading, subheading, primaryAction, secondaryAction };

  return (
    <section
      ref={rootRef}
      aria-labelledby={headingId}
      className={cn(
        "drk-root relative isolate flex min-h-full w-full flex-col overflow-hidden bg-background font-sans text-foreground",
        // touch: a horizontal drag stirs the tray, a vertical one still scrolls the page
        interactive && "cursor-crosshair [touch-action:pan-y]",
        className,
      )}
      style={rootStyle}
    >
      <style>{STYLES}</style>
      <svg aria-hidden className="pointer-events-none absolute h-0 w-0" focusable="false">
        <filter id={filterId} x="-4%" y="-4%" width="108%" height="108%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.0032 0.011" numOctaves={1} seed={11} result="waves" />
          <feOffset ref={shiftRef} in="waves" dx="0" dy="0" result="moved" />
          <feDisplacementMap ref={displaceRef} in="SourceGraphic" in2="moved" scale="0" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div className="relative grid flex-1 min-h-[600px] lg:min-h-[min(820px,100svh)]">
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-[-18%] h-[62%] w-[72%] -translate-x-1/2 rounded-full bg-primary/[0.07] blur-3xl"
        />
        <HeroLayout variant="live" headingId={headingId} {...content} />
        <div ref={printRef} aria-hidden className="drk-print pointer-events-none relative z-10 grid select-none [grid-area:1/1]">
          <div className="drk-paper absolute inset-0" />
          <div ref={inkRef} className="relative grid">
            <HeroLayout variant="print" {...content} />
          </div>
          {interactive ? (
            // the stirred spots: the same print pushed to full density, shown through a mask of circles around the pointer
            <div ref={boostRef} className="drk-boost absolute inset-0 grid" style={STIRRED_STYLE}>
              <div className="drk-paper absolute inset-0" />
              <div className="relative grid">
                <HeroLayout variant="print" {...content} />
              </div>
            </div>
          ) : null}
          <div ref={sheenRef} className="drk-sheen absolute inset-y-0 -left-[20%] w-[140%]" />
          <div ref={frontRef} className="drk-front absolute inset-y-0 left-0 w-28 -translate-x-1/2 -skew-x-6 opacity-0" />
          <div className="drk-vignette absolute inset-0" />
          {interactive ? <div ref={ringsRef} className="absolute inset-0 overflow-hidden" /> : null}
          {interactive && hint ? (
            <span className="drk-hint absolute bottom-4 left-1/2 w-max max-w-[calc(100%-2rem)] -translate-x-1/2 text-balance text-center font-mono text-[13px] uppercase leading-5 tracking-[0.16em] sm:bottom-6 sm:text-sm">
              {hint}
            </span>
          ) : null}
          {timer ? (
            <span className="drk-clock absolute right-4 top-4 inline-flex items-center gap-2 rounded-md px-2.5 py-1 font-mono text-[11px] uppercase leading-4 tracking-[0.18em] tabular-nums sm:right-6 sm:top-6">
              <span className="size-1.5 rounded-full bg-current" />
              {/* the loop writes the running time straight into this span; a new first value (other labels or hold
                  time) mounts a fresh span, so React never updates a text node the loop has replaced */}
              <span key={firstClock} ref={clockRef}>
                {firstClock}
              </span>
            </span>
          ) : null}
        </div>
      </div>
    </section>
  );
}

type LayoutProps = {
  variant: Variant;
  headingId?: string;
  eyebrow: string;
  heading: string;
  subheading: string;
  primaryAction: DarkroomHeroAction;
  secondaryAction: DarkroomHeroAction;
};

/**
 * The hero itself, rendered twice with identical boxes: once as the live section in theme colours and once as the
 * print in ink, so the print develops exactly over the real headline, text and links.
 */
function HeroLayout({ variant, headingId, eyebrow, heading, subheading, primaryAction, secondaryAction }: LayoutProps) {
  const ink = variant === "print";
  const pick = (live: string, print: string) => (ink ? print : live);
  const Heading = ink ? "div" : "h1";
  const action = "inline-flex h-12 items-center justify-center rounded-[var(--radius)] border px-6 text-[15px] font-medium";
  const focus =
    "outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

  return (
    <div className="relative flex items-center [grid-area:1/1]">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-6 py-16 sm:px-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-12 lg:py-20">
        <div className="flex min-w-0 flex-col items-start">
          <span
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-xs leading-5",
              pick("border-border bg-background/70 text-muted-foreground", "drk-bd2 drk-tx2"),
            )}
          >
            <span className={cn("size-1.5 rounded-full", pick("bg-primary", "drk-bg3"))} />
            {eyebrow}
          </span>
          <Heading
            id={ink ? undefined : headingId}
            className={cn(
              "mt-6 max-w-[12ch] text-balance text-5xl font-semibold leading-[1.03] tracking-tight sm:text-6xl lg:text-[4.25rem]",
              pick("text-foreground", "drk-tx3"),
            )}
          >
            {heading}
          </Heading>
          <p className={cn("mt-6 max-w-[33rem] text-pretty text-lg leading-relaxed", pick("text-muted-foreground", "drk-tx2"))}>
            {subheading}
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-3">
            {ink ? (
              <>
                <span className={cn(action, "drk-bg3 drk-tx0 border-transparent")}>{primaryAction.label}</span>
                <span className={cn(action, "drk-bd2 drk-tx3")}>{secondaryAction.label}</span>
              </>
            ) : (
              <>
                <a href={primaryAction.href} className={cn(action, focus, "border-transparent bg-primary text-primary-foreground hover:bg-primary/90")}>
                  {primaryAction.label}
                </a>
                <a href={secondaryAction.href} className={cn(action, focus, "border-border bg-background text-foreground hover:bg-muted")}>
                  {secondaryAction.label}
                </a>
              </>
            )}
          </div>
        </div>
        <ContactSheet ink={ink} />
      </div>
    </div>
  );
}

type Shape = { tone: Tone; style: React.CSSProperties; round?: boolean };

/* Six small photographs drawn from plain shapes, positions in % of the frame. */
const SCENES: { base: Tone; shapes: Shape[]; keeper?: boolean }[] = [
  {
    base: 1,
    shapes: [
      { tone: 0, round: true, style: { left: "60%", top: "16%", width: "20%", aspectRatio: "1" } },
      { tone: 2, round: true, style: { left: "-20%", bottom: "-38%", width: "85%", height: "80%" } },
      { tone: 3, round: true, style: { left: "38%", bottom: "-50%", width: "90%", height: "82%" } },
    ],
  },
  {
    base: 1,
    keeper: true,
    shapes: [
      { tone: 2, style: { left: 0, right: 0, top: "56%", bottom: 0 } },
      { tone: 0, round: true, style: { left: "40%", top: "26%", width: "20%", aspectRatio: "1" } },
      { tone: 0, style: { left: "47%", top: "60%", width: "6%", height: "28%" } },
      { tone: 3, style: { left: 0, right: 0, top: "54%", height: "3%" } },
    ],
  },
  {
    base: 1,
    shapes: [
      { tone: 2, style: { inset: 0, clipPath: "polygon(-5% 100%, 34% 28%, 72% 100%)" } },
      { tone: 3, style: { inset: 0, clipPath: "polygon(28% 100%, 66% 42%, 105% 88%, 105% 100%)" } },
      { tone: 0, style: { inset: 0, clipPath: "polygon(28% 40%, 34% 28%, 40% 40%, 34% 37%)" } },
    ],
  },
  {
    base: 2,
    keeper: true,
    shapes: [
      { tone: 3, round: true, style: { left: "38%", top: "18%", width: "24%", aspectRatio: "1" } },
      { tone: 3, style: { left: "20%", right: "20%", bottom: "-12%", height: "44%", borderRadius: "999px 999px 0 0" } },
      { tone: 1, style: { left: 0, top: 0, bottom: 0, width: "18%" } },
    ],
  },
  {
    base: 1,
    shapes: [
      { tone: 3, style: { left: "6%", bottom: 0, width: "14%", height: "58%" } },
      { tone: 2, style: { left: "22%", bottom: 0, width: "12%", height: "40%" } },
      { tone: 3, style: { left: "36%", bottom: 0, width: "16%", height: "74%" } },
      { tone: 2, style: { left: "55%", bottom: 0, width: "11%", height: "48%" } },
      { tone: 3, style: { left: "68%", bottom: 0, width: "18%", height: "64%" } },
      { tone: 0, round: true, style: { left: "78%", top: "12%", width: "10%", aspectRatio: "1" } },
    ],
  },
  {
    base: 1,
    shapes: [
      { tone: 0, round: true, style: { left: "16%", top: "20%", width: "16%", aspectRatio: "1" } },
      { tone: 2, round: true, style: { left: "-30%", bottom: "-52%", width: "120%", height: "90%" } },
      { tone: 3, round: true, style: { left: "30%", bottom: "-66%", width: "110%", height: "92%" } },
    ],
  },
];

const HISTOGRAM = [6, 10, 16, 24, 30, 38, 52, 64, 70, 66, 58, 50, 44, 40, 46, 38, 24, 12];
const FRAME_NUMBERS = ["12", "13", "14", "15", "16", "17"];

/** A fictional contact-sheet window built from plain boxes; decorative. */
function ContactSheet({ ink }: { ink: boolean }) {
  const pick = (live: string, print: string) => (ink ? print : live);
  const fill = (tone: Tone) =>
    ink
      ? (["drk-bg0", "drk-bg1", "drk-bg2", "drk-bg3"] as const)[tone]
      : (["bg-background", "bg-foreground/10", "bg-foreground/30", "bg-foreground/70"] as const)[tone];
  const line = pick("border-border", "drk-bd1");
  const quiet = pick("text-muted-foreground", "drk-tx2");
  const strong = pick("text-card-foreground", "drk-tx3");

  return (
    <div
      aria-hidden
      className={cn(
        "relative w-full min-w-0 overflow-hidden rounded-[calc(var(--radius)+6px)] border",
        pick("border-border bg-card shadow-[0_30px_80px_-30px_rgba(0,0,0,0.35)]", "drk-bd2"),
      )}
    >
      <div className={cn("flex h-10 items-center gap-2 border-b px-4", line, pick("bg-muted/40", "drk-bg1"))}>
        {[0, 1, 2].map((i) => (
          <span key={i} className={cn("size-2.5 rounded-full", pick("bg-foreground/15", "drk-bg2"))} />
        ))}
        <span className={cn("ml-3 truncate font-mono text-[11px] leading-4", quiet)}>roll 07 / contact sheet</span>
        <span className={cn("ml-auto shrink-0 font-mono text-[11px] leading-4", quiet)}>36 exp</span>
      </div>
      <div className="grid grid-cols-3 gap-x-3 gap-y-4 p-4">
        {SCENES.map((scene, i) => (
          <div key={FRAME_NUMBERS[i]} className="min-w-0">
            <div
              className={cn(
                "relative aspect-[4/3] overflow-hidden rounded-[3px]",
                fill(scene.base),
                scene.keeper && pick("ring-2 ring-primary ring-offset-2 ring-offset-card", "drk-keep"),
              )}
            >
              {scene.shapes.map((shape, k) => (
                <span key={k} className={cn("absolute", shape.round && "rounded-full", fill(shape.tone))} style={shape.style} />
              ))}
            </div>
            <div className={cn("mt-1.5 flex items-center justify-between font-mono text-[10px] leading-3", quiet)}>
              <span>{FRAME_NUMBERS[i]}</span>
              {scene.keeper ? <span className={strong}>keep</span> : null}
            </div>
          </div>
        ))}
      </div>
      <div className={cn("flex items-end gap-4 border-t px-4 py-3", line)}>
        <div className="hidden h-12 min-w-0 flex-1 items-end gap-[3px] sm:flex">
          {HISTOGRAM.map((h, i) => (
            <span key={i} className={cn("min-w-0 flex-1 rounded-t-[2px]", pick("bg-foreground/25", "drk-bg2"))} style={{ height: `${h}%` }} />
          ))}
        </div>
        <svg viewBox="0 0 64 48" className={cn("h-12 w-16 shrink-0", strong)} fill="none">
          <path d="M0 16H64M0 32H64M21 0V48M43 0V48" stroke="currentColor" strokeOpacity={0.2} strokeWidth={1} />
          <path d="M0 47C14 46 20 38 28 26S44 3 64 1" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
        </svg>
        <div className="ml-auto flex shrink-0 flex-col items-end gap-1">
          <span className={cn("font-mono text-[10px] leading-3", quiet)}>12 s · f/8 · grade 2</span>
          <span className={cn("rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-4", pick("border-border", "drk-bd2"), strong)}>
            Print 8×10
          </span>
        </div>
      </div>
    </div>
  );
}

export default DarkroomHero;

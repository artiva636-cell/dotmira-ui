"use client";
/**
 * Fridge Poetry Hero (Dotmira catalog)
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
export type FridgePoetryAction = {
  /** Visible text of the link. */
  label: string;
  /** Link target. */
  href: string;
};

/**
 * One wording of the headline. A string is split into words at spaces; an array gives the words as they are (for
 * languages written without spaces, such as Chinese or Japanese).
 */
export type FridgePoetryPhrase = string | string[];

export type FridgePoetryHeroProps = {
  /** Small badge above the board. Default: "Copy studio · words that rearrange". */
  eyebrow?: string;
  /**
   * The real h1 of the section (visually hidden: the magnets show it). Default: the first wording, words joined by a
   * space.
   */
  heading?: string;
  /**
   * Wordings of the same message, shown in turn. Words shared by two wordings are the same magnets: they travel to
   * their new places instead of disappearing. Words are matched without regard to case; a word used twice in one
   * wording gets two magnets. Words a wording does not use wait at their spots along the edges of the board.
   */
  phrasings?: FridgePoetryPhrase[];
  /** Extra magnets that always wait along the edges (suffixes, signs, spare words); the visitor can drag them in. */
  spareWords?: string[];
  /** Words printed on accent magnets (theme primary colour); matched without regard to case. */
  accentWords?: string[];
  /** Short line under the board; "" hides it. */
  subheading?: string;
  /** Filled main action. Default: { label: "Start writing", href: "#" }. */
  primaryAction?: FridgePoetryAction;
  /** Outlined second action. Default: { label: "See examples", href: "#" }. */
  secondaryAction?: FridgePoetryAction;
  /** Rearranges the words by itself, one wording after another. Default: true. */
  autoplay?: boolean;
  /** Seconds a wording stays before the magnets move to the next one. Default: 2.8. */
  holdSeconds?: number;
  /** Speed of the magnets, 0.25–4. Default: 1. */
  speed?: number;
  /**
   * Lets the visitor play: magnets lean and lift under the pointer, any magnet can be dragged with a mouse or a
   * finger and sticks where it is dropped (neighbours make room), a click or tap on the board brings the next
   * wording. With keyboard focus on the board: ← → pick a word, Space lifts or drops it, arrows move it, Enter brings
   * the next wording, Esc lets go. Default: true.
   */
  interactive?: boolean;
  /** Short note under the board telling what the pointer does; "" hides it. */
  hint?: string;
  /** Note shown instead of the hint while the board has keyboard focus; also its accessible description. */
  keyboardHint?: string;
  /** Text of the button that brings the next wording. Default: "Rearrange". */
  rearrangeLabel?: string;
  /** Accessible name of the board. Default: "Word magnets". */
  boardLabel?: string;
  /** Text direction of the section; "rtl" for Arabic or Hebrew wordings. Default: inherited. */
  dir?: "ltr" | "rtl" | "auto";
  /** Extra classes for the outer section. */
  className?: string;
};

const DEFAULT_PRIMARY: FridgePoetryAction = { label: "Start writing", href: "#" };
const DEFAULT_SECONDARY: FridgePoetryAction = { label: "See examples", href: "#" };
const DEFAULT_PHRASINGS: FridgePoetryPhrase[] = [
  "write words that move people",
  "move people with the right words",
  "the right words move people",
];
const DEFAULT_SPARE = ["-s", "-ing", "fresh", "ideas", "and", "!"];
const DEFAULT_ACCENT = ["move"];

/* Geometry and timing. Lengths in CSS px of the board, times in ms at speed 1. */
const PARK_SCALE = 0.72; // waiting magnets are drawn this much smaller…
const MIN_SCALE = 0.4; // …and never smaller than this when the edges are crowded
const FIRST_HOLD_MS = 1100; // the first rearrangement starts soon: the preview shows the effect at once
const RESUME_MS = 2600; // after the visitor lets go, the board waits at least this long
const LIFT_MS = 240;
const LAND_MS = 230;
const FADE_MS = 170; // reduced motion: a moved word fades out and in instead of travelling
const SLIDE_MS = 260; // neighbours making room for a dropped magnet
const DRAG_SLOP = 5; // px a press may move and still count as a click or tap
const TAP_MS = 700;
const HOVER_REACH = 130;
const KEY_STEP = 8;
const KEY_STEP_BIG = 32;
const BENDS = [0, 0.2, -0.2, 0.42, -0.42, 0.7, -0.7];
const DELAYS = [0, 160, 320, 480, 660];

const CSS = `
.dm-fp-wrap{container-type:inline-size}
.dm-fp-board{aspect-ratio:12/5;--dm-fp-size:clamp(16px,4.2cqi,46px);font-size:calc(var(--dm-fp-size) * var(--dm-fp-fit,1))}
.dm-fp-park{font-size:calc(1em * var(--dm-fp-park,${PARK_SCALE}))}
.dm-fp-board:not([data-fp-ready]) .dm-fp-mag{visibility:hidden}
.dm-fp-board[data-fp-ready] .dm-fp-ruler,.dm-fp-board[data-fp-ready] .dm-fp-park{visibility:hidden}
.dm-fp-board[data-fp-drag] , .dm-fp-board[data-fp-drag] .dm-fp-mag{cursor:grabbing}
.dm-fp-sheen{opacity:var(--dm-fp-o,0);transition:opacity .35s ease}
@container (max-width:560px){.dm-fp-board{aspect-ratio:4/5;--dm-fp-size:clamp(15px,6.6cqi,32px)}.dm-fp-handle{display:none}}
@media (prefers-reduced-motion:reduce){.dm-fp-sheen{transition:none}}
`;

/** A soft spot that follows the pointer over the door (theme foreground through a radial mask). */
const SHEEN_MASK = "radial-gradient(circle at var(--dm-fp-x,50%) var(--dm-fp-y,50%), #000 0, rgb(0 0 0 / 0.55) 70px, transparent 190px)";

/** Classes shared by the magnets and by the invisible rulers that measure their places: both must be the same size. */
const TILE =
  "inline-block whitespace-nowrap rounded-[0.12em] border px-[0.42em] pb-[0.16em] pt-[0.1em] font-serif text-[1em] font-normal leading-[1.2] tracking-normal";
const TILE_PLAIN = "border-border/80 bg-background text-foreground";
const TILE_ACCENT = "border-primary bg-primary text-primary-foreground";

type Magnet = { text: string; accent: boolean };
type Pool = { magnets: Magnet[]; phrases: number[][]; texts: string[] };

type Pose = { x: number; y: number; r: number; s: number };
type Track = {
  kind: "fly" | "slide" | "drop" | "fade";
  from: Pose;
  to: Pose;
  t0: number;
  up: number;
  travel: number;
  down: number;
  bend: number;
  peel: number;
};
type State = { x: number; y: number; r: number; s: number; lift: number; contact: number; op: number };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOut = (t: number) => 1 - (1 - t) * (1 - t) * (1 - t);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Deterministic noise in [0, 1): the same on the server and in the browser. */
function noise(a: number, b: number) {
  let h = Math.imul(a + 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  h = Math.imul(h, 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
/** Slight tilt of a magnet: straighter in the headline, more crooked at the edges. */
const phraseTilt = (i: number, p: number) => (noise(i, p + 1) - 0.5) * 4.4;
const parkTilt = (i: number) => (noise(i, 977) - 0.5) * 13;
const parkLift = (i: number) => (noise(i, 431) - 0.5) * 0.7; // em: waiting magnets are not on one straight line

function words(phrase: FridgePoetryPhrase): string[] {
  const list = typeof phrase === "string" ? phrase.split(/\s+/) : phrase;
  return list.map((w) => w.trim()).filter(Boolean);
}

/** Builds the magnets: one per distinct word (as many as its most frequent use), then the spare words. */
function buildPool(phrasings: FridgePoetryPhrase[], spare: string[], accent: string[]): Pool {
  const list = phrasings.map(words).filter((w) => w.length > 0);
  const source = list.length ? list : DEFAULT_PHRASINGS.map(words);
  const accentSet = new Set(accent.map((w) => w.toLocaleLowerCase()));
  const magnets: Magnet[] = [];
  const byKey = new Map<string, number>();
  const phrases = source.map((ws) => {
    const seen = new Map<string, number>();
    return ws.map((w) => {
      const norm = w.toLocaleLowerCase();
      const k = seen.get(norm) ?? 0;
      seen.set(norm, k + 1);
      const key = `${norm}\u0000${k}`;
      let index = byKey.get(key);
      if (index === undefined) {
        index = magnets.length;
        byKey.set(key, index);
        magnets.push({ text: w, accent: accentSet.has(norm) });
      }
      return index;
    });
  });
  for (const w of spare.map((s) => s.trim()).filter(Boolean).slice(0, 24)) {
    magnets.push({ text: w, accent: accentSet.has(w.toLocaleLowerCase()) });
  }
  const texts = source.map((ws) => ws.join(" "));
  return { magnets, phrases, texts };
}

const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

/**
 * First screen whose headline is made of word magnets on a smooth door. Every few seconds the magnets peel off
 * (their shadow grows), travel and snap into another wording of the same message: words shared by two wordings
 * move to their new places, words the next wording does not need park along the edges. The routes are planned so
 * that lifted magnets never pass through one another and no magnet lands on a word that is still there.
 *
 * The visitor plays with the board (`interactive`): magnets lean and lift under the pointer, any magnet can be
 * dragged with a mouse or a finger and sticks where it is dropped (neighbours slide aside), and a click or tap on the
 * board brings the next wording at once. With keyboard focus on the board, ← → pick a word, Space lifts or drops it,
 * the arrows move it, Enter brings the next wording and Esc lets go. A moment after the visitor stops, the board
 * goes on by itself.
 *
 * The headline is a real h1 (visually hidden: the magnets show it); a visitor's rearrangement is announced politely,
 * the automatic ones are not. Before scripts run, the first wording is laid out by CSS in exactly the places the
 * magnets take, so nothing jumps. With "reduce motion" the board keeps the first wording; dragging still works and a
 * click changes the wording with a short fade. The board sleeps off-screen and in hidden tabs. Colours come from
 * Tailwind utilities on the shadcn tokens (bg-muted, bg-background, text-foreground, bg-primary), so Tailwind CSS v3
 * and v4 themes, light and dark, both work.
 */
export function FridgePoetryHero({
  eyebrow = "Copy studio · words that rearrange",
  heading,
  phrasings = DEFAULT_PHRASINGS,
  spareWords = DEFAULT_SPARE,
  accentWords = DEFAULT_ACCENT,
  subheading = "Draft a headline, rearrange it word by word and keep the version that reads best, with the whole team on the same board.",
  primaryAction = DEFAULT_PRIMARY,
  secondaryAction = DEFAULT_SECONDARY,
  autoplay = true,
  holdSeconds = 2.8,
  speed = 1,
  interactive = true,
  hint = "Drag any word · click or tap the board to rearrange",
  keyboardHint = "← → pick a word · Space lifts or drops it · arrows move it · Enter rearranges · Esc lets go",
  rearrangeLabel = "Rearrange",
  boardLabel = "Word magnets",
  dir,
  className,
}: FridgePoetryHeroProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const headingId = `dm-fp-h-${uid}`;
  const keysId = `dm-fp-k-${uid}`;

  // Props arrive as new arrays on every render of the parent: the pool is rebuilt only when their contents change.
  const phraseKey = JSON.stringify(phrasings);
  const spareKey = JSON.stringify(spareWords);
  const accentKey = JSON.stringify(accentWords);
  const pool = React.useMemo(
    () =>
      buildPool(
        JSON.parse(phraseKey) as FridgePoetryPhrase[],
        JSON.parse(spareKey) as string[],
        JSON.parse(accentKey) as string[],
      ),
    [phraseKey, spareKey, accentKey],
  );
  const headline = heading ?? pool.texts[0] ?? "";

  const boardRef = React.useRef<HTMLDivElement>(null);
  const engineRef = React.useRef<{ rearrange: () => void; wake: () => void } | null>(null);
  const [announce, setAnnounce] = React.useState("");
  const [keys, setKeys] = React.useState(false);
  const config = React.useRef({ autoplay, holdSeconds, speed });
  useIsomorphicLayoutEffect(() => {
    config.current = { autoplay, holdSeconds, speed };
    // autoplay switched on later: start the wait for the next wording
    engineRef.current?.wake();
  }, [autoplay, holdSeconds, speed]);
  const announceRef = React.useRef(setAnnounce);
  const keysRef = React.useRef(setKeys);

  useIsomorphicLayoutEffect(() => {
    const board = boardRef.current;
    if (!board) return;
    const mags = Array.from(board.querySelectorAll<HTMLElement>("[data-fp-i]"));
    const phraseRulers = Array.from(board.querySelectorAll<HTMLElement>("[data-fp-ruler]"));
    const parkRulers = Array.from(board.querySelectorAll<HTMLElement>("[data-fp-park]"));
    const N = mags.length;
    const P = pool.phrases.length;
    if (!N || !P) return;
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let calm = reduceQuery.matches;
    board.dataset.fpCalm = calm ? "1" : "0";

    // ---- per-magnet state ------------------------------------------------------------------------------------
    const W = { w: 0, h: 0 };
    const size = mags.map(() => ({ w: 0, h: 0 }));
    const rest: Pose[] = mags.map(() => ({ x: 0, y: 0, r: 0, s: 1 }));
    const tracks: (Track | null)[] = mags.map(() => null);
    const live: State[] = mags.map(() => ({ x: 0, y: 0, r: 0, s: 1, lift: 0, contact: 0, op: 1 }));
    const hover = mags.map(() => ({ v: 0, tx: 0, ty: 0, px: 0, py: 0 }));
    const written = mags.map(() => ({ t: "", sh: "", z: "", o: "" }));
    let targets: Pose[][] = [];
    let homes: Pose[] = [];
    let cur = 0;

    // ---- timeline ---------------------------------------------------------------------------------------------
    let clock = 0;
    let last = 0;
    let raf = 0;
    // a board mounted in a hidden tab sleeps from the start (its timers still fire, its resizes are not reported)
    let running = !document.hidden;
    let onScreen = true;
    let roundEnd = -1;
    let queued = false;
    let holdTimer: ReturnType<typeof setTimeout> | undefined;
    let holdDue = 0;
    let holdLeft = -1;

    // ---- visitor ------------------------------------------------------------------------------------------------
    let pointer: { x: number; y: number } | null = null;
    let press: {
      id: number;
      i: number;
      x: number;
      y: number;
      t: number;
      moved: boolean;
      gx: number;
      gy: number;
    } | null = null;
    let held = -1; // magnet carried by a drag or by the keyboard
    let heldBy: "pointer" | "keys" | null = null;
    let heldVx = 0;
    let lastMoveT = 0;
    let lastMoveX = 0;
    let sel = -1;
    let bodySelect: { user: string; webkit: string } | null = null;

    const speedK = () => clamp(Number.isFinite(config.current.speed) ? config.current.speed : 1, 0.25, 4);
    const holdMs = () => Math.max(0.3, Number.isFinite(config.current.holdSeconds) ? config.current.holdSeconds : 2.8) * 1000;
    const isParked = (i: number) => !pool.phrases[cur].includes(i);

    // ---- measuring --------------------------------------------------------------------------------------------
    const offset = (el: HTMLElement) => {
      let x = 0;
      let y = 0;
      let n: HTMLElement | null = el;
      while (n && n !== board) {
        x += n.offsetLeft;
        y += n.offsetTop;
        n = n.offsetParent as HTMLElement | null;
      }
      return { x, y };
    };
    const overflows = (el: HTMLElement) => el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1;

    /** Reads every place from the rulers (laid out by CSS, so wrapping and right-to-left text come for free). */
    function measure() {
      W.w = board!.clientWidth;
      W.h = board!.clientHeight;
      if (!W.w || !W.h) return false;
      let fit = 1;
      let park = PARK_SCALE;
      board!.style.setProperty("--dm-fp-fit", "1");
      board!.style.setProperty("--dm-fp-park", String(park));
      for (let k = 0; k < 12; k++) {
        const over = phraseRulers.some(overflows);
        const overPark = parkRulers.some(overflows);
        if (!over && !overPark) break;
        if (over && fit > MIN_SCALE) {
          fit *= 0.92;
          board!.style.setProperty("--dm-fp-fit", fit.toFixed(4));
        } else if (overPark && park > MIN_SCALE) {
          park *= 0.9;
          board!.style.setProperty("--dm-fp-park", park.toFixed(4));
        } else break;
      }
      mags.forEach((el, i) => {
        size[i].w = el.offsetWidth;
        size[i].h = el.offsetHeight;
      });
      homes = mags.map((_, i) => ({ x: 0, y: 0, r: parkTilt(i), s: park }));
      board!.querySelectorAll<HTMLElement>("[data-fp-home]").forEach((slot) => {
        const i = Number(slot.dataset.fpHome);
        if (!(i >= 0 && i < N)) return;
        const o = offset(slot);
        const cx = o.x + slot.offsetWidth / 2;
        const cy = o.y + slot.offsetHeight / 2;
        homes[i] = { x: cx - size[i].w / 2, y: cy - size[i].h / 2, r: parkTilt(i), s: park };
      });
      targets = pool.phrases.map(() => homes.map((h) => ({ ...h })));
      phraseRulers.forEach((ruler) => {
        const p = Number(ruler.dataset.fpRuler);
        if (!targets[p]) return;
        ruler.querySelectorAll<HTMLElement>("[data-fp-m]").forEach((tile) => {
          const i = Number(tile.dataset.fpM);
          if (!(i >= 0 && i < N)) return;
          const o = offset(tile);
          targets[p][i] = { x: o.x, y: o.y, r: phraseTilt(i, p), s: 1 };
        });
      });
      return true;
    }

    // ---- drawing ----------------------------------------------------------------------------------------------
    function draw(i: number) {
      const st = live[i];
      const hv = hover[i];
      const a = Math.max(st.lift, hv.v);
      const lifted = st.s * (1 + 0.09 * a) * (1 - 0.045 * st.contact);
      const t =
        `translate3d(${(st.x + hv.px).toFixed(2)}px,${(st.y + hv.py - a * 7).toFixed(2)}px,0) ` +
        `perspective(560px) rotateX(${hv.tx.toFixed(2)}deg) rotateY(${hv.ty.toFixed(2)}deg) ` +
        `rotate(${st.r.toFixed(2)}deg) scale(${lifted.toFixed(4)})`;
      const sh =
        `0 ${(0.6 + a * 14).toFixed(1)}px ${(1.2 + a * 24).toFixed(1)}px rgb(0 0 0 / ${(0.16 + a * 0.16).toFixed(3)}),` +
        ` 0 1px 0 rgb(0 0 0 / ${(0.14 * (1 - a)).toFixed(3)})`;
      const z = i === held ? "40" : st.lift > 0.04 ? String(20 + Math.round(st.lift * 10)) : isParked(i) ? "1" : "2";
      const o = st.op >= 0.999 ? "" : st.op.toFixed(3);
      const w = written[i];
      const el = mags[i];
      if (w.t !== t) el.style.transform = w.t = t;
      if (w.sh !== sh) el.style.boxShadow = w.sh = sh;
      if (w.z !== z) el.style.zIndex = w.z = z;
      if (w.o !== o) el.style.opacity = w.o = o;
    }

    function settle(i: number, pose: Pose) {
      rest[i] = { ...pose };
      tracks[i] = null;
      Object.assign(live[i], pose, { lift: 0, contact: 0, op: 1 });
    }

    /** Pose of a magnet on its track at time `now` (written into `out`); true when the track is over. */
    function evalTrack(tr: Track, now: number, out: State): boolean {
      const k = now - tr.t0;
      const { from, to } = tr;
      out.contact = 0;
      out.op = 1;
      if (k <= 0) {
        Object.assign(out, from, { lift: 0 });
        return false;
      }
      if (tr.kind === "slide") {
        const u = easeInOut(Math.min(1, k / tr.travel));
        out.x = lerp(from.x, to.x, u);
        out.y = lerp(from.y, to.y, u);
        out.r = lerp(from.r, to.r, u);
        out.s = lerp(from.s, to.s, u);
        out.lift = 0;
        return k >= tr.travel;
      }
      if (tr.kind === "fade") {
        if (k < tr.up) {
          Object.assign(out, from, { lift: 0 });
          out.op = 1 - k / tr.up;
          return false;
        }
        Object.assign(out, to, { lift: 0 });
        out.op = Math.min(1, (k - tr.up) / tr.down);
        return k >= tr.up + tr.down;
      }
      if (tr.kind === "drop") {
        const v = Math.min(1, k / tr.down);
        Object.assign(out, to);
        out.r = lerp(from.r, to.r, easeOut(v));
        out.s = lerp(from.s, to.s, easeOut(v));
        out.lift = (1 - v * v) * Math.max(0.6, tr.peel);
        out.contact = v > 0.62 ? Math.sin((Math.PI * (v - 0.62)) / 0.38) : 0;
        return v >= 1;
      }
      // fly: peel off, travel lifted along a bent path, land with a small snap
      if (k < tr.up) {
        const e = easeOut(k / tr.up);
        Object.assign(out, from);
        out.r = from.r + tr.peel * Math.sin(Math.PI * e);
        out.lift = e;
        return false;
      }
      if (k < tr.up + tr.travel) {
        const u = easeInOut((k - tr.up) / tr.travel);
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const cx = (from.x + to.x) / 2 - dy * tr.bend;
        const cy = (from.y + to.y) / 2 + dx * tr.bend;
        const m = 1 - u;
        out.x = m * m * from.x + 2 * m * u * cx + u * u * to.x;
        out.y = m * m * from.y + 2 * m * u * cy + u * u * to.y;
        out.r = lerp(from.r, to.r, u) + tr.peel * 0.35 * Math.sin(Math.PI * u);
        out.s = lerp(from.s, to.s, u);
        out.lift = 1;
        return false;
      }
      const v = Math.min(1, (k - tr.up - tr.travel) / tr.down);
      Object.assign(out, to);
      out.lift = 1 - v * v;
      out.contact = v > 0.62 ? Math.sin((Math.PI * (v - 0.62)) / 0.38) : 0;
      return v >= 1;
    }
    const trackEnd = (tr: Track) =>
      tr.t0 + (tr.kind === "slide" ? tr.travel : tr.kind === "drop" ? tr.down : tr.kind === "fade" ? tr.up + tr.down : tr.up + tr.travel + tr.down);

    // ---- planning a rearrangement ------------------------------------------------------------------------------
    const scratchA: State = { x: 0, y: 0, r: 0, s: 1, lift: 0, contact: 0, op: 1 };
    const scratchB: State = { x: 0, y: 0, r: 0, s: 1, lift: 0, contact: 0, op: 1 };
    function overlap(i: number, a: State, j: number, b: State) {
      const aw = size[i].w * a.s * 0.46;
      const ah = size[i].h * a.s * 0.42;
      const bw = size[j].w * b.s * 0.46;
      const bh = size[j].h * b.s * 0.42;
      const ox = Math.min(a.x + size[i].w / 2 + aw, b.x + size[j].w / 2 + bw) - Math.max(a.x + size[i].w / 2 - aw, b.x + size[j].w / 2 - bw);
      const oy = Math.min(a.y + size[i].h / 2 + ah, b.y + size[j].h / 2 + bh) - Math.max(a.y + size[i].h / 2 - ah, b.y + size[j].h / 2 - bh);
      return ox > 0 && oy > 0 ? (ox * oy) / Math.max(1, Math.min(aw * ah, bw * bh) * 4) : 0;
    }
    /**
     * How much a candidate track runs into the tracks planned before it and into magnets that stay: two lifted magnets
     * must not cross, and a magnet must not land on a word that has not left yet (lifted over a resting one is fine).
     */
    function collisions(i: number, tr: Track, planned: { i: number; tr: Track }[], still: number[], start: number, end: number) {
      let cost = 0;
      for (let t = start; t <= end; t += 45) {
        evalTrack(tr, t, scratchA);
        const upA = scratchA.lift > 0.35;
        for (const o of planned) {
          evalTrack(o.tr, t, scratchB);
          if (upA === scratchB.lift > 0.35) cost += overlap(i, scratchA, o.i, scratchB);
        }
        if (!upA) {
          for (const j of still) {
            Object.assign(scratchB, rest[j], { lift: 0 });
            cost += overlap(i, scratchA, j, scratchB);
          }
        }
      }
      return cost;
    }

    /**
     * The places are known. A board that had no size when it mounted (a collapsed frame, a frame whose size has not
     * arrived yet) has none until it is measured: it is measured now, else false — nothing to plan against yet.
     */
    function placed() {
      if (targets.length === P) return true;
      if (!measure() || targets.length !== P) return false;
      snapAll();
      return true;
    }

    function startRound(p: number, byVisitor: boolean) {
      if (!placed() || !targets[p]) {
        // try again after the usual wait (the resize observer measures as soon as the board gets a size)
        queued = false;
        scheduleHold(holdMs());
        return;
      }
      clearHold();
      queued = false;
      const k = speedK();
      const prev = cur;
      cur = p;
      if (byVisitor) announceRef.current(pool.texts[p] ?? "");
      const moves: { i: number; from: Pose; to: Pose }[] = [];
      const still: number[] = [];
      for (let i = 0; i < N; i++) {
        if (i === held) continue;
        if (tracks[i]) {
          evalTrack(tracks[i]!, clock, live[i]);
          rest[i] = { x: live[i].x, y: live[i].y, r: live[i].r, s: live[i].s };
          tracks[i] = null;
        }
        const to = targets[p][i];
        const from = rest[i];
        if (Math.hypot(to.x - from.x, to.y - from.y) < 1.5 && Math.abs(to.r - from.r) < 0.6 && Math.abs(to.s - from.s) < 0.02) {
          settle(i, to);
          still.push(i);
        } else moves.push({ i, from: { ...from }, to: { ...to } });
      }
      if (prev === p && !moves.length) {
        // a single wording: the words hop in place so a click still answers
        pool.phrases[p].forEach((i, n) => {
          if (i === held) return;
          tracks[i] = calm
            ? null
            : { kind: "drop", from: rest[i], to: rest[i], t0: clock + n * 50, up: 0, travel: 0, down: 420 / k, bend: 0, peel: 0.8 };
        });
      } else if (calm) {
        for (const m of moves) tracks[m.i] = { kind: "fade", from: m.from, to: m.to, t0: clock, up: FADE_MS, down: FADE_MS, travel: 0, bend: 0, peel: 0 };
      } else {
        const phrase = pool.phrases[p];
        const leaving = moves.filter((m) => !phrase.includes(m.i));
        const coming = moves
          .filter((m) => phrase.includes(m.i))
          .sort((a, b) => phrase.indexOf(a.i) - phrase.indexOf(b.i));
        // every mover first gets a plain track (straight, no extra wait); then each in turn picks the bend and the
        // wait that run into the others least, against the latest choices of all the others
        const order = [...leaving.map((m, n) => ({ m, base: n * 70 })), ...coming.map((m, n) => ({ m, base: 140 + n * 95 }))];
        const make = (m: { i: number; from: Pose; to: Pose }, base: number, extra: number, bend: number): Track => {
          const dist = Math.hypot(m.to.x - m.from.x, m.to.y - m.from.y);
          const travel = clamp(380 + dist * 0.85, 460, 1250) / k;
          const peel = (noise(m.i, p + 31) < 0.5 ? -1 : 1) * (4 + noise(m.i, p + 57) * 4);
          return { kind: "fly", from: m.from, to: m.to, t0: clock + (base + extra) / k, up: LIFT_MS / k, travel, down: LAND_MS / k, bend, peel };
        };
        const planned = order.map(({ m, base }) => ({ i: m.i, tr: make(m, base, 0, 0) }));
        for (let n = 0; n < order.length; n++) {
          const { m, base } = order[n];
          const others = planned.filter((_, j) => j !== n);
          let best = planned[n].tr;
          let bestCost = Infinity;
          for (const extra of DELAYS) {
            for (const bend of BENDS) {
              const tr = make(m, base, extra, bend);
              const end = Math.max(trackEnd(tr), ...others.map((o) => trackEnd(o.tr)));
              const cost = collisions(m.i, tr, others, still, clock, end) + Math.abs(bend) * 0.06 + extra * 0.0005;
              if (cost < bestCost) {
                bestCost = cost;
                best = tr;
              }
              if (cost < 0.01 && bend === 0) break;
            }
            if (bestCost < 0.05) break;
          }
          planned[n].tr = best;
        }
        for (const o of planned) tracks[o.i] = o.tr;
      }
      for (let i = 0; i < N; i++) if (tracks[i]) rest[i] = { ...tracks[i]!.to };
      roundEnd = Math.max(clock, ...tracks.map((t) => (t ? trackEnd(t) : clock)));
      wake();
    }

    function endRound() {
      roundEnd = -1;
      if (queued) {
        queued = false;
        startRound((cur + 1) % P, true);
        return;
      }
      if (held < 0) scheduleHold(holdMs());
    }

    function rearrange() {
      if (held >= 0 && heldBy === "pointer") return;
      if (held >= 0) drop();
      if (roundEnd >= 0) {
        queued = true;
        return;
      }
      startRound((cur + 1) % P, true);
    }

    // ---- hold timer (real time; paused off-screen) -------------------------------------------------------------
    function clearHold() {
      if (holdTimer !== undefined) clearTimeout(holdTimer);
      holdTimer = undefined;
      holdLeft = -1;
    }
    function scheduleHold(ms: number) {
      clearHold();
      if (calm || !config.current.autoplay || P < 2) return;
      if (!running) {
        holdLeft = ms;
        return;
      }
      holdDue = performance.now() + ms;
      holdTimer = setTimeout(onHold, ms);
    }
    function onHold() {
      holdTimer = undefined;
      if (held >= 0 || press) {
        scheduleHold(800);
        return;
      }
      startRound((cur + 1) % P, false);
    }

    // ---- frame loop -------------------------------------------------------------------------------------------
    function wake() {
      if (raf || !running) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
    function frame(now: number) {
      raf = 0;
      const dt = Math.min(64, Math.max(0, now - last));
      last = now;
      clock += dt;
      let busy = false;
      const ease = 1 - Math.exp(-dt / 85);
      for (let i = 0; i < N; i++) {
        const st = live[i];
        if (i === held) {
          st.lift += (1 - st.lift) * (calm ? 1 : 1 - Math.exp(-dt / 60));
          st.s += (1 - st.s) * (calm ? 1 : 1 - Math.exp(-dt / 90));
          const swing = calm ? 0 : clamp(heldVx * 22, -12, 12);
          st.r += (swing - st.r) * (1 - Math.exp(-dt / 110));
          heldVx *= Math.exp(-dt / 120);
          st.contact = 0;
          st.op = 1;
          if (1 - st.lift > 0.002 || 1 - st.s > 0.002 || Math.abs(swing - st.r) > 0.05 || Math.abs(heldVx) > 0.002) busy = true;
        } else if (tracks[i]) {
          if (evalTrack(tracks[i]!, clock, st)) settle(i, tracks[i]!.to);
          else busy = true;
        }
        // the pointer: nearby magnets lean towards it, the one under it tilts and lifts a little
        const hv = hover[i];
        let tv = 0;
        let ttx = 0;
        let tty = 0;
        let tpx = 0;
        let tpy = 0;
        if (pointer && interactive && i !== held && !(press && press.moved)) {
          const hw = (size[i].w * st.s) / 2;
          const hh = (size[i].h * st.s) / 2;
          const dx = pointer.x - (st.x + size[i].w / 2);
          const dy = pointer.y - (st.y + size[i].h / 2);
          const ex = Math.max(Math.abs(dx) - hw, 0);
          const ey = Math.max(Math.abs(dy) - hh, 0);
          const d = Math.hypot(ex, ey);
          if (d === 0) {
            tv = 1;
            if (!calm) {
              tty = clamp(dx / hw, -1, 1) * 14;
              ttx = -clamp(dy / hh, -1, 1) * 18;
            }
          } else if (d < HOVER_REACH) {
            const f = 1 - d / HOVER_REACH;
            tv = f * 0.45;
            if (!calm) {
              const len = Math.hypot(dx, dy) || 1;
              tpx = (dx / len) * 15 * f;
              tpy = (dy / len) * 15 * f;
            }
          }
        }
        if (press && !press.moved && press.i === i) tv = 1;
        hv.v += (tv - hv.v) * ease;
        hv.tx += (ttx - hv.tx) * ease;
        hv.ty += (tty - hv.ty) * ease;
        hv.px += (tpx - hv.px) * ease;
        hv.py += (tpy - hv.py) * ease;
        if (Math.abs(tv - hv.v) > 0.003 || Math.abs(ttx - hv.tx) > 0.05 || Math.abs(tty - hv.ty) > 0.05 || Math.abs(tpx - hv.px) > 0.05 || Math.abs(tpy - hv.py) > 0.05) busy = true;
        draw(i);
      }
      if (roundEnd >= 0 && clock >= roundEnd && !tracks.some(Boolean)) endRound();
      if (busy || roundEnd >= 0) raf = requestAnimationFrame(frame);
    }

    // ---- visitor: pointer ---------------------------------------------------------------------------------------
    const local = (e: PointerEvent) => {
      const rect = board!.getBoundingClientRect();
      const sx = rect.width / (board!.offsetWidth || rect.width || 1) || 1;
      const sy = rect.height / (board!.offsetHeight || rect.height || 1) || 1;
      return { x: (e.clientX - rect.left) / sx, y: (e.clientY - rect.top) / sy };
    };
    function lockSelection(on: boolean) {
      const s = document.body.style as CSSStyleDeclaration & { webkitUserSelect?: string };
      if (on && !bodySelect) {
        bodySelect = { user: s.userSelect, webkit: s.webkitUserSelect ?? "" };
        s.userSelect = "none";
        s.webkitUserSelect = "none";
      } else if (!on && bodySelect) {
        s.userSelect = bodySelect.user;
        s.webkitUserSelect = bodySelect.webkit;
        bodySelect = null;
      }
    }
    function pickUp(i: number, by: "pointer" | "keys") {
      if (tracks[i]) {
        evalTrack(tracks[i]!, clock, live[i]);
        tracks[i] = null;
      }
      held = i;
      heldBy = by;
      heldVx = 0;
      clearHold();
      if (by === "pointer") board!.dataset.fpDrag = "1";
      wake();
    }
    function moveHeld(cx: number, cy: number) {
      const st = live[held];
      const w = size[held].w;
      const h = size[held].h;
      const hw = (w * Math.max(st.s, 0.4)) / 2;
      const hh = (h * Math.max(st.s, 0.4)) / 2;
      st.x = clamp(cx, hw, W.w - hw) - w / 2;
      st.y = clamp(cy, hh, W.h - hh) - h / 2;
    }
    /** Lets go of the carried magnet: it snaps to the door where it is; magnets under it slide aside. */
    function drop() {
      if (held < 0) return;
      const i = held;
      const st = live[i];
      const to: Pose = { x: st.x, y: st.y, r: (noise(i, Math.round(st.x)) - 0.5) * 5, s: 1 };
      const from: Pose = { x: st.x, y: st.y, r: st.r, s: st.s };
      held = -1;
      heldBy = null;
      delete board!.dataset.fpDrag;
      rest[i] = to;
      tracks[i] = calm ? null : { kind: "drop", from, to, t0: clock, up: 0, travel: 0, down: LAND_MS * 1.2, bend: 0, peel: st.lift };
      if (calm) settle(i, to);
      makeRoom(i);
      if (roundEnd < 0) scheduleHold(Math.max(holdMs(), RESUME_MS));
      wake();
    }
    function makeRoom(first: number) {
      const box = (i: number) => {
        const p = rest[i];
        const w = size[i].w * p.s;
        const h = size[i].h * p.s;
        return { l: p.x + (size[i].w - w) / 2, t: p.y + (size[i].h - h) / 2, w, h };
      };
      const pushed = new Set<number>([first]);
      let wave = [first];
      for (let pass = 0; pass < 3 && wave.length; pass++) {
        const next: number[] = [];
        for (const a of wave) {
          const A = box(a);
          for (let j = 0; j < N; j++) {
            if (pushed.has(j) || j === held || (tracks[j] && tracks[j]!.kind === "fly")) continue;
            const B = box(j);
            const ox = Math.min(A.l + A.w, B.l + B.w) - Math.max(A.l, B.l);
            const oy = Math.min(A.t + A.h, B.t + B.h) - Math.max(A.t, B.t);
            if (ox <= 2 || oy <= 2) continue;
            // the smallest push that keeps the magnet on the door (4 px from the edge), else the smallest one
            const gap = 4;
            const from = { ...rest[j] };
            const vw = B.w;
            const vh = B.h;
            const padX = (size[j].w - vw) / 2; // the pose is the unscaled box; the visible one is centred in it
            const padY = (size[j].h - vh) / 2;
            const options = [
              { dx: A.l - (B.l + vw) - gap, dy: 0 },
              { dx: A.l + A.w - B.l + gap, dy: 0 },
              { dx: 0, dy: A.t - (B.t + vh) - gap },
              { dx: 0, dy: A.t + A.h - B.t + gap },
            ].sort((a, b) => Math.abs(a.dx + a.dy) - Math.abs(b.dx + b.dy));
            const fits = (o: { dx: number; dy: number }) =>
              B.l + o.dx >= 4 && B.l + o.dx + vw <= W.w - 4 && B.t + o.dy >= 4 && B.t + o.dy + vh <= W.h - 4;
            const pick = options.find(fits) ?? options[0];
            const to = { ...from };
            to.x = clamp(from.x + pick.dx, 4 - padX, W.w - 4 - vw - padX);
            to.y = clamp(from.y + pick.dy, 4 - padY, W.h - 4 - vh - padY);
            rest[j] = to;
            if (calm) settle(j, to);
            else tracks[j] = { kind: "slide", from, to, t0: clock, up: 0, travel: SLIDE_MS / speedK(), down: 0, bend: 0, peel: 0 };
            pushed.add(j);
            next.push(j);
          }
        }
        wave = next;
      }
    }

    function onPointerDown(e: PointerEvent) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (press || held >= 0) return;
      const at = local(e);
      const target = (e.target as Element | null)?.closest?.("[data-fp-i]") as HTMLElement | null;
      const n = target ? Number(target.dataset.fpI) : -1;
      const i = Number.isInteger(n) && n >= 0 && n < N ? n : -1;
      let gx = 0;
      let gy = 0;
      if (i >= 0) {
        const st = live[i];
        gx = (at.x - (st.x + size[i].w / 2)) / st.s;
        gy = (at.y - (st.y + size[i].h / 2)) / st.s;
        e.preventDefault();
        try {
          board!.setPointerCapture(e.pointerId);
        } catch {
          /* the pointer may already be gone */
        }
      }
      press = { id: e.pointerId, i, x: at.x, y: at.y, t: performance.now(), moved: false, gx, gy };
      pointer = e.pointerType === "touch" ? null : at;
      wake();
    }
    function onPointerMove(e: PointerEvent) {
      const at = local(e);
      if (e.pointerType !== "touch") pointer = at;
      updateSheen(at);
      if (press && press.id === e.pointerId) {
        if (!press.moved && Math.hypot(at.x - press.x, at.y - press.y) > DRAG_SLOP) {
          press.moved = true;
          if (press.i >= 0) {
            lockSelection(true);
            pickUp(press.i, "pointer");
            lastMoveT = performance.now();
            lastMoveX = at.x;
          }
        }
        if (press.moved && held >= 0 && heldBy === "pointer") {
          const now = performance.now();
          const dtm = Math.max(8, now - lastMoveT);
          heldVx = heldVx * 0.5 + ((at.x - lastMoveX) / dtm) * 0.5;
          lastMoveT = now;
          lastMoveX = at.x;
          const s = live[held].s;
          moveHeld(at.x - press.gx * s, at.y - press.gy * s);
        }
      }
      wake();
    }
    function finishPress(e: PointerEvent, cancelled: boolean) {
      if (!press || press.id !== e.pointerId) return;
      const p = press;
      press = null;
      try {
        if (board!.hasPointerCapture(e.pointerId)) board!.releasePointerCapture(e.pointerId);
      } catch {
        /* nothing to release */
      }
      if (held >= 0 && heldBy === "pointer") drop();
      lockSelection(false);
      if (!cancelled && !p.moved && performance.now() - p.t < TAP_MS) rearrange();
      if (e.pointerType === "touch") pointer = null;
      wake();
    }
    const onPointerUp = (e: PointerEvent) => finishPress(e, false);
    const onPointerCancel = (e: PointerEvent) => finishPress(e, true);
    function onPointerLeave(e: PointerEvent) {
      if (press && press.id === e.pointerId) return;
      pointer = null;
      board!.style.setProperty("--dm-fp-o", "0");
      wake();
    }
    function updateSheen(at: { x: number; y: number }) {
      if (!W.w || !W.h) return;
      board!.style.setProperty("--dm-fp-x", `${((at.x / W.w) * 100).toFixed(1)}%`);
      board!.style.setProperty("--dm-fp-y", `${((at.y / W.h) * 100).toFixed(1)}%`);
      board!.style.setProperty("--dm-fp-o", "1");
    }

    // ---- visitor: keyboard --------------------------------------------------------------------------------------
    /** Magnets in reading order: rows from the top, then across (right to left on a right-to-left board). */
    function readingOrder() {
      const rtl = getComputedStyle(board!).direction === "rtl";
      const rowH = Math.max(8, ...size.map((s) => s.h)) * 0.6;
      return mags
        .map((_, i) => i)
        .sort((a, b) => {
          const ra = Math.round((rest[a].y + size[a].h / 2) / rowH);
          const rb = Math.round((rest[b].y + size[b].h / 2) / rowH);
          if (ra !== rb) return ra - rb;
          const xa = rest[a].x + size[a].w / 2;
          const xb = rest[b].x + size[b].w / 2;
          return rtl ? xb - xa : xa - xb;
        });
    }
    function select(i: number) {
      if (sel >= 0) delete mags[sel].dataset.fpSel;
      sel = i;
      if (sel >= 0) mags[sel].dataset.fpSel = "1";
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.target !== board) return;
      const key = e.key;
      const arrows = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
      if (arrows.includes(key)) {
        e.preventDefault();
        keysRef.current(true);
        if (held >= 0 && heldBy === "keys") {
          const step = e.shiftKey ? KEY_STEP_BIG : KEY_STEP;
          const st = live[held];
          const cx = st.x + size[held].w / 2;
          const cy = st.y + size[held].h / 2;
          const dxKey = key === "ArrowLeft" ? -1 : key === "ArrowRight" ? 1 : 0;
          if (dxKey) heldVx = dxKey * 0.35;
          moveHeld(cx + dxKey * step, cy + (key === "ArrowUp" ? -step : key === "ArrowDown" ? step : 0));
          wake();
          return;
        }
        const order = readingOrder();
        const at = order.indexOf(sel);
        const back = key === "ArrowLeft" || key === "ArrowUp";
        const rtl = getComputedStyle(board!).direction === "rtl";
        const dirStep = (key === "ArrowLeft" || key === "ArrowRight") && rtl ? (back ? 1 : -1) : back ? -1 : 1;
        select(order[at < 0 ? 0 : (at + dirStep + order.length) % order.length]);
        return;
      }
      if (key === " " || key === "Spacebar") {
        e.preventDefault();
        keysRef.current(true);
        if (held >= 0 && heldBy === "keys") drop();
        else if (held < 0) {
          if (sel < 0) select(pool.phrases[cur][0] ?? readingOrder()[0]);
          pickUp(sel, "keys");
        }
        return;
      }
      if (key === "Enter") {
        e.preventDefault();
        keysRef.current(true);
        rearrange();
        return;
      }
      if (key === "Escape") {
        if (held >= 0 && heldBy === "keys") drop();
        select(-1);
      }
    }
    function onFocus() {
      if (!board!.matches(":focus-visible")) return;
      keysRef.current(true);
      if (sel < 0) select(pool.phrases[cur][0] ?? readingOrder()[0]);
    }
    function onBlur() {
      if (held >= 0 && heldBy === "keys") drop();
      select(-1);
      keysRef.current(false);
    }

    // ---- lifecycle ----------------------------------------------------------------------------------------------
    function snapAll() {
      if (!targets[cur]) return;
      for (let i = 0; i < N; i++) {
        if (i === held) continue;
        settle(i, targets[cur][i]);
        draw(i);
      }
    }
    function remeasure() {
      const w = board!.clientWidth;
      const h = board!.clientHeight;
      if (w === W.w && h === W.h) return;
      if (!measure()) return;
      const wasRound = roundEnd >= 0;
      roundEnd = -1;
      queued = false;
      snapAll();
      if (held >= 0) {
        const st = live[held];
        moveHeld(st.x + size[held].w / 2, st.y + size[held].h / 2);
        draw(held);
      }
      if (wasRound && held < 0) scheduleHold(holdMs());
    }
    function setRunning() {
      const now = onScreen && !document.hidden;
      if (now === running) return;
      running = now;
      if (!running) {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        if (holdTimer !== undefined) {
          const left = Math.max(0, holdDue - performance.now());
          clearTimeout(holdTimer);
          holdTimer = undefined;
          holdLeft = left;
        }
      } else {
        if (holdLeft >= 0) scheduleHold(holdLeft);
        wake();
      }
    }
    function onReduce() {
      calm = reduceQuery.matches;
      board!.dataset.fpCalm = calm ? "1" : "0";
      roundEnd = -1;
      queued = false;
      snapAll();
      clearHold();
      if (!calm && held < 0) scheduleHold(holdMs());
      wake();
    }

    measure();
    snapAll();
    board.dataset.fpReady = "1";
    scheduleHold(FIRST_HOLD_MS);
    engineRef.current = {
      rearrange,
      wake: () => {
        if (held < 0 && !press && roundEnd < 0 && holdTimer === undefined && holdLeft < 0) scheduleHold(holdMs());
      },
    };

    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => remeasure());
    ro?.observe(board);
    const io =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            onScreen = entry ? entry.isIntersecting : true;
            setRunning();
          });
    io?.observe(board);
    const onVisibility = () => setRunning();
    document.addEventListener("visibilitychange", onVisibility);
    reduceQuery.addEventListener("change", onReduce);
    let alive = true;
    document.fonts?.ready
      .then(() => {
        if (!alive) return;
        W.w = 0; // fonts changed the word widths: measure again
        remeasure();
      })
      .catch(() => {});
    if (interactive) {
      board.addEventListener("pointerdown", onPointerDown);
      board.addEventListener("pointermove", onPointerMove);
      board.addEventListener("pointerup", onPointerUp);
      board.addEventListener("pointercancel", onPointerCancel);
      board.addEventListener("pointerleave", onPointerLeave);
      board.addEventListener("keydown", onKeyDown);
      board.addEventListener("focus", onFocus);
      board.addEventListener("blur", onBlur);
    }

    return () => {
      alive = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      clearHold();
      lockSelection(false);
      ro?.disconnect();
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      reduceQuery.removeEventListener("change", onReduce);
      board.removeEventListener("pointerdown", onPointerDown);
      board.removeEventListener("pointermove", onPointerMove);
      board.removeEventListener("pointerup", onPointerUp);
      board.removeEventListener("pointercancel", onPointerCancel);
      board.removeEventListener("pointerleave", onPointerLeave);
      board.removeEventListener("keydown", onKeyDown);
      board.removeEventListener("focus", onFocus);
      board.removeEventListener("blur", onBlur);
      delete board.dataset.fpDrag;
      engineRef.current = null;
    };
  }, [pool, interactive]);

  // Waiting spots along the top and bottom edges: every magnet has one, alternately above and below.
  const top: number[] = [];
  const bottom: number[] = [];
  pool.magnets.forEach((_, i) => (i % 2 === 0 ? top : bottom).push(i));
  // shuffled (the same on the server and in the browser), so the gaps of the words in use are spread out
  const shuffle = (list: number[]) => list.sort((a, b) => noise(a, 313) - noise(b, 313));
  shuffle(top);
  shuffle(bottom);
  const firstPhrase = pool.phrases[0] ?? [];
  const tileClass = (i: number) => cn(TILE, pool.magnets[i]?.accent ? TILE_ACCENT : TILE_PLAIN);
  const parkStrip = (list: number[], where: "top" | "bottom") => (
    <div
      data-fp-park={where}
      className={cn(
        "dm-fp-park absolute inset-x-[6%] flex h-[21%] flex-wrap content-center items-center justify-evenly gap-x-[0.7em] gap-y-[0.3em]",
        where === "top" ? "top-[3%]" : "bottom-[3%]",
      )}
    >
      {list.map((i) => (
        <span
          key={i}
          data-fp-home={i}
          className={tileClass(i)}
          style={{
            transform: `rotate(${parkTilt(i).toFixed(2)}deg)`,
            marginTop: `${parkLift(i).toFixed(2)}em`,
            visibility: firstPhrase.includes(i) ? "hidden" : undefined,
          }}
        >
          {pool.magnets[i].text}
        </span>
      ))}
    </div>
  );

  return (
    <section
      dir={dir}
      aria-labelledby={headingId}
      className={cn(
        "relative isolate flex min-h-full w-full flex-col justify-center overflow-hidden bg-background font-sans text-foreground",
        className,
      )}
    >
      <style>{CSS}</style>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[-25%] -z-10 h-[60%] w-[80%] -translate-x-1/2 rounded-full bg-primary/[0.05] blur-3xl"
      />
      <div className="mx-auto flex w-full max-w-5xl flex-col items-center px-4 py-8 text-center sm:px-8">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background/70 px-3 py-1 font-mono text-xs leading-5 text-muted-foreground">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
          {eyebrow}
        </span>
        <h1 id={headingId} className="sr-only">
          {headline}
        </h1>

        <div className="dm-fp-wrap mt-4 w-full max-w-[58rem]">
          <div
            ref={boardRef}
            role="group"
            aria-label={boardLabel}
            aria-describedby={interactive ? keysId : undefined}
            tabIndex={interactive ? 0 : undefined}
            className={cn(
              "dm-fp-board relative w-full select-none overflow-hidden rounded-[calc(var(--radius)+10px)] border border-border bg-muted outline-none [-webkit-tap-highlight-color:transparent]",
              "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              interactive && "cursor-pointer touch-pan-y",
            )}
          >
            {/* enamel: a soft vertical sheen and a highlight that follows the pointer */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgb(255_255_255/0.10),transparent_38%,transparent_70%,rgb(0_0_0/0.05))]"
            />
            <div
              aria-hidden="true"
              className="dm-fp-sheen pointer-events-none absolute inset-0 bg-foreground/[0.13]"
              style={{ WebkitMaskImage: SHEEN_MASK, maskImage: SHEEN_MASK }}
            />
            {/* the door handle */}
            <div
              aria-hidden="true"
              className="dm-fp-handle pointer-events-none absolute end-[1.6%] top-1/2 h-[46%] w-[7px] -translate-y-1/2 rounded-full border border-border bg-background/70 shadow-sm"
            />

            {/* rulers: CSS lays out every wording and the waiting spots; the magnets take these places */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              {parkStrip(top, "top")}
              {parkStrip(bottom, "bottom")}
              {pool.phrases.map((phrase, p) => (
                <div
                  key={p}
                  data-fp-ruler={p}
                  className="dm-fp-ruler absolute inset-x-[7%] bottom-[26%] top-[26%] flex flex-wrap content-center items-center justify-center gap-x-[0.36em] gap-y-[0.3em]"
                  style={p === 0 ? undefined : { visibility: "hidden" }}
                >
                  {phrase.map((i, n) => (
                    <span
                      key={`${i}-${n}`}
                      data-fp-m={i}
                      className={tileClass(i)}
                      style={{ transform: `rotate(${phraseTilt(i, p).toFixed(2)}deg)` }}
                    >
                      {pool.magnets[i].text}
                    </span>
                  ))}
                </div>
              ))}
            </div>

            {/* the magnets */}
            <div aria-hidden="true" className="absolute inset-0">
              {pool.magnets.map((m, i) => (
                <span
                  key={`${i}-${m.text}`}
                  data-fp-i={i}
                  className={cn(
                    tileClass(i),
                    "dm-fp-mag absolute left-0 top-0 origin-center will-change-transform",
                    "data-[fp-sel]:outline data-[fp-sel]:outline-2 data-[fp-sel]:outline-offset-2 data-[fp-sel]:outline-ring",
                    interactive && "cursor-grab touch-none",
                  )}
                >
                  {m.text}
                </span>
              ))}
            </div>
          </div>

          {interactive ? (
            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 sm:justify-between">
              {hint || keys ? (
                <p aria-hidden="true" className="font-mono text-[11px] uppercase leading-4 tracking-[0.1em] text-muted-foreground sm:text-xs">
                  {keys ? keyboardHint : hint}
                </p>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => engineRef.current?.rearrange()}
                className="inline-flex h-8 items-center rounded-full border border-border bg-background px-3 text-xs font-medium text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                {rearrangeLabel}
              </button>
              <span id={keysId} className="sr-only">
                {keyboardHint}
              </span>
            </div>
          ) : null}
        </div>

        {subheading ? (
          <p className="mt-5 max-w-[42rem] text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">{subheading}</p>
        ) : null}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <a
            href={primaryAction.href}
            className="inline-flex h-11 items-center justify-center rounded-[var(--radius)] bg-primary px-5 text-[15px] font-medium text-primary-foreground outline-none transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {primaryAction.label}
          </a>
          <a
            href={secondaryAction.href}
            className="inline-flex h-11 items-center justify-center rounded-[var(--radius)] border border-border bg-background px-5 text-[15px] font-medium text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {secondaryAction.label}
          </a>
        </div>
        <span className="sr-only" aria-live="polite">
          {announce}
        </span>
      </div>
    </section>
  );
}

export default FridgePoetryHero;

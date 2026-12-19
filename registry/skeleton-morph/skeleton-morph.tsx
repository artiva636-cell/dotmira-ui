"use client";
/**
 * Skeleton Morph Transition (Dotmira catalog)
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

/**
 * Props of {@link SkeletonMorph}.
 */
export type SkeletonMorphProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  /**
   * Identity of the view on screen: a route path, a tab id, a step. Every change plays the transition: the blocks of
   * the old view turn into loading skeletons, the skeletons rebuild themselves into the layout of the new view, and
   * the new content appears inside them. Required.
   */
  transitionKey: string | number;
  /** The current view. Mark its blocks with `data-skeleton` (see {@link SkeletonMorph}). */
  children?: React.ReactNode;
  /** Milliseconds the skeletons take to travel from the old layout to the new one. Default `520`. */
  duration?: number;
  /** Milliseconds the old content takes to fade while its skeletons appear. Default `200`. */
  fade?: number;
  /** Milliseconds the skeletons take to dissolve into the new content. Default `280`. */
  reveal?: number;
  /** Delay in milliseconds between neighbouring blocks (in document order); the whole wave is capped at 8 steps. Default `14`. */
  stagger?: number;
  /** CSS easing of the travel. Default `"cubic-bezier(0.65, 0, 0.35, 1)"`. */
  easing?: string;
  /**
   * Longest wait in milliseconds for the new view to show its first marked block (a page that is still loading).
   * After it the skeletons rebuild into whatever is there. Default `300`.
   */
  maxWait?: number;
  /** Most blocks measured per view; blocks far outside the viewport are skipped. Default `40`. */
  maxBlocks?: number;
  /** CSS selector of the blocks that become skeletons. Default `"[data-skeleton]"`. */
  selector?: string;
  /** A light band sweeps across the skeletons while they are on screen. Default `true`. */
  shimmer?: boolean;
  /**
   * `"user"` follows the visitor's "reduce motion" setting, `"always"` forces the calm version, `"never"` ignores the
   * setting. The calm version does not move anything: the old content fades, the skeletons of the new view appear
   * in place and fade into it. Default `"user"`.
   */
  reducedMotion?: "user" | "always" | "never";
  /** Ease the wrapper between the old and the new height while the skeletons travel. Default `true`. */
  animateHeight?: boolean;
  /** Called with the new key once the new content is in place (still hidden under the skeletons). */
  onSwap?: (key: string | number) => void;
  /** Called with the key once the transition has finished. */
  onComplete?: (key: string | number) => void;
  /**
   * Extra classes for every skeleton. The skeleton is painted with its text colour, so `"text-primary/20"` recolours
   * the fill and the text lines at once. Default: `text-foreground/15`, rounded like the block it stands for.
   */
  skeletonClassName?: string;
};

type Key = string | number;

/** One skeleton's geometry, in CSS pixels relative to the wrapper. */
type Shape = {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Corner radius. */
  r: number;
  /** Line height of a text block (drawn as text lines); 0 for a solid block. */
  line: number;
  /** Text blocks: whole lines that fit the content box, and the box's padding (top, right, left), so no bar lands in it. */
  rows: number;
  padTop: number;
  padRight: number;
  padLeft: number;
  /** How many marked blocks contain this one; deeper skeletons sit on top. */
  depth: number;
  role: string;
  /** `data-skeleton-key`: pairs blocks of two views explicitly. */
  pin: string;
};

/** A live skeleton node and the values it currently shows. */
type Bone = {
  el: HTMLDivElement;
  fill: HTMLSpanElement;
  ruled: HTMLSpanElement;
  sheen: HTMLSpanElement;
  /** The endless shimmer sweep of this node, if any. */
  sweep: Animation | null;
  shape: Shape;
  /** Opacity of the node, of its solid layer and of its text-lines layer. */
  alpha: number;
  solid: number;
  lined: number;
};

type Phase = "idle" | "out" | "wait" | "morph" | "reveal";

type Settings = {
  transitionKey: Key;
  duration: number;
  fade: number;
  reveal: number;
  stagger: number;
  easing: string;
  maxWait: number;
  maxBlocks: number;
  selector: string;
  shimmer: boolean;
  calm: boolean;
  animateHeight: boolean;
  skeletonClassName: string | undefined;
  onSwap: ((key: Key) => void) | undefined;
  onComplete: ((key: Key) => void) | undefined;
};

const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";
/** Blocks read as text lines: these roles, and these tags whatever their role. */
const LINE_ROLES = new Set(["text", "title", "heading", "line", "label"]);
const TEXT_TAGS = new Set(["P", "H1", "H2", "H3", "H4", "H5", "H6", "LI", "BLOCKQUOTE", "LABEL", "FIGCAPTION", "DT", "DD"]);
/** Share of a line taken by its bar, and the offset that centres the bar in the line. */
const BAR = 0.56;
const BAR_OFFSET = (1 - BAR) / 2;
/** Text lines: a bar in the skeleton's colour, repeated every line height. */
const LINES = `linear-gradient(to bottom, currentColor 0 ${BAR * 100}%, transparent ${BAR * 100}% 100%)`;
/** The sweeping band; its colour is the page background (a lighter band on light pages, a soft glow on dark ones). */
const SHEEN =
  "linear-gradient(100deg, transparent 18%, color-mix(in srgb, currentColor var(--sm-sheen, 55%), transparent) 50%, transparent 82%)";
const SHEEN_MS = 1300;
const STAGGER_STEPS = 8;

const useLayoutSafe = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

function ms(value: number | undefined, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : fallback;
}

function px(n: number) {
  return `${Math.round(n * 100) / 100}px`;
}

/** The visitor's "reduce motion" setting, kept current. */
function useSystemCalm() {
  const [calm, setCalm] = React.useState(false);
  React.useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setCalm(media.matches);
    sync();
    if (media.addEventListener) {
      media.addEventListener("change", sync);
      return () => media.removeEventListener("change", sync);
    }
    media.addListener?.(sync);
    return () => media.removeListener?.(sync);
  }, []);
  return calm;
}

/** CSS px per screen px of the wrapper: 1, unless an ancestor is scaled or zoomed. */
function unitOf(root: HTMLElement) {
  const box = root.getBoundingClientRect();
  return root.offsetWidth > 0 && box.width > 0 ? box.width / root.offsetWidth : 1;
}

function cornerOf(value: string, w: number, h: number) {
  const n = parseFloat(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  const r = value.trim().endsWith("%") ? (n / 100) * Math.min(w, h) : n;
  return Math.min(r, w / 2, h / 2);
}

/**
 * Reads the marked blocks of `scope` as skeleton shapes, in document order. Blocks narrower than 2 px, hidden ones
 * and blocks more than a quarter of a screen outside the viewport are skipped.
 */
function readShapes(scope: HTMLElement, root: HTMLElement, selector: string, cap: number): Shape[] {
  let nodes: NodeListOf<HTMLElement>;
  try {
    nodes = scope.querySelectorAll<HTMLElement>(selector);
  } catch {
    return [];
  }
  const origin = root.getBoundingClientRect();
  const unit = unitOf(root);
  const screen = window.innerHeight || document.documentElement.clientHeight || 0;
  const shapes: Shape[] = [];
  for (const node of Array.from(nodes)) {
    if (shapes.length >= cap) break;
    const rect = node.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) continue;
    if (screen && (rect.bottom < -screen / 4 || rect.top > screen * 1.25)) continue;
    const style = getComputedStyle(node);
    if (style.visibility === "hidden") continue;
    const w = rect.width / unit;
    const h = rect.height / unit;
    const role = (node.getAttribute("data-skeleton") || "").trim().toLowerCase() || "block";
    let line = 0;
    let rows = 0;
    const edge = (side: "Top" | "Right" | "Bottom" | "Left") =>
      (parseFloat(style.getPropertyValue(`padding-${side.toLowerCase()}`)) || 0) +
      (parseFloat(style.getPropertyValue(`border-${side.toLowerCase()}-width`)) || 0);
    const pad = { top: 0, right: 0, left: 0 };
    if (LINE_ROLES.has(role) || (role === "block" && TEXT_TAGS.has(node.tagName))) {
      pad.top = edge("Top");
      pad.right = edge("Right");
      pad.left = edge("Left");
      const inner = Math.max(1, h - pad.top - edge("Bottom"));
      const size = parseFloat(style.fontSize) || 16;
      const leading = parseFloat(style.lineHeight);
      line = Math.min(inner, Number.isFinite(leading) && leading > 0 ? leading : size * 1.3);
      rows = Math.max(1, Math.round(inner / line));
    }
    let depth = 0;
    for (let up = node.parentElement; up && up !== scope; up = up.parentElement) {
      if (up.matches(selector)) depth += 1;
    }
    const corner = cornerOf(style.borderTopLeftRadius, w, h);
    shapes.push({
      x: (rect.left - origin.left) / unit - root.clientLeft,
      y: (rect.top - origin.top) / unit - root.clientTop,
      w,
      h,
      r: line ? Math.min(6, line * BAR * 0.5) : Math.max(corner, Math.min(6, w / 2, h / 2)),
      line,
      rows,
      padTop: pad.top,
      padRight: pad.right,
      padLeft: pad.left,
      depth,
      role,
      pin: node.getAttribute("data-skeleton-key") || "",
    });
  }
  return shapes;
}

/**
 * Pairs the skeletons of the old view with the blocks of the new one:
 * 1. the same `data-skeleton-key`;
 * 2. the same role (`data-skeleton` value), first with first, second with second, in document order;
 * the rest of the old ones dissolve (`gone`), the rest of the new ones grow (`born`).
 */
function pairUp(from: Shape[], to: Shape[]) {
  const usedFrom = new Set<number>();
  const usedTo = new Set<number>();
  const pairs: Array<[number, number]> = [];
  to.forEach((target, j) => {
    if (!target.pin) return;
    const i = from.findIndex((source, k) => !usedFrom.has(k) && source.pin === target.pin);
    if (i < 0) return;
    usedFrom.add(i);
    usedTo.add(j);
    pairs.push([i, j]);
  });
  const queues = new Map<string, number[]>();
  from.forEach((source, i) => {
    if (usedFrom.has(i)) return;
    const queue = queues.get(source.role);
    if (queue) queue.push(i);
    else queues.set(source.role, [i]);
  });
  to.forEach((target, j) => {
    if (usedTo.has(j)) return;
    const i = queues.get(target.role)?.shift();
    if (i === undefined) return;
    usedFrom.add(i);
    usedTo.add(j);
    pairs.push([i, j]);
  });
  pairs.sort((a, b) => a[1] - b[1]);
  const gone = from.map((_, i) => i).filter((i) => !usedFrom.has(i));
  const born = to.map((_, j) => j).filter((j) => !usedTo.has(j));
  return { pairs, gone, born };
}

/** Geometry of the text-lines layer for `shape`; `like` lends its lines when `shape` is a solid block. */
function rulesFrame(shape: Shape, like: Shape, opacity: number): Keyframe {
  const text = shape.line ? shape : like;
  return {
    top: px(text.padTop),
    left: px(text.padLeft),
    right: px(text.padRight),
    height: px(text.rows * text.line),
    backgroundSize: `100% ${px(text.line)}`,
    backgroundPosition: `0 ${px(text.line * BAR_OFFSET)}`,
    opacity,
  };
}

function boneFrame(shape: Shape, alpha: number): Keyframe {
  return {
    left: px(shape.x),
    top: px(shape.y),
    width: px(shape.w),
    height: px(shape.h),
    borderRadius: px(shape.r),
    opacity: alpha,
  };
}

/** Puts a skeleton node at `shape` with no animation. */
function place(bone: Bone, shape: Shape) {
  const s = bone.el.style;
  s.left = px(shape.x);
  s.top = px(shape.y);
  s.width = px(shape.w);
  s.height = px(shape.h);
  s.borderRadius = px(shape.r);
  s.zIndex = String(1 + shape.depth);
  s.opacity = "1";
  s.transform = "";
  bone.fill.style.opacity = shape.line ? "0" : "1";
  bone.ruled.style.opacity = shape.line ? "1" : "0";
  if (shape.line) {
    const rules = rulesFrame(shape, shape, 1);
    const r = bone.ruled.style;
    r.top = String(rules.top);
    r.left = String(rules.left);
    r.right = String(rules.right);
    r.height = String(rules.height);
    r.backgroundSize = String(rules.backgroundSize);
    r.backgroundPosition = String(rules.backgroundPosition);
  }
  bone.shape = shape;
  bone.alpha = 1;
  bone.solid = shape.line ? 0 : 1;
  bone.lined = shape.line ? 1 : 0;
}

type Wiring = {
  root: React.RefObject<HTMLDivElement | null>;
  content: React.RefObject<HTMLDivElement | null>;
  overlay: React.RefObject<HTMLDivElement | null>;
  settings: React.MutableRefObject<Settings>;
  shown: React.MutableRefObject<Key>;
  show: (key: Key) => void;
};

/**
 * The transition machine. It only touches the DOM through the refs it was given, so one instance serves the
 * component for its whole life. Phases: out (old content fades, its skeletons appear) → wait (new content is
 * committed, hidden; first frame) → morph (skeletons travel) → reveal (content shows through) → idle.
 */
function createMachine(io: Wiring) {
  let phase: Phase = "idle";
  /** Bumped by every phase change and by teardown; late callbacks compare against it. */
  let token = 0;
  let calm = false;
  let visible = true;
  let anims: Animation[] = [];
  let frame = 0;
  let timer = 0;
  let waitFrom = 0;
  let bones: Bone[] = [];
  let leaving: Bone[] = [];
  let lock: { height: string; overflow: string; pad: number } | null = null;
  let hadFocus = false;

  const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

  const setPhase = (next: Phase) => {
    phase = next;
    const root = io.root.current;
    if (!root) return;
    if (next === "idle") {
      root.removeAttribute("data-phase");
      root.removeAttribute("aria-busy");
      io.overlay.current?.removeAttribute("data-active");
    } else {
      root.setAttribute("data-phase", next);
      root.setAttribute("aria-busy", "true");
      io.overlay.current?.setAttribute("data-active", "");
    }
  };

  const halt = () => {
    for (const a of anims) a.cancel();
    anims = [];
    if (frame) cancelAnimationFrame(frame);
    if (timer) window.clearTimeout(timer);
    frame = 0;
    timer = 0;
  };

  const drop = (list: Bone[]) => {
    for (const bone of list) {
      bone.sweep?.cancel();
      bone.el.remove();
    }
  };

  const clearBones = () => {
    drop(bones);
    drop(leaving);
    bones = [];
    leaving = [];
  };

  const track = (a: Animation) => {
    anims.push(a);
    return a.finished.then(
      () => undefined,
      () => undefined,
    );
  };

  /** Runs `next` once every promise has settled, unless something newer has started meanwhile. */
  const after = (waits: Promise<unknown>[], next: () => void) => {
    const mine = token;
    Promise.all(waits).then(() => {
      if (mine === token) next();
    });
  };

  const makeBone = (shape: Shape): Bone => {
    const el = document.createElement("div");
    el.setAttribute("data-slot", "skeleton-morph-block");
    el.className = cn("absolute overflow-hidden text-foreground/15", io.settings.current.skeletonClassName);
    const fill = document.createElement("span");
    fill.className = "absolute inset-0 bg-current";
    const ruled = document.createElement("span");
    ruled.className = "absolute inset-x-0 top-0";
    ruled.style.backgroundImage = LINES;
    ruled.style.backgroundRepeat = "repeat-y";
    const sheen = document.createElement("span");
    sheen.className = "absolute inset-0 text-background [--sm-sheen:55%] dark:text-foreground dark:[--sm-sheen:12%]";
    sheen.style.backgroundImage = SHEEN;
    sheen.style.transform = "translateX(-100%)";
    el.append(fill, ruled, sheen);
    const bone: Bone = { el, fill, ruled, sheen, sweep: null, shape, alpha: 1, solid: 1, lined: 0 };
    place(bone, shape);
    io.overlay.current?.appendChild(el);
    const { shimmer } = io.settings.current;
    if (shimmer && !calm && typeof sheen.animate === "function") {
      const width = io.overlay.current?.clientWidth || 1;
      const offset = Math.min(1, Math.max(0, shape.x / width));
      // Phase follows the block's position, so one band seems to travel across the whole layout
      bone.sweep = sheen.animate([{ transform: "translateX(-100%)" }, { transform: "translateX(100%)" }], {
        duration: SHEEN_MS,
        delay: offset * SHEEN_MS * 0.5 - SHEEN_MS,
        iterations: Infinity,
        easing: "ease-in-out",
      });
      // The sweep belongs to the node, not to a phase: it keeps running through the phases and ends with the node
    }
    return bone;
  };

  const lockHeight = () => {
    const root = io.root.current;
    const content = io.content.current;
    if (lock || !root || !content) return;
    const height = root.offsetHeight;
    lock = { height: root.style.height, overflow: root.style.overflow, pad: height - content.offsetHeight };
    // clip (unlike hidden) does not turn the wrapper into a scroll container, so sticky children keep sticking
    const clip = typeof CSS !== "undefined" && CSS.supports?.("overflow", "clip");
    root.style.height = `${height}px`;
    root.style.overflow = clip ? "clip" : "hidden";
  };

  const unlockHeight = () => {
    const root = io.root.current;
    if (!lock || !root) {
      lock = null;
      return;
    }
    root.style.height = lock.height;
    root.style.overflow = lock.overflow;
    lock = null;
  };

  /** Eases the locked wrapper to the height of the new content (or snaps, when easing is off). */
  const easeHeight = (duration: number) => {
    const root = io.root.current;
    const content = io.content.current;
    if (!lock || !root || !content) return;
    const from = root.offsetHeight;
    const to = content.offsetHeight + lock.pad;
    root.style.height = `${to}px`;
    if (calm || !io.settings.current.animateHeight || Math.abs(to - from) < 2) return;
    void track(
      root.animate([{ height: `${from}px` }, { height: `${to}px` }], {
        duration,
        easing: io.settings.current.easing,
      }),
    );
  };

  const restoreFocus = () => {
    const content = io.content.current;
    if (!hadFocus || !content) return;
    hadFocus = false;
    if (content.contains(document.activeElement)) return;
    // The focused control left with the old view: hand focus to the wrapper instead of losing it to <body>
    content.tabIndex = -1;
    content.addEventListener("blur", () => content.removeAttribute("tabindex"), { once: true });
    content.focus({ preventScroll: true });
  };

  const noteFocus = () => {
    const content = io.content.current;
    hadFocus = Boolean(content && document.activeElement && content.contains(document.activeElement));
  };

  /** Ends at once: no skeletons, new content visible. Used off screen, in a hidden tab and on teardown. */
  const settle = () => {
    halt();
    token += 1;
    clearBones();
    unlockHeight();
    io.content.current?.style.removeProperty("opacity");
    const was = phase;
    setPhase("idle");
    const latest = io.settings.current.transitionKey;
    if (!Object.is(latest, io.shown.current)) {
      noteFocus();
      io.show(latest);
    } else if (was !== "idle") {
      io.settings.current.onComplete?.(io.shown.current);
    }
  };

  const canPlay = () => {
    const root = io.root.current;
    return Boolean(
      root && typeof root.animate === "function" && visible && !(typeof document !== "undefined" && document.hidden),
    );
  };

  const finish = () => {
    halt();
    token += 1;
    clearBones();
    unlockHeight();
    io.content.current?.style.removeProperty("opacity");
    setPhase("idle");
    io.settings.current.onComplete?.(io.shown.current);
    if (!Object.is(io.settings.current.transitionKey, io.shown.current)) start();
  };

  const revealPhase = () => {
    const content = io.content.current;
    const s = io.settings.current;
    halt();
    token += 1;
    setPhase("reveal");
    drop(leaving);
    leaving = [];
    const waits: Promise<unknown>[] = [];
    if (content) {
      content.style.opacity = "1";
      waits.push(
        track(
          content.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: Math.max(120, s.reveal * 0.6),
            easing: "ease-out",
            fill: "backwards",
          }),
        ),
      );
    }
    const step = calm ? 0 : s.stagger;
    bones.forEach((bone, i) => {
      waits.push(
        track(
          bone.el.animate([{ opacity: bone.alpha }, { opacity: 0 }], {
            duration: s.reveal,
            delay: Math.min(i, STAGGER_STEPS) * step,
            easing: "ease-out",
            fill: "forwards",
          }),
        ),
      );
    });
    after(waits, finish);
  };

  /** The skeletons travel from where they are to the blocks of the new view. */
  const morph = (targets: Shape[]) => {
    const s = io.settings.current;
    halt();
    token += 1;
    setPhase("morph");
    const duration = calm ? Math.min(s.fade, 160) : s.duration;
    const step = calm ? 0 : s.stagger;
    easeHeight(duration);
    const { pairs, gone, born } = pairUp(
      bones.map((b) => b.shape),
      targets,
    );
    const waits: Promise<unknown>[] = [];
    // Indexed like the targets, so the reveal wave later runs in document order
    const next: Array<Bone | undefined> = new Array(targets.length);

    for (const [i, j] of pairs) {
      const bone = bones[i];
      const from = bone.shape;
      const to = targets[j];
      const timing: KeyframeAnimationOptions = {
        duration,
        delay: Math.min(j, STAGGER_STEPS) * step,
        easing: s.easing,
        fill: "backwards",
      };
      const start = { alpha: bone.alpha, solid: bone.solid, lined: bone.lined };
      place(bone, to);
      waits.push(track(bone.el.animate([boneFrame(from, start.alpha), boneFrame(to, 1)], timing)));
      void track(bone.fill.animate([{ opacity: start.solid }, { opacity: bone.solid }], timing));
      // The lines are only reshaped when at least one end is text; between two solid blocks they stay hidden
      if (from.line || to.line) {
        void track(bone.ruled.animate([rulesFrame(from, to, start.lined), rulesFrame(to, from, bone.lined)], timing));
      }
      next[j] = bone;
    }

    for (const i of gone) {
      const bone = bones[i];
      bone.el.style.opacity = "0";
      waits.push(
        track(
          bone.el.animate(
            [
              { opacity: bone.alpha, transform: "scale(1)" },
              { opacity: 0, transform: calm ? "scale(1)" : "scale(0.82)" },
            ],
            { duration: duration * 0.6, easing: "ease-in", fill: "backwards" },
          ),
        ),
      );
      bone.alpha = 0;
      leaving.push(bone);
    }

    for (const j of born) {
      const bone = makeBone(targets[j]);
      waits.push(
        track(
          bone.el.animate(
            [
              { opacity: 0, transform: calm ? "scale(1)" : "scale(0.7)" },
              { opacity: 1, transform: "scale(1)" },
            ],
            {
              duration: calm ? duration : duration * 0.7,
              delay: calm ? 0 : duration * 0.3 + Math.min(j, STAGGER_STEPS) * step,
              easing: s.easing,
              fill: "backwards",
            },
          ),
        ),
      );
      next[j] = bone;
    }

    bones = next.filter((bone): bone is Bone => Boolean(bone));
    after(waits, () => {
      if (!calm) {
        revealPhase();
        return;
      }
      // Calm version: the placeholders of the new view rest for a moment, then the content fades in
      const mine = token;
      timer = window.setTimeout(() => {
        if (mine === token) revealPhase();
      }, 140);
    });
  };

  /** Waits for the first frame of the committed new view (longer, up to maxWait, while it has no blocks yet). */
  const awaitView = () => {
    if (frame) cancelAnimationFrame(frame);
    const mine = token;
    const tick = () => {
      frame = 0;
      if (mine !== token) return;
      const s = io.settings.current;
      // The key moved on while we waited: commit the newest view first
      if (!Object.is(s.transitionKey, io.shown.current)) {
        noteFocus();
        io.show(s.transitionKey);
        return;
      }
      const content = io.content.current;
      const root = io.root.current;
      const targets = content && root ? readShapes(content, root, s.selector, s.maxBlocks) : [];
      if (!targets.length && now() - waitFrom < s.maxWait) {
        frame = requestAnimationFrame(tick);
        return;
      }
      morph(targets);
    };
    frame = requestAnimationFrame(tick);
  };

  /** The old view is covered by its skeletons (or faded, in the calm version): commit the new one, hidden. */
  const swap = () => {
    halt();
    token += 1;
    setPhase("wait");
    lockHeight();
    const content = io.content.current;
    if (content) content.style.opacity = "0";
    waitFrom = now();
    noteFocus();
    const latest = io.settings.current.transitionKey;
    if (Object.is(latest, io.shown.current)) awaitView();
    else io.show(latest);
  };

  const fadeOut = () => {
    const content = io.content.current;
    const root = io.root.current;
    const s = io.settings.current;
    halt();
    token += 1;
    setPhase("out");
    if (!content || !root) {
      swap();
      return;
    }
    const waits: Promise<unknown>[] = [];
    const from = Number(getComputedStyle(content).opacity);
    const duration = calm ? Math.min(s.fade, 180) : s.fade;
    if (!calm && !bones.length) {
      for (const shape of readShapes(content, root, s.selector, s.maxBlocks)) {
        const bone = makeBone(shape);
        bones.push(bone);
        waits.push(
          track(bone.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration, easing: "ease-out", fill: "backwards" })),
        );
      }
    }
    content.style.opacity = "0";
    waits.push(
      track(
        content.animate([{ opacity: Number.isFinite(from) ? from : 1 }, { opacity: 0 }], {
          duration,
          easing: "ease-out",
          fill: "backwards",
        }),
      ),
    );
    after(waits, swap);
  };

  /**
   * A new key arrived while the skeletons travel or dissolve: freeze them where they are and send them to the
   * newest view from there.
   */
  const redirect = () => {
    const root = io.root.current;
    const content = io.content.current;
    if (!root || !content || calm) {
      halt();
      clearBones();
      fadeOut();
      return;
    }
    const origin = root.getBoundingClientRect();
    const unit = unitOf(root);
    const heightNow = root.offsetHeight;
    const frozen = bones.map((bone) => {
      const rect = bone.el.getBoundingClientRect();
      const look = getComputedStyle(bone.el);
      const rules = getComputedStyle(bone.ruled);
      const w = rect.width / unit;
      const h = rect.height / unit;
      const line = parseFloat(rules.backgroundSize.split(" ")[1] || "") || bone.shape.line;
      const lined = Number(rules.opacity) || 0;
      // The lines layer as it is drawn right now (it may be between two line heights)
      const text = line
        ? {
            line: lined >= 0.5 ? line : 0,
            rows: Math.max(1, Math.round((parseFloat(rules.height) || line) / line)),
            padTop: parseFloat(rules.top) || 0,
            padRight: parseFloat(rules.right) || 0,
            padLeft: parseFloat(rules.left) || 0,
          }
        : { line: 0 };
      return {
        shape: {
          ...bone.shape,
          x: (rect.left - origin.left) / unit - root.clientLeft,
          y: (rect.top - origin.top) / unit - root.clientTop,
          w,
          h,
          r: cornerOf(look.borderTopLeftRadius, w, h),
          ...text,
        },
        alpha: Number(look.opacity) || 0,
        solid: Number(getComputedStyle(bone.fill).opacity) || 0,
        lined,
      };
    });
    halt();
    drop(leaving);
    leaving = [];
    bones.forEach((bone, i) => {
      const f = frozen[i];
      place(bone, f.shape);
      bone.el.style.opacity = String(f.alpha);
      bone.fill.style.opacity = String(f.solid);
      bone.ruled.style.opacity = String(f.lined);
      bone.alpha = f.alpha;
      bone.solid = f.solid;
      bone.lined = f.lined;
    });
    root.style.height = `${heightNow}px`;
    content.style.opacity = "0";
    token += 1;
    setPhase("wait");
    waitFrom = now();
    noteFocus();
    io.show(io.settings.current.transitionKey);
  };

  /** The key differs from the view on screen. */
  function start() {
    if (phase === "out" || phase === "wait") return; // the newest key is picked up at the swap
    if (!canPlay()) {
      settle();
      return;
    }
    if (phase === "morph" || phase === "reveal") {
      redirect();
      return;
    }
    calm = io.settings.current.calm;
    fadeOut();
  }

  /** React has committed the view for `io.shown` (layout effect). */
  const committed = () => {
    restoreFocus();
    io.settings.current.onSwap?.(io.shown.current);
    if (phase === "wait") awaitView();
    else if (phase === "idle") io.settings.current.onComplete?.(io.shown.current);
  };

  const setVisible = (on: boolean) => {
    visible = on;
  };

  const onHidden = () => {
    if (document.hidden && phase !== "idle") settle();
  };

  const dispose = () => {
    halt();
    token += 1;
    clearBones();
    unlockHeight();
    phase = "idle";
  };

  return { start, committed, setVisible, onHidden, dispose };
}

/**
 * Page transition that rebuilds the layout through loading skeletons.
 *
 * When `transitionKey` changes, the content of the old view fades and each of its marked blocks turns into a grey
 * loading skeleton. The skeletons then travel to the layout of the new view, changing size, place and corner
 * radius; skeletons with no partner dissolve, missing ones grow. Finally the new content appears inside them. The
 * visitor sees the layout being rebuilt, not just a loading screen.
 *
 * **Marking blocks.** Put `data-skeleton` on the blocks that should take part, with a role as its value:
 * `<h1 data-skeleton="title">`, `<p data-skeleton="text">`, `<img data-skeleton="media">`, `<a data-skeleton="action">`.
 * Any word works as a role. It is a plain attribute, so it can stay in server components. Text blocks (roles
 * `text`, `title`, `heading`, `line`, `label`; without a role, tags such as `p`, `h1`–`h6`, `li`) are drawn as text
 * lines with the block's own line height; other blocks are solid, rounded like the block. Nested marked blocks
 * stack (a card and the image inside it).
 *
 * **Matching rules** (old view → new view), in this order:
 * 1. the same `data-skeleton-key` value (a logo, an avatar that is on both pages);
 * 2. the same role, in document order: the first `title` becomes the first `title`, the second the second;
 * 3. old skeletons left over dissolve where they are, new blocks left over grow in place.
 *
 * **Timing.** The new view is measured on its first frame after the swap; if it has no marked block yet (still
 * loading), the component waits for one up to `maxWait`. With the defaults a transition takes about 1.1 s.
 * A change that arrives mid-way sends the skeletons on from where they are. Off screen or in a hidden tab the swap
 * is instant.
 *
 * Accessibility: the skeletons are decorative (`aria-hidden`), the wrapper is `aria-busy` during the change, and
 * focus is moved only when the focused element disappeared with the old view (to the content wrapper). With
 * "reduce motion" nothing moves: the old content fades, the new skeletons appear in place and fade into the content.
 *
 * @example Plain state (tabs, steps, a dashboard switcher)
 * ```tsx
 * const [tab, setTab] = useState("overview");
 * <SkeletonMorph transitionKey={tab}>
 *   {tab === "overview" ? <Overview /> : <Reports />}
 * </SkeletonMorph>
 * // inside Overview: <h2 data-skeleton="title">…</h2> <section data-skeleton="card">…</section>
 * ```
 *
 * @example Next.js App Router. This relies on an internal Next.js module (not a public API): recheck it after
 * upgrading Next.js
 * ```tsx
 * // app/morph-transition.tsx, rendered by app/layout.tsx as
 * //   <Suspense fallback={children}><MorphTransition>{children}</MorphTransition></Suspense>
 * // (a layout, not template.tsx: a template is remounted on every navigation and would forget the old page)
 * "use client";
 * import { useContext, useState } from "react";
 * import { usePathname, useSearchParams } from "next/navigation";
 * import { LayoutRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
 *
 * // Keeps rendering the router state it was mounted with, so the old page stays put until it has become skeletons.
 * // Should the import stop working, render {children} without it: the morph still plays, it just starts from the
 * // new page's blocks appearing in place.
 * function HoldRoute({ children }: { children: React.ReactNode }) {
 *   const [held] = useState(useContext(LayoutRouterContext));
 *   return <LayoutRouterContext.Provider value={held}>{children}</LayoutRouterContext.Provider>;
 * }
 *
 * export function MorphTransition({ children }: { children: React.ReactNode }) {
 *   const path = usePathname();
 *   const search = useSearchParams().toString();
 *   const key = search ? `${path}?${search}` : path; // a query change is a new view as well
 *   return (
 *     <SkeletonMorph transitionKey={key}>
 *       <HoldRoute>{children}</HoldRoute>
 *     </SkeletonMorph>
 *   );
 * }
 * // In any page (server components too): <h1 data-skeleton="title">, <p data-skeleton="text">, …
 * ```
 *
 * @example React Router: hand the location to <Routes>, so the old route renders until it has turned into skeletons
 * ```tsx
 * const location = useLocation();
 * <SkeletonMorph transitionKey={location.pathname + location.search}>
 *   <Routes location={location}>…</Routes>
 * </SkeletonMorph>
 * ```
 */
export function SkeletonMorph({
  transitionKey,
  children,
  duration,
  fade,
  reveal,
  stagger,
  easing = EASE,
  maxWait,
  maxBlocks,
  selector = "[data-skeleton]",
  shimmer = true,
  reducedMotion = "user",
  animateHeight = true,
  onSwap,
  onComplete,
  skeletonClassName,
  className,
  ...rest
}: SkeletonMorphProps) {
  const systemCalm = useSystemCalm();
  const calm = reducedMotion === "always" || (reducedMotion === "user" && systemCalm);

  const [shownKey, setShownKey] = React.useState<Key>(transitionKey);
  const matches = Object.is(shownKey, transitionKey);

  const rootRef = React.useRef<HTMLDivElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const overlayRef = React.useRef<HTMLDivElement>(null);
  const shownRef = React.useRef<Key>(shownKey);
  // The children of the last render whose key matched: they stay on screen while they turn into skeletons
  const heldChildren = React.useRef<React.ReactNode>(children);

  const readSettings = (): Settings => ({
    transitionKey,
    duration: ms(duration, 520),
    fade: ms(fade, 200),
    reveal: ms(reveal, 280),
    stagger: ms(stagger, 14),
    easing,
    maxWait: ms(maxWait, 300),
    maxBlocks: Math.max(1, Math.round(ms(maxBlocks, 40))),
    selector,
    shimmer,
    calm,
    animateHeight,
    skeletonClassName,
    onSwap,
    onComplete,
  });
  const settings = React.useRef<Settings>(readSettings());

  const machineRef = React.useRef<ReturnType<typeof createMachine> | null>(null);
  if (!machineRef.current) {
    machineRef.current = createMachine({
      root: rootRef,
      content: contentRef,
      overlay: overlayRef,
      settings,
      shown: shownRef,
      show: setShownKey,
    });
  }
  const machine = machineRef.current;

  useLayoutSafe(() => {
    settings.current = readSettings();
    if (matches) heldChildren.current = children;
  });

  // A key that differs from the view on screen: start, or redirect, the transition
  React.useEffect(() => {
    if (!matches) machine.start();
  }, [machine, matches, transitionKey, shownKey]);

  // The new view is committed (still hidden): measure it on its first frame
  useLayoutSafe(() => {
    if (Object.is(shownRef.current, shownKey)) return;
    shownRef.current = shownKey;
    machine.committed();
  }, [machine, shownKey]);

  // Off screen, nobody watches: changes are instant. A tab that goes to the background ends a running change at once.
  React.useEffect(() => {
    const root = rootRef.current;
    document.addEventListener("visibilitychange", machine.onHidden);
    let observer: IntersectionObserver | null = null;
    if (root && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver((entries) => {
        machine.setVisible(entries.some((entry) => entry.isIntersecting));
      });
      observer.observe(root);
    }
    return () => {
      document.removeEventListener("visibilitychange", machine.onHidden);
      observer?.disconnect();
      machine.dispose();
    };
  }, [machine]);

  const view = matches ? children : heldChildren.current;

  return (
    <div ref={rootRef} data-slot="skeleton-morph" className={cn("relative isolate", className)} {...rest}>
      <div ref={contentRef} data-slot="skeleton-morph-content" className="outline-none">
        <React.Fragment key={String(shownKey)}>{view}</React.Fragment>
      </div>
      <div
        ref={overlayRef}
        aria-hidden="true"
        data-slot="skeleton-morph-overlay"
        className="pointer-events-none absolute inset-0 z-10 hidden overflow-hidden data-[active]:pointer-events-auto data-[active]:block"
      />
    </div>
  );
}

export default SkeletonMorph;

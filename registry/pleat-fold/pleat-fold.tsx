"use client";
/**
 * Pleat Fold Transition (Dotmira catalog)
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

/** Way of travel. `"forward"` pleats the old page up to the top edge, `"back"` down to the bottom edge. */
export type PleatDirection = "forward" | "back";

/** Where the visitor can grab the page to fold it by hand (only with `onPull`). */
export type PleatPullArea = "grip" | "surface";

/** Props of {@link PleatFold}. */
export type PleatFoldProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  /**
   * Identity of the view that is shown: a route path, a tab id, a step. Every change folds the old view away like an
   * accordion and unfolds the new one with the same pleats. Required.
   */
  transitionKey: string | number;
  /**
   * Direction of the next change. `"forward"`: the old page pleats up to the top edge and the new one unfolds from the
   * top down. `"back"`: everything happens from the bottom edge. Pair it with {@link usePleatDirection}. A direction
   * given to {@link PleatLink} or `usePleatFold().prepare()` wins for the change it prepares. Default `"forward"`.
   */
  direction?: PleatDirection;
  /** The current view. */
  children?: React.ReactNode;
  /** Number of horizontal pleats, 2–12. Each pleat holds one copy of the page, so keep it low on heavy pages. Default `6`. */
  pleats?: number;
  /** Milliseconds the old page takes to fold away; the new one unfolds in the same time. Default `620`. */
  duration?: number;
  /** Share of the fold (0–0.8) during which the new page already starts to unfold. Default `0.4`. */
  overlap?: number;
  /** Strength of the shade in the creases and of the shadow the folded page casts, 0–1. Default `1`. */
  shading?: number;
  /**
   * `"user"` follows the visitor's reduce-motion setting, `"always"` forces the calm version, `"never"` ignores the
   * setting. The calm version is a short cross-fade; folding by hand still works, the page only fades. Default `"user"`.
   */
  reducedMotion?: "user" | "always" | "never";
  /**
   * Lets the visitor fold the page by hand. Dragging up pleats the page towards the top, dragging down towards the
   * bottom; released past about a third (or with a flick) it calls `onPull("forward" | "back")` and you change
   * `transitionKey` (a router push is fine: the folded page waits up to 1.5 s for it). Released earlier, the page
   * opens again. Without `onPull` nothing can be dragged.
   */
  onPull?: (direction: PleatDirection) => void;
  /**
   * `"grip"`: only the small tab at the bottom edge is dragged. `"surface"`: the whole view too (not from links,
   * buttons, fields or text; on touch screens vertical swipes over it fold instead of scrolling, so use it for views
   * that fit the screen). Default `"grip"`.
   */
  pullArea?: PleatPullArea;
  /**
   * With `pullArea="surface"`, a plain click or tap on the view (not on links, buttons, fields or text) turns to the
   * next page as if it had been pulled up. Default `true`.
   */
  tapToTurn?: boolean;
  /** Shows the grip tab (with `onPull`). It is also the keyboard path: Enter / Arrow up — forward, Arrow down — back. Default `true`. */
  grip?: boolean;
  /** Visible text of the grip. Default `"Drag to fold"`. */
  gripLabel?: React.ReactNode;
  /** Accessible name of the grip. Default: "Fold the page. Enter or Arrow up: next, Arrow down: previous". */
  gripAriaLabel?: string;
  /**
   * With a mouse or pen, the fold lines show around the pointer as soft creases, so the page reads as paper that can
   * be folded. Default: on when `onPull` is set.
   */
  creases?: boolean;
  /** Takes a new snapshot of the page when the browser goes back or forward (before the router renders). Default `true`. */
  capturePopState?: boolean;
  /** Called with the new key once the old page has folded away. */
  onCovered?: (key: string | number) => void;
  /** Called with the key when the new page has fully unfolded. */
  onComplete?: (key: string | number) => void;
  /** Extra classes for the surface seen behind the pleats, e.g. `"bg-secondary"`. Default `bg-muted` with fine diagonal lines. */
  backdropClassName?: string;
  /** Extra classes for the grip tab. */
  gripClassName?: string;
};

/* ------------------------------------------------------------------------------------------------------------------ */
/* Provider, link and hooks                                                                                           */
/* ------------------------------------------------------------------------------------------------------------------ */

type PleatApi = {
  /** Copies the page as it is now and keeps the direction for the next change. */
  prepare: (direction?: PleatDirection) => void;
};

type ApiHolder = { current: PleatApi | null };

const PleatContext = React.createContext<ApiHolder | null>(null);

/**
 * Optional provider for links that live outside the page area (a site header, a sidebar). Put it around both the
 * navigation and the {@link PleatFold}: a {@link PleatLink} anywhere inside then reaches the transition.
 */
export function PleatFoldProvider({ children }: { children?: React.ReactNode }) {
  const holder = React.useRef<PleatApi | null>(null);
  return <PleatContext.Provider value={holder}>{children}</PleatContext.Provider>;
}

/**
 * Access to the nearest {@link PleatFold}. Call `prepare(direction?)` right before a navigation you start in code
 * (`router.push`), so the old page is copied while it is still on screen.
 */
export function usePleatFold(): PleatApi {
  const holder = React.useContext(PleatContext);
  return React.useMemo<PleatApi>(() => ({ prepare: (direction) => holder?.current?.prepare(direction) }), [holder]);
}

type Clickable = { onClick?: (event: React.MouseEvent<HTMLElement>) => void };

/**
 * Wraps one link or button. On a plain click it copies the current page (before the router replaces it) and sets the
 * direction of the coming fold; then the child's own `onClick` runs. Modified clicks (new tab) are left alone.
 *
 * ```tsx
 * <PleatLink direction="back"><Link href="/">Home</Link></PleatLink>
 * ```
 */
export function PleatLink({ direction, children }: { direction?: PleatDirection; children: React.ReactElement }) {
  const { prepare } = usePleatFold();
  if (!React.isValidElement<Clickable>(children)) return children;
  const own = children.props.onClick;
  return React.cloneElement(children, {
    onClick: (event: React.MouseEvent<HTMLElement>) => {
      const plain = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
      if (plain) prepare(direction);
      own?.(event);
    },
  });
}

/**
 * Tells forward from back. With `order` (pages of a menu, steps) the position in it decides; without it a visit to the
 * page just before the current one in the history counts as going back, anything else as forward.
 */
export function usePleatDirection(
  key: string | number,
  options?: { order?: readonly (string | number)[] },
): PleatDirection {
  const memo = React.useRef<{ key: string | number; result: PleatDirection; trail: (string | number)[] }>({
    key,
    result: "forward",
    trail: [key],
  });
  const state = memo.current;
  if (!Object.is(state.key, key)) {
    const order = options?.order;
    let result: PleatDirection = "forward";
    if (order) {
      const from = order.indexOf(state.key);
      const to = order.indexOf(key);
      if (from >= 0 && to >= 0 && to < from) result = "back";
      state.trail = [key];
    } else if (state.trail.length > 1 && Object.is(state.trail[state.trail.length - 2], key)) {
      result = "back";
      state.trail.pop();
    } else {
      state.trail.push(key);
      if (state.trail.length > 64) state.trail.shift();
    }
    state.key = key;
    state.result = result;
  }
  return state.result;
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Helpers                                                                                                            */
/* ------------------------------------------------------------------------------------------------------------------ */

const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReduced(onChange: () => void) {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};
  const list = window.matchMedia(REDUCE_QUERY);
  list.addEventListener?.("change", onChange);
  return () => list.removeEventListener?.("change", onChange);
}

const readReduced = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(REDUCE_QUERY).matches;

const useIsoLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
const easeInOut = (x: number) => {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

function finite(value: number | undefined, min: number, max: number, fallback: number) {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

/** How long a snapshot taken by a link click stays usable, ms. */
const SNAPSHOT_TTL = 1500;
/** How long a page folded by hand waits for the new key before it opens again, ms. */
const PULL_WAIT = 1500;
/** Pull distance (share of the visible height) that folds the page completely. */
const PULL_SPAN = 0.7;
/** Calm (reduced motion) cross-fade, ms. */
const FADE_MS = 260;

const INTERACTIVE =
  "a,button,input,select,textarea,label,summary,option,video,audio,[contenteditable]:not([contenteditable='false']),[role='button'],[role='link'],[role='slider'],[role='tab'],[data-pleat-nodrag]";

/** True when the point is over a glyph of text (there a drag selects text, as usual). */
function overText(x: number, y: number) {
  const doc = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };
  let node: Node | null = null;
  let offset = 0;
  try {
    if (typeof doc.caretPositionFromPoint === "function") {
      const pos = doc.caretPositionFromPoint(x, y);
      node = pos?.offsetNode ?? null;
      offset = pos?.offset ?? 0;
    } else if (typeof doc.caretRangeFromPoint === "function") {
      const range = doc.caretRangeFromPoint(x, y);
      node = range?.startContainer ?? null;
      offset = range?.startOffset ?? 0;
    }
    if (!node || node.nodeType !== Node.TEXT_NODE) return false;
    const length = node.textContent?.length ?? 0;
    const range = document.createRange();
    for (const at of [offset - 1, offset]) {
      if (at < 0 || at >= length) continue;
      range.setStart(node, at);
      range.setEnd(node, at + 1);
      for (const r of Array.from(range.getClientRects())) {
        if (x >= r.left - 1 && x <= r.right + 1 && y >= r.top - 1 && y <= r.bottom + 1) return true;
      }
    }
  } catch {
    return false;
  }
  return false;
}

function alphaOf(colour: string) {
  if (!colour || colour === "transparent") return 0;
  const slash = colour.match(/\/\s*([\d.]+)(%?)\s*\)\s*$/);
  if (slash) return Number(slash[1]) / (slash[2] ? 100 : 1);
  const rgba = colour.match(/^rgba\(([^)]+)\)$/);
  if (rgba) {
    const parts = rgba[1]!.split(/[\s,]+/).filter(Boolean);
    if (parts.length === 4) return Number(parts[3]);
  }
  return 1;
}

/**
 * The colour the page sits on: its own background and those of its ancestors, layered until an opaque one. Pleats
 * paint it under their copy, so a page without a background of its own does not turn see-through while it folds.
 */
function surfaceOf(el: HTMLElement) {
  const layers: string[] = [];
  for (let node: HTMLElement | null = el; node; node = node.parentElement) {
    const colour = getComputedStyle(node).backgroundColor;
    const alpha = alphaOf(colour);
    if (alpha <= 0) continue;
    layers.push(colour);
    if (alpha >= 0.995) break;
  }
  if (!layers.length || alphaOf(layers[layers.length - 1]!) < 0.995) layers.push("Canvas");
  const base = layers.pop()!;
  return [...layers.map((c) => `linear-gradient(${c}, ${c})`), base].join(", ");
}

/** Copies the pixels of every canvas of `from` into the matching canvas of `to` (a cloned canvas starts empty). */
function copyCanvases(from: ParentNode, to: ParentNode) {
  const source = from.querySelectorAll("canvas");
  const target = to.querySelectorAll("canvas");
  target.forEach((canvas, i) => {
    const src = source[i];
    if (!src || !canvas.width || !canvas.height) return;
    try {
      canvas.getContext("2d")?.drawImage(src, 0, 0);
    } catch {
      /* a tainted or lost canvas stays empty */
    }
  });
}

/** Makes a deep copy of the page safe to show: no ids or form names, a still frame instead of video, no frames. */
function scrub(live: HTMLElement, copy: HTMLElement) {
  copyCanvases(live, copy);
  const liveVideos = live.querySelectorAll("video");
  copy.querySelectorAll("video").forEach((video, i) => {
    const src = liveVideos[i];
    const still = document.createElement("canvas");
    still.className = video.className;
    still.style.cssText = video.style.cssText;
    still.width = src?.videoWidth || src?.clientWidth || 1;
    still.height = src?.videoHeight || src?.clientHeight || 1;
    try {
      if (src) still.getContext("2d")?.drawImage(src, 0, 0, still.width, still.height);
    } catch {
      /* cross-origin video: an empty frame */
    }
    video.replaceWith(still);
  });
  const liveFrames = live.querySelectorAll("iframe,object,embed");
  copy.querySelectorAll("iframe,object,embed").forEach((frame, i) => {
    const src = liveFrames[i] as HTMLElement | undefined;
    const blank = document.createElement("div");
    blank.className = (frame as HTMLElement).className;
    blank.style.cssText = (frame as HTMLElement).style.cssText;
    blank.style.width = `${src?.offsetWidth ?? 0}px`;
    blank.style.height = `${src?.offsetHeight ?? 0}px`;
    frame.replaceWith(blank);
  });
  for (const el of [copy, ...Array.from(copy.querySelectorAll<HTMLElement>("[id],[name],[autofocus],[autoplay]"))]) {
    el.removeAttribute("id");
    el.removeAttribute("autofocus");
    el.removeAttribute("autoplay");
    if (/^(INPUT|SELECT|TEXTAREA|BUTTON|FORM|OUTPUT|FIELDSET)$/.test(el.tagName)) el.removeAttribute("name");
  }
  copy.setAttribute("aria-hidden", "true");
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Engine                                                                                                             */
/* ------------------------------------------------------------------------------------------------------------------ */

/** The part of the wrapper that is on screen: top and height in the wrapper's own px, top in viewport px. */
type Region = { top: number; height: number; viewTop: number };

type Snapshot = { page: HTMLElement; region: Region; offsetTop: number; surface: string; at: number };

type Stack = {
  el: HTMLDivElement;
  strips: HTMLDivElement[];
  shades: HTMLDivElement[];
  cast: HTMLDivElement;
  viewTop: number;
  height: number;
  /** Calm version: one sheet that fades instead of folding. */
  flat: boolean;
};

type Phase = "idle" | "peek" | "pull" | "settle" | "fold";

type Latest = {
  direction: PleatDirection;
  pleats: number;
  duration: number;
  overlap: number;
  shading: number;
  reduced: boolean;
  onPull?: (direction: PleatDirection) => void;
  pullArea: PleatPullArea;
  tapToTurn: boolean;
  creases: boolean;
  capturePopState: boolean;
  onCovered?: (key: string | number) => void;
  onComplete?: (key: string | number) => void;
};

type Host = {
  root: () => HTMLDivElement | null;
  content: () => HTMLDivElement | null;
  stage: () => HTMLDivElement | null;
  backdrop: () => HTMLDivElement | null;
  crease: () => HTMLDivElement | null;
  latest: () => Latest;
  visible: () => boolean;
};

type Drag = {
  id: number;
  x0: number;
  y0: number;
  onGrip: boolean;
  /** The press began on a glyph (mouse): a click or a sideways drag selects text; a clear vertical pull folds. */
  onText: boolean;
  at: number;
  started: boolean;
  /** Fold already shown by the grip's peek when the drag began. */
  base: number;
  samples: { t: number; y: number }[];
};

/**
 * Pose of one stack of pleats. p = 0 — the page lies flat, p = 1 — it is pleated into a thin band at its anchor edge
 * (the top for sign 1, the bottom for sign -1). Strips alternate: one tilts away from the viewer, the next comes back,
 * so every second crease is a valley (in shade) and the others are ridges (in light from above).
 */
function pose(stack: Stack, p: number, sign: 1 | -1, shading: number) {
  if (stack.flat) {
    stack.el.style.opacity = String(1 - clamp01(p));
    return;
  }
  const n = stack.strips.length;
  const H = stack.height;
  const h = H / n;
  const theta = clamp01(p) * (Math.PI / 2) * 0.999;
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  const s = shading * sin;
  for (let i = 0; i < n; i++) {
    const k = sign > 0 ? i : n - 1 - i;
    const away = k % 2 === 0;
    const z = away ? 0 : -h * sin;
    const y = sign > 0 ? k * h * cos : H - k * h * cos - h;
    const tilt = sign > 0 ? (away ? -theta : theta) : away ? theta : -theta;
    const strip = stack.strips[i]!;
    strip.style.transformOrigin = sign > 0 ? "50% 0px" : `50% ${h.toFixed(2)}px`;
    strip.style.transform = `translate3d(0px, ${y.toFixed(2)}px, ${z.toFixed(2)}px) rotateX(${tilt.toFixed(4)}rad)`;
    // Light comes from above: a strip that faces down is in shade, one that faces up catches a little light
    const down = tilt < 0;
    const valleyLow = (sign > 0) === away;
    const tone = down ? `rgba(0,0,0,${(0.34 * s).toFixed(3)})` : `rgba(255,255,255,${(0.1 * s).toFixed(3)})`;
    const crease = (0.3 * s + (down ? 0.12 * s : 0)).toFixed(3);
    stack.shades[i]!.style.background =
      `linear-gradient(to ${valleyLow ? "bottom" : "top"}, rgba(0,0,0,0) 28%, rgba(0,0,0,${crease}) 100%), ` +
      `linear-gradient(${tone}, ${tone})`;
  }
  // The band of pleats casts a soft shadow on the surface just beyond it
  const extent = n * h * cos;
  const reach = Math.min(H, extent + 56);
  const a = (0.24 * shading * sin).toFixed(3);
  stack.cast.style.height = `${reach.toFixed(2)}px`;
  stack.cast.style.top = sign > 0 ? "0px" : `${(H - reach).toFixed(2)}px`;
  stack.cast.style.background = `linear-gradient(to ${sign > 0 ? "bottom" : "top"}, rgba(0,0,0,${a}) 0px, rgba(0,0,0,${a}) ${extent.toFixed(2)}px, rgba(0,0,0,0) 100%)`;
}

function createEngine(host: Host) {
  let phase: Phase = "idle";
  let sign: 1 | -1 = 1;
  let old: Stack | null = null;
  let next: Stack | null = null;
  let pOld = 0;
  let from = 0;
  let t0 = 0;
  let dur = 0;
  let t1 = 0;
  let peekTarget = 0;
  let lastFrame = 0;
  let raf = 0;
  let keyArrived = false;
  let coveredFired = false;
  let pendingKey: string | number | null = null;
  let snap: Snapshot | null = null;
  let primed: { direction: PleatDirection; at: number } | null = null;
  let liveHidden = false;
  let hadFocus = false;
  let drag: Drag | null = null;
  /** How far the current drag has pulled (0–1), before the calm version scales it down. */
  let reach = 0;
  let suppressClick = false;

  const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

  function scaleOf(root: HTMLElement, rect: DOMRect) {
    // A host page may scale the preview (CSS zoom or transform): divide it out
    return root.offsetWidth > 0 && rect.width > 0 ? rect.width / root.offsetWidth : 1;
  }

  function measure(): Region | null {
    const root = host.root();
    if (!root) return null;
    const rect = root.getBoundingClientRect();
    const scale = scaleOf(root, rect);
    const viewH = document.documentElement.clientHeight || window.innerHeight;
    const top = Math.max(rect.top, 0);
    const bottom = Math.min(rect.bottom, viewH);
    if (bottom - top < 8 || root.offsetHeight < 8) return null;
    return { top: (top - rect.top) / scale, height: (bottom - top) / scale, viewTop: top };
  }

  function snapshot(): Snapshot | null {
    const content = host.content();
    const region = measure();
    if (!content || !region) return null;
    const page = content.cloneNode(true) as HTMLDivElement;
    scrub(content, page);
    const st = page.style;
    st.position = "absolute";
    st.left = `${content.offsetLeft}px`;
    st.top = "0px";
    st.width = `${content.offsetWidth}px`;
    st.height = `${content.offsetHeight}px`;
    st.margin = "0";
    st.visibility = "visible";
    st.pointerEvents = "none";
    return { page, region, offsetTop: content.offsetTop, surface: surfaceOf(content), at: now() };
  }

  function buildStack(shot: Snapshot, count: number, flat: boolean): Stack | null {
    const stage = host.stage();
    if (!stage) return null;
    const H = shot.region.height;
    const n = flat ? 1 : count;
    const h = H / n;
    const el = document.createElement("div");
    el.style.cssText = `position:absolute;left:0;width:100%;height:${H.toFixed(2)}px;perspective:${Math.round(Math.max(900, H * 2.6))}px;perspective-origin:50% 50%;`;
    const cast = document.createElement("div");
    cast.style.cssText = "position:absolute;left:0;width:100%;height:0;pointer-events:none;";
    el.appendChild(cast);
    const strips: HTMLDivElement[] = [];
    const shades: HTMLDivElement[] = [];
    for (let i = 0; i < n; i++) {
      const strip = document.createElement("div");
      // A hair taller than its share, so no seam shows between flat strips
      const tall = h + (i < n - 1 ? 0.75 : 0);
      strip.style.cssText = `position:absolute;left:0;top:0;width:100%;height:${tall.toFixed(2)}px;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden;will-change:transform;transform:translate3d(0px, ${(i * h).toFixed(2)}px, 0px);`;
      strip.style.background = shot.surface;
      const page = i === 0 ? shot.page : (shot.page.cloneNode(true) as HTMLElement);
      if (i > 0) copyCanvases(shot.page, page);
      page.style.top = `${(shot.offsetTop - shot.region.top - i * h).toFixed(2)}px`;
      const shade = document.createElement("div");
      shade.style.cssText = "position:absolute;inset:0;pointer-events:none;";
      strip.append(page, shade);
      el.appendChild(strip);
      strips.push(strip);
      shades.push(shade);
    }
    stage.appendChild(el);
    return { el, strips, shades, cast, viewTop: shot.region.viewTop, height: H, flat };
  }

  /** Keeps every stack where it was on screen when it was copied, even if the page scrolls (a router scrolls to top). */
  function follow() {
    const root = host.root();
    const backdrop = host.backdrop();
    if (!root) return;
    const rect = root.getBoundingClientRect();
    const scale = scaleOf(root, rect);
    let lo = Infinity;
    let hi = -Infinity;
    for (const stack of [old, next]) {
      if (!stack) continue;
      const top = (stack.viewTop - rect.top) / scale;
      stack.el.style.top = `${top.toFixed(2)}px`;
      lo = Math.min(lo, top);
      hi = Math.max(hi, top + stack.height);
    }
    if (backdrop) {
      const show = liveHidden && lo < hi;
      backdrop.style.display = show ? "block" : "none";
      if (show) {
        backdrop.style.top = `${lo.toFixed(2)}px`;
        backdrop.style.height = `${(hi - lo).toFixed(2)}px`;
      }
    }
  }

  function setLive(hidden: boolean) {
    const content = host.content();
    liveHidden = hidden;
    if (content) content.style.visibility = hidden ? "hidden" : "";
  }

  function setBusy(busy: boolean) {
    const root = host.root();
    if (!root) return;
    if (busy) root.setAttribute("aria-busy", "true");
    else root.removeAttribute("aria-busy");
  }

  function hideCreases() {
    const crease = host.crease();
    if (crease) crease.style.opacity = "0";
  }

  function loop() {
    if (!raf && typeof window !== "undefined") {
      lastFrame = now();
      raf = window.requestAnimationFrame(tick);
    }
  }

  function dropStacks() {
    old?.el.remove();
    next?.el.remove();
    old = null;
    next = null;
  }

  function finish() {
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
    const done = keyArrived ? pendingKey : null;
    dropStacks();
    setLive(false);
    follow();
    setBusy(false);
    phase = "idle";
    pOld = 0;
    keyArrived = false;
    pendingKey = null;
    endDrag();
    const content = host.content();
    if (hadFocus && content && (!document.activeElement || document.activeElement === document.body)) {
      content.focus({ preventScroll: true });
    }
    hadFocus = false;
    if (done !== null) host.latest().onComplete?.(done);
  }

  function startFold(start: number) {
    const L = host.latest();
    phase = "fold";
    from = clamp01(start);
    t0 = now();
    const flat = Boolean(old?.flat);
    dur = (flat ? FADE_MS : L.duration) * Math.max(0.35, 1 - from);
    coveredFired = false;
    next?.el.remove();
    next = null;
    setBusy(true);
    hideCreases();
    loop();
  }

  function startSettle() {
    phase = "settle";
    from = pOld;
    t0 = now();
    dur = Math.max(160, 320 * pOld + 120);
    keyArrived = false;
    loop();
  }

  function tick() {
    raf = 0;
    const t = now();
    const dt = Math.min(64, t - lastFrame);
    lastFrame = t;
    const L = host.latest();
    follow();
    if (phase === "peek") {
      pOld += (peekTarget - pOld) * (1 - Math.exp(-dt / 90));
      if (old) pose(old, pOld, sign, L.shading);
      if (Math.abs(peekTarget - pOld) > 0.0005) loop();
      return;
    }
    if (phase === "pull") return;
    if (phase === "settle") {
      const u = dur > 0 ? clamp01((t - t0) / dur) : 1;
      pOld = from * (1 - easeInOut(u));
      if (old) pose(old, pOld, sign, L.shading);
      if (u >= 1) finish();
      else loop();
      return;
    }
    if (phase !== "fold" || !old) {
      finish();
      return;
    }
    const u = dur > 0 ? clamp01((t - t0) / dur) : 1;
    pOld = from + (1 - from) * easeInOut(u);
    pose(old, pOld, sign, L.shading);
    if (keyArrived && u >= 1 && !coveredFired) {
      coveredFired = true;
      if (pendingKey !== null) L.onCovered?.(pendingKey);
    }
    if (old.flat) {
      if (keyArrived && liveHidden) setLive(false);
      if (u >= 1 && keyArrived) return finish();
    } else {
      if (!next && keyArrived && u >= 1 - L.overlap) {
        const shot = snapshot();
        next = shot ? buildStack(shot, L.pleats, false) : null;
        t1 = t;
        if (next) {
          pose(next, 1, sign, L.shading);
          follow();
        }
      }
      if (u >= 1) old.el.style.visibility = "hidden";
      if (next) {
        const v = L.duration > 0 ? clamp01((t - t1) / L.duration) : 1;
        // Edge-on at first, the new page opens quickly and settles softly
        pose(next, 1 - easeOut(v), sign, L.shading);
        if (u >= 1 && v >= 1) return finish();
      } else if (u >= 1 && keyArrived) {
        return finish();
      }
    }
    if (!keyArrived && u >= 1 && t - t0 > dur + PULL_WAIT) {
      // Nobody changed the key after a pull: open the page again
      old.el.style.visibility = "";
      startSettle();
      return;
    }
    loop();
  }

  function resolveSign(fallback: PleatDirection): 1 | -1 {
    const fresh = primed && now() - primed.at < SNAPSHOT_TTL ? primed.direction : null;
    primed = null;
    return (fresh ?? fallback) === "back" ? -1 : 1;
  }

  /** Called while the old view is still in the DOM, right before the wrapper renders the new one. */
  function keyChange(key: string | number) {
    const L = host.latest();
    const content = host.content();
    if (!host.visible() || document.hidden || !content) {
      // Off screen or in a hidden tab: the swap is instant
      snap = null;
      primed = null;
      if (phase !== "idle") finish();
      return;
    }
    if (phase === "fold" && !keyArrived && old) {
      // The page was folded by hand and the new key has come: carry on
      keyArrived = true;
      pendingKey = key;
      return;
    }
    if ((phase === "peek" || phase === "pull" || phase === "settle") && old) {
      // Already partly folded (the grip's peek, a drag, a page opening again): fold on from here
      if (phase !== "pull") sign = resolveSign(L.direction);
      endDrag();
      keyArrived = true;
      pendingKey = key;
      hadFocus = content.contains(document.activeElement);
      setLive(true);
      startFold(pOld);
      return;
    }
    if (phase === "fold") finish();
    const fresh = snap && now() - snap.at < SNAPSHOT_TTL ? snap : snapshot();
    snap = null;
    sign = resolveSign(L.direction);
    if (!fresh) return;
    hadFocus = content.contains(document.activeElement);
    old = buildStack(fresh, L.pleats, L.reduced);
    if (!old) return;
    keyArrived = true;
    pendingKey = key;
    if (!L.reduced) setLive(true);
    pose(old, 0, sign, L.shading);
    startFold(0);
    follow();
  }

  function prepare(direction?: PleatDirection) {
    if (direction) primed = { direction, at: now() };
    if (phase !== "idle") return;
    snap = snapshot();
  }

  function beginHand(start: number) {
    const L = host.latest();
    if (!old) {
      const shot = snapshot();
      if (!shot) return false;
      old = buildStack(shot, L.pleats, L.reduced);
      if (!old) return false;
      hadFocus = Boolean(host.content()?.contains(document.activeElement));
    }
    setLive(true);
    setBusy(true);
    hideCreases();
    pOld = start;
    reach = start;
    pose(old, pOld, sign, L.shading);
    follow();
    return true;
  }

  function peek(on: boolean) {
    const L = host.latest();
    if (on) {
      if (phase !== "idle" || L.reduced || !L.onPull) return;
      sign = 1;
      if (!beginHand(0)) return;
      phase = "peek";
      peekTarget = 0.14;
      loop();
    } else if (phase === "peek") {
      startSettle();
    }
  }

  function commit(direction: PleatDirection) {
    const L = host.latest();
    if (!L.onPull) return;
    if (phase === "fold" && keyArrived) return;
    sign = direction === "back" ? -1 : 1;
    if (old && (phase === "peek" || phase === "pull" || phase === "settle")) {
      keyArrived = false;
      pendingKey = null;
      startFold(pOld);
    } else if (phase === "idle") {
      primed = { direction, at: now() };
    }
    L.onPull(direction);
  }

  function restoreSelect() {
    const root = host.root();
    if (!root) return;
    root.style.userSelect = "";
    root.style.setProperty("-webkit-user-select", "");
  }

  function endDrag() {
    const root = host.root();
    if (drag && root?.hasPointerCapture?.(drag.id)) root.releasePointerCapture(drag.id);
    if (drag && root) root.style.cursor = "";
    drag = null;
    restoreSelect();
  }

  function pointerDown(event: PointerEvent) {
    const L = host.latest();
    const root = host.root();
    if (!L.onPull || !root || drag) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (phase === "fold" || phase === "settle") return;
    const target = event.target instanceof Element ? event.target : null;
    const onGrip = Boolean(target?.closest("[data-pleat-grip]"));
    let onText = false;
    if (!onGrip) {
      if (L.pullArea !== "surface" || !target || target.closest(INTERACTIVE)) return;
      onText = event.pointerType === "mouse" && overText(event.clientX, event.clientY);
      if (!onText) {
        // A drag started off text must not select the page's text on its way
        root.style.userSelect = "none";
        root.style.setProperty("-webkit-user-select", "none");
      }
    }
    drag = {
      id: event.pointerId,
      x0: event.clientX,
      y0: event.clientY,
      onGrip,
      onText,
      at: now(),
      started: false,
      base: phase === "peek" ? pOld : 0,
      samples: [{ t: now(), y: event.clientY }],
    };
  }

  function pointerMove(event: PointerEvent) {
    const root = host.root();
    const L = host.latest();
    if (!root) return;
    if (!drag) {
      hover(event);
      return;
    }
    if (event.pointerId !== drag.id) return;
    const rect = root.getBoundingClientRect();
    const scale = scaleOf(root, rect);
    const dy = (event.clientY - drag.y0) / scale;
    const dx = (event.clientX - drag.x0) / scale;
    if (!drag.started) {
      if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy)) {
        endDrag();
        return;
      }
      if (Math.abs(dy) < (drag.onText ? 10 : 6)) return;
      // From text, only a clearly vertical pull folds; anything else stays a text selection
      if (drag.onText && Math.abs(dy) < 1.5 * Math.abs(dx)) return;
      if (drag.onText) {
        root.style.userSelect = "none";
        root.style.setProperty("-webkit-user-select", "none");
      }
      drag.started = true;
      try {
        root.setPointerCapture(drag.id);
      } catch {
        /* the pointer is already gone */
      }
      window.getSelection?.()?.removeAllRanges();
      sign = dy < 0 ? 1 : -1;
      if (!beginHand(drag.base)) {
        endDrag();
        return;
      }
      phase = "pull";
      root.style.cursor = "grabbing";
      loop();
    }
    event.preventDefault();
    if (drag.onText) window.getSelection?.()?.removeAllRanges();
    sign = dy < 0 ? 1 : -1;
    const span = Math.max(80, (old?.height ?? 400) * PULL_SPAN);
    const pulled = Math.abs(dy) / span;
    reach = clamp01(sign > 0 ? drag.base + pulled : pulled);
    // The calm version only fades the page, and never quite away while it is held
    pOld = old?.flat ? reach * 0.6 : reach;
    if (old) pose(old, pOld, sign, L.shading);
    const t = now();
    drag.samples.push({ t, y: event.clientY / scale });
    while (drag.samples.length > 2 && t - drag.samples[0]!.t > 90) drag.samples.shift();
  }

  function pointerUp(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return;
    const current = drag;
    if (!current.started) {
      endDrag();
      // A plain click or tap on the surface turns the page (a long press is left alone)
      const L = host.latest();
      if (
        event.type === "pointerup" &&
        !current.onGrip &&
        !current.onText &&
        L.tapToTurn &&
        phase !== "fold" &&
        now() - current.at < 450 &&
        Math.hypot(event.clientX - current.x0, event.clientY - current.y0) < 10
      ) {
        commit("forward");
      }
      return;
    }
    if (current.onGrip) {
      // The click that may follow this drag must not fold the page again
      suppressClick = true;
      window.setTimeout(() => {
        suppressClick = false;
      }, 0);
    }
    const first = current.samples[0]!;
    const last = current.samples[current.samples.length - 1]!;
    const velocity = last.t > first.t ? (last.y - first.y) / (last.t - first.t) : 0;
    const flick = Math.abs(velocity) > 0.5 && Math.sign(-velocity) === sign && reach > 0.05;
    endDrag();
    if (event.type !== "pointercancel" && (reach >= 0.3 || flick)) commit(sign > 0 ? "forward" : "back");
    else startSettle();
  }

  function hover(event: PointerEvent) {
    const L = host.latest();
    const root = host.root();
    const crease = host.crease();
    if (!root || !crease) return;
    if (L.onPull && L.pullArea === "surface" && phase === "idle") {
      const target = event.target instanceof Element ? event.target : null;
      const plain = event.pointerType !== "touch" && target && !target.closest(INTERACTIVE) && !overText(event.clientX, event.clientY);
      root.style.cursor = plain ? "grab" : "";
    }
    if (!L.creases || event.pointerType === "touch" || phase !== "idle") {
      crease.style.opacity = "0";
      return;
    }
    const region = measure();
    if (!region) return;
    const rect = root.getBoundingClientRect();
    const scale = scaleOf(root, rect);
    const x = (event.clientX - rect.left) / scale;
    const y = (event.clientY - rect.top) / scale - region.top;
    const h = region.height / L.pleats;
    const rx = Math.max(220, root.offsetWidth * 0.55);
    const ry = Math.max(150, h * 2.4);
    const mask = `radial-gradient(${rx.toFixed(0)}px ${ry.toFixed(0)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px, #000 0%, #000 30%, rgba(0,0,0,0.5) 62%, transparent 100%)`;
    crease.style.top = `${region.top.toFixed(2)}px`;
    crease.style.height = `${region.height.toFixed(2)}px`;
    crease.style.backgroundSize = `100% ${(2 * h).toFixed(2)}px`;
    crease.style.setProperty("mask-image", mask);
    crease.style.setProperty("-webkit-mask-image", mask);
    crease.style.opacity = "1";
  }

  function pointerLeave(event: PointerEvent) {
    if (event.pointerType === "touch") return;
    hideCreases();
    const root = host.root();
    if (root && !drag) root.style.cursor = "";
  }

  function takeClick() {
    const was = suppressClick;
    suppressClick = false;
    return was;
  }

  function destroy() {
    keyArrived = false;
    pendingKey = null;
    snap = null;
    primed = null;
    if (phase !== "idle" || old || next) finish();
  }

  function interrupt() {
    if (phase !== "idle") finish();
  }

  return {
    keyChange,
    prepare,
    peek,
    commit,
    pointerDown,
    pointerMove,
    pointerUp,
    pointerLeave,
    takeClick,
    interrupt,
    destroy,
  };
}

type Engine = ReturnType<typeof createEngine>;

/* ------------------------------------------------------------------------------------------------------------------ */
/* Component                                                                                                          */
/* ------------------------------------------------------------------------------------------------------------------ */

/** Fold lines around the pointer: a valley in shade, then a ridge in light, every two pleats. */
const CREASES =
  "linear-gradient(to bottom, rgba(255,255,255,0.14) 0%, rgba(0,0,0,0.07) 22%, rgba(0,0,0,0.22) 42%, rgba(0,0,0,0.38) calc(50% - 1px), rgba(0,0,0,0.62) 50%, rgba(255,255,255,0.34) calc(50% + 1px), rgba(255,255,255,0.16) 64%, rgba(0,0,0,0.06) 86%, rgba(0,0,0,0.18) calc(100% - 2px), rgba(255,255,255,0.7) calc(100% - 1px), rgba(255,255,255,0.14) 100%)";
/** Fine diagonal lines on the surface behind the pleats, in the text colour. */
const BACKDROP_LINES =
  "repeating-linear-gradient(135deg, color-mix(in oklab, currentColor 9%, transparent) 0 1px, transparent 1px 9px)";

function PleatGlyph() {
  return (
    <svg viewBox="0 0 20 14" aria-hidden="true" className="h-3.5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
      <path d="M2 3.5 6 1.5l4 2 4-2 4 2" opacity="0.55" />
      <path d="M2 8 6 6l4 2 4-2 4 2" opacity="0.8" />
      <path d="M2 12.5 6 10.5l4 2 4-2 4 2" />
    </svg>
  );
}

/**
 * Page transition that folds the old page like an accordion. Its pleats are copies of the real page, so the fold
 * shows the page itself: horizontal strips tilt towards each other in perspective, with shade in every valley and
 * light on every ridge, and press against the top edge (forward) or the bottom edge (back). The new page then
 * unfolds from that edge with the same pleats. With `onPull` the visitor can fold the page by hand, by the grip
 * tab or the whole surface, and the fold lines show around the mouse pointer.
 *
 * Copies are plain DOM clones: canvases are copied as pictures (a WebGL canvas without a kept drawing buffer comes
 * out empty), a video shows its current frame, iframes are blank. With "reduce motion" the change is a short
 * cross-fade. Off screen or in a hidden tab the swap is instant. The pleats are decorative (`aria-hidden`, inert);
 * the wrapper is `aria-busy` while they move, and focus lost with the old page goes to the wrapper.
 *
 * @example Plain state (tabs, steps): you own the key
 * ```tsx
 * const [step, setStep] = useState(0);
 * const direction = usePleatDirection(step, { order: [0, 1, 2] });
 * <PleatFold transitionKey={step} direction={direction}>
 *   <Step index={step} />
 * </PleatFold>
 * ```
 *
 * @example Next.js App Router: in app/layout.tsx render `<PleatFoldProvider>` around the header and
 * `<PageTransition>{children}</PageTransition>` (a layout, not template.tsx, which remounts on every navigation)
 * ```tsx
 * "use client";
 * import Link from "next/link";
 * import { usePathname } from "next/navigation";
 *
 * export function PageTransition({ children }: { children: React.ReactNode }) {
 *   const pathname = usePathname();
 *   const direction = usePleatDirection(pathname);
 *   return <PleatFold transitionKey={pathname} direction={direction}>{children}</PleatFold>;
 * }
 *
 * // In the header: PleatLink copies the page on click, before the router swaps it
 * <PleatLink><Link href="/work">Work</Link></PleatLink>
 * // Navigation from code: const { prepare } = usePleatFold(); prepare("back"); router.push("/");
 * ```
 * Back and forward buttons of the browser are caught by `capturePopState`.
 */
export function PleatFold({
  transitionKey,
  direction = "forward",
  children,
  pleats,
  duration,
  overlap,
  shading,
  reducedMotion = "user",
  onPull,
  pullArea = "grip",
  tapToTurn = true,
  grip = true,
  gripLabel = "Drag to fold",
  gripAriaLabel = "Fold the page. Enter or Arrow up: next, Arrow down: previous",
  creases,
  capturePopState = true,
  onCovered,
  onComplete,
  backdropClassName,
  gripClassName,
  className,
  ...rest
}: PleatFoldProps) {
  const systemReduced = React.useSyncExternalStore(subscribeReduced, readReduced, () => false);
  const reduced = reducedMotion === "always" || (reducedMotion === "user" && systemReduced);

  const [shownKey, setShownKey] = React.useState(transitionKey);
  const inSync = Object.is(shownKey, transitionKey);

  const rootRef = React.useRef<HTMLDivElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const layerRef = React.useRef<HTMLDivElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const backdropRef = React.useRef<HTMLDivElement>(null);
  const creaseRef = React.useRef<HTMLDivElement>(null);
  const visibleRef = React.useRef(true);
  // Children of the last render whose key matched: still shown while the old page is being copied
  const syncedChildren = React.useRef<React.ReactNode>(children);

  const latestValue = (): Latest => ({
    direction,
    pleats: Math.round(finite(pleats, 2, 12, 6)),
    duration: finite(duration, 0, 4000, 620),
    overlap: finite(overlap, 0, 0.8, 0.4),
    shading: finite(shading, 0, 1, 1),
    reduced,
    onPull,
    pullArea,
    tapToTurn,
    creases: creases ?? Boolean(onPull),
    capturePopState,
    onCovered,
    onComplete,
  });
  const latest = React.useRef<Latest>(latestValue());

  const engineRef = React.useRef<Engine | null>(null);
  if (!engineRef.current) {
    engineRef.current = createEngine({
      root: () => rootRef.current,
      content: () => contentRef.current,
      stage: () => stageRef.current,
      backdrop: () => backdropRef.current,
      crease: () => creaseRef.current,
      latest: () => latest.current,
      visible: () => visibleRef.current,
    });
  }
  const engine = engineRef.current;

  useIsoLayoutEffect(() => {
    latest.current = latestValue();
    if (inSync) syncedChildren.current = children;
  });

  // A key change: copy the old page while it is still in the DOM, then render the new one
  useIsoLayoutEffect(() => {
    if (inSync) return;
    engine.keyChange(transitionKey);
    setShownKey(transitionKey);
  }, [transitionKey, inSync, engine]);

  // The api for PleatLink and usePleatFold: this wrapper's own context and, when present, the provider's
  const outer = React.useContext(PleatContext);
  const own = React.useRef<PleatApi | null>(null);
  React.useEffect(() => {
    const api: PleatApi = { prepare: (dir) => engine.prepare(dir) };
    own.current = api;
    if (outer) outer.current = api;
    return () => {
      if (own.current === api) own.current = null;
      if (outer && outer.current === api) outer.current = null;
    };
  }, [engine, outer]);

  React.useEffect(() => {
    const root = rootRef.current;
    const layer = layerRef.current;
    if (!root) return;
    layer?.setAttribute("inert", "");
    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(([entry]) => {
            visibleRef.current = Boolean(entry?.isIntersecting);
            if (!visibleRef.current) engine.interrupt();
          })
        : null;
    io?.observe(root);
    const onVisibility = () => {
      if (document.hidden) engine.interrupt();
    };
    const onPop = () => {
      if (latest.current.capturePopState) engine.prepare();
    };
    const down = (e: PointerEvent) => engine.pointerDown(e);
    const move = (e: PointerEvent) => engine.pointerMove(e);
    const up = (e: PointerEvent) => engine.pointerUp(e);
    const leave = (e: PointerEvent) => engine.pointerLeave(e);
    root.addEventListener("pointerdown", down);
    root.addEventListener("pointermove", move);
    // Up and cancel on the window: a press that never became a drag may end outside the wrapper
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", up, true);
    root.addEventListener("pointerleave", leave);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("popstate", onPop);
    return () => {
      io?.disconnect();
      root.removeEventListener("pointerdown", down);
      root.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", up, true);
      root.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("popstate", onPop);
      engine.destroy();
    };
  }, [engine]);

  const pullable = Boolean(onPull);
  const surface = pullable && pullArea === "surface";

  return (
    <PleatContext.Provider value={own}>
      <div ref={rootRef} className={cn("relative isolate", surface && "touch-pan-x touch-pinch-zoom", className)} {...rest}>
        <div ref={contentRef} tabIndex={-1} className="outline-none">
          {inSync ? children : syncedChildren.current}
        </div>

        <div
          ref={creaseRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 opacity-0 transition-opacity duration-300 motion-reduce:transition-none"
          style={{ backgroundImage: CREASES, backgroundRepeat: "repeat-y" }}
        />

        <div ref={layerRef} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-20 h-0 select-none">
          <div
            ref={backdropRef}
            className={cn("absolute inset-x-0 top-0 hidden bg-muted text-foreground", backdropClassName)}
            style={{ backgroundImage: BACKDROP_LINES }}
          />
          <div ref={stageRef} className="absolute inset-x-0 top-0 h-0" />
        </div>

        {pullable && grip && (
          <div className="pointer-events-none sticky bottom-0 z-30 flex h-0 justify-center">
            <button
              type="button"
              data-pleat-grip=""
              aria-label={gripAriaLabel}
              aria-keyshortcuts="ArrowUp ArrowDown"
              onClick={() => {
                if (engine.takeClick()) return;
                engine.commit("forward");
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                  e.preventDefault();
                  engine.commit(e.key === "ArrowUp" ? "forward" : "back");
                }
              }}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") engine.peek(true);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse") engine.peek(false);
              }}
              style={{ transform: "translateY(calc(-100% - 10px))" }}
              className={cn(
                "pointer-events-auto inline-flex touch-none select-none items-center gap-2 rounded-full border border-border bg-background/90 px-3.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-foreground shadow-md backdrop-blur-sm transition-[box-shadow,background-color] hover:bg-background hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background cursor-grab active:cursor-grabbing",
                gripClassName,
              )}
            >
              <PleatGlyph />
              <span>{gripLabel}</span>
            </button>
          </div>
        )}
      </div>
    </PleatContext.Provider>
  );
}

export default PleatFold;

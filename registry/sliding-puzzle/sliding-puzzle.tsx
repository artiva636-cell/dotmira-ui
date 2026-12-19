"use client";
/**
 * Sliding Puzzle Transition (Dotmira catalog)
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

/** Way of travel. With no click point, `"forward"` opens the hole in the bottom-right tile, `"back"` in the top-left one. */
export type PuzzleDirection = "forward" | "back";

/** A point in viewport (client) coordinates, e.g. where a link was clicked. */
export type PuzzlePoint = { x: number; y: number };

/** Props of {@link SlidingPuzzle}. */
export type SlidingPuzzleProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  /**
   * Identity of the view that is shown: a route path, a tab id, a step. Every change cuts the old view into tiles,
   * shuffles them with real sliding-puzzle moves and slides the new view's tiles home with the same moves reversed.
   * Required.
   */
  transitionKey: string | number;
  /**
   * Direction of the next change. Without a click point it picks the tile that drops out first: the bottom-right one
   * for `"forward"`, the top-left one for `"back"`. Pair it with {@link usePuzzleDirection}. A direction given to
   * {@link SlidingPuzzleLink} or `useSlidingPuzzle().prepare()` wins for the change it prepares. Default `"forward"`.
   */
  direction?: PuzzleDirection;
  /** The current view. */
  children?: React.ReactNode;
  /** Columns and rows of the puzzle, 2–6 each. Every tile holds a copy of the page, so keep it small on heavy pages. Default `[4, 3]`. */
  grid?: readonly [number, number];
  /** Columns and rows when the wrapper is narrower than `compactBelow`. Default `[3, 3]`. */
  compactGrid?: readonly [number, number];
  /** Width of the wrapper in px below which `compactGrid` is used. Default `640`. */
  compactBelow?: number;
  /** Shuffle moves, 2–12. The new page comes home with the same number of moves in reverse. Default `5`. */
  moves?: number;
  /** Milliseconds of the whole change, from the first cut to the last tile in place, 400–4000. Default `1200`. */
  duration?: number;
  /** Width of the seams between tiles while they move, px, 0–12. Default `4`. */
  gap?: number;
  /**
   * `"user"` follows the visitor's reduce-motion setting, `"always"` forces the calm version, `"never"` ignores it. The
   * calm version is a short cross-fade; tapping, the control and the keyboard still turn the page. Default `"user"`.
   */
  reducedMotion?: "user" | "always" | "never";
  /**
   * Lets the visitor play the puzzle. Drag a tile towards a neighbour (left or up — forward, right or down — back):
   * that neighbour drops out and the tile follows the pointer; released past about a third of a tile (or with a flick)
   * it slides in, the shuffle carries on and `onTurn(direction)` is called — change `transitionKey` there (a router
   * push is fine: the shuffled tiles wait up to 1.5 s for it). Released earlier, the tile goes back. A plain click or
   * tap opens the hole under the pointer and turns forward. Without `onTurn` the page is not playable.
   */
  onTurn?: (direction: PuzzleDirection) => void;
  /** With `onTurn`, a plain click or tap on the view (not on links, buttons, fields or text) turns forward. Default `true`. */
  tapToTurn?: boolean;
  /** Shows the small control at the bottom edge (with `onTurn`). It is the keyboard path. Default `true`. */
  control?: boolean;
  /** Visible text of the control. Default `"Slide a tile"`. */
  controlLabel?: React.ReactNode;
  /** Accessible name of the control. Default: "Shuffle to the next page. Arrow right: next, Arrow left: previous". */
  controlAriaLabel?: string;
  /**
   * With a mouse or pen, the seams of the puzzle show around the pointer and the tile under it is outlined with
   * arrows to the sides it can slide to. Default: on when `onTurn` is set.
   */
  hints?: boolean;
  /** Copies the page when the browser goes back or forward (before the router renders). Default `true`. */
  capturePopState?: boolean;
  /** Called with the new key when the old page is fully shuffled and its tiles turn to the new page. */
  onScrambled?: (key: string | number) => void;
  /** Called with the key when the last tile of the new page is in place. */
  onComplete?: (key: string | number) => void;
  /** Extra classes for the tray seen through the seams and the empty slot, e.g. `"bg-secondary"`. Default `bg-muted` with fine lines. */
  backdropClassName?: string;
  /** Extra classes for the control. */
  controlClassName?: string;
};

/* ------------------------------------------------------------------------------------------------------------------ */
/* Provider, link and hooks                                                                                           */
/* ------------------------------------------------------------------------------------------------------------------ */

type PuzzleApi = {
  /** Copies the page as it is now; keeps the direction and the point (where the hole opens) for the next change. */
  prepare: (direction?: PuzzleDirection, point?: PuzzlePoint) => void;
};

type ApiSlot = { current: PuzzleApi | null };

const PuzzleContext = React.createContext<ApiSlot | null>(null);

/**
 * Optional provider for links that live outside the page area (a site header, a side menu). Put it around both the
 * navigation and the {@link SlidingPuzzle}; a {@link SlidingPuzzleLink} anywhere inside then reaches the transition.
 */
export function SlidingPuzzleProvider({ children }: { children?: React.ReactNode }) {
  const slot = React.useRef<PuzzleApi | null>(null);
  return <PuzzleContext.Provider value={slot}>{children}</PuzzleContext.Provider>;
}

/**
 * Access to the nearest {@link SlidingPuzzle}. Call `prepare(direction?, point?)` right before a navigation started in
 * code (`router.push`), so the old page is copied while it is still on screen.
 */
export function useSlidingPuzzle(): PuzzleApi {
  const slot = React.useContext(PuzzleContext);
  return React.useMemo<PuzzleApi>(
    () => ({ prepare: (direction, point) => slot?.current?.prepare(direction, point) }),
    [slot],
  );
}

type Clickable = { onClick?: (event: React.MouseEvent<HTMLElement>) => void };

/**
 * Wraps one link or button. On a plain click it copies the current page (before the router replaces it), keeps the
 * direction and opens the hole in the tile nearest to the click; then the child's own `onClick` runs. Clicks with a
 * modifier key (new tab, new window) are left alone.
 *
 * ```tsx
 * <SlidingPuzzleLink direction="back"><Link href="/">Home</Link></SlidingPuzzleLink>
 * ```
 */
export function SlidingPuzzleLink({ direction, children }: { direction?: PuzzleDirection; children: React.ReactElement }) {
  const { prepare } = useSlidingPuzzle();
  if (!React.isValidElement<Clickable>(children)) return children;
  const own = children.props.onClick;
  return React.cloneElement(children, {
    onClick: (event: React.MouseEvent<HTMLElement>) => {
      const plain = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
      // A click from the keyboard (detail 0) has no real point: the direction picks the corner
      if (plain) prepare(direction, event.detail > 0 ? { x: event.clientX, y: event.clientY } : undefined);
      own?.(event);
    },
  });
}

/**
 * Tells forward from back. With `order` (pages of a menu, steps) the position in it decides; without it, returning to
 * the page visited just before the current one counts as back and anything else as forward.
 */
export function usePuzzleDirection(
  key: string | number,
  options?: { order?: readonly (string | number)[] },
): PuzzleDirection {
  const memo = React.useRef<{ key: string | number; result: PuzzleDirection; visited: (string | number)[] }>({
    key,
    result: "forward",
    visited: [key],
  });
  const m = memo.current;
  if (!Object.is(m.key, key)) {
    const order = options?.order;
    let result: PuzzleDirection = "forward";
    if (order) {
      const a = order.indexOf(m.key);
      const b = order.indexOf(key);
      if (a >= 0 && b >= 0 && b < a) result = "back";
      m.visited = [key];
    } else if (m.visited.length > 1 && Object.is(m.visited[m.visited.length - 2], key)) {
      result = "back";
      m.visited.pop();
    } else {
      m.visited.push(key);
      if (m.visited.length > 64) m.visited.shift();
    }
    m.key = key;
    m.result = result;
  }
  return m.result;
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Helpers                                                                                                            */
/* ------------------------------------------------------------------------------------------------------------------ */

const MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function watchMotion(notify: () => void) {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};
  const media = window.matchMedia(MOTION_QUERY);
  media.addEventListener?.("change", notify);
  return () => media.removeEventListener?.("change", notify);
}

const motionReduced = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(MOTION_QUERY).matches;

const useLayoutSafe = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

const unit = (v: number) => (v <= 0 ? 0 : v >= 1 ? 1 : v);
const outCubic = (v: number) => 1 - Math.pow(1 - unit(v), 3);
const inOutQuad = (v: number) => {
  const x = unit(v);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
};

function bounded(value: number | undefined, lo: number, hi: number, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(hi, Math.max(lo, value)) : fallback;
}

function gridOf(value: readonly [number, number] | undefined, fallback: [number, number]): [number, number] {
  if (!Array.isArray(value) || value.length !== 2) return fallback;
  return [Math.round(bounded(value[0], 2, 6, fallback[0])), Math.round(bounded(value[1], 2, 6, fallback[1]))];
}

/** How long a copy taken by a link click stays usable, ms. */
const SHOT_TTL = 1500;
/** How long tiles shuffled by hand wait for the new key before the old page is put back together, ms. */
const KEY_WAIT = 1500;
/** A click made while the tiles moved still turns the page if they are home within this time (ms). */
const QUEUE_TTL = 2500;
/** Cut into tiles: seams open and the first tile drops out, ms. */
const CUT_MS = 120;
/** Last tile back in and seams closed, ms. */
const SEAL_MS = 160;
/** Old faces turn into new ones, tile after tile, ms (fade of one tile + spread of the wave). */
const TURN_FADE = 130;
const TURN_SPREAD = 90;
/** A tile let go early returns, ms. */
const RETURN_MS = 220;
/** Calm (reduced motion) cross-fade, ms. */
const CALM_MS = 260;

const NO_DRAG =
  "a,button,input,select,textarea,label,summary,option,video,audio,[contenteditable]:not([contenteditable='false']),[role='button'],[role='link'],[role='slider'],[role='tab'],[data-puzzle-nodrag]";

/** True when the point is over a glyph of text, where a press selects text as usual. */
function onGlyph(x: number, y: number) {
  const doc = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };
  try {
    let node: Node | null = null;
    let at = 0;
    if (typeof doc.caretPositionFromPoint === "function") {
      const hit = doc.caretPositionFromPoint(x, y);
      node = hit?.offsetNode ?? null;
      at = hit?.offset ?? 0;
    } else if (typeof doc.caretRangeFromPoint === "function") {
      const hit = doc.caretRangeFromPoint(x, y);
      node = hit?.startContainer ?? null;
      at = hit?.startOffset ?? 0;
    }
    if (!node || node.nodeType !== Node.TEXT_NODE) return false;
    const size = node.textContent?.length ?? 0;
    const probe = document.createRange();
    for (const i of [at - 1, at]) {
      if (i < 0 || i >= size) continue;
      probe.setStart(node, i);
      probe.setEnd(node, i + 1);
      for (const box of Array.from(probe.getClientRects())) {
        if (x >= box.left - 1 && x <= box.right + 1 && y >= box.top - 1 && y <= box.bottom + 1) return true;
      }
    }
  } catch {
    /* no caret api: treat as no text */
  }
  return false;
}

function opacityOf(colour: string) {
  if (!colour || colour === "transparent") return 0;
  const slash = colour.match(/\/\s*([\d.]+)(%?)\s*\)\s*$/);
  if (slash) return Number(slash[1]) / (slash[2] ? 100 : 1);
  const rgba = colour.match(/^rgba\(([^)]+)\)$/);
  if (rgba) {
    const bits = rgba[1]!.split(/[\s,]+/).filter(Boolean);
    if (bits.length === 4) return Number(bits[3]);
  }
  return 1;
}

/** Background the page sits on (its own and its ancestors' until an opaque one), so a tile never turns see-through. */
function backingOf(el: HTMLElement) {
  const stack: string[] = [];
  for (let node: HTMLElement | null = el; node; node = node.parentElement) {
    const colour = getComputedStyle(node).backgroundColor;
    const a = opacityOf(colour);
    if (a <= 0) continue;
    stack.push(colour);
    if (a >= 0.995) break;
  }
  if (!stack.length || opacityOf(stack[stack.length - 1]!) < 0.995) stack.push("Canvas");
  const base = stack.pop()!;
  return [...stack.map((c) => `linear-gradient(${c}, ${c})`), base].join(", ");
}

/** A cloned canvas starts blank: paint the live one into it. */
function paintCanvases(live: ParentNode, copy: ParentNode) {
  const from = live.querySelectorAll("canvas");
  copy.querySelectorAll("canvas").forEach((canvas, i) => {
    const src = from[i];
    if (!src || !canvas.width || !canvas.height) return;
    try {
      canvas.getContext("2d")?.drawImage(src, 0, 0);
    } catch {
      /* tainted or lost: stays blank */
    }
  });
}

/** Makes a deep copy safe to show many times: no ids or form names, still frames for video, empty boxes for frames. */
function tame(live: HTMLElement, copy: HTMLElement) {
  paintCanvases(live, copy);
  const videos = live.querySelectorAll("video");
  copy.querySelectorAll("video").forEach((video, i) => {
    const src = videos[i];
    const still = document.createElement("canvas");
    still.className = video.className;
    still.style.cssText = video.style.cssText;
    still.width = src?.videoWidth || src?.clientWidth || 1;
    still.height = src?.videoHeight || src?.clientHeight || 1;
    try {
      if (src) still.getContext("2d")?.drawImage(src, 0, 0, still.width, still.height);
    } catch {
      /* cross-origin: blank frame */
    }
    video.replaceWith(still);
  });
  const frames = live.querySelectorAll("iframe,object,embed");
  copy.querySelectorAll("iframe,object,embed").forEach((frame, i) => {
    const src = frames[i] as HTMLElement | undefined;
    const box = document.createElement("div");
    box.className = (frame as HTMLElement).className;
    box.style.cssText = (frame as HTMLElement).style.cssText;
    box.style.width = `${src?.offsetWidth ?? 0}px`;
    box.style.height = `${src?.offsetHeight ?? 0}px`;
    frame.replaceWith(box);
  });
  for (const el of [copy, ...Array.from(copy.querySelectorAll<HTMLElement>("[id],[name],[autofocus],[autoplay]"))]) {
    el.removeAttribute("id");
    el.removeAttribute("autofocus");
    el.removeAttribute("autoplay");
    if (/^(INPUT|SELECT|TEXTAREA|BUTTON|FORM|OUTPUT|FIELDSET)$/.test(el.tagName)) el.removeAttribute("name");
  }
  copy.setAttribute("aria-hidden", "true");
}

/** Cells next to `cell` in a cols × rows grid: left, right, up, down. */
function besides(cell: number, cols: number, rows: number) {
  const c = cell % cols;
  const r = Math.floor(cell / cols);
  const out: number[] = [];
  if (c > 0) out.push(cell - 1);
  if (c < cols - 1) out.push(cell + 1);
  if (r > 0) out.push(cell - cols);
  if (r < rows - 1) out.push(cell + cols);
  return out;
}

/**
 * A shuffle of real puzzle moves: each step slides a tile next to the hole into it. Never undoes the move just made,
 * and prefers cells the hole has not visited lately, so the tiles really travel.
 */
function shuffle(hole: number, count: number, cols: number, rows: number, at: number[], skip: number | null) {
  const steps: { tile: number; from: number; to: number }[] = [];
  const lately = [hole];
  let gap = hole;
  let undo = skip;
  for (let i = 0; i < count; i++) {
    const options = besides(gap, cols, rows).filter((c) => c !== undo);
    if (!options.length) break;
    const fresh = options.filter((c) => !lately.includes(c));
    const pool = fresh.length ? fresh : options;
    const pick = pool[Math.floor(Math.random() * pool.length)]!;
    const tile = at[pick]!;
    steps.push({ tile, from: pick, to: gap });
    at[gap] = tile;
    at[pick] = -1;
    undo = gap;
    gap = pick;
    lately.push(gap);
    if (lately.length > 4) lately.shift();
  }
  return steps;
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Engine                                                                                                             */
/* ------------------------------------------------------------------------------------------------------------------ */

/** The visible part of the wrapper: top and height in the wrapper's own px, top in viewport px. */
type Region = { top: number; height: number; viewTop: number };

type Shot = { page: HTMLElement; region: Region; offsetTop: number; offsetLeft: number; backing: string; at: number };

type Tile = {
  id: number;
  wrap: HTMLDivElement;
  shadow: HTMLDivElement;
  clip: HTMLDivElement;
  bevel: HTMLDivElement;
  face: HTMLDivElement | null;
  x: number;
  y: number;
  lifted: boolean;
};

type Board = {
  el: HTMLDivElement;
  tiles: Tile[];
  cols: number;
  rows: number;
  cw: number;
  ch: number;
  height: number;
  viewTop: number;
  /** Calm version: one sheet that fades. */
  calm: boolean;
};

type Move = { tile: number; from: number; to: number; start: number; dur: number; p0: number };

type Phase = "idle" | "hand" | "return" | "run" | "calm";

type Settings = {
  direction: PuzzleDirection;
  grid: [number, number];
  compactGrid: [number, number];
  compactBelow: number;
  moves: number;
  duration: number;
  gap: number;
  reduced: boolean;
  onTurn?: (direction: PuzzleDirection) => void;
  tapToTurn: boolean;
  hints: boolean;
  capturePopState: boolean;
  onScrambled?: (key: string | number) => void;
  onComplete?: (key: string | number) => void;
};

type Parts = {
  root: () => HTMLDivElement | null;
  content: () => HTMLDivElement | null;
  stage: () => HTMLDivElement | null;
  tray: () => HTMLDivElement | null;
  seams: () => HTMLDivElement | null;
  cursor: () => HTMLDivElement | null;
  settings: () => Settings;
  onScreen: () => boolean;
};

type Press = {
  id: number;
  x0: number;
  y0: number;
  cell: number;
  onText: boolean;
  touch: boolean;
  at: number;
  /** "tile": a tile follows the pointer; "nudge": no neighbour that way (or calm mode), only the outline gives. */
  mode: "wait" | "tile" | "nudge";
  axis: "x" | "y";
  sign: 1 | -1;
  hole: number;
  offset: number;
  samples: { t: number; v: number }[];
};

function createPuzzle(parts: Parts) {
  let phase: Phase = "idle";
  let board: Board | null = null;
  let raf = 0;
  let moves: Move[] = [];
  let scramble: Move[] = [];
  let step = 80;
  let moveDur = 110;
  let hole = -1;
  let cutAt = 0;
  let sealAt: number | null = null;
  let endAt: number | null = null;
  let turnAt: number | null = null;
  let turnRank: number[] = [];
  let scrambleEnd = 0;
  let solving = false;
  let keyIn = false;
  let keyAt = 0;
  let newKey: string | number | null = null;
  let faced = false;
  let shot: Shot | null = null;
  let primed: { direction: PuzzleDirection; point?: PuzzlePoint; at: number } | null = null;
  let hidLive = false;
  let hadFocus = false;
  let press: Press | null = null;
  // A press that came while the tiles were still moving: it may not start a drag, but it must not select text either,
  // and a short click or tap made then is kept and turns the page as soon as the tiles are home
  let early: { id: number; x0: number; y0: number; at: number } | null = null;
  let queued: { point: PuzzlePoint; at: number } | null = null;
  let returnFrom = { at: 0, offset: 0, lift: 1 };
  let lastLift = -1;
  let hintTimer = 0;

  const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

  function zoomOf(root: HTMLElement, rect: DOMRect) {
    // The host page may scale the preview (CSS zoom or a transform): divide it out of pointer coordinates
    return root.offsetWidth > 0 && rect.width > 0 ? rect.width / root.offsetWidth : 1;
  }

  function region(): Region | null {
    const root = parts.root();
    if (!root) return null;
    const rect = root.getBoundingClientRect();
    const zoom = zoomOf(root, rect);
    const viewH = document.documentElement.clientHeight || window.innerHeight;
    const top = Math.max(rect.top, 0);
    const bottom = Math.min(rect.bottom, viewH);
    if (bottom - top < 8 || root.offsetHeight < 8) return null;
    return { top: (top - rect.top) / zoom, height: (bottom - top) / zoom, viewTop: top };
  }

  function gridNow(): [number, number] {
    const root = parts.root();
    const s = parts.settings();
    return root && root.offsetWidth < s.compactBelow ? s.compactGrid : s.grid;
  }

  function copyPage(): Shot | null {
    const content = parts.content();
    const area = region();
    if (!content || !area) return null;
    const page = content.cloneNode(true) as HTMLDivElement;
    tame(content, page);
    const st = page.style;
    st.position = "absolute";
    st.width = `${content.offsetWidth}px`;
    st.height = `${content.offsetHeight}px`;
    st.margin = "0";
    st.visibility = "visible";
    st.pointerEvents = "none";
    return {
      page,
      region: area,
      offsetTop: content.offsetTop,
      offsetLeft: content.offsetLeft,
      backing: backingOf(content),
      at: now(),
    };
  }

  /** Places one copy of the page inside a tile so that the tile shows its own cell of it. */
  function seat(page: HTMLElement, s: Shot, regionTop: number, cell: number, cols: number, cw: number, ch: number) {
    page.style.left = `${(s.offsetLeft - (cell % cols) * cw).toFixed(2)}px`;
    page.style.top = `${(s.offsetTop - regionTop - Math.floor(cell / cols) * ch).toFixed(2)}px`;
  }

  function build(s: Shot, calm: boolean): Board | null {
    const stage = parts.stage();
    const root = parts.root();
    if (!stage || !root) return null;
    const [cols, rows] = calm ? [1, 1] : gridNow();
    const width = root.offsetWidth;
    const H = s.region.height;
    const cw = width / cols;
    const ch = H / rows;
    const el = document.createElement("div");
    el.style.cssText = `position:absolute;left:0;width:${width}px;height:${H.toFixed(2)}px;`;
    const tiles: Tile[] = [];
    for (let id = 0; id < cols * rows; id++) {
      const wrap = document.createElement("div");
      // A hair larger than its cell, so no hairline shows between closed tiles
      wrap.style.cssText = `position:absolute;left:0;top:0;width:${(cw + 0.6).toFixed(2)}px;height:${(ch + 0.6).toFixed(2)}px;will-change:transform;transform-origin:50% 50%;z-index:1;`;
      const shadow = document.createElement("div");
      shadow.style.cssText =
        "position:absolute;inset:0;border-radius:6px;opacity:0;box-shadow:0 1px 2px rgba(0,0,0,0.22),0 8px 18px -8px rgba(0,0,0,0.4);";
      const clip = document.createElement("div");
      clip.style.cssText = "position:absolute;inset:0;overflow:hidden;";
      clip.style.background = s.backing;
      const page = id === 0 ? s.page : (s.page.cloneNode(true) as HTMLElement);
      if (id > 0) paintCanvases(s.page, page);
      seat(page, s, s.region.top, id, cols, cw, ch);
      const bevel = document.createElement("div");
      bevel.style.cssText =
        "position:absolute;inset:0;border-radius:6px;opacity:0;pointer-events:none;box-shadow:inset 0 1px 0 rgba(255,255,255,0.45),inset 0 -1px 0 rgba(0,0,0,0.18),inset 0 0 0 1px rgba(0,0,0,0.1);";
      clip.append(page, bevel);
      wrap.append(shadow, clip);
      el.appendChild(wrap);
      const x = (id % cols) * cw;
      const y = Math.floor(id / cols) * ch;
      wrap.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0px)`;
      tiles.push({ id, wrap, shadow, clip, bevel, face: null, x, y, lifted: false });
    }
    stage.appendChild(el);
    lastLift = -1;
    return { el, tiles, cols, rows, cw, ch, height: H, viewTop: s.region.viewTop, calm };
  }

  const cellX = (b: Board, cell: number) => (cell % b.cols) * b.cw;
  const cellY = (b: Board, cell: number) => Math.floor(cell / b.cols) * b.ch;

  /** Keeps the board where it was on screen when it was copied, even if the page scrolls (a router scrolls to top). */
  function pin() {
    const root = parts.root();
    const tray = parts.tray();
    if (!root) return;
    const rect = root.getBoundingClientRect();
    const zoom = zoomOf(root, rect);
    let top = 0;
    if (board) {
      top = (board.viewTop - rect.top) / zoom;
      board.el.style.top = `${top.toFixed(2)}px`;
    }
    if (tray) {
      const show = Boolean(board) && hidLive;
      tray.style.display = show ? "block" : "none";
      if (show && board) {
        tray.style.top = `${top.toFixed(2)}px`;
        tray.style.height = `${board.height.toFixed(2)}px`;
      }
    }
  }

  function setLive(hidden: boolean) {
    const content = parts.content();
    hidLive = hidden;
    if (content) content.style.visibility = hidden ? "hidden" : "";
  }

  function setBusy(busy: boolean) {
    const root = parts.root();
    if (!root) return;
    if (busy) root.setAttribute("aria-busy", "true");
    else root.removeAttribute("aria-busy");
  }

  function hideHints() {
    const seams = parts.seams();
    const cursor = parts.cursor();
    if (seams) seams.style.opacity = "0";
    if (cursor) cursor.style.opacity = "0";
  }

  /** Seams open by `lift` (0–1); the hole tile drops out by the same amount. */
  function applyLift(lift: number) {
    if (!board || board.calm || Math.abs(lift - lastLift) < 0.001) return;
    lastLift = lift;
    const g = (parts.settings().gap * lift) / 2;
    const r = 6 * lift;
    for (const tile of board.tiles) {
      const clip = `inset(${g.toFixed(2)}px round ${r.toFixed(2)}px)`;
      tile.clip.style.clipPath = clip;
      tile.clip.style.setProperty("-webkit-clip-path", clip);
      tile.shadow.style.inset = `${g.toFixed(2)}px`;
      tile.shadow.style.opacity = lift.toFixed(3);
      tile.bevel.style.inset = `${g.toFixed(2)}px`;
      tile.bevel.style.opacity = (lift * 0.9).toFixed(3);
      if (tile.id === hole) {
        tile.wrap.style.opacity = (1 - lift).toFixed(3);
        tile.wrap.style.scale = (0.86 + 0.14 * (1 - lift)).toFixed(3);
      }
    }
  }

  function place(tile: Tile, x: number, y: number, moving: boolean) {
    if (Math.abs(tile.x - x) > 0.01 || Math.abs(tile.y - y) > 0.01) {
      tile.x = x;
      tile.y = y;
      tile.wrap.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0px)`;
    }
    if (tile.lifted !== moving) {
      tile.lifted = moving;
      tile.wrap.style.zIndex = moving ? "3" : "1";
      tile.shadow.style.boxShadow = moving
        ? "0 2px 4px rgba(0,0,0,0.24),0 16px 28px -10px rgba(0,0,0,0.5)"
        : "0 1px 2px rgba(0,0,0,0.22),0 8px 18px -8px rgba(0,0,0,0.4)";
    }
  }

  /** Where every tile is at time t: home, then each move that has begun, in order. */
  function applyMoves(t: number) {
    if (!board) return;
    const b = board;
    const xs = b.tiles.map((tile) => cellX(b, tile.id));
    const ys = b.tiles.map((tile) => cellY(b, tile.id));
    const busy = b.tiles.map(() => false);
    for (const m of moves) {
      if (t < m.start) break;
      const u = m.dur > 0 ? unit((t - m.start) / m.dur) : 1;
      const e = m.p0 + (1 - m.p0) * inOutQuad(u);
      xs[m.tile] = cellX(b, m.from) + (cellX(b, m.to) - cellX(b, m.from)) * e;
      ys[m.tile] = cellY(b, m.from) + (cellY(b, m.to) - cellY(b, m.from)) * e;
      busy[m.tile] = u < 1;
    }
    for (const tile of b.tiles) place(tile, xs[tile.id]!, ys[tile.id]!, busy[tile.id]!);
  }

  /** The new page's faces, one copy per tile, hidden until their tile turns. */
  function takeFaces() {
    const root = parts.root();
    if (!board || !root) return;
    const s = copyPage();
    if (!s) return;
    const rect = root.getBoundingClientRect();
    const regionTop = (board.viewTop - rect.top) / zoomOf(root, rect);
    for (const tile of board.tiles) {
      const face = document.createElement("div");
      face.style.cssText = "position:absolute;inset:0;opacity:0;";
      face.style.background = s.backing;
      const page = tile.id === 0 ? s.page : (s.page.cloneNode(true) as HTMLElement);
      if (tile.id > 0) paintCanvases(s.page, page);
      seat(page, s, regionTop, tile.id, board.cols, board.cw, board.ch);
      face.appendChild(page);
      tile.clip.insertBefore(face, tile.bevel);
      tile.face = face;
    }
    faced = true;
  }

  function timing(count: number) {
    const s = parts.settings();
    const budget = s.duration - CUT_MS - SEAL_MS - (TURN_FADE + TURN_SPREAD) * 0.6;
    step = Math.max(36, budget / (2 * count + 0.8));
    moveDur = step * 1.4;
  }

  function schedule(from: number, steps: { tile: number; from: number; to: number }[], first: number) {
    steps.forEach((m, i) => {
      const move = { ...m, start: from + (first + i) * step, dur: moveDur, p0: 0 };
      moves.push(move);
      scramble.push(move);
    });
    const last = moves[moves.length - 1];
    scrambleEnd = last ? last.start + last.dur : from;
  }

  /** Same moves backwards: with `turn`, the faces turn to the new page first. */
  function solve(t: number, turn: boolean) {
    if (!board) return;
    solving = true;
    const b = board;
    if (turn) {
      turnAt = t;
      // The wave of turning faces starts at the empty cell and spreads out
      const empty = scramble[scramble.length - 1]?.from ?? hole;
      const hx = cellX(b, empty) + b.cw / 2;
      const hy = cellY(b, empty) + b.ch / 2;
      const where = b.tiles.map((tile) => Math.hypot(tile.x + b.cw / 2 - hx, tile.y + b.ch / 2 - hy));
      const order = b.tiles.map((tile) => tile.id).sort((a, c) => where[a]! - where[c]!);
      turnRank = b.tiles.map(() => 0);
      order.forEach((id, rank) => {
        turnRank[id] = order.length > 1 ? rank / (order.length - 1) : 0;
      });
      if (newKey !== null) parts.settings().onScrambled?.(newKey);
    }
    const begin = t + (turn ? (TURN_FADE + TURN_SPREAD) * 0.6 : 0);
    const back = scramble.slice().reverse();
    back.forEach((m, i) => {
      moves.push({ tile: m.tile, from: m.to, to: m.from, start: begin + i * step, dur: moveDur, p0: 0 });
    });
    const last = moves[moves.length - 1];
    sealAt = last ? last.start + last.dur - SEAL_MS * 0.3 : begin;
    endAt = sealAt + SEAL_MS;
  }

  function loop() {
    if (!raf && typeof window !== "undefined") raf = window.requestAnimationFrame(tick);
  }

  function finish() {
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
    const done = keyIn && (phase === "calm" || (solving && turnAt !== null)) ? newKey : null;
    board?.el.remove();
    board = null;
    moves = [];
    scramble = [];
    solving = false;
    sealAt = null;
    endAt = null;
    turnAt = null;
    faced = false;
    keyIn = false;
    newKey = null;
    hole = -1;
    setLive(false);
    pin();
    setBusy(false);
    phase = "idle";
    endPress();
    const content = parts.content();
    if (hadFocus && content && (!document.activeElement || document.activeElement === document.body)) {
      content.focus({ preventScroll: true });
    }
    hadFocus = false;
    if (done !== null) parts.settings().onComplete?.(done);
    if (queued) {
      // After the current call stack, so a key change that called finish() can start its own run first
      window.setTimeout(() => {
        const q = queued;
        queued = null;
        if (q && phase === "idle" && now() - q.at < QUEUE_TTL) commit("forward", q.point);
      }, 0);
    }
  }

  function tick() {
    raf = 0;
    const t = now();
    pin();
    if (!board) return finish();
    if (phase === "calm") {
      const u = unit((t - cutAt) / CALM_MS);
      board.el.style.opacity = String(1 - inOutQuad(u));
      if (u >= 1 && keyIn) return finish();
      if (u >= 1 && !keyIn && t - cutAt > CALM_MS + KEY_WAIT) return finish();
      return loop();
    }
    if (phase === "hand") {
      applyLift(outCubic((t - cutAt) / CUT_MS));
      if (press?.mode === "tile") {
        const tile = board.tiles[press.cell]!;
        const x = cellX(board, press.cell) + (press.axis === "x" ? press.sign * press.offset : 0);
        const y = cellY(board, press.cell) + (press.axis === "y" ? press.sign * press.offset : 0);
        place(tile, x, y, true);
      }
      if (t - cutAt < CUT_MS) loop();
      return;
    }
    if (phase === "return") {
      const u = unit((t - returnFrom.at) / RETURN_MS);
      const e = inOutQuad(u);
      applyLift(returnFrom.lift * (1 - e));
      if (press) {
        const tile = board.tiles[press.cell]!;
        const off = returnFrom.offset * (1 - e);
        place(
          tile,
          cellX(board, press.cell) + (press.axis === "x" ? press.sign * off : 0),
          cellY(board, press.cell) + (press.axis === "y" ? press.sign * off : 0),
          u < 1,
        );
      }
      if (u >= 1) return finish();
      return loop();
    }
    if (phase !== "run") return finish();

    // Seams: open at the cut, close at the seal
    applyLift(sealAt !== null && t >= sealAt ? 1 - inOutQuad((t - sealAt) / SEAL_MS) : outCubic((t - cutAt) / CUT_MS));
    // The new page has rendered by the frame after the key came: copy its faces
    if (keyIn && !faced && t - keyAt > 1) takeFaces();
    if (!solving) {
      if (faced && t >= scrambleEnd - TURN_FADE * 0.4) solve(Math.max(t, scrambleEnd - TURN_FADE * 0.4), true);
      else if (!keyIn && t >= scrambleEnd + KEY_WAIT) solve(t, false);
    }
    applyMoves(t);
    if (turnAt !== null) {
      for (const tile of board.tiles) {
        if (!tile.face) continue;
        const u = unit((t - turnAt - TURN_SPREAD * (turnRank[tile.id] ?? 0)) / TURN_FADE);
        tile.face.style.opacity = inOutQuad(u).toFixed(3);
      }
    }
    if (endAt !== null && t >= endAt) return finish();
    loop();
  }

  function pickDirection(fallback: PuzzleDirection) {
    const fresh = primed && now() - primed.at < SHOT_TTL ? primed : null;
    primed = null;
    return { direction: fresh?.direction ?? fallback, point: fresh?.point };
  }

  /** The cell under a viewport point, clamped to the board (a link above the page opens the hole in the top row). */
  function cellAt(b: { cols: number; rows: number; cw: number; ch: number }, area: Region, point: PuzzlePoint) {
    const root = parts.root();
    if (!root) return 0;
    const rect = root.getBoundingClientRect();
    const zoom = zoomOf(root, rect);
    const x = (point.x - rect.left) / zoom;
    const y = (point.y - rect.top) / zoom - area.top;
    const c = Math.min(b.cols - 1, Math.max(0, Math.floor(x / b.cw)));
    const r = Math.min(b.rows - 1, Math.max(0, Math.floor(y / b.ch)));
    return r * b.cols + c;
  }

  function startRun(s: Shot, direction: PuzzleDirection, point?: PuzzlePoint) {
    const set = parts.settings();
    board = build(s, set.reduced);
    if (!board) return false;
    cutAt = now();
    setBusy(true);
    hideHints();
    if (board.calm) {
      phase = "calm";
      pin();
      loop();
      return true;
    }
    hole = point ? cellAt(board, s.region, point) : direction === "back" ? 0 : board.cols * board.rows - 1;
    const at = board.tiles.map((tile) => tile.id);
    at[hole] = -1;
    timing(set.moves);
    moves = [];
    scramble = [];
    schedule(cutAt + CUT_MS * 0.7, shuffle(hole, set.moves, board.cols, board.rows, at, null), 0);
    phase = "run";
    setLive(true);
    applyLift(0);
    pin();
    loop();
    return true;
  }

  /** Called while the old view is still in the DOM, right before the wrapper renders the new one. */
  function keyChange(key: string | number) {
    const content = parts.content();
    const set = parts.settings();
    if (!parts.onScreen() || document.hidden || !content) {
      // Off screen or in a hidden tab the swap is instant
      shot = null;
      primed = null;
      if (phase !== "idle") finish();
      return;
    }
    if ((phase === "run" || phase === "calm") && !keyIn && board) {
      // Tiles moved by hand were waiting for this key
      keyIn = true;
      keyAt = now();
      newKey = key;
      if (phase === "calm") setLive(false);
      return;
    }
    if (phase === "hand" && press?.mode === "tile" && board) {
      // The key changed while a tile was held: let it slide in and carry on
      const p = press;
      takeHand(p, p.sign < 0 ? "forward" : "back", false);
      keyIn = true;
      keyAt = now();
      newKey = key;
      hadFocus = content.contains(document.activeElement);
      return;
    }
    if (phase !== "idle") finish();
    const s = shot && now() - shot.at < SHOT_TTL ? shot : copyPage();
    shot = null;
    const { direction, point } = pickDirection(set.direction);
    if (!s) return;
    hadFocus = content.contains(document.activeElement);
    if (!startRun(s, direction, point)) return;
    keyIn = true;
    keyAt = now();
    newKey = key;
    if (phase === "calm") setLive(false);
  }

  function prepare(direction?: PuzzleDirection, point?: PuzzlePoint) {
    primed = { direction: direction ?? parts.settings().direction, point, at: now() };
    if (phase !== "idle") return;
    shot = copyPage();
  }

  /** A held tile is let go past the threshold (or the key changed): it slides into the hole, the shuffle carries on. */
  function takeHand(p: Press, direction: PuzzleDirection, ask: boolean) {
    const set = parts.settings();
    if (!board) return;
    const b = board;
    const span = p.axis === "x" ? b.cw : b.ch;
    const p0 = unit(p.offset / span);
    const t = now();
    timing(set.moves);
    const first: Move = { tile: p.cell, from: p.cell, to: p.hole, start: t, dur: moveDur * Math.max(0.4, 1 - p0), p0 };
    moves = [first];
    scramble = [{ ...first, p0: 0 }];
    const at = b.tiles.map((tile) => tile.id);
    at[p.hole] = p.cell;
    at[p.cell] = -1;
    // The hole is now where the held tile came from
    const rest = shuffle(p.cell, set.moves - 1, b.cols, b.rows, at, p.hole);
    const base = t + first.dur * 0.7;
    rest.forEach((m, i) => {
      const move = { ...m, start: base + i * step, dur: moveDur, p0: 0 };
      moves.push(move);
      scramble.push(move);
    });
    const last = moves[moves.length - 1]!;
    scrambleEnd = last.start + last.dur;
    keyIn = false;
    newKey = null;
    phase = "run";
    endPress();
    if (ask) set.onTurn?.(direction);
    loop();
  }

  /** Turns the page from the control, a tap or the keyboard. */
  function commit(direction: PuzzleDirection, point?: PuzzlePoint) {
    const set = parts.settings();
    if (!set.onTurn || phase !== "idle") return;
    primed = { direction, point, at: now() };
    set.onTurn(direction);
  }

  function noSelect(on: boolean) {
    const root = parts.root();
    if (!root) return;
    root.style.userSelect = on ? "none" : "";
    root.style.setProperty("-webkit-user-select", on ? "none" : "");
  }

  function endPress() {
    const root = parts.root();
    if (press && root?.hasPointerCapture?.(press.id)) {
      try {
        root.releasePointerCapture(press.id);
      } catch {
        /* already released */
      }
    }
    if (root) root.style.cursor = "";
    press = null;
    noSelect(Boolean(early));
    const cursor = parts.cursor();
    if (cursor) cursor.style.translate = "";
  }

  function local(event: PointerEvent) {
    const root = parts.root();
    const area = region();
    if (!root || !area) return null;
    const rect = root.getBoundingClientRect();
    const zoom = zoomOf(root, rect);
    const [cols, rows] = gridNow();
    const cw = root.offsetWidth / cols;
    const ch = area.height / rows;
    const x = (event.clientX - rect.left) / zoom;
    const y = (event.clientY - rect.top) / zoom - area.top;
    const c = Math.min(cols - 1, Math.max(0, Math.floor(x / cw)));
    const r = Math.min(rows - 1, Math.max(0, Math.floor(y / ch)));
    return { zoom, area, cols, rows, cw, ch, x, y, cell: r * cols + c, c, r };
  }

  /** Seams around the pointer and the outline of the tile under it, with arrows to the sides it can slide to. */
  function showHints(event: PointerEvent, full = false) {
    const set = parts.settings();
    const seams = parts.seams();
    const cursor = parts.cursor();
    if (!seams || !cursor || !set.hints || phase !== "idle") return;
    const at = local(event);
    if (!at) return;
    seams.style.top = `${at.area.top.toFixed(2)}px`;
    seams.style.height = `${at.area.height.toFixed(2)}px`;
    seams.style.backgroundSize = `${at.cw.toFixed(2)}px ${at.ch.toFixed(2)}px`;
    const reach = Math.max(at.cw, at.ch) * 1.7;
    const mask = full
      ? "none"
      : `radial-gradient(${reach.toFixed(0)}px circle at ${at.x.toFixed(1)}px ${at.y.toFixed(1)}px, #000 0%, #000 35%, rgba(0,0,0,0.45) 65%, transparent 100%)`;
    seams.style.setProperty("mask-image", mask);
    seams.style.setProperty("-webkit-mask-image", mask);
    seams.style.opacity = "1";
    if (full) {
      cursor.style.opacity = "0";
      return;
    }
    cursor.style.width = `${at.cw.toFixed(2)}px`;
    cursor.style.height = `${at.ch.toFixed(2)}px`;
    cursor.style.transform = `translate3d(${(at.c * at.cw).toFixed(2)}px, ${(at.area.top + at.r * at.ch).toFixed(2)}px, 0px)`;
    const ways = { left: at.c > 0, right: at.c < at.cols - 1, up: at.r > 0, down: at.r < at.rows - 1 };
    cursor.querySelectorAll<HTMLElement>("[data-way]").forEach((arrow) => {
      arrow.style.opacity = ways[arrow.dataset.way as keyof typeof ways] ? "1" : "0";
    });
    cursor.style.opacity = "1";
  }

  function pointerDown(event: PointerEvent) {
    const set = parts.settings();
    const root = parts.root();
    if (!set.onTurn || !root || press) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target || target.closest(NO_DRAG)) return;
    if (phase !== "idle") {
      early = { id: event.pointerId, x0: event.clientX, y0: event.clientY, at: now() };
      noSelect(true);
      if (event.pointerType === "mouse") event.preventDefault();
      return;
    }
    const at = local(event);
    if (!at) return;
    const onText = event.pointerType === "mouse" && onGlyph(event.clientX, event.clientY);
    // A press off text must not select the page's text on its way
    if (!onText) noSelect(true);
    press = {
      id: event.pointerId,
      x0: event.clientX,
      y0: event.clientY,
      cell: at.cell,
      onText,
      touch: event.pointerType === "touch",
      at: now(),
      mode: "wait",
      axis: "x",
      sign: 1,
      hole: -1,
      offset: 0,
      samples: [],
    };
    if (press.touch) {
      window.clearTimeout(hintTimer);
      showHints(event);
    }
  }

  function pointerMove(event: PointerEvent) {
    const root = parts.root();
    const set = parts.settings();
    if (!root) return;
    if (!press) {
      if (event.pointerType !== "touch") hover(event);
      return;
    }
    if (event.pointerId !== press.id || phase === "return") return;
    const rect = root.getBoundingClientRect();
    const zoom = zoomOf(root, rect);
    const dx = (event.clientX - press.x0) / zoom;
    const dy = (event.clientY - press.y0) / zoom;
    if (press.mode === "wait") {
      const far = Math.max(Math.abs(dx), Math.abs(dy));
      if (far < (press.onText ? 10 : 6)) return;
      const axis: "x" | "y" = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
      // From text, only a clearly straight pull moves a tile; anything else stays a text selection
      if (press.onText && Math.min(Math.abs(dx), Math.abs(dy)) * 1.5 > far) return;
      const at = local(event);
      if (!at) return;
      const sign: 1 | -1 = (axis === "x" ? dx : dy) < 0 ? -1 : 1;
      const c = press.cell % at.cols;
      const r = Math.floor(press.cell / at.cols);
      const nc = axis === "x" ? c + sign : c;
      const nr = axis === "y" ? r + sign : r;
      const inside = nc >= 0 && nc < at.cols && nr >= 0 && nr < at.rows;
      press.axis = axis;
      press.sign = sign;
      noSelect(true);
      window.getSelection?.()?.removeAllRanges();
      try {
        root.setPointerCapture(press.id);
      } catch {
        /* the pointer is gone */
      }
      root.style.cursor = "grabbing";
      if (inside && !set.reduced) {
        const s = copyPage();
        const b = s ? build(s, false) : null;
        if (!s || !b) {
          endPress();
          return;
        }
        board = b;
        hole = nr * b.cols + nc;
        press.hole = hole;
        press.mode = "tile";
        hadFocus = Boolean(parts.content()?.contains(document.activeElement));
        hideHints();
        cutAt = now();
        phase = "hand";
        setLive(true);
        setBusy(true);
        applyLift(0);
        pin();
        loop();
      } else {
        press.mode = "nudge";
      }
    }
    event.preventDefault();
    if (press.onText) window.getSelection?.()?.removeAllRanges();
    const along = press.axis === "x" ? dx : dy;
    const t = now();
    press.samples.push({ t, v: along });
    while (press.samples.length > 2 && t - press.samples[0]!.t > 90) press.samples.shift();
    if (press.mode === "tile" && board) {
      const span = press.axis === "x" ? board.cw : board.ch;
      press.offset = Math.min(span, Math.max(0, along * press.sign));
      const tile = board.tiles[press.cell]!;
      place(
        tile,
        cellX(board, press.cell) + (press.axis === "x" ? press.sign * press.offset : 0),
        cellY(board, press.cell) + (press.axis === "y" ? press.sign * press.offset : 0),
        true,
      );
    } else {
      // No neighbour that way, or the calm version: the outline gives a little, like a tile against the frame
      const cursor = parts.cursor();
      const give = Math.sign(along) * Math.min(16, Math.abs(along) * 0.25);
      press.offset = along;
      if (cursor && set.hints) {
        cursor.style.translate = press.axis === "x" ? `${give.toFixed(1)}px 0px` : `0px ${give.toFixed(1)}px`;
        cursor.style.opacity = "1";
      }
    }
  }

  function pointerUp(event: PointerEvent) {
    if (early && event.pointerId === early.id) {
      const e = early;
      early = null;
      if (!press) noSelect(false);
      if (
        event.type !== "pointercancel" &&
        parts.settings().tapToTurn &&
        now() - e.at < 450 &&
        Math.hypot(event.clientX - e.x0, event.clientY - e.y0) < 10
      ) {
        if (phase === "idle") commit("forward", { x: event.clientX, y: event.clientY });
        else queued = { point: { x: event.clientX, y: event.clientY }, at: now() };
      }
      return;
    }
    if (!press || event.pointerId !== press.id || phase === "return") return;
    const p = press;
    const set = parts.settings();
    const cancelled = event.type === "pointercancel";
    if (p.touch) {
      window.clearTimeout(hintTimer);
      hintTimer = window.setTimeout(hideHints, 700);
    }
    if (p.mode === "wait") {
      endPress();
      // A plain click or tap opens the hole under it and turns forward (a long press is left alone); on the letters,
      // only while it has not selected anything
      if (
        !cancelled &&
        (!p.onText || window.getSelection?.()?.isCollapsed !== false) &&
        set.tapToTurn &&
        now() - p.at < 450 &&
        Math.hypot(event.clientX - p.x0, event.clientY - p.y0) < 10
      ) {
        commit("forward", { x: event.clientX, y: event.clientY });
      }
      return;
    }
    const first = p.samples[0];
    const last = p.samples[p.samples.length - 1];
    const speed = first && last && last.t > first.t ? (last.v - first.v) / (last.t - first.t) : 0;
    const direction: PuzzleDirection = p.sign < 0 ? "forward" : "back";
    if (p.mode === "nudge") {
      endPress();
      if (!cancelled && (Math.abs(p.offset) > 48 || Math.abs(speed) > 0.6)) commit(direction);
      return;
    }
    if (!board) return endPress();
    const span = p.axis === "x" ? board.cw : board.ch;
    const flick = Math.abs(speed) > 0.5 && Math.sign(speed) === p.sign && p.offset > 4;
    if (!cancelled && (p.offset >= span * 0.32 || flick)) {
      takeHand(p, direction, true);
    } else {
      phase = "return";
      returnFrom = { at: now(), offset: p.offset, lift: Math.max(0, lastLift) };
      const root = parts.root();
      if (root?.hasPointerCapture?.(p.id)) root.releasePointerCapture(p.id);
      noSelect(false);
      if (root) root.style.cursor = "";
      loop();
    }
  }

  function hover(event: PointerEvent) {
    const set = parts.settings();
    const root = parts.root();
    if (!root) return;
    const el = event.target instanceof Element ? event.target : null;
    if (set.onTurn && phase === "idle") {
      const plain = el && !el.closest(NO_DRAG) && !onGlyph(event.clientX, event.clientY);
      root.style.cursor = plain ? "grab" : "";
    }
    if (el?.closest("[data-puzzle-control]")) return;
    showHints(event);
  }

  function pointerLeave(event: PointerEvent) {
    if (event.pointerType === "touch") return;
    hideHints();
    const root = parts.root();
    if (root && !press) root.style.cursor = "";
  }

  /** Mouse over the control: the whole grid of seams shows, so the page reads as a puzzle. */
  function peek(event: PointerEvent | null) {
    if (!event) return hideHints();
    showHints(event, true);
  }

  function interrupt() {
    if (phase !== "idle") finish();
  }

  function destroy() {
    window.clearTimeout(hintTimer);
    keyIn = false;
    newKey = null;
    shot = null;
    primed = null;
    if (phase !== "idle" || board) finish();
  }

  return { keyChange, prepare, commit, pointerDown, pointerMove, pointerUp, pointerLeave, peek, interrupt, destroy };
}

type Puzzle = ReturnType<typeof createPuzzle>;

/* ------------------------------------------------------------------------------------------------------------------ */
/* Component                                                                                                          */
/* ------------------------------------------------------------------------------------------------------------------ */

/** Seams of the grid: a dark line with a light edge beside it, so they read on any background. */
const SEAMS =
  "linear-gradient(to right, rgba(0,0,0,0.34) 0 1px, rgba(255,255,255,0.55) 1px 2px, transparent 2px), linear-gradient(to bottom, rgba(0,0,0,0.34) 0 1px, rgba(255,255,255,0.55) 1px 2px, transparent 2px)";
/** Fine lines on the tray behind the tiles, in the text colour. */
const TRAY_LINES =
  "repeating-linear-gradient(45deg, color-mix(in oklab, currentColor 10%, transparent) 0 1px, transparent 1px 8px)";

function Chevron({ way }: { way: "left" | "right" | "up" | "down" }) {
  const turn = { left: 180, right: 0, up: -90, down: 90 }[way];
  const spot = {
    left: "left-1.5 top-1/2 -translate-y-1/2",
    right: "right-1.5 top-1/2 -translate-y-1/2",
    up: "top-1.5 left-1/2 -translate-x-1/2",
    down: "bottom-1.5 left-1/2 -translate-x-1/2",
  }[way];
  return (
    <span data-way={way} className={cn("absolute grid size-5 place-items-center rounded-full bg-primary text-primary-foreground shadow-sm ring-2 ring-background transition-opacity duration-150", spot)}>
      <svg viewBox="0 0 12 12" className="size-3" style={{ rotate: `${turn}deg` }} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4.5 2.5 8 6l-3.5 3.5" />
      </svg>
    </span>
  );
}

function PuzzleGlyph() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0" fill="currentColor">
      <rect x="1" y="1" width="4" height="4" rx="1" />
      <rect x="6" y="1" width="4" height="4" rx="1" />
      <rect x="11" y="1" width="4" height="4" rx="1" opacity="0.55" />
      <rect x="1" y="6" width="4" height="4" rx="1" opacity="0.55" />
      <rect x="11" y="6" width="4" height="4" rx="1" />
      <rect x="1" y="11" width="4" height="4" rx="1" />
      <rect x="6" y="11" width="4" height="4" rx="1" opacity="0.55" />
      <rect x="11" y="11" width="4" height="4" rx="1" />
    </svg>
  );
}

/**
 * Page transition played as a sliding puzzle. The visible part of the old page is cut into tiles (4 × 3, 3 × 3 on
 * narrow wrappers) that are real copies of the page; one tile drops out and the others shuffle into the hole with
 * legal puzzle moves — never diagonal, never undoing the last move. Then the faces turn into the new page's tiles,
 * and the very same moves played backwards bring them home; the missing tile drops in last. The whole change takes
 * about 1.2 s.
 *
 * With `onTurn` the page is playable: drag a tile towards a neighbour and it slides in by hand, a click or tap opens
 * the hole under the pointer, the control at the bottom edge is the keyboard path, and with a mouse the seams and the
 * tile under the pointer show. Copies are plain DOM clones: canvases come as pictures (a WebGL canvas without a kept
 * drawing buffer comes out empty), a video shows its current frame, iframes are blank. With "reduce motion" the change
 * is a short cross-fade. Off screen or in a hidden tab the swap is instant. The tiles are decorative (`aria-hidden`,
 * inert); the wrapper is `aria-busy` while they move, and focus lost with the old page goes to the wrapper.
 *
 * @example Plain state (tabs, steps): you own the key
 * ```tsx
 * const [step, setStep] = useState(0);
 * const direction = usePuzzleDirection(step, { order: [0, 1, 2] });
 * <SlidingPuzzle transitionKey={step} direction={direction} onTurn={(d) => setStep((s) => (d === "forward" ? s + 1 : s - 1))}>
 *   <Step index={step} />
 * </SlidingPuzzle>
 * ```
 *
 * @example Next.js App Router: in app/layout.tsx render `<SlidingPuzzleProvider>` around the header and
 * `<PageTransition>{children}</PageTransition>` (a layout, not template.tsx, which remounts on every navigation)
 * ```tsx
 * "use client";
 * import Link from "next/link";
 * import { usePathname } from "next/navigation";
 *
 * export function PageTransition({ children }: { children: React.ReactNode }) {
 *   const pathname = usePathname();
 *   const direction = usePuzzleDirection(pathname);
 *   return <SlidingPuzzle transitionKey={pathname} direction={direction}>{children}</SlidingPuzzle>;
 * }
 *
 * // In the header: the link copies the page on click, before the router swaps it; the hole opens near the click
 * <SlidingPuzzleLink><Link href="/work">Work</Link></SlidingPuzzleLink>
 * // From code: const { prepare } = useSlidingPuzzle(); prepare("back"); router.push("/");
 * ```
 * Back and forward buttons of the browser are caught by `capturePopState`.
 */
export function SlidingPuzzle({
  transitionKey,
  direction = "forward",
  children,
  grid,
  compactGrid,
  compactBelow,
  moves,
  duration,
  gap,
  reducedMotion = "user",
  onTurn,
  tapToTurn = true,
  control = true,
  controlLabel = "Slide a tile",
  controlAriaLabel = "Shuffle to the next page. Arrow right: next, Arrow left: previous",
  hints,
  capturePopState = true,
  onScrambled,
  onComplete,
  backdropClassName,
  controlClassName,
  className,
  ...rest
}: SlidingPuzzleProps) {
  const systemReduced = React.useSyncExternalStore(watchMotion, motionReduced, () => false);
  const reduced = reducedMotion === "always" || (reducedMotion === "user" && systemReduced);

  const [shownKey, setShownKey] = React.useState(transitionKey);
  const inSync = Object.is(shownKey, transitionKey);

  const rootRef = React.useRef<HTMLDivElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const layerRef = React.useRef<HTMLDivElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const trayRef = React.useRef<HTMLDivElement>(null);
  const seamsRef = React.useRef<HTMLDivElement>(null);
  const cursorRef = React.useRef<HTMLDivElement>(null);
  const onScreenRef = React.useRef(true);
  // Children of the last render whose key matched: still shown while the old page is being copied
  const keptChildren = React.useRef<React.ReactNode>(children);

  const read = (): Settings => ({
    direction,
    grid: gridOf(grid, [4, 3]),
    compactGrid: gridOf(compactGrid, [3, 3]),
    compactBelow: bounded(compactBelow, 0, 4000, 640),
    moves: Math.round(bounded(moves, 2, 12, 5)),
    duration: bounded(duration, 400, 4000, 1200),
    gap: bounded(gap, 0, 12, 4),
    reduced,
    onTurn,
    tapToTurn,
    hints: hints ?? Boolean(onTurn),
    capturePopState,
    onScrambled,
    onComplete,
  });
  const settings = React.useRef<Settings>(read());

  const puzzleRef = React.useRef<Puzzle | null>(null);
  if (!puzzleRef.current) {
    puzzleRef.current = createPuzzle({
      root: () => rootRef.current,
      content: () => contentRef.current,
      stage: () => stageRef.current,
      tray: () => trayRef.current,
      seams: () => seamsRef.current,
      cursor: () => cursorRef.current,
      settings: () => settings.current,
      onScreen: () => onScreenRef.current,
    });
  }
  const puzzle = puzzleRef.current;

  useLayoutSafe(() => {
    settings.current = read();
    if (inSync) keptChildren.current = children;
  });

  // A key change: copy the old page while it is still in the DOM, then render the new one
  useLayoutSafe(() => {
    if (inSync) return;
    puzzle.keyChange(transitionKey);
    setShownKey(transitionKey);
  }, [transitionKey, inSync, puzzle]);

  // The api for SlidingPuzzleLink and useSlidingPuzzle: this wrapper's own context and, when present, the provider's
  const outer = React.useContext(PuzzleContext);
  const own = React.useRef<PuzzleApi | null>(null);
  React.useEffect(() => {
    const api: PuzzleApi = { prepare: (dir, point) => puzzle.prepare(dir, point) };
    own.current = api;
    if (outer) outer.current = api;
    return () => {
      if (own.current === api) own.current = null;
      if (outer && outer.current === api) outer.current = null;
    };
  }, [puzzle, outer]);

  React.useEffect(() => {
    const root = rootRef.current;
    const layer = layerRef.current;
    if (!root) return;
    layer?.setAttribute("inert", "");
    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(([entry]) => {
            onScreenRef.current = Boolean(entry?.isIntersecting);
            if (!onScreenRef.current) puzzle.interrupt();
          })
        : null;
    io?.observe(root);
    const onVisibility = () => {
      if (document.hidden) puzzle.interrupt();
    };
    const onPop = () => {
      if (settings.current.capturePopState) puzzle.prepare();
    };
    const down = (e: PointerEvent) => puzzle.pointerDown(e);
    const move = (e: PointerEvent) => puzzle.pointerMove(e);
    const up = (e: PointerEvent) => puzzle.pointerUp(e);
    const leave = (e: PointerEvent) => puzzle.pointerLeave(e);
    root.addEventListener("pointerdown", down);
    root.addEventListener("pointermove", move);
    // Up and cancel on the window: a press may end outside the wrapper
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
      puzzle.destroy();
    };
  }, [puzzle]);

  const playable = Boolean(onTurn);

  return (
    <PuzzleContext.Provider value={own}>
      <div ref={rootRef} className={cn("relative isolate", playable && "touch-pan-y touch-pinch-zoom", className)} {...rest}>
        <div ref={contentRef} tabIndex={-1} className="outline-none">
          {inSync ? children : keptChildren.current}
        </div>

        <div
          ref={seamsRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 opacity-0 transition-opacity duration-200 motion-reduce:transition-none"
          style={{ backgroundImage: SEAMS, backgroundPosition: "-1px -1px" }}
        />
        <div
          ref={cursorRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-10 opacity-0 transition-[opacity,transform,translate] duration-150 ease-out motion-reduce:transition-none"
        >
          <div className="absolute inset-1.5 rounded-md border-2 border-background bg-primary/[0.07] shadow-[0_10px_24px_-12px_rgba(0,0,0,0.55)] ring-2 ring-primary" />
          <Chevron way="left" />
          <Chevron way="right" />
          <Chevron way="up" />
          <Chevron way="down" />
        </div>

        <div ref={layerRef} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-20 h-0 select-none">
          <div
            ref={trayRef}
            className={cn("absolute inset-x-0 top-0 hidden bg-muted text-foreground", backdropClassName)}
            style={{ backgroundImage: TRAY_LINES }}
          />
          <div ref={stageRef} className="absolute inset-x-0 top-0 h-0" />
        </div>

        {playable && control && (
          <div className="pointer-events-none sticky bottom-0 z-30 flex h-0 justify-center">
            <button
              type="button"
              data-puzzle-control=""
              aria-label={controlAriaLabel}
              aria-keyshortcuts="ArrowRight ArrowLeft"
              onClick={(e) => {
                // A click from the keyboard has no point: the corner tile drops out
                puzzle.commit("forward", e.detail > 0 ? { x: e.clientX, y: e.clientY } : undefined);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                  e.preventDefault();
                  puzzle.commit(e.key === "ArrowRight" ? "forward" : "back");
                }
              }}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") puzzle.peek(e.nativeEvent);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse") puzzle.peek(null);
              }}
              style={{ transform: "translateY(calc(-100% - 10px))" }}
              className={cn(
                "pointer-events-auto inline-flex select-none items-center gap-2 rounded-full border border-border bg-background/90 px-3.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-foreground shadow-md backdrop-blur-sm transition-[box-shadow,background-color] hover:bg-background hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                controlClassName,
              )}
            >
              <PuzzleGlyph />
              <span>{controlLabel}</span>
            </button>
          </div>
        )}
      </div>
    </PuzzleContext.Provider>
  );
}

export default SlidingPuzzle;

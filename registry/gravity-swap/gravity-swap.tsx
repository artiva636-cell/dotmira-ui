"use client";
/**
 * Gravity Swap Transition (Dotmira catalog)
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

/** Which way the page falls: `"forward"` — down, `"back"` — up (gravity reversed). */
export type GravityDirection = "forward" | "back";

/** Viewport (client) coordinates of a click or tap. */
export type GravityPoint = { x: number; y: number };

/** Props of {@link GravitySwap}. */
export type GravitySwapProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  /**
   * Required. Names the view on screen — a pathname, a tab, a wizard step. Whenever it changes, the blocks of the
   * outgoing view drop out of the frame and the blocks of the incoming view fall into their slots.
   */
  transitionKey: string | number;
  /**
   * `"forward"` (default): blocks fall downwards. `"back"`: gravity is reversed — the outgoing blocks leave through the
   * top edge and the incoming ones rise from below. {@link useGravityDirection} can work it out from the keys; a
   * direction passed to {@link GravitySwapLink} or to `prepare()` of {@link useGravitySwap} overrides it once.
   */
  direction?: GravityDirection;
  /** Content of the view. */
  children?: React.ReactNode;
  /**
   * CSS selector of the blocks, `"[data-gravity]"` by default. Put `data-gravity` on headings, cards, buttons, images;
   * give it a number (`data-gravity="3"`) for a heavier block that bounces less. If nothing matches, the children of
   * the first element with more than one child fall as blocks.
   */
  blockSelector?: string;
  /** Upper limit of blocks per view (1–40, default 24). Only blocks inside the visible band count; the largest are kept. */
  maxBlocks?: number;
  /** Length of a change in ms, from the first block that lets go to the last that settles; 600–4000, default 1500. */
  duration?: number;
  /** Restitution on landing, 0–0.8 (default 0.42). Each block's mass lowers it further. */
  bounce?: number;
  /** Spin multiplier, 0–2 (default 1). */
  spin?: number;
  /**
   * Motion preference: `"user"` (default) obeys the operating system, `"always"` and `"never"` override it. Reduced
   * motion swaps the fall for a brief cross-fade, while taps, pulls, the button and the arrow keys keep working.
   */
  reducedMotion?: "user" | "always" | "never";
  /**
   * Turns the view into a toy and is called with the way the visitor sent the page; update `transitionKey` from it
   * (calling a router is fine — a page dropped by hand hovers out of sight for 1.5 s, then falls back if nothing came).
   * Grabbing a block hangs it from the pointer like a picture from a nail; pulling or throwing it downwards past a fifth
   * of the frame sends `"forward"`, upwards sends `"back"`, anything shorter springs back. A short tap knocks the block
   * under the finger loose and sends `"forward"`.
   */
  onTurn?: (direction: GravityDirection) => void;
  /** Whether a short tap on the view (outside links, controls and text) sends the page forward. Default `true`. */
  tapToTurn?: boolean;
  /** With a mouse or pen the block under the pointer lifts, hangs from that point and rocks. Default: on with `onTurn`. */
  wobble?: boolean;
  /**
   * Touch screens: a vertical swipe that starts on a block grabs it (horizontal panning stays; a swipe on the space
   * between blocks still scrolls the page). `false` returns vertical scrolling to the blocks too and leaves taps.
   * Default `true`.
   */
  touchDrag?: boolean;
  /** Renders the round button pinned to the bottom of the view when `onTurn` is set — the keyboard way in. Default `true`. */
  control?: boolean;
  /** Text on that button. Default `"Drop the page"`. */
  controlLabel?: React.ReactNode;
  /** Screen-reader name of the button. Default: "Drop to the next page. Arrow down: next, Arrow up: previous". */
  controlAriaLabel?: string;
  /** Takes the snapshot on browser back/forward too, before the router paints the next view. Default `true`. */
  capturePopState?: boolean;
  /** Fires with the new key once its last block is at rest. */
  onComplete?: (key: string | number) => void;
  /** Classes added to the button. */
  controlClassName?: string;
};

/* ------------------------------------------------------------------------------------------------------------------ */
/* Snapshot hand-off for links and code                                                                               */
/* ------------------------------------------------------------------------------------------------------------------ */

type GravityApi = {
  /** Snapshot the view now (before a router swaps it) and remember the way to fall and the knocked point. */
  prepare: (direction?: GravityDirection, point?: GravityPoint) => void;
};

type Mailbox = { current: GravityApi | null };

const GravityContext = React.createContext<Mailbox | null>(null);

/**
 * Put it high in the tree (around the site header and the {@link GravitySwap}) when the links that change pages sit
 * outside the transition: every {@link GravitySwapLink} below it then talks to the transition.
 */
export function GravitySwapProvider({ children }: { children?: React.ReactNode }) {
  const [mailbox] = React.useState<Mailbox>(() => ({ current: null }));
  return <GravityContext.Provider value={mailbox}>{children}</GravityContext.Provider>;
}

/** For navigation started in code: call `prepare(direction?, point?)` and then `router.push(…)`. */
export function useGravitySwap(): GravityApi {
  const mailbox = React.useContext(GravityContext);
  return React.useMemo(
    () => ({
      prepare(direction?: GravityDirection, point?: GravityPoint) {
        mailbox?.current?.prepare(direction, point);
      },
    }),
    [mailbox],
  );
}

type ClickProps = { onClick?: (event: React.MouseEvent<HTMLElement>) => void };

/**
 * Give it exactly one link or button as a child. A plain left click snapshots the view before the router changes it;
 * if the click lands on a block, that block is the first to be knocked loose. Clicks with Ctrl, Cmd, Shift or Alt
 * (a new tab or window) pass untouched, and the child's own `onClick` always runs after.
 *
 * ```tsx
 * <GravitySwapLink direction="back"><Link href="/">Home</Link></GravitySwapLink>
 * ```
 */
export function GravitySwapLink({ direction, children }: { direction?: GravityDirection; children: React.ReactElement }) {
  const api = useGravitySwap();
  if (!React.isValidElement<ClickProps>(children)) return children;
  const theirs = children.props.onClick;
  const onClick = (ev: React.MouseEvent<HTMLElement>) => {
    const modified = ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey;
    if (ev.button === 0 && !modified) {
      // detail is 0 when Enter or Space "clicked" it: no pointer position then
      api.prepare(direction, ev.detail ? { x: ev.clientX, y: ev.clientY } : undefined);
    }
    theirs?.(ev);
  };
  return React.cloneElement(children, { onClick });
}

/**
 * `"forward"` or `"back"` for a sequence of keys. Given `order`, a key earlier in the list is back. Without it, the
 * hook keeps a trail of visited keys: returning to the one before is back, everything else forward.
 */
export function useGravityDirection(
  key: string | number,
  options?: { order?: readonly (string | number)[] },
): GravityDirection {
  const [trail] = React.useState(() => ({ last: key, way: "forward" as GravityDirection, visited: [key] }));
  if (Object.is(trail.last, key)) return trail.way;
  const list = options?.order;
  if (list) {
    const was = list.indexOf(trail.last);
    const is = list.indexOf(key);
    trail.way = was >= 0 && is >= 0 && is < was ? "back" : "forward";
    trail.visited = [key];
  } else if (trail.visited.length >= 2 && Object.is(trail.visited.at(-2), key)) {
    trail.way = "back";
    trail.visited = trail.visited.slice(0, -1);
  } else {
    trail.way = "forward";
    trail.visited = [...trail.visited.slice(-49), key];
  }
  trail.last = key;
  return trail.way;
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Small tools                                                                                                        */
/* ------------------------------------------------------------------------------------------------------------------ */

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

/** The visitor's motion preference as an external store (`useSyncExternalStore`). */
const motionStore = {
  subscribe(listener: () => void) {
    const mq = typeof window !== "undefined" && window.matchMedia ? window.matchMedia(REDUCED_QUERY) : null;
    mq?.addEventListener?.("change", listener);
    return () => mq?.removeEventListener?.("change", listener);
  },
  read: () => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia(REDUCED_QUERY).matches : false),
  server: () => false,
};

/** Layout effect in the browser, plain effect on the server (no warning there). */
const useBeforePaint = typeof document !== "undefined" ? React.useLayoutEffect : React.useEffect;

const within = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const part = (v: number) => within(v, 0, 1);
const smooth = (v: number) => part(v) * part(v) * (3 - 2 * part(v));
const decel = (v: number) => 1 - (1 - part(v)) ** 3;
const numberProp = (value: number | undefined, lo: number, hi: number, fallback: number) =>
  Number.isFinite(value) ? within(value as number, lo, hi) : fallback;

/** A link copied by a click is good for this long, ms. */
const SHOT_TTL = 1500;
/** A page dropped by hand waits this long for its new key before it falls back into place, ms. */
const KEY_WAIT = 1500;
/** A tap made during a fall is replayed if everything is at rest within this time, ms. */
const QUEUE_TTL = 2500;
/** Cross-fade of the reduced-motion version, ms. */
const CALM_MS = 280;
/** Shiver of a block just before it lets go, ms. */
const LOOSEN_MS = 110;
/** Final ease of a landed block onto its exact slot, ms. */
const BLEND_MS = 130;
/** Physics substep, s. */
const STEP = 1 / 240;
/** Block area (px²) that spins and rocks "normally"; smaller ones do more. */
const REF_AREA = 24000;

/** Where a press is the element's own business, not a grab. */
const NO_GRAB = [
  "a",
  "button",
  "input",
  "select",
  "textarea",
  "label",
  "summary",
  "option",
  "video",
  "audio",
  "[contenteditable]:not([contenteditable='false'])",
  "[role=button]",
  "[role=link]",
  "[role=slider]",
  "[role=tab]",
  "[data-gravity-nodrag]",
].join(",");

/** Temporary attribute that pairs a live block with its node inside the copied view. */
const MARK = "data-gravity-copy";

/** Inherited text styles a copied block carries inline, since it no longer sits inside its parents. */
const CARRIED = [
  "color",
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "font-stretch",
  "font-feature-settings",
  "font-variation-settings",
  "line-height",
  "letter-spacing",
  "word-spacing",
  "text-align",
  "text-transform",
  "text-indent",
  "white-space",
  "direction",
  "list-style-type",
  "list-style-position",
  "-webkit-font-smoothing",
];

type Styled = HTMLElement | SVGElement;

/**
 * Whether a viewport point lies on a line of text (pressing there should select text, not grab). Looks at the text
 * nodes of the element under the point and their line boxes.
 */
function textUnder(x: number, y: number) {
  const el = typeof document.elementFromPoint === "function" ? document.elementFromPoint(x, y) : null;
  if (!el) return false;
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let budget = 200;
  for (let node = walker.nextNode(); node && budget > 0; node = walker.nextNode(), budget--) {
    if (!node.textContent || !node.textContent.trim()) continue;
    range.selectNodeContents(node);
    const lines = range.getClientRects();
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]!;
      if (x >= line.left && x <= line.right && y >= line.top && y <= line.bottom) return true;
    }
  }
  return false;
}

/** Alpha of a computed colour: `rgba(…, a)`, `…/ a)` or `…/ a%)`; 1 when there is none. */
function opacity(colour: string) {
  if (!colour || colour === "transparent") return 0;
  const inner = colour.slice(colour.indexOf("(") + 1, colour.lastIndexOf(")"));
  if (inner.includes("/")) {
    const raw = inner.slice(inner.lastIndexOf("/") + 1).trim();
    return raw.endsWith("%") ? parseFloat(raw) / 100 : parseFloat(raw);
  }
  const bits = inner.split(",");
  return colour.startsWith("rgba") && bits.length === 4 ? parseFloat(bits[3]!) : 1;
}

/** CSS background that repaints what the view sits on: the nearest opaque colour plus translucent ones above it. */
function backdropOf(el: HTMLElement) {
  const found: string[] = [];
  for (let node: HTMLElement | null = el; node; node = node.parentElement) {
    const colour = getComputedStyle(node).backgroundColor;
    const alpha = opacity(colour);
    if (alpha <= 0) continue;
    found.unshift(colour);
    if (alpha >= 0.995) break;
  }
  if (!found.length || opacity(found[0]!) < 0.995) found.unshift("Canvas");
  const [base, ...over] = found;
  return [...over.reverse().map((c) => `linear-gradient(${c},${c})`), base].join(",");
}

/** Draws a live picture source into a blank canvas copy. */
function paint(source: CanvasImageSource | undefined, into: HTMLCanvasElement) {
  if (!source || !into.width || !into.height) return;
  try {
    into.getContext("2d")?.drawImage(source, 0, 0, into.width, into.height);
  } catch {
    /* tainted, lost or not ready: stays blank */
  }
}

/** Canvases of a copy start blank: fill each from the matching live one. */
function paintCopies(live: ParentNode, copy: ParentNode) {
  const sources = live.querySelectorAll("canvas");
  copy.querySelectorAll("canvas").forEach((canvas, i) => paint(sources[i], canvas));
}

/**
 * Prepares a DOM copy for display next to the original: canvases and video frames become pictures, embedded frames
 * become empty boxes, and ids, form names, autofocus and autoplay are dropped.
 */
function freeze(live: HTMLElement, copy: HTMLElement) {
  paintCopies(live, copy);
  const liveVideos = live.querySelectorAll("video");
  copy.querySelectorAll("video").forEach((video, i) => {
    const source = liveVideos[i];
    const picture = document.createElement("canvas");
    picture.className = video.className;
    picture.style.cssText = video.style.cssText;
    picture.width = source?.videoWidth || source?.clientWidth || 1;
    picture.height = source?.videoHeight || source?.clientHeight || 1;
    paint(source, picture);
    video.replaceWith(picture);
  });
  const liveEmbeds = live.querySelectorAll<HTMLElement>("iframe,object,embed");
  copy.querySelectorAll<HTMLElement>("iframe,object,embed").forEach((embed, i) => {
    const hole = document.createElement("div");
    hole.className = embed.className;
    hole.style.cssText = embed.style.cssText;
    hole.style.width = `${liveEmbeds[i]?.offsetWidth ?? 0}px`;
    hole.style.height = `${liveEmbeds[i]?.offsetHeight ?? 0}px`;
    embed.replaceWith(hole);
  });
  const formish = /^(INPUT|SELECT|TEXTAREA|BUTTON|FORM|OUTPUT|FIELDSET)$/;
  for (const el of [copy, ...Array.from(copy.querySelectorAll<HTMLElement>("[id],[name],[autofocus],[autoplay]"))]) {
    for (const attr of ["id", "autofocus", "autoplay"]) el.removeAttribute(attr);
    if (formish.test(el.tagName)) el.removeAttribute("name");
  }
  copy.setAttribute("aria-hidden", "true");
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Engine                                                                                                             */
/* ------------------------------------------------------------------------------------------------------------------ */

/** The part of the wrapper inside the viewport: top and height in the wrapper's px, top in viewport px. */
type Band = { top: number; height: number; viewTop: number };

/** A live block: centre and size in the wrapper's px, measured from the top of the band. */
type Piece = { el: Styled; cx: number; cy: number; w: number; h: number; weight: number };

/** A copied view: the sheet without its blocks and a copy of every block. */
type Snapshot = { sheet: HTMLDivElement; pieces: (Piece & { copy: Styled })[]; band: Band; at: number };

type BodyState = "rest" | "fly" | "gone" | "wait" | "fall" | "blend" | "home" | "held" | "back";

/**
 * A block as a rigid box. Its y grows in the direction gravity pulls, so reversed gravity is the very same physics
 * drawn upside down.
 */
type Body = {
  src: Styled;
  node: HTMLDivElement;
  kind: "old" | "new";
  w: number;
  h: number;
  m: number;
  I: number;
  e: number;
  x: number;
  y: number;
  a: number;
  vx: number;
  vy: number;
  va: number;
  hx: number;
  hy: number;
  state: BodyState;
  at: number;
  touched: number;
  from: { x: number; y: number; a: number; at: number } | null;
  drawn: string;
  shadow: boolean;
};

/** Everything on screen during a change: the two sheets and the bodies, clipped to the band. */
type Board = {
  el: HTMLDivElement;
  oldSheet: HTMLDivElement;
  newSheet: HTMLDivElement | null;
  bodies: Body[];
  width: number;
  height: number;
  viewTop: number;
  calm: boolean;
  flip: boolean;
  g: number;
};

type Act = "idle" | "hand" | "back" | "run" | "calm";

type Options = {
  direction: GravityDirection;
  selector: string;
  maxBlocks: number;
  duration: number;
  bounce: number;
  spin: number;
  reduced: boolean;
  onTurn?: (direction: GravityDirection) => void;
  tapToTurn: boolean;
  wobble: boolean;
  touchDrag: boolean;
  capturePopState: boolean;
  onComplete?: (key: string | number) => void;
};

/** What the engine reads from the component. */
type Host = {
  shell: () => HTMLDivElement | null;
  view: () => HTMLDivElement | null;
  tray: () => HTMLDivElement | null;
  outline: () => HTMLDivElement | null;
  opts: () => Options;
  visible: () => boolean;
};

/** A pointer that is down on the view. */
type Grasp = {
  id: number;
  x0: number;
  y0: number;
  at: number;
  touch: boolean;
  onText: boolean;
  piece: Piece | null;
  mode: "wait" | "hold" | "nudge" | "text";
  dy: number;
  samples: { t: number; y: number }[];
};

/** A live block under the pointer: tilt (towards `tilt`), its speed and the lift; inline values to restore. */
type Wobble = { a: number; va: number; tilt: number; lift: number; keep: { rotate: string; translate: string } };

function createEngine(host: Host) {
  let act: Act = "idle";
  let scene: Board | null = null;
  let frameId = 0;
  let last = 0;
  let spare = 0;
  let t0 = 0;
  let newAt = 0;
  let fadeAt = 0;
  let keyArrived = false;
  let keyTime = 0;
  let nextKey: string | number | null = null;
  let restoring = false;
  let faced = false;
  let snapshot: Snapshot | null = null;
  let intent: { direction: GravityDirection; point?: GravityPoint; at: number } | null = null;
  let focusInside = false;
  let grasp: Grasp | null = null;
  // A grasp that came while blocks were moving: no grab, no text selection, and a short tap is kept for later
  let pending: { id: number; x0: number; y0: number; at: number } | null = null;
  let deferred: { point: GravityPoint; at: number } | null = null;
  let held: Body | null = null;
  const grip = { x: 0, y: 0 };
  const aim = { x: 0, y: 0 };
  let backAt = 0;
  // Wobble of the live blocks under the pointer
  const wobbles = new Map<Styled, Wobble>();
  let wobbleRaf = 0;
  let wobbleLast = 0;
  let hovered: Styled | null = null;
  let lastPoint: { x: number; y: number } | null = null;
  let liveCache: { at: number; pieces: Piece[] } = { at: -1e9, pieces: [] };
  let outlineTimer = 0;

  const clock = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

  function scaleOf(shell: HTMLElement, box: DOMRect) {
    // The host page may heightK the preview (CSS ratio or a transform): divide it out of pointer coordinates
    return shell.offsetWidth > 0 && box.width > 0 ? box.width / shell.offsetWidth : 1;
  }

  function band(): Band | null {
    const shell = host.shell();
    if (!shell) return null;
    const box = shell.getBoundingClientRect();
    const ratio = scaleOf(shell, box);
    const viewH = document.documentElement.clientHeight || window.innerHeight;
    const top = Math.max(box.top, 0);
    const bottom = Math.min(box.bottom, viewH);
    if (bottom - top < 8 || shell.offsetHeight < 8) return null;
    return { top: (top - box.top) / ratio, height: (bottom - top) / ratio, viewTop: top };
  }

  /** The blocks of the view that touch the band, outermost only, at most `maxBlocks` (largest first). */
  function findPieces(view: HTMLElement, box: DOMRect, ratio: number, area: { top: number; height: number }) {
    const set = host.opts();
    let found: Element[] = [];
    try {
      found = Array.from(view.querySelectorAll(set.selector));
    } catch {
      found = [];
    }
    if (!found.length) {
      let node: Element = view;
      while (node.children.length === 1) node = node.children[0]!;
      found = Array.from(node.children);
    }
    if (found.length > 400) found = found.slice(0, 400);
    const outer = found.filter((el) => !found.some((other) => other !== el && other.contains(el)));
    const out: Piece[] = [];
    for (const el of outer) {
      if (!(el instanceof HTMLElement) && !(el instanceof SVGElement)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      const display = getComputedStyle(el).display;
      if (display === "none" || display === "contents") continue;
      // Layout size: the exact one when the block is not turned by its own transform (offsetWidth is rounded, and a
      // copy a fraction too narrow wraps its text), the layout box when it is
      const rw = r.width / ratio;
      const rh = r.height / ratio;
      const ow = el instanceof HTMLElement ? el.offsetWidth : 0;
      const oh = el instanceof HTMLElement ? el.offsetHeight : 0;
      const turned = ow > 0 && oh > 0 && (Math.abs(rw - ow) > 1 || Math.abs(rh - oh) > 1);
      // A copy gets a pixel of slack: under a zoomed or scaled frame the measured width can come out a hair short of
      // what the text needs, and the copy would wrap where the block did not (it stays centred on the same point)
      const w = turned ? ow + 1 : Math.ceil(Math.max(rw, ow)) + 1;
      const h = turned ? oh : rh;
      const cx = (r.left + r.width / 2 - box.left) / ratio;
      const cy = (r.top + r.height / 2 - box.top) / ratio - area.top;
      if (cy + h / 2 < 0 || cy - h / 2 > area.height) continue;
      const raw = parseFloat(el.getAttribute("data-gravity") ?? "");
      out.push({ el, cx, cy, w, h, weight: Number.isFinite(raw) && raw > 0 ? within(raw, 0.1, 10) : 1 });
    }
    if (out.length <= set.maxBlocks) return out;
    const keep = new Set(out.slice().sort((p, q) => q.w * q.h - p.w * p.h).slice(0, set.maxBlocks));
    return out.filter((p) => keep.has(p));
  }

  /**
   * Copies the view: one sheet with the page minus its blocks, and a copy of every block. With `whole` the sheet keeps
   * the blocks (the calm cross-fade). `pinned` measures against the scene already on screen.
   */
  function capture(whole: boolean, pinned?: Band): Snapshot | null {
    const shell = host.shell();
    const view = host.view();
    if (!shell || !view) return null;
    const area = pinned ?? band();
    if (!area) return null;
    calmWobble(true);
    const box = shell.getBoundingClientRect();
    const ratio = scaleOf(shell, box);
    const pieces = whole ? [] : findPieces(view, box, ratio, area);
    pieces.forEach((p, i) => p.el.setAttribute(MARK, String(i)));
    const page = view.cloneNode(true) as HTMLElement;
    pieces.forEach((p) => p.el.removeAttribute(MARK));
    freeze(view, page);
    const copies: (Piece & { copy: Styled })[] = [];
    pieces.forEach((p, i) => {
      const twin = page.querySelector<HTMLElement | SVGElement>(`[${MARK}="${i}"]`);
      if (!twin) return;
      twin.removeAttribute(MARK);
      const copy = twin.cloneNode(true) as Styled;
      paintCopies(twin, copy);
      const cs = getComputedStyle(p.el);
      for (const prop of CARRIED) copy.style.setProperty(prop, cs.getPropertyValue(prop));
      // Its own box, wherever it was laid out (an absolutely placed block keeps its size, not its offsets)
      const sizing: [string, string][] = [
        ["position", "relative"],
        ["inset", "auto"],
        ["margin", "0"],
        ["box-sizing", "border-box"],
        ["width", `${p.w.toFixed(2)}px`],
        ["height", `${p.h.toFixed(2)}px`],
        ["max-width", "none"],
        ["max-height", "none"],
        ["min-width", "0"],
        ["min-height", "0"],
      ];
      for (const [name, value] of sizing) copy.style.setProperty(name, value);
      // An absolutely placed or flex child is blockified where it was; out of there it keeps that display
      copy.style.setProperty("display", cs.display === "inline" ? "block" : cs.display);
      twin.style.visibility = "hidden";
      copies.push({ ...p, copy });
    });
    const st = page.style;
    st.position = "absolute";
    st.left = `${view.offsetLeft}px`;
    st.top = `${(view.offsetTop - area.top).toFixed(2)}px`;
    st.width = `${view.offsetWidth}px`;
    st.height = `${view.offsetHeight}px`;
    st.margin = "0";
    st.visibility = "visible";
    st.pointerEvents = "none";
    const sheet = document.createElement("div");
    sheet.style.cssText = "position:absolute;inset:0;";
    sheet.style.background = backdropOf(view);
    sheet.appendChild(page);
    return { sheet, pieces: copies, band: area, at: clock() };
  }

  function makeBodies(list: Snapshot["pieces"], kind: "old" | "new", flip: boolean, height: number): Body[] {
    const set = host.opts();
    const largest = Math.max(1, ...list.map((p) => p.w * p.h));
    return list.map((p) => {
      const node = document.createElement("div");
      node.style.cssText = `position:absolute;left:0;top:0;width:${p.w.toFixed(2)}px;height:${p.h.toFixed(2)}px;transform-origin:50% 50%;will-change:transform;`;
      node.appendChild(p.copy);
      const area = p.w * p.h;
      const m = (area / 10000) * p.weight;
      const hy = flip ? height - p.cy : p.cy;
      return {
        src: p.el,
        node,
        kind,
        w: p.w,
        h: p.h,
        m,
        I: (m * (p.w * p.w + p.h * p.h)) / 12,
        // Heavier blocks bounce less
        e: set.bounce * within(1.15 - 0.55 * Math.sqrt(area / largest) - 0.08 * Math.log2(p.weight), 0.2, 1.2),
        x: p.cx,
        y: hy,
        a: 0,
        vx: 0,
        vy: 0,
        va: 0,
        hx: p.cx,
        hy,
        state: kind === "old" ? "rest" : "wait",
        at: 0,
        touched: 0,
        from: null,
        drawn: "",
        shadow: false,
      };
    });
  }

  /** Gravity that takes a block across the frame in about a third of the change. */
  function gravityFor(height: number) {
    const fall = (host.opts().duration * 0.3) / 1000;
    return (2 * Math.max(height, 240)) / (fall * fall);
  }

  function build(s: Snapshot, calm: boolean, flip: boolean): Board | null {
    const stage = host.tray();
    const shell = host.shell();
    if (!stage || !shell) return null;
    const width = shell.offsetWidth;
    const height = s.band.height;
    const el = document.createElement("div");
    el.style.cssText = `position:absolute;left:0;width:${width}px;height:${height.toFixed(2)}px;overflow:hidden;`;
    el.appendChild(s.sheet);
    const bodies = makeBodies(s.pieces, "old", flip, height);
    for (const b of bodies) el.appendChild(b.node);
    stage.appendChild(el);
    const next: Board = {
      el,
      oldSheet: s.sheet,
      newSheet: null,
      bodies,
      width,
      height,
      viewTop: s.band.viewTop,
      calm,
      flip,
      g: gravityFor(height),
    };
    for (const b of bodies) draw(next, b, clock());
    return next;
  }

  /** Turns gravity upside down: the same bodies, mirrored. */
  function flipBoard(b: Board) {
    b.flip = !b.flip;
    for (const body of b.bodies) {
      body.y = b.height - body.y;
      body.hy = b.height - body.hy;
      body.vy = -body.vy;
      body.a = -body.a;
      body.va = -body.va;
    }
  }

  const halfX = (b: Body) => (Math.abs(Math.cos(b.a)) * b.w + Math.abs(Math.sin(b.a)) * b.h) / 2;
  const halfY = (b: Body) => (Math.abs(Math.sin(b.a)) * b.w + Math.abs(Math.cos(b.a)) * b.h) / 2;

  function draw(B: Board, b: Body, t: number) {
    let a = b.a;
    if (b.state === "rest" && b.at > 0 && t > b.at - LOOSEN_MS) {
      // A short shiver before the block lets go
      const u = part((t - (b.at - LOOSEN_MS)) / LOOSEN_MS);
      a = Math.sin(u * Math.PI * 2) * 0.018 * Math.min(1.6, Math.sqrt(REF_AREA / (b.w * b.h)));
    }
    const sy = B.flip ? B.height - b.y : b.y;
    const sa = B.flip ? -a : a;
    const text = `translate3d(${(b.x - b.w / 2).toFixed(2)}px, ${(sy - b.h / 2).toFixed(2)}px, 0px) rotate(${sa.toFixed(4)}rad)`;
    if (text !== b.drawn) {
      b.drawn = text;
      b.node.style.transform = text;
    }
    const airborne = b.state === "fly" || b.state === "fall" || b.state === "held";
    if (airborne !== b.shadow) {
      b.shadow = airborne;
      b.node.style.filter = airborne ? "drop-shadow(0 10px 14px rgba(0,0,0,0.2))" : "";
    }
  }

  /** The point where a box corner is touching the floor line gets an impulse: bounce, friction and spin. */
  function land(b: Body, t: number) {
    const floor = b.hy + b.h / 2;
    const c = Math.cos(b.a);
    const s = Math.sin(b.a);
    let deepest = 0;
    for (let k = 0; k < 4; k++) {
      const lx = (k === 0 || k === 3 ? -0.5 : 0.5) * b.w;
      const ly = (k < 2 ? -0.5 : 0.5) * b.h;
      const rx = lx * c - ly * s;
      const ry = lx * s + ly * c;
      const depth = b.y + ry - floor;
      if (depth <= 0) continue;
      deepest = Math.max(deepest, depth);
      if (!b.touched) b.touched = t;
      const vn = b.vy + b.va * rx;
      if (vn <= 0) continue;
      const e = vn > 70 ? b.e : 0;
      const j = ((1 + e) * vn) / (1 / b.m + (rx * rx) / b.I);
      b.vy -= j / b.m;
      b.va -= (rx * j) / b.I;
      const vt = b.vx - b.va * ry;
      const limit = 0.6 * j;
      const jt = within(-vt / (1 / b.m + (ry * ry) / b.I), -limit, limit);
      b.vx += jt / b.m;
      b.va -= (ry * jt) / b.I;
    }
    if (deepest > 0) b.y -= deepest;
  }

  function step(B: Board, b: Body, dt: number, t: number) {
    switch (b.state) {
      case "fly": {
        b.vy += B.g * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.a += b.va * dt;
        const ex = halfX(b);
        if (b.x - ex < 0 && b.vx < 0) {
          b.x = ex;
          b.vx = -b.vx * 0.45;
          b.va *= 0.8;
        } else if (b.x + ex > B.width && b.vx > 0) {
          b.x = B.width - ex;
          b.vx = -b.vx * 0.45;
          b.va *= 0.8;
        }
        if (b.y - halfY(b) > B.height + 24) {
          b.state = "gone";
          b.node.style.display = "none";
        }
        return;
      }
      case "fall": {
        b.vy += B.g * dt;
        if (b.touched) {
          // Once it has landed, a soft pull keeps it on its own place and face up
          b.vx += (-(b.x - b.hx) * 90 - b.vx * 14) * dt;
          b.va += (-b.a * 70 - b.va * 7) * dt;
        }
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.a += b.va * dt;
        land(b, t);
        return;
      }
      case "held": {
        // Hangs from the grab point on a stiff spring: gravity swings it, the pointer carries it
        const c = Math.cos(b.a);
        const s = Math.sin(b.a);
        const rx = grip.x * c - grip.y * s;
        const ry = grip.x * s + grip.y * c;
        const vpx = b.vx - b.va * ry;
        const vpy = b.vy + b.va * rx;
        const fx = 620 * (aim.x - (b.x + rx)) - 30 * vpx;
        const fy = 620 * (aim.y - (b.y + ry)) - 30 * vpy;
        b.vx += fx * dt;
        b.vy += (fy + B.g * 0.45) * dt;
        b.va += ((rx * fy - ry * fx) * b.m * dt) / b.I;
        b.va *= 1 - Math.min(1, 3 * dt);
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.a += b.va * dt;
        return;
      }
      case "back": {
        b.vx += (-(b.x - b.hx) * 420 - b.vx * 26) * dt;
        b.vy += (-(b.y - b.hy) * 420 - b.vy * 26) * dt;
        b.va += (-b.a * 420 - b.va * 26) * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.a += b.va * dt;
        return;
      }
      default:
        return;
    }
  }

  function letGo(B: Board, b: Body) {
    const set = host.opts();
    const heightK = within(B.height / 440, 0.6, 2);
    const size = Math.min(2.4, Math.sqrt(REF_AREA / (b.w * b.h)));
    b.state = "fly";
    b.vy = -(60 + Math.random() * 90) * heightK;
    b.vx = (Math.random() * 2 - 1) * 70 * heightK + ((b.x - B.width / 2) / Math.max(1, B.width)) * 140 * heightK;
    b.va = (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random() * 2) * size * set.spin;
  }

  /** A knock from below at a point of the block: it jumps and spins by the lever of that point. */
  function knock(B: Board, b: Body, px: number) {
    const heightK = within(B.height / 440, 0.6, 2);
    const rx = within(px - b.x, -b.w / 2, b.w / 2);
    const J = b.m * 300 * heightK;
    b.state = "fly";
    b.vy = -J / b.m;
    b.vx = (Math.random() * 2 - 1) * 30 * heightK;
    b.va = within((-rx * J) / b.I, -9, 9) * Math.max(0.15, host.opts().spin);
  }

  function regionTopOf(B: Board) {
    const shell = host.shell();
    if (!shell) return 0;
    const box = shell.getBoundingClientRect();
    return (B.viewTop - box.top) / scaleOf(shell, box);
  }

  /** A viewport point in the scene's own px (screen frame). */
  function boardPoint(B: Board, point: GravityPoint) {
    const shell = host.shell();
    if (!shell) return null;
    const box = shell.getBoundingClientRect();
    const ratio = scaleOf(shell, box);
    return { x: (point.x - box.left) / ratio, y: (point.y - box.top) / ratio - (B.viewTop - box.top) / ratio };
  }

  /** Plans the old blocks: the one under `point` (or `first`) goes at once, the rest from the floor side up. */
  function planOld(B: Board, point?: GravityPoint, first?: Body) {
    const set = host.opts();
    const D = set.duration;
    let lead: Body | null = first ?? null;
    if (!lead && point) {
      const at = boardPoint(B, point);
      if (at) {
        const gy = B.flip ? B.height - at.y : at.y;
        lead =
          B.bodies.find(
            (b) => b.state === "rest" && Math.abs(at.x - b.x) <= b.w / 2 && Math.abs(gy - b.y) <= b.h / 2,
          ) ?? null;
        if (lead) knock(B, lead, at.x);
      }
    }
    const rest = B.bodies
      .filter((b) => b.kind === "old" && b.state === "rest" && b !== lead)
      .sort((p, q) => q.y + q.h / 2 - (p.y + p.h / 2));
    const gap = Math.min(64, (0.22 * D) / Math.max(1, rest.length));
    rest.forEach((b, i) => {
      b.at = t0 + 40 + i * gap;
    });
    newAt = t0 + 0.27 * D;
    fadeAt = t0 + 0.16 * D;
  }

  /** The new page is in the DOM: copy its sheet and blocks and drop them from the far side. */
  function takeNew(t: number) {
    const B = scene;
    if (!B) return;
    faced = true;
    const s = capture(false, { top: regionTopOf(B), height: B.height, viewTop: B.viewTop });
    if (!s) return;
    const set = host.opts();
    const D = set.duration;
    s.sheet.style.opacity = "0";
    B.el.insertBefore(s.sheet, B.oldSheet.nextSibling);
    B.newSheet = s.sheet;
    const fresh = makeBodies(s.pieces, "new", B.flip, B.height).sort((p, q) => q.hy + q.h / 2 - (p.hy + p.h / 2));
    const start = Math.max(newAt, t);
    const gap = Math.min(56, (0.22 * D) / Math.max(1, fresh.length));
    const heightK = within(B.height / 440, 0.6, 2);
    const fall = (D * 0.27) / 1000;
    fresh.forEach((b, i) => {
      const size = Math.min(2, Math.sqrt(REF_AREA / (b.w * b.h)));
      b.at = start + i * gap;
      b.a = (Math.random() < 0.5 ? -1 : 1) * Math.min(0.28, (0.05 + Math.random() * 0.12) * size * set.spin);
      b.va = -b.a * (0.5 + Math.random());
      b.x = b.hx + (Math.random() * 2 - 1) * Math.min(26 * heightK, b.w * 0.08);
      b.y = -Math.hypot(b.w, b.h) / 2 - 8 - Math.random() * 40 * heightK;
      const d = b.hy - b.y;
      b.vy = Math.max(0, d / fall - (B.g * fall) / 2);
      b.vx = (b.hx - b.x) / (fall * 1.6);
      b.node.style.visibility = "hidden";
      B.el.appendChild(b.node);
      draw(B, b, t);
    });
    B.bodies.push(...fresh);
    fadeAt = Math.max(fadeAt, t);
  }

  function pin() {
    const shell = host.shell();
    if (!shell || !scene) return;
    scene.el.style.top = `${regionTopOf(scene).toFixed(2)}px`;
  }

  function setLive(hidden: boolean) {
    const view = host.view();
    if (view) view.style.visibility = hidden ? "hidden" : "";
  }

  function setBusy(busy: boolean) {
    const shell = host.shell();
    if (!shell) return;
    if (busy) shell.setAttribute("aria-busy", "true");
    else shell.removeAttribute("aria-busy");
  }

  function schedule() {
    if (!frameId && typeof window !== "undefined") frameId = window.requestAnimationFrame(frame);
  }

  function wrapUp() {
    if (frameId) window.cancelAnimationFrame(frameId);
    frameId = 0;
    const done = keyArrived && !restoring && (act === "calm" || (act === "run" && faced)) ? nextKey : null;
    scene?.el.remove();
    scene = null;
    held = null;
    keyArrived = false;
    nextKey = null;
    restoring = false;
    faced = false;
    setLive(false);
    setBusy(false);
    act = "idle";
    letGoPress();
    const view = host.view();
    if (focusInside && view && (!document.activeElement || document.activeElement === document.body)) {
      view.focus({ preventScroll: true });
    }
    focusInside = false;
    if (done !== null) host.opts().onComplete?.(done);
    if (deferred) {
      // After this call stack, so a key change that called wrapUp() can start its own run first
      window.setTimeout(() => {
        const q = deferred;
        deferred = null;
        if (q && act === "idle" && clock() - q.at < QUEUE_TTL) turnPage("forward", q.point);
      }, 0);
    }
  }

  function frame() {
    frameId = 0;
    const t = clock();
    pin();
    const B = scene;
    if (!B) return wrapUp();
    if (act === "calm") {
      const u = part((t - t0) / CALM_MS);
      B.el.style.opacity = String(1 - smooth(u));
      if (u >= 1 && (keyArrived || t - t0 > CALM_MS + KEY_WAIT)) return wrapUp();
      return schedule();
    }
    const D = host.opts().duration;
    if (act === "run") {
      // The new page has rendered by the frame after the key came
      if (keyArrived && !faced && t - keyTime > 1) takeNew(t);
      // A page knocked down by hand with no new key: the same page falls back into place
      if (!keyArrived && !faced && t > newAt + KEY_WAIT) {
        restoring = true;
        takeNew(t);
      }
      for (const b of B.bodies) {
        if (b.state === "rest" && b.at > 0 && t >= b.at) letGo(B, b);
        else if (b.state === "wait" && t >= b.at) {
          b.state = "fall";
          b.node.style.visibility = "";
        } else if (b.state === "fall" && b.touched) {
          const still =
            Math.abs(b.vy) < 30 && Math.abs(b.va) < 0.3 && Math.abs(b.a) < 0.03 && Math.abs(b.x - b.hx) < 1.5;
          if ((still && t - b.touched > 140) || t - b.touched > 0.36 * D || t > t0 + 2.2 * D) {
            b.state = "blend";
            b.from = { x: b.x, y: b.y, a: b.a, at: t };
          }
        } else if (b.state === "fall" && t > t0 + 2.2 * D) {
          b.state = "blend";
          b.from = { x: b.x, y: b.y, a: b.a, at: t };
        }
      }
    }
    // Fixed physics steps; a long frame (tab switch, slow device) is cut short instead of jumping
    spare += Math.min(0.034, Math.max(0, (t - last) / 1000));
    last = t;
    while (spare >= STEP) {
      for (const b of B.bodies) step(B, b, STEP, t);
      spare -= STEP;
    }
    for (const b of B.bodies) {
      if (b.state === "blend" && b.from) {
        const e = decel((t - b.from.at) / BLEND_MS);
        b.x = b.from.x + (b.hx - b.from.x) * e;
        b.y = b.from.y + (b.hy - b.from.y) * e;
        b.a = b.from.a * (1 - e);
        if (e >= 1) {
          b.state = "home";
          b.vx = b.vy = b.va = 0;
        }
      }
      draw(B, b, t);
    }
    if (act === "back") {
      const b = held;
      const still =
        !b ||
        (Math.abs(b.x - b.hx) + Math.abs(b.y - b.hy) < 0.6 &&
          Math.abs(b.a) < 0.003 &&
          Math.hypot(b.vx, b.vy) < 12 &&
          Math.abs(b.va) < 0.05);
      if (still || t - backAt > 700) return wrapUp();
      return schedule();
    }
    if (act === "run") {
      let sheetDone = true;
      if (B.newSheet && faced) {
        const u = part((t - fadeAt) / (0.34 * D));
        B.newSheet.style.opacity = smooth(u).toFixed(3);
        if (u >= 1) B.oldSheet.style.display = "none";
        else sheetDone = false;
      } else sheetDone = faced;
      const settled = B.bodies.every((b) => b.state === "home" || b.state === "gone");
      if ((faced && settled && sheetDone) || t > t0 + 3.2 * D) return wrapUp();
    }
    schedule();
  }

  function pickDirection(fallback: GravityDirection) {
    const fresh = intent && clock() - intent.at < SHOT_TTL ? intent : null;
    intent = null;
    return { direction: fresh?.direction ?? fallback, point: fresh?.point };
  }

  function startRun(s: Snapshot, direction: GravityDirection, point?: GravityPoint) {
    const set = host.opts();
    scene = build(s, set.reduced, direction === "back");
    if (!scene) return false;
    t0 = clock();
    last = t0;
    spare = 0;
    setBusy(true);
    showOutline(null);
    if (scene.calm) {
      act = "calm";
      pin();
      schedule();
      return true;
    }
    act = "run";
    faced = false;
    restoring = false;
    setLive(true);
    planOld(scene, point);
    pin();
    schedule();
    return true;
  }

  /** Called while the old view is still in the DOM, right before the wrapper renders the new one. */
  function swapTo(key: string | number) {
    const view = host.view();
    const set = host.opts();
    if (!host.visible() || document.hidden || !view) {
      // Off screen or in a hidden tab the swap is instant
      snapshot = null;
      intent = null;
      if (act !== "idle") wrapUp();
      return;
    }
    if ((act === "run" || act === "calm") && !keyArrived && !restoring && scene) {
      // A page dropped by hand was waiting for this key
      keyArrived = true;
      keyTime = clock();
      nextKey = key;
      if (act === "calm") setLive(false);
      return;
    }
    if (act === "hand" && held && scene) {
      // The key changed while a block was held: drop it and carry on
      dropHeld("forward", false);
      keyArrived = true;
      keyTime = clock();
      nextKey = key;
      focusInside = view.contains(document.activeElement);
      return;
    }
    if (act !== "idle") wrapUp();
    const s = snapshot && clock() - snapshot.at < SHOT_TTL ? snapshot : capture(set.reduced);
    snapshot = null;
    const { direction, point } = pickDirection(set.direction);
    if (!s) return;
    focusInside = view.contains(document.activeElement);
    if (!startRun(s, direction, point)) return;
    keyArrived = true;
    keyTime = clock();
    nextKey = key;
    if (act === "calm") setLive(false);
  }

  function arm(direction?: GravityDirection, point?: GravityPoint) {
    const set = host.opts();
    intent = { direction: direction ?? set.direction, point, at: clock() };
    if (act === "idle") snapshot = capture(set.reduced);
  }

  /** The held block is let go past the threshold (or the key changed): it flies on, the rest of the page follows. */
  function dropHeld(direction: GravityDirection, ask: boolean) {
    const B = scene;
    const b = held;
    if (!B || !b) return;
    held = null;
    b.state = "fly";
    B.el.style.overflow = "hidden";
    if (direction === "back" && !B.flip) flipBoard(B);
    t0 = clock();
    keyArrived = false;
    nextKey = null;
    faced = false;
    restoring = false;
    planOld(B, undefined, b);
    act = "run";
    letGoPress();
    if (ask) host.opts().onTurn?.(direction);
    schedule();
  }

  /** Turns the page from the control, a tap or the keyboard. */
  function turnPage(direction: GravityDirection, point?: GravityPoint) {
    const set = host.opts();
    if (!set.onTurn || act !== "idle") return;
    intent = { direction, point, at: clock() };
    set.onTurn(direction);
  }

  function lockText(on: boolean) {
    const shell = host.shell();
    if (!shell) return;
    shell.style.userSelect = on ? "none" : "";
    shell.style.setProperty("-webkit-user-select", on ? "none" : "");
  }

  function letGoPress() {
    const shell = host.shell();
    if (grasp && shell?.hasPointerCapture?.(grasp.id)) {
      try {
        shell.releasePointerCapture(grasp.id);
      } catch {
        /* already released */
      }
    }
    if (shell) shell.style.cursor = "";
    grasp = null;
    lockText(Boolean(pending));
    const outline = host.outline();
    if (outline) outline.style.translate = "";
  }

  /* -------------------------------------------------------------------------------------------------------------- */
  /* Wobble and outline of the live blocks                                                                          */
  /* -------------------------------------------------------------------------------------------------------------- */

  function livePieces(): Piece[] {
    const t = clock();
    if (t - liveCache.at < 300) return liveCache.pieces;
    const shell = host.shell();
    const view = host.view();
    if (!shell || !view) return [];
    const box = shell.getBoundingClientRect();
    const pieces = findPieces(view, box, scaleOf(shell, box), { top: 0, height: shell.offsetHeight });
    liveCache = { at: t, pieces };
    return pieces;
  }

  function rootPoint(ev: { clientX: number; clientY: number }) {
    const shell = host.shell();
    if (!shell) return null;
    const box = shell.getBoundingClientRect();
    const ratio = scaleOf(shell, box);
    return { x: (ev.clientX - box.left) / ratio, y: (ev.clientY - box.top) / ratio };
  }

  function pieceAt(x: number, y: number, pad = 0) {
    return livePieces().find((p) => Math.abs(x - p.cx) <= p.w / 2 + pad && Math.abs(y - p.cy) <= p.h / 2 + pad) ?? null;
  }

  function wobbleOf(el: Styled) {
    let w = wobbles.get(el);
    if (!w) {
      w = { a: 0, va: 0, tilt: 0, lift: 0, keep: { rotate: el.style.rotate, translate: el.style.translate } };
      wobbles.set(el, w);
    }
    return w;
  }

  function wobbleTick() {
    wobbleRaf = 0;
    const t = clock();
    const dt = Math.min(0.033, Math.max(0, (t - wobbleLast) / 1000));
    wobbleLast = t;
    let moving = false;
    for (const [el, w] of wobbles) {
      // A lightly damped spring: the block swings towards its tilt and, let go, drops back face up with a little rock
      const tilt = el === hovered ? w.tilt : 0;
      w.va += (-170 * (w.a - tilt) - 8 * w.va) * dt;
      w.a += w.va * dt;
      if (Math.abs(w.a) > 0.13) {
        w.a = Math.sign(w.a) * 0.13;
        w.va *= -0.3;
      }
      const goal = el === hovered ? -5 : 0;
      w.lift += (goal - w.lift) * Math.min(1, dt * 16);
      const quiet = Math.abs(w.a - tilt) < 0.0006 && Math.abs(w.va) < 0.01 && Math.abs(w.lift - goal) < 0.05;
      if (quiet && goal === 0) {
        el.style.rotate = w.keep.rotate;
        el.style.translate = w.keep.translate;
        wobbles.delete(el);
        continue;
      }
      el.style.rotate = `${w.a.toFixed(4)}rad`;
      el.style.translate = `0px ${w.lift.toFixed(2)}px`;
      if (!quiet) moving = true;
    }
    if (moving) wobbleRaf = window.requestAnimationFrame(wobbleTick);
  }

  function wakeWobble() {
    if (wobbleRaf || typeof window === "undefined") return;
    wobbleLast = clock();
    wobbleRaf = window.requestAnimationFrame(wobbleTick);
  }

  /** Stops the wobble; `clock` puts every block straight at once (before a copy is taken). */
  function calmWobble(immediately: boolean) {
    hovered = null;
    lastPoint = null;
    if (!immediately) return wakeWobble();
    if (wobbleRaf) window.cancelAnimationFrame(wobbleRaf);
    wobbleRaf = 0;
    for (const [el, w] of wobbles) {
      el.style.rotate = w.keep.rotate;
      el.style.translate = w.keep.translate;
    }
    wobbles.clear();
    liveCache.at = -1e9;
  }

  function kick(p: Piece, amount: number) {
    const w = wobbleOf(p.el);
    w.va += within(amount / Math.sqrt(((p.w * p.h) / REF_AREA) * p.weight), -1.6, 1.6);
    wakeWobble();
  }

  function showOutline(p: Piece | null) {
    const outline = host.outline();
    if (!outline) return;
    if (!p) {
      outline.style.opacity = "0";
      return;
    }
    outline.style.width = `${(p.w + 12).toFixed(2)}px`;
    outline.style.height = `${(p.h + 12).toFixed(2)}px`;
    outline.style.transform = `translate3d(${(p.cx - p.w / 2 - 6).toFixed(2)}px, ${(p.cy - p.h / 2 - 6).toFixed(2)}px, 0px)`;
    outline.style.opacity = "1";
  }

  function hover(ev: PointerEvent) {
    const set = host.opts();
    const shell = host.shell();
    if (!shell || act !== "idle") return;
    const at = rootPoint(ev);
    if (!at) return;
    const hitEl = ev.target instanceof Element ? ev.target : null;
    const inView = Boolean(hitEl && host.view()?.contains(hitEl));
    const p = inView ? pieceAt(at.x, at.y, 4) : null;
    if (set.onTurn) {
      const plain = p && hitEl && !hitEl.closest(NO_GRAB) && !textUnder(ev.clientX, ev.clientY);
      shell.style.cursor = plain ? "grab" : "";
    }
    if (!set.wobble) return;
    if (set.reduced) {
      showOutline(p);
      return;
    }
    const before = lastPoint;
    lastPoint = at;
    hovered = p?.el ?? null;
    if (p) {
      // Lifted where the pointer is, the block hangs from that point: the far end dips (small blocks dip more)
      const most = within(0.045 * Math.sqrt(REF_AREA / (p.w * p.h * p.weight)), 0.03, 0.1);
      wobbleOf(p.el).tilt = -within((at.x - p.cx) / (p.w / 2), -1, 1) * most;
      if (before) {
        const dx = at.x - before.x;
        const dy = at.y - before.y;
        if (Math.abs(dx) + Math.abs(dy) < 160) {
          // The pointer drags across the block like a hand brushing a loose tile: it turns by the lever of that push
          const rx = at.x - p.cx;
          const ry = at.y - p.cy;
          const spread = ((p.w * p.w + p.h * p.h) / 12) * p.weight;
          const w = wobbleOf(p.el);
          w.va += within((2.4 * (rx * dy - ry * dx)) / spread, -1.2, 1.2);
        }
      }
    }
    wakeWobble();
  }

  /** Mouse over the control: every block rocks a little, as if the page had been nudged. */
  function shake() {
    const set = host.opts();
    if (act !== "idle" || !set.wobble || set.reduced) return;
    for (const p of livePieces()) kick(p, (Math.random() < 0.5 ? -1 : 1) * (0.8 + Math.random() * 0.6));
  }

  /* -------------------------------------------------------------------------------------------------------------- */
  /* Pointer                                                                                                        */
  /* -------------------------------------------------------------------------------------------------------------- */

  function onDown(ev: PointerEvent) {
    const set = host.opts();
    const shell = host.shell();
    const view = host.view();
    if (!set.onTurn || !shell || !view || grasp) return;
    if (ev.pointerType === "mouse" && ev.button !== 0) return;
    const hitEl = ev.target instanceof Element ? ev.target : null;
    if (!hitEl || hitEl.closest(NO_GRAB)) return;
    if (act !== "idle") {
      // The live page is hidden while blocks move, so the grasp lands on the wrapper itself
      pending = { id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, at: clock() };
      lockText(true);
      if (ev.pointerType === "mouse") ev.preventDefault();
      return;
    }
    if (!view.contains(hitEl)) return;
    const at = rootPoint(ev);
    if (!at) return;
    const onText = ev.pointerType === "mouse" && textUnder(ev.clientX, ev.clientY);
    // A grasp off text must not select the page's text on its way
    if (!onText) lockText(true);
    const piece = pieceAt(at.x, at.y);
    grasp = {
      id: ev.pointerId,
      x0: ev.clientX,
      y0: ev.clientY,
      at: clock(),
      touch: ev.pointerType === "touch",
      onText,
      piece,
      mode: "wait",
      dy: 0,
      samples: [],
    };
    if (grasp.touch && piece && set.wobble) {
      // A finger on a block: it rocks (or, calm, shows its outline)
      if (set.reduced) {
        window.clearTimeout(outlineTimer);
        showOutline(piece);
      } else kick(piece, at.x < piece.cx ? -1 : 1);
    }
  }

  function grab(ev: PointerEvent, p: Grasp) {
    const shell = host.shell();
    const piece = p.piece;
    if (!shell || !piece) return false;
    const s = capture(false);
    const B = s ? build(s, false, false) : null;
    if (!s || !B) return false;
    const body = B.bodies.find((b) => b.src === piece.el) ?? null;
    if (!body) {
      B.el.remove();
      return false;
    }
    scene = B;
    held = body;
    body.state = "held";
    // The held block is drawn above the others and may leave the frame while it is carried
    B.el.appendChild(body.node);
    B.el.style.overflow = "visible";
    const top = regionTopOf(B);
    const at = rootPoint(ev);
    const sx = at ? at.x : body.x;
    const sy = at ? at.y - top : body.y;
    // Where the block was taken, in its own frame (it is straight when taken)
    const start = rootPoint({ clientX: p.x0, clientY: p.y0 });
    grip.x = (start ? start.x : sx) - body.x;
    grip.y = (start ? start.y - top : sy) - body.y;
    aim.x = sx;
    aim.y = sy;
    focusInside = Boolean(host.view()?.contains(document.activeElement));
    t0 = clock();
    last = t0;
    spare = 0;
    act = "hand";
    setLive(true);
    setBusy(true);
    showOutline(null);
    pin();
    schedule();
    return true;
  }

  function onMove(ev: PointerEvent) {
    const shell = host.shell();
    const set = host.opts();
    if (!shell) return;
    if (!grasp) {
      if (ev.pointerType !== "touch") hover(ev);
      return;
    }
    if (ev.pointerId !== grasp.id || grasp.mode === "text") return;
    const box = shell.getBoundingClientRect();
    const ratio = scaleOf(shell, box);
    const dx = (ev.clientX - grasp.x0) / ratio;
    const dy = (ev.clientY - grasp.y0) / ratio;
    if (grasp.mode === "wait") {
      const far = Math.hypot(dx, dy);
      if (far < (grasp.onText ? 10 : 6)) return;
      // From text, only a clearly vertical pull takes the block; anything else stays a text selection
      if (grasp.onText && Math.abs(dy) < Math.abs(dx) * 1.5) {
        grasp.mode = "text";
        return;
      }
      if (grasp.touch && !set.touchDrag) {
        letGoPress();
        return;
      }
      lockText(true);
      window.getSelection?.()?.removeAllRanges();
      try {
        shell.setPointerCapture(grasp.id);
      } catch {
        /* the pointer is gone */
      }
      shell.style.cursor = "grabbing";
      calmWobble(true);
      if (!grasp.piece || set.reduced || !grab(ev, grasp)) grasp.mode = "nudge";
      else grasp.mode = "hold";
    }
    ev.preventDefault();
    if (grasp.onText) window.getSelection?.()?.removeAllRanges();
    const t = clock();
    grasp.dy = dy;
    grasp.samples.push({ t, y: dy });
    while (grasp.samples.length > 2 && t - grasp.samples[0]!.t > 90) grasp.samples.shift();
    if (grasp.mode === "hold" && scene) {
      const at = rootPoint(ev);
      if (at) {
        aim.x = at.x;
        aim.y = at.y - regionTopOf(scene);
      }
    } else if (grasp.mode === "nudge" && grasp.piece) {
      // Calm version (or no block to take): the outline gives a little along the pull
      const outline = host.outline();
      showOutline(grasp.piece);
      if (outline) outline.style.translate = `0px ${(Math.sign(dy) * Math.min(12, Math.abs(dy) * 0.25)).toFixed(1)}px`;
    }
  }

  function onUp(ev: PointerEvent) {
    const set = host.opts();
    if (pending && ev.pointerId === pending.id) {
      const e = pending;
      pending = null;
      if (!grasp) lockText(false);
      if (
        ev.type !== "pointercancel" &&
        set.tapToTurn &&
        clock() - e.at < 450 &&
        Math.hypot(ev.clientX - e.x0, ev.clientY - e.y0) < 10
      ) {
        if (act === "idle") turnPage("forward", { x: ev.clientX, y: ev.clientY });
        else deferred = { point: { x: ev.clientX, y: ev.clientY }, at: clock() };
      }
      return;
    }
    if (!grasp || ev.pointerId !== grasp.id) return;
    const p = grasp;
    const cancelled = ev.type === "pointercancel";
    if (p.touch && set.reduced) {
      window.clearTimeout(outlineTimer);
      outlineTimer = window.setTimeout(() => showOutline(null), 700);
    }
    if (p.mode === "wait" || p.mode === "text") {
      letGoPress();
      // A plain click or tap knocks the block under it loose and turns forward; on letters only if nothing got selected
      if (
        p.mode === "wait" &&
        !cancelled &&
        (!p.onText || window.getSelection?.()?.isCollapsed !== false) &&
        set.tapToTurn &&
        clock() - p.at < 450 &&
        Math.hypot(ev.clientX - p.x0, ev.clientY - p.y0) < 10
      ) {
        turnPage("forward", { x: ev.clientX, y: ev.clientY });
      }
      return;
    }
    const first = p.samples[0];
    const lastSample = p.samples[p.samples.length - 1];
    const speed = first && lastSample && lastSample.t > first.t ? (lastSample.y - first.y) / (lastSample.t - first.t) : 0;
    if (p.mode === "nudge") {
      letGoPress();
      if (!p.touch || !set.reduced) showOutline(null);
      if (!cancelled && (Math.abs(p.dy) > 48 || Math.abs(speed) > 0.6)) turnPage(p.dy > 0 ? "forward" : "back");
      return;
    }
    const B = scene;
    const b = held;
    if (!B || !b) return letGoPress();
    const pulled = b.y - b.hy;
    const reach = 0.2 * B.height;
    if (!cancelled && (pulled > reach || speed > 0.8)) return dropHeld("forward", true);
    if (!cancelled && (pulled < -reach || speed < -0.8)) return dropHeld("back", true);
    // Not far enough: it springs back into its place
    b.state = "back";
    act = "back";
    backAt = clock();
    const shell = host.shell();
    if (shell?.hasPointerCapture?.(p.id)) shell.releasePointerCapture(p.id);
    grasp = null;
    lockText(false);
    if (shell) shell.style.cursor = "";
    schedule();
  }

  function onLeave(ev: PointerEvent) {
    if (ev.pointerType === "touch") return;
    const shell = host.shell();
    if (shell && !grasp) shell.style.cursor = "";
    if (host.opts().reduced) showOutline(null);
    calmWobble(false);
  }

  /** Text selection must not start or spread while a block is held or a grasp is meant as a drag. */
  function onSelectStart(ev: Event) {
    if (pending || act === "hand" || (grasp && grasp.mode !== "text" && !grasp.onText)) ev.preventDefault();
  }

  function abort() {
    if (act !== "idle") wrapUp();
  }

  function dispose() {
    window.clearTimeout(outlineTimer);
    calmWobble(true);
    keyArrived = false;
    nextKey = null;
    snapshot = null;
    intent = null;
    if (act !== "idle" || scene) wrapUp();
  }

  return { swapTo, arm, turnPage, onDown, onMove, onUp, onLeave, shake, onSelectStart, abort, dispose };
}


/* ------------------------------------------------------------------------------------------------------------------ */
/* Component                                                                                                          */
/* ------------------------------------------------------------------------------------------------------------------ */

/** Two blocks tumbling over a downward arrow. */
function TumbleIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="currentColor">
      <rect x="1.5" y="1" width="5.5" height="4" rx="1" transform="rotate(-14 4.25 3)" opacity="0.6" />
      <rect x="8.5" y="2.5" width="5.5" height="4" rx="1" transform="rotate(12 11.25 4.5)" />
      <path d="M8 8.2a.8.8 0 0 1 .8.8v3.3l1.15-1.15a.8.8 0 1 1 1.13 1.13l-2.5 2.5a.8.8 0 0 1-1.16 0l-2.5-2.5a.8.8 0 1 1 1.13-1.13L7.2 12.3V9a.8.8 0 0 1 .8-.8Z" />
    </svg>
  );
}

const SHELL_EVENTS = ["pointerdown", "pointermove", "pointerleave"] as const;
const WINDOW_EVENTS = ["pointerup", "pointercancel", "popstate"] as const;
const DOCUMENT_EVENTS = ["visibilitychange", "selectstart"] as const;

/**
 * Page transition by gravity. The blocks of the outgoing view (elements with `data-gravity`) come loose one after
 * another, starting with those nearest the floor: each hops, spins according to its size and drops out of the frame.
 * The incoming view's blocks then fall from above, strike their own slots, bounce and come to rest — rigid boxes with
 * corner impacts, friction and torque; heavy blocks bounce less. Going back reverses gravity. Underneath, the page
 * background cross-fades smoothly.
 *
 * With `onTurn` the view is a toy too: grab a block and it hangs from the pointer and swings; drag or fling it down to
 * drop the page, up to reverse gravity; tap to knock the block under the finger loose; with a mouse, blocks lift and
 * tilt under the pointer; the round button at the bottom edge and the arrow keys are the keyboard way.
 *
 * The falling blocks are DOM copies: canvases turn into pictures (WebGL needs `preserveDrawingBuffer` to show), video
 * into its current frame, iframes into empty boxes. A copy keeps inherited text styles but not styles that come from
 * parent selectors. Reduced motion: a short cross-fade instead. Off screen or in a background tab: an instant swap.
 * Copies are `aria-hidden` and inert; the live view is hidden from assistive tech and focus while blocks move, the
 * wrapper carries `aria-busy`, and focus that disappeared with the old view lands on the wrapper.
 *
 * @example Local state (tabs, steps)
 * ```tsx
 * const [step, setStep] = useState(0);
 * const direction = useGravityDirection(step, { order: [0, 1, 2] });
 * <GravitySwap transitionKey={step} direction={direction} onTurn={(d) => setStep((s) => s + (d === "forward" ? 1 : -1))}>
 *   <section>
 *     <h2 data-gravity>Step {step + 1}</h2>
 *     <p data-gravity>…</p>
 *     <div data-gravity="2" className="rounded-lg border p-4">A heavier card</div>
 *   </section>
 * </GravitySwap>
 * ```
 *
 * @example Next.js App Router — wrap the pages in a client layout piece (not template.tsx: it remounts per route)
 * ```tsx
 * // app/page-transition.tsx
 * "use client";
 * import { usePathname } from "next/navigation";
 * export function PageTransition({ children }: { children: React.ReactNode }) {
 *   const pathname = usePathname();
 *   return <GravitySwap transitionKey={pathname} direction={useGravityDirection(pathname)}>{children}</GravitySwap>;
 * }
 *
 * // app/layout.tsx: <GravitySwapProvider><SiteHeader /><PageTransition>{children}</PageTransition></GravitySwapProvider>
 * // SiteHeader: <GravitySwapLink><Link href="/pricing">Pricing</Link></GravitySwapLink>
 * // In code: const gravity = useGravitySwap(); gravity.prepare("back"); router.push("/");
 * ```
 * The browser's own back and forward buttons are handled through `capturePopState`.
 */
export function GravitySwap({
  transitionKey,
  direction = "forward",
  children,
  blockSelector = "[data-gravity]",
  maxBlocks,
  duration,
  bounce,
  spin,
  reducedMotion = "user",
  onTurn,
  tapToTurn = true,
  wobble,
  touchDrag = true,
  control = true,
  controlLabel = "Drop the page",
  controlAriaLabel = "Drop to the next page. Arrow down: next, Arrow up: previous",
  capturePopState = true,
  onComplete,
  controlClassName,
  className,
  ...divProps
}: GravitySwapProps) {
  const prefersCalm = React.useSyncExternalStore(motionStore.subscribe, motionStore.read, motionStore.server);
  const calm = reducedMotion === "always" || (reducedMotion === "user" && prefersCalm);

  const options: Options = {
    direction,
    selector: blockSelector || "[data-gravity]",
    maxBlocks: Math.round(numberProp(maxBlocks, 1, 40, 24)),
    duration: numberProp(duration, 600, 4000, 1500),
    bounce: numberProp(bounce, 0, 0.8, 0.42),
    spin: numberProp(spin, 0, 2, 1),
    reduced: calm,
    onTurn,
    tapToTurn,
    wobble: wobble ?? onTurn !== undefined,
    touchDrag,
    capturePopState,
    onComplete,
  };
  const latest = React.useRef(options);

  // DOM nodes the engine works with
  const nodes = React.useRef<{
    shell: HTMLDivElement | null;
    view: HTMLDivElement | null;
    layer: HTMLDivElement | null;
    tray: HTMLDivElement | null;
    outline: HTMLDivElement | null;
  }>({ shell: null, view: null, layer: null, tray: null, outline: null });
  const inViewport = React.useRef(true);

  const [engine] = React.useState(() =>
    createEngine({
      shell: () => nodes.current.shell,
      view: () => nodes.current.view,
      tray: () => nodes.current.tray,
      outline: () => nodes.current.outline,
      opts: () => latest.current,
      visible: () => inViewport.current,
    }),
  );

  // The key on screen lags one layout pass behind: the outgoing view is copied first, then the new one renders
  const [painted, setPainted] = React.useState(transitionKey);
  const settled = Object.is(painted, transitionKey);
  const outgoing = React.useRef<React.ReactNode>(children);

  useBeforePaint(() => {
    latest.current = options;
    if (settled) outgoing.current = children;
  });

  useBeforePaint(() => {
    if (settled) return;
    engine.swapTo(transitionKey);
    setPainted(transitionKey);
  }, [settled, transitionKey, engine]);

  // Link and code hand-off: always this wrapper's own mailbox, and the provider's one if there is a provider
  const shared = React.useContext(GravityContext);
  const [mailbox] = React.useState<Mailbox>(() => ({ current: null }));
  React.useEffect(() => {
    const api: GravityApi = { prepare: (way, point) => engine.arm(way, point) };
    const boxes = shared ? [mailbox, shared] : [mailbox];
    for (const box of boxes) box.current = api;
    return () => {
      for (const box of boxes) if (box.current === api) box.current = null;
    };
  }, [engine, mailbox, shared]);

  React.useEffect(() => {
    const shell = nodes.current.shell;
    if (!shell) return;
    nodes.current.layer?.setAttribute("inert", "");
    const router: EventListenerObject = {
      handleEvent(ev: Event) {
        switch (ev.type) {
          case "pointerdown":
            return engine.onDown(ev as PointerEvent);
          case "pointermove":
            return engine.onMove(ev as PointerEvent);
          case "pointerleave":
            return engine.onLeave(ev as PointerEvent);
          case "pointerup":
          case "pointercancel":
            return engine.onUp(ev as PointerEvent);
          case "popstate":
            if (latest.current.capturePopState) engine.arm();
            return;
          case "visibilitychange":
            if (document.visibilityState === "hidden") engine.abort();
            return;
          case "selectstart":
            return engine.onSelectStart(ev);
        }
      },
    };
    for (const type of SHELL_EVENTS) shell.addEventListener(type, router);
    // A release may happen outside the wrapper: listen on the window, in the capture phase
    for (const type of WINDOW_EVENTS) window.addEventListener(type, router, true);
    for (const type of DOCUMENT_EVENTS) document.addEventListener(type, router);
    const watcher =
      typeof IntersectionObserver === "function"
        ? new IntersectionObserver((entries) => {
            inViewport.current = entries.some((entry) => entry.isIntersecting);
            if (!inViewport.current) engine.abort();
          })
        : null;
    watcher?.observe(shell);
    return () => {
      watcher?.disconnect();
      for (const type of SHELL_EVENTS) shell.removeEventListener(type, router);
      for (const type of WINDOW_EVENTS) window.removeEventListener(type, router, true);
      for (const type of DOCUMENT_EVENTS) document.removeEventListener(type, router);
      engine.dispose();
    };
  }, [engine]);

  const interactive = onTurn !== undefined;
  // Only the blocks keep vertical touch swipes for themselves: the page around them still scrolls
  const scope = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const touchRule =
    interactive && touchDrag
      ? `[data-gravity-scope="${scope}"] :where(${options.selector.replace(/[{}<]/g, "")}){touch-action:pan-x pinch-zoom}`
      : "";

  return (
    <GravityContext.Provider value={mailbox}>
      {touchRule ? <style>{touchRule}</style> : null}
      <div
        {...divProps}
        data-gravity-scope={scope}
        ref={(node) => {
          nodes.current.shell = node;
        }}
        className={cn("relative isolate", className)}
      >
        <div
          ref={(node) => {
            nodes.current.view = node;
          }}
          tabIndex={-1}
          className="outline-none"
        >
          {settled ? children : outgoing.current}
        </div>

        {/* Reduced motion: the block under the pointer is outlined instead of tilting */}
        <div
          aria-hidden="true"
          ref={(node) => {
            nodes.current.outline = node;
          }}
          className="pointer-events-none absolute left-0 top-0 z-10 rounded-[calc(var(--radius,0.5rem)+4px)] border-2 border-dashed border-primary opacity-0 ring-4 ring-background/60 transition-[opacity,translate] duration-150 motion-reduce:transition-none"
        />

        <div
          aria-hidden="true"
          ref={(node) => {
            nodes.current.layer = node;
          }}
          className="pointer-events-none absolute inset-x-0 top-0 z-20 h-0 select-none"
        >
          <div
            ref={(node) => {
              nodes.current.tray = node;
            }}
            className="absolute inset-x-0 top-0 h-0"
          />
        </div>

        {interactive && control ? (
          <div className="pointer-events-none sticky bottom-0 z-30 h-0">
            <button
              type="button"
              data-gravity-control=""
              aria-label={controlAriaLabel}
              aria-keyshortcuts="ArrowDown ArrowUp"
              onPointerEnter={(ev) => {
                if (ev.pointerType === "mouse") engine.shake();
              }}
              onClick={(ev) => engine.turnPage("forward", ev.detail ? { x: ev.clientX, y: ev.clientY } : undefined)}
              onKeyDown={(ev) => {
                const way = ev.key === "ArrowDown" ? "forward" : ev.key === "ArrowUp" ? "back" : null;
                if (!way) return;
                ev.preventDefault();
                engine.turnPage(way);
              }}
              className={cn(
                "pointer-events-auto absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 select-none items-center gap-2 whitespace-nowrap rounded-full bg-foreground py-1.5 pl-1.5 pr-3.5 text-xs font-medium text-background shadow-lg transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
                controlClassName,
              )}
            >
              <span className="grid size-6 place-items-center rounded-full bg-background/15">
                <TumbleIcon />
              </span>
              {controlLabel}
            </button>
          </div>
        ) : null}
      </div>
    </GravityContext.Provider>
  );
}

export default GravitySwap;

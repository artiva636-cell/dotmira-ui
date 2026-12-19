"use client";
/**
 * Advent Door Transition (Dotmira catalog)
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

/** `"forward"` — a door is cut and opened into the next page; `"back"` — the page shrinks into its door, which closes. */
export type DoorDirection = "forward" | "back";

/** A rectangle in viewport (client) coordinates, like `getBoundingClientRect()`. */
export type DoorBox = { x: number; y: number; width: number; height: number };

/** A point in viewport (client) coordinates. */
export type DoorPoint = { x: number; y: number };

/** Where to cut the door: around an element, around a rectangle, or a door of the default size centred on a point. */
export type DoorFrom = Element | DoorBox | DoorPoint;

/** What `prepare()` of {@link useAdventDoor} takes. */
export type DoorPrepareOptions = {
  /** `"back"` closes a door instead of opening one. Without it a door is opened when `from` is given. */
  direction?: DoorDirection;
  /** Where the door is cut. Without it: the door the visitor came through (back), else the middle of the view. */
  from?: DoorFrom;
  /** Text shown in the dark opening behind the door — usually the name of the next page. */
  label?: string;
};

/** Props of {@link AdventDoor}. */
export type AdventDoorProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  /**
   * Required. Names the view on screen — a pathname, a tab, a step. Whenever it changes, a door is cut out of the
   * outgoing view (around the link that was clicked), it swings open on its hinge, and the next view grows out of the
   * dark opening behind it. Going back, the old view shrinks into the door it came from and the door closes.
   */
  transitionKey: string | number;
  /**
   * Used when the change was not started by a click on a door link (code, the browser's back button). A click on a
   * link always opens a door around that link, unless the link says `direction="back"`. {@link useDoorDirection}
   * can work it out from the keys.
   */
  direction?: DoorDirection;
  /** Content of the view. */
  children?: React.ReactNode;
  /** Text for the opening when nobody gave one (a change from code): the name of the page `key`. */
  labelFor?: (key: string | number) => string | undefined;
  /** Milliseconds of a whole change, from the first cut to the new view at rest; 900–4000, default 1600. */
  duration?: number;
  /** Side of the hinge: `"start"` (default; left, right in right-to-left text) or `"end"`. */
  hinge?: "start" | "end";
  /** Smallest side of a door in px (16–240, default 64): a door around a tiny link is never smaller. */
  minDoorSize?: number;
  /**
   * CSS selector of elements a door is cut around on click, hover and drag. Default `"[data-advent-door]"` —
   * {@link AdventDoorLink} sets that attribute on its child. An element with `aria-current="page"` is never a door.
   */
  doorSelector?: string;
  /** With a mouse or pen, the door of the element under the pointer is perforated and opens a crack. Default `true`. */
  peek?: boolean;
  /** A sideways drag on a door element opens its door by hand; past half way (or a flick) it goes through. Default `true`. */
  dragToOpen?: boolean;
  /**
   * Motion preference: `"user"` (default) obeys the operating system, `"always"` and `"never"` override it. Reduced
   * motion turns the change into a short cross-fade with the cut outline in place; hover, drag and keys still work.
   */
  reducedMotion?: "user" | "always" | "never";
  /**
   * Makes the whole view playable and is called with the way to go: a click or tap on an empty spot cuts a door
   * right there (`"forward"`, with the point); the round button and the arrow keys send `"forward"` or `"back"`.
   * Change `transitionKey` in it (calling a router is fine — a door that was opened waits 2 s for the new key and
   * closes again if nothing came).
   */
  onTurn?: (direction: DoorDirection, point?: DoorPoint) => void;
  /** With `onTurn`, whether a click or tap on an empty spot (not on links, controls or text) cuts a door. Default `true`. */
  tapToTurn?: boolean;
  /** With `onTurn`, a dashed outline of the door that a click would cut follows the mouse. Default `true` with `onTurn`. */
  ghost?: boolean;
  /** Renders the round button pinned to the bottom of the view when `onTurn` is set — the keyboard way in. Default `true`. */
  control?: boolean;
  /** Text on that button. Default `"Open a door"`. */
  controlLabel?: React.ReactNode;
  /** Screen-reader name of the button. */
  controlAriaLabel?: string;
  /** Classes added to the button. */
  controlClassName?: string;
  /** Takes the snapshot on browser back/forward too, before the router paints the next view. Default `true`. */
  capturePopState?: boolean;
  /** Fires with the new key once the new view is fully open. */
  onComplete?: (key: string | number) => void;
};

/* ------------------------------------------------------------------------------------------------------------------ */
/* Hand-off for links and code                                                                                        */
/* ------------------------------------------------------------------------------------------------------------------ */

type DoorApi = {
  /** Copy the view now (before a router swaps it) and remember where to cut the door. */
  prepare: (options?: DoorPrepareOptions) => void;
};

type Mailbox = { current: DoorApi | null };

const DoorContext = React.createContext<Mailbox | null>(null);

/**
 * Put it high in the tree (around the site header and the {@link AdventDoor}) when the links that change pages sit
 * outside the transition: every {@link AdventDoorLink} below it then talks to the transition.
 */
export function AdventDoorProvider({ children }: { children?: React.ReactNode }) {
  const [mailbox] = React.useState<Mailbox>(() => ({ current: null }));
  return <DoorContext.Provider value={mailbox}>{children}</DoorContext.Provider>;
}

/** For navigation started in code: call `prepare({ from, label })` and then `router.push(…)`. */
export function useAdventDoor(): DoorApi {
  const mailbox = React.useContext(DoorContext);
  return React.useMemo(
    () => ({
      prepare(options?: DoorPrepareOptions) {
        mailbox?.current?.prepare(options);
      },
    }),
    [mailbox],
  );
}

type LinkChildProps = {
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  "data-advent-door"?: string;
  "data-advent-label"?: string;
  "data-advent-direction"?: string;
};

/**
 * Give it exactly one link or button as a child. The child becomes a door: hovering it perforates its outline and
 * opens it a crack, dragging it sideways opens it by hand, and a click cuts the door around it before the router
 * changes the page. `label` is shown in the opening (default: the child's text). Clicks with Ctrl, Cmd, Shift or Alt
 * (a new tab or window) pass untouched, and the child's own `onClick` always runs after.
 *
 * ```tsx
 * <AdventDoorLink label="Pricing"><Link href="/pricing">Pricing</Link></AdventDoorLink>
 * ```
 */
export function AdventDoorLink({
  direction,
  label,
  children,
}: {
  direction?: DoorDirection;
  label?: string;
  children: React.ReactElement;
}) {
  const api = useAdventDoor();
  if (!React.isValidElement<LinkChildProps>(children)) return children;
  const theirs = children.props.onClick;
  const onClick = (ev: React.MouseEvent<HTMLElement>) => {
    const modified = ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey;
    if (ev.button === 0 && !modified) api.prepare({ direction, from: ev.currentTarget, label });
    theirs?.(ev);
  };
  return React.cloneElement(children, {
    onClick,
    "data-advent-door": "",
    "data-advent-label": label,
    "data-advent-direction": direction,
  });
}

/**
 * `"forward"` or `"back"` for a sequence of keys. Given `order`, a key earlier in the list is back. Without it, the
 * hook keeps a trail of visited keys: returning to the one before is back, everything else forward.
 */
export function useDoorDirection(key: string | number, options?: { order?: readonly (string | number)[] }): DoorDirection {
  const [trail] = React.useState(() => ({ last: key, way: "forward" as DoorDirection, visited: [key] }));
  if (Object.is(trail.last, key)) return trail.way;
  const list = options?.order;
  if (list) {
    const was = list.indexOf(trail.last);
    const is = list.indexOf(key);
    trail.way = was >= 0 && is >= 0 && is < was ? "back" : "forward";
    trail.visited = [key];
  } else if (trail.visited.length >= 2 && Object.is(trail.visited[trail.visited.length - 2], key)) {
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

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const unit = (v: number) => clamp(v, 0, 1);
const smooth = (v: number) => unit(v) * unit(v) * (3 - 2 * unit(v));
const inOut = (v: number) => {
  const x = unit(v);
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
};
const easeIn = (v: number) => unit(v) ** 3;
/** Ease-out with a small overshoot: the door swings a little past open and settles back. */
const swingOut = (v: number) => {
  const x = unit(v) - 1;
  return 1 + 2.2 * x * x * x + 1.2 * x * x;
};
const numberProp = (value: number | undefined, lo: number, hi: number, fallback: number) =>
  Number.isFinite(value) ? clamp(value as number, lo, hi) : fallback;
const px = (v: number) => `${v.toFixed(2)}px`;

/** Open angle of the door, degrees. */
const OPEN = 106;
/** Crack of a door under the pointer: from the hinge side to the free side, degrees. */
const PEEK_MIN = 5;
const PEEK_MAX = 32;
/** Thickness of the card the door is cut from, px. */
const CARD = 4;
/** Space around the element inside its door, px. */
const PAD = 6;
/** A door opened by a click waits this long for the new key, then closes again, ms. */
const KEY_WAIT = 2000;
/** Cross-fade of the reduced-motion version, ms. */
const CALM_MS = 320;
/** Perforation: dash and gap, px. */
const DASH = 6;
const GAP = 4;

/** Where a press or a click is the element's own business. */
const OWN_BUSINESS = [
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
  "[data-advent-nodoor]",
].join(",");

/** Inherited text styles that a copied part of the page keeps inline, since it no longer sits inside its parents. */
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
  "white-space",
  "direction",
  "-webkit-font-smoothing",
];

/** The copied element's own look at that moment (it may be in a hover state the copy would lose). */
const OWN_LOOK = ["background-color", "background-image", "border-color", "box-shadow", "color", "border-radius"];

/** True when the point is over a glyph of text: there a press selects text and a click is not a cut. */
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
    const parts = (rgba[1] ?? "").split(/[\s,]+/).filter(Boolean);
    if (parts.length === 4) return Number(parts[3]);
  }
  return 1;
}

/**
 * The colour a part of the page sits on: its background and those of its ancestors, layered until an opaque one.
 * Copies are painted on it, so a part without a background of its own does not turn see-through.
 */
function surfaceOf(el: Element | null) {
  const layers: string[] = [];
  for (let node: Element | null = el; node; node = node.parentElement) {
    const colour = getComputedStyle(node).backgroundColor;
    const alpha = alphaOf(colour);
    if (alpha <= 0) continue;
    layers.push(colour);
    if (alpha >= 0.995) break;
  }
  const lastLayer = layers[layers.length - 1];
  if (lastLayer === undefined || alphaOf(lastLayer) < 0.995) layers.push("Canvas");
  const base = layers.pop() ?? "Canvas";
  return [...layers.map((c) => `linear-gradient(${c}, ${c})`), base].join(", ");
}

/** Copies the pixels of every canvas of `from` into the matching canvas of `to` (a cloned canvas starts empty). */
function copyCanvases(from: ParentNode, to: ParentNode) {
  const source = from.querySelectorAll("canvas");
  to.querySelectorAll("canvas").forEach((canvas, i) => {
    const src = source[i];
    if (!src || !canvas.width || !canvas.height) return;
    try {
      canvas.getContext("2d")?.drawImage(src, 0, 0);
    } catch {
      /* a tainted or lost canvas stays empty */
    }
  });
}

/** Makes a deep copy safe to show: no ids or form names, a still frame instead of video, no frames, no focus. */
function scrub(live: Element, copy: HTMLElement) {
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
      /* a cross-origin video: an empty frame */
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
  for (const el of [copy, ...Array.from(copy.querySelectorAll<HTMLElement>("[id],[name],[autofocus],[autoplay],[tabindex]"))]) {
    el.removeAttribute("id");
    el.removeAttribute("autofocus");
    el.removeAttribute("autoplay");
    el.removeAttribute("tabindex");
    if (/^(INPUT|SELECT|TEXTAREA|BUTTON|FORM|OUTPUT|FIELDSET)$/.test(el.tagName)) el.removeAttribute("name");
  }
  copy.setAttribute("aria-hidden", "true");
}

function isElement(value: unknown): value is Element {
  return typeof Element !== "undefined" && value instanceof Element;
}

function textOf(el: Element) {
  const own = el.getAttribute("data-advent-label") || el.getAttribute("aria-label") || el.textContent || "";
  const text = own.replace(/\s+/g, " ").trim();
  return text.length > 42 ? `${text.slice(0, 40).trimEnd()}…` : text;
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Engine                                                                                                             */
/* ------------------------------------------------------------------------------------------------------------------ */

type Key = string | number;

/** A rectangle in the stage's px (the stage covers the visible band of the wrapper). */
type Box = { x: number; y: number; w: number; h: number };

/** The part of the wrapper that is on screen: top and height in the wrapper's px, top in viewport px. */
type Band = { top: number; height: number; width: number; viewTop: number };

/** A door remembered for the way back: in the view's own px, so it is found again on the same page. */
type Saved = { x: number; y: number; w: number; h: number; label: string };

type Rig = {
  stage: HTMLDivElement;
  band: Band;
  sheet: HTMLElement | null;
  /** Position of the view's copy inside the stage. */
  at: { x: number; y: number };
  shadow: HTMLDivElement;
  well: HTMLDivElement;
  label: HTMLSpanElement;
  pivot: HTMLDivElement;
  front: HTMLDivElement;
  face: HTMLElement | null;
  frontShade: HTMLDivElement;
  backShade: HTMLDivElement;
  cutUnder: SVGPathElement;
  cutOver: SVGPathElement;
  crease: SVGPathElement;
  tip: SVGCircleElement;
  box: Box;
  /** Hinge on the right-hand side. */
  end: boolean;
  /** Length of the three cut sides, px. */
  length: number;
};

type Phase = "wait" | "cut" | "swing" | "hold" | "expand" | "undo" | "shrink" | "close" | "heal" | "calm";

type Run = {
  /** `null` until the key arrives, when nobody said which way. */
  dir: DoorDirection | null;
  phase: Phase;
  t0: number;
  rig: Rig;
  el: Element | null;
  angle: number;
  from: number;
  cut: number;
  cutFrom: number;
  keyArrived: boolean;
  key: Key | null;
  leaving: Key | null;
  armedAt: number;
  calm: boolean;
  label: string;
  /** The view was scaled for the "through the door" depth and must be reset. */
  scaled: boolean;
};

type Peek = {
  el: Element;
  rig: Rig;
  angle: number;
  vel: number;
  goal: number;
  cut: number;
  cutGoal: number;
  /** Reduced motion: how far a drag has faded the door (0–1). */
  fade: number;
  held: boolean;
  leaving: boolean;
  gone: boolean;
};

type Press = {
  id: number;
  el: Element;
  x0: number;
  y0: number;
  dragging: boolean;
  touch: boolean;
  q: number;
  samples: { t: number; x: number }[];
};

type Options = {
  direction: DoorDirection;
  duration: number;
  hingeEnd: boolean;
  minDoor: number;
  selector: string;
  peek: boolean;
  drag: boolean;
  reduced: boolean;
  onTurn?: (direction: DoorDirection, point?: DoorPoint) => void;
  tapToTurn: boolean;
  ghost: boolean;
  capturePopState: boolean;
  labelFor?: (key: Key) => string | undefined;
  onComplete?: (key: Key) => void;
};

type Host = {
  shell: () => HTMLDivElement | null;
  view: () => HTMLDivElement | null;
  layer: () => HTMLDivElement | null;
  ghost: () => HTMLDivElement | null;
  opts: () => Options;
  visible: () => boolean;
};

const SVG = "http://www.w3.org/2000/svg";

function svgEl<K extends keyof SVGElementTagNameMap>(name: K) {
  return document.createElementNS(SVG, name) as SVGElementTagNameMap[K];
}

/**
 * Builds the pieces of one door on a stage that covers the visible band: (the copy of the old view,) the shadow the
 * open door casts, the dark opening with its label, and the door itself — a front face (a copy of what was there), a
 * cardboard back, an edge, and the perforated cut drawn on the front.
 */
function makeRig(layer: HTMLDivElement, band: Band, box: Box, end: boolean, sheet: HTMLElement | null, at: { x: number; y: number }): Rig {
  const stage = document.createElement("div");
  stage.style.cssText = `position:absolute;left:0;top:${px(band.top)};width:100%;height:${px(band.height)};overflow:hidden;pointer-events:none;`;
  if (sheet) stage.appendChild(sheet);

  const shadow = document.createElement("div");
  shadow.style.cssText = "position:absolute;width:0;pointer-events:none;";

  const well = document.createElement("div");
  well.className = "border-2 border-muted bg-foreground dark:border-muted-foreground/30 dark:bg-black";
  well.style.cssText =
    "position:absolute;box-sizing:border-box;overflow:hidden;box-shadow:inset 0 8px 18px rgba(0,0,0,.55),inset 0 -2px 6px rgba(0,0,0,.35);";
  const label = document.createElement("span");
  label.className = "font-semibold text-background dark:text-foreground";
  label.style.cssText =
    "position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:0 10px;text-align:center;line-height:1.15;letter-spacing:-0.01em;overflow:hidden;opacity:0;";
  well.appendChild(label);

  const pivot = document.createElement("div");
  pivot.style.cssText = "position:absolute;transform-style:preserve-3d;will-change:transform;";

  const front = document.createElement("div");
  front.style.cssText = "position:absolute;inset:0;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden;";
  const frontShade = document.createElement("div");
  frontShade.style.cssText = "position:absolute;inset:0;pointer-events:none;";

  const svg = svgEl("svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "text-foreground");
  svg.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none;";
  const cutUnder = svgEl("path");
  cutUnder.setAttribute("class", "text-background");
  const cutOver = svgEl("path");
  const crease = svgEl("path");
  for (const [path, width] of [
    [cutUnder, 3.2],
    [cutOver, 1.6],
    [crease, 1.2],
  ] as const) {
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", String(width));
    path.setAttribute("stroke-linecap", "round");
    svg.appendChild(path);
  }
  crease.setAttribute("stroke-dasharray", "1 4");
  const tip = svgEl("circle");
  tip.setAttribute("r", "2.6");
  tip.setAttribute("fill", "currentColor");
  svg.appendChild(tip);
  front.append(frontShade, svg);

  const back = document.createElement("div");
  back.className = "bg-muted";
  back.style.cssText = `position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;transform:translateZ(${-CARD}px) rotateY(180deg);background-image:repeating-linear-gradient(90deg,rgba(0,0,0,.035) 0 1px,transparent 1px 9px);`;
  const backShade = document.createElement("div");
  backShade.style.cssText = "position:absolute;inset:0;";
  back.appendChild(backShade);

  const edge = document.createElement("div");
  edge.className = "bg-border";
  edge.style.cssText = `position:absolute;top:0;height:100%;width:${CARD}px;transform:translateZ(${-CARD / 2}px) rotateY(90deg);`;
  edge.dataset.edge = "";

  pivot.append(back, edge, front);
  stage.append(shadow, well, pivot);
  layer.appendChild(stage);

  const rig: Rig = {
    stage,
    band,
    sheet,
    at,
    shadow,
    well,
    label,
    pivot,
    front,
    face: null,
    frontShade,
    backShade,
    cutUnder,
    cutOver,
    crease,
    tip,
    box,
    end,
    length: 0,
  };
  placeBox(rig, box);
  return rig;
}

/** Puts the opening, the door and its cut on `box`. */
function placeBox(rig: Rig, box: Box) {
  rig.box = box;
  const { x, y, w, h } = box;
  for (const el of [rig.well, rig.pivot]) {
    el.style.left = px(x);
    el.style.top = px(y);
    el.style.width = px(w);
    el.style.height = px(h);
  }
  rig.label.style.fontSize = px(clamp(Math.min(h * 0.16, w * 0.13), 11, 22));
  rig.pivot.style.transformOrigin = `${rig.end ? "100%" : "0%"} 50%`;
  const edge = rig.pivot.querySelector<HTMLElement>("[data-edge]");
  if (edge) edge.style.left = px(rig.end ? -CARD / 2 : w - CARD / 2);
  const reach = Math.max(540, 2.2 * Math.max(w, h));
  rig.stage.style.perspective = `${Math.round(reach)}px`;
  // Seen from in front of the free edge: the door opens towards the visitor and the gap behind it shows at once
  rig.stage.style.perspectiveOrigin = `${px(rig.end ? x : x + w)} ${px(y + h / 2)}`;
  rig.shadow.style.top = px(y);
  rig.shadow.style.height = px(h);
  // The three cut sides, starting at the hinge: top, free edge, bottom
  const i = 1.4;
  const a = rig.end ? w - i : i;
  const b = rig.end ? i : w - i;
  const d = `M${a.toFixed(2)} ${i}H${b.toFixed(2)}V${(h - i).toFixed(2)}H${a.toFixed(2)}`;
  rig.cutUnder.setAttribute("d", d);
  rig.cutOver.setAttribute("d", d);
  rig.crease.setAttribute("d", `M${a.toFixed(2)} ${i}V${(h - i).toFixed(2)}`);
  rig.length = 2 * (w - 2 * i) + (h - 2 * i);
  if (rig.face) {
    rig.face.style.left = px(rig.at.x - x);
    rig.face.style.top = px(rig.at.y - y);
  }
}

/** Draws `p` (0–1) of the perforated cut, with the knife's tip while it runs; `alpha` fades the whole cut. */
function poseCut(rig: Rig, p: number, alpha: number) {
  const L = rig.length;
  const drawn = unit(p) * L;
  let pattern: string;
  if (p >= 0.999) pattern = `${DASH} ${GAP}`;
  else {
    const pairs = Math.floor(drawn / (DASH + GAP));
    const rest = drawn - pairs * (DASH + GAP);
    pattern = `${`${DASH} ${GAP} `.repeat(pairs)}${Math.min(rest, DASH).toFixed(2)} ${(L + 40).toFixed(0)}`;
  }
  for (const path of [rig.cutUnder, rig.cutOver]) path.setAttribute("stroke-dasharray", pattern);
  rig.cutUnder.setAttribute("opacity", (0.85 * alpha).toFixed(3));
  rig.cutOver.setAttribute("opacity", (0.8 * alpha).toFixed(3));
  rig.crease.setAttribute("opacity", (0.45 * alpha * unit(p * 1.4 - 0.4)).toFixed(3));
  const running = p > 0.001 && p < 0.999 && alpha > 0.01;
  rig.tip.setAttribute("opacity", running ? (0.9 * alpha).toFixed(3) : "0");
  if (running) {
    const { w, h } = rig.box;
    const i = 1.4;
    const top = w - 2 * i;
    const side = h - 2 * i;
    let tx: number;
    let ty: number;
    if (drawn <= top) {
      tx = i + drawn;
      ty = i;
    } else if (drawn <= top + side) {
      tx = w - i;
      ty = i + (drawn - top);
    } else {
      tx = w - i - (drawn - top - side);
      ty = h - i;
    }
    if (rig.end) tx = w - tx;
    rig.tip.setAttribute("cx", tx.toFixed(2));
    rig.tip.setAttribute("cy", ty.toFixed(2));
  }
}

/** Turns the door to `deg` (0 — shut, ~106 — open) with its shading and the shadow it casts. */
function poseDoor(rig: Rig, deg: number, shadowAlpha = 1) {
  const sign = rig.end ? 1 : -1;
  rig.pivot.style.transform = `rotateY(${(sign * deg).toFixed(2)}deg)`;
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.max(0, Math.sin(r));
  rig.frontShade.style.background = `rgba(0,0,0,${(0.42 * unit(1 - c)).toFixed(3)})`;
  rig.backShade.style.background = `rgba(0,0,0,${(0.3 * unit(1 + c)).toFixed(3)})`;
  const reach = rig.box.w * 0.5 * s;
  const a = 0.2 * s * shadowAlpha;
  rig.shadow.style.width = px(reach);
  rig.shadow.style.left = px(rig.end ? rig.box.x + rig.box.w : rig.box.x - reach);
  rig.shadow.style.background = `linear-gradient(to ${rig.end ? "right" : "left"}, rgba(0,0,0,${a.toFixed(3)}), rgba(0,0,0,0))`;
}

/**
 * Fades the door. Opacity goes on its faces, never on the hinge element itself: opacity there would flatten the 3D
 * door, and the front would show through from behind.
 */
function doorAlpha(rig: Rig, alpha: number | string) {
  const value = String(alpha);
  for (const child of Array.from(rig.pivot.children)) (child as HTMLElement).style.opacity = value;
}

function lerpBox(a: Box, b: Box, t: number): Box {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, w: a.w + (b.w - a.w) * t, h: a.h + (b.h - a.h) * t };
}

function createEngine(host: Host) {
  let run: Run | null = null;
  let peeks: Peek[] = [];
  let press: Press | null = null;
  let raf = 0;
  let last = 0;
  let shownKey: Key | null = null;
  const doors = new Map<Key, Saved>();
  let suppressClick = false;
  let passClick = false;
  let noSelect: { user: string; webkit: string } | null = null;
  /** A press on an empty spot (where a click cuts a door): a sideways drag from it cuts the door there, not a text selection. */
  let spot: { id: number; x0: number; y0: number; dragging: boolean; done: boolean } | null = null;
  let hadFocus = false;
  let ghostShown = false;
  let disposed = false;

  const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

  function frame() {
    const shell = host.shell();
    if (!shell) return null;
    const rect = shell.getBoundingClientRect();
    // A host page may scale the preview (CSS zoom or transform): divide it out
    const scale = shell.offsetWidth > 0 && rect.width > 0 ? rect.width / shell.offsetWidth : 1;
    return { shell, rect, scale };
  }

  function measure(): Band | null {
    const f = frame();
    if (!f) return null;
    const viewH = document.documentElement.clientHeight || window.innerHeight;
    const top = Math.max(f.rect.top, 0);
    const bottom = Math.min(f.rect.bottom, viewH);
    if (bottom - top < 24 || f.shell.offsetWidth < 24) return null;
    return { top: (top - f.rect.top) / f.scale, height: (bottom - top) / f.scale, width: f.shell.offsetWidth, viewTop: top };
  }

  /** A viewport rectangle in stage px. */
  function toStage(r: { left: number; top: number; width: number; height: number }, band: Band): Box | null {
    const f = frame();
    if (!f) return null;
    return {
      x: (r.left - f.rect.left) / f.scale,
      y: (r.top - f.rect.top) / f.scale - band.top,
      w: r.width / f.scale,
      h: r.height / f.scale,
    };
  }

  /** A door of the default size: portrait, about a quarter of the view wide. */
  function defaultBox(band: Band, cx: number, cy: number): Box {
    const w = clamp(band.width * 0.24, 96, 220);
    const h = Math.min(w * 1.3, band.height * 0.62);
    return fit({ x: cx - w / 2, y: cy - h / 2, w, h }, band);
  }

  /** Keeps a door inside the band, never smaller than the minimum. */
  function fit(b: Box, band: Band): Box {
    const m = host.opts().minDoor;
    const margin = 4;
    const maxW = Math.max(16, band.width - 2 * margin);
    const maxH = Math.max(16, band.height - 2 * margin);
    const w = clamp(b.w, Math.min(m, maxW), maxW);
    const h = clamp(b.h, Math.min(m, maxH), maxH);
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    return {
      x: clamp(cx - w / 2, margin, band.width - margin - w),
      y: clamp(cy - h / 2, margin, band.height - margin - h),
      w,
      h,
    };
  }

  function boxAround(from: DoorFrom | undefined, band: Band): Box {
    if (isElement(from)) {
      const r = from.getBoundingClientRect();
      const b = toStage(r, band);
      if (b && r.width > 0 && r.height > 0) return fit({ x: b.x - PAD, y: b.y - PAD, w: b.w + 2 * PAD, h: b.h + 2 * PAD }, band);
    } else if (from && "width" in from && "height" in from) {
      const b = toStage({ left: from.x, top: from.y, width: from.width, height: from.height }, band);
      if (b) return fit(b, band);
    } else if (from) {
      const b = toStage({ left: from.x, top: from.y, width: 0, height: 0 }, band);
      if (b) return defaultBox(band, b.x, b.y);
    }
    return defaultBox(band, band.width / 2, band.height / 2);
  }

  function hingeEnd() {
    const shell = host.shell();
    const rtl = shell ? getComputedStyle(shell).direction === "rtl" : false;
    return host.opts().hingeEnd !== rtl;
  }

  /** A copy of the whole view, placed over it on the stage. */
  function copyView(band: Band): { copy: HTMLElement; at: { x: number; y: number }; surface: string } | null {
    const view = host.view();
    if (!view) return null;
    const copy = view.cloneNode(true) as HTMLElement;
    scrub(view, copy);
    const at = { x: view.offsetLeft, y: view.offsetTop - band.top };
    const st = copy.style;
    st.position = "absolute";
    st.left = px(at.x);
    st.top = px(at.y);
    st.width = `${view.offsetWidth}px`;
    st.height = `${view.offsetHeight}px`;
    st.margin = "0";
    st.transform = "none";
    st.visibility = "visible";
    st.pointerEvents = "none";
    const surface = surfaceOf(view);
    return { copy, at, surface };
  }

  function setFace(rig: Rig, face: HTMLElement, surface: string) {
    rig.face?.remove();
    rig.face = face;
    face.style.left = px(rig.at.x - rig.box.x);
    face.style.top = px(rig.at.y - rig.box.y);
    rig.front.style.background = surface;
    rig.front.insertBefore(face, rig.front.firstChild);
  }

  /**
   * The face of a door under the pointer: a copy of the smallest part of the page that holds the whole door (a card,
   * a grid, a header), not of the whole view, so hovering stays cheap on long pages.
   */
  function peekFace(rig: Rig, el: Element) {
    const view = host.view();
    const f = frame();
    if (!view || !f) return;
    const want = {
      left: f.rect.left + rig.box.x * f.scale,
      top: f.rect.top + (rig.box.y + rig.band.top) * f.scale,
      right: f.rect.left + (rig.box.x + rig.box.w) * f.scale,
      bottom: f.rect.top + (rig.box.y + rig.box.h + rig.band.top) * f.scale,
    };
    let part: Element = view;
    for (let node: Element | null = el; node && node !== view; node = node.parentElement) {
      const r = node.getBoundingClientRect();
      if (r.left <= want.left + 0.5 && r.top <= want.top + 0.5 && r.right >= want.right - 0.5 && r.bottom >= want.bottom - 0.5) {
        part = node;
        break;
      }
    }
    const r = part.getBoundingClientRect();
    const b = toStage(r, rig.band);
    if (!b) return;
    const copy = part.cloneNode(true) as HTMLElement;
    scrub(part, copy);
    const cs = getComputedStyle(part);
    for (const name of CARRIED) copy.style.setProperty(name, cs.getPropertyValue(name));
    for (const name of OWN_LOOK) copy.style.setProperty(name, cs.getPropertyValue(name));
    const st = copy.style;
    st.position = "absolute";
    st.boxSizing = "border-box";
    // A hair wider than measured, centred, so text never wraps differently in the copy
    st.width = px(Math.ceil(b.w) + 1);
    st.height = px(b.h);
    st.margin = "0";
    st.transform = "none";
    st.transition = "none";
    st.animation = "none";
    st.pointerEvents = "none";
    rig.at = { x: b.x - (Math.ceil(b.w) + 1 - b.w) / 2, y: b.y };
    setFace(rig, copy, surfaceOf(part.parentElement));
  }

  function setBusy(busy: boolean) {
    const shell = host.shell();
    if (!shell) return;
    if (busy) shell.setAttribute("aria-busy", "true");
    else shell.removeAttribute("aria-busy");
  }

  function schedule() {
    if (!raf && !disposed && typeof window !== "undefined") {
      last = now();
      raf = window.requestAnimationFrame(tick);
    }
  }

  /** Keeps a run's stage where it was on screen, even if a router scrolls the page to the top. */
  function follow(rig: Rig) {
    const f = frame();
    if (!f) return;
    rig.stage.style.top = px((rig.band.viewTop - f.rect.top) / f.scale);
  }

  function setGhost(show: boolean, x = 0, y = 0) {
    const ghost = host.ghost();
    if (!ghost) return;
    if (show) {
      const band = measure();
      if (!band) return;
      const b = defaultBox(band, x, y - band.top);
      ghost.style.width = px(b.w);
      ghost.style.height = px(b.h);
      ghost.style.transform = `translate(${px(b.x)}, ${px(b.y + band.top)})`;
      ghost.style.opacity = "1";
    } else if (ghostShown) {
      ghost.style.opacity = "0";
    }
    ghostShown = show;
  }

  /* ---------------------------------------------------------------------------------------------------------------- */
  /* Runs: the page change                                                                                            */
  /* ---------------------------------------------------------------------------------------------------------------- */

  function resetView() {
    const view = host.view();
    if (view) {
      view.style.transform = "";
      view.style.transformOrigin = "";
    }
  }

  function finish() {
    const r = run;
    run = null;
    if (!r) return;
    r.rig.stage.remove();
    if (r.scaled) resetView();
    setBusy(false);
    const view = host.view();
    if (hadFocus && view && (!document.activeElement || document.activeElement === document.body)) {
      view.focus({ preventScroll: true });
    }
    hadFocus = false;
    if (r.keyArrived && r.key !== null && !r.calm) {
      if (r.dir === "forward") {
        const saved: Saved = {
          x: r.rig.box.x,
          y: r.rig.box.y + r.rig.band.top - (view?.offsetTop ?? 0),
          w: r.rig.box.w,
          h: r.rig.box.h,
          label: r.label,
        };
        doors.set(r.key, saved);
      } else if (r.leaving !== null) {
        doors.delete(r.leaving);
      }
    }
    if (r.keyArrived && r.key !== null) host.opts().onComplete?.(r.key);
  }

  function setLabel(r: Run, text: string) {
    r.label = text;
    r.rig.label.textContent = text;
  }

  /** Starts a run over a copy of the view as it is now. The door is cut at `box`. */
  function newRun(band: Band, box: Box, dir: DoorDirection | null, el: Element | null, label: string): Run | null {
    const layer = host.layer();
    const shot = copyView(band);
    if (!layer || !shot) return null;
    shot.copy.style.background = shot.surface;
    const rig = makeRig(layer, band, box, hingeEnd(), shot.copy, shot.at);
    const calm = host.opts().reduced;
    const r: Run = {
      dir,
      phase: "wait",
      t0: now(),
      rig,
      el,
      angle: 0,
      from: 0,
      cut: 0,
      cutFrom: 0,
      keyArrived: false,
      key: null,
      leaving: null,
      armedAt: now(),
      calm,
      label: "",
      scaled: false,
    };
    setLabel(r, label);
    rig.well.style.opacity = "0";
    doorAlpha(rig, "0");
    poseDoor(rig, 0, 0);
    poseCut(rig, 0, 0);
    return r;
  }

  /** Fresh face of a forward door: the outgoing view's copy, cut at the door. */
  function forwardFace(r: Run) {
    if (!r.rig.sheet) return;
    const face = r.rig.sheet.cloneNode(true) as HTMLElement;
    copyCanvases(r.rig.sheet, face);
    face.style.background = "";
    setFace(r.rig, face, r.rig.sheet.style.background);
  }

  function begin(r: Run, phase: Phase) {
    r.phase = phase;
    r.t0 = now();
    r.from = r.angle;
    r.cutFrom = r.cut;
    const rig = r.rig;
    if (phase === "calm") {
      rig.well.style.opacity = "0";
      rig.front.style.background = "transparent";
      rig.face?.remove();
      rig.face = null;
      doorAlpha(rig, "1");
      poseDoor(rig, 0, 0);
      poseCut(rig, 1, 1);
    } else if (phase === "cut" || phase === "swing") {
      if (!rig.face) forwardFace(r);
      doorAlpha(rig, "1");
      rig.well.style.opacity = "1";
    } else if (phase === "shrink") {
      // The page we go back to is live under the copy now: its copy becomes the door, which closes over the opening
      // (copied on the first frame: in this layout pass the view still shows the page being left)
      rig.face?.remove();
      rig.face = null;
      rig.well.style.opacity = "0";
      doorAlpha(rig, "0");
      r.angle = OPEN;
      r.cut = 1;
      poseDoor(rig, OPEN, 0);
      poseCut(rig, 1, 1);
      rig.label.style.opacity = "0";
    } else if (phase === "expand") {
      const view = host.view();
      if (view) {
        // The next page grows towards the visitor through the opening
        const ox = rig.box.x + rig.box.w / 2 - view.offsetLeft;
        const oy = rig.box.y + rig.box.h / 2 + rig.band.top - view.offsetTop;
        view.style.transformOrigin = `${px(ox)} ${px(oy)}`;
        view.style.transform = "scale(0.94)";
        r.scaled = true;
      }
    }
  }

  /** What happens once the new key is there. */
  function afterKey(r: Run) {
    const O = host.opts();
    if (r.dir === null) r.dir = O.direction;
    const saved = r.dir === "back" && r.leaving !== null ? doors.get(r.leaving) : undefined;
    // Going back, the opening shows the page being left; going forward, the page to come
    const name =
      r.dir === "back"
        ? saved?.label || (r.leaving !== null ? O.labelFor?.(r.leaving) : undefined)
        : r.label || (r.key !== null ? O.labelFor?.(r.key) : undefined);
    if (name) setLabel(r, name);
    if (r.calm) {
      begin(r, "calm");
      return;
    }
    if (r.dir === "back") {
      const view = host.view();
      if (saved && view) {
        const y = saved.y + view.offsetTop - r.rig.band.top;
        placeBox(r.rig, fit({ x: saved.x, y, w: saved.w, h: saved.h }, r.rig.band));
      }
      if (r.phase === "wait") begin(r, "shrink");
      return;
    }
    if (r.phase === "wait") begin(r, r.cut >= 1 ? "swing" : "cut");
  }

  function stepRun(r: Run, t: number): boolean {
    const D = host.opts().duration;
    const rig = r.rig;
    const u = (span: number) => (span > 0 ? unit((t - r.t0) / span) : 1);
    follow(rig);
    switch (r.phase) {
      case "wait": {
        if (t - r.armedAt > KEY_WAIT) {
          finish();
          return false;
        }
        return true;
      }
      case "calm": {
        const v = u(CALM_MS);
        rig.stage.style.opacity = (1 - inOut(v)).toFixed(3);
        if (v >= 1) {
          finish();
          return false;
        }
        return true;
      }
      case "cut": {
        const v = u(D * 0.2 * (1 - r.cutFrom));
        r.cut = r.cutFrom + (1 - r.cutFrom) * smooth(v);
        poseCut(rig, r.cut, 1);
        poseDoor(rig, r.angle);
        if (v >= 1) begin(r, "swing");
        return true;
      }
      case "swing": {
        const v = u(D * 0.34 * Math.max(0.45, 1 - r.from / OPEN));
        r.angle = r.from + (OPEN - r.from) * swingOut(v);
        poseDoor(rig, r.angle);
        poseCut(rig, 1, 1);
        rig.label.style.opacity = unit((v - 0.3) / 0.5).toFixed(3);
        if (v >= 1) begin(r, "hold");
        return true;
      }
      case "hold": {
        rig.label.style.opacity = "1";
        if (r.keyArrived && t - r.t0 >= D * 0.08) begin(r, "expand");
        else if (!r.keyArrived && t - r.armedAt > KEY_WAIT) begin(r, "undo");
        return true;
      }
      case "undo": {
        const v = u(360);
        r.angle = r.from * (1 - inOut(v));
        poseDoor(rig, r.angle);
        poseCut(rig, 1, 1 - unit((v - 0.6) / 0.4));
        rig.label.style.opacity = (1 - unit(v * 2)).toFixed(3);
        if (v >= 1) {
          finish();
          return false;
        }
        return true;
      }
      case "expand": {
        const v = u(D * 0.38);
        const e = inOut(v);
        const full: Box = { x: 0, y: 0, w: rig.band.width, h: rig.band.height };
        const hole = lerpBox(rig.box, full, e);
        if (rig.sheet) {
          const x0 = hole.x - rig.at.x;
          const y0 = hole.y - rig.at.y;
          const x1 = x0 + hole.w;
          const y1 = y0 + hole.h;
          const W = rig.sheet.offsetWidth + 2;
          const H = rig.sheet.offsetHeight + 2;
          rig.sheet.style.clipPath = `polygon(evenodd, -1px -1px, ${W}px -1px, ${W}px ${H}px, -1px ${H}px, -1px -1px, ${px(x0)} ${px(y0)}, ${px(x0)} ${px(y1)}, ${px(x1)} ${px(y1)}, ${px(x1)} ${px(y0)}, ${px(x0)} ${px(y0)})`;
        }
        rig.well.style.left = px(hole.x);
        rig.well.style.top = px(hole.y);
        rig.well.style.width = px(hole.w);
        rig.well.style.height = px(hole.h);
        // The dark fades while the opening is still small: a large area never turns dark (no flash-like flip)
        rig.well.style.opacity = (1 - smooth((v - 0.05) / 0.55)).toFixed(3);
        rig.label.style.opacity = (1 - unit(v / 0.35)).toFixed(3);
        // The door rides on the hinge edge of the growing opening and fades away
        rig.pivot.style.left = px(rig.end ? hole.x + hole.w - rig.box.w : hole.x);
        doorAlpha(rig, (1 - smooth(v / 0.5)).toFixed(3));
        r.angle = OPEN + 22 * e;
        poseDoor(rig, r.angle, 1 - smooth(v / 0.5));
        const view = host.view();
        if (view) view.style.transform = v >= 1 ? "" : `scale(${(0.94 + 0.06 * e).toFixed(4)})`;
        if (v >= 1) {
          finish();
          return false;
        }
        return true;
      }
      case "shrink": {
        if (!rig.face) {
          const shot = copyView(rig.band);
          if (shot) setFace(rig, shot.copy, shot.surface);
        }
        const v = u(D * 0.4);
        const e = inOut(v);
        const full: Box = { x: 0, y: 0, w: rig.band.width, h: rig.band.height };
        const hole = lerpBox(full, rig.box, e);
        if (rig.sheet) {
          const top = hole.y - rig.at.y;
          const left = hole.x - rig.at.x;
          const right = rig.sheet.offsetWidth - (left + hole.w);
          const bottom = rig.sheet.offsetHeight - (top + hole.h);
          rig.sheet.style.clipPath = `inset(${px(top)} ${px(right)} ${px(bottom)} ${px(left)})`;
        }
        rig.well.style.left = px(hole.x);
        rig.well.style.top = px(hole.y);
        rig.well.style.width = px(hole.w);
        rig.well.style.height = px(hole.h);
        rig.well.style.opacity = smooth((v - 0.35) / 0.6).toFixed(3);
        rig.label.style.opacity = unit((v - 0.55) / 0.45).toFixed(3);
        doorAlpha(rig, smooth(v / 0.45).toFixed(3));
        poseDoor(rig, OPEN, smooth(v / 0.45));
        if (v >= 1) {
          if (rig.sheet) rig.sheet.style.visibility = "hidden";
          begin(r, "close");
        }
        return true;
      }
      case "close": {
        const v = u(D * 0.3);
        r.angle = OPEN * (1 - easeIn(v));
        poseDoor(rig, r.angle);
        if (v >= 1) begin(r, "heal");
        return true;
      }
      case "heal": {
        const v = u(D * 0.22);
        // A small rebound as the door snaps shut, then the perforation fades into the page
        r.angle = v < 0.4 ? 3.2 * Math.sin((Math.PI * v) / 0.4) : 0;
        poseDoor(rig, r.angle);
        poseCut(rig, 1, 1 - smooth((v - 0.25) / 0.75));
        if (v >= 1) {
          finish();
          return false;
        }
        return true;
      }
    }
    return false;
  }

  /* ---------------------------------------------------------------------------------------------------------------- */
  /* Peeks: doors under the pointer                                                                                   */
  /* ---------------------------------------------------------------------------------------------------------------- */

  function dropPeek(p: Peek) {
    p.gone = true;
    p.rig.stage.remove();
  }

  function dropAllPeeks() {
    for (const p of peeks) dropPeek(p);
    peeks = [];
  }

  function stepPeek(p: Peek, dt: number): boolean {
    const reduced = host.opts().reduced;
    const rig = p.rig;
    if (p.leaving) {
      p.goal = 0;
      if (Math.abs(p.angle) < 0.5 && Math.abs(p.vel) < 8 && p.fade < 0.02) p.cutGoal = 0;
    }
    // The perforation runs round the door quickly when it appears and fades when it goes
    const rate = dt / (p.cutGoal > p.cut ? 200 : 140);
    p.cut = p.cutGoal > p.cut ? Math.min(p.cutGoal, p.cut + rate) : Math.max(p.cutGoal, p.cut - rate);
    if (reduced) {
      p.angle = 0;
      p.vel = 0;
      if (p.leaving) p.fade = Math.max(0, p.fade - dt / 160);
      poseCut(rig, 1, p.cut);
      rig.front.style.opacity = (1 - 0.85 * p.fade).toFixed(3);
      rig.label.style.opacity = p.fade.toFixed(3);
    } else {
      const s = dt / 1000;
      if (p.held) {
        p.angle += (p.goal - p.angle) * (1 - Math.exp(-dt / 45));
        p.vel = 0;
      } else {
        // A light spring: the door swings a little past its goal and settles, like card on a fold
        const k = 170;
        const c = 2 * Math.sqrt(k) * 0.5;
        p.vel += (k * (p.goal - p.angle) - c * p.vel) * s;
        p.angle = Math.max(-1.5, p.angle + p.vel * s);
      }
      poseDoor(rig, Math.max(0, p.angle));
      poseCut(rig, p.leaving ? 1 : p.cut, p.leaving ? p.cut : 1);
      rig.label.style.opacity = unit(p.angle / 14).toFixed(3);
    }
    if (p.leaving && p.cut <= 0.001) {
      dropPeek(p);
      return false;
    }
    return (
      p.held ||
      Math.abs(p.goal - p.angle) > 0.05 ||
      Math.abs(p.vel) > 0.05 ||
      Math.abs(p.cut - p.cutGoal) > 0.001 ||
      (p.leaving && p.fade > 0)
    );
  }

  function activePeek() {
    return peeks.find((p) => !p.leaving && !p.gone) ?? null;
  }

  function peekGoal(el: Element, clientX: number | null) {
    if (clientX === null) return 12;
    const r = el.getBoundingClientRect();
    let f = r.width > 0 ? unit((clientX - r.left) / r.width) : 0.5;
    if (hingeEnd()) f = 1 - f;
    return PEEK_MIN + (PEEK_MAX - PEEK_MIN) * f;
  }

  function enterPeek(el: Element, goal: number) {
    if (run || !host.visible()) return;
    const active = activePeek();
    if (active && active.el === el) {
      active.goal = goal;
      schedule();
      return;
    }
    if (active) active.leaving = true;
    const back = peeks.find((p) => p.el === el && p.leaving && !p.gone);
    if (back) {
      back.leaving = false;
      back.cutGoal = 1;
      back.goal = goal;
      schedule();
      return;
    }
    // Never more than a few doors on their way out
    while (peeks.length > 3) {
      const first = peeks.shift();
      if (first) dropPeek(first);
    }
    const layer = host.layer();
    const band = measure();
    if (!layer || !band) return;
    const box = boxAround(el, band);
    const rig = makeRig(layer, band, box, hingeEnd(), null, { x: 0, y: 0 });
    peekFace(rig, el);
    rig.label.textContent = textOf(el);
    rig.label.style.opacity = "0";
    poseDoor(rig, 0);
    poseCut(rig, 0, 1);
    peeks.push({ el, rig, angle: 0, vel: 0, goal, cut: 0, cutGoal: 1, fade: 0, held: false, leaving: false, gone: false });
    schedule();
  }

  function leavePeek(el?: Element) {
    let any = false;
    for (const p of peeks) {
      if (p.leaving || (el && p.el !== el)) continue;
      p.leaving = true;
      p.held = false;
      any = true;
    }
    if (any) schedule();
  }

  /* ---------------------------------------------------------------------------------------------------------------- */
  /* Arming and swapping                                                                                              */
  /* ---------------------------------------------------------------------------------------------------------------- */

  function canAnimate() {
    return host.visible() && document.visibilityState !== "hidden";
  }

  function arm(options?: DoorPrepareOptions) {
    if (disposed) return;
    const from = options?.from;
    const el = isElement(from) ? from : null;
    // The same click reported twice (the wrapper's own listener and the link's onClick): keep the first
    if (run && !run.keyArrived && el && run.el === el && now() - run.armedAt < 120) {
      if (options?.label && !run.label) setLabel(run, options.label);
      return;
    }
    if (run) finish();
    if (!canAnimate()) {
      dropAllPeeks();
      return;
    }
    const band = measure();
    if (!band) return;
    const attr = el?.getAttribute("data-advent-direction");
    const said: DoorDirection | null = options?.direction ?? (attr === "back" || attr === "forward" ? attr : null);
    const dir: DoorDirection | null = said ?? (from ? "forward" : null);
    const box = boxAround(from, band);
    const label = options?.label ?? (el ? textOf(el) : "");
    // A door already cracked open under the pointer goes on from where it is
    const peek = el ? peeks.find((p) => p.el === el && !p.gone) : undefined;
    const r = newRun(band, peek ? peek.rig.box : box, dir, el, label);
    if (!r) return;
    if (peek) {
      r.angle = Math.max(0, peek.angle);
      r.cut = 1;
    }
    dropAllPeeks();
    setGhost(false);
    run = r;
    setBusy(true);
    if (r.calm) {
      // Reduced motion: the cut outline shows where the visitor clicked while the page waits for its key
      doorAlpha(r.rig, "1");
      r.rig.front.style.background = "transparent";
      poseCut(r.rig, 1, 1);
    } else if (dir === "forward") {
      begin(r, r.cut >= 1 ? "swing" : "cut");
    }
    schedule();
  }

  function swapTo(key: Key) {
    const leaving = shownKey;
    shownKey = key;
    if (disposed) return;
    const view = host.view();
    hadFocus = Boolean(view && document.activeElement && view.contains(document.activeElement));
    if (!canAnimate()) {
      if (run) finish();
      dropAllPeeks();
      return;
    }
    if (run && !run.keyArrived && run.phase !== "undo") {
      run.keyArrived = true;
      run.key = key;
      run.leaving = leaving;
      afterKey(run);
      schedule();
      return;
    }
    if (run) finish();
    dropAllPeeks();
    const band = measure();
    if (!band) return;
    // Not prepared by a click: the outgoing view is still on screen (one layout pass behind), copy it now
    const r = newRun(band, boxAround(undefined, band), null, null, "");
    if (!r) return;
    run = r;
    r.keyArrived = true;
    r.key = key;
    r.leaving = leaving;
    setBusy(true);
    afterKey(r);
    schedule();
  }

  function tick() {
    raf = 0;
    if (disposed) return;
    const t = now();
    const dt = Math.min(64, t - last);
    last = t;
    let busy = false;
    if (run) busy = stepRun(run, t) || busy;
    for (const p of peeks) if (!p.gone) busy = stepPeek(p, dt) || busy;
    peeks = peeks.filter((p) => !p.gone);
    if (busy || run) schedule();
  }

  /* ---------------------------------------------------------------------------------------------------------------- */
  /* Pointer, keys and clicks                                                                                         */
  /* ---------------------------------------------------------------------------------------------------------------- */

  function doorAt(target: EventTarget | null): Element | null {
    const shell = host.shell();
    if (!shell || !(target instanceof Element)) return null;
    let found: Element | null = null;
    try {
      found = target.closest(host.opts().selector);
    } catch {
      return null;
    }
    // A link to the page already on screen is not a door
    if (!found || !shell.contains(found) || found.getAttribute("aria-current") === "page") return null;
    return found;
  }

  function startNoSelect() {
    if (noSelect) return;
    const st = document.body.style as CSSStyleDeclaration & { webkitUserSelect?: string };
    noSelect = { user: st.userSelect, webkit: st.webkitUserSelect ?? "" };
    st.userSelect = "none";
    st.webkitUserSelect = "none";
    window.getSelection?.()?.removeAllRanges();
  }

  function stopNoSelect() {
    if (!noSelect) return;
    const st = document.body.style as CSSStyleDeclaration & { webkitUserSelect?: string };
    st.userSelect = noSelect.user;
    st.webkitUserSelect = noSelect.webkit;
    noSelect = null;
  }

  function onDown(ev: PointerEvent) {
    if (ev.button !== 0 || !ev.isPrimary) return;
    const O = host.opts();
    const el = doorAt(ev.target);
    spot = null;
    // (also while a door is still turning: a pull from an empty spot never selects the page's text)
    if (!el && O.onTurn && O.tapToTurn && O.drag) {
      const target = ev.target instanceof Element ? ev.target : null;
      if (target && !target.closest(OWN_BUSINESS) && !overText(ev.clientX, ev.clientY))
        spot = { id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, dragging: false, done: false };
      return;
    }
    if (run || !el || !O.drag) return;
    const touch = ev.pointerType === "touch";
    press = { id: ev.pointerId, el, x0: ev.clientX, y0: ev.clientY, dragging: false, touch, q: 0, samples: [{ t: now(), x: ev.clientX }] };
    // A finger has no hover: the door cracks open under it as soon as it touches
    if (touch && O.peek) enterPeek(el, 10);
  }

  function onMove(ev: PointerEvent) {
    const O = host.opts();
    if (spot && spot.id === ev.pointerId) {
      if (spot.done) return;
      const scale = frame()?.scale ?? 1;
      const dx = (ev.clientX - spot.x0) / scale;
      const dy = (ev.clientY - spot.y0) / scale;
      if (!spot.dragging) {
        if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          spot.dragging = true;
          startNoSelect();
        } else if (Math.abs(dy) > 12) spot = null;
      }
      if (spot?.dragging && Math.abs(dx) > 40 && !run) {
        // pulled far enough: the door is cut where the press began
        const at = { x: spot.x0, y: spot.y0 };
        spot.done = true; // the click after this release is swallowed (onUp)
        setGhost(false);
        turn("forward", at);
      }
      return;
    }
    if (press && press.id === ev.pointerId) {
      const f = frame();
      const scale = f?.scale ?? 1;
      const dx = (ev.clientX - press.x0) / scale;
      const dy = (ev.clientY - press.y0) / scale;
      if (!press.dragging) {
        if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          press.dragging = true;
          startNoSelect();
          if (!activePeek() || activePeek()?.el !== press.el) enterPeek(press.el, PEEK_MIN);
        } else if (Math.abs(dy) > 12) {
          press = null;
          return;
        }
      }
      if (press.dragging) {
        const p = activePeek();
        const width = p ? p.rig.box.w : 120;
        press.q = Math.abs(dx) / Math.max(70, 0.75 * width);
        press.samples.push({ t: now(), x: ev.clientX / scale });
        if (press.samples.length > 8) press.samples.shift();
        if (p) {
          p.held = true;
          p.goal = Math.min(1.1, press.q) * OPEN;
          p.fade = unit(press.q);
          schedule();
        }
        return;
      }
    }
    if (run || ev.pointerType === "touch") {
      if (run) setGhost(false);
      return;
    }
    const el = O.peek ? doorAt(ev.target) : null;
    if (el) {
      enterPeek(el, peekGoal(el, ev.clientX));
      setGhost(false);
      return;
    }
    if (activePeek()) leavePeek();
    if (!O.onTurn || !O.ghost) return;
    const target = ev.target instanceof Element ? ev.target : null;
    const busy = !target || Boolean(target.closest(OWN_BUSINESS)) || overText(ev.clientX, ev.clientY);
    const f = frame();
    if (busy || !f) {
      setGhost(false);
      return;
    }
    setGhost(true, (ev.clientX - f.rect.left) / f.scale, (ev.clientY - f.rect.top) / f.scale);
  }

  function onUp(ev: PointerEvent) {
    if (spot && spot.id === ev.pointerId) {
      if (spot.dragging || spot.done) {
        stopNoSelect();
        // a short sideways pull that did not cut a door is no click on the spot either
        suppressClick = true;
        window.setTimeout(() => {
          suppressClick = false;
        }, 0);
      }
      spot = null;
      return;
    }
    if (!press || press.id !== ev.pointerId) return;
    const p = press;
    press = null;
    if (ev.type === "pointercancel") {
      stopNoSelect();
      leavePeek(p.el);
      return;
    }
    if (!p.dragging) {
      // A tap: the click that follows cuts the door; if none comes, the crack closes
      if (p.touch) window.setTimeout(() => leavePeek(p.el), 450);
      return;
    }
    stopNoSelect();
    suppressClick = true;
    window.setTimeout(() => {
      suppressClick = false;
    }, 0);
    const a = p.samples[0];
    const b = p.samples[p.samples.length - 1];
    const speed = a && b && b.t - a.t > 0 ? Math.abs(b.x - a.x) / (b.t - a.t) : 0;
    if (p.q >= 0.45 || (speed > 0.6 && p.q > 0.12)) {
      commit(p.el);
      return;
    }
    const peek = peeks.find((x) => x.el === p.el && !x.gone);
    if (peek) {
      peek.held = false;
      peek.goal = PEEK_MIN;
      peek.fade = 0;
    }
    const f = frame();
    const still = f && ev.clientX >= f.rect.left && ev.clientX <= f.rect.right && doorAt(document.elementFromPoint(ev.clientX, ev.clientY)) === p.el;
    if (!still || p.touch) leavePeek(p.el);
    schedule();
  }

  /** A door pulled open far enough: go through it — the element's own click does the navigation. */
  function commit(el: Element) {
    arm({ from: el });
    passClick = true;
    try {
      (el as HTMLElement).click?.();
    } finally {
      passClick = false;
    }
  }

  function onClick(ev: MouseEvent) {
    if (suppressClick && !passClick) {
      suppressClick = false;
      ev.preventDefault();
      ev.stopPropagation();
      return;
    }
    if (ev.defaultPrevented) return;
    const modified = ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0;
    if (modified) return;
    const el = doorAt(ev.target);
    if (el) {
      arm({ from: el });
      return;
    }
    const O = host.opts();
    if (!O.onTurn || !O.tapToTurn || ev.detail === 0) return;
    const target = ev.target instanceof Element ? ev.target : null;
    if (!target || target.closest(OWN_BUSINESS)) return;
    const selection = window.getSelection?.();
    if (selection && !selection.isCollapsed) return;
    if (overText(ev.clientX, ev.clientY)) return;
    turn("forward", { x: ev.clientX, y: ev.clientY });
  }

  function turn(direction: DoorDirection, point?: DoorPoint) {
    const O = host.opts();
    if (!O.onTurn) return;
    arm({ direction, from: direction === "forward" ? point : undefined });
    O.onTurn(direction, point);
  }

  function onFocusIn(ev: FocusEvent) {
    const el = doorAt(ev.target);
    if (!el || !host.opts().peek) return;
    let visible = false;
    try {
      visible = el.matches(":focus-visible");
    } catch {
      visible = false;
    }
    if (visible) enterPeek(el, 12);
  }

  function onFocusOut(ev: FocusEvent) {
    const el = doorAt(ev.target);
    if (el) leavePeek(el);
  }

  function onLeave(ev: PointerEvent) {
    if (ev.pointerType === "touch") return;
    if (!press?.dragging) leavePeek();
    setGhost(false);
  }

  function onSelectStart(ev: Event) {
    if (press?.dragging || spot?.dragging) ev.preventDefault();
  }

  function onDragStart(ev: Event) {
    // A link's own drag (its address as a ghost picture) would steal the door drag
    if (press && host.opts().drag) ev.preventDefault();
  }

  /** Off screen or in a hidden tab: no motion, everything snaps to its end. */
  function abort() {
    if (run) {
      const r = run;
      if (r.keyArrived) finish();
      else if (r.phase !== "wait") {
        // Armed but no key yet: keep waiting, just without the door
        r.rig.stage.style.visibility = "hidden";
      }
    }
    dropAllPeeks();
    press = null;
    stopNoSelect();
  }

  function dispose() {
    disposed = true;
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
    run?.rig.stage.remove();
    if (run?.scaled) resetView();
    run = null;
    dropAllPeeks();
    stopNoSelect();
    setBusy(false);
  }

  function revive() {
    disposed = false;
  }

  function init(key: Key) {
    shownKey = key;
  }

  return {
    arm,
    swapTo,
    turn,
    abort,
    dispose,
    revive,
    init,
    onDown,
    onMove,
    onUp,
    onClick,
    onFocusIn,
    onFocusOut,
    onLeave,
    onSelectStart,
    onDragStart,
  };
}

type Engine = ReturnType<typeof createEngine>;

function DoorIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="2.5" y="1.75" width="11" height="12.5" rx="1" strokeDasharray="2.2 1.6" />
      <path d="M2.5 1.75 9 3.6v12" strokeLinejoin="round" fill="currentColor" fillOpacity="0.35" />
    </svg>
  );
}

const SHELL_EVENTS = ["pointerdown", "pointermove", "pointerleave", "focusin", "focusout", "dragstart"] as const;
const WINDOW_EVENTS = ["pointerup", "pointercancel", "popstate"] as const;
const DOCUMENT_EVENTS = ["visibilitychange", "selectstart"] as const;

/**
 * Page transition through a door cut out of the page. A click on a link perforates a door around it (the knife runs
 * round three sides, the fourth is the hinge), the door swings open in 3D with the thickness of card and a shadow,
 * and behind it is a dark opening with the name of the next page. The opening then grows to fill the view and the
 * next page comes through it. Going back, the page shrinks into the door it came from and the door closes.
 *
 * Doors are also toys: under the mouse a door element is perforated and opens a crack (more towards its free edge),
 * a sideways drag opens it by hand (let go past half way and you go through), the keyboard focus ring perforates it
 * too. With `onTurn`, a click on an empty spot cuts a door right there and the round button is the keyboard way.
 *
 * The door and the old page are DOM copies: canvases turn into pictures (WebGL needs `preserveDrawingBuffer` to
 * show), video into its current frame, iframes into empty boxes. Copies are `aria-hidden` and inert; the live view
 * stays the real page, the wrapper carries `aria-busy` while a change runs, and focus that disappeared with the old
 * view lands on the wrapper. Reduced motion: a short cross-fade with the cut outline in place. Off screen or in a
 * background tab: an instant swap. While the next page grows through the opening it is scaled from 94 %, so
 * `position: fixed` children inside the view move with it for that moment.
 *
 * @example Local state (tabs, steps)
 * ```tsx
 * const [tab, setTab] = useState("plans");
 * <AdventDoor transitionKey={tab} labelFor={(k) => String(k)}>
 *   <AdventDoorLink label="Billing"><button onClick={() => setTab("billing")}>Billing</button></AdventDoorLink>
 *   {tab === "plans" ? <Plans /> : <Billing />}
 * </AdventDoor>
 * ```
 *
 * @example Next.js App Router — wrap the pages in a client layout piece (not template.tsx: it remounts per route)
 * ```tsx
 * // app/page-transition.tsx
 * "use client";
 * import { usePathname } from "next/navigation";
 * export function PageTransition({ children }: { children: React.ReactNode }) {
 *   const pathname = usePathname();
 *   return <AdventDoor transitionKey={pathname} direction={useDoorDirection(pathname)}>{children}</AdventDoor>;
 * }
 *
 * // app/layout.tsx: <AdventDoorProvider><SiteHeader /><PageTransition>{children}</PageTransition></AdventDoorProvider>
 * // SiteHeader: <AdventDoorLink><Link href="/pricing">Pricing</Link></AdventDoorLink>
 * // In code: const door = useAdventDoor(); door.prepare({ direction: "back" }); router.back();
 * ```
 * The browser's own back and forward buttons are handled through `capturePopState`: going back closes the door the
 * visitor came through.
 */
export function AdventDoor({
  transitionKey,
  direction = "forward",
  children,
  labelFor,
  duration,
  hinge = "start",
  minDoorSize,
  doorSelector = "[data-advent-door]",
  peek = true,
  dragToOpen = true,
  reducedMotion = "user",
  onTurn,
  tapToTurn = true,
  ghost,
  control = true,
  controlLabel = "Open a door",
  controlAriaLabel = "Open a door to the next page. Arrow right: next, Arrow left: back",
  controlClassName,
  capturePopState = true,
  onComplete,
  className,
  ...divProps
}: AdventDoorProps) {
  const prefersCalm = React.useSyncExternalStore(motionStore.subscribe, motionStore.read, motionStore.server);
  const calm = reducedMotion === "always" || (reducedMotion === "user" && prefersCalm);

  const options: Options = {
    direction,
    duration: numberProp(duration, 900, 4000, 1600),
    hingeEnd: hinge === "end",
    minDoor: numberProp(minDoorSize, 16, 240, 64),
    selector: doorSelector || "[data-advent-door]",
    peek,
    drag: dragToOpen,
    reduced: calm,
    onTurn,
    tapToTurn,
    ghost: ghost ?? onTurn !== undefined,
    capturePopState,
    labelFor,
    onComplete,
  };
  const latest = React.useRef(options);

  const nodes = React.useRef<{
    shell: HTMLDivElement | null;
    view: HTMLDivElement | null;
    layer: HTMLDivElement | null;
    ghost: HTMLDivElement | null;
  }>({ shell: null, view: null, layer: null, ghost: null });
  const inViewport = React.useRef(true);

  const [engine] = React.useState<Engine>(() =>
    createEngine({
      shell: () => nodes.current.shell,
      view: () => nodes.current.view,
      layer: () => nodes.current.layer,
      ghost: () => nodes.current.ghost,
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
  const shared = React.useContext(DoorContext);
  const [mailbox] = React.useState<Mailbox>(() => ({ current: null }));
  React.useEffect(() => {
    const api: DoorApi = { prepare: (opts) => engine.arm(opts) };
    const boxes = shared ? [mailbox, shared] : [mailbox];
    for (const box of boxes) box.current = api;
    return () => {
      for (const box of boxes) if (box.current === api) box.current = null;
    };
  }, [engine, mailbox, shared]);

  const firstKey = React.useRef(transitionKey);
  React.useEffect(() => {
    const shell = nodes.current.shell;
    if (!shell) return;
    engine.revive();
    engine.init(firstKey.current);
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
          case "focusin":
            return engine.onFocusIn(ev as FocusEvent);
          case "focusout":
            return engine.onFocusOut(ev as FocusEvent);
          case "dragstart":
            return engine.onDragStart(ev);
          case "click":
            return engine.onClick(ev as MouseEvent);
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
    // Clicks in the capture phase: the door is cut before the element's own handler changes the page
    shell.addEventListener("click", router, true);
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
      shell.removeEventListener("click", router, true);
      for (const type of WINDOW_EVENTS) window.removeEventListener(type, router, true);
      for (const type of DOCUMENT_EVENTS) document.removeEventListener(type, router);
      engine.dispose();
    };
  }, [engine]);

  const interactive = onTurn !== undefined;
  // Door elements keep sideways touch drags for themselves: vertical swipes still scroll the page
  const scope = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const touchRule = dragToOpen
    ? `[data-advent-scope="${scope}"] :where(${options.selector.replace(/[{}<]/g, "")}){touch-action:pan-y pinch-zoom}`
    : "";

  return (
    <DoorContext.Provider value={mailbox}>
      {touchRule ? <style>{touchRule}</style> : null}
      <div
        {...divProps}
        data-advent-scope={scope}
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

        {/* With onTurn: the outline of the door a click would cut follows the mouse */}
        <div
          aria-hidden="true"
          ref={(node) => {
            nodes.current.ghost = node;
          }}
          className="pointer-events-none absolute left-0 top-0 z-10 rounded-[3px] border-[1.5px] border-dashed border-foreground/50 opacity-0 ring-[3px] ring-background/50 transition-[opacity,transform] duration-150 ease-out motion-reduce:transition-opacity"
        />

        <div
          aria-hidden="true"
          ref={(node) => {
            nodes.current.layer = node;
          }}
          className="pointer-events-none absolute inset-x-0 top-0 z-20 h-0 select-none"
        />

        {interactive && control ? (
          <div className="pointer-events-none sticky bottom-0 z-30 h-0">
            <button
              type="button"
              data-advent-nodoor=""
              aria-label={controlAriaLabel}
              aria-keyshortcuts="ArrowRight ArrowLeft"
              onClick={() => engine.turn("forward")}
              onKeyDown={(ev) => {
                const rtl = getComputedStyle(ev.currentTarget).direction === "rtl";
                const next = rtl ? "ArrowLeft" : "ArrowRight";
                const prev = rtl ? "ArrowRight" : "ArrowLeft";
                const way: DoorDirection | null = ev.key === next ? "forward" : ev.key === prev ? "back" : null;
                if (!way) return;
                ev.preventDefault();
                engine.turn(way);
              }}
              className={cn(
                "pointer-events-auto absolute bottom-3 right-3 inline-flex select-none items-center gap-2 whitespace-nowrap rounded-full bg-foreground py-1.5 pl-1.5 pr-3.5 text-xs font-medium text-background shadow-lg transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
                controlClassName,
              )}
            >
              <span className="grid size-6 place-items-center rounded-full bg-background/15">
                <DoorIcon />
              </span>
              {controlLabel}
            </button>
          </div>
        ) : null}
      </div>
    </DoorContext.Provider>
  );
}

export default AdventDoor;

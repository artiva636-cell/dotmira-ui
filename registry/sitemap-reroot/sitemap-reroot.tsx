"use client";
/**
 * Sitemap Reroot Transition (Dotmira catalog)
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

/** One page of the site: its path (`"/"`, `"/docs"`, `"/docs/install"`) and the text on its node. */
export type SitemapRoute = { path: string; label: string };

/** Props of {@link SitemapReroot}. */
export type SitemapRerootProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  /**
   * Every page of the site. The tree is read from the paths: `/docs/install` hangs under `/docs` if that route exists,
   * otherwise under the nearest shorter one, and `/` is always the trunk (labelled `rootLabel` when it is not listed).
   */
  routes: readonly SitemapRoute[];
  /**
   * Required. The path of the page on screen, e.g. `usePathname()`. Whenever it changes, the page folds into its node,
   * the map re-hangs around the new page and the new page unfolds from its node. A path missing from `routes` gets a
   * temporary node under its nearest listed parent.
   */
  path: string;
  /** The page itself. */
  children?: React.ReactNode;
  /**
   * Makes the map a way to move around: with it the visitor can peek at the map from the page edges, drag or tap the
   * page to fold it into the map, and pick any node. Called with the picked path; change `path` from it (calling a
   * router is fine: the tree starts turning at once and the page opens when `path` arrives, or turns back after 2.5 s).
   */
  onNavigate?: (path: string) => void;
  /** Most nodes on the map at once, 3–24 (default 12). The route being travelled is always shown; far branches fold into a "+N" count. */
  maxNodes?: number;
  /** Milliseconds of a whole change: fold, turn of the tree, unfold. 800–4000, default 1600. */
  duration?: number;
  /** With `onNavigate`, the page edge nearest the pointer lifts a little and shows the map beneath. Default `true`. */
  peek?: boolean;
  /** With `onNavigate`, a plain click or tap on the page (not on links, controls or text) folds it into the map. Default `true`. */
  tapToOpen?: boolean;
  /** On touch screens a sideways drag on the page folds it (vertical swipes still scroll). Default `true`. */
  touchDrag?: boolean;
  /** With `onNavigate`, shows the "Site map" button pinned to the bottom edge, the keyboard way in. Default `true`. */
  control?: boolean;
  /** Visible text of that button. Default `"Site map"`. */
  controlLabel?: React.ReactNode;
  /** Accessible name of the map. Default `"Site map"`. */
  mapLabel?: string;
  /** Short help shown on the open map. */
  mapHint?: React.ReactNode;
  /** Caption above the node of the page on screen. Default `"You are here"`. */
  hereLabel?: string;
  /** Label of `/` when `routes` does not list it. Default `"Home"`. */
  rootLabel?: string;
  /**
   * `"user"` (default) follows the reduce-motion setting: no folding and no moving nodes, the map fades in with the
   * route marked, then fades out over the new page; peeking, dragging, tapping and the keyboard keep working.
   * `"always"` and `"never"` override the setting.
   */
  reducedMotion?: "user" | "always" | "never";
  /** Copies the page when the browser's back or forward button is used, before the router renders the next page. Default `true`. */
  capturePopState?: boolean;
  /** Called with the new path once its page has fully unfolded. */
  onComplete?: (path: string) => void;
  /** Extra classes for the "Site map" button. */
  controlClassName?: string;
};

/* ------------------------------------------------------------------------------------------------------------------ */
/* Talking to the transition from links and code                                                                      */
/* ------------------------------------------------------------------------------------------------------------------ */

type RerootHandle = {
  /** Copy the page now (before a router replaces it) and start folding it; `to` lets the tree start turning at once. */
  prepare: (to?: string) => void;
};

type HandleSlot = { current: RerootHandle | null };

const RerootContext = React.createContext<HandleSlot | null>(null);

/**
 * Wrap the part of the app that holds both the site header and the {@link SitemapReroot} when the links that change
 * pages sit outside the transition, so that every {@link SitemapRerootLink} below can reach it.
 */
export function SitemapRerootProvider({ children }: { children?: React.ReactNode }) {
  const [slot] = React.useState<HandleSlot>(() => ({ current: null }));
  return <RerootContext.Provider value={slot}>{children}</RerootContext.Provider>;
}

/** For navigation started from code: `const map = useSitemapReroot(); map.prepare("/pricing"); router.push("/pricing");` */
export function useSitemapReroot(): RerootHandle {
  const slot = React.useContext(RerootContext);
  return React.useMemo<RerootHandle>(() => ({ prepare: (to?: string) => slot?.current?.prepare(to) }), [slot]);
}

type LinkLike = {
  href?: unknown;
  target?: unknown;
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
};

/** The path of a link's `href` (a string or `{ pathname }`); nothing for other sites, other schemes or new tabs. */
function hrefPath(props: LinkLike): string | undefined {
  if (props.target === "_blank") return undefined;
  const href = props.href;
  const raw =
    typeof href === "string"
      ? href
      : href && typeof href === "object" && typeof (href as { pathname?: unknown }).pathname === "string"
        ? (href as { pathname: string }).pathname
        : undefined;
  if (raw === undefined || raw.startsWith("//") || /^[a-z][a-z\d+.-]*:/i.test(raw)) return undefined;
  if (raw.startsWith("#") || raw.startsWith("?")) return undefined;
  return raw;
}

/**
 * Wrap exactly one link or button. A plain left click copies the page before the router swaps it and starts the fold;
 * the target comes from `to` or from the child's `href`. Clicks with a modifier key (new tab or window) pass untouched,
 * and the child's own `onClick` always runs.
 *
 * ```tsx
 * <SitemapRerootLink><Link href="/docs/install">Install</Link></SitemapRerootLink>
 * ```
 */
export function SitemapRerootLink({ to, children }: { to?: string; children: React.ReactElement }) {
  const handle = useSitemapReroot();
  if (!React.isValidElement<LinkLike>(children)) return children;
  const own = children.props.onClick;
  const target = to ?? hrefPath(children.props);
  return React.cloneElement(children, {
    onClick: (event: React.MouseEvent<HTMLElement>) => {
      const plain = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
      if (plain && !event.defaultPrevented && (to !== undefined || target !== undefined)) handle.prepare(target);
      own?.(event);
    },
  });
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* The site as a tree                                                                                                 */
/* ------------------------------------------------------------------------------------------------------------------ */

/** `"/docs/install/"` → `"/docs/install"`; query and hash dropped; always one leading slash. */
function cleanPath(raw: string): string {
  const bare = String(raw ?? "").split(/[?#]/)[0] ?? "";
  return "/" + bare.split("/").filter(Boolean).join("/");
}

/** A readable label for a path nobody named: its last part, dashes to spaces, first letter capital. */
function labelFromPath(path: string): string {
  const last = path.split("/").filter(Boolean).pop() ?? "";
  let text = last;
  try {
    text = decodeURIComponent(last);
  } catch {
    // keep the raw part
  }
  text = text.replace(/[-_]+/g, " ").trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "/";
}

type Site = {
  /** Paths in the order of `routes`, `/` first. */
  keys: string[];
  label: Map<string, string>;
  /** Parent of each path in the site's own tree; `/` has none. */
  parent: Map<string, string | null>;
  /** Neighbours of each node in their order around it: the parent first, then the children in `routes` order. */
  around: Map<string, string[]>;
};

function readSite(routes: readonly SitemapRoute[], rootLabel: string, extra: readonly string[]): Site {
  const label = new Map<string, string>();
  for (const route of routes) {
    const key = cleanPath(route.path);
    if (!label.has(key)) label.set(key, String(route.label || labelFromPath(key)));
  }
  if (!label.has("/")) label.set("/", rootLabel);
  for (const path of extra) {
    const key = cleanPath(path);
    if (!label.has(key)) label.set(key, labelFromPath(key));
  }
  const keys = ["/", ...[...label.keys()].filter((key) => key !== "/")];
  const parent = new Map<string, string | null>();
  const below = new Map<string, string[]>(keys.map((key) => [key, []]));
  for (const key of keys) {
    if (key === "/") {
      parent.set(key, null);
      continue;
    }
    const parts = key.split("/").filter(Boolean);
    let up = "/";
    for (let n = parts.length - 1; n > 0; n--) {
      const candidate = "/" + parts.slice(0, n).join("/");
      if (label.has(candidate)) {
        up = candidate;
        break;
      }
    }
    parent.set(key, up);
    below.get(up)?.push(key);
  }
  const around = new Map<string, string[]>();
  for (const key of keys) {
    const up = parent.get(key);
    const kids = below.get(key) ?? [];
    around.set(key, up ? [up, ...kids] : [...kids]);
  }
  return { keys, label, parent, around };
}

/** Nodes from `from` to `to` along the tree, both ends included. */
function routeBetween(site: Site, from: string, to: string): string[] {
  const climb = (start: string) => {
    const chain: string[] = [];
    for (let at: string | null = start; at !== null && chain.length < 64; at = site.parent.get(at) ?? null) chain.push(at);
    return chain;
  };
  const up = climb(from);
  const down = climb(to);
  const onDown = new Set(down);
  const meet = up.find((key) => onDown.has(key)) ?? "/";
  return [...up.slice(0, up.indexOf(meet) + 1), ...down.slice(0, Math.max(0, down.indexOf(meet))).reverse()];
}

/**
 * Children of `node` when the tree hangs from another node: its neighbours, read around it starting just after the
 * one it hangs from. Keeping that cyclic order is what makes a re-hung tree a rotation instead of a shuffle.
 */
function branchesOf(site: Site, node: string, hangsFrom: string | null, shown: Set<string>): string[] {
  const ring = site.around.get(node) ?? [];
  const start = hangsFrom === null ? -1 : ring.indexOf(hangsFrom);
  const out: string[] = [];
  for (let step = 1; step <= ring.length; step++) {
    const key = ring[(start + step + ring.length) % ring.length];
    if (key !== undefined && key !== hangsFrom && shown.has(key)) out.push(key);
  }
  return out;
}

/** At most `max` nodes around `root`: the root, the kept route, their neighbours, then the nearest by distance. */
function chooseShown(site: Site, root: string, keep: readonly string[], max: number) {
  const via = new Map<string, string | null>([[root, null]]);
  const order = [root];
  for (let i = 0; i < order.length; i++) {
    const node = order[i] as string;
    for (const next of site.around.get(node) ?? []) {
      if (!via.has(next)) {
        via.set(next, node);
        order.push(next);
      }
    }
  }
  const shown = new Set<string>([root]);
  for (const key of keep) if (via.has(key)) shown.add(key);
  for (const key of [...shown]) {
    for (const next of site.around.get(key) ?? []) if (shown.size < max) shown.add(next);
  }
  for (const node of order) {
    if (shown.size >= max) break;
    const up = via.get(node);
    if (!shown.has(node) && up != null && shown.has(up)) shown.add(node);
  }
  const folded = new Map<string, number>();
  for (const node of order) {
    if (shown.has(node)) continue;
    let up = via.get(node) ?? null;
    while (up !== null && !shown.has(up)) up = via.get(up) ?? null;
    if (up !== null) folded.set(up, (folded.get(up) ?? 0) + 1);
  }
  return { shown, folded };
}

/** Place on the radial map: angle (rad) and ring (0 = middle). `o` is the node's opacity. */
type Pose = { a: number; d: number; o: number };

/** `lean` moves the middle node away from a one-sided fan (in shares of the map radius) so the fan fills the frame. */
type Lean = { x: number; y: number };

type Layout = { root: string; poses: Map<string, Pose>; depth: number; lean: Lean; folded: Map<string, number> };

const TAU = Math.PI * 2;
/** Breadth gap between the last and the first branch, so the circle closes like any other gap. */
const CLOSING_GAP = 1.3;
/** Where the first branch points before anything is turned: lower left. */
const FIRST_TURN = Math.PI * 0.82;

/** Turns an angle into −π…π. */
function wrapTurn(v: number): number {
  const r = (((v + Math.PI) % TAU) + TAU) % TAU;
  return r - Math.PI;
}

/**
 * A tidy tree (a short Reingold–Tilford: subtrees pushed apart along their contours, parents centred over their
 * children) of the nodes around `root`, bent into a circle. With `before`, the whole result is turned to sit as close
 * as it can to the old picture, so a change of root reads as the tree swinging round.
 */
function layOut(site: Site, root: string, keep: readonly string[], max: number, before?: Map<string, Pose>): Layout {
  const { shown, folded } = chooseShown(site, root, keep, max);
  const offset = new Map<string, number>();
  const ring = new Map<string, number>([[root, 0]]);
  type Contour = { left: number[]; right: number[] };

  const grow = (node: string, from: string | null, depth: number): Contour => {
    ring.set(node, depth);
    const kids = branchesOf(site, node, from, shown);
    if (kids.length === 0) return { left: [0], right: [0] };
    const left: number[] = [];
    const right: number[] = [];
    const shifts: number[] = [];
    kids.forEach((kid, index) => {
      const sub = grow(kid, node, depth + 1);
      let shift = 0;
      if (index > 0) {
        shift = (shifts[index - 1] ?? 0) + 1;
        const levels = Math.min(right.length, sub.left.length);
        for (let j = 0; j < levels; j++) {
          shift = Math.max(shift, (right[j] ?? 0) - (sub.left[j] ?? 0) + (j === 0 ? 1 : 1.3));
        }
      }
      shifts.push(shift);
      sub.left.forEach((x, j) => {
        if (j >= left.length) left.push(x + shift);
      });
      sub.right.forEach((x, j) => {
        right[j] = j < right.length ? Math.max(right[j] ?? x + shift, x + shift) : x + shift;
      });
    });
    const middle = ((shifts[0] ?? 0) + (shifts[shifts.length - 1] ?? 0)) / 2;
    kids.forEach((kid, index) => offset.set(kid, (shifts[index] ?? 0) - middle));
    return { left: [0, ...left.map((x) => x - middle)], right: [0, ...right.map((x) => x - middle)] };
  };
  grow(root, null, 0);

  const breadth = new Map<string, number>([[root, 0]]);
  const spread = (node: string, from: string | null) => {
    for (const kid of branchesOf(site, node, from, shown)) {
      breadth.set(kid, (breadth.get(node) ?? 0) + (offset.get(kid) ?? 0));
      spread(kid, node);
    }
  };
  spread(root, null);

  let low = Infinity;
  let high = -Infinity;
  for (const [key, x] of breadth) {
    if (key === root) continue;
    low = Math.min(low, x);
    high = Math.max(high, x);
  }
  // A middle node with few branches gets a fan instead of a full circle: one branch — half a circle
  const trunk = branchesOf(site, root, null, shown).length;
  const fan = trunk >= 4 ? TAU : Math.min(TAU, Math.PI * (0.6 + 0.4 * trunk));
  const full = fan >= TAU - 1e-6;
  const span = Number.isFinite(low) ? high - low + (full ? CLOSING_GAP : 0) : 1;
  const poses = new Map<string, Pose>();
  let depth = 0;
  for (const [key, x] of breadth) {
    const d = ring.get(key) ?? 0;
    depth = Math.max(depth, d);
    const share = span > 1e-6 ? (x - low) / span : 0.5;
    poses.set(key, { a: key === root ? 0 : full ? share * TAU : (share - 0.5) * fan, d, o: 1 });
  }

  // Turn the circle to match the picture on screen (circular mean of the differences), or to a fixed start
  let turn = FIRST_TURN;
  if (before) {
    let sin = 0;
    let cos = 0;
    for (const [key, pose] of poses) {
      const old = before.get(key);
      if (!old || old.d < 0.5 || pose.d < 0.5 || old.o < 0.5) continue;
      sin += Math.sin(old.a - pose.a);
      cos += Math.cos(old.a - pose.a);
    }
    if (sin !== 0 || cos !== 0) turn = Math.atan2(sin, cos);
  }
  for (const pose of poses.values()) pose.a = wrapTurn(pose.a + turn);
  // A fan points at `turn` (its middle was angle 0): lean the middle node the other way
  const push = full ? 0 : (1 - fan / TAU) * 0.6;
  return { root, poses, depth, lean: { x: -Math.cos(turn) * push, y: -Math.sin(turn) * push }, folded };
}

/** Share of the map radius for ring `d` out of `depth` rings: the first ring sits well clear of the middle node. */
function ringReach(d: number, depth: number): number {
  const rings = Math.max(depth, 1);
  const lift = 0.6;
  return d < 1 ? (d * (1 + lift)) / (rings + lift) : (d + lift) / (rings + lift);
}

function blendPose(from: Pose, to: Pose, e: number): Pose {
  // A node at the middle has no angle of its own: it leaves or arrives along the other end's direction
  const a0 = from.d < 0.01 ? to.a : from.a;
  const a1 = to.d < 0.01 ? a0 : to.a;
  return { a: a0 + wrapTurn(a1 - a0) * e, d: from.d + (to.d - from.d) * e, o: from.o + (to.o - from.o) * e };
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Small tools                                                                                                        */
/* ------------------------------------------------------------------------------------------------------------------ */

const CALM_QUERY = "(prefers-reduced-motion: reduce)";
const listenCalm = (notify: () => void) => {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => undefined;
  const query = window.matchMedia(CALM_QUERY);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};
const readCalm = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(CALM_QUERY).matches;
const calmOnServer = () => false;

/** Layout effect in the browser, plain effect on the server. */
const useLayoutSafe = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (v: number) => {
  const t = clamp01(v);
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
};
const soft = (v: number) => {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
};

/** Presses that belong to the element under them, not to the fold. */
const OWN_PRESS = [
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
  "iframe",
  "[contenteditable]:not([contenteditable='false'])",
  "[role=button]",
  "[role=link]",
  "[role=tab]",
  "[role=slider]",
  "[role=checkbox]",
  "[data-sitemap-nodrag]",
].join(",");

/** Most route segments drawn at once. */
const TRAIL_SLOTS = 10;
/** Dashed rings drawn behind the nodes. */
const RING_SLOTS = 6;
/** How long a page sent off with `prepare()` or a picked node waits for its `path`, ms. */
const ARRIVAL_WAIT = 2500;
/** Opening or closing the map by hand, ms. */
const FOLD_MS = 340;
/** Reduced motion: map fade in, route shown, map fade out, ms. */
const CALM_IN = 180;
const CALM_HOLD = 650;
const CALM_OUT = 240;
/** Peek: margin at rest under the pointer, growth near an edge, and how far from an edge that growth reaches (px). */
const PEEK_BASE = 10;
const PEEK_GROW = 30;
const PEEK_REACH = 170;
const PEEK_CALM = 9;

/** Alpha of a computed colour string (`rgb(…)`, `rgba(…)`, `oklch(… / a)`, `transparent`). */
function alphaOf(colour: string): number {
  if (!colour || colour === "transparent") return 0;
  const slash = /\/\s*([\d.]+)(%?)\s*\)\s*$/.exec(colour);
  if (slash) return parseFloat(slash[1] ?? "1") / (slash[2] ? 100 : 1);
  const rgba = /^rgba\(\s*[\d.]+[\s,]+[\d.]+[\s,]+[\d.]+[\s,]+([\d.]+)/.exec(colour);
  return rgba ? parseFloat(rgba[1] ?? "1") : 1;
}

/** The first fully opaque background at or above `el`: what the page really sits on. */
function solidBehind(el: HTMLElement): string {
  for (let node: HTMLElement | null = el; node; node = node.parentElement) {
    const colour = getComputedStyle(node).backgroundColor;
    if (alphaOf(colour) >= 0.99) return colour;
  }
  return "Canvas";
}

type CaretDocument = {
  caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node } | null;
  caretRangeFromPoint?: (x: number, y: number) => Range | null;
};

/** Whether a viewport point is on a line of text (a press there selects text instead of folding the page). */
function onText(x: number, y: number): boolean {
  if (typeof document === "undefined") return false;
  const doc = document as unknown as CaretDocument;
  let node: Node | null | undefined = null;
  if (typeof doc.caretPositionFromPoint === "function") node = doc.caretPositionFromPoint(x, y)?.offsetNode;
  else if (typeof doc.caretRangeFromPoint === "function") node = doc.caretRangeFromPoint(x, y)?.startContainer;
  if (!node || node.nodeType !== 3 || !node.textContent?.trim()) return false;
  const range = document.createRange();
  range.selectNodeContents(node);
  for (const box of Array.from(range.getClientRects())) {
    if (x >= box.left - 1 && x <= box.right + 1 && y >= box.top - 1 && y <= box.bottom + 1) return true;
  }
  return false;
}

/**
 * A still copy of the page for the fold: canvases become pictures of their current frame, video, audio and frames
 * become empty boxes of the same size, ids, names and autofocus go (the copy is inert and hidden from assistive tech).
 */
function copyPage(live: HTMLElement): HTMLElement {
  const copy = live.cloneNode(true) as HTMLElement;
  const liveCanvases = live.querySelectorAll("canvas");
  copy.querySelectorAll("canvas").forEach((canvas, i) => {
    const source = liveCanvases[i];
    if (!source) return;
    try {
      canvas.width = source.width;
      canvas.height = source.height;
      canvas.getContext("2d")?.drawImage(source, 0, 0);
    } catch {
      // a tainted canvas stays blank
    }
  });
  const players = "video,audio,iframe,object,embed";
  const livePlayers = live.querySelectorAll<HTMLElement>(players);
  copy.querySelectorAll<HTMLElement>(players).forEach((player, i) => {
    const box = document.createElement("div");
    const source = livePlayers[i];
    box.style.width = `${source?.offsetWidth ?? 0}px`;
    box.style.height = `${source?.offsetHeight ?? 0}px`;
    box.setAttribute("class", player.getAttribute("class") ?? "");
    player.replaceWith(box);
  });
  for (const el of [copy, ...Array.from(copy.querySelectorAll<HTMLElement>("[id],[name],[autofocus]"))]) {
    el.removeAttribute("id");
    el.removeAttribute("name");
    el.removeAttribute("autofocus");
  }
  copy.removeAttribute("tabindex");
  copy.removeAttribute("inert");
  copy.style.clipPath = "";
  copy.style.opacity = "";
  copy.style.visibility = "";
  return copy;
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Engine: everything that moves, outside React                                                                        */
/* ------------------------------------------------------------------------------------------------------------------ */

type Settings = {
  site: Site;
  max: number;
  duration: number;
  calm: boolean;
  interactive: boolean;
  peek: boolean;
  tapToOpen: boolean;
  touchDrag: boolean;
  hereLabel: string;
  capturePopState: boolean;
  onNavigate?: (path: string) => void;
  onComplete?: (path: string) => void;
};

type Parts = {
  shell: HTMLDivElement | null;
  page: HTMLDivElement | null;
  map: HTMLDivElement | null;
  still: HTMLDivElement | null;
  edge: HTMLDivElement | null;
  dot: SVGCircleElement | null;
  status: HTMLParagraphElement | null;
  button: HTMLButtonElement | null;
  chips: Map<string, HTMLButtonElement>;
  links: Map<string, SVGPathElement>;
  rings: (SVGEllipseElement | null)[];
  trail: (SVGPathElement | null)[];
};

type Host = {
  parts: Parts;
  settings: () => Settings;
  onScreen: () => boolean;
  report: (state: { open: boolean; busy: boolean }) => void;
};

/**
 * rest — page shown (maybe peeking); press — page held and dragged; fold — map opening or closing by hand;
 * map — map open; collapse — old page folding into its node; turn — tree re-hanging; wait — new page awaited or
 * about to open; expand — new page unfolding.
 */
type Phase = "rest" | "press" | "fold" | "map" | "collapse" | "turn" | "wait" | "expand";

type Tween = { from: number; to: number; start: number; length: number; done?: () => void };

type Press = {
  id: number;
  x: number;
  y: number;
  scale: number;
  reach: number;
  moved: boolean;
  lastFold: number;
  lastTime: number;
  speed: number;
};

type Frame = { W: number; H: number; top: number; band: number; scale: number; left: number; clientTop: number };

function createEngine(host: Host) {
  const parts = host.parts;
  let mounted = false;
  let phase: Phase = "rest";
  /** The page whose node sits in the middle of the map. */
  let here = "/";
  /** The latest `path` from props. */
  let arrived = "/";
  /** Where the visitor is heading (a picked node, a prepared link, a new `path`). */
  let goal: string | null = null;
  /** The page we came from, marked on the map until the new page is open. */
  let origin: string | null = null;
  /** Where the tree is turning to, or the node under the pointer on the open map. */
  let heading: string | null = null;
  let navigated = false;
  let posesFrom = new Map<string, Pose>();
  let posesTo = new Map<string, Pose>();
  let depthFrom = 1;
  let depthTo = 1;
  let leanFrom: Lean = { x: 0, y: 0 };
  let leanTo: Lean = { x: 0, y: 0 };
  let turnStart = 0;
  let turnLength = 0;
  let turnLayout: Layout | null = null;
  let trail: string[] = [];
  let trailDrawn = 0;
  let trailKept = 0;
  let trailStart = 0;
  /** 0 — page fully open, 1 — page folded into its node. */
  let fold = 0;
  let foldStill = false;
  let tween: Tween | null = null;
  let surfaced = false;
  const peekNow = { top: 0, right: 0, bottom: 0, left: 0 };
  const peekGoal = { top: 0, right: 0, bottom: 0, left: 0 };
  let press: Press | null = null;
  let selection: { plain: string; webkit: string } | null = null;
  let raf = 0;
  let lastTick = 0;
  let waitTimer = 0;
  let openTimer = 0;
  let focusWasInside = false;
  let focusChipOnOpen = false;
  let reported = { open: false, busy: false };

  const settings = () => host.settings();
  const quiet = () => !host.onScreen() || (typeof document !== "undefined" && document.visibilityState === "hidden");
  const schedule = () => {
    if (!raf && typeof window !== "undefined") raf = window.requestAnimationFrame(tick);
  };
  const peekSize = () => Math.max(peekNow.top, peekNow.right, peekNow.bottom, peekNow.left);
  const timing = () => {
    const d = settings().duration;
    return settings().calm
      ? { collapse: CALM_IN, turn: CALM_HOLD, pause: 0, expand: CALM_OUT }
      : { collapse: d * 0.17, turn: d * 0.55, pause: d * 0.06, expand: d * 0.22 };
  };

  function report() {
    const map = parts.map;
    if (map && map.hasAttribute("inert") !== (phase !== "map")) map.toggleAttribute("inert", phase !== "map");
    if (parts.shell) parts.shell.dataset.sitemapPhase = phase;
    const next = { open: phase === "map", busy: phase !== "rest" && phase !== "map" && phase !== "press" && phase !== "fold" };
    if (next.open !== reported.open || next.busy !== reported.busy) {
      reported = next;
      host.report(next);
    }
  }

  function clearTimers() {
    window.clearTimeout(waitTimer);
    window.clearTimeout(openTimer);
    waitTimer = 0;
    openTimer = 0;
  }

  function measure(): Frame | null {
    const shell = parts.shell;
    if (!shell) return null;
    const W = shell.offsetWidth;
    const H = shell.offsetHeight;
    if (!W || !H) return null;
    const box = shell.getBoundingClientRect();
    // The catalog card shows the preview with CSS zoom or a transform: layout px = screen px / scale
    const scale = box.width / W || 1;
    const viewport = window.innerHeight || H * scale;
    let top = Math.max(0, -box.top / scale);
    let bottom = Math.min(H, (viewport - box.top) / scale);
    if (bottom - top < Math.min(180, H)) {
      top = 0;
      bottom = H;
    }
    return { W, H, top, band: bottom - top, scale, left: box.left, clientTop: box.top };
  }

  /* ---- roles and counts on the nodes ---- */

  function paintRoles() {
    const onTrail = new Set(trail);
    for (const [key, chip] of parts.chips) {
      let role = "plain";
      if (onTrail.has(key)) role = "route";
      if (key === origin && phase !== "map") role = "from";
      if (heading !== null && key === heading) role = "target";
      if (key === here && !(phase === "turn" && heading !== null)) role = "root";
      if (chip.dataset.role !== role) chip.dataset.role = role;
      if (key === here) chip.setAttribute("aria-current", "page");
      else chip.removeAttribute("aria-current");
      chip.dataset.wait = phase === "wait" && key === here && arrived !== here ? "true" : "false";
    }
  }

  function paintCounts(folded: Map<string, number>) {
    for (const [key, chip] of parts.chips) {
      const more = chip.querySelector<HTMLElement>("[data-more]");
      if (!more) continue;
      const count = folded.get(key) ?? 0;
      more.textContent = count ? `+${count}` : "";
      more.hidden = count === 0;
    }
  }

  /* ---- layouts ---- */

  /** Show `layout` as it is, with nothing moving. */
  function hold(layout: Layout) {
    posesFrom = layout.poses;
    posesTo = layout.poses;
    depthFrom = layout.depth;
    depthTo = layout.depth;
    leanFrom = layout.lean;
    leanTo = layout.lean;
    paintCounts(layout.folded);
  }

  function restLayout() {
    const s = settings();
    hold(layOut(s.site, here, [], s.max, posesTo.size ? posesTo : undefined));
  }

  function posesAt(now: number): { poses: Map<string, Pose>; depth: number; lean: Lean; t: number } {
    if (phase !== "turn" || settings().calm || turnLength <= 0) return { poses: posesTo, depth: depthTo, lean: leanTo, t: 1 };
    const t = clamp01((now - turnStart) / turnLength);
    const out = new Map<string, Pose>();
    for (const [key, to] of posesTo) {
      const from = posesFrom.get(key) ?? to;
      // Outer rings start a touch later: the tree swings from its new middle outwards
      const lag = Math.min(to.d, 4) * 0.04;
      out.set(key, blendPose(from, to, easeInOut((t - lag) / (1 - 0.16))));
    }
    const e = easeInOut(t);
    return {
      poses: out,
      depth: mix(depthFrom, depthTo, e),
      lean: { x: mix(leanFrom.x, leanTo.x, e), y: mix(leanFrom.y, leanTo.y, e) },
      t,
    };
  }

  /* ---- the page surface (live page or its still copy) ---- */

  function surfaceUp() {
    const page = parts.page;
    if (!page || surfaced) return;
    surfaced = true;
    if (alphaOf(getComputedStyle(page).backgroundColor) < 0.99) page.style.backgroundColor = solidBehind(page);
  }

  function surfaceDown() {
    const page = parts.page;
    if (page) {
      page.style.clipPath = "";
      page.style.opacity = "";
      page.style.visibility = "";
      page.style.backgroundColor = "";
    }
    if (parts.edge) parts.edge.style.opacity = "0";
    surfaced = false;
  }

  function takeStill(): boolean {
    const page = parts.page;
    const still = parts.still;
    if (!page || !still) return false;
    const copy = copyPage(page);
    copy.style.backgroundColor = solidBehind(page);
    still.style.height = `${page.offsetHeight}px`;
    still.replaceChildren(copy);
    still.style.clipPath = page.style.clipPath;
    still.style.opacity = "1";
    foldStill = true;
    return true;
  }

  function dropStill() {
    const still = parts.still;
    if (still) {
      still.replaceChildren();
      still.style.clipPath = "";
      still.style.height = "0px";
    }
    foldStill = false;
  }

  function hidePage(hidden: boolean) {
    const page = parts.page;
    if (!page) return;
    if (hidden) {
      if (page.contains(document.activeElement)) focusWasInside = true;
      page.setAttribute("inert", "");
    } else page.removeAttribute("inert");
  }

  /* ---- drawing ---- */

  function draw(now: number) {
    const f = measure();
    const map = parts.map;
    const page = parts.page;
    if (!f || !map || !page) return;
    const s = settings();
    const peeking = peekSize() > 0.3;
    const showMap = phase !== "rest" || peeking;
    const lifted = s.calm && phase !== "rest";

    map.style.top = `${f.top}px`;
    map.style.height = `${f.band}px`;
    map.style.visibility = showMap ? "visible" : "hidden";
    map.style.zIndex = lifted ? "5" : "1";
    map.style.opacity = lifted ? String(soft(fold)) : "1";
    map.style.pointerEvents = phase === "map" ? "auto" : "none";
    map.dataset.state = phase === "map" ? "open" : "closed";

    if (!showMap) {
      // A child with visibility:visible still paints inside a hidden parent, so every chip goes hidden too
      for (const chip of parts.chips.values()) {
        if (chip.style.visibility !== "hidden") {
          chip.style.visibility = "hidden";
          chip.style.opacity = "0";
        }
      }
      if (surfaced) surfaceDown();
      return;
    }

    const { poses, depth, lean, t } = posesAt(now);
    // An ellipse no flatter than 1.6 : 1, so branches keep their order on screen in wide and in tall frames
    const roomX = f.W / 2 - Math.min(96, Math.max(44, f.W * 0.1));
    const roomY = f.band / 2 - Math.min(40, Math.max(22, f.band * 0.09));
    const rx = Math.max(0, Math.min(roomX, roomY * 1.6));
    const ry = Math.max(0, Math.min(roomY, roomX * 1.6));
    const cx = f.W / 2 + lean.x * rx;
    const cy = f.band / 2 + lean.y * ry;
    const point = (a: number, k: number) => ({ x: cx + Math.cos(a) * k * rx, y: cy + Math.sin(a) * k * ry });
    const ends = (p: Pose, q: Pose) => {
      const a0 = p.d < 0.01 ? q.a : p.a;
      const a1 = q.d < 0.01 ? a0 : q.a;
      const k0 = ringReach(p.d, depth);
      const k1 = ringReach(q.d, depth);
      const km = (k0 + k1) / 2;
      return [point(a0, k0), point(a0, km), point(a1, km), point(a1, k1)] as const;
    };
    const curve = (p: Pose, q: Pose) => {
      const [p0, c0, c1, p1] = ends(p, q);
      const n = (v: number) => v.toFixed(1);
      return `M${n(p0.x)} ${n(p0.y)}C${n(c0.x)} ${n(c0.y)} ${n(c1.x)} ${n(c1.y)} ${n(p1.x)} ${n(p1.y)}`;
    };

    for (const [key, chip] of parts.chips) {
      const pose = poses.get(key);
      if (!pose || pose.o < 0.01) {
        chip.style.visibility = "hidden";
        chip.style.opacity = "0";
        continue;
      }
      const at = point(pose.a, ringReach(pose.d, depth));
      chip.style.visibility = "visible";
      chip.style.opacity = pose.o.toFixed(3);
      chip.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translate(-50%, -50%)`;
    }

    for (const [key, line] of parts.links) {
      const up = s.site.parent.get(key);
      const p = up ? poses.get(up) : undefined;
      const q = poses.get(key);
      const o = p && q ? Math.min(p.o, q.o) : 0;
      if (!p || !q || o < 0.01) {
        line.style.opacity = "0";
        continue;
      }
      line.setAttribute("d", curve(p, q));
      line.style.opacity = o.toFixed(3);
    }

    parts.rings.forEach((ellipse, i) => {
      if (!ellipse) return;
      const k = ringReach(i + 1, depth);
      ellipse.setAttribute("cx", cx.toFixed(1));
      ellipse.setAttribute("cy", cy.toFixed(1));
      ellipse.setAttribute("rx", Math.max(0, k * rx).toFixed(1));
      ellipse.setAttribute("ry", Math.max(0, k * ry).toFixed(1));
      ellipse.style.opacity = (clamp01(depth - i) * 0.9).toFixed(3);
    });

    const segments = trail.length - 1;
    parts.trail.forEach((line, i) => {
      if (!line) return;
      const p = poses.get(trail[i] ?? "");
      const q = poses.get(trail[i + 1] ?? "");
      const share = clamp01(trailDrawn * segments - i);
      if (i >= segments || !p || !q || share <= 0) {
        line.style.opacity = "0";
        return;
      }
      line.setAttribute("d", curve(p, q));
      line.style.strokeDashoffset = (1 - share).toFixed(4);
      line.style.opacity = "1";
    });

    const dot = parts.dot;
    if (dot) {
      const travel = phase === "turn" && !s.calm && segments > 0 ? clamp01((t - 0.05) / 0.85) : 0;
      if (travel > 0 && travel < 1) {
        const along = travel * segments;
        const i = Math.min(segments - 1, Math.floor(along));
        const u = along - i;
        const p = poses.get(trail[i] ?? "");
        const q = poses.get(trail[i + 1] ?? "");
        if (p && q) {
          const [p0, c0, c1, p1] = ends(p, q);
          const w = 1 - u;
          const x = w * w * w * p0.x + 3 * w * w * u * c0.x + 3 * w * u * u * c1.x + u * u * u * p1.x;
          const y = w * w * w * p0.y + 3 * w * w * u * c0.y + 3 * w * u * u * c1.y + u * u * u * p1.y;
          dot.setAttribute("cx", x.toFixed(1));
          dot.setAttribute("cy", y.toFixed(1));
          dot.style.opacity = "1";
        }
      } else dot.style.opacity = "0";
    }

    // The page folds into (and opens from) the node of the page on screen, wherever it is drawn
    const own = poses.get(here);
    const hub = own ? point(own.a, ringReach(own.d, depth)) : { x: cx, y: cy };
    drawSurface(f, hub);
  }

  /** The page (or its copy) as a rounded window that shrinks from the visible band into the middle node. */
  function drawSurface(f: Frame, hub: { x: number; y: number }) {
    const page = parts.page;
    const still = parts.still;
    const edge = parts.edge;
    if (!page) return;
    surfaceUp();
    const s = settings();
    const peeking = peekSize() > 0.3;
    const amount = s.calm ? 0 : fold;
    const chip = parts.chips.get(here);
    const cw = chip?.offsetWidth || 96;
    const ch = chip?.offsetHeight || 32;
    const outer = {
      x: peekNow.left,
      y: f.top + peekNow.top,
      w: Math.max(0, f.W - peekNow.left - peekNow.right),
      h: Math.max(0, f.band - peekNow.top - peekNow.bottom),
    };
    const inner = { x: hub.x - cw / 2, y: f.top + hub.y - ch / 2, w: cw, h: ch };
    const box = {
      x: mix(outer.x, inner.x, amount),
      y: mix(outer.y, inner.y, amount),
      w: mix(outer.w, inner.w, amount),
      h: mix(outer.h, inner.h, amount),
    };
    const round = mix(peeking ? 14 : 0, ch / 2, amount);
    const whole = !peeking && amount === 0 && phase === "rest";
    const clip = whole
      ? ""
      : `inset(${box.y.toFixed(1)}px ${(f.W - box.x - box.w).toFixed(1)}px ${(f.H - box.y - box.h).toFixed(1)}px ${box.x.toFixed(1)}px round ${round.toFixed(1)}px)`;
    const fade = (1 - soft((amount - 0.45) / 0.55)).toFixed(3);
    const target = foldStill && still ? still : page;
    target.style.clipPath = clip;
    target.style.opacity = fade;
    if (target === still) {
      // The live page under the copy already shows the next page: keep it out of sight until it unfolds
      page.style.visibility = s.calm ? "" : "hidden";
      page.style.clipPath = clip;
    } else {
      page.style.visibility = phase === "turn" || phase === "wait" || phase === "map" ? (s.calm ? "" : "hidden") : "";
    }
    if (edge) {
      // Fades in with the first bit of folding (or with a peek) and out as the page becomes its node
      const near = s.calm ? (peeking && phase === "rest" ? 1 : 0) : peeking ? 1 : soft(amount / 0.12);
      edge.style.opacity = (near * (1 - soft((amount - 0.72) / 0.28))).toFixed(3);
      edge.style.transform = `translate(${box.x.toFixed(1)}px, ${box.y.toFixed(1)}px)`;
      edge.style.width = `${box.w.toFixed(1)}px`;
      edge.style.height = `${box.h.toFixed(1)}px`;
      edge.style.borderRadius = `${round.toFixed(1)}px`;
    }
  }

  function tick(now: number) {
    raf = 0;
    const dt = lastTick ? Math.min(0.05, (now - lastTick) / 1000) : 1 / 60;
    lastTick = now;
    let again = false;
    const s = settings();

    const follow = s.calm ? 1 : 1 - Math.exp(-dt * 14);
    for (const side of ["top", "right", "bottom", "left"] as const) {
      const gap = peekGoal[side] - peekNow[side];
      if (Math.abs(gap) < 0.05) peekNow[side] = peekGoal[side];
      else {
        peekNow[side] += gap * follow;
        again = true;
      }
    }

    if (tween) {
      const p = clamp01((now - tween.start) / Math.max(1, tween.length));
      fold = mix(tween.from, tween.to, easeInOut(p));
      again = true;
      if (p >= 1) {
        const done = tween.done;
        tween = null;
        done?.();
      }
    }

    if (phase === "turn") {
      const t = clamp01((now - turnStart) / Math.max(1, turnLength));
      trailDrawn = s.calm ? 1 : Math.max(trailKept, clamp01((t - 0.05) / 0.8));
      again = true;
      if (t >= 1) {
        draw(now);
        endTurn();
      }
    } else if (phase === "map" && trail.length > 1 && trailDrawn < 1) {
      trailDrawn = s.calm ? 1 : clamp01((now - trailStart) / 320);
      again = true;
    }

    draw(now);
    if (again || tween) schedule();
    else lastTick = 0;
  }

  /* ---- the steps of a change ---- */

  function startTurn(to: string) {
    const s = settings();
    if (!s.site.label.has(to)) {
      wait();
      return;
    }
    clearTimers();
    const now = performance.now();
    const current = posesAt(now);
    const way = routeBetween(s.site, here, to);
    const sameTrail = way.join("\n") === trail.join("\n");
    trailKept = sameTrail ? trailDrawn : 0;
    trail = way;
    trailDrawn = trailKept;
    if (origin === null && to !== here) origin = here;
    heading = to === here ? null : to;
    if (s.calm) {
      // No moving nodes: if the map is not on screen yet, lay it out with the route in it; otherwise keep it as it is
      if (fold < 0.05 || !current.poses.has(to)) {
        hold(layOut(s.site, here, way, s.max, current.poses));
      }
      turnLayout = null;
      turnLength = timing().turn;
    } else {
      const next = layOut(s.site, to, way, s.max, current.poses);
      const from = new Map<string, Pose>();
      const target = new Map<string, Pose>();
      for (const [key, pose] of next.poses) {
        target.set(key, pose);
        from.set(key, current.poses.get(key) ?? { ...pose, o: 0 });
      }
      for (const [key, pose] of current.poses) {
        if (!target.has(key) && pose.o > 0.01) {
          from.set(key, pose);
          target.set(key, { ...pose, o: 0 });
        }
      }
      posesFrom = from;
      posesTo = target;
      depthFrom = current.depth;
      depthTo = next.depth;
      leanFrom = current.lean;
      leanTo = next.lean;
      turnLayout = next;
      paintCounts(next.folded);
      const hops = Math.max(1, way.length - 1);
      turnLength = timing().turn * (0.8 + 0.2 * Math.min(hops, 4) / 4);
    }
    turnStart = now;
    phase = "turn";
    paintRoles();
    report();
    schedule();
  }

  function endTurn() {
    if (heading !== null) here = heading;
    heading = null;
    if (turnLayout) hold(turnLayout);
    turnLayout = null;
    trailDrawn = 1;
    phase = "wait";
    clearTimers();
    if (arrived === here) openTimer = window.setTimeout(startExpand, timing().pause);
    else waitTimer = window.setTimeout(giveUp, ARRIVAL_WAIT);
    paintRoles();
    report();
  }

  function wait() {
    phase = "wait";
    clearTimers();
    waitTimer = window.setTimeout(giveUp, ARRIVAL_WAIT);
    paintRoles();
    report();
  }

  /** Nothing arrived in time: turn back to the page that is really there and open it. */
  function giveUp() {
    waitTimer = 0;
    goal = arrived;
    if (arrived !== here) startTurn(arrived);
    else startExpand();
  }

  function startExpand() {
    clearTimers();
    if (arrived !== here) {
      startTurn(arrived);
      return;
    }
    dropStill();
    phase = "expand";
    hidePage(true);
    if (parts.page) parts.page.style.visibility = "";
    tween = { from: fold, to: 0, start: performance.now(), length: timing().expand, done: finish };
    paintRoles();
    report();
    schedule();
  }

  function afterCollapse() {
    dropStill();
    const to = goal;
    if (to === null) wait();
    else if (to !== here) startTurn(to);
    else if (arrived === here) startExpand();
    else wait();
  }

  function finish() {
    const opened = navigated ? here : null;
    rest();
    if (opened === null) return;
    const s = settings();
    if (parts.status) parts.status.textContent = `${s.hereLabel}: ${s.site.label.get(opened) ?? opened}`;
    if (focusWasInside) parts.page?.focus({ preventScroll: true });
    focusWasInside = false;
    s.onComplete?.(opened);
  }

  /** Back to the page at rest; the map is laid out again around it while nobody can see it. */
  function rest() {
    clearTimers();
    tween = null;
    phase = "rest";
    fold = 0;
    goal = null;
    origin = null;
    heading = null;
    navigated = false;
    trail = [];
    trailDrawn = 0;
    dropStill();
    hidePage(false);
    restLayout();
    paintRoles();
    report();
    schedule();
  }

  function jump(path: string) {
    endPress();
    here = path;
    arrived = path;
    focusWasInside = false;
    rest();
  }

  /** A change is on its way: copy the page (if it is still the old one) and fold it into its node. */
  function begin(to: string | null) {
    const s = settings();
    const known = to !== null && s.site.label.has(to) ? to : null;
    if (known !== null) goal = known;
    if (!mounted || quiet()) return;
    if (parts.shell?.contains(document.activeElement)) focusWasInside = true;
    navigated = true;
    switch (phase) {
      case "rest":
      case "press":
      case "fold": {
        if (phase === "rest" && known === here && arrived === here) return;
        endPress();
        surfaceUp();
        if (!takeStill()) {
          jump(arrived);
          return;
        }
        phase = "collapse";
        if (s.calm && known !== null) startCalmMap(known);
        const length = s.calm ? CALM_IN * (1 - fold) : timing().collapse * (1 - fold);
        tween = { from: fold, to: 1, start: performance.now(), length: Math.max(60, length), done: afterCollapse };
        hidePage(true);
        break;
      }
      case "map":
        if (known !== null && known !== here) startTurn(known);
        else if (known === null) wait();
        break;
      case "collapse":
        break;
      case "turn":
        if (known !== null && known !== heading) startTurn(known);
        break;
      case "wait":
        if (known !== null && known !== here) startTurn(known);
        else if (known === here && arrived === here && !openTimer) startExpand();
        break;
      case "expand":
        // A newer page was asked for while the last one opened: fold it straight back
        phase = "collapse";
        foldStill = false;
        hidePage(true);
        tween = { from: fold, to: 1, start: performance.now(), length: 180, done: afterCollapse };
        break;
    }
    paintRoles();
    report();
    schedule();
  }

  /** Reduced motion: before the map fades in, lay it out around the current page with the route to `to` in it. */
  function startCalmMap(to: string) {
    const s = settings();
    const way = routeBetween(s.site, here, to);
    hold(layOut(s.site, here, way, s.max, posesTo));
    trail = way;
    trailDrawn = 1;
    heading = to === here ? null : to;
  }

  /* ---- opening and closing the map by hand ---- */

  function openMap(byKeyboard: boolean) {
    const s = settings();
    if (!s.interactive || !mounted) return;
    const closing = phase === "fold" && tween !== null && tween.to === 0;
    if (phase !== "rest" && phase !== "press" && !closing) return;
    endPress();
    surfaceUp();
    phase = "fold";
    focusChipOnOpen = byKeyboard;
    if (parts.page?.contains(document.activeElement)) focusWasInside = true;
    const length = (s.calm ? CALM_IN : FOLD_MS) * (1 - fold);
    tween = {
      from: fold,
      to: 1,
      start: performance.now(),
      length: Math.max(60, length),
      done: () => {
        phase = "map";
        hidePage(true);
        paintRoles();
        report();
        if (focusChipOnOpen) parts.chips.get(here)?.focus({ preventScroll: true });
        focusChipOnOpen = false;
      },
    };
    report();
    schedule();
  }

  function closeMap(focusButton = false) {
    if (phase !== "map" && !(phase === "fold" && tween?.to === 1) && phase !== "press") return;
    endPress();
    const s = settings();
    heading = null;
    trail = [];
    trailDrawn = 0;
    phase = "fold";
    hidePage(false);
    paintRoles();
    const length = (s.calm ? CALM_OUT : FOLD_MS) * fold;
    tween = {
      from: fold,
      to: 0,
      start: performance.now(),
      length: Math.max(60, length),
      done: () => {
        rest();
        if (focusButton) parts.button?.focus({ preventScroll: true });
      },
    };
    report();
    schedule();
  }

  /* ---- pointer ---- */

  function lockSelection() {
    if (selection) return;
    const style = document.documentElement.style as CSSStyleDeclaration & { webkitUserSelect?: string };
    selection = { plain: style.userSelect, webkit: style.webkitUserSelect ?? "" };
    style.userSelect = "none";
    style.webkitUserSelect = "none";
  }

  function unlockSelection() {
    if (!selection) return;
    const style = document.documentElement.style as CSSStyleDeclaration & { webkitUserSelect?: string };
    style.userSelect = selection.plain;
    style.webkitUserSelect = selection.webkit;
    selection = null;
  }

  function endPress() {
    press = null;
    unlockSelection();
    if (parts.shell) parts.shell.style.cursor = "";
  }

  function pointerDown(ev: PointerEvent) {
    const s = settings();
    if (!s.interactive || !mounted || !ev.isPrimary || ev.button !== 0 || phase !== "rest" || press) return;
    if (ev.pointerType === "touch" && !s.touchDrag && !s.tapToOpen) return;
    const target = ev.target as Element | null;
    if (!target || !parts.page?.contains(target) || target.closest(OWN_PRESS)) return;
    if (onText(ev.clientX, ev.clientY)) return;
    const f = measure();
    if (!f) return;
    press = {
      id: ev.pointerId,
      x: ev.clientX,
      y: ev.clientY,
      scale: f.scale,
      reach: Math.max(120, Math.min(f.W, f.band) * 0.42),
      moved: false,
      lastFold: 0,
      lastTime: ev.timeStamp,
      speed: 0,
    };
    lockSelection();
    if (ev.pointerType !== "touch") ev.preventDefault();
  }

  function pointerMove(ev: PointerEvent) {
    const s = settings();
    if (!s.interactive || !mounted) return;
    if (press && ev.pointerId === press.id) {
      const distance = Math.hypot(ev.clientX - press.x, ev.clientY - press.y) / press.scale;
      if (!press.moved) {
        if (distance < 7) return;
        if (ev.pointerType === "touch" && !s.touchDrag) return;
        press.moved = true;
        surfaceUp();
        phase = "press";
        report();
        if (parts.shell) parts.shell.style.cursor = "grabbing";
      }
      const next = clamp01(distance / press.reach);
      const dt = Math.max(1, ev.timeStamp - press.lastTime);
      press.speed = press.speed * 0.6 + ((next - press.lastFold) / dt) * 1000 * 0.4;
      press.lastFold = next;
      press.lastTime = ev.timeStamp;
      fold = next;
      schedule();
      return;
    }
    if (ev.pointerType === "touch" || phase !== "rest" || !s.peek) return;
    const f = measure();
    if (!f) return;
    const x = (ev.clientX - f.left) / f.scale;
    const y = (ev.clientY - f.clientTop) / f.scale;
    if (s.calm) {
      peekGoal.top = peekGoal.right = peekGoal.bottom = peekGoal.left = PEEK_CALM;
    } else {
      const lift = (gap: number) => {
        const near = 1 - clamp01(gap / PEEK_REACH);
        return PEEK_BASE + PEEK_GROW * near * near;
      };
      peekGoal.left = lift(x);
      peekGoal.right = lift(f.W - x);
      peekGoal.top = lift(y - f.top);
      peekGoal.bottom = lift(f.top + f.band - y);
    }
    const target = ev.target as Element | null;
    if (parts.shell) {
      const own = !target || !parts.page?.contains(target) || target.closest(OWN_PRESS) !== null || onText(ev.clientX, ev.clientY);
      parts.shell.style.cursor = own ? "" : "grab";
    }
    schedule();
  }

  function pointerLeave(ev: PointerEvent) {
    if (ev.pointerType === "touch") return;
    peekGoal.top = peekGoal.right = peekGoal.bottom = peekGoal.left = 0;
    if (!press && parts.shell) parts.shell.style.cursor = "";
    schedule();
  }

  function pointerUp(ev: PointerEvent) {
    const held = press;
    if (!held || ev.pointerId !== held.id) return;
    endPress();
    const s = settings();
    if (ev.type === "pointercancel") {
      if (held.moved) closeMap();
      return;
    }
    if (held.moved) {
      if (fold > 0.32 || held.speed > 1.6) openMap(false);
      else closeMap();
    } else if (s.tapToOpen) openMap(false);
  }

  function selectStart(ev: Event) {
    if (press) ev.preventDefault();
  }

  /* ---- the open map ---- */

  function pick(key: string) {
    const s = settings();
    if (phase !== "map") return;
    if (key === here) {
      closeMap();
      return;
    }
    if (!s.onNavigate) return;
    navigated = true;
    goal = key;
    focusWasInside = true;
    startTurn(key);
    s.onNavigate(key);
  }

  function hover(key: string | null) {
    if (phase !== "map") return;
    const s = settings();
    heading = key !== null && key !== here ? key : null;
    const next = heading !== null ? routeBetween(s.site, here, heading) : [];
    if (next.join("\n") !== trail.join("\n")) {
      trail = next;
      trailDrawn = 0;
      trailStart = performance.now();
    }
    paintRoles();
    schedule();
  }

  function keyOnMap(ev: KeyboardEvent) {
    if (phase !== "map") return;
    if (ev.key === "Escape") {
      ev.preventDefault();
      closeMap(true);
      return;
    }
    const ways: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const way = ways[ev.key];
    if (ev.key === "Home") {
      ev.preventDefault();
      parts.chips.get(here)?.focus();
      return;
    }
    if (!way) return;
    ev.preventDefault();
    const current = document.activeElement instanceof HTMLButtonElement ? document.activeElement : parts.chips.get(here);
    if (!current) return;
    const from = current.getBoundingClientRect();
    const fx = from.left + from.width / 2;
    const fy = from.top + from.height / 2;
    let best: HTMLButtonElement | null = null;
    let bestScore = Infinity;
    for (const chip of parts.chips.values()) {
      if (chip === current || chip.style.visibility === "hidden") continue;
      const box = chip.getBoundingClientRect();
      const dx = box.left + box.width / 2 - fx;
      const dy = box.top + box.height / 2 - fy;
      const ahead = dx * way[0] + dy * way[1];
      if (ahead <= 2) continue;
      const aside = Math.abs(dx * way[1] - dy * way[0]);
      const score = ahead + aside * 2;
      if (score < bestScore) {
        bestScore = score;
        best = chip;
      }
    }
    best?.focus();
  }

  return {
    mount(path: string) {
      here = path;
      arrived = path;
      mounted = true;
      restLayout();
      paintRoles();
      schedule();
    },
    /** New `path` from props (the old page is still rendered when this runs). */
    arrive(path: string) {
      const changed = path !== arrived;
      arrived = path;
      if (!mounted) {
        here = path;
        return;
      }
      if (!changed) return;
      if (quiet()) {
        jump(path);
        return;
      }
      goal = path;
      switch (phase) {
        case "rest":
        case "press":
        case "fold":
        case "expand":
          if (phase === "rest" && path === here) return;
          begin(path);
          return;
        case "map":
          navigated = true;
          if (path !== here) startTurn(path);
          return;
        case "collapse":
          return;
        case "turn":
          if (path !== heading) startTurn(path);
          return;
        case "wait":
          if (path !== here) startTurn(path);
          else if (!openTimer) startExpand();
          return;
      }
    },
    prepare(to?: string) {
      begin(to === undefined ? null : cleanPath(to));
    },
    popState() {
      if (!settings().capturePopState || typeof location === "undefined") return;
      const next = cleanPath(location.pathname);
      if (next === arrived) return;
      begin(settings().site.label.has(next) ? next : null);
    },
    /** Routes changed: lay the map out again if nothing is moving. */
    refresh() {
      if (!mounted) return;
      if (phase === "rest" || phase === "map") {
        restLayout();
        paintRoles();
        schedule();
      }
    },
    toggle(byKeyboard: boolean) {
      if (phase === "map") closeMap(byKeyboard);
      else openMap(byKeyboard);
    },
    closeMap,
    pick,
    hover,
    keyOnMap,
    pointerDown,
    pointerMove,
    pointerLeave,
    pointerUp,
    selectStart,
    redraw: schedule,
    hidden() {
      if (phase !== "rest" && phase !== "map") jump(arrived);
    },
    offScreen() {
      if (phase !== "rest" && phase !== "map") jump(arrived);
    },
    dispose() {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
      clearTimers();
      endPress();
      mounted = false;
    },
  };
}

type Engine = ReturnType<typeof createEngine>;

/* ------------------------------------------------------------------------------------------------------------------ */
/* Component                                                                                                          */
/* ------------------------------------------------------------------------------------------------------------------ */

function BranchIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <circle cx="8" cy="3" r="1.8" fill="currentColor" stroke="none" />
      <circle cx="3" cy="13" r="1.6" />
      <circle cx="8" cy="13" r="1.6" />
      <circle cx="13" cy="13" r="1.6" />
      <path d="M8 5v6.4M8 7.5C8 9 3 9 3 11.4M8 7.5c0 1.5 5 1.5 5 3.9" />
    </svg>
  );
}

const CHIP_CLASS = cn(
  "group absolute left-0 top-0 inline-flex select-none items-center gap-1 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium shadow-sm outline-none",
  "border-border bg-card text-card-foreground transition-[background-color,border-color,color,box-shadow,padding] duration-200 motion-reduce:transition-none",
  "hover:border-primary/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
  "data-[role=route]:border-primary data-[role=route]:text-primary",
  "data-[role=from]:border-dashed data-[role=from]:border-primary",
  "data-[role=target]:border-primary data-[role=target]:bg-primary data-[role=target]:text-primary-foreground",
  "data-[role=root]:border-foreground data-[role=root]:bg-foreground data-[role=root]:px-4 data-[role=root]:py-1.5 data-[role=root]:text-sm data-[role=root]:font-semibold data-[role=root]:text-background data-[role=root]:shadow-md",
  "data-[wait=true]:animate-pulse motion-reduce:data-[wait=true]:animate-none",
);

/**
 * Page transition through the site map. On a change of page the page folds into its own node on a radial map of the
 * site; the map then re-hangs itself around the destination — every node swings along an arc to its new place, the
 * destination moves to the middle — while the route between the two pages lights up and a marker travels along it;
 * the destination node finally unfolds into the new page. The tree is read from `routes`, laid out as a tidy tree and
 * bent into a circle; past `maxNodes` the far branches fold into counts.
 *
 * With `onNavigate` the map is also a way around the site: the page edge nearest the pointer lifts to show the map,
 * dragging the page (or tapping it) folds it into the map, hovering a node lights the route to it, clicking a node
 * goes there; the "Site map" button and the arrow keys are the keyboard path, Escape returns to the page.
 *
 * The folding page is a still copy (canvases as pictures, video and frames as empty boxes); the live page is hidden
 * from assistive tech and focus while it is folded, the wrapper is `aria-busy` during a change and the new page's name
 * is announced. Reduced motion: no folding and no moving nodes — the map fades in with the route marked and fades out
 * over the new page. Off screen or in a hidden tab the page changes at once.
 *
 * @example Next.js App Router — a client piece in the root layout (not template.tsx, which remounts per route)
 * ```tsx
 * "use client";
 * import { usePathname, useRouter } from "next/navigation";
 * const ROUTES = [{ path: "/", label: "Home" }, { path: "/docs", label: "Docs" }, { path: "/docs/install", label: "Install" }];
 * export function PageTransition({ children }: { children: React.ReactNode }) {
 *   const pathname = usePathname();
 *   const router = useRouter();
 *   return (
 *     <SitemapReroot routes={ROUTES} path={pathname} onNavigate={(path) => router.push(path)}>
 *       {children}
 *     </SitemapReroot>
 *   );
 * }
 * // app/layout.tsx: <SitemapRerootProvider><SiteHeader /><PageTransition>{children}</PageTransition></SitemapRerootProvider>
 * // SiteHeader: <SitemapRerootLink><Link href="/docs">Docs</Link></SitemapRerootLink>
 * ```
 */
export function SitemapReroot({
  routes,
  path,
  children,
  onNavigate,
  maxNodes,
  duration,
  peek = true,
  tapToOpen = true,
  touchDrag = true,
  control = true,
  controlLabel = "Site map",
  mapLabel = "Site map",
  mapHint = "Hover a page to see the way, click to go · Esc returns",
  hereLabel = "You are here",
  rootLabel = "Home",
  reducedMotion = "user",
  capturePopState = true,
  onComplete,
  controlClassName,
  className,
  ...rest
}: SitemapRerootProps) {
  const prefersCalm = React.useSyncExternalStore(listenCalm, readCalm, calmOnServer);
  const calm = reducedMotion === "always" || (reducedMotion === "user" && prefersCalm);
  const interactive = onNavigate !== undefined;
  const current = cleanPath(path);

  // The page on screen lags one layout pass behind `path`: the old page is copied before the new one renders
  const [painted, setPainted] = React.useState(current);
  const [left, setLeft] = React.useState<string | null>(null);
  const settled = painted === current;
  const held = React.useRef<React.ReactNode>(children);

  const site = React.useMemo(
    () => readSite(routes, rootLabel, left === null ? [painted, current] : [left, painted, current]),
    [routes, rootLabel, left, painted, current],
  );

  const settingsNow: Settings = {
    site,
    max: Math.round(Number.isFinite(maxNodes) ? Math.min(24, Math.max(3, maxNodes as number)) : 12),
    duration: Number.isFinite(duration) ? Math.min(4000, Math.max(800, duration as number)) : 1600,
    calm,
    interactive,
    peek: interactive && peek,
    tapToOpen: interactive && tapToOpen,
    touchDrag: interactive && touchDrag,
    hereLabel,
    capturePopState,
    onNavigate,
    onComplete,
  };
  const latest = React.useRef(settingsNow);
  const onScreen = React.useRef(true);
  const [state, setState] = React.useState({ open: false, busy: false });

  const [parts] = React.useState<Parts>(() => ({
    shell: null,
    page: null,
    map: null,
    still: null,
    edge: null,
    dot: null,
    status: null,
    button: null,
    chips: new Map(),
    links: new Map(),
    rings: [],
    trail: [],
  }));
  const [engine] = React.useState<Engine>(() =>
    createEngine({ parts, settings: () => latest.current, onScreen: () => onScreen.current, report: setState }),
  );

  useLayoutSafe(() => {
    latest.current = settingsNow;
    if (settled) held.current = children;
  });

  useLayoutSafe(() => {
    engine.refresh();
  }, [engine, site]);

  useLayoutSafe(() => {
    if (settled) return;
    engine.arrive(current);
    setLeft(painted);
    setPainted(current);
  }, [settled, current, painted, engine]);

  // Links and code reach the transition through its own slot, and through a provider's slot when there is one
  const shared = React.useContext(RerootContext);
  const [slot] = React.useState<HandleSlot>(() => ({ current: null }));
  React.useEffect(() => {
    const handle: RerootHandle = { prepare: (to) => engine.prepare(to) };
    const slots = shared ? [slot, shared] : [slot];
    for (const s of slots) s.current = handle;
    return () => {
      for (const s of slots) if (s.current === handle) s.current = null;
    };
  }, [engine, slot, shared]);

  React.useEffect(() => {
    const shell = parts.shell;
    if (!shell) return;
    engine.mount(cleanPath(path));
    parts.still?.setAttribute("inert", "");
    parts.map?.setAttribute("inert", "");
    const onShell = (ev: PointerEvent) => {
      if (ev.type === "pointerdown") engine.pointerDown(ev);
      else if (ev.type === "pointermove") engine.pointerMove(ev);
      else engine.pointerLeave(ev);
    };
    const onRelease = (ev: PointerEvent) => engine.pointerUp(ev);
    const onPop = () => engine.popState();
    const onVisibility = () => {
      if (document.visibilityState === "hidden") engine.hidden();
    };
    const onScroll = () => engine.redraw();
    shell.addEventListener("pointerdown", onShell);
    shell.addEventListener("pointermove", onShell);
    shell.addEventListener("pointerleave", onShell);
    window.addEventListener("pointerup", onRelease, true);
    window.addEventListener("pointercancel", onRelease, true);
    // Capture phase: runs before a router reacts to the same event
    window.addEventListener("popstate", onPop, true);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("selectstart", engine.selectStart);
    const sight =
      typeof IntersectionObserver === "function"
        ? new IntersectionObserver((entries) => {
            onScreen.current = entries.some((entry) => entry.isIntersecting);
            if (!onScreen.current) engine.offScreen();
          })
        : null;
    sight?.observe(shell);
    const size = typeof ResizeObserver === "function" ? new ResizeObserver(() => engine.redraw()) : null;
    size?.observe(shell);
    return () => {
      sight?.disconnect();
      size?.disconnect();
      shell.removeEventListener("pointerdown", onShell);
      shell.removeEventListener("pointermove", onShell);
      shell.removeEventListener("pointerleave", onShell);
      window.removeEventListener("pointerup", onRelease, true);
      window.removeEventListener("pointercancel", onRelease, true);
      window.removeEventListener("popstate", onPop, true);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("selectstart", engine.selectStart);
      engine.dispose();
    };
    // Mount once per engine; later paths arrive through engine.arrive
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine, parts]);

  const mapId = React.useId();
  const scope = mapId.replace(/[^a-zA-Z0-9_-]/g, "");
  // Sideways drags on the page belong to the fold on touch screens; vertical swipes keep scrolling
  const touchRule = interactive && touchDrag ? `[data-sitemap-page="${scope}"]{touch-action:pan-y pinch-zoom}` : "";

  return (
    <RerootContext.Provider value={slot}>
      {touchRule ? <style>{touchRule}</style> : null}
      <div
        {...rest}
        ref={(node) => {
          parts.shell = node;
        }}
        aria-busy={state.busy || undefined}
        className={cn("relative isolate", className)}
      >
        <div
          id={mapId}
          ref={(node) => {
            parts.map = node;
          }}
          data-state="closed"
          onKeyDown={(ev) => engine.keyOnMap(ev.nativeEvent)}
          onClick={(ev) => {
            if (!(ev.target as Element).closest("[data-sitemap-chip]")) engine.closeMap();
          }}
          className="group/map pointer-events-none absolute inset-x-0 top-0 z-[1] h-0 select-none overflow-hidden bg-background text-foreground"
          style={{ visibility: "hidden" }}
        >
          <span
            aria-hidden="true"
            className="absolute inset-0 text-foreground/[0.07]"
            style={{ backgroundImage: "radial-gradient(currentColor 1px, transparent 1.5px)", backgroundSize: "22px 22px" }}
          />
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible">
            <g className="text-border" fill="none" stroke="currentColor">
              {Array.from({ length: RING_SLOTS }, (_, i) => (
                <ellipse
                  key={`ring-${i}`}
                  ref={(node) => {
                    parts.rings[i] = node;
                  }}
                  strokeWidth="1"
                  strokeDasharray="2 6"
                  style={{ opacity: 0 }}
                />
              ))}
            </g>
            <g className="text-muted-foreground/45" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              {site.keys
                .filter((key) => key !== "/")
                .map((key) => (
                  <path
                    key={key}
                    ref={(node) => {
                      if (node) parts.links.set(key, node);
                      else parts.links.delete(key);
                    }}
                    style={{ opacity: 0 }}
                  />
                ))}
            </g>
            <g className="text-primary" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
              {Array.from({ length: TRAIL_SLOTS }, (_, i) => (
                <path
                  key={`trail-${i}`}
                  ref={(node) => {
                    parts.trail[i] = node;
                  }}
                  pathLength={1}
                  strokeDasharray="1 1"
                  style={{ opacity: 0 }}
                />
              ))}
            </g>
            <circle
              ref={(node) => {
                parts.dot = node;
              }}
              r="5.5"
              className="fill-primary text-background"
              stroke="currentColor"
              strokeWidth="2.5"
              style={{ opacity: 0 }}
            />
          </svg>
          <nav aria-label={mapLabel}>
            <ul role="list" className="m-0 list-none p-0">
              {site.keys.map((key) => (
                <li key={key} className="contents">
                  <button
                    type="button"
                    data-sitemap-chip={key}
                    data-role="plain"
                    ref={(node) => {
                      if (node) parts.chips.set(key, node);
                      else parts.chips.delete(key);
                    }}
                    onClick={() => engine.pick(key)}
                    onPointerEnter={(ev) => {
                      if (ev.pointerType !== "touch") engine.hover(key);
                    }}
                    onPointerLeave={() => engine.hover(null)}
                    onFocus={() => engine.hover(key)}
                    onBlur={() => engine.hover(null)}
                    className={CHIP_CLASS}
                    style={{ opacity: 0, visibility: "hidden" }}
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-5 left-1/2 hidden -translate-x-1/2 whitespace-nowrap text-[10px] font-semibold uppercase tracking-widest text-primary group-data-[role=root]:block"
                    >
                      {hereLabel}
                    </span>
                    <span className="block max-w-[11rem] truncate">{site.label.get(key)}</span>
                    <span data-more="" hidden className="rounded-full bg-muted px-1.5 text-[10px] font-semibold text-muted-foreground" />
                  </button>
                </li>
              ))}
            </ul>
          </nav>
          {mapHint ? (
            <p className="pointer-events-none absolute left-4 top-3 m-0 max-w-[60%] text-xs text-muted-foreground opacity-0 transition-opacity duration-200 group-data-[state=open]/map:opacity-100 motion-reduce:transition-none">
              {mapHint}
            </p>
          ) : null}
        </div>

        <div
          ref={(node) => {
            parts.page = node;
          }}
          data-sitemap-page={scope}
          tabIndex={-1}
          className="relative z-[2] outline-none"
        >
          {settled ? children : held.current}
        </div>

        <div
          aria-hidden="true"
          ref={(node) => {
            parts.still = node;
          }}
          className="pointer-events-none absolute inset-x-0 top-0 z-[3] h-0 select-none overflow-hidden"
        />

        <div
          aria-hidden="true"
          ref={(node) => {
            parts.edge = node;
          }}
          className="pointer-events-none absolute left-0 top-0 z-[4] border-2 border-primary/50 ring-4 ring-background/40"
          style={{ opacity: 0, width: 0, height: 0 }}
        />

        {interactive && control ? (
          <div className="pointer-events-none sticky bottom-0 z-[6] h-0">
            <button
              type="button"
              ref={(node) => {
                parts.button = node;
              }}
              aria-expanded={state.open}
              aria-controls={mapId}
              onClick={(ev) => engine.toggle(ev.detail === 0)}
              className={cn(
                "pointer-events-auto absolute bottom-3 right-3 inline-flex select-none items-center gap-2 rounded-full border border-border bg-background py-1.5 pl-2 pr-3.5 text-xs font-semibold text-foreground shadow-md transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
                "aria-expanded:border-foreground aria-expanded:bg-foreground aria-expanded:text-background aria-expanded:hover:bg-foreground/90",
                controlClassName,
              )}
            >
              <span className="grid size-6 place-items-center rounded-full bg-muted text-foreground">
                <BranchIcon />
              </span>
              {controlLabel}
            </button>
          </div>
        ) : null}

        <p
          ref={(node) => {
            parts.status = node;
          }}
          aria-live="polite"
          className="sr-only"
        />
      </div>
    </RerootContext.Provider>
  );
}

export default SitemapReroot;

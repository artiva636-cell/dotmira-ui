"use client";
/**
 * Hanging Mobile Hero (Dotmira catalog)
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
export type MobileSculptureHeroAction = {
  /** Visible text of the link. */
  label: string;
  /** Link target. */
  href: string;
};

export type MobileSculptureHeroProps = {
  /** Small line above the headline. Default: "Product · Design · Balance". */
  eyebrow?: string;
  /** Main headline under the mobile. Default: "Every part in balance". */
  heading?: string;
  /** Short line under the headline; empty to hide. */
  subheading?: string;
  /**
   * Short product advantages, one per plate of the mobile (up to three; on phones the mobile has two tiers and shows the
   * first two, the third stays in the page for screen readers). Default: three short phrases.
   */
  features?: string[];
  /** The main action: the lowest plate of the mobile is this link. Default: { label: "Get started", href: "#" }. */
  primaryAction?: MobileSculptureHeroAction;
  /** Outlined second action under the headline; null to hide. Default: { label: "See how it works", href: "#" }. */
  secondaryAction?: MobileSculptureHeroAction | null;
  /**
   * When true, the mobile turns and sways by itself: the wires rotate on their threads, the beams rock and every plate
   * turns edge-on and back, lingering face-on so the text can be read. With "reduce motion" switched on in the system the
   * mobile hangs still and balanced. Default: true.
   */
  autoplay?: boolean;
  /**
   * Let the visitor play with the mobile: a moving pointer or finger blows a breeze on the plates near it, a click or tap
   * on a plate pushes it, a plate can be dragged and let go to swing, a click on empty air sends a puff; hovering or
   * focusing the button plate steadies the whole mobile. Keyboard: arrow keys and Enter on the focused mobile, and the
   * buttons under the headline. Default: true.
   */
  interactive?: boolean;
  /** Colours of the two small discs at the wire tips (any CSS colour). Default: the theme's --chart-1 and --chart-2. */
  discColors?: [string, string];
  /** Short note under the headline when interactive; empty to hide. */
  hint?: string;
  /** Text of the button that blows a gust across the mobile. Default: "Blow". */
  blowLabel?: string;
  /** Text of the toggle that steadies the mobile and turns every plate to face the viewer. Default: "Hold still". */
  holdLabel?: string;
  /** Accessible name of the mobile (it takes keyboard focus when interactive). Default: "Hanging mobile". */
  mobileLabel?: string;
  /** Keyboard help, read by screen readers when the mobile gets focus. */
  keysLabel?: string;
  /** Accessible name of the list of plates. Default: "Highlights". */
  featuresLabel?: string;
  /** Accessible name of the buttons under the headline. Default: "Mobile controls". */
  controlsLabel?: string;
  /** Extra classes for the outer section. */
  className?: string;
};

type Disc = { r: number; c: 0 | 1 };
type Node = {
  beam: boolean;
  parent: number;
  side: -1 | 0 | 1;
  depth: number;
  /** Length of the thread the node hangs from, px. */
  S: number;
  S0: number;
  // beam
  len: number;
  kL: number;
  lL: number;
  lR: number;
  left: number;
  right: number;
  tipL: Disc | null;
  tipR: Disc | null;
  rest: number;
  amp: number;
  per: number;
  ph: number;
  // plate
  el: HTMLElement | null;
  w: number;
  h: number;
  spinPer: number;
  spinPh: number;
  mass: number;
  // state: yaw on the thread (relative to the parent), seesaw tilt (beams), swing of the thread (px)
  psi: number;
  psiV: number;
  tilt: number;
  tiltV: number;
  sx: number;
  sxV: number;
  sz: number;
  szV: number;
  // solved geometry: absolute yaw, hang point, wire ends
  Y: number;
  hx: number;
  hy: number;
  hz: number;
  lx: number;
  ly: number;
  lz: number;
  rx: number;
  ry: number;
  rz: number;
  // style cache
  cT: string;
  cZ: string;
  cE: string;
};
type Tree = { nodes: Node[]; leaves: number[]; hookX: number; W: number; H: number; narrow: boolean; discs: number };
type Api = { gust: (dir: number) => void; rock: (dir: number) => void; pushNext: () => void; kick: () => void };

const DEFAULT_FEATURES = ["Light to set up", "Steady at any scale", "Moves with your team"];
const DEFAULT_PRIMARY: MobileSculptureHeroAction = { label: "Get started", href: "#" };
const DEFAULT_SECONDARY: MobileSculptureHeroAction = { label: "See how it works", href: "#" };

/* Plates are cut like sheet metal: each one a little different. */
const SHAPES = [
  "58% 42% 47% 53% / 55% 46% 54% 45%",
  "44% 56% 60% 40% / 48% 58% 42% 52%",
  "52% 48% 38% 62% / 60% 44% 56% 40%",
];

/*
 * The mobile is a chain of balanced wires: every wire carries a plate at one end and the rest of the mobile (or the last
 * plate, the button) at the other; the pivot sits where the masses balance. Lengths are fractions of the stage width;
 * per tier: rest yaw, how far it turns by itself, its period and phase.
 */
const WIDE = {
  maxFeatures: 3,
  len: [0.56, 0.33, 0.25],
  rest: [0.04, 0.42, -0.36],
  amp: [0.3, 0.5, 0.65],
  per: [29, 19, 13.5],
  ph: [0.6, 2.2, 4.1],
  hang: [22, 40, 94],
  plateString: [40, 24, 34],
  ctaString: 40,
  disc: [17, 13],
  designH: 280,
};
const NARROW = {
  maxFeatures: 2,
  len: [0.52, 0.44],
  rest: [0.04, -0.3],
  amp: [0.26, 0.48],
  per: [26, 16],
  ph: [0.6, 2.2],
  hang: [18, 32],
  plateString: [14, 40, 40],
  ctaString: 104,
  disc: [12, 10],
  designH: 250,
};
/* Plates turn half a revolution in `per` seconds and linger face-on (both faces carry the text). */
const SPIN = [
  { per: 15, ph: 0.22 },
  { per: 12.5, ph: Math.PI - 0.3 },
  { per: 17.5, ph: -0.26 },
];
const CTA_SPIN = { per: 34, ph: 0.12 }; // the button turns slowest: it faces the viewer most of the time
const DWELL = 0.8;

const TAU = Math.PI * 2;
const FOV = 1700; // camera distance, px: plates nearer the viewer grow a little
const CY = 0.42; // vanishing point height, fraction of the stage
const WALL = 520; // the wall behind the mobile, px: shadows fall further from nearer parts
const K_YAW = 1.4;
const C_YAW = 0.5;
const K_SPIN = 3;
const C_SPIN = 1.1;
const K_TILT = 5;
const C_TILT = 0.7;
const K_SWING = 5.5;
const C_SWING = 0.6;
const DRAG_PX = 6;
const SEPARATION_GAP = 12; // plates closer than this on screen push apart, px
const SEPARATION_K = 18;
const YAW_LIMIT = 0.85; // a wire turns by itself no further than this from facing the viewer (rad), so it never goes edge-on
const PULL = 30;

const STYLES = `
.msc-root{--msc-shadow:rgba(0,0,0,.13)}
.dark .msc-root,[data-theme="dark"] .msc-root,[data-mode="dark"] .msc-root,.msc-root.dark{--msc-shadow:rgba(0,0,0,.5)}
.msc-wall{background-image:radial-gradient(ellipse 72% 60% at 50% 20%,color-mix(in oklab,currentColor 5%,transparent),transparent 72%)}
.msc-list{list-style:none;margin:0;padding:0}
.msc-root:not([data-msc-live]) .msc-list{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:center;gap:14px;padding-top:48px}
.msc-plate{position:relative;transform-style:preserve-3d;-webkit-transform-style:preserve-3d}
.msc-root[data-msc-live] .msc-plate{position:absolute;left:0;top:0;transform-origin:50% 0;will-change:transform}
.msc-root[data-msc-live] .msc-plate[data-msc-off]{width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;transform:none;opacity:0;pointer-events:none}
.msc-face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.msc-back{transform:rotateY(180deg)}
.msc-edge{position:absolute;top:12%;bottom:12%;left:50%;width:3px;margin-left:-1.5px;border-radius:2px;transform:rotateY(90deg);opacity:var(--msc-eo,0)}
.msc-root[data-msc-int="1"] .msc-feat{cursor:grab;touch-action:none}
.msc-root[data-msc-drag="1"],.msc-root[data-msc-drag="1"] *{cursor:grabbing!important}
.msc-gust{opacity:0;will-change:transform,opacity}
`;

/*
 * Theme tokens come in two formats: whole colours (Tailwind CSS v4 shadcn themes, --chart-1: oklch(…)) and bare HSL
 * numbers (Tailwind CSS v3 themes, --chart-1: 12 76% 61%). The format is checked once after mount.
 */
const HSL_TRIPLET = /^-?[\d.]+(?:deg|rad|grad|turn)?(?:\s+|\s*,\s*)-?[\d.]+%(?:\s+|\s*,\s*)-?[\d.]+%/;
const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const wrapHalf = (a: number) => a - Math.PI * Math.round(a / Math.PI);
const f1 = (v: number) => v.toFixed(1);
const pick = (arr: number[], k: number, count: number) =>
  k === count - 1 ? arr[arr.length - 1] : arr[Math.min(k, arr.length - 1)];
const discMass = (d: Disc | null) => (d ? (Math.PI * d.r * d.r * 3) / 1000 : 0);

const isControl = (target: EventTarget | null) =>
  target instanceof Element && !!target.closest("a,button,input,select,textarea,label,[role=button]");

function blankNode(): Node {
  return {
    beam: false,
    parent: -1,
    side: 0,
    depth: 0,
    S: 0,
    S0: 0,
    len: 0,
    kL: 0.5,
    lL: 0,
    lR: 0,
    left: -1,
    right: -1,
    tipL: null,
    tipR: null,
    rest: 0,
    amp: 0,
    per: 10,
    ph: 0,
    el: null,
    w: 0,
    h: 0,
    spinPer: 15,
    spinPh: 0,
    mass: 1,
    psi: 0,
    psiV: 0,
    tilt: 0,
    tiltV: 0,
    sx: 0,
    sxV: 0,
    sz: 0,
    szV: 0,
    Y: 0,
    hx: 0,
    hy: 0,
    hz: 0,
    lx: 0,
    ly: 0,
    lz: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    cT: "",
    cZ: "",
    cE: "",
  };
}

/** Wire positions from the current state: every node hangs from its parent's wire end (the top one from the hook). */
function solve(tr: Tree) {
  const { nodes, hookX } = tr;
  for (let i = 0; i < nodes.length; i += 1) {
    const nd = nodes[i];
    let ax = hookX;
    let ay = 4;
    let az = 0;
    let pY = 0;
    if (nd.parent >= 0) {
      const p = nodes[nd.parent];
      if (nd.side < 0) {
        ax = p.lx;
        ay = p.ly;
        az = p.lz;
      } else {
        ax = p.rx;
        ay = p.ry;
        az = p.rz;
      }
      pY = p.Y;
    }
    const S = nd.S;
    const drop = Math.sqrt(Math.max(S * S * 0.16, S * S - nd.sx * nd.sx - nd.sz * nd.sz));
    nd.hx = ax + nd.sx;
    nd.hy = ay + drop;
    nd.hz = az + nd.sz;
    nd.Y = pY + nd.psi;
    if (nd.beam) {
      const c = Math.cos(nd.Y);
      const s = Math.sin(nd.Y);
      const cb = Math.cos(nd.tilt);
      const sb = Math.sin(nd.tilt);
      nd.lx = nd.hx - nd.lL * cb * c;
      nd.ly = nd.hy + nd.lL * sb;
      nd.lz = nd.hz - nd.lL * cb * s;
      nd.rx = nd.hx + nd.lR * cb * c;
      nd.ry = nd.hy - nd.lR * sb;
      nd.rz = nd.hz + nd.lR * cb * s;
    }
  }
}

/** Ambient yaw of a wire on its thread at loop time tau (off = 1: at rest). */
function beamTarget(nd: Node, tau: number, off: number) {
  const a = (1 - off) * nd.amp;
  return nd.rest + a * (0.75 * Math.sin((TAU * tau) / nd.per + nd.ph) + 0.25 * Math.sin((TAU * tau) / (nd.per * 0.53) + 2 * nd.ph));
}

/** Ambient absolute yaw of a plate: half a turn per spinPer seconds, slow face-on and quick edge-on. */
function plateTarget(nd: Node, tau: number) {
  const phase = (Math.PI * tau) / nd.spinPer + nd.spinPh;
  return phase - (DWELL / 2) * Math.sin(2 * phase);
}

/** Sets the mobile to its ambient pose at time tau (no velocities). */
function seed(tr: Tree, tau: number, off: number) {
  for (const nd of tr.nodes) {
    const pY = nd.parent >= 0 ? tr.nodes[nd.parent].Y : 0;
    if (nd.beam) nd.psi = clamp(pY + beamTarget(nd, tau, off), -YAW_LIMIT, YAW_LIMIT) - pY;
    else nd.psi = off >= 1 ? -pY : plateTarget(nd, tau) - pY;
    nd.Y = pY + nd.psi;
    nd.psiV = nd.tiltV = nd.sxV = nd.szV = 0;
    nd.tilt = nd.sx = nd.sz = 0;
  }
}

/** Builds the mobile for the stage size: three tiers on wide stages, two on phones; balanced and fitted to the stage. */
function buildTree(plates: HTMLElement[], cta: HTMLElement, W: number, H: number): Tree {
  const narrow = W < 600;
  const P = narrow ? NARROW : WIDE;
  const feats = plates.slice(0, P.maxFeatures);
  const els = [...feats, cta];
  const n = els.length;
  const count = Math.max(1, n - 1);
  const vy = clamp(H / P.designH, 0.7, 1.3);
  const nodes: Node[] = [];
  const leaves: number[] = [];
  let discs = 0;

  const leaf = (k: number, parent: number, side: -1 | 1) => {
    const id = nodes.length;
    const el = els[k];
    const isCta = k === n - 1;
    const nd = blankNode();
    nd.parent = parent;
    nd.side = side;
    nd.depth = k;
    nd.el = el;
    nd.w = el.offsetWidth || 120;
    nd.h = el.offsetHeight || 60;
    nd.S = nd.S0 = (isCta ? P.ctaString : P.plateString[Math.min(k, P.plateString.length - 1)]) * vy;
    const sp = isCta ? CTA_SPIN : SPIN[k % SPIN.length];
    nd.spinPer = sp.per;
    nd.spinPh = sp.ph;
    nd.ph = 0.7 + k * 1.9;
    nd.mass = (nd.w * nd.h) / 1000;
    nodes.push(nd);
    leaves.push(id);
    return id;
  };
  const beam = (k: number, parent: number, side: -1 | 0 | 1): number => {
    const id = nodes.length;
    const nd = blankNode();
    nd.beam = true;
    nd.parent = parent;
    nd.side = side;
    nd.depth = k;
    nd.len = pick(P.len, k, count) * W;
    nd.rest = pick(P.rest, k, count);
    nd.amp = pick(P.amp, k, count);
    nd.per = pick(P.per, k, count);
    nd.ph = pick(P.ph, k, count);
    nd.S = nd.S0 = (k === 0 ? P.hang[0] : pick(P.hang, k, count)) * vy;
    nodes.push(nd);
    if (n === 1) {
      nd.tipL = { r: P.disc[0], c: 0 };
      discs += 1;
      nd.right = leaf(0, id, 1);
    } else if (k === count - 1) {
      nd.left = leaf(k, id, -1);
      nd.right = leaf(k + 1, id, 1);
    } else {
      const disc: Disc = { r: P.disc[k % 2], c: (k % 2) as 0 | 1 };
      discs += 1;
      if (k % 2 === 0) {
        nd.left = leaf(k, id, -1);
        nd.right = beam(k + 1, id, 1);
        nd.tipR = disc;
      } else {
        nd.right = leaf(k, id, 1);
        nd.left = beam(k + 1, id, -1);
        nd.tipL = disc;
      }
    }
    return id;
  };
  beam(0, -1, 0);

  // Balance: the pivot of every wire sits where the masses hanging from both ends balance.
  const massOf = (i: number): number => {
    const nd = nodes[i];
    if (!nd.beam) return nd.mass;
    const mL = (nd.left >= 0 ? massOf(nd.left) : 0) + discMass(nd.tipL);
    const mR = (nd.right >= 0 ? massOf(nd.right) : 0) + discMass(nd.tipR);
    const sum = Math.max(1e-3, mL + mR);
    nd.kL = mR / sum;
    nd.mass = sum + nd.len * 0.004;
    return nd.mass;
  };
  massOf(0);

  const tr: Tree = { nodes, leaves, hookX: W / 2, W, H, narrow, discs };
  const setLengths = (f: number) => {
    for (const nd of nodes) {
      if (!nd.beam) continue;
      nd.lL = nd.len * f * nd.kL;
      nd.lR = nd.len * f * (1 - nd.kL);
    }
  };
  const bounds = () => {
    seed(tr, 0, 1);
    for (const nd of nodes) if (nd.beam) nd.psi = nd.rest;
    for (const nd of nodes) {
      if (!nd.beam) nd.psi = -(nd.parent >= 0 ? nodes[nd.parent].Y : 0);
      nd.Y = (nd.parent >= 0 ? nodes[nd.parent].Y : 0) + nd.psi;
    }
    solve(tr);
    let minX = Infinity;
    let maxX = -Infinity;
    let maxY = 0;
    for (const i of leaves) {
      const nd = nodes[i];
      const s = FOV / (FOV + nd.hz);
      const x = W / 2 + (nd.hx - W / 2) * s;
      const half = (nd.w * s) / 2;
      minX = Math.min(minX, x - half);
      maxX = Math.max(maxX, x + half);
      maxY = Math.max(maxY, H * CY + (nd.hy + nd.h - H * CY) * s);
    }
    return { minX, maxX, maxY };
  };

  // Fit the width (wire lengths) and the height (thread lengths), then centre the mobile under its hook.
  let f = 1;
  setLengths(f);
  for (let k = 0; k < 6; k += 1) {
    const b = bounds();
    const width = b.maxX - b.minX;
    if (width <= W * 0.94) break;
    f *= clamp((W * 0.94) / width, 0.6, 0.99);
    setLengths(f);
  }
  for (let k = 0; k < 3; k += 1) {
    const b = bounds();
    if (b.maxY <= H - 8) break;
    const g = clamp((H - 8) / b.maxY, 0.5, 0.99);
    for (const nd of nodes) nd.S = nd.S0 = nd.S * g;
  }
  const b = bounds();
  tr.hookX = clamp(W / 2 + (W / 2 - (b.minX + b.maxX) / 2), W * 0.2, W * 0.8);
  return tr;
}

/**
 * First screen with a hanging kinetic mobile above the headline: thin balanced wires with plates at their ends — short
 * product advantages and, lowest, the main button. Every wire hangs where the masses balance, so the mobile looks
 * lopsided and right. It turns on its threads by itself, the beams rock, the plates sway and turn edge-on — a thin
 * line — and open again, lingering face-on (both faces carry the text). Damped springs per tier drive the motion;
 * soft shadows fall on the wall behind, further from the parts nearer the viewer.
 *
 * The visitor plays with it (`interactive`): the pointer or a finger blows a breeze on the plates near it, a click or
 * tap on a plate pushes it (it spins and the wire above it turns), a plate can be pulled and let go to swing, a click
 * on empty air sends a puff; hovering or focusing the button plate steadies the whole mobile and turns the button to
 * face the viewer. Keyboard: arrow keys blow and rock, Enter or Space pushes the next plate; "Blow" and "Hold still"
 * under the headline do the same. The headline, text and links are real markup; with "reduce motion" the mobile hangs
 * still and only nudges softly when touched. The motion pauses off screen and in a hidden tab.
 */
export function MobileSculptureHero({
  eyebrow = "Product · Design · Balance",
  heading = "Every part in balance",
  subheading = "Each feature carries its own weight, so the whole product stays light, steady and always in motion.",
  features = DEFAULT_FEATURES,
  primaryAction = DEFAULT_PRIMARY,
  secondaryAction = DEFAULT_SECONDARY,
  autoplay = true,
  interactive = true,
  discColors,
  hint = "Move to blow · tap or drag a plate · hover the button to steady it",
  blowLabel = "Blow",
  holdLabel = "Hold still",
  mobileLabel = "Hanging mobile",
  keysLabel = "Arrow keys blow on the mobile and rock it; Enter or Space pushes the next plate.",
  featuresLabel = "Highlights",
  controlsLabel = "Mobile controls",
  className,
}: MobileSculptureHeroProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const headingId = `msc-heading-${uid}`;
  const keysId = `msc-keys-${uid}`;
  const blurId = `msc-blur-${uid}`;

  const rootRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const plateRefs = React.useRef<Array<HTMLLIElement | null>>([]);
  const ctaRef = React.useRef<HTMLLIElement>(null);
  const wiresRef = React.useRef<SVGPathElement>(null);
  const threadsRef = React.useRef<SVGPathElement>(null);
  const shadowRef = React.useRef<SVGPathElement>(null);
  const discRefs = React.useRef<Array<SVGEllipseElement | null>>([]);
  const discShadowRefs = React.useRef<Array<SVGEllipseElement | null>>([]);
  const plateShadowRefs = React.useRef<Array<SVGRectElement | null>>([]);
  const gustRef = React.useRef<SVGSVGElement>(null);
  const apiRef = React.useRef<Api | null>(null);
  const holdRef = React.useRef(false);
  const ctaHoverRef = React.useRef(false);
  const ctaFocusRef = React.useRef(false);

  const [hold, setHold] = React.useState(false);
  const [hsl, setHsl] = React.useState(false);

  const list = React.useMemo(() => features.filter((f) => f && f.trim()).slice(0, 3), [features]);
  const listKey = list.join("\u0001");

  const rootStyle = React.useMemo(
    () =>
      ({
        "--msc-d1": discColors?.[0] ?? (hsl ? "hsl(var(--chart-1, 8 78% 54%))" : "var(--chart-1, #d8442f)"),
        "--msc-d2": discColors?.[1] ?? (hsl ? "hsl(var(--chart-2, 210 70% 48%))" : "var(--chart-2, #2f6fd8)"),
      }) as React.CSSProperties,
    [hsl, discColors],
  );

  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    setHsl(HSL_TRIPLET.test(getComputedStyle(root).getPropertyValue("--foreground").trim()));
  }, []);

  useIsomorphicLayoutEffect(() => {
    holdRef.current = hold;
    apiRef.current?.kick();
  }, [hold]);

  // The mobile: one clock for the ambient motion, springs per tier, the visitor's breeze, pushes and pulls on top.
  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    const ctaEl = ctaRef.current;
    if (!root || !stage || !ctaEl) return;
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = reduceQuery.matches;

    let tree: Tree | null = null;
    let tau = 0;
    let calm = holdRef.current ? 1 : 0;
    let raf = 0;
    let last = 0;
    let onScreen = true;
    let pageVisible = !document.hidden;
    let settled = false;
    let nextPush = 0;
    const pointer = { x: 0, y: 0, inside: false, t: 0, wx: 0, wy: 0 };
    let press: { id: number; leaf: number; sx: number; sy: number; moved: boolean; mouse: boolean; ox: number; oy: number } | null =
      null;
    const gustCache = { t: "", o: "" };

    const featureEls = () =>
      plateRefs.current.slice(0, list.length).filter((el): el is HTMLLIElement => !!el);

    const ambientOff = () => Math.max(calm, reduced || !autoplay ? 1 : 0);
    const calmTarget = () => (holdRef.current || ctaHoverRef.current || ctaFocusRef.current ? 1 : 0);

    const proj = (tr: Tree, x: number, y: number, z: number) => {
      const s = FOV / (FOV + z);
      const cy = tr.H * CY;
      return { x: tr.W / 2 + (x - tr.W / 2) * s, y: cy + (y - cy) * s, s };
    };
    const plateCentre = (tr: Tree, nd: Node) => proj(tr, nd.hx, nd.hy + nd.h / 2, nd.hz);

    const rebuild = () => {
      const W = stage.offsetWidth;
      const H = stage.offsetHeight;
      if (!W || !H) return;
      const els = featureEls();
      const old = tree;
      tree = buildTree(els, ctaEl, W, H);
      const used = new Set(tree.leaves.map((i) => tree?.nodes[i].el));
      els.forEach((el) => {
        if (used.has(el)) delete el.dataset.mscOff;
        else {
          el.dataset.mscOff = "1";
          el.style.transform = "";
          el.style.zIndex = "";
        }
      });
      seed(tree, tau, ambientOff());
      if (old) settled = false;
      solve(tree);
      draw();
      root.dataset.mscLive = "1";
    };

    /** A push at a plate: it swings and spins, and every wire above it turns and rocks with the lever it has. */
    const impulseAt = (li: number, off: number, Jx: number, Jy: number, Jz: number, twist: number) => {
      const tr = tree;
      if (!tr) return;
      const g = reduced ? 0.35 : 1;
      const L = tr.nodes[li];
      L.sxV += Jx * g;
      L.szV += Jz * 0.8 * g;
      L.psiV += clamp(off, -1.5, 1.5) * Jz * twist * g * (reduced ? 0.4 : 1);
      let b = L.parent;
      while (b >= 0) {
        const B = tr.nodes[b];
        const ax = L.hx - B.hx;
        const az = L.hz - B.hz;
        const L2 = Math.max(400, B.len * B.len);
        const along = ax * Math.cos(B.Y) + az * Math.sin(B.Y);
        B.psiV += ((az * Jx - ax * Jz) * 4 * g) / L2;
        B.tiltV += (-along * Jy * 4 * g) / L2;
        const share = L.mass / Math.max(1e-3, B.mass);
        B.sxV += Jx * 0.3 * share * g;
        B.szV += Jz * 0.25 * share * g;
        b = B.parent;
      }
      settled = false;
    };

    const step = (dt: number) => {
      const tr = tree;
      if (!tr) return;
      const off = ambientOff();
      const damp = 1 + 3 * calm + (reduced ? 2.5 : 0);
      const spinDamp = 1 + 1.2 * calm + (reduced ? 0.8 : 0);
      if (autoplay && !reduced) tau += dt * (1 - 0.85 * calm);
      solve(tr);

      // The breeze: pointer velocity near a plate pushes it sideways and into the wall, and turns the wires above.
      const speed = Math.hypot(pointer.wx, pointer.wy);
      if (interactive && pointer.inside && speed > 4 && (!press || !press.moved || press.leaf < 0)) {
        const sigma = 150 * clamp(tr.W / 960, 0.6, 1.2);
        for (const i of tr.leaves) {
          const L = tr.nodes[i];
          const c = plateCentre(tr, L);
          const d2 = (pointer.x - c.x) ** 2 + (pointer.y - c.y) ** 2;
          const k = 0.25 * (Math.exp(-d2 / (2 * sigma * sigma)) + 0.1) * dt;
          const offN = (pointer.x - c.x) / Math.max(10, (L.w * c.s) / 2);
          impulseAt(i, offN, pointer.wx * k, pointer.wy * k, speed * 1.2 * k, 0.035);
        }
      }

      // A pulled plate follows the pointer on its thread; the wires above tilt and turn to let it.
      if (press && press.moved && press.leaf >= 0) {
        const L = tr.nodes[press.leaf];
        const p = proj(tr, L.hx, L.hy, L.hz);
        const ex = (pointer.x - press.ox - p.x) / p.s;
        const ey = (pointer.y - press.oy - p.y) / p.s;
        impulseAt(press.leaf, 0, ex * PULL * dt, ey * PULL * dt, 0, 0);
        L.sxV *= Math.exp(-dt * 5);
        L.szV *= Math.exp(-dt * 5);
        if (L.parent >= 0) tr.nodes[L.parent].tiltV *= Math.exp(-dt * 3);
      }

      // Plates keep out of each other's way: where two of them cross on screen, both get a soft sideways push (the wires
      // above turn with it), so the advantages and the button stay readable
      const boxes = tr.leaves.map((i) => {
        const L = tr.nodes[i];
        const top = proj(tr, L.hx, L.hy, L.hz);
        const half = (L.w * top.s * Math.max(0.55, Math.abs(Math.cos(L.Y)))) / 2;
        return { i, x: top.x, y0: top.y, y1: top.y + L.h * top.s, half };
      });
      for (let a = 0; a < boxes.length; a += 1) {
        for (let b = a + 1; b < boxes.length; b += 1) {
          const A = boxes[a];
          const B = boxes[b];
          const oy = Math.min(A.y1, B.y1) - Math.max(A.y0, B.y0) + SEPARATION_GAP;
          const ox = A.half + B.half + SEPARATION_GAP - Math.abs(A.x - B.x);
          if (oy <= 0 || ox <= 0) continue;
          const dir = A.x === B.x ? (a % 2 ? 1 : -1) : Math.sign(A.x - B.x);
          const J = Math.min(ox, 80) * SEPARATION_K * dt * (reduced ? 0.5 : 1);
          impulseAt(A.i, 0, dir * J, 0, 0, 0);
          impulseAt(B.i, 0, -dir * J, 0, 0, 0);
        }
      }

      let motion = 0;
      for (const nd of tr.nodes) {
        const S = nd.S;
        const amb = 1 - off;
        if (nd.beam) {
          // the wire's own sway, kept within YAW_LIMIT of facing the viewer (counting the turn of the wires above)
          const pY = nd.parent >= 0 ? tr.nodes[nd.parent].Y : 0;
          const goal = clamp(pY + beamTarget(nd, tau, off), -YAW_LIMIT, YAW_LIMIT) - pY;
          const e = goal - nd.psi;
          nd.psiV = clamp(nd.psiV + (K_YAW * e - C_YAW * damp * nd.psiV) * dt, -3, 3);
          const tt = amb * 0.035 * Math.sin((TAU * tau) / (nd.per * 0.31) + nd.ph);
          nd.tiltV += (K_TILT * (tt - nd.tilt) - C_TILT * damp * nd.tiltV) * dt;
          nd.tilt += nd.tiltV * dt;
          if (Math.abs(nd.tilt) > 0.5) {
            nd.tilt = Math.sign(nd.tilt) * 0.5;
            nd.tiltV *= -0.2;
          }
          motion = Math.max(motion, Math.abs(e) * 0.5, Math.abs(nd.tiltV), Math.abs(tt - nd.tilt));
        } else {
          const pY = nd.parent >= 0 ? tr.nodes[nd.parent].Y : 0;
          const Yabs = pY + nd.psi;
          const e = (1 - off) * wrapHalf(plateTarget(nd, tau) - Yabs) + off * wrapHalf(-Yabs);
          nd.psiV = clamp(nd.psiV + (K_SPIN * e - C_SPIN * spinDamp * nd.psiV) * dt, -9, 9);
          motion = Math.max(motion, Math.abs(e) * 0.5);
        }
        nd.psi += nd.psiV * dt;
        const tx = amb * S * 0.07 * Math.sin((TAU * tau) / (4.7 + nd.depth * 0.9 + (nd.beam ? 0 : 1.3)) + nd.ph);
        const tz = amb * S * 0.1 * Math.sin((TAU * tau) / (6.1 + nd.depth * 1.1) + nd.ph * 1.3);
        nd.sxV += (K_SWING * (tx - nd.sx) - C_SWING * damp * nd.sxV) * dt;
        nd.szV += (K_SWING * (tz - nd.sz) - C_SWING * damp * nd.szV) * dt;
        nd.sx += nd.sxV * dt;
        nd.sz += nd.szV * dt;
        const lim = S * 0.92;
        const r = Math.hypot(nd.sx, nd.sz);
        if (r > lim) {
          nd.sx *= lim / r;
          nd.sz *= lim / r;
          nd.sxV *= 0.5;
          nd.szV *= 0.5;
        }
        motion = Math.max(
          motion,
          Math.abs(nd.psiV),
          Math.abs(nd.sxV) / 30,
          Math.abs(nd.szV) / 30,
          Math.abs(tx - nd.sx) / 30,
          Math.abs(tz - nd.sz) / 30,
        );
      }
      settled = motion < 0.004;
    };

    const draw = () => {
      const tr = tree;
      if (!tr) return;
      const { nodes, hookX } = tr;
      const wires: string[] = [];
      const threads: string[] = [];
      const shadows: string[] = [];
      const sh = (z: number) => {
        const d = Math.max(60, WALL - z);
        return { x: d * 0.032, y: d * 0.046 };
      };
      const P = (x: number, y: number, z: number) => proj(tr, x, y, z);
      const seg = (out: string[], a: { x: number; y: number }, b: { x: number; y: number }) =>
        out.push(`M${f1(a.x)} ${f1(a.y)}L${f1(b.x)} ${f1(b.y)}`);
      const loop = (out: string[], c: { x: number; y: number }, r: number) =>
        out.push(`M${f1(c.x + r)} ${f1(c.y)}a${r} ${r} 0 1 0 ${f1(-2 * r)} 0a${r} ${r} 0 1 0 ${f1(2 * r)} 0`);

      // ceiling plate and hook
      wires.push(`M${f1(hookX - 10)} 1H${f1(hookX + 10)}M${f1(hookX)} 1V4`);
      let disc = 0;
      for (let i = 0; i < nodes.length; i += 1) {
        const nd = nodes[i];
        let ax = hookX;
        let ay = 4;
        let az = 0;
        if (nd.parent >= 0) {
          const p = nodes[nd.parent];
          ax = nd.side < 0 ? p.lx : p.rx;
          ay = nd.side < 0 ? p.ly : p.ry;
          az = nd.side < 0 ? p.lz : p.rz;
        }
        const A = P(ax, ay, az);
        const Hh = P(nd.hx, nd.hy, nd.hz);
        seg(threads, A, Hh);
        const sa = sh(az);
        const sb = sh(nd.hz);
        seg(shadows, { x: A.x + sa.x, y: A.y + sa.y }, { x: Hh.x + sb.x, y: Hh.y + sb.y });
        if (nd.beam) {
          const Lp = P(nd.lx, nd.ly, nd.lz);
          const Rp = P(nd.rx, nd.ry, nd.rz);
          const arch = nd.len * 0.045 * Hh.s;
          const mx = (Lp.x + Rp.x) / 2;
          const my = (Lp.y + Rp.y) / 2 - arch;
          wires.push(`M${f1(Lp.x)} ${f1(Lp.y)}Q${f1(mx)} ${f1(my)} ${f1(Rp.x)} ${f1(Rp.y)}`);
          loop(wires, Hh, 2.6);
          const sl = sh(nd.lz);
          const sr = sh(nd.rz);
          shadows.push(
            `M${f1(Lp.x + sl.x)} ${f1(Lp.y + sl.y)}Q${f1(mx + sb.x)} ${f1(my + sb.y)} ${f1(Rp.x + sr.x)} ${f1(Rp.y + sr.y)}`,
          );
          // small discs riveted to the wire tips
          const tips: Array<[Disc | null, number]> = [
            [nd.tipL, -1],
            [nd.tipR, 1],
          ];
          for (const [d, sgn] of tips) {
            if (!d) continue;
            const c = Math.cos(nd.Y);
            const s = Math.sin(nd.Y);
            const ex = sgn < 0 ? nd.lx : nd.rx;
            const ey = sgn < 0 ? nd.ly : nd.ry;
            const ez = sgn < 0 ? nd.lz : nd.rz;
            const C = P(ex + sgn * c * d.r * 0.85, ey, ez + sgn * s * d.r * 0.85);
            const rx = d.r * C.s * Math.max(0.08, Math.abs(c));
            const ry = d.r * C.s;
            const el = discRefs.current[disc];
            const shEl = discShadowRefs.current[disc];
            const so = sh(ez);
            if (el) {
              el.setAttribute("cx", f1(C.x));
              el.setAttribute("cy", f1(C.y));
              el.setAttribute("rx", f1(rx));
              el.setAttribute("ry", f1(ry));
              el.style.fill = d.c === 0 ? "var(--msc-d1)" : "var(--msc-d2)";
              el.style.display = "";
            }
            if (shEl) {
              shEl.setAttribute("cx", f1(C.x + so.x));
              shEl.setAttribute("cy", f1(C.y + so.y));
              shEl.setAttribute("rx", f1(rx));
              shEl.setAttribute("ry", f1(ry));
              shEl.style.display = "";
            }
            disc += 1;
          }
        } else if (nd.el) {
          const el = nd.el;
          const yawDeg = ((((nd.Y * 180) / Math.PI) % 360) + 360) % 360;
          const roll = clamp(-nd.sxV * 0.05, -9, 9);
          const t = `translate3d(${f1(Hh.x - nd.w / 2)}px,${f1(Hh.y)}px,0) scale(${Hh.s.toFixed(4)}) rotate(${roll.toFixed(2)}deg) perspective(700px) rotateY(${yawDeg.toFixed(2)}deg)`;
          if (nd.cT !== t) el.style.transform = nd.cT = t;
          // the button plate is never covered by an advantage plate
          const z = String(Math.round(1000 - nd.hz + (el === ctaEl ? 400 : 0)));
          if (nd.cZ !== z) el.style.zIndex = nd.cZ = z;
          // the plate's thickness shows only near edge-on, so it never cuts across the text
          const eo = clamp((0.3 - Math.abs(Math.cos(nd.Y))) / 0.2, 0, 1).toFixed(2);
          if (nd.cE !== eo) {
            nd.cE = eo;
            el.style.setProperty("--msc-eo", eo);
          }
          const k = tr.leaves.indexOf(i);
          const rect = plateShadowRefs.current[k];
          if (rect) {
            const so = sh(nd.hz);
            const w = Math.max(2, nd.w * Hh.s * Math.abs(Math.cos(nd.Y)));
            const h = nd.h * Hh.s;
            rect.setAttribute("x", f1(Hh.x + so.x - w / 2));
            rect.setAttribute("y", f1(Hh.y + so.y));
            rect.setAttribute("width", f1(w));
            rect.setAttribute("height", f1(h));
            rect.setAttribute("rx", f1(Math.min(w / 2, h / 2)));
            rect.style.display = "";
          }
        }
      }
      for (let k = disc; k < discRefs.current.length; k += 1) {
        const el = discRefs.current[k];
        const shEl = discShadowRefs.current[k];
        if (el) el.style.display = "none";
        if (shEl) shEl.style.display = "none";
      }
      for (let k = tr.leaves.length; k < plateShadowRefs.current.length; k += 1) {
        const rect = plateShadowRefs.current[k];
        if (rect) rect.style.display = "none";
      }
      wiresRef.current?.setAttribute("d", wires.join(""));
      threadsRef.current?.setAttribute("d", threads.join(""));
      shadowRef.current?.setAttribute("d", shadows.join(""));

      // the breeze glyph at the pointer, turned along the wind
      const gust = gustRef.current;
      if (gust) {
        const speed = Math.hypot(pointer.wx, pointer.wy);
        const o = interactive && pointer.inside && !(press && press.moved) ? clamp((speed - 40) / 900, 0, 1) * 0.6 : 0;
        const a = (Math.atan2(pointer.wy, pointer.wx) * 180) / Math.PI;
        const t = `translate3d(${f1(pointer.x - 18)}px,${f1(pointer.y - 12)}px,0) rotate(${a.toFixed(1)}deg)`;
        if (gustCache.t !== t) gust.style.transform = gustCache.t = t;
        const os = o.toFixed(2);
        if (gustCache.o !== os) gust.style.opacity = gustCache.o = os;
      }
    };

    const frame = (t: number) => {
      raf = 0;
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
      last = t;
      const ct = calmTarget();
      calm += (ct - calm) * (1 - Math.exp(-dt * 2.6));
      if (Math.abs(ct - calm) < 0.002) calm = ct;
      const sub = dt > 0.021 ? 2 : 1;
      for (let k = 0; k < sub; k += 1) step(dt / sub);
      const decay = Math.exp(-dt * 4.5);
      pointer.wx *= decay;
      pointer.wy *= decay;
      if (tree) solve(tree);
      draw();
      const speed = Math.hypot(pointer.wx, pointer.wy);
      const ambient = autoplay && !reduced && calm < 0.999;
      if (ambient || !settled || press || speed > 4 || calm !== ct) schedule();
      else last = 0;
    };
    const schedule = () => {
      if (!raf && onScreen && pageVisible && tree) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      settled = false;
      schedule();
    };

    /** Client point → stage px, corrected for the preview's CSS zoom or scale. */
    const toStage = (cx: number, cy: number) => {
      const box = stage.getBoundingClientRect();
      const w = stage.offsetWidth;
      const scale = w > 0 && box.width > 0 ? box.width / w : 1;
      return { x: (cx - box.left) / scale, y: (cy - box.top) / scale };
    };
    const leafOf = (target: EventTarget | null) => {
      const tr = tree;
      if (!tr || !(target instanceof Element)) return -1;
      const li = target.closest("[data-msc-plate]");
      if (!li || !stage.contains(li)) return -1;
      return tr.leaves.find((i) => tr.nodes[i].el === li) ?? -1;
    };

    const pushLeaf = (li: number, px: number | null) => {
      const tr = tree;
      if (!tr) return;
      const L = tr.nodes[li];
      const c = plateCentre(tr, L);
      const off = px === null ? (li % 2 ? 0.6 : -0.6) : clamp((px - c.x) / Math.max(10, (L.w * c.s) / 2), -1, 1);
      impulseAt(li, off, -off * 90, 70, 130, 0.035);
      kick();
    };
    const puff = (px: number, py: number) => {
      const tr = tree;
      if (!tr) return;
      const sigma = 220 * clamp(tr.W / 960, 0.6, 1.2);
      for (const i of tr.leaves) {
        const L = tr.nodes[i];
        const c = plateCentre(tr, L);
        const dx = c.x - px;
        const dy = c.y - py;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const J = 160 * Math.exp(-(dist * dist) / (2 * sigma * sigma));
        impulseAt(i, (px - c.x) / Math.max(10, (L.w * c.s) / 2), (dx / dist) * J * 0.7, (dy / dist) * J * 0.4, J, 0.03);
      }
      kick();
    };
    const gust = (dir: number) => {
      const tr = tree;
      if (!tr) return;
      tr.leaves.forEach((i, k) => impulseAt(i, dir * (k % 2 ? 0.7 : 0.45), dir * 85, 0, 95, 0.03));
      kick();
    };
    const rock = (dir: number) => {
      const tr = tree;
      if (!tr) return;
      const g = reduced ? 0.35 : 1;
      tr.nodes.forEach((nd) => {
        if (nd.beam) nd.tiltV += (nd.depth % 2 ? -0.25 : 0.35) * dir * g;
      });
      kick();
    };
    const pushNext = () => {
      const tr = tree;
      if (!tr || !tr.leaves.length) return;
      const li = tr.leaves[nextPush % tr.leaves.length];
      nextPush += 1;
      pushLeaf(li, null);
    };

    const blockSelect = (e: Event) => e.preventDefault();
    const lockSelection = () => {
      root.style.userSelect = "none";
      root.style.setProperty("-webkit-user-select", "none");
      document.addEventListener("selectstart", blockSelect, true);
    };
    const unlockSelection = () => {
      root.style.userSelect = "";
      root.style.removeProperty("-webkit-user-select");
      document.removeEventListener("selectstart", blockSelect, true);
    };

    const track = (e: PointerEvent) => {
      const p = toStage(e.clientX, e.clientY);
      const t = e.timeStamp || performance.now();
      if (pointer.t && t > pointer.t && pointer.inside) {
        const dts = Math.max(0.008, (t - pointer.t) / 1000);
        const vx = clamp((p.x - pointer.x) / dts, -3000, 3000);
        const vy = clamp((p.y - pointer.y) / dts, -3000, 3000);
        pointer.wx = pointer.wx * 0.55 + vx * 0.45;
        pointer.wy = pointer.wy * 0.55 + vy * 0.45;
      }
      pointer.x = p.x;
      pointer.y = p.y;
      pointer.t = t;
      pointer.inside = true;
      return p;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (press || (e.pointerType === "mouse" && e.button !== 0) || isControl(e.target)) return;
      if (!(e.target instanceof Node) || !stage.contains(e.target)) return;
      if (e.pointerType !== "mouse") {
        pointer.t = 0;
        pointer.wx = pointer.wy = 0;
      }
      const p = track(e);
      const li = leafOf(e.target);
      let ox = 0;
      let oy = 0;
      if (li >= 0 && tree) {
        const L = tree.nodes[li];
        const top = proj(tree, L.hx, L.hy, L.hz);
        ox = p.x - top.x;
        oy = p.y - top.y;
      }
      press = { id: e.pointerId, leaf: li, sx: p.x, sy: p.y, moved: false, mouse: e.pointerType === "mouse", ox, oy };
      if (press.mouse) lockSelection();
      try {
        root.setPointerCapture(e.pointerId);
      } catch {
        /* capture is a nicety */
      }
      kick();
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && !press) return;
      const p = track(e);
      if (press && press.id === e.pointerId && !press.moved && Math.hypot(p.x - press.sx, p.y - press.sy) > DRAG_PX) {
        press.moved = true;
        if (press.leaf >= 0) root.dataset.mscDrag = "1";
      }
      kick();
    };
    const finish = (e: PointerEvent, cancelled: boolean) => {
      if (!press || press.id !== e.pointerId) return;
      const done = press;
      press = null;
      if (done.mouse) unlockSelection();
      delete root.dataset.mscDrag;
      try {
        root.releasePointerCapture(e.pointerId);
      } catch {
        /* already released */
      }
      if (!cancelled && !done.moved) {
        if (done.leaf >= 0) pushLeaf(done.leaf, pointer.x);
        else puff(pointer.x, pointer.y);
      }
      if (!done.mouse) pointer.inside = false;
      kick();
    };
    const onPointerUp = (e: PointerEvent) => finish(e, false);
    const onPointerCancel = (e: PointerEvent) => finish(e, true);
    const onPointerLeave = (e: PointerEvent) => {
      if (press || e.pointerType !== "mouse") return;
      pointer.inside = false;
      pointer.t = 0;
      kick();
    };

    const onReduce = () => {
      reduced = reduceQuery.matches;
      kick();
    };
    const onVisibility = () => {
      pageVisible = !document.hidden;
      last = 0;
      kick();
    };
    const io =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(
            ([entry]) => {
              onScreen = entry.isIntersecting;
              last = 0;
              kick();
            },
            { rootMargin: "64px" },
          );
    io?.observe(root);
    let resizeFrame = 0;
    const ro =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            if (resizeFrame) return;
            resizeFrame = requestAnimationFrame(() => {
              resizeFrame = 0;
              const W = stage.offsetWidth;
              const H = stage.offsetHeight;
              if (!tree || Math.abs(tree.W - W) > 0.5 || Math.abs(tree.H - H) > 0.5) {
                rebuild();
                kick();
              }
            });
          });
    ro?.observe(stage);
    reduceQuery.addEventListener("change", onReduce);
    document.addEventListener("visibilitychange", onVisibility);
    if (interactive) {
      root.addEventListener("pointerdown", onPointerDown);
      root.addEventListener("pointermove", onPointerMove);
      root.addEventListener("pointerup", onPointerUp);
      root.addEventListener("pointercancel", onPointerCancel);
      root.addEventListener("pointerleave", onPointerLeave);
    }
    apiRef.current = { gust, rock, pushNext, kick };
    rebuild();
    kick();

    return () => {
      apiRef.current = null;
      if (raf) cancelAnimationFrame(raf);
      if (resizeFrame) cancelAnimationFrame(resizeFrame);
      io?.disconnect();
      ro?.disconnect();
      reduceQuery.removeEventListener("change", onReduce);
      document.removeEventListener("visibilitychange", onVisibility);
      root.removeEventListener("pointerdown", onPointerDown);
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerup", onPointerUp);
      root.removeEventListener("pointercancel", onPointerCancel);
      root.removeEventListener("pointerleave", onPointerLeave);
      unlockSelection();
      delete root.dataset.mscDrag;
      delete root.dataset.mscLive;
      [...plateRefs.current, ctaRef.current].forEach((el) => {
        if (!el) return;
        el.style.transform = "";
        el.style.zIndex = "";
        el.style.removeProperty("--msc-eo");
        delete el.dataset.mscOff;
      });
    };
  }, [autoplay, interactive, listKey]);

  const onStageKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || !apiRef.current) return;
    const api = apiRef.current;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") api.gust(e.key === "ArrowLeft" ? -1 : 1);
    else if (e.key === "ArrowUp" || e.key === "ArrowDown") api.rock(e.key === "ArrowUp" ? -1 : 1);
    else if (e.key === "Enter" || e.key === " ") api.pushNext();
    else return;
    e.preventDefault();
  };
  const gustDir = React.useRef(1);

  const button =
    "inline-flex h-9 items-center gap-2 rounded-[var(--radius)] border border-border bg-background px-3.5 font-mono text-xs uppercase tracking-[0.14em] text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-pressed:border-foreground aria-pressed:bg-muted";
  const arrow = (
    <svg aria-hidden focusable="false" width={14} height={10} viewBox="0 0 14 10" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      <path d="M1 5h11M8.5 1.5 12 5 8.5 8.5" />
    </svg>
  );
  const plateText = "text-balance text-[12px] font-semibold leading-tight sm:text-[14px] lg:text-[15px]";
  const faceBase = "msc-face flex flex-col items-center justify-center gap-0.5 bg-foreground px-3 text-center text-background";
  const ctaFace =
    "msc-face flex items-center justify-center gap-1.5 bg-primary px-3 text-center text-[13px] font-semibold leading-tight text-primary-foreground sm:text-[15px]";

  return (
    <section
      ref={rootRef}
      aria-labelledby={headingId}
      data-msc-int={interactive ? "1" : "0"}
      className={cn(
        "msc-root relative isolate flex min-h-full w-full flex-col items-center justify-center overflow-hidden bg-background font-sans text-foreground",
        interactive && "[touch-action:pan-y]",
        className,
      )}
      style={rootStyle}
    >
      <style>{STYLES}</style>
      <div aria-hidden className="msc-wall pointer-events-none absolute inset-0" />

      <div className="relative flex w-full max-w-[64rem] flex-col items-center px-4 py-6 sm:px-8 sm:py-8">
        {/* the text comes first in the page; the mobile is shown above it */}
        <div className="relative z-[1] order-2 mt-2 flex flex-col items-center text-center">
          <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase leading-5 tracking-[0.2em] text-muted-foreground sm:text-xs">
            <span aria-hidden className="size-1.5 rounded-full bg-primary" />
            {eyebrow}
          </span>
          <h1
            id={headingId}
            className="mt-3 max-w-[16em] text-balance text-[2.15rem] font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-[3.4rem]"
          >
            {heading}
          </h1>
          {subheading ? (
            <p className="mt-3 max-w-[36rem] text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">{subheading}</p>
          ) : null}
        </div>

        <div
          ref={stageRef}
          role="group"
          aria-label={mobileLabel}
          aria-describedby={interactive ? keysId : undefined}
          tabIndex={interactive ? 0 : undefined}
          onKeyDown={interactive ? onStageKey : undefined}
          className="msc-stage relative order-1 w-full rounded-[var(--radius)] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background h-[250px] sm:h-[260px] lg:h-[282px]"
        >
          <svg aria-hidden focusable="false" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
            <filter id={blurId} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" />
            </filter>
            <g filter={`url(#${blurId})`} style={{ color: "var(--msc-shadow)" }}>
              <path ref={shadowRef} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" />
              {[0, 1, 2].map((k) => (
                <ellipse
                  key={k}
                  ref={(el) => {
                    discShadowRefs.current[k] = el;
                  }}
                  fill="currentColor"
                  style={{ display: "none" }}
                />
              ))}
              {[0, 1, 2, 3].map((k) => (
                <rect
                  key={k}
                  ref={(el) => {
                    plateShadowRefs.current[k] = el;
                  }}
                  fill="currentColor"
                  style={{ display: "none" }}
                />
              ))}
            </g>
            <g className="text-foreground">
              <path ref={threadsRef} fill="none" stroke="currentColor" strokeOpacity={0.55} strokeWidth={1} />
              <path ref={wiresRef} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" />
              {[0, 1, 2].map((k) => (
                <ellipse
                  key={k}
                  ref={(el) => {
                    discRefs.current[k] = el;
                  }}
                  style={{ display: "none" }}
                />
              ))}
            </g>
          </svg>

          <ul aria-label={featuresLabel} className="msc-list relative isolate h-full w-full">
            {list.map((text, i) => (
              <li
                key={`${i}-${text}`}
                ref={(el) => {
                  plateRefs.current[i] = el;
                }}
                data-msc-plate={`f${i}`}
                className="msc-plate msc-feat select-none h-[58px] w-[108px] sm:h-[70px] sm:w-[148px] lg:h-[78px] lg:w-[170px]"
              >
                <span className={faceBase} style={{ borderRadius: SHAPES[i % SHAPES.length] }}>
                  <span aria-hidden className="font-mono text-[9px] leading-3 tracking-[0.2em] opacity-60 sm:text-[10px]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className={plateText}>{text}</span>
                </span>
                <span aria-hidden className={cn(faceBase, "msc-back")} style={{ borderRadius: SHAPES[i % SHAPES.length] }}>
                  <span className="font-mono text-[9px] leading-3 tracking-[0.2em] opacity-60 sm:text-[10px]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className={plateText}>{text}</span>
                </span>
                <span aria-hidden className="msc-edge bg-foreground" />
              </li>
            ))}
            <li
              ref={ctaRef}
              data-msc-plate="cta"
              className="msc-plate h-[44px] w-[132px] select-none whitespace-nowrap sm:h-[52px] sm:w-[144px] lg:h-[56px] lg:w-[156px]"
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") ctaHoverRef.current = true;
                apiRef.current?.kick();
              }}
              onPointerLeave={() => {
                ctaHoverRef.current = false;
                apiRef.current?.kick();
              }}
              onFocus={() => {
                ctaFocusRef.current = true;
                apiRef.current?.kick();
              }}
              onBlur={() => {
                ctaFocusRef.current = false;
                apiRef.current?.kick();
              }}
            >
              <a
                href={primaryAction.href}
                className={cn(
                  ctaFace,
                  "rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                )}
              >
                {primaryAction.label}
                {arrow}
              </a>
              <span aria-hidden className={cn(ctaFace, "msc-back rounded-full")}>
                {primaryAction.label}
                {arrow}
              </span>
              <span aria-hidden className="msc-edge bg-primary" />
            </li>
          </ul>

          {interactive ? (
            <svg
              ref={gustRef}
              aria-hidden
              focusable="false"
              className="msc-gust pointer-events-none absolute left-0 top-0 z-[2] text-foreground"
              width={36}
              height={24}
              viewBox="0 0 36 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.6}
              strokeLinecap="round"
              style={{ transformOrigin: "18px 12px" }}
            >
              <path d="M3 6c6-3 12 3 18 0" />
              <path d="M9 12c7-3 14 3 24 0" />
              <path d="M3 18c6-3 12 3 16 0" />
            </svg>
          ) : null}
        </div>

        <div className="relative z-[1] order-3 mt-5 flex w-full flex-col items-center gap-3">
          <div className="flex flex-wrap items-center justify-center gap-3">
            {secondaryAction ? (
              <a
                href={secondaryAction.href}
                className="inline-flex h-11 items-center justify-center rounded-[var(--radius)] border border-border bg-background px-5 text-[15px] font-medium text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                {secondaryAction.label}
              </a>
            ) : null}
            {interactive ? (
              <div role="group" aria-label={controlsLabel} className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  className={button}
                  onClick={() => {
                    gustDir.current = -gustDir.current;
                    apiRef.current?.gust(gustDir.current);
                  }}
                >
                  <svg aria-hidden focusable="false" width={16} height={12} viewBox="0 0 16 12" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
                    <path d="M1 3.5c3-1.6 6 1.6 9 0" />
                    <path d="M4 8.5c3-1.6 6 1.6 11 0" />
                  </svg>
                  {blowLabel}
                </button>
                <button type="button" className={button} aria-pressed={hold} onClick={() => setHold((v) => !v)}>
                  <span aria-hidden className="relative block h-3 w-3">
                    <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-current" />
                    <span className="absolute bottom-0 left-0 h-1.5 w-3 rounded-full border border-current" />
                  </span>
                  {holdLabel}
                </button>
              </div>
            ) : null}
          </div>
          {interactive && hint ? (
            <p className="select-none text-balance text-center font-mono text-[11px] uppercase leading-5 tracking-[0.16em] text-muted-foreground sm:text-[12px]">
              {hint}
            </p>
          ) : null}
          {interactive ? (
            <span id={keysId} className="sr-only">
              {keysLabel}
            </span>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export default MobileSculptureHero;

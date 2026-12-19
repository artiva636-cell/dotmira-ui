"use client";
/**
 * Pen Plotter Hero (Dotmira catalog)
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
export type PlotterHeroAction = {
  /** Visible text of the link. */
  label: string;
  /** Link target. */
  href: string;
};

export type PlotterHeroProps = {
  /** Small badge above the plotter. Default: "Release 4.0 · vector export". */
  eyebrow?: string;
  /**
   * Main headline. It is the real h1 of the section (read by search engines and screen readers) and the plotter draws
   * it on the sheet in its own single-line lettering: Latin and Cyrillic capitals, digits and basic punctuation
   * (accents are dropped in the drawing only). A headline with other characters is shown as ordinary text above the
   * plotter, and the plotter draws only the underline and the diagram. Default: "Plot your next big idea".
   */
  heading?: string;
  /** Short line under the plotter. Default: a sentence about sketching diagrams. */
  subheading?: string;
  /** Filled main action. Default: { label: "Start drawing", href: "#" }. */
  primaryAction?: PlotterHeroAction;
  /** Outlined second action. Default: { label: "See the gallery", href: "#" }. */
  secondaryAction?: PlotterHeroAction;
  /**
   * Pens in the rack, one per sheet in turn (1–6). "foreground" and "primary" take the theme colours; anything else is
   * used as a CSS colour (currentColor in it is the theme foreground). Default: foreground, blue, primary, green.
   */
  pens?: string[];
  /** Speed of the machine, 0.25–4. Default: 1. */
  speed?: number;
  /** Seconds the finished sheet stays before it feeds out. Default: 3. */
  holdSeconds?: number;
  /** Draws the small flow diagram next to the headline. Default: true. */
  diagram?: boolean;
  /** Shows the coordinate readout on the machine. Default: true. */
  readout?: boolean;
  /**
   * Lets the visitor drive the plotter: the carriage chases the pointer over the sheet with the pen up, a drag draws
   * with the pen down (the machine follows the stroke with its own acceleration), a click or tap plots a small mark,
   * and the keyboard works too (arrows, Space, Enter, Esc). A moment after the visitor stops, the plotter goes back
   * and finishes its own drawing. Default: true.
   */
  interactive?: boolean;
  /** Small note under the plotter about the pointer; "" hides it. Shown in capitals. */
  hint?: string;
  /** Note shown instead of the hint while the plotter has keyboard focus; also its accessible description. */
  keyboardHint?: string;
  /** Accessible name of the plotter area. Default: "Pen plotter". */
  plotterLabel?: string;
  /** Extra classes for the outer section. */
  className?: string;
};

const DEFAULT_PRIMARY: PlotterHeroAction = { label: "Start drawing", href: "#" };
const DEFAULT_SECONDARY: PlotterHeroAction = { label: "See the gallery", href: "#" };
const DEFAULT_PENS = [
  "foreground",
  "color-mix(in oklab, #2f5bd3 78%, currentColor)",
  "primary",
  "color-mix(in oklab, #0f8a69 78%, currentColor)",
];

/* ------------------------------------------------------------------------------------------------------------------ */
/* Single-line lettering                                                                                              */
/* ------------------------------------------------------------------------------------------------------------------ */

/*
 * A small single-stroke alphabet drawn on a grid: capital height 10, y grows downwards, baseline at 10. Every glyph is
 * [advance width, strokes]; strokes are separated by ";", and a stroke is a list of points "x,y" and elliptic arcs
 * "a(cx,cy,rx,ry,from,to)" in degrees (0 — right, 90 — down). Stroke order is the order the pen draws them.
 */
const FONT: Record<string, [number, string]> = {
  A: [6, "0,10 3,0 6,10;1.1,6.4 4.9,6.4"],
  B: [5.7, "0,10 0,0 3,0 a(3,2.5,2.3,2.5,-90,90) 0,5 3.2,5 a(3.2,7.5,2.5,2.5,-90,90) 0,10"],
  C: [6, "a(3.3,5,3.3,5,-40,-320)"],
  D: [6, "0,0 0,10 2.6,10 a(2.6,5,3.4,5,90,-90) 0,0"],
  E: [5.4, "5.4,0 0,0 0,10 5.4,10;0,5 4.2,5"],
  F: [5.2, "5.2,0 0,0 0,10;0,5 4,5"],
  G: [6.6, "a(3.3,5,3.3,5,-40,-360) 3.6,5"],
  H: [6, "0,0 0,10;6,0 6,10;0,5 6,5"],
  I: [0, "0,0 0,10"],
  J: [5, "5,0 5,7 a(2.5,7,2.5,3,0,180)"],
  K: [5.6, "0,0 0,10;5.6,0 0,6.4;1.9,4.2 5.6,10"],
  L: [5, "0,0 0,10 5,10"],
  M: [7, "0,10 0,0 3.5,6.8 7,0 7,10"],
  N: [6, "0,10 0,0 6,10 6,0"],
  O: [7, "a(3.5,5,3.5,5,-90,270)"],
  P: [5.6, "0,10 0,0 3,0 a(3,2.7,2.6,2.7,-90,90) 0,5.4"],
  Q: [7, "a(3.5,5,3.5,5,-90,270);4.2,7.2 7,10.4"],
  R: [5.8, "0,10 0,0 3,0 a(3,2.7,2.6,2.7,-90,90) 0,5.4;2.8,5.4 5.8,10"],
  S: [5.8, "a(2.9,2.5,2.8,2.5,-25,-270) a(2.9,7.5,2.9,2.5,-90,155)"],
  T: [6, "0,0 6,0;3,0 3,10"],
  U: [6, "0,0 0,7 a(3,7,3,3,180,0) 6,0"],
  V: [6.4, "0,0 3.2,10 6.4,0"],
  W: [8.4, "0,0 2.1,10 4.2,3.2 6.3,10 8.4,0"],
  X: [6, "0,0 6,10;6,0 0,10"],
  Y: [6.2, "0,0 3.1,5.2 6.2,0;3.1,5.2 3.1,10"],
  Z: [6, "0,0 6,0 0,10 6,10"],
  "0": [6, "a(3,5,3,5,-90,270);4.6,2.2 1.4,7.8"],
  "1": [3, "0,2 3,0 3,10"],
  "2": [5.8, "a(2.9,2.9,2.9,2.9,-165,10) 0,10 5.8,10"],
  "3": [5.8, "a(2.9,2.5,2.7,2.5,-160,90) a(2.9,7.5,2.9,2.5,-90,160)"],
  "4": [6.4, "4.8,10 4.8,0 0,7 6.4,7"],
  "5": [5.8, "5.6,0 0.8,0 0.4,4.6 a(2.9,6.9,2.9,3.1,-125,150)"],
  "6": [5.8, "a(3.2,5.6,3.2,5.6,-60,-180) a(2.9,7.1,2.9,2.9,180,-180)"],
  "7": [5.8, "0,0 5.8,0 2,10"],
  "8": [5.8, "a(2.9,2.45,2.6,2.45,90,450) a(2.9,7.45,2.9,2.55,-90,270)"],
  "9": [5.8, "a(2.9,2.9,2.9,2.9,0,360) a(2.6,4.4,3.2,5.6,0,120)"],
  ".": [0.6, "0.3,9.6 0.3,10"],
  ",": [1, "0.6,9.4 0.6,10.2 0,11.4"],
  "!": [0.6, "0.3,0 0.3,7;0.3,9.6 0.3,10"],
  "?": [5.4, "a(2.7,2.7,2.7,2.7,-170,60) 2.7,6.4 2.7,7.2;2.7,9.6 2.7,10"],
  "-": [4, "0,5.6 4,5.6"],
  "–": [6, "0,5.6 6,5.6"],
  "—": [8, "0,5.6 8,5.6"],
  "'": [0.4, "0.2,0 0.2,2.6"],
  '"': [2, "0.2,0 0.2,2.6;1.8,0 1.8,2.6"],
  ":": [0.6, "0.3,3.4 0.3,3.8;0.3,9.6 0.3,10"],
  ";": [1, "0.6,3.4 0.6,3.8;0.6,9.4 0.6,10.2 0,11.4"],
  "/": [4.4, "4.4,-0.4 0,10.4"],
  "+": [5.6, "0,5 5.6,5;2.8,2.2 2.8,7.8"],
  "(": [1.6, "a(3.6,5,3.6,6.4,-130,-230)"],
  ")": [1.6, "a(-2,5,3.6,6.4,-50,50)"],
  Б: [5.8, "5.4,0 0,0 0,10 3,10 a(3,7.5,2.8,2.5,90,-90) 0,5"],
  Г: [5, "5,0 0,0 0,10"],
  Д: [7.4, "0,12 0,10 7.4,10 7.4,12;0.6,10 1.4,7 1.8,0 6.4,0 6.4,10"],
  Ж: [8.4, "0,0 4.2,5 0,10;8.4,0 4.2,5 8.4,10;4.2,0 4.2,10"],
  И: [6, "0,0 0,10 6,0 6,10"],
  Й: [6, "0,0 0,10 6,0 6,10;a(3,-1.8,1.4,1.1,180,0)"],
  Л: [6, "0,10 1.2,9 1.8,0 6,0 6,10"],
  П: [6, "0,10 0,0 6,0 6,10"],
  У: [6.2, "6.2,0 1.6,10;0,0 3.26,6.4"],
  Ф: [7.4, "a(3.7,4.6,3.7,2.8,-90,270);3.7,0 3.7,10"],
  Ц: [7.2, "0,0 0,10 7.2,10 7.2,12;6,0 6,10"],
  Ч: [5.8, "0,0 0,3.6 a(2.6,3.6,2.6,2.4,180,90) 5.8,6;5.8,0 5.8,10"],
  Ш: [8, "0,0 0,10 8,10 8,0;4,0 4,10"],
  Щ: [9.2, "0,0 0,10 9.2,10 9.2,12;8,0 8,10;4,0 4,10"],
  Ъ: [7, "0,0 1.6,0 1.6,10 4.4,10 a(4.4,7.5,2.6,2.5,90,-90) 1.6,5"],
  Ы: [7.6, "0,0 0,10 2.8,10 a(2.8,7.5,2.6,2.5,90,-90) 0,5;7.6,0 7.6,10"],
  Ь: [5.6, "0,0 0,10 3,10 a(3,7.5,2.6,2.5,90,-90) 0,5"],
  Э: [6, "a(2.6,5,3.4,5,-140,140);1.6,5 6,5"],
  Ю: [8.6, "0,0 0,10;0,5 2,5;a(5.4,5,3.2,5,-90,270)"],
  Я: [5.8, "5.8,10 5.8,0 2.8,0 a(2.8,2.7,2.8,2.7,-90,-270) 5.8,5.4;3,5.4 0,10"],
  Ё: [5.4, "5.4,0 0,0 0,10 5.4,10;0,5 4.2,5;1.4,-1.9 1.4,-1.5;4,-1.9 4,-1.5"],
};

/** Letters that look the same in Cyrillic and Latin, and quotes drawn as plain ticks. */
const ALIAS: Record<string, string> = {
  А: "A", В: "B", Е: "E", К: "K", М: "M", Н: "H", О: "O", Р: "P", С: "C", Т: "T", Х: "X", З: "3", І: "I",
  "‘": "'", "’": "'", "“": '"', "”": '"', "„": '"', "«": '"', "»": '"', "·": ".", "…": ".",
};

type Glyph = { w: number; strokes: number[][] };

function parseStroke(src: string): number[] {
  const pts: number[] = [];
  const push = (x: number, y: number) => {
    const n = pts.length;
    if (n >= 2 && Math.abs(pts[n - 2] - x) < 1e-3 && Math.abs(pts[n - 1] - y) < 1e-3) return;
    pts.push(x, y);
  };
  const re = /a\(([^)]*)\)|(-?[\d.]+),(-?[\d.]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    if (m[1] !== undefined) {
      const [cx, cy, rx, ry, a0, a1] = m[1].split(",").map(Number);
      const steps = Math.max(4, Math.ceil(Math.abs(a1 - a0) / 10));
      for (let i = 0; i <= steps; i++) {
        const t = ((a0 + ((a1 - a0) * i) / steps) * Math.PI) / 180;
        push(cx + rx * Math.cos(t), cy + ry * Math.sin(t));
      }
    } else {
      push(Number(m[2]), Number(m[3]));
    }
  }
  return pts;
}

const GLYPHS: Record<string, Glyph> = {};
for (const [ch, [w, src]] of Object.entries(FONT)) {
  GLYPHS[ch] = { w, strokes: src.split(";").map(parseStroke).filter((s) => s.length >= 4) };
}

function glyphFor(ch: string): Glyph | null {
  const direct = GLYPHS[ch] ?? GLYPHS[ALIAS[ch] ?? ""];
  if (direct) return direct;
  // accents are dropped in the drawing only: É → E, Ü → U, Ñ → N (the h1 keeps them)
  const base = ch.normalize("NFD").replace(/[̀-ͯ]/g, "");
  return base && base !== ch && base.length === 1 ? (GLYPHS[base] ?? GLYPHS[ALIAS[base] ?? ""] ?? null) : null;
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* The sheet: lettering, underline and diagram laid out in machine units                                              */
/* ------------------------------------------------------------------------------------------------------------------ */

/*
 * Machine units. The plotter is one SVG; the machine for wide screens is 1200 units across, the one for phones 660,
 * so on a phone the headline is lettered in more lines and comes out about twice as large. Both are in the server
 * render and CSS shows one of them (Tailwind sm: breakpoint), so nothing shifts at hydration.
 */
type Geometry = {
  w: number;
  paperX: number;
  paperW: number;
  margin: number;
  /** Capital height of the lettering, before it is shrunk to fit. */
  cap: number;
  maxLines: number;
  rackX: number;
  lcdFont: number;
  lcdW: number;
};
const WIDE: Geometry = { w: 1200, paperX: 96, paperW: 1064, margin: 54, cap: 80, maxLines: 2, rackX: 48, lcdFont: 15, lcdW: 404 };
const NARROW: Geometry = { w: 660, paperX: 84, paperW: 552, margin: 34, cap: 84, maxLines: 3, rackX: 42, lcdFont: 21, lcdW: 536 };
const NARROW_QUERY = "(max-width: 639.98px)";
const PAPER_Y = 30;
const BOTTOM = 58;
/** Gap of bare bed between two sheets while the paper feeds. */
const SHEET_GAP = 14;
const GAP = 2.6;
const SPACE = 6.8;
const RACK_STEP = 44;
const MM = 0.25;

type Stroke = { pts: number[]; sw: number };
type Sheet = {
  g: Geometry;
  /** False when the headline has characters the lettering does not know: it is then shown as text. */
  lettered: boolean;
  ph: number;
  bh: number;
  strokes: Stroke[];
  /** Strokes already on the sheet in the first frame (the server render shows the drawing in progress). */
  first: number;
  home: [number, number];
  start: [number, number];
  slots: [number, number][];
};

/** A small flow diagram: node → box → node with a check mark; local units 240 × 96. */
const DIAGRAM: string[] = [
  "a(24,48,20,20,-90,270)",
  "48,48 84,48",
  "76,40 85,48 76,56",
  "92,26 148,26 148,70 92,70 92,26",
  "102,41 138,41",
  "102,55 126,55",
  "156,48 188,48",
  "180,40 189,48 180,56",
  "a(216,48,20,20,180,540)",
  "205,49 212,56 226,40",
];
const DIAGRAM_W = 240;
const DIAGRAM_H = 96;
/** Capital height the diagram is drawn for; it scales with the lettering. */
const DIAGRAM_CAP = 80;

const strokeLength = (pts: number[]) => {
  let len = 0;
  for (let i = 2; i < pts.length; i += 2) len += Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]);
  return len;
};

function layoutSheet(heading: string, diagram: boolean, pens: number, g: Geometry): Sheet {
  const { paperX: PAPER_X, paperW: PAPER_W, margin: MARGIN } = g;
  const inner = PAPER_W - 2 * MARGIN;
  const words: Glyph[][] = [];
  let lettered = true;
  for (const word of heading.toUpperCase().split(/\s+/)) {
    if (!word) continue;
    const glyphs: Glyph[] = [];
    for (const ch of Array.from(word)) {
      const g = glyphFor(ch);
      if (!g) lettered = false;
      else glyphs.push(g);
    }
    if (glyphs.length) words.push(glyphs);
  }
  if (!words.length) lettered = false;

  const strokes: Stroke[] = [];
  const add = (src: number[], dx: number, dy: number, k: number, sw: number) => {
    const pts: number[] = [];
    for (let i = 0; i < src.length; i += 2) pts.push(PAPER_X + dx + src[i] * k, PAPER_Y + dy + src[i + 1] * k);
    strokes.push({ pts, sw });
  };
  const addDiagram = (dx: number, dy: number, k: number) => {
    for (const src of DIAGRAM) add(parseStroke(src), dx, dy, k, 3.6 * Math.max(0.85, k));
  };
  let bottom = MARGIN;

  if (lettered) {
    const wordW = (w: Glyph[]) => w.reduce((s, g, i) => s + g.w + (i ? GAP : 0), 0);
    const wrap = (scale: number) => {
      const lines: Glyph[][][] = [];
      let line: Glyph[][] = [];
      let width = 0;
      for (const w of words) {
        const ww = wordW(w) * scale;
        const next = line.length ? width + SPACE * scale + ww : ww;
        if (line.length && next > inner) {
          lines.push(line);
          line = [w];
          width = ww;
        } else {
          line.push(w);
          width = next;
        }
      }
      if (line.length) lines.push(line);
      return lines;
    };
    const lineW = (line: Glyph[][], scale: number) =>
      line.reduce((s, w, i) => s + wordW(w) * scale + (i ? SPACE * scale : 0), 0);
    // The largest lettering that keeps to the line limit; if it can, also leaves room for the diagram after the last
    // line (shrinking a little for that), otherwise the diagram goes under the underline.
    const top = Math.min(g.cap, (inner / Math.max(...words.map(wordW))) * 10);
    let cap = top;
    let lines = wrap(cap / 10);
    let fitted: { cap: number; lines: Glyph[][][] } | null = null;
    for (let c = top; c >= g.cap * 0.62; c *= 0.96) {
      const l = wrap(c / 10);
      if (l.length > g.maxLines) continue;
      if (!fitted) fitted = { cap: c, lines: l };
      if (!diagram) break;
      const room = inner - lineW(l[l.length - 1], c / 10) - c * 0.6;
      if (room >= (DIAGRAM_W * c) / DIAGRAM_CAP) {
        fitted = { cap: c, lines: l };
        break;
      }
      if (c < g.cap * 0.8) break;
    }
    if (fitted) ({ cap, lines } = fitted);
    else {
      cap = g.cap * 0.62;
      lines = wrap(cap / 10);
    }
    const s = cap / 10;
    const lead = cap * 0.5;
    const sw = cap * 0.062;
    const widths: number[] = [];
    lines.forEach((line, li) => {
      let x = 0;
      const top = MARGIN + li * (cap + lead);
      line.forEach((word, wi) => {
        if (wi) x += SPACE * s;
        word.forEach((g, gi) => {
          if (gi) x += GAP * s;
          for (const st of g.strokes) add(st, MARGIN + x, top, s, sw);
          x += g.w * s;
        });
      });
      widths.push(x);
    });
    const n = lines.length;
    const textBottom = MARGIN + n * cap + (n - 1) * lead;
    const widest = Math.max(...widths);
    const uy = textBottom + cap * 0.32;
    const tick = cap * 0.16;
    const x0 = MARGIN - cap * 0.05;
    const x1 = MARGIN + widest + cap * 0.05;
    add([x0, uy - tick, x0, uy, x1, uy, x1, uy - tick], 0, 0, 1, 3.8);
    bottom = uy;
    if (diagram) {
      const k = cap / DIAGRAM_CAP;
      const dw = DIAGRAM_W * k;
      const dh = DIAGRAM_H * k;
      const last = widths[n - 1];
      const dx = MARGIN + inner - dw;
      if (inner - last - cap * 0.6 >= dw) {
        addDiagram(dx, MARGIN + (n - 1) * (cap + lead) + cap / 2 - dh / 2, k);
      } else {
        addDiagram(dx, uy + cap * 0.35, k);
        bottom = uy + cap * 0.35 + dh;
      }
    }
  } else {
    // The headline is set as text above the plotter; the sheet gets a larger diagram and a dimension line.
    const k = 1.3;
    const dw = DIAGRAM_W * k;
    const dh = DIAGRAM_H * k;
    const dx = (PAPER_W - dw) / 2;
    if (diagram) addDiagram(dx, MARGIN, k);
    const uy = MARGIN + (diagram ? dh + 36 : 40);
    add([MARGIN, uy - 12, MARGIN, uy, PAPER_W - MARGIN, uy, PAPER_W - MARGIN, uy - 12], 0, 0, 1, 3.8);
    add([PAPER_W / 2, uy - 8, PAPER_W / 2, uy + 8], 0, 0, 1, 3.8);
    bottom = uy + 8;
  }

  const ph = Math.round(Math.max(bottom + MARGIN * 0.8, 40 + pens * RACK_STEP));
  const total = strokes.reduce((s, st) => s + strokeLength(st.pts), 0);
  let first = 0;
  for (let acc = 0; first < strokes.length - 1; first++) {
    acc += strokeLength(strokes[first].pts);
    if (acc >= total * 0.36) {
      first++;
      break;
    }
  }
  const home: [number, number] = [g.w - 34, PAPER_Y + 20];
  const next = strokes[first];
  return {
    g,
    lettered,
    ph,
    bh: PAPER_Y + ph + BOTTOM,
    strokes,
    first,
    home,
    start: next ? [next.pts[0], next.pts[1]] : home,
    slots: Array.from({ length: pens }, (_, i) => [g.rackX, PAPER_Y + 34 + i * RACK_STEP] as [number, number]),
  };
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Motion planner: trapezoidal speed profiles with cornering speed, like a real plotter's firmware                    */
/* ------------------------------------------------------------------------------------------------------------------ */

type Seg = {
  x: number; y: number; ux: number; uy: number; len: number;
  vi: number; vp: number; vo: number; a: number;
  ta: number; tc: number; da: number; dc: number; t0: number; dur: number;
};
type Run = { segs: Seg[]; dur: number };

/** How far a corner may be rounded at speed, in machine units: sharp corners slow the pen almost to a stop. */
const DEVIATION = 0.9;

function plan(pts: number[], vmax: number, acc: number): Run {
  const segs: Seg[] = [];
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const x = pts[i];
    const y = pts[i + 1];
    const dx = pts[i + 2] - x;
    const dy = pts[i + 3] - y;
    const len = Math.hypot(dx, dy);
    if (len < 1e-4) continue;
    segs.push({ x, y, ux: dx / len, uy: dy / len, len, vi: 0, vp: 0, vo: 0, a: acc, ta: 0, tc: 0, da: 0, dc: 0, t0: 0, dur: 0 });
  }
  const n = segs.length;
  const v = new Array<number>(n + 1).fill(0);
  for (let i = 1; i < n; i++) {
    const c = -(segs[i - 1].ux * segs[i].ux + segs[i - 1].uy * segs[i].uy);
    if (c < -0.9999) v[i] = vmax;
    else if (c > 0.9999) v[i] = 0;
    else {
      const s = Math.sqrt(0.5 * (1 - c));
      v[i] = Math.min(vmax, Math.sqrt((acc * DEVIATION * s) / (1 - s)));
    }
  }
  for (let i = n - 1; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] * v[i + 1] + 2 * acc * segs[i].len));
  for (let i = 0; i < n; i++) v[i + 1] = Math.min(v[i + 1], Math.sqrt(v[i] * v[i] + 2 * acc * segs[i].len));
  let t = 0;
  for (let i = 0; i < n; i++) {
    const s = segs[i];
    s.vi = v[i];
    s.vo = v[i + 1];
    s.vp = Math.max(s.vi, s.vo, Math.min(vmax, Math.sqrt((2 * acc * s.len + s.vi * s.vi + s.vo * s.vo) / 2)));
    s.da = Math.max(0, (s.vp * s.vp - s.vi * s.vi) / (2 * acc));
    const dd = Math.max(0, (s.vp * s.vp - s.vo * s.vo) / (2 * acc));
    s.dc = Math.max(0, s.len - s.da - dd);
    s.ta = (s.vp - s.vi) / acc;
    s.tc = s.vp > 0 ? s.dc / s.vp : 0;
    s.dur = s.ta + s.tc + (s.vp - s.vo) / acc;
    s.t0 = t;
    t += s.dur;
  }
  return { segs, dur: t };
}

function along(s: Seg, t: number) {
  if (t <= s.ta) return Math.min(s.len, s.vi * t + 0.5 * s.a * t * t);
  t -= s.ta;
  if (t <= s.tc) return s.da + s.vp * t;
  t -= s.tc;
  return Math.min(s.len, s.da + s.dc + s.vp * t - 0.5 * s.a * t * t);
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Machine                                                                                                            */
/* ------------------------------------------------------------------------------------------------------------------ */

/** Speeds in machine units per second and accelerations in units/s², multiplied by the speed prop. */
const V_DRAW = 1500;
const A_DRAW = 16000;
const V_TRAVEL = 2600;
const A_TRAVEL = 22000;
const V_JOG = 2600;
const A_JOG = 16000;
/** Seconds for the pen to touch down and to lift. */
const Z_DOWN = 0.05;
const Z_UP = 0.04;
const FEED = 1.3;
const INK_OPACITY = "0.9";
/** Ink blots where the pen touches down and where it stops, as a share of the line width. */
const BLOT_START = 0.56;
const BLOT_END = 0.48;
/** Idle time before the plotter goes back to its own drawing, ms. */
const IDLE_POINTER = 1300;
const IDLE_LEFT = 350;
const IDLE_KEYS = 6000;
/** Visitor's ink kept on one sheet. */
const USER_PATHS = 160;

type Op =
  | { k: "move"; to: [number, number]; lock?: boolean }
  | { k: "draw"; pts: number[]; sw: number; user?: boolean; lock?: boolean }
  | { k: "pen"; down: boolean; lock?: boolean }
  | { k: "wait"; ms: number; lock?: boolean }
  | { k: "waitFeed"; lock?: boolean }
  | { k: "do"; fn: () => void; lock?: boolean };

type Active = {
  op: Op;
  t: number;
  run: Run | null;
  seg: number;
  path: SVGPathElement | null;
  base: string;
  done: boolean;
};

const penPaint = (pen: string) =>
  pen === "foreground" ? { cls: "text-foreground", color: "" } : pen === "primary" ? { cls: "text-primary", color: "" } : { cls: "", color: pen };

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const easeInOut = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(x, 0, 1));
const f1 = (n: number) => n.toFixed(1);
const pathD = (pts: number[], from = 0, to = pts.length) => {
  let d = "";
  for (let i = from; i < to; i += 2) d += `${i === from ? "M" : "L"}${f1(pts[i])} ${f1(pts[i + 1])}`;
  return d;
};
const fmtMm = (v: number) => (Math.max(0, v) * MM).toFixed(1).padStart(5, "0");

const STYLES = `
.plt-rest{opacity:0;animation:plt-show .01s linear 6s forwards}
.plt-head{transition:opacity .25s ease}
@keyframes plt-show{to{opacity:1}}
@media (prefers-reduced-motion:reduce){.plt-rest{animation:none;opacity:1}.plt-root:not([data-plt-user="1"]) .plt-head{opacity:0}}
.plt-root[data-plt-calm="1"]:not([data-plt-user="1"]) .plt-head{opacity:0}
.plt-root[data-plt-calm="0"] .plt-head{opacity:1}
`;

const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

/**
 * First screen with a pen plotter. Above a sheet of paper a gantry slides up and down, a carriage runs along it and
 * the pen goes up and down: the machine letters the headline in its own single-line font, underlines it and adds a
 * small flow diagram. The motion is planned like a real plotter's: every stroke accelerates and brakes, corners slow
 * the pen, moves between strokes are made with the pen lifted, and every line starts with a small blot of ink. Then
 * the sheet feeds up and out, the carriage swaps its pen in the rack for the next colour and the next sheet begins.
 *
 * The visitor drives the machine (`interactive`): the carriage chases the pointer over the sheet with the pen up, a
 * drag draws with the pen down (the machine follows the stroke with its own acceleration), a click or tap plots a
 * small mark; with keyboard focus the arrows move the pen, Space lowers or lifts it, Enter plots a mark and Esc hands
 * the machine back. A moment after the visitor stops, the plotter returns to the line it left and finishes it.
 *
 * The headline is a real h1 (visually hidden while the plotter letters it). With "reduce motion" the finished
 * drawing is shown without the carriage; the pointer still moves the pen and draws, without glides. The machine
 * sleeps off-screen and in hidden tabs. Colours come from Tailwind utilities on the shadcn tokens (fill-muted,
 * fill-background, text-foreground, text-primary), so Tailwind CSS v3 and v4 themes, light and dark, both work.
 */
export function PlotterHero({
  eyebrow = "Release 4.0 · vector export",
  heading = "Plot your next big idea",
  subheading = "Sketch flows, wireframes and diagrams on an endless sheet, then hand clean vector files to the whole team in one click.",
  primaryAction = DEFAULT_PRIMARY,
  secondaryAction = DEFAULT_SECONDARY,
  pens = DEFAULT_PENS,
  speed = 1,
  holdSeconds = 3,
  diagram = true,
  readout = true,
  interactive = true,
  hint = "Hover to steer the pen · drag to draw · click or tap to plot a mark",
  keyboardHint = "Arrow keys move the pen · Space lowers or lifts it · Enter plots a mark · Esc hands it back",
  plotterLabel = "Pen plotter",
  className,
}: PlotterHeroProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const headingId = `plt-h-${uid}`;
  const keysId = `plt-keys-${uid}`;

  const penKey = (pens.length ? pens : DEFAULT_PENS).slice(0, 6).join("\n");
  const penList = React.useMemo(() => penKey.split("\n"), [penKey]);
  const sheets = React.useMemo(
    () => ({
      wide: layoutSheet(heading, diagram, penList.length, WIDE),
      narrow: layoutSheet(heading, diagram, penList.length, NARROW),
    }),
    [heading, diagram, penList.length],
  );

  const rootRef = React.useRef<HTMLElement>(null);
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const wideRefs = useMachineRefs();
  const narrowRefs = useMachineRefs();
  // Bumped when the phone breakpoint is crossed: the machine moves to the other drawing.
  const [layoutTick, setLayoutTick] = React.useState(0);

  // Calm variant from the first client paint: the finished drawing, no carriage.
  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    root.dataset.pltCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "1" : "0";
  }, []);

  React.useEffect(() => {
    const query = window.matchMedia(NARROW_QUERY);
    const bump = () => setLayoutTick((n) => n + 1);
    query.addEventListener("change", bump);
    return () => query.removeEventListener("change", bump);
  }, []);

  React.useEffect(() => {
    const narrow = window.matchMedia(NARROW_QUERY).matches;
    const R = narrow ? narrowRefs : wideRefs;
    const S = narrow ? sheets.narrow : sheets.wide;
    const root = rootRef.current;
    const svg = R.svg.current;
    const feedG = R.feed.current;
    const doneG = R.done.current;
    const restG = R.rest.current;
    const inkG = R.ink.current;
    const gantry = R.gantry.current;
    const carriage = R.carriage.current;
    const ring = R.ring.current;
    const shadow = R.shadow.current;
    const cap = R.cap.current;
    const rack = R.rack.current;
    if (!root || !svg || !feedG || !doneG || !restG || !inkG || !gantry || !carriage || !ring || !shadow || !cap || !rack) return;
    const lcd = R.lcd.current;
    const wrap = wrapRef.current;
    const { w: W, paperX: PAPER_X, paperW: PAPER_W } = S.g;
    const ns = svg.namespaceURI;
    const k = clamp(Number.isFinite(speed) ? speed : 1, 0.25, 4);
    const hold = Math.max(0, Number.isFinite(holdSeconds) ? holdSeconds : 3) * 1000;
    const pensN = penList.length;
    const slots = Array.from(rack.querySelectorAll<SVGCircleElement>("[data-plt-slot]"));
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = reduceQuery.matches;

    // ---- machine state -----------------------------------------------------------------------------------------
    let px = S.start[0];
    let py = S.start[1];
    let vx = 0;
    let vy = 0;
    let z = 0; // 0 — pen up, 1 — on the paper
    let pen = 0;
    let sheetNo = 1;
    let cycle = 0;
    let mode: "auto" | "user" = "auto";
    let queue: Op[] = [];
    let resume: Op[] = [];
    let cur: Active | null = null;
    let pendingTakeover = false;
    let feedT = -1;
    let feedOffset = 0;
    let staticShown = true;

    // ---- visitor state ------------------------------------------------------------------------------------------
    let hover: [number, number] | null = null;
    const path: [number, number][] = [];
    let pressing = false;
    let dragging = false;
    let strokeOn = false; // the carriage reached the start of the visitor's stroke
    let downAt: [number, number] = [0, 0];
    let downClient: [number, number] = [0, 0];
    let travel = 0;
    let pointerInside = false;
    let lastInput = 0;
    let lastKind: "pointer" | "keys" = "pointer";
    let keysPen = false;
    let userInk: { el: SVGPathElement; pts: number[]; blob: SVGCircleElement } | null = null;
    const userEls: Element[] = [];
    let bodySelect: { user: string; webkit: string } | null = null;

    // ---- frame scheduling ----------------------------------------------------------------------------------------
    let raf = 0;
    let sleep: ReturnType<typeof setTimeout> | undefined;
    let last = 0;
    let onScreen = true;
    let lcdAt = 0;
    const written = new Map<string, string>();
    const write = (key: string, value: string, apply: (v: string) => void) => {
      if (written.get(key) === value) return;
      written.set(key, value);
      apply(value);
    };

    const paper = { x0: PAPER_X + 4, x1: PAPER_X + PAPER_W - 4, y0: PAPER_Y + 4, y1: PAPER_Y + S.ph - 4 };
    const inPaper = (p: [number, number]): [number, number] => [clamp(p[0], paper.x0, paper.x1), clamp(p[1], paper.y0, paper.y1)];

    const el = <T extends Element>(tag: string, attrs: Record<string, string>) => {
      const node = svg.ownerDocument.createElementNS(ns, tag) as T;
      for (const [a, v] of Object.entries(attrs)) node.setAttribute(a, v);
      return node;
    };
    const paint = (node: SVGElement, index: number) => {
      const p = penPaint(penList[index % pensN]);
      if (p.cls) node.setAttribute("class", p.cls);
      if (p.color) node.style.color = p.color;
    };
    /** A blot of ink where the pen touches down or stops. */
    const blot = (x: number, y: number, r: number) => {
      const c = el<SVGCircleElement>("circle", { cx: f1(x), cy: f1(y + feedOffset), r: r.toFixed(2), fill: "currentColor", "fill-opacity": INK_OPACITY });
      paint(c, pen);
      inkG.appendChild(c);
      return c;
    };
    const newPath = (sw: number) => {
      const p = el<SVGPathElement>("path", {
        fill: "none",
        stroke: "currentColor",
        "stroke-width": sw.toFixed(2),
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "stroke-opacity": INK_OPACITY,
      });
      paint(p, pen);
      inkG.appendChild(p);
      return p;
    };

    // ---- rendering of the machine -------------------------------------------------------------------------------
    const renderMachine = (now: number) => {
      write("gy", f1(py), (v) => gantry.setAttribute("transform", `translate(0 ${v})`));
      write("cxy", `${f1(px)} ${f1(py)}`, (v) => carriage.setAttribute("transform", `translate(${v})`));
      const up = 1 - z;
      write("ring", (8.5 + 3.5 * up).toFixed(2), (v) => ring.setAttribute("r", v));
      write("cap", (5 + 2.5 * up).toFixed(2), (v) => cap.setAttribute("r", v));
      write("shadow", `${(1.5 + 5 * up).toFixed(2)}|${(0.16 + 0.14 * up).toFixed(3)}|${(9 + 4 * up).toFixed(2)}`, (v) => {
        const [o, a, r] = v.split("|");
        shadow.setAttribute("cx", o);
        shadow.setAttribute("cy", (Number(o) * 1.3).toFixed(2));
        shadow.setAttribute("opacity", a);
        shadow.setAttribute("r", r);
      });
      write("feed", f1(feedOffset), (v) => feedG.setAttribute("transform", v === "0.0" ? "" : `translate(0 ${-Number(v)})`));
      if (lcd && now - lcdAt > 80) {
        lcdAt = now;
        const state = z > 0.5 ? "PEN DN" : "PEN UP";
        const who = mode === "user" ? "MANUAL" : `SHEET ${String(sheetNo).padStart(2, "0")}`;
        write("lcd", `X ${fmtMm(px)}  Y ${fmtMm(py)}  ${state}  ${who}`, (v) => (lcd.textContent = v));
      }
    };

    // ---- the plotter's own program --------------------------------------------------------------------------------
    const slotOf = (i: number) => S.slots[i % pensN];
    const showSlot = (i: number, on: boolean) => {
      const s = slots[i % pensN];
      if (s) s.setAttribute("opacity", on ? "1" : "0");
    };
    const dropPen = (i: number) => showSlot(i, true);
    const pickPen = (i: number) => {
      showSlot(i, false);
      pen = i % pensN;
      const p = penPaint(penList[pen]);
      cap.setAttribute("class", p.cls);
      cap.style.color = p.color;
    };
    const startFeed = () => {
      feedT = 0;
    };
    const finishFeed = () => {
      feedT = -1;
      feedOffset = 0;
      inkG.textContent = "";
      userEls.length = 0;
      userInk = null;
      if (staticShown) {
        doneG.style.display = "none";
        restG.style.display = "none";
        staticShown = false;
      }
      sheetNo += 1;
    };
    const drawsOf = (from: number): Op[] => S.strokes.slice(from).map((st) => ({ k: "draw", pts: st.pts, sw: st.sw }));
    const finishOps = (): Op[] => [{ k: "pen", down: false }, { k: "move", to: S.home }, { k: "wait", ms: hold }];
    /** One cycle after the first sheet: feed out, swap the pen in the rack, draw the next sheet, park, hold. */
    const cycleOps = (n: number): Op[] => {
      const from = (n - 1) % pensN;
      const to = n % pensN;
      const ops: Op[] = [{ k: "do", fn: startFeed }];
      if (pensN > 1) {
        const lock = true;
        ops.push(
          { k: "move", to: slotOf(from), lock },
          { k: "pen", down: true, lock },
          { k: "do", fn: () => dropPen(from), lock },
          { k: "wait", ms: 90 / k, lock },
          { k: "pen", down: false, lock },
          { k: "move", to: slotOf(to), lock },
          { k: "pen", down: true, lock },
          { k: "do", fn: () => pickPen(to), lock },
          { k: "wait", ms: 90 / k, lock },
          { k: "pen", down: false, lock },
        );
      }
      ops.push({ k: "waitFeed" }, ...drawsOf(0), ...finishOps());
      return ops;
    };

    // ---- running ops ----------------------------------------------------------------------------------------------
    const take = (): Active | null => {
      for (let guard = 0; guard < 32; guard++) {
        const op = queue[0];
        if (!op) return null;
        if (pendingTakeover && !op.lock) {
          takeover();
          return null;
        }
        if (op.k === "draw") {
          const sx = op.pts[0];
          const sy = op.pts[1];
          if (Math.hypot(sx - px, sy - py) > 0.6) {
            queue.unshift({ k: "pen", down: false, lock: op.lock }, { k: "move", to: [sx, sy], lock: op.lock });
            continue;
          }
          if (z < 1) {
            queue.unshift({ k: "pen", down: true, lock: op.lock });
            continue;
          }
        }
        if (op.k === "move" && z > 0) {
          queue.unshift({ k: "pen", down: false, lock: op.lock });
          continue;
        }
        queue.shift();
        if (op.k === "do") {
          op.fn();
          continue;
        }
        return { op, t: 0, run: null, seg: 0, path: null, base: "", done: false };
      }
      return null;
    };

    /** Advances one op by dt seconds; returns the time left over when it finished. */
    const step = (a: Active, dt: number): number => {
      const op = a.op;
      if (op.k === "pen") {
        const target = op.down ? 1 : 0;
        const rate = 1 / ((op.down ? Z_DOWN : Z_UP) / k);
        const need = Math.abs(target - z) / rate;
        if (need <= dt) {
          z = target;
          a.done = true;
          return dt - need;
        }
        z += Math.sign(target - z) * rate * dt;
        return 0;
      }
      if (op.k === "wait") {
        a.t += dt * 1000;
        if (a.t >= op.ms) {
          a.done = true;
          return (a.t - op.ms) / 1000;
        }
        return 0;
      }
      if (op.k === "waitFeed") {
        if (feedT < 0) {
          a.done = true;
          return dt;
        }
        return 0;
      }
      if (op.k === "do") {
        a.done = true;
        return dt;
      }
      // move or draw: follow a planned run
      if (!a.run) {
        const pts = op.k === "move" ? [px, py, op.to[0], op.to[1]] : op.pts;
        a.run = op.k === "move" ? plan(pts, V_TRAVEL * k, A_TRAVEL * k * k) : plan(pts, V_DRAW * k, A_DRAW * k * k);
        if (op.k === "draw") {
          a.path = newPath(op.sw);
          a.base = `M${f1(pts[0])} ${f1(pts[1] + feedOffset)}`;
          const b = blot(pts[0], pts[1], op.sw * BLOT_START);
          // the visitor's marks are counted, so a long play never fills the sheet with thousands of elements
          if (op.user) trackUser(a.path, b);
        }
        vx = 0;
        vy = 0;
      }
      const run = a.run;
      a.t += dt;
      const t = Math.min(a.t, run.dur);
      while (a.seg < run.segs.length - 1 && t > run.segs[a.seg].t0 + run.segs[a.seg].dur) {
        const s = run.segs[a.seg];
        if (a.path) a.base += `L${f1(s.x + s.ux * s.len)} ${f1(s.y + s.uy * s.len + feedOffset)}`;
        a.seg += 1;
      }
      const s = run.segs[a.seg];
      if (s) {
        const d = along(s, t - s.t0);
        px = s.x + s.ux * d;
        py = s.y + s.uy * d;
        const speedNow = clamp(t - s.t0 < s.ta ? s.vi + s.a * (t - s.t0) : s.vp, 0, s.vp);
        vx = s.ux * speedNow;
        vy = s.uy * speedNow;
      }
      if (a.path) a.path.setAttribute("d", `${a.base}L${f1(px)} ${f1(py + feedOffset)}`);
      if (a.t >= run.dur) {
        const end = run.segs[run.segs.length - 1];
        if (end) {
          px = end.x + end.ux * end.len;
          py = end.y + end.uy * end.len;
        } else if (op.k === "move") {
          px = op.to[0];
          py = op.to[1];
        }
        if (a.path) {
          a.path.setAttribute("d", `${a.base}L${f1(px)} ${f1(py + feedOffset)}`);
          if (op.k === "draw") {
            const e = blot(px, py, op.sw * BLOT_END);
            if (op.user) trackUser(e);
          }
        }
        vx = 0;
        vy = 0;
        a.done = true;
        return a.t - run.dur;
      }
      return 0;
    };

    /** What is left of an op cut short by the visitor. */
    const remainder = (a: Active): Op[] => {
      const op = a.op;
      if (op.k === "draw" && a.run) {
        const pts = [px, py];
        for (let i = a.seg + 1; i < a.run.segs.length; i++) {
          const s = a.run.segs[i];
          pts.push(s.x, s.y);
        }
        const end = a.run.segs[a.run.segs.length - 1];
        if (end) pts.push(end.x + end.ux * end.len, end.y + end.uy * end.len);
        return strokeLength(pts) > 0.8 ? [{ ...op, pts }] : [];
      }
      if (op.k === "wait") return [{ ...op, ms: Math.max(0, op.ms - a.t) }];
      return [op];
    };

    const advance = (dt: number) => {
      let left = dt;
      for (let guard = 0; guard < 64 && left > 0; guard++) {
        if (!cur) cur = take();
        if (!cur) break;
        left = step(cur, left);
        if (cur.done) cur = null;
        else break;
      }
      if (mode === "auto" && !cur && !queue.length && !pendingTakeover) {
        cycle += 1;
        queue = cycleOps(cycle);
      }
    };

    // ---- the visitor takes the machine ---------------------------------------------------------------------------
    const setUser = (on: boolean) => write("user", on ? "1" : "0", (v) => (root.dataset.pltUser = v));
    function takeover() {
      lastInput = performance.now();
      if (mode === "user") return;
      if (cur?.op.lock) {
        pendingTakeover = true;
        return;
      }
      pendingTakeover = false;
      mode = "user";
      resume = [];
      if (cur) resume.push(...remainder(cur));
      cur = null;
      resume.push(...queue);
      queue = [];
      setUser(true);
    }
    const release = () => {
      pendingTakeover = false;
      if (mode !== "user") return;
      endUserStroke();
      mode = "auto";
      queue = [...queue, ...resume];
      resume = [];
      hover = null;
      path.length = 0;
      dragging = false;
      keysPen = false;
      strokeOn = false;
      setUser(false);
      schedule();
    };
    function trackUser(p: Element, extra?: Element) {
      userEls.push(p);
      if (extra) userEls.push(extra);
      while (userEls.length > USER_PATHS * 3) userEls.shift()?.remove();
    }
    const beginUserStroke = () => {
      const sw = 4.2;
      const p = newPath(sw);
      const b = blot(px, py, sw * BLOT_START);
      userInk = { el: p, pts: [px, py + feedOffset], blob: b };
      trackUser(p, b);
    };
    const extendUserStroke = () => {
      if (!userInk) return;
      const pts = userInk.pts;
      const lx = pts[pts.length - 2];
      const ly = pts[pts.length - 1];
      if (Math.hypot(px - lx, py + feedOffset - ly) < 1.2) return;
      pts.push(px, py + feedOffset);
      if (pts.length > 3000) pts.splice(2, 2); // a very long scribble keeps its last 1500 points
      userInk.el.setAttribute("d", pathD(pts));
    };
    function endUserStroke() {
      if (!userInk) return;
      const pts = userInk.pts;
      userInk.el.setAttribute("d", pathD(pts));
      if (pts.length >= 4) trackUser(blot(pts[pts.length - 2], pts[pts.length - 1] - feedOffset, 4.2 * BLOT_END));
      userInk = null;
    }
    /** A small plotted mark: a circle and a cross, drawn by the machine where the visitor clicked. */
    const markOps = (x: number, y: number): Op[] => {
      const r = 13;
      const circle: number[] = [];
      for (let i = 0; i <= 24; i++) {
        const t = -Math.PI / 2 + (i / 24) * Math.PI * 2;
        circle.push(x + r * Math.cos(t), y + r * Math.sin(t));
      }
      const c = 22;
      return [
        { k: "draw", pts: circle, sw: 3.6, user: true },
        { k: "draw", pts: [x - c, y, x + c, y], sw: 3.6, user: true },
        { k: "draw", pts: [x, y - c, x, y + c], sw: 3.6, user: true },
        { k: "pen", down: false },
      ];
    };
    const plotMark = (at: [number, number]) => {
      const [x, y] = inPaper(at);
      if (reduced) {
        // drawn at once: no carriage glide
        px = x;
        py = y;
        for (const op of markOps(x, y)) {
          if (op.k !== "draw") continue;
          const p = newPath(op.sw);
          p.setAttribute("d", pathD(op.pts.map((v, i) => (i % 2 ? v + feedOffset : v))));
          trackUser(p, blot(op.pts[0], op.pts[1], op.sw * BLOT_START));
        }
        renderMachine(performance.now());
        return;
      }
      takeover();
      if (mode !== "user") return;
      path.length = 0;
      queue.push(...markOps(x, y));
      schedule();
    };

    /** The carriage under the visitor's hand: a carriage with mass, chasing the pointer or the stroke being drawn. */
    const follow = (dt: number) => {
      const wantDown = strokeOn && (dragging || path.length > 0);
      if ((wantDown ? 1 : 0) !== z) {
        // the pen touches down or lifts before the carriage moves on
        const rate = 1 / ((wantDown ? Z_DOWN : Z_UP) / k);
        z = wantDown ? Math.min(1, z + rate * dt) : Math.max(0, z - rate * dt);
        vx = 0;
        vy = 0;
        if (z === 1) beginUserStroke();
        if (z === 0) endUserStroke();
        return;
      }
      let tx = px;
      let ty = py;
      let rest = 0;
      if (path.length) {
        tx = path[0][0];
        ty = path[0][1];
        for (let i = 1; i < path.length; i++) rest += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
      } else if (hover) {
        tx = hover[0];
        ty = hover[1];
      }
      const dx = tx - px;
      const dy = ty - py;
      const dist = Math.hypot(dx, dy);
      const vmax = (z === 1 ? V_DRAW * 1.2 : V_JOG) * k;
      const acc = A_JOG * k * k;
      const want = Math.min(vmax, Math.sqrt(2 * acc * (dist + rest) * 0.92));
      const wx = dist > 1e-3 ? (dx / dist) * want : 0;
      const wy = dist > 1e-3 ? (dy / dist) * want : 0;
      let ax = wx - vx;
      let ay = wy - vy;
      const am = Math.hypot(ax, ay);
      if (am > acc * dt) {
        ax *= (acc * dt) / am;
        ay *= (acc * dt) / am;
      }
      vx += ax;
      vy += ay;
      const sx = vx * dt;
      const sy = vy * dt;
      if (Math.hypot(sx, sy) >= dist && !rest) {
        px = tx;
        py = ty;
        vx = 0;
        vy = 0;
      } else {
        px += sx;
        py += sy;
      }
      const reach = Math.max(1.5, Math.hypot(vx, vy) * dt * 1.4);
      while (path.length && Math.hypot(path[0][0] - px, path[0][1] - py) <= reach) {
        path.shift();
        if (dragging && !strokeOn) {
          strokeOn = true;
          vx = 0;
          vy = 0;
          break;
        }
      }
      if (z === 1) extendUserStroke();
      if (!path.length && !dragging && strokeOn) strokeOn = false;
    };

    // ---- reduced motion: the pen goes straight to the pointer ---------------------------------------------------
    const calmFollow = () => {
      if (path.length) {
        if (!userInk && dragging) {
          const [x, y] = path[0];
          px = x;
          py = y;
          z = 1;
          beginUserStroke();
        }
        for (const [x, y] of path) {
          px = x;
          py = y;
          if (userInk) extendUserStroke();
        }
        path.length = 0;
      } else if (hover) {
        px = hover[0];
        py = hover[1];
      }
      if (!dragging && userInk) {
        endUserStroke();
        z = 0;
      }
      renderMachine(performance.now());
    };

    // ---- the loop --------------------------------------------------------------------------------------------------
    const active = () => onScreen && !document.hidden;
    const idleFor = () => (lastKind === "keys" ? IDLE_KEYS : pointerInside ? IDLE_POINTER : IDLE_LEFT);
    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      if (feedT >= 0) {
        feedT += dt;
        feedOffset = (S.ph + SHEET_GAP) * easeInOut(feedT / FEED);
        if (feedT >= FEED) finishFeed();
      }
      if (mode === "user") {
        if (cur || queue.length) advance(dt);
        else follow(dt);
        const still = !cur && !queue.length && !path.length && !dragging && !pressing && z === 0 && Math.hypot(vx, vy) < 1;
        if (still && now - lastInput > idleFor()) release();
      } else {
        advance(dt);
      }
      renderMachine(now);
      schedule();
    };
    function schedule() {
      if (raf || reduced || !active()) return;
      if (sleep) {
        clearTimeout(sleep);
        sleep = undefined;
      }
      // Nothing moves during a plain wait in the plotter's own program: sleep instead of running frames.
      const waiting = mode === "auto" && cur?.op.k === "wait" && feedT < 0 && !pendingTakeover ? cur : null;
      if (waiting && waiting.op.k === "wait") {
        const left = waiting.op.ms - waiting.t;
        if (left > 120) {
          const from = performance.now();
          sleep = setTimeout(() => {
            sleep = undefined;
            waiting.t += performance.now() - from;
            last = performance.now();
            schedule();
          }, left - 60);
          return;
        }
      }
      raf = requestAnimationFrame(tick);
    }
    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (sleep) clearTimeout(sleep);
      sleep = undefined;
    };
    const start = () => {
      if (raf || sleep) return;
      last = performance.now();
      schedule();
    };

    // ---- calm variant ---------------------------------------------------------------------------------------------
    const showFinished = () => {
      stop();
      release();
      cur = null;
      queue = [];
      feedT = -1;
      feedOffset = 0;
      inkG.textContent = "";
      userEls.length = 0;
      userInk = null;
      doneG.style.display = "";
      restG.style.display = "";
      restG.style.animation = "none";
      restG.style.opacity = "1";
      staticShown = true;
      z = 0;
      px = S.home[0];
      py = S.home[1];
      renderMachine(performance.now());
    };
    const startMotion = () => {
      // the plotter picks the drawing up where the server render left it, or starts a fresh cycle
      restG.style.animation = "none";
      restG.style.opacity = "0";
      restG.style.display = "none";
      if (staticShown && doneG.style.display !== "none") {
        queue = [...drawsOf(S.first), ...finishOps()];
        px = S.start[0];
        py = S.start[1];
      } else {
        queue = [];
      }
      cur = null;
      start();
    };

    // ---- input ------------------------------------------------------------------------------------------------------
    const toMachine = (clientX: number, clientY: number): [number, number] => {
      // A ratio of the drawn box: right under the cursor even when the host page scales the preview (CSS zoom).
      const r = svg.getBoundingClientRect();
      return [((clientX - r.left) / Math.max(1, r.width)) * W, ((clientY - r.top) / Math.max(1, r.height)) * S.bh];
    };
    const lockSelection = (on: boolean) => {
      const body = document.body;
      if (!body) return;
      if (on && bodySelect === null) {
        bodySelect = { user: body.style.userSelect, webkit: body.style.getPropertyValue("-webkit-user-select") };
        body.style.userSelect = "none";
        body.style.setProperty("-webkit-user-select", "none"); // Safari
      } else if (!on && bodySelect !== null) {
        body.style.userSelect = bodySelect.user;
        body.style.setProperty("-webkit-user-select", bodySelect.webkit);
        bodySelect = null;
      }
    };
    const pushPath = (p: [number, number]) => {
      const lastP = path[path.length - 1];
      if (lastP && Math.hypot(p[0] - lastP[0], p[1] - lastP[1]) < 3) return;
      path.push(p);
      if (path.length > 900) path.splice(1, 1);
    };
    const kick = () => {
      if (reduced) calmFollow();
      else schedule();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch" && !pressing) return;
      const p = inPaper(toMachine(event.clientX, event.clientY));
      pointerInside = true;
      lastKind = "pointer";
      if (pressing) {
        travel = Math.max(travel, Math.hypot(event.clientX - downClient[0], event.clientY - downClient[1]));
        if (!dragging && travel > 6) {
          dragging = true;
          strokeOn = false;
          path.length = 0;
          if (mode === "user") queue.length = 0;
          path.push(downAt);
        }
        if (dragging) pushPath(p);
      }
      hover = p;
      if (!reduced) takeover();
      else if (mode !== "user") {
        mode = "user";
        setUser(true);
      }
      lastInput = performance.now();
      kick();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      pressing = true;
      travel = 0;
      downClient = [event.clientX, event.clientY];
      downAt = inPaper(toMachine(event.clientX, event.clientY));
      hover = downAt;
      pointerInside = true;
      lastKind = "pointer";
      lockSelection(true);
      try {
        svg.setPointerCapture(event.pointerId);
      } catch {
        // capture is a convenience: drags still work inside the plotter without it
      }
      if (!reduced) takeover();
      else if (mode !== "user") {
        mode = "user";
        setUser(true);
      }
      lastInput = performance.now();
      kick();
    };
    const endPress = (event: PointerEvent, cancelled: boolean) => {
      if (!pressing) return;
      pressing = false;
      lockSelection(false);
      if (dragging) {
        dragging = false;
      } else if (!cancelled && travel <= 6) {
        plotMark(toMachine(event.clientX, event.clientY));
      }
      if (event.pointerType === "touch") pointerInside = false;
      lastInput = performance.now();
      kick();
    };
    const onPointerUp = (event: PointerEvent) => endPress(event, false);
    const onPointerCancel = (event: PointerEvent) => endPress(event, true);
    const onPointerLeave = (event: PointerEvent) => {
      if (event.pointerType === "touch" || pressing) return;
      pointerInside = false;
      lastInput = performance.now();
      if (reduced && mode === "user") {
        mode = "auto";
        hover = null;
        setUser(false);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey) return;
      const stepBy = event.shiftKey ? 48 : 14;
      const moves: Record<string, [number, number]> = {
        ArrowLeft: [-stepBy, 0],
        ArrowRight: [stepBy, 0],
        ArrowUp: [0, -stepBy],
        ArrowDown: [0, stepBy],
      };
      const from: [number, number] = hover ?? inPaper([px, py]);
      lastKind = "keys";
      if (event.key in moves) {
        event.preventDefault();
        const [dx, dy] = moves[event.key];
        const to = inPaper([from[0] + dx, from[1] + dy]);
        hover = to;
        if (keysPen) pushPath(to);
      } else if (event.key === " " || event.key === "Spacebar") {
        event.preventDefault();
        keysPen = !keysPen;
        hover = from;
        if (keysPen) {
          dragging = true;
          strokeOn = false;
          path.length = 0;
          path.push(from);
        } else {
          dragging = false;
        }
      } else if (event.key === "Enter") {
        event.preventDefault();
        hover = from;
        plotMark(from);
        return;
      } else if (event.key === "Escape") {
        if (mode === "user") {
          event.preventDefault();
          keysPen = false;
          dragging = false;
          path.length = 0;
          if (reduced) {
            endUserStroke();
            mode = "auto";
            setUser(false);
          } else release();
        }
        return;
      } else {
        return;
      }
      if (!reduced) takeover();
      else if (mode !== "user") {
        mode = "user";
        setUser(true);
      }
      lastInput = performance.now();
      kick();
    };
    const onBlur = () => {
      if (lastKind !== "keys") return;
      keysPen = false;
      dragging = false;
      lastInput = 0;
      if (reduced) {
        endUserStroke();
        mode = "auto";
        setUser(false);
      } else schedule();
    };

    const onReduce = () => {
      reduced = reduceQuery.matches;
      root.dataset.pltCalm = reduced ? "1" : "0";
      if (reduced) showFinished();
      else startMotion();
    };
    const onVisibility = () => (document.hidden ? stop() : start());

    // ---- go ----------------------------------------------------------------------------------------------------------
    root.dataset.pltCalm = reduced ? "1" : "0";
    if (reduced) showFinished();
    else {
      renderMachine(performance.now());
      startMotion();
    }

    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry ? entry.isIntersecting : true;
      if (onScreen) start();
      else stop();
    });
    io.observe(root);
    reduceQuery.addEventListener("change", onReduce);
    document.addEventListener("visibilitychange", onVisibility);
    if (interactive) {
      svg.addEventListener("pointermove", onPointerMove);
      svg.addEventListener("pointerdown", onPointerDown);
      svg.addEventListener("pointerup", onPointerUp);
      svg.addEventListener("pointercancel", onPointerCancel);
      svg.addEventListener("pointerleave", onPointerLeave);
      wrap?.addEventListener("keydown", onKeyDown);
      wrap?.addEventListener("blur", onBlur);
    }

    return () => {
      stop();
      lockSelection(false);
      io.disconnect();
      reduceQuery.removeEventListener("change", onReduce);
      document.removeEventListener("visibilitychange", onVisibility);
      svg.removeEventListener("pointermove", onPointerMove);
      svg.removeEventListener("pointerdown", onPointerDown);
      svg.removeEventListener("pointerup", onPointerUp);
      svg.removeEventListener("pointercancel", onPointerCancel);
      svg.removeEventListener("pointerleave", onPointerLeave);
      wrap?.removeEventListener("keydown", onKeyDown);
      wrap?.removeEventListener("blur", onBlur);
      inkG.textContent = "";
      doneG.style.display = "";
      restG.style.display = "";
      restG.style.animation = "";
      restG.style.opacity = "";
      feedG.removeAttribute("transform");
      for (const s of slots) s.removeAttribute("opacity");
      cap.removeAttribute("class");
      cap.style.color = "";
      delete root.dataset.pltUser;
    };
  }, [sheets, penList, speed, holdSeconds, interactive, layoutTick, wideRefs, narrowRefs]);

  const focus =
    "outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
  const action = "inline-flex h-12 items-center justify-center rounded-[var(--radius)] border px-6 text-[15px] font-medium";
  // the headline is lettered on the wide machine; with characters the lettering lacks it is shown as text
  const lettered = sheets.wide.lettered;

  return (
    <section
      ref={rootRef}
      aria-labelledby={headingId}
      className={cn(
        "plt-root relative isolate flex min-h-full w-full flex-col overflow-hidden bg-background font-sans text-foreground",
        className,
      )}
    >
      <style>{STYLES}</style>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 text-foreground/[0.08] [background-image:radial-gradient(currentColor_1px,transparent_1px)] [background-size:28px_28px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_40%,#000_10%,transparent_75%)]"
      />
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 py-10 sm:px-8 lg:py-12">
        <div className="flex flex-col items-start">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background/70 px-3 py-1 font-mono text-xs leading-5 text-muted-foreground">
            <span className="size-1.5 rounded-full bg-primary" />
            {eyebrow}
          </span>
          <h1
            id={headingId}
            className={cn(
              lettered ? "sr-only" : "mt-5 max-w-[20ch] text-balance text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl",
            )}
          >
            {heading}
          </h1>
        </div>

        <div
          ref={wrapRef}
          tabIndex={interactive ? 0 : undefined}
          role={interactive ? "group" : undefined}
          aria-label={interactive ? plotterLabel : undefined}
          aria-describedby={interactive && keyboardHint ? keysId : undefined}
          className={cn("group relative mt-5 w-full rounded-[calc(var(--radius)+12px)]", interactive && focus, "focus-visible:ring-offset-4")}
        >
          <Machine sheet={sheets.wide} refs={wideRefs} pens={penList} readout={readout} interactive={interactive} uid={`${uid}w`} className="hidden sm:block" />
          <Machine sheet={sheets.narrow} refs={narrowRefs} pens={penList} readout={readout} interactive={interactive} uid={`${uid}n`} className="block sm:hidden" />
          {interactive && (hint || keyboardHint) ? (
            <p className="mt-3 text-center font-mono text-[11px] uppercase leading-5 tracking-[0.16em] text-muted-foreground sm:text-xs">
              {hint ? (
                <span aria-hidden className="group-focus-visible:hidden">
                  {hint}
                </span>
              ) : null}
              {keyboardHint ? (
                <span id={keysId} className="hidden group-focus-visible:inline">
                  {keyboardHint}
                </span>
              ) : null}
            </p>
          ) : null}
        </div>

        <div className="mt-8 grid w-full gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-10">
          <p className="max-w-[36rem] text-pretty text-lg leading-relaxed text-muted-foreground">{subheading}</p>
          <div className="flex flex-wrap items-center gap-3">
            <a href={primaryAction.href} className={cn(action, focus, "border-transparent bg-primary text-primary-foreground hover:bg-primary/90")}>
              {primaryAction.label}
            </a>
            <a href={secondaryAction.href} className={cn(action, focus, "border-border bg-background text-foreground hover:bg-muted")}>
              {secondaryAction.label}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

type MachineRefs = {
  svg: React.RefObject<SVGSVGElement | null>;
  feed: React.RefObject<SVGGElement | null>;
  done: React.RefObject<SVGGElement | null>;
  rest: React.RefObject<SVGGElement | null>;
  ink: React.RefObject<SVGGElement | null>;
  gantry: React.RefObject<SVGGElement | null>;
  carriage: React.RefObject<SVGGElement | null>;
  ring: React.RefObject<SVGCircleElement | null>;
  shadow: React.RefObject<SVGCircleElement | null>;
  cap: React.RefObject<SVGCircleElement | null>;
  rack: React.RefObject<SVGGElement | null>;
  lcd: React.RefObject<SVGTextElement | null>;
};

function useMachineRefs(): MachineRefs {
  const svg = React.useRef<SVGSVGElement>(null);
  const feed = React.useRef<SVGGElement>(null);
  const done = React.useRef<SVGGElement>(null);
  const rest = React.useRef<SVGGElement>(null);
  const ink = React.useRef<SVGGElement>(null);
  const gantry = React.useRef<SVGGElement>(null);
  const carriage = React.useRef<SVGGElement>(null);
  const ring = React.useRef<SVGCircleElement>(null);
  const shadow = React.useRef<SVGCircleElement>(null);
  const cap = React.useRef<SVGCircleElement>(null);
  const rack = React.useRef<SVGGElement>(null);
  const lcd = React.useRef<SVGTextElement>(null);
  return React.useMemo(
    () => ({ svg, feed, done, rest, ink, gantry, carriage, ring, shadow, cap, rack, lcd }),
    [svg, feed, done, rest, ink, gantry, carriage, ring, shadow, cap, rack, lcd],
  );
}

type MachineProps = {
  sheet: Sheet;
  refs: MachineRefs;
  pens: string[];
  readout: boolean;
  interactive: boolean;
  uid: string;
  className: string;
};

/** Finished strokes as React renders them: the server frame and the calm (reduced motion) drawing. */
function StaticInk({ list }: { list: Stroke[] }) {
  return (
    <>
      {list.map((st, i) => {
        const n = st.pts.length;
        return (
          <g key={i}>
            <path
              d={pathD(st.pts)}
              fill="none"
              stroke="currentColor"
              strokeWidth={st.sw}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeOpacity={INK_OPACITY}
            />
            <circle cx={f1(st.pts[0])} cy={f1(st.pts[1])} r={(st.sw * BLOT_START).toFixed(2)} fill="currentColor" fillOpacity={INK_OPACITY} />
            <circle cx={f1(st.pts[n - 2])} cy={f1(st.pts[n - 1])} r={(st.sw * BLOT_END).toFixed(2)} fill="currentColor" fillOpacity={INK_OPACITY} />
          </g>
        );
      })}
    </>
  );
}

/** The plotter drawn in machine units: bed, pen rack, paper (two sheets for the feed), readout, gantry, carriage. */
function Machine({ sheet, refs, pens, readout, interactive, uid, className }: MachineProps) {
  const { g, ph, bh, strokes, first, slots, start } = sheet;
  const { w: W, paperX: PAPER_X, paperW: PAPER_W } = g;
  const clipId = `plt-clip-${uid}`;
  const dotsId = `plt-dots-${uid}`;
  const pen0 = penPaint(pens[0]);
  const pen0Style = pen0.color ? { color: pen0.color } : undefined;
  const paperRect = (y: number) => (
    <>
      <rect x={PAPER_X} y={y} width={PAPER_W} height={ph} rx={3} className="fill-background" />
      <rect x={PAPER_X} y={y} width={PAPER_W} height={ph} rx={3} fill={`url(#${dotsId})`} />
    </>
  );
  const lcdText = `X ${fmtMm(start[0])}  Y ${fmtMm(start[1])}  PEN UP  SHEET 01`;

  return (
    <svg
      ref={refs.svg}
      viewBox={`0 0 ${W} ${bh}`}
      aria-hidden
      focusable="false"
      className={cn("h-auto w-full select-none text-foreground", interactive && "cursor-crosshair touch-pan-y", className)}
      style={{ aspectRatio: `${W} / ${bh}` }}
    >
      <defs>
        <clipPath id={clipId}>
          <rect x={PAPER_X} y={PAPER_Y} width={PAPER_W} height={ph} rx={3} />
        </clipPath>
        <pattern id={dotsId} x={PAPER_X} y={PAPER_Y} width={24} height={24} patternUnits="userSpaceOnUse">
          <circle cx={12} cy={12} r={1.3} fill="currentColor" opacity={0.16} />
        </pattern>
      </defs>

      {/* the machine bed */}
      <rect x={1} y={1} width={W - 2} height={bh - 2} rx={26} className="fill-muted stroke-border" strokeWidth={2} />
      <path d={`M10 14V${bh - 14}M${W - 10} 14V${bh - 14}`} fill="none" stroke="currentColor" strokeOpacity={0.18} strokeWidth={3} strokeLinecap="round" />
      {[
        [26, 18],
        [W - 26, 18],
        [26, bh - 18],
        [W - 26, bh - 18],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={4} fill="currentColor" opacity={0.18} />
      ))}

      {/* pen rack: the pen in the carriage leaves its slot empty */}
      <g ref={refs.rack}>
        {slots.map(([x, y], i) => {
          const p = penPaint(pens[i]);
          return (
            <g key={i}>
              <circle cx={x} cy={y} r={14} className="fill-background" stroke="currentColor" strokeOpacity={0.25} strokeWidth={2} />
              <circle
                data-plt-slot={i}
                cx={x}
                cy={y}
                r={8.5}
                fill="currentColor"
                className={p.cls || undefined}
                style={p.color ? { color: p.color } : undefined}
                opacity={i === 0 ? 0 : 1}
              />
            </g>
          );
        })}
      </g>

      {/* paper; the drawing feeds up with it */}
      <rect x={PAPER_X + 3} y={PAPER_Y + 5} width={PAPER_W} height={ph} rx={3} fill="currentColor" opacity={0.08} />
      <g clipPath={`url(#${clipId})`}>
        <g ref={refs.feed}>
          {paperRect(PAPER_Y)}
          <rect x={PAPER_X} y={PAPER_Y + ph} width={PAPER_W} height={SHEET_GAP} className="fill-muted" />
          {paperRect(PAPER_Y + ph + SHEET_GAP)}
          <g ref={refs.done} className={pen0.cls || undefined} style={pen0Style}>
            <StaticInk list={strokes.slice(0, first)} />
          </g>
          <g ref={refs.rest} className={cn("plt-rest", pen0.cls)} style={pen0Style}>
            <StaticInk list={strokes.slice(first)} />
          </g>
          {/* live ink: written by the machine, never by React */}
          <g ref={refs.ink} />
        </g>
      </g>
      <rect x={PAPER_X} y={PAPER_Y} width={PAPER_W} height={ph} rx={3} fill="none" stroke="currentColor" strokeOpacity={0.14} strokeWidth={1.5} />

      {readout ? (
        <g>
          <rect x={PAPER_X} y={PAPER_Y + ph + 29 - g.lcdFont} width={g.lcdW} height={g.lcdFont * 2} rx={6} className="fill-foreground" opacity={0.92} />
          {/* the machine writes the readout straight into this text; a new first value mounts a fresh element,
              so React never updates a text node the machine has replaced */}
          <text
            key={lcdText}
            ref={refs.lcd}
            x={PAPER_X + g.lcdFont * 0.9}
            y={PAPER_Y + ph + 29 + g.lcdFont * 0.36}
            className="fill-background font-mono"
            fontSize={g.lcdFont}
            letterSpacing={g.lcdFont * 0.08}
          >
            {lcdText}
          </text>
        </g>
      ) : null}

      {/* gantry and carriage */}
      <g className="plt-head">
        <g ref={refs.gantry} transform={`translate(0 ${f1(start[1])})`}>
          <path d={`M14 -13H${W - 14}M14 13H${W - 14}`} stroke="currentColor" strokeOpacity={0.55} strokeWidth={4} strokeLinecap="round" />
          <rect x={2} y={-24} width={22} height={48} rx={6} className="fill-background stroke-border" strokeWidth={2} />
          <rect x={W - 24} y={-24} width={22} height={48} rx={6} className="fill-background stroke-border" strokeWidth={2} />
        </g>
        <g ref={refs.carriage} transform={`translate(${f1(start[0])} ${f1(start[1])})`}>
          <rect x={-30} y={-26} width={60} height={52} rx={9} className="fill-background" opacity={0.55} />
          <rect x={-30} y={-26} width={60} height={52} rx={9} fill="none" stroke="currentColor" strokeOpacity={0.6} strokeWidth={2.5} />
          <path d="M-30 -9H-22M22 -9H30M-30 9H-22M22 9H30" stroke="currentColor" strokeOpacity={0.5} strokeWidth={2} />
          <circle ref={refs.shadow} cx={6.5} cy={8.45} r={13} fill="currentColor" opacity={0.3} />
          <circle ref={refs.ring} r={12} className="fill-background" stroke="currentColor" strokeWidth={3} />
          <circle ref={refs.cap} r={7.5} fill="currentColor" className={pen0.cls || undefined} style={pen0Style} />
        </g>
      </g>
    </svg>
  );
}

export default PlotterHero;

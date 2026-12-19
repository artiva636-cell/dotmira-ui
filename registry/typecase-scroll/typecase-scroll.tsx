"use client";
/**
 * Type Case Scroll (Dotmira catalog)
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
import { useMotionValue, useMotionValueEvent, useScroll } from "motion/react";

import { cn } from "@/lib/utils";

/** Texts of the component itself, for other languages. */
export type TypecaseScrollLabels = {
  /** Small caption above the type case. */
  case: string;
  /** Small caption beside the heading, over the composing stick. */
  stick: string;
  /** Hint under the controls: what the pointer does. */
  hint: string;
  /** Accessible names of the controls. */
  previous: string;
  next: string;
  play: string;
  pause: string;
  /** Accessible name of the slider. */
  timeline: string;
  /** Words of the slider's spoken value: "Line 2 of 6, 14 of 38 words". */
  line: string;
  of: string;
  words: string;
};

export type TypecaseScrollProps = Omit<React.ComponentPropsWithoutRef<"section">, "children"> & {
  /**
   * The paragraph that is set by hand. Whitespace is collapsed; up to 480 characters are used (the text is cut at a
   * word boundary). Every distinct character gets its own cell in the type case, so letters of alphabetic scripts
   * (Latin, Cyrillic, Greek) work best; rare characters beyond 46 cells share one cell marked "…".
   */
  text?: string;
  /** Heading over the composing stick and the page. */
  heading?: string;
  /**
   * Scroll length of the whole section (CSS length). The stage stays pinned for this length minus one screen.
   * Viewport units (vh, svh, dvh, lvh) are counted in heights of the pinned stage. By default every line of the
   * paragraph gets three quarters of a screen.
   */
  height?: string;
  /** Texts of the component itself, for other languages. */
  labels?: Partial<TypecaseScrollLabels>;
  /**
   * The type can also be set by hand: drag across the stage to set or distribute it, click or tap for the next word,
   * point at a cell (or a set letter) to see where every copy of that letter went; buttons and a slider (arrow keys,
   * Page Up/Down, Home, End; a letter key traces that letter). Scrolling the page takes control back.
   * With false the section follows the scroll only.
   * @default true
   */
  interactive?: boolean;
  /**
   * When the visitor stops (or stays on the pinned stage without scrolling for a while), the paragraph sets itself
   * line by line, holds, goes back into the case and starts over. The pause button stops it.
   * @default true
   */
  autoPlay?: boolean;
  /** Extra classes for the outer `<section>`. */
  className?: string;
};

/** One distinct character of the text and its compartment in the case. */
type Cell = { label: string; kind: "glyph" | "space" | "other"; count: number };
type Script = {
  text: string;
  /** Graphemes of the text with single spaces between words. */
  words: string[][];
  cells: Cell[];
  /** Cell of every distinct grapheme ("" is the space). */
  cellOf: Map<string, number>;
};
/** One piece of metal type on its way: from its cell, through the stick, into the page. */
type Sort = {
  ch: string;
  cell: number;
  space: boolean;
  line: number;
  /** Advance width (px) before and after the line is justified. */
  w: number;
  justW: number;
  /** x inside the measure (px) before and after justification. */
  natX: number;
  justX: number;
  /** Departure from the case and arrival in the stick, in ticks. */
  d: number;
  a: number;
};
type Line = { just: number; drop: number; end: number; top: number };
type Layout = {
  /** The text this layout was built for (a new text renders nothing until it has its own layout). */
  script: Script;
  width: number;
  height: number;
  /** Case grid: cell size, columns and the grid's top left; cells[c] is the top left of cell c. */
  cell: number;
  cols: number;
  gridX: number;
  gridY: number;
  gridW: number;
  gridH: number;
  cells: { x: number; y: number }[];
  /** Font size and body height of the type, line pitch of the page. */
  font: number;
  body: number;
  pitch: number;
  measureX: number;
  measureW: number;
  stick: { x: number; y: number; w: number; h: number };
  /** Top of the type bodies in the stick. */
  stickY: number;
  sorts: Sort[];
  lines: Line[];
  /** Resting moments in ticks: the start, every set word, every line lowered into the page, the end. */
  rests: number[];
  /** Line resting moments (ends of the drops), for Page Up/Down and the calm replay. */
  lineRests: number[];
  /** For each rest: lines lowered and words set, for the slider's spoken value. */
  restInfo: { line: number; words: number }[];
  wordCount: number;
  total: number;
};
type Ui = { taken: number; rest: number };
type Engine = {
  onScroll: () => void;
  grab: () => void;
  scrub: (p: number) => void;
  drop: () => void;
  next: (wrap?: boolean) => void;
  prev: () => void;
  nextLine: () => void;
  prevLine: () => void;
  goTo: (rest: number) => void;
  toggle: () => void;
  setActive: (on: boolean) => void;
};

/* Timeline, in ticks: one tick between two sorts of a word. */
const FLY = 3.5; // flight of one sort from its cell to the stick
const JUST = 6; // the spaces widen until the line fills the measure
const DROP = 6; // the justified line is lowered into the page
const LINE_GAP = 2;
const INTRO = 3;
const OUTRO = 8;
const SCREENS_PER_LINE = 0.75;

/* Type: body height and line pitch in font sizes. */
const BODY = 1.24;
const PITCH = 1.5;

/* Playing by hand and by itself. */
const TICK_MS = 45; // the replay by itself: about three seconds a line
const DISTRIBUTE_MS = 3000; // everything goes back into the case
const HOLD_END_MS = 2600;
const HOLD_START_MS = 1200;
const CALM_STEP_MS = 1600;
const IDLE_HAND_MS = 3000;
const IDLE_SCROLL_MS = 3000;
const FIRST_START_MS = 400; // the first time the stage is in view the type starts setting almost at once
const BLEND_MS = 450;
const SNAP_MS = 240;
const SCROLL_TAKEBACK = 8;
const DRAG_SLOP = 6;
const TRACE_MS = 2600;

const MAX_SORTS = 480;
const MAX_CELLS = 48;
const MAX_THREADS = 48;
const VIEWPORT_LENGTH = /^\s*(\d*\.?\d+)\s*(?:vh|svh|dvh|lvh)\s*$/i;
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

const DEFAULT_TEXT =
  "Every line of this page was once set by hand. The compositor took each letter from its own small cell, " +
  "placed it in the stick, spread the spaces until the line was flush and lowered it into the page. " +
  "Scroll back and the type goes home.";

const DEFAULT_LABELS: TypecaseScrollLabels = {
  case: "Type case",
  stick: "Composing stick",
  hint: "Drag to set or distribute · click for the next word · point at a letter",
  previous: "Previous word",
  next: "Next word",
  play: "Set by itself",
  pause: "Pause",
  timeline: "Composition",
  line: "Line",
  of: "of",
  words: "words",
};

const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const inOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const smooth = (t: number) => t * t * (3 - 2 * t);

type Segmenter = { segment: (input: string) => Iterable<{ segment: string }> };

/** Graphemes of a string: a letter with its accents stays one sort. */
function graphemes(s: string): string[] {
  const Ctor = (Intl as unknown as { Segmenter?: new (locale?: string, o?: { granularity: string }) => Segmenter })
    .Segmenter;
  if (Ctor) {
    try {
      return Array.from(new Ctor(undefined, { granularity: "grapheme" }).segment(s), (x) => x.segment);
    } catch {
      /* fall through */
    }
  }
  return Array.from(s);
}

const RANKS = ["^\\p{Ll}", "^\\p{Lu}", "^\\p{L}", "^\\p{N}"].map((source) => {
  try {
    return new RegExp(source, "u");
  } catch {
    return null;
  }
});

/** Order of the cells: small letters, capitals, other letters, digits, then punctuation. */
function rankOf(ch: string): number {
  const i = RANKS.findIndex((re) => re?.test(ch));
  return i < 0 ? RANKS.length : i;
}

/** Words, cells and counts of the text. Frequent characters keep their own cells; the rest share "…". */
function readScript(input: string): Script {
  let text = input.replace(/\s+/g, " ").trim();
  let units = graphemes(text);
  if (units.length > MAX_SORTS) {
    let cut = MAX_SORTS;
    while (cut > 0 && units[cut] !== " ") cut--;
    units = units.slice(0, cut > 0 ? cut : MAX_SORTS);
    text = units.join("");
  }
  const words: string[][] = [];
  let word: string[] = [];
  for (const u of units) {
    if (u === " ") {
      if (word.length) words.push(word);
      word = [];
    } else word.push(u);
  }
  if (word.length) words.push(word);

  const freq = new Map<string, number>();
  for (const w of words) for (const ch of w) freq.set(ch, (freq.get(ch) ?? 0) + 1);
  const order = (a: string, b: string) => rankOf(a) - rankOf(b) || a.localeCompare(b);
  let own = [...freq.keys()];
  let rare: string[] = [];
  const room = MAX_CELLS - 2;
  if (own.length > room) {
    const byUse = [...own].sort((a, b) => (freq.get(b) ?? 0) - (freq.get(a) ?? 0) || order(a, b));
    own = byUse.slice(0, room);
    rare = byUse.slice(room);
  }
  own.sort(order);
  const cells: Cell[] = own.map((ch) => ({ label: ch, kind: "glyph", count: freq.get(ch) ?? 0 }));
  const cellOf = new Map<string, number>();
  own.forEach((ch, i) => cellOf.set(ch, i));
  if (rare.length) {
    const other = cells.length;
    cells.push({ label: "…", kind: "other", count: rare.reduce((n, ch) => n + (freq.get(ch) ?? 0), 0) });
    for (const ch of rare) cellOf.set(ch, other);
  }
  if (words.length > 1) {
    cellOf.set("", cells.length);
    cells.push({ label: "", kind: "space", count: words.length - 1 });
  }
  return { text, words, cells, cellOf };
}

/** Advance widths of every character in font sizes, from the font the type is drawn with. */
function measureWidths(probe: HTMLElement | null, script: Script): Map<string, number> {
  const out = new Map<string, number>();
  const chars = new Set<string>([" "]);
  for (const w of script.words) for (const ch of w) chars.add(ch);
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = document.createElement("canvas").getContext("2d");
  } catch {
    ctx = null;
  }
  if (ctx && probe) {
    const cs = getComputedStyle(probe);
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} 100px ${cs.fontFamily || "serif"}`;
  }
  for (const ch of chars) {
    const w = ctx ? ctx.measureText(ch).width / 100 : 0;
    out.set(ch, Number.isFinite(w) && w > 0 ? w : ch === " " ? 0.27 : 0.56);
  }
  return out;
}

type Box = { x: number; y: number; w: number; h: number };

/** Lines of words at font size `font`: greedy, a word longer than the measure is broken between letters. */
function wrap(words: string[][], widths: Map<string, number>, font: number, measure: number) {
  const adv = (ch: string) => (widths.get(ch) ?? 0.56) * font;
  const space = adv(" ");
  const lines: { words: string[][]; glue: boolean[] }[] = [];
  let cur: { words: string[][]; glue: boolean[] } = { words: [], glue: [] };
  let x = 0;
  const push = (w: string[], glue: boolean) => {
    const width = w.reduce((s, ch) => s + adv(ch), 0);
    const gap = cur.words.length && !glue ? space : 0;
    if (cur.words.length && x + gap + width > measure + 0.01) {
      lines.push(cur);
      cur = { words: [], glue: [] };
      x = 0;
      cur.words.push(w);
      cur.glue.push(false);
      x = width;
      return;
    }
    cur.words.push(w);
    cur.glue.push(Boolean(cur.words.length > 1 && glue));
    x += gap + width;
  };
  for (const w of words) {
    const width = w.reduce((s, ch) => s + adv(ch), 0);
    if (width <= measure) {
      push(w, false);
      continue;
    }
    let chunk: string[] = [];
    let cw = 0;
    let first = true;
    for (const ch of w) {
      if (chunk.length && cw + adv(ch) > measure) {
        push(chunk, !first);
        first = false;
        chunk = [];
        cw = 0;
      }
      chunk.push(ch);
      cw += adv(ch);
    }
    if (chunk.length) push(chunk, !first);
  }
  if (cur.words.length) lines.push(cur);
  return lines;
}

/** Positions of the case, the stick and the page in the stage, the font size that fits, and the timeline. */
function buildLayout(script: Script, widths: Map<string, number>, width: number, height: number, caseBox: Box, page: Box): Layout {
  // Case: the square cell size that fills the case box best.
  const n = Math.max(1, script.cells.length);
  let cols = 1;
  let cell = 0;
  for (let c = 1; c <= n; c++) {
    const size = Math.min(caseBox.w / c, caseBox.h / Math.ceil(n / c));
    if (size > cell) {
      cell = size;
      cols = c;
    }
  }
  cell = Math.max(8, Math.min(cell, 120));
  const rows = Math.ceil(n / cols);
  const gridW = cols * cell;
  const gridH = rows * cell;
  const gridX = caseBox.x + (caseBox.w - gridW) / 2;
  const gridY = caseBox.y + (caseBox.h - gridH) / 2;
  const cells = script.cells.map((_, i) => ({ x: gridX + (i % cols) * cell, y: gridY + Math.floor(i / cols) * cell }));

  // Page: the largest font size whose stick and lines fit the page box.
  const stickOf = (f: number) => f * BODY + f * 0.75;
  const headOf = (f: number) => stickOf(f) + f * 0.9;
  let font = Math.max(10, Math.min(52, page.w / 8, page.h / 5));
  let lines = wrap(script.words, widths, font, page.w);
  while (font > 10 && headOf(font) + lines.length * font * PITCH > page.h) {
    font -= 0.5;
    lines = wrap(script.words, widths, font, page.w);
  }
  const body = font * BODY;
  const pitch = font * PITCH;
  const stickH = stickOf(font);
  const stickY = page.y + (stickH - body) / 2;
  const pageTop = page.y + headOf(font);
  const pad = font * 0.35;
  const adv = (ch: string) => (widths.get(ch) ?? 0.56) * font;

  const sorts: Sort[] = [];
  const out: Line[] = [];
  const rests = [0];
  const lineRests: number[] = [];
  const restInfo = [{ line: 0, words: 0 }];
  let t = INTRO;
  let wordsSet = 0;
  lines.forEach((line, l) => {
    const first = sorts.length;
    let x = 0;
    let spaces = 0;
    line.words.forEach((w, k) => {
      // a short breath after the previous word, so nothing has left the case at a resting moment
      let d = k > 0 ? t + 0.4 : t;
      if (k > 0 && !line.glue[k]) {
        const sw = adv(" ");
        sorts.push({ ch: " ", cell: script.cellOf.get("") ?? 0, space: true, line: l, w: sw, justW: sw, natX: x, justX: x, d, a: d + FLY });
        x += sw;
        spaces++;
        d += 1;
      }
      for (const ch of w) {
        const cw = adv(ch);
        sorts.push({ ch, cell: script.cellOf.get(ch) ?? 0, space: false, line: l, w: cw, justW: cw, natX: x, justX: x, d, a: d + FLY });
        x += cw;
        d += 1;
      }
      t = d - 1 + FLY;
      if (!line.glue[k]) wordsSet++;
      rests.push(t);
      restInfo.push({ line: l, words: wordsSet });
    });
    // Justification: every space of the line gets an equal share of what is left of the measure (not the last line).
    const last = l === lines.length - 1;
    const extra = spaces > 0 && !last ? Math.min((page.w - x) / spaces, adv(" ") * 3) : 0;
    let jx = 0;
    for (let i = first; i < sorts.length; i++) {
      const s = sorts[i];
      s.justX = jx;
      if (s.space) s.justW = s.w + Math.max(0, extra);
      jx += s.justW;
    }
    const just = t;
    const drop = just + JUST;
    const end = drop + DROP;
    out.push({ just, drop, end, top: pageTop + l * pitch + (pitch - body) / 2 });
    rests.push(end);
    lineRests.push(end);
    restInfo.push({ line: l + 1, words: wordsSet });
    t = end + LINE_GAP;
  });
  const total = Math.max(1, (lines.length ? t - LINE_GAP : t) + OUTRO);
  rests.push(total);
  restInfo.push({ line: lines.length, words: wordsSet });
  return {
    script,
    width,
    height,
    cell,
    cols,
    gridX,
    gridY,
    gridW,
    gridH,
    cells,
    font,
    body,
    pitch,
    measureX: page.x,
    measureW: page.w,
    stick: { x: page.x - pad, y: page.y, w: page.w + pad * 2, h: stickH },
    stickY,
    sorts,
    lines: out,
    rests,
    lineRests,
    restInfo,
    wordCount: wordsSet,
    total,
  };
}

/** Where sort `s` is at tick `t`: top left (stage px), rotation, scale, opacity of the type and of its metal body. */
function sortAt(L: Layout, s: Sort, t: number, calm: boolean) {
  const line = L.lines[s.line];
  const sx = (k: number) => lerp(s.w, s.justW, k) / s.w;
  if (t < s.d) {
    const c = L.cells[s.cell];
    return { x: c.x + (L.cell - s.w) / 2, y: c.y + (L.cell - L.body) / 2, r: 0, k: 0.4, o: 0, b: 0, sx: 1, z: 1 };
  }
  if (t < s.a && !calm) {
    // Flight: an arc from the middle of the cell to the sort's place in the stick, tilting toward where it goes.
    const e = inOut(clamp01((t - s.d) / FLY));
    const c = L.cells[s.cell];
    const x0 = c.x + (L.cell - s.w) / 2;
    const y0 = c.y + (L.cell - L.body) / 2;
    const x1 = L.measureX + s.natX;
    const y1 = L.stickY;
    const lift = Math.hypot(x1 - x0, y1 - y0) * 0.28 + L.body;
    const cx = (x0 + x1) / 2;
    const cy = Math.min(y0, y1) - lift;
    const u = 1 - e;
    const s0 = Math.min(1, (L.cell * 0.46) / L.font);
    return {
      x: u * u * x0 + 2 * u * e * cx + e * e * x1,
      y: u * u * y0 + 2 * u * e * cy + e * e * y1,
      r: Math.sin(e * Math.PI) * 12 * Math.sign(x1 - x0 || 1),
      k: lerp(s0, 1, e),
      o: clamp01(e / 0.12),
      b: clamp01(e / 0.25),
      sx: 1,
      z: 3,
    };
  }
  if (t < line.just) return { x: L.measureX + s.natX, y: L.stickY, r: 0, k: 1, o: 1, b: 1, sx: 1, z: 2 };
  if (t < line.drop) {
    const e = calm ? 1 : smooth(clamp01((t - line.just) / JUST));
    return { x: L.measureX + lerp(s.natX, s.justX, e), y: L.stickY, r: 0, k: 1, o: 1, b: 1, sx: sx(e), z: 2 };
  }
  if (t < line.end && !calm) {
    const e = inOut(clamp01((t - line.drop) / DROP));
    return {
      x: L.measureX + s.justX,
      y: lerp(L.stickY, line.top, e),
      r: 0,
      k: 1,
      o: 1,
      b: 1 - clamp01((e - 0.45) / 0.5),
      sx: sx(1),
      z: 2,
    };
  }
  return { x: L.measureX + s.justX, y: line.top, r: 0, k: 1, o: 1, b: 0, sx: sx(1), z: 1 };
}

function watchReducedMotion(onChange: () => void) {
  const mq = window.matchMedia(REDUCED_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function usePrefersReducedMotion(): boolean {
  return React.useSyncExternalStore(
    watchReducedMotion,
    () => window.matchMedia(REDUCED_QUERY).matches,
    () => false,
  );
}

/** Offset of `el` inside `root` in CSS px (offsets are not affected by a zoom or transform of an ancestor). */
function boxIn(el: HTMLElement, root: HTMLElement): Box | null {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = el;
  while (node && node !== root) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  if (node !== root) return null;
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

/* Layout of the frame in container units of the pinned stage: case beside the page on a landscape stage of 40rem and
 * more, case above the page on a phone. The case and the page are empty boxes measured by the component; the type is
 * drawn in layers over them in the stage's own pixels. */
const CSS = `
.dm-tcs-stage{container-type:size}
.dm-tcs-frame{box-sizing:border-box;display:flex;width:100%;height:100%;flex-direction:column;gap:2.5cqh;padding:4cqh 5cqw 3cqh}
.dm-tcs-case{display:flex;flex:0 0 34%;min-height:0;flex-direction:column;gap:.5rem}
.dm-tcs-right{display:flex;flex:1 1 0;min-width:0;min-height:0;flex-direction:column;gap:.75rem}
.dm-tcs-stage[data-on]{cursor:grab;touch-action:pan-y;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.dm-tcs-stage[data-on] [data-tcs-ui]{cursor:auto;-webkit-user-select:text;user-select:text}
.dm-tcs-stage[data-drag],.dm-tcs-stage[data-drag] [data-tcs-ui]{cursor:grabbing}
.dm-tcs-sort{position:absolute;left:0;top:0;transform-origin:50% 50%;will-change:transform,opacity}
.dm-tcs-face{transition:color .2s ease-out}
.dm-tcs-cell{transition:transform .18s ease-out,background-color .18s ease-out,border-color .18s ease-out,color .18s ease-out}
.dm-tcs-cell[data-hover]{transform:scale(1.07);z-index:1}
.dm-tcs-cell[data-empty] .dm-tcs-cellface{opacity:.28}
.dm-tcs-hint{opacity:.35}
@keyframes dm-tcs-hint{0%,100%{opacity:.18}50%{opacity:.7}}
@keyframes dm-tcs-lift{0%,100%{transform:translateY(0)}50%{transform:translateY(-9%)}}
.dm-tcs-stage[data-live] .dm-tcs-hint{animation:dm-tcs-hint 2.4s ease-in-out infinite}
.dm-tcs-stage[data-live] .dm-tcs-cell[data-next] .dm-tcs-cellface{animation:dm-tcs-lift 2.4s ease-in-out infinite}
@container (min-width: 40rem) and (min-aspect-ratio: 1/1){
.dm-tcs-frame{flex-direction:row;gap:5cqw;padding:7cqh 5cqw 6cqh}
.dm-tcs-case{flex:0 0 38%}
}
@media (prefers-reduced-motion: reduce){.dm-tcs-face,.dm-tcs-cell{transition:none}.dm-tcs-cell[data-hover]{transform:none}.dm-tcs-stage .dm-tcs-hint,.dm-tcs-stage .dm-tcs-cellface{animation:none!important}}
`;

/**
 * «Type case»: a pinned stage with a printer's type case on one side and a page on the other. Scrolling sets the
 * paragraph by hand: every letter flies out of the compartment of its own character (the same letters always come
 * from the same cell, whose count goes down), lands in the composing stick beside the previous one, the spaces of a
 * full line widen until it is flush with the measure, and the justified line is lowered into the page, where the
 * metal bodies fade and the letters stay. Scrolling back distributes the type into the case again.
 *
 * The stage answers the pointer too (`interactive`): dragging sets or distributes the type, a click or a tap sets the
 * next word, pointing at a cell or a set letter lights every copy of that letter and draws threads from the cell to
 * them; buttons and a slider work from the keyboard. When the visitor stops, the paragraph sets itself (`autoPlay`),
 * goes back into the case and starts over. With reduced motion every sort appears in place without flying.
 *
 * Colours come from theme utilities only (bg-muted, text-foreground, stroke-primary…), right in Tailwind CSS v3 (bare
 * HSL tokens) and v4 projects in a light and a dark theme. The type uses the project's serif font (`font-serif`).
 * The section follows the window's own scrolling: place it in the normal flow of the page, not inside an element with
 * its own scrollbar, where the stage cannot be pinned.
 */
export function TypecaseScroll({
  text = DEFAULT_TEXT,
  heading = "Set by hand",
  height,
  labels: labelsProp,
  interactive = true,
  autoPlay = true,
  className,
  style,
  ...rest
}: TypecaseScrollProps) {
  const reduced = usePrefersReducedMotion();
  const labels = React.useMemo<TypecaseScrollLabels>(() => ({ ...DEFAULT_LABELS, ...labelsProp }), [labelsProp]);
  const script = React.useMemo(() => readScript(text), [text]);

  const sectionRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const caseRef = React.useRef<HTMLDivElement>(null);
  const pageRef = React.useRef<HTMLDivElement>(null);
  const probeRef = React.useRef<HTMLSpanElement>(null);
  const sortRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const bodyRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const faceRefs = React.useRef<(HTMLSpanElement | null)[]>([]);
  const drawn = React.useRef<string[]>([]);
  const ghostRefs = React.useRef<(HTMLSpanElement | null)[]>([]);
  const threadRef = React.useRef<SVGPathElement>(null);
  const pendingRef = React.useRef<SVGPathElement>(null);
  const dotRef = React.useRef<SVGPathElement>(null);
  const barRef = React.useRef<HTMLDivElement>(null);
  const knobRef = React.useRef<HTMLDivElement>(null);
  const layoutRef = React.useRef<Layout | null>(null);
  const reducedRef = React.useRef(reduced);
  const settingsRef = React.useRef({ interactive, autoPlay });
  reducedRef.current = reduced;
  settingsRef.current = { interactive, autoPlay };
  /** Centres of the sorts drawn last (stage px) and whether they have left the case. */
  const centresRef = React.useRef<{ x: number; y: number; out: boolean }[]>([]);
  const scrollRef = React.useRef({ p: 0 });
  const engineRef = React.useRef<Engine | null>(null);
  const hoverRef = React.useRef(-1);

  const [measured, setLayout] = React.useState<Layout | null>(null);
  const layout = measured && measured.script === script ? measured : null;
  const [ui, setUi] = React.useState<Ui>({ taken: 0, rest: 0 });
  const [stageHeight, setStageHeight] = React.useState(0);
  const [inView, setInView] = React.useState(false);
  const [pageVisible, setPageVisible] = React.useState(true);
  const [playing, setPlaying] = React.useState(false);
  const [hover, setHoverState] = React.useState(-1);

  const progress = useMotionValue(0);
  const { scrollY } = useScroll();

  /** Threads from the traced cell to every copy of its letter: to where it is now once it has left the case, and
   *  (fainter) to its place in the proof while it still waits in the cell. */
  const drawThreads = React.useCallback(() => {
    const L = layoutRef.current;
    const path = threadRef.current;
    const pending = pendingRef.current;
    const dots = dotRef.current;
    if (!path || !pending || !dots) return;
    const c = hoverRef.current;
    if (!L || c < 0 || !L.cells[c]) {
      path.setAttribute("d", "");
      pending.setAttribute("d", "");
      dots.setAttribute("d", "");
      return;
    }
    const x0 = L.cells[c].x + L.cell / 2;
    const y0 = L.cells[c].y + L.cell / 2;
    const r = Math.max(1.5, L.font * 0.07);
    const curve = (x: number, y: number) =>
      `M${x0.toFixed(1)} ${y0.toFixed(1)}Q${((x0 + x) / 2).toFixed(1)} ${(Math.min(y0, y) - Math.abs(x - x0) * 0.12).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
    let d = "";
    let q = "";
    let o = "";
    let count = 0;
    L.sorts.forEach((s, i) => {
      if (s.cell !== c || count >= MAX_THREADS) return;
      count++;
      const at = centresRef.current[i];
      if (at && at.out) {
        const y = at.y + L.body * 0.38;
        d += curve(at.x, y);
        o += `M${(at.x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
      } else {
        const x = L.measureX + s.justX + s.justW / 2;
        q += curve(x, L.lines[s.line].top + L.body * 0.88);
      }
    });
    path.setAttribute("d", d);
    pending.setAttribute("d", q);
    dots.setAttribute("d", o);
  }, []);

  /** Lights the copies of the traced letter (imperatively: hundreds of sorts, no re-render). */
  const setHover = React.useCallback(
    (c: number) => {
      if (hoverRef.current === c) return;
      hoverRef.current = c;
      setHoverState(c);
      const L = layoutRef.current;
      if (L) {
        L.sorts.forEach((s, i) => {
          const on = c >= 0 && s.cell === c;
          for (const el of [faceRefs.current[i], ghostRefs.current[i]]) {
            if (!el) continue;
            if (on) el.setAttribute("data-hl", "");
            else el.removeAttribute("data-hl");
          }
        });
      }
      drawThreads();
    },
    [drawThreads],
  );

  /** Draws the moment `p` (0…1): every sort, the slider and the threads directly; the counts through state. */
  const apply = React.useCallback(
    (p: number) => {
      const L = layoutRef.current;
      if (barRef.current) barRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      if (knobRef.current) knobRef.current.style.left = `${(p * 100).toFixed(3)}%`;
      if (!L) return;
      const calm = reducedRef.current;
      const t = p * L.total;
      let taken = 0;
      const cache = drawn.current;
      L.sorts.forEach((s, i) => {
        if (t >= s.d) taken = i + 1;
        const at = sortAt(L, s, t, calm);
        centresRef.current[i] = { x: at.x + s.w / 2, y: at.y + L.body / 2, out: t >= s.d };
        const el = sortRefs.current[i];
        if (!el) return;
        const tf = `translate3d(${at.x.toFixed(2)}px,${at.y.toFixed(2)}px,0) rotate(${at.r.toFixed(2)}deg) scale(${at.k.toFixed(4)})`;
        const key = `${tf}|${at.o.toFixed(3)}|${at.b.toFixed(3)}|${at.sx.toFixed(4)}|${at.z}`;
        if (cache[i] === key) return;
        cache[i] = key;
        el.style.transform = tf;
        el.style.opacity = at.o.toFixed(3);
        el.style.zIndex = String(at.z);
        const body = bodyRefs.current[i];
        if (body) {
          body.style.opacity = at.b.toFixed(3);
          if (s.space) body.style.transform = `scaleX(${at.sx.toFixed(4)})`;
        }
      });
      centresRef.current.length = L.sorts.length;
      let rest = 0;
      for (let k = 0; k < L.rests.length; k++) if (L.rests[k] <= t + 1e-6) rest = k;
      setUi((prev) => (prev.taken === taken && prev.rest === rest ? prev : { taken, rest }));
      if (hoverRef.current >= 0) drawThreads();
    },
    [drawThreads],
  );

  // Progress of the pinned range from the section's own rectangles on every window scroll. While the type is set by
  // hand the engine decides what to draw (a real scroll hands control back to the page).
  const syncProgress = React.useCallback(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    const box = section.getBoundingClientRect();
    const range = box.height - stage.getBoundingClientRect().height;
    const p = range > 0 ? clamp01(-box.top / range) : box.top <= 0 ? 1 : 0;
    scrollRef.current = { p };
    if (engineRef.current) engineRef.current.onScroll();
    else progress.set(p);
  }, [progress]);

  // The engine of playing by hand and by itself. Created once; reads the layout and the settings through refs.
  React.useEffect(() => {
    let raf = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let tween: { from: number; to: number | null; start: number; dur: number; ease: (k: number) => number; done?: () => void } | null = null;
    let mode: "scroll" | "hand" = "scroll";
    let handY = 0;
    let paused = false;
    let chosen = false; // play was pressed: runs even when autoPlay is off
    let active = false;
    let started = false; // the replay has started by itself at least once
    let dragging = false;

    const calm = () => reducedRef.current;
    const L = () => layoutRef.current;
    const restsP = () => {
      const l = L();
      return l ? l.rests.map((r) => r / l.total) : [0, 1];
    };
    const lineRestsP = () => {
      const l = L();
      return l ? [0, ...l.lineRests.map((r) => r / l.total), 1] : [0, 1];
    };
    const clearTimer = () => {
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
    };
    const cancelTween = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      tween = null;
    };
    const wanted = () => settingsRef.current.autoPlay || chosen;
    const showPlaying = () => setPlaying(mode === "hand" && !paused && wanted());
    const frame = (now: number) => {
      raf = 0;
      if (!tween) return;
      const k = clamp01((now - tween.start) / tween.dur);
      const to = tween.to ?? scrollRef.current.p;
      progress.set(tween.from + (to - tween.from) * tween.ease(k));
      if (k < 1) {
        raf = requestAnimationFrame(frame);
        return;
      }
      const done = tween.done;
      tween = null;
      done?.();
    };
    /** Glides the progress to `to` (null: to the scroll's own progress, following it). */
    const tweenTo = (to: number | null, dur: number, done?: () => void, ease: (k: number) => number = inOut) => {
      cancelTween();
      const from = progress.get();
      const target = to ?? scrollRef.current.p;
      if (dur <= 0 || Math.abs(target - from) < 1e-5) {
        progress.set(target);
        done?.();
        return;
      }
      tween = { from, to, start: performance.now(), dur, ease, done };
      raf = requestAnimationFrame(frame);
    };
    const wait = (ms: number, next: () => void) => {
      clearTimer();
      timer = setTimeout(() => {
        timer = undefined;
        next();
      }, ms);
    };
    const canRun = () => mode === "hand" && !paused && active && !dragging && wanted();
    /** Steps of the time it takes to travel from the current moment to `to`. */
    const ticksTo = (to: number) => Math.abs(to - progress.get()) * (L()?.total ?? 1);

    /** The paragraph sets itself to the end, holds, goes back into the case and starts over. */
    const autoStep = () => {
      if (!canRun()) return;
      const p = progress.get();
      if (p >= 0.999) {
        tweenTo(0, calm() ? 0 : DISTRIBUTE_MS, () => wait(HOLD_START_MS, autoStep));
        return;
      }
      if (calm()) {
        const next = lineRestsP().find((r) => r > p + 1e-4) ?? 1;
        tweenTo(next, 0, () => wait(next >= 0.999 ? HOLD_END_MS : CALM_STEP_MS, autoStep));
        return;
      }
      tweenTo(1, ticksTo(1) * TICK_MS, () => wait(HOLD_END_MS, autoStep), (k) => k);
    };
    /** After the visitor's last action the type goes on by itself after a pause. */
    const settle = () => {
      clearTimer();
      if (canRun()) wait(IDLE_HAND_MS, autoStep);
    };
    /** Stage on screen and the page still: after a while the paragraph sets itself. */
    const armIdle = () => {
      clearTimer();
      const s = settingsRef.current;
      if (mode !== "scroll" || !s.autoPlay || paused || !active) return;
      // the first start comes quickly, so nobody looks at an empty composing stick; later, after the visitor's own
      // scrolling, the type waits longer before it takes over again
      wait(started ? IDLE_SCROLL_MS : FIRST_START_MS, () => {
        const stage = stageRef.current;
        if (mode !== "scroll" || tween || !stage) return;
        const box = stage.getBoundingClientRect();
        const seen = Math.min(box.bottom, window.innerHeight) - Math.max(box.top, 0);
        if (box.height <= 0 || seen < box.height * 0.6) {
          armIdle();
          return;
        }
        started = true;
        takeOver();
        showPlaying();
        autoStep();
      });
    };
    const takeOver = () => {
      clearTimer();
      handY = window.scrollY;
      mode = "hand";
    };
    const byHand = () => {
      takeOver();
      chosen = false;
      showPlaying();
    };
    const timeTo = (to: number) => (calm() ? 0 : Math.round(Math.min(1100, Math.max(280, ticksTo(to) * 40))));

    const engine: Engine = {
      onScroll() {
        if (mode === "hand") {
          if (Math.abs(window.scrollY - handY) <= SCROLL_TAKEBACK) return;
          mode = "scroll";
          chosen = false;
          showPlaying();
          clearTimer();
          tweenTo(null, calm() ? 0 : BLEND_MS);
        } else if (!tween) progress.set(scrollRef.current.p);
        armIdle();
      },
      grab() {
        byHand();
        cancelTween();
        dragging = true;
      },
      scrub(p) {
        progress.set(clamp01(p));
      },
      drop() {
        dragging = false;
        const p = progress.get();
        const near = restsP().reduce((a, b) => (Math.abs(b - p) < Math.abs(a - p) ? b : a), 0);
        tweenTo(near, calm() ? 0 : SNAP_MS, settle);
      },
      next(wrap = true) {
        byHand();
        const p = progress.get();
        const next = restsP().find((r) => r > p + 1e-4);
        if (next !== undefined) tweenTo(next, timeTo(next), settle);
        else if (wrap) tweenTo(0, calm() ? 0 : DISTRIBUTE_MS * 0.6, settle);
        else settle();
      },
      prev() {
        byHand();
        const p = progress.get();
        const prev = restsP().filter((r) => r < p - 1e-4).pop();
        if (prev !== undefined) tweenTo(prev, timeTo(prev), settle);
        else settle();
      },
      nextLine() {
        byHand();
        const p = progress.get();
        const next = lineRestsP().find((r) => r > p + 1e-4);
        if (next !== undefined) tweenTo(next, calm() ? 0 : 700, settle);
        else settle();
      },
      prevLine() {
        byHand();
        const p = progress.get();
        const prev = lineRestsP().filter((r) => r < p - 1e-4).pop();
        if (prev !== undefined) tweenTo(prev, calm() ? 0 : 700, settle);
        else settle();
      },
      goTo(k) {
        byHand();
        const all = restsP();
        const to = all[Math.max(0, Math.min(all.length - 1, k))];
        tweenTo(to, calm() ? 0 : Math.round(Math.min(1400, Math.max(300, ticksTo(to) * 6))), settle);
      },
      toggle() {
        if (mode === "hand" && !paused && wanted()) {
          paused = true;
          clearTimer();
          cancelTween();
          showPlaying();
          return;
        }
        paused = false;
        takeOver();
        chosen = true;
        showPlaying();
        cancelTween();
        autoStep();
      },
      setActive(on) {
        active = on;
        if (!on) {
          clearTimer();
          if (mode === "hand") cancelTween();
        } else if (mode === "hand") settle();
        else armIdle();
      },
    };
    engineRef.current = engine;
    return () => {
      engineRef.current = null;
      cancelTween();
      clearTimer();
    };
  }, [progress]);

  useMotionValueEvent(scrollY, "change", syncProgress);
  useMotionValueEvent(progress, "change", apply);

  // Measure the case and the page, fit the type and build the timeline; again on resize and when fonts arrive.
  useIsomorphicLayoutEffect(() => {
    const stage = stageRef.current;
    const caseEl = caseRef.current;
    const page = pageRef.current;
    if (!stage || !caseEl || !page) return;
    let frame = 0;
    const measure = () => {
      const width = stage.offsetWidth;
      const h = stage.offsetHeight;
      const cb = boxIn(caseEl, stage);
      const pb = boxIn(page, stage);
      if (!width || !h || !cb || !pb || cb.w < 8 || cb.h < 8 || pb.w < 8 || pb.h < 8) return;
      const next = buildLayout(script, measureWidths(probeRef.current, script), width, h, cb, pb);
      layoutRef.current = next;
      drawn.current = [];
      setLayout(next);
      setStageHeight(h);
    };
    measure();
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    ro?.observe(stage);
    ro?.observe(caseEl);
    ro?.observe(page);
    const fonts = typeof document !== "undefined" ? document.fonts : undefined;
    let alive = true;
    fonts?.ready.then(() => alive && schedule()).catch(() => {});
    fonts?.addEventListener?.("loadingdone", schedule);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      ro?.disconnect();
      fonts?.removeEventListener?.("loadingdone", schedule);
    };
  }, [script]);

  // A new layout or motion setting redraws every sort; the traced letter is lit again on the new elements.
  useIsomorphicLayoutEffect(() => {
    drawn.current = [];
    apply(progress.get());
    const c = hoverRef.current;
    hoverRef.current = -2;
    setHover(c);
  }, [layout, reduced, apply, setHover, progress]);
  useIsomorphicLayoutEffect(syncProgress, [stageHeight, layout, syncProgress]);

  // The replay by itself and the idle hints run only while the section is on screen and the tab is visible.
  React.useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const onVisibility = () => setPageVisible(!document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver === "undefined") setInView(true);
    else {
      io = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)));
      io.observe(section);
    }
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      io?.disconnect();
    };
  }, []);
  React.useEffect(() => {
    engineRef.current?.setActive(inView && pageVisible);
  }, [inView, pageVisible]);
  const live = inView && pageVisible && !reduced;

  // Tracing for a tap or a letter key: the letter stays lit for a while.
  const traceTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const traceFor = React.useCallback(
    (c: number) => {
      if (traceTimer.current !== undefined) clearTimeout(traceTimer.current);
      setHover(c);
      traceTimer.current = setTimeout(() => {
        traceTimer.current = undefined;
        setHover(-1);
      }, TRACE_MS);
    },
    [setHover],
  );
  React.useEffect(
    () => () => {
      if (traceTimer.current !== undefined) clearTimeout(traceTimer.current);
    },
    [],
  );
  React.useEffect(() => {
    if (!interactive) setHover(-1);
  }, [interactive, setHover]);

  /** The pointer in stage px: a host that scales the preview (CSS zoom, transform) is divided out. */
  const toStage = (e: React.PointerEvent) => {
    const stage = stageRef.current;
    if (!stage) return null;
    const box = stage.getBoundingClientRect();
    const scale = stage.offsetWidth > 0 && box.width > 0 ? box.width / stage.offsetWidth : 1;
    return { x: (e.clientX - box.left) / scale, y: (e.clientY - box.top) / scale, scale };
  };
  /** The cell under the point, or the cell of the nearest letter that has left the case. */
  const pickAt = (x: number, y: number) => {
    const L = layoutRef.current;
    if (!L) return -1;
    if (x >= L.gridX && x < L.gridX + L.gridW && y >= L.gridY && y < L.gridY + L.gridH) {
      const c = Math.floor((y - L.gridY) / L.cell) * L.cols + Math.floor((x - L.gridX) / L.cell);
      return c < L.cells.length ? c : -1;
    }
    // A letter that has left the case where it is now, one still in the case by its place in the proof.
    let best = -1;
    let bestD = Math.max(16, L.font * 1.1);
    L.sorts.forEach((s, i) => {
      if (s.space) return;
      const at = centresRef.current[i];
      const px = at && at.out ? at.x : L.measureX + s.justX + s.w / 2;
      const py = at && at.out ? at.y : L.lines[s.line].top + L.body / 2;
      const dist = Math.hypot(px - x, py - y);
      if (dist < bestD) {
        bestD = dist;
        best = s.cell;
      }
    });
    return best;
  };

  // Drag across the stage to set (right or down) or distribute (left or up) the type, click or tap for the next word,
  // point at a cell or a letter to trace it. A finger that moves up or down still scrolls the page (pan-y).
  const dragRef = React.useRef<{ id: number; x0: number; y0: number; p0: number; touch: boolean; moved: boolean } | null>(null);
  const savedSelect = React.useRef<string | null>(null);
  const lockSelection = (on: boolean) => {
    const root = document.documentElement;
    if (on && savedSelect.current === null) {
      savedSelect.current = root.style.userSelect;
      root.style.userSelect = "none";
      root.style.setProperty("-webkit-user-select", "none");
    } else if (!on && savedSelect.current !== null) {
      root.style.userSelect = savedSelect.current;
      root.style.setProperty("-webkit-user-select", savedSelect.current);
      savedSelect.current = null;
    }
  };
  React.useEffect(() => () => lockSelection(false), []);
  const endDrag = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    dragRef.current = null;
    stageRef.current?.removeAttribute("data-drag");
    lockSelection(false);
    if (drag.moved) engineRef.current?.drop();
    else if (!cancelled) {
      if (drag.touch) {
        const at = toStage(e);
        const c = at ? pickAt(at.x, at.y) : -1;
        if (c >= 0) traceFor(c);
      }
      engineRef.current?.next();
    }
  };
  const stageHandlers = interactive
    ? {
        onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          if ((e.target as Element).closest?.("[data-tcs-ui]")) return;
          dragRef.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, p0: progress.get(), touch: e.pointerType === "touch", moved: false };
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            /* capture is a convenience: the drag still works inside the stage */
          }
        },
        onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
          const drag = dragRef.current;
          if (drag && drag.id === e.pointerId) {
            const dx = e.clientX - drag.x0;
            const dy = e.clientY - drag.y0;
            if (!drag.moved) {
              const far = drag.touch ? Math.abs(dx) > DRAG_SLOP && Math.abs(dx) > Math.abs(dy) : Math.hypot(dx, dy) > DRAG_SLOP;
              if (far) {
                drag.moved = true;
                drag.x0 = e.clientX;
                drag.y0 = e.clientY;
                drag.p0 = progress.get();
                engineRef.current?.grab();
                stageRef.current?.setAttribute("data-drag", "");
                lockSelection(true);
              }
            }
            if (drag.moved) {
              const L = layoutRef.current;
              const at = toStage(e);
              if (!L || !at) return;
              const forward = (e.clientX - drag.x0 + (drag.touch ? 0 : e.clientY - drag.y0)) / at.scale;
              // Half the stage width of travel sets about one line.
              const perLine = L.total / Math.max(1, L.lines.length);
              engineRef.current?.scrub(drag.p0 + (forward / Math.max(1, L.width * 0.5)) * (perLine / L.total));
              setHover(-1);
              return;
            }
          }
          if (e.pointerType === "touch") return;
          const at = toStage(e);
          if (!at) return;
          // the pointer takes over from a tap or a letter key: their timer must not clear what it points at
          if (traceTimer.current !== undefined) {
            clearTimeout(traceTimer.current);
            traceTimer.current = undefined;
          }
          setHover(pickAt(at.x, at.y));
        },
        onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
          endDrag(e, false);
        },
        onPointerCancel(e: React.PointerEvent<HTMLDivElement>) {
          endDrag(e, true);
        },
        onPointerLeave(e: React.PointerEvent<HTMLDivElement>) {
          if (e.pointerType !== "touch" && (!dragRef.current || dragRef.current.id !== e.pointerId)) setHover(-1);
        },
      }
    : {};

  // The slider: press or drag along it to set the moment; arrows step a word, Page Up/Down a line, Home and End jump,
  // a letter key traces that letter.
  const trackRef = React.useRef<HTMLDivElement>(null);
  const seekRef = React.useRef<number | null>(null);
  const seek = (e: React.PointerEvent) => {
    const box = trackRef.current?.getBoundingClientRect();
    if (!box || box.width <= 0) return;
    engineRef.current?.scrub((e.clientX - box.left) / box.width);
  };
  const onTrackKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const engine = engineRef.current;
    const L = layoutRef.current;
    if (!engine) return;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") engine.next(false);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") engine.prev();
    else if (e.key === "PageDown") engine.nextLine();
    else if (e.key === "PageUp") engine.prevLine();
    else if (e.key === "Home") engine.goTo(0);
    else if (e.key === "End") engine.goTo((L?.rests.length ?? 1) - 1);
    else if (e.key.length >= 1 && !e.ctrlKey && !e.metaKey && !e.altKey && graphemes(e.key).length === 1) {
      const c = script.cellOf.get(e.key === " " ? "" : e.key) ?? script.cellOf.get(e.key.toLowerCase()) ?? script.cellOf.get(e.key.toUpperCase());
      if (c === undefined) return;
      traceFor(c);
    } else return;
    e.preventDefault();
  };

  const lineCount = layout?.lines.length ?? 6;
  const screens = height ? VIEWPORT_LENGTH.exec(height) : null;
  const perScreens = 1 + 0.4 + lineCount * SCREENS_PER_LINE;
  const sectionHeight = height
    ? screens && stageHeight > 0
      ? Math.max(1, Number(screens[1]) / 100) * stageHeight
      : height
    : stageHeight > 0
      ? perScreens * stageHeight
      : `${(perScreens * 100).toFixed(0)}svh`;

  // Sorts still in each cell.
  const left = React.useMemo(() => {
    const out = script.cells.map((c) => c.count);
    if (layout) for (let i = 0; i < ui.taken && i < layout.sorts.length; i++) out[layout.sorts[i].cell]--;
    return out;
  }, [script, layout, ui.taken]);
  const nextSort = layout && ui.taken < layout.sorts.length ? layout.sorts[ui.taken] : null;
  const info = layout?.restInfo[ui.rest] ?? { line: 0, words: 0 };
  const sliderText = `${labels.line} ${Math.min(info.line + 1, lineCount)} ${labels.of} ${lineCount}, ${info.words} ${labels.of} ${layout?.wordCount ?? 0} ${labels.words}`;
  const hintArc = (() => {
    if (!layout || ui.taken > 0 || !layout.sorts.length) return null;
    const s = layout.sorts[0];
    const c = layout.cells[s.cell];
    const x0 = c.x + layout.cell / 2;
    const y0 = c.y + layout.cell / 2;
    const x1 = layout.measureX + s.w / 2;
    const y1 = layout.stickY + layout.body / 2;
    const cy = Math.min(y0, y1) - Math.hypot(x1 - x0, y1 - y0) * 0.28 - layout.body;
    return { d: `M${x0} ${y0}Q${(x0 + x1) / 2} ${cy} ${x1} ${y1}`, x1, y1 };
  })();

  return (
    <section ref={sectionRef} {...rest} className={cn("relative w-full", className)} style={{ ...style, height: sectionHeight }}>
      <style>{CSS}</style>
      <div
        ref={stageRef}
        data-live={live ? "" : undefined}
        data-on={interactive ? "" : undefined}
        className="dm-tcs-stage sticky top-0 isolate h-svh w-full overflow-hidden bg-background text-foreground"
        {...stageHandlers}
      >
        <div className="dm-tcs-frame">
          <div className="dm-tcs-case">
            <p aria-hidden="true" className="truncate font-mono text-[11px] uppercase tracking-[0.25em] text-muted-foreground">
              {labels.case}
            </p>
            <div ref={caseRef} className="relative min-h-0 flex-1" />
          </div>
          <div className="dm-tcs-right">
            <div data-tcs-ui="" className="flex min-w-0 items-baseline justify-between gap-4">
              <h2 className="min-w-0 truncate font-sans text-lg font-semibold tracking-tight sm:text-xl">{heading}</h2>
              <p aria-hidden="true" className="hidden shrink-0 font-mono text-[11px] uppercase tracking-[0.25em] text-muted-foreground sm:block">
                {labels.stick}
              </p>
            </div>
            <div ref={pageRef} className="relative min-h-0 flex-1" />
            {interactive ? (
              <div data-tcs-ui="" className="flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5">
                  <ControlButton label={labels.previous} onClick={() => engineRef.current?.prev()}>
                    <path d="M3 2.5v7" strokeWidth={1.6} className="stroke-current" />
                    <path d="M9.5 2.6v6.8L4.6 6z" className="fill-current" />
                  </ControlButton>
                  <ControlButton label={playing ? labels.pause : labels.play} onClick={() => engineRef.current?.toggle()}>
                    {playing ? (
                      <path d="M3.6 2.6h1.6v6.8H3.6zM6.8 2.6h1.6v6.8H6.8z" className="fill-current" />
                    ) : (
                      <path d="M3.8 2.4v7.2L9.6 6z" className="fill-current" />
                    )}
                  </ControlButton>
                  <ControlButton label={labels.next} onClick={() => engineRef.current?.next()}>
                    <path d="M2.5 2.6v6.8L7.4 6z" className="fill-current" />
                    <path d="M9 2.5v7" strokeWidth={1.6} className="stroke-current" />
                  </ControlButton>
                  <div
                    ref={trackRef}
                    role="slider"
                    tabIndex={0}
                    aria-label={labels.timeline}
                    aria-valuemin={0}
                    aria-valuemax={Math.max(0, (layout?.rests.length ?? 1) - 1)}
                    aria-valuenow={ui.rest}
                    aria-valuetext={sliderText}
                    onKeyDown={onTrackKey}
                    onPointerDown={(e) => {
                      if (e.pointerType === "mouse" && e.button !== 0) return;
                      seekRef.current = e.pointerId;
                      try {
                        e.currentTarget.setPointerCapture(e.pointerId);
                      } catch {
                        /* capture is a convenience */
                      }
                      engineRef.current?.grab();
                      seek(e);
                    }}
                    onPointerMove={(e) => {
                      if (seekRef.current === e.pointerId) seek(e);
                    }}
                    onPointerUp={(e) => {
                      if (seekRef.current !== e.pointerId) return;
                      seekRef.current = null;
                      engineRef.current?.drop();
                    }}
                    onPointerCancel={(e) => {
                      if (seekRef.current !== e.pointerId) return;
                      seekRef.current = null;
                      engineRef.current?.drop();
                    }}
                    className="relative ml-1.5 h-7 min-w-0 flex-1 cursor-pointer touch-none select-none rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  >
                    <div aria-hidden="true" className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-border">
                      <div ref={barRef} className="h-full w-full origin-left bg-foreground" style={{ transform: "scaleX(0)" }} />
                    </div>
                    <div
                      ref={knobRef}
                      aria-hidden="true"
                      className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-foreground shadow-sm"
                      style={{ left: 0 }}
                    />
                  </div>
                </div>
                <p aria-hidden="true" className="truncate font-mono text-[11px] text-muted-foreground">
                  {labels.hint}
                </p>
              </div>
            ) : (
              <div aria-hidden="true" className="h-px w-full bg-border">
                <div ref={barRef} className="h-full w-full origin-left bg-foreground" style={{ transform: "scaleX(0)" }} />
              </div>
            )}
          </div>
        </div>

        {/* Case, stick and the proof of the page under the type: drawn in the stage's own pixels */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 isolate">
          {layout ? (
            <>
              {script.cells.map((cell, c) => {
                const at = layout.cells[c];
                const gap = Math.max(1.5, layout.cell * 0.05);
                return (
                  <div
                    key={c}
                    data-hover={hover === c ? "" : undefined}
                    data-empty={left[c] <= 0 ? "" : undefined}
                    data-next={nextSort && nextSort.cell === c && ui.taken === 0 ? "" : undefined}
                    className="dm-tcs-cell absolute flex items-center justify-center rounded-[3px] border border-border bg-muted/40 text-foreground shadow-[inset_0_2px_4px_rgb(0_0_0/0.06)] data-[hover]:border-primary data-[hover]:bg-primary/10 data-[hover]:text-primary"
                    style={{ left: at.x + gap, top: at.y + gap, width: layout.cell - gap * 2, height: layout.cell - gap * 2 }}
                  >
                    {cell.kind === "space" ? (
                      <span className="dm-tcs-cellface block h-[20%] w-[36%] rounded-[1px] border border-foreground/30 bg-muted-foreground/25" />
                    ) : (
                      <span className="dm-tcs-cellface font-serif font-medium leading-none" style={{ fontSize: layout.cell * 0.44 }}>
                        {cell.label}
                      </span>
                    )}
                    <span
                      className="absolute bottom-[5%] right-[8%] font-mono leading-none tabular-nums text-muted-foreground"
                      style={{ fontSize: Math.max(8, layout.cell * 0.15) }}
                    >
                      {Math.max(0, left[c])}
                    </span>
                  </div>
                );
              })}

              {/* The composing stick: a tray with its head on the left and the knee at the end of the measure */}
              <div
                className="absolute rounded-[3px] border border-border bg-muted/30"
                style={{ left: layout.stick.x, top: layout.stick.y, width: layout.stick.w, height: layout.stick.h }}
              >
                <div className="absolute inset-x-0 bottom-0 h-[3px] rounded-b-[3px] bg-foreground/45" />
                <div className="absolute -left-px bottom-0 top-0 w-[4px] rounded-l-[3px] bg-foreground/60" />
              </div>
              <div
                className="absolute w-[3px] rounded-[1px] bg-foreground/60"
                style={{ left: layout.measureX + layout.measureW + 1, top: layout.stick.y + 3, height: layout.stick.h - 6 }}
              />

              {/* The proof: where every letter will stand on the page */}
              {layout.sorts.map((s, i) =>
                s.space ? null : (
                  <span
                    key={i}
                    ref={(el) => {
                      ghostRefs.current[i] = el;
                    }}
                    className="dm-tcs-face absolute text-center font-serif font-medium text-muted-foreground/30 data-[hl]:text-primary/60"
                    style={{
                      left: layout.measureX + s.justX,
                      top: layout.lines[s.line].top,
                      width: s.w,
                      height: layout.body,
                      fontSize: layout.font,
                      lineHeight: `${layout.body}px`,
                    }}
                  >
                    {s.ch}
                  </span>
                ),
              )}
            </>
          ) : null}
        </div>

        {/* The type itself */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 font-serif font-medium">
          <span ref={probeRef} className="invisible absolute left-0 top-0 whitespace-pre">
            {" "}
          </span>
          {layout
            ? layout.sorts.map((s, i) => (
                <div
                  key={i}
                  ref={(el) => {
                    sortRefs.current[i] = el;
                  }}
                  className="dm-tcs-sort"
                  style={{ width: s.w, height: layout.body, opacity: 0 }}
                >
                  <div
                    ref={(el) => {
                      bodyRefs.current[i] = el;
                    }}
                    className={cn(
                      "absolute inset-x-0 bottom-0 origin-left rounded-[1.5px] border",
                      s.space
                        ? "h-[58%] border-foreground/15 bg-muted-foreground/20"
                        : "top-0 border-foreground/20 bg-muted shadow-[inset_0_-2px_0_rgb(0_0_0/0.08)]",
                    )}
                  />
                  {s.space ? null : (
                    <span
                      ref={(el) => {
                        faceRefs.current[i] = el;
                      }}
                      className="dm-tcs-face absolute inset-0 text-center text-foreground data-[hl]:text-primary"
                      style={{ fontSize: layout.font, lineHeight: `${layout.body}px` }}
                    >
                      {s.ch}
                    </span>
                  )}
                </div>
              ))
            : null}
        </div>

        {/* Threads from the traced cell to its letters, and the first move before anything is set */}
        <svg
          aria-hidden="true"
          focusable="false"
          className="pointer-events-none absolute inset-0 z-[4] size-full overflow-visible"
          viewBox={layout ? `0 0 ${layout.width} ${layout.height}` : undefined}
          preserveAspectRatio="none"
        >
          {hintArc ? (
            <g className="dm-tcs-hint">
              <path d={hintArc.d} fill="none" strokeWidth={1.5} strokeDasharray="4 6" strokeLinecap="round" className="stroke-primary" />
              <circle cx={hintArc.x1} cy={hintArc.y1} r={3} className="fill-primary" />
            </g>
          ) : null}
          <path ref={pendingRef} fill="none" strokeWidth={1} strokeDasharray="2 5" strokeLinecap="round" opacity={0.35} className="stroke-primary" />
          <path ref={threadRef} fill="none" strokeWidth={1.25} strokeDasharray="3 4" strokeLinecap="round" opacity={0.6} className="stroke-primary" />
          <path ref={dotRef} className="fill-primary" opacity={0.8} />
        </svg>

        <p className="sr-only">{script.text}</p>
      </div>
    </section>
  );
}

export default TypecaseScroll;

function ControlButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="inline-flex size-8 shrink-0 items-center justify-center rounded-[var(--radius)] border border-border bg-background text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true" focusable="false">
        {children}
      </svg>
    </button>
  );
}

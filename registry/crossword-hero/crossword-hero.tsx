"use client";
/**
 * Crossword Hero (Dotmira catalog)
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
export type CrosswordHeroAction = {
  /** Visible text of the link. */
  label: string;
  /** Link target. */
  href: string;
};

/** One crossword entry: the answer written into the grid and its clue (a real sentence, read by screen readers). */
export type CrosswordHeroEntry = {
  /** Answer word. Spaces, hyphens and apostrophes are dropped; each letter (grapheme) takes one cell. */
  answer: string;
  /** Clue shown in the list; a good clue is one advantage of the product. */
  clue: string;
};

export type CrosswordHeroProps = {
  /** Small line above the headline. Default: "Version 4.0 · now with offline mode". */
  eyebrow?: string;
  /**
   * Headline. "{word}" marks the place where the key word lands after each solved grid; without it the key word
   * goes at the end. The key word is always part of the headline's text for screen readers and search engines.
   * Default: "Every piece falls into place with {word}".
   */
  heading?: string;
  /** Short line under the headline. Default: a sentence about the fictional product. */
  subheading?: string;
  /** The key word (usually the product name). It is in every grid and flies into the headline. Default: "Tilework". */
  keyword?: string;
  /** Clue of the key word. Default: "The workspace where plans, docs and tasks fit together". */
  keywordClue?: string;
  /**
   * Grids shown one after another; each is a list of entries placed around the key word (up to 7 per grid, so with
   * the key word a grid holds up to 8 words). The grid is built by the component, so any words give their own
   * crossword. Words that do not cross anything are left out with a console warning. Default: three built-in grids.
   */
  puzzles?: CrosswordHeroEntry[][];
  /** Filled main action. Default: { label: "Get started", href: "#" }. */
  primaryAction?: CrosswordHeroAction;
  /** Outlined second action. Default: { label: "See all features", href: "#" }. */
  secondaryAction?: CrosswordHeroAction;
  /** Title of the list of horizontal answers. Default: "Across". */
  acrossLabel?: string;
  /** Title of the list of vertical answers. Default: "Down". */
  downLabel?: string;
  /** Word read by screen readers before each answer in the clue list. Default: "answer". */
  answerLabel?: string;
  /** When true, the grids repeat in a loop; when false, the first grid stays solved after the key word lands. Default: true. */
  loop?: boolean;
  /** Tempo of the solving: 1 is the default pace, 2 twice as fast, 0.5 twice as slow. Default: 1. */
  speed?: number;
  /** Seed of the grid builder: another number gives another arrangement of the same words. Default: 7. */
  seed?: number;
  /** Accent colour (any CSS colour). Default: the theme token --chart-1, or --primary when there is none. */
  accentColor?: string;
  /**
   * When true, the visitor can play: pointing at the grid pauses the solver and lights up the word under the pointer
   * with its clue, a click or tap types that word in (a second click on a crossing switches to the other word), the
   * keyboard moves the cursor and fills letters, and a click on a solved grid brings the next one. Hovering or
   * clicking a clue does the same for its word. The solver carries on a few seconds after the visitor stops.
   * Default: true.
   */
  interactive?: boolean;
  /** Short hint under the grid (shown only when interactive). Default: "Click or tap a word to fill it in, or type the letters". */
  hint?: string;
  /** Accessible name of the playable grid. Default: a sentence on how to play with the keyboard. */
  puzzleLabel?: string;
  /** Extra classes for the outer section. */
  className?: string;
};

const DEFAULT_PRIMARY: CrosswordHeroAction = { label: "Get started", href: "#" };
const DEFAULT_SECONDARY: CrosswordHeroAction = { label: "See all features", href: "#" };
const DEFAULT_PUZZLES: CrosswordHeroEntry[][] = [
  [
    { answer: "Offline", clue: "Keeps working on a plane and syncs when you land" },
    { answer: "Template", clue: "Starts every new project from a ready layout" },
    { answer: "Review", clue: "Comments sit right next to the line they are about" },
    { answer: "Roles", clue: "Decide who can view, edit or approve each page" },
    { answer: "Export", clue: "Takes your work out as PDF, Markdown or CSV" },
  ],
  [
    { answer: "Search", clue: "Finds any note, file or task in a blink" },
    { answer: "History", clue: "Rolls any page back to how it looked last week" },
    { answer: "Invite", clue: "Brings a teammate in with a single link" },
    { answer: "Timeline", clue: "Puts every deadline on one scrolling line" },
    { answer: "Owner", clue: "Each task shows who is on it" },
  ],
  [
    { answer: "Widget", clue: "Pins live charts to the top of any page" },
    { answer: "Private", clue: "Keeps drafts visible only to you" },
    { answer: "Alerts", clue: "Pings you only when something needs your eyes" },
    { answer: "Kanban", clue: "Moves cards across columns as work moves" },
    { answer: "Plugins", clue: "Talks to the tools your team already uses" },
  ],
];

/* ------------------------------------------------------------------------------------------------------------------ */
/* Grid builder: a small deterministic crossword maker (seeded), so every project gets its own grid from its words.   */
/* ------------------------------------------------------------------------------------------------------------------ */

type Dir = 0 | 1; // 0 — across, 1 — down
type Word = { letters: string[]; text: string; clue: string; key: boolean };
type Placed = { word: number; row: number; col: number; dir: Dir };

/** A placed entry inside the square frame of the grid. */
type GridEntry = {
  text: string;
  clue: string;
  key: boolean;
  dir: Dir;
  num: number;
  /** Cell indices (row * n + col) from the first letter to the last. */
  cells: number[];
};

/** One grid ready to show: letters (null — black cell), clue numbers and entries. */
type Grid = { letters: (string | null)[]; nums: number[]; entries: GridEntry[]; keyEntry: number };

type Step = { cell: number; at: number; pick: boolean };
/** Timeline of one grid, in ms from its start. */
type Plan = {
  fillAt: number[];
  order: number[];
  windows: { entry: number; start: number; end: number; steps: Step[] }[];
  tSolve: number;
  tSolved: number;
  tFly: number;
  tHold: number;
  tErase: number;
  tClear: number;
  tEnd: number;
  flyMs: number;
  stagger: number;
};

type Model = { n: number; keyLetters: string[]; grids: Grid[]; plans: Plan[]; warnings: string[] };

const MAX_WORDS = 8;
const MIN_FRAME = 7;
const ATTEMPTS = 36;

type SegmenterLike = new (
  locale?: string,
  options?: { granularity: "grapheme" },
) => { segment(input: string): Iterable<{ segment: string }> };

/** Letters of a word as user-perceived characters (Hindi syllables, CJK signs, emoji stay whole), upper case. */
function graphemes(text: string): string[] {
  const clean = text.normalize("NFC").replace(/[\s\-‐-―_'’.·]/g, "").toUpperCase();
  const Segmenter = (Intl as unknown as { Segmenter?: SegmenterLike }).Segmenter;
  if (typeof Segmenter === "function") {
    return Array.from(new Segmenter(undefined, { granularity: "grapheme" }).segment(clean), (s) => s.segment);
  }
  return Array.from(clean);
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Board {
  cells = new Map<string, { ch: string; dirs: number }>();
  minR = 0;
  maxR = -1;
  minC = 0;
  maxC = -1;
  placed: Placed[] = [];

  get(r: number, c: number) {
    return this.cells.get(`${r},${c}`);
  }

  /** Number of crossings if the word fits here, or -1. */
  check(letters: string[], row: number, col: number, dir: Dir, limit: number): number {
    const dr = dir ? 1 : 0;
    const dc = dir ? 0 : 1;
    const len = letters.length;
    if (this.get(row - dr, col - dc) || this.get(row + dr * len, col + dc * len)) return -1;
    let cross = 0;
    for (let i = 0; i < len; i++) {
      const r = row + dr * i;
      const c = col + dc * i;
      const cell = this.get(r, c);
      if (cell) {
        if (cell.ch !== letters[i] || cell.dirs & (1 << dir)) return -1;
        cross++;
      } else if (this.get(r + dc, c + dr) || this.get(r - dc, c - dr)) {
        return -1;
      }
    }
    if (this.placed.length && (cross === 0 || cross === len)) return -1;
    const empty = this.maxR < this.minR;
    const minR = empty ? row : Math.min(this.minR, row);
    const maxR = empty ? row + dr * (len - 1) : Math.max(this.maxR, row + dr * (len - 1));
    const minC = empty ? col : Math.min(this.minC, col);
    const maxC = empty ? col + dc * (len - 1) : Math.max(this.maxC, col + dc * (len - 1));
    if (maxR - minR + 1 > limit || maxC - minC + 1 > limit) return -1;
    return cross;
  }

  area(letters: number, row: number, col: number, dir: Dir) {
    const empty = this.maxR < this.minR;
    const endR = row + (dir ? letters - 1 : 0);
    const endC = col + (dir ? 0 : letters - 1);
    const h = (empty ? endR : Math.max(this.maxR, endR)) - (empty ? row : Math.min(this.minR, row)) + 1;
    const w = (empty ? endC : Math.max(this.maxC, endC)) - (empty ? col : Math.min(this.minC, col)) + 1;
    return { h, w };
  }

  put(word: number, letters: string[], row: number, col: number, dir: Dir) {
    const dr = dir ? 1 : 0;
    const dc = dir ? 0 : 1;
    letters.forEach((ch, i) => {
      const k = `${row + dr * i},${col + dc * i}`;
      const cell = this.cells.get(k);
      if (cell) cell.dirs |= 1 << dir;
      else this.cells.set(k, { ch, dirs: 1 << dir });
    });
    const empty = this.maxR < this.minR;
    const endR = row + dr * (letters.length - 1);
    const endC = col + dc * (letters.length - 1);
    this.minR = empty ? row : Math.min(this.minR, row);
    this.maxR = empty ? endR : Math.max(this.maxR, endR);
    this.minC = empty ? col : Math.min(this.minC, col);
    this.maxC = empty ? endC : Math.max(this.maxC, endC);
    this.placed.push({ word, row, col, dir });
  }
}

/** Best placement of every word around the key word (index 0); several seeded attempts, compact grids win. */
function arrange(words: Word[], seed: number, keyDir: Dir, limit: number): Board {
  let best: Board | null = null;
  let bestScore = -Infinity;
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const rand = mulberry32(seed * 1009 + attempt * 7919 + 17);
    const board = new Board();
    const first = words[0];
    if (!first) break;
    board.put(0, first.letters, 0, 0, attempt % 4 === 3 ? ((1 - keyDir) as Dir) : keyDir);
    const rest = words
      .map((w, i) => ({ i, k: w.letters.length + rand() * 2.5 }))
      .slice(1)
      .sort((a, b) => b.k - a.k)
      .map((x) => x.i);
    for (let pass = 0; pass < 2; pass++) {
      for (const wi of rest) {
        if (board.placed.some((p) => p.word === wi)) continue;
        const letters = words[wi]!.letters;
        let pick: { row: number; col: number; dir: Dir } | null = null;
        let pickScore = -Infinity;
        const across = board.placed.filter((p) => p.dir === 0).length;
        const down = board.placed.length - across;
        board.cells.forEach((cell, key) => {
          const [r, c] = key.split(",").map(Number) as [number, number];
          letters.forEach((ch, i) => {
            if (ch !== cell.ch) return;
            for (const dir of [0, 1] as Dir[]) {
              if (cell.dirs & (1 << dir)) continue;
              const row = dir ? r - i : r;
              const col = dir ? c : c - i;
              const cross = board.check(letters, row, col, dir, limit);
              if (cross < 0) continue;
              const { h, w } = board.area(letters.length, row, col, dir);
              const balance = (dir === 0 ? across <= down : down <= across) ? 3 : 0;
              const score = cross * 12 - h * w * 0.3 - Math.abs(h - w) * 1.5 + balance + rand() * 2;
              if (score > pickScore) {
                pickScore = score;
                pick = { row, col, dir };
              }
            }
          });
        });
        if (pick) {
          const p = pick as { row: number; col: number; dir: Dir };
          board.put(wi, letters, p.row, p.col, p.dir);
        }
      }
    }
    const h = board.maxR - board.minR + 1;
    const w = board.maxC - board.minC + 1;
    const score = board.placed.length * 1000 - Math.max(h, w) * 20 - h * w * 0.5;
    if (score > bestScore) {
      bestScore = score;
      best = board;
    }
    if (best && best.placed.length === words.length && attempt >= 8) break;
  }
  return best as Board;
}

/** Turns a board into a grid of side n: the arrangement is centred, cells numbered in reading order. */
function toGrid(board: Board, words: Word[], n: number): Grid {
  const h = board.maxR - board.minR + 1;
  const w = board.maxC - board.minC + 1;
  const offR = Math.floor((n - h) / 2) - board.minR;
  const offC = Math.floor((n - w) / 2) - board.minC;
  const letters: (string | null)[] = new Array(n * n).fill(null);
  board.cells.forEach((cell, key) => {
    const [r, c] = key.split(",").map(Number) as [number, number];
    letters[(r + offR) * n + (c + offC)] = cell.ch;
  });
  const starts = Array.from(new Set(board.placed.map((p) => (p.row + offR) * n + (p.col + offC)))).sort((a, b) => a - b);
  const nums: number[] = new Array(n * n).fill(0);
  starts.forEach((cell, i) => (nums[cell] = i + 1));
  const entries: GridEntry[] = board.placed.map((p) => {
    const word = words[p.word]!;
    const start = (p.row + offR) * n + (p.col + offC);
    return {
      text: word.text,
      clue: word.clue,
      key: word.key,
      dir: p.dir,
      num: nums[start]!,
      cells: word.letters.map((_, i) => start + (p.dir ? i * n : i)),
    };
  });
  return { letters, nums, entries, keyEntry: entries.findIndex((e) => e.key) };
}

/** Timeline of a grid: every entry is selected, typed letter by letter, crossings are picked up; the key word comes last. */
function planGrid(grid: Grid, speed: number): Plan {
  const k = 1 / Math.min(4, Math.max(0.25, speed || 1));
  const fillAt: number[] = new Array(grid.letters.length).fill(Infinity);
  const order = grid.entries
    .map((e, i) => ({ e, i }))
    .sort((a, b) => Number(a.e.key) - Number(b.e.key) || a.e.num - b.e.num || a.e.dir - b.e.dir)
    .map((x) => x.i);
  let t = 900 * k;
  const tSolve = t;
  const windows: Plan["windows"] = [];
  for (const entry of order) {
    const start = t;
    t += 320 * k;
    const steps: Step[] = [];
    for (const cell of grid.entries[entry]!.cells) {
      if (fillAt[cell]! <= t) {
        steps.push({ cell, at: t, pick: true });
        t += 170 * k;
      } else {
        fillAt[cell] = t;
        steps.push({ cell, at: t, pick: false });
        t += 95 * k;
      }
    }
    t += 240 * k;
    windows.push({ entry, start, end: t, steps });
  }
  const keyLen = grid.entries[grid.keyEntry]?.cells.length ?? 0;
  const flyMs = 950 * k;
  const stagger = 55 * k;
  const tSolved = t;
  const tFly = tSolved + 1100 * k;
  const tHold = tFly + flyMs + stagger * Math.max(0, keyLen - 1);
  const tErase = tHold + 2800 * k;
  const tClear = tErase + 520 * k;
  const tEnd = tClear + 700 * k;
  return { fillAt, order, windows, tSolve, tSolved, tFly, tHold, tErase, tClear, tEnd, flyMs, stagger };
}

function buildModel(keyword: string, keywordClue: string, puzzles: CrosswordHeroEntry[][], seed: number, speed: number): Model {
  const warnings: string[] = [];
  const keyLetters = graphemes(keyword);
  const limit = Math.max(9, keyLetters.length);
  const key: Word = { letters: keyLetters, text: keyword, clue: keywordClue, key: true };
  const boards: { board: Board; words: Word[] }[] = [];
  puzzles.forEach((list, gi) => {
    const seen = new Set([keyLetters.join("")]);
    const words: Word[] = [key];
    for (const entry of list) {
      const letters = graphemes(entry.answer);
      const id = letters.join("");
      if (letters.length < 2 || seen.has(id)) {
        warnings.push(`grid ${gi + 1}: "${entry.answer}" skipped (too short or repeated)`);
        continue;
      }
      if (words.length >= MAX_WORDS) {
        warnings.push(`grid ${gi + 1}: "${entry.answer}" skipped (a grid holds up to ${MAX_WORDS} words)`);
        continue;
      }
      seen.add(id);
      words.push({ letters, text: entry.answer, clue: entry.clue, key: false });
    }
    let board: Board | null = null;
    // Compact first: the smallest square side that takes every word, up to 4 cells larger than the start.
    for (let side = limit; side <= limit + 4; side++) {
      const tryBoard = arrange(words, seed + gi * 31, (gi % 2) as Dir, side);
      if (!board || tryBoard.placed.length > board.placed.length) board = tryBoard;
      if (board.placed.length === words.length) break;
    }
    if (!board) return;
    const left = words.filter((_, i) => !board!.placed.some((p) => p.word === i));
    if (left.length) {
      warnings.push(`grid ${gi + 1}: no crossing found for ${left.map((w) => `"${w.text}"`).join(", ")}`);
    }
    if (words.length > 1 && board.placed.length < 2) {
      warnings.push(`grid ${gi + 1} skipped: none of its words crosses the key word`);
      return;
    }
    boards.push({ board, words });
  });
  if (!boards.length) {
    // Spare grid: the key word alone, so the effect still works; the warnings above say why.
    if (puzzles.length) warnings.push("no grid could be built from the given words; showing the key word alone");
    const board = new Board();
    board.put(0, keyLetters, 0, 0, 0);
    boards.push({ board, words: [key] });
  }
  const n = Math.max(
    MIN_FRAME,
    ...boards.map(({ board }) => Math.max(board.maxR - board.minR + 1, board.maxC - board.minC + 1)),
  );
  const grids = boards.map(({ board, words }) => toGrid(board, words, n));
  return { n, keyLetters, grids, plans: grids.map((g) => planGrid(g, speed)), warnings };
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Timeline state                                                                                                     */
/* ------------------------------------------------------------------------------------------------------------------ */

type Phase = "pre" | "build" | "solve" | "solved" | "fly" | "hold" | "erase" | "clear" | "still";
/** arrived — how many letters of the key word stand in the headline (they arrive one by one while flying). */
type Base = { grid: number; t: number; phase: Phase; active: number; step: number; arrived: number };
/**
 * What is drawn. play — the visitor has picked a word (active is then that word, cur its cursor cell); user — cells
 * the visitor filled in the current grid (rev changes with it); wrong — a cell where a wrong letter was just typed.
 */
type View = Base & {
  play: boolean;
  cur: number;
  user: Uint8Array | null;
  rev: number;
  wrong: number;
  wrongCh: string;
  /** The word was picked by a click, a tap, a key or focus (read out by screen readers), not by a mere hover. */
  voiced: boolean;
};

/** Handlers the markup calls; set by the clock effect, which owns the timeline. */
type Ctl = {
  hoverCell(cell: number): void;
  clickCell(cell: number): void;
  hoverEntry(entry: number): void;
  clickEntry(entry: number): void;
  key(ev: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean }): boolean;
  focus(): void;
  leave(): void;
  touch(): void;
};

/** How long the solver waits after the visitor's last move (pointer), tap or click, and key. */
const HOVER_MS = 2200;
const ACT_MS = 4200;
const KEY_MS = 6000;
const LEAVE_MS = 500;
/** Pace of a word typed in by a click. */
const REVEAL_MS = 62;

function phaseAt(p: Plan, t: number): Phase {
  if (t < p.tSolve) return "build";
  if (t < p.tSolved) return "solve";
  if (t < p.tFly) return "solved";
  if (t < p.tHold) return "fly";
  if (t < p.tErase) return "hold";
  if (t < p.tClear) return "erase";
  return "clear";
}

function viewAt(p: Plan, grid: number, t: number, inPlace: boolean, keyLen: number): Base {
  const phase = phaseAt(p, t);
  let arrived = inPlace ? keyLen : 0;
  if (phase === "fly") {
    // a letter shows in the headline the moment its flying copy reaches it
    arrived = 0;
    while (arrived < keyLen && t >= p.tFly + arrived * p.stagger + p.flyMs) arrived++;
  }
  let active = -1;
  let step = -1;
  if (phase === "solve") {
    const w = p.windows.find((x) => t >= x.start && t < x.end);
    if (w) {
      active = w.entry;
      for (let i = 0; i < w.steps.length; i++) if (w.steps[i]!.at <= t) step = i;
    }
  }
  return { grid, t, phase, active, step, arrived };
}

const sameView = (a: View, b: View) =>
  a.grid === b.grid &&
  a.phase === b.phase &&
  a.active === b.active &&
  a.step === b.step &&
  a.arrived === b.arrived &&
  a.play === b.play &&
  a.cur === b.cur &&
  a.rev === b.rev &&
  a.wrong === b.wrong &&
  a.wrongCh === b.wrongCh &&
  a.voiced === b.voiced;

/** Where the clock of the first grid starts: about half of its words are already typed in. */
function openingTime(p: Plan): number {
  const w = p.windows[Math.floor((p.windows.length - 1) / 2)];
  return w ? w.start : 0;
}

const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/* ------------------------------------------------------------------------------------------------------------------ */
/* Theme                                                                                                              */
/* ------------------------------------------------------------------------------------------------------------------ */

/*
 * Theme tokens come in two formats. shadcn themes for Tailwind CSS v4 keep whole colours
 * (--foreground: oklch(0.145 0 0)); themes for Tailwind CSS v3 keep bare HSL numbers
 * (--foreground: 222.2 84% 4.9%). The component checks the format after mount and wraps the tokens in hsl() when
 * needed. It also reads whether the theme is dark: a printed crossword keeps dark blocks on light cells, so in a dark
 * theme the cells are a lifted surface and the blocks go darker than the background.
 */
const HSL_TRIPLET = /^-?[\d.]+(?:deg|rad|grad|turn)?(?:\s+|\s*,\s*)-?[\d.]+%(?:\s+|\s*,\s*)-?[\d.]+%/;
const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

/** textMix — share of the accent in the colour used for accent text (the rest is foreground), for 4.5:1 contrast. */
type Scheme = { hsl: boolean; dark: boolean; inkOnAccent: "background" | "foreground"; textMix: number };

/** Relative luminance of any CSS colour the browser understands (oklch, hsl, rgb …), via a 1×1 canvas. */
function luminance(color: string, ctx: CanvasRenderingContext2D | null): number | null {
  let rgb: number[] | null = null;
  if (ctx) {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = "#000";
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    rgb = [d[0]!, d[1]!, d[2]!];
  } else {
    const m = color.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/);
    if (m) rgb = [Number(m[1]), Number(m[2]), Number(m[3])];
  }
  if (!rgb) return null;
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

function readScheme(root: HTMLElement, accentColor?: string): Scheme {
  const hsl = HSL_TRIPLET.test(getComputedStyle(root).getPropertyValue("--foreground").trim());
  const wrap = (v: string) => (hsl ? `hsl(${v})` : v);
  const probe = document.createElement("span");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;visibility:hidden";
  root.appendChild(probe);
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    ctx = canvas.getContext("2d", { willReadFrequently: true });
  } catch {
    ctx = null;
  }
  const read = (css: string) => {
    probe.style.color = "";
    probe.style.color = css;
    return luminance(getComputedStyle(probe).color, ctx);
  };
  const bg = read(wrap("var(--background)"));
  const fg = read(wrap("var(--foreground)"));
  const accentCss = accentColor || wrap("var(--chart-1, var(--primary))");
  const accent = read(accentCss);
  const dark = bg !== null && fg !== null ? bg < fg : false;
  let inkOnAccent: Scheme["inkOnAccent"] = dark ? "foreground" : "background";
  let textMix = 100;
  if (accent !== null && bg !== null && fg !== null) {
    inkOnAccent = contrast(accent, bg) >= contrast(accent, fg) ? "background" : "foreground";
    // Accent as text (headline word, small labels): mixed towards the foreground until it reads at 4.5:1.
    for (const mix of [100, 85, 70, 55, 40, 25]) {
      textMix = mix;
      const l = mix === 100 ? accent : read(`color-mix(in oklab, ${accentCss} ${mix}%, ${wrap("var(--foreground)")})`);
      if (l !== null && contrast(l, bg) >= 4.5) break;
    }
  }
  probe.remove();
  return { hsl, dark, inkOnAccent, textMix };
}

function schemeVars(s: Scheme, accentColor?: string): React.CSSProperties {
  const tok = (name: string, fallback?: string) => {
    const v = fallback ? `var(--${name}, var(--${fallback}))` : `var(--${name})`;
    return s.hsl ? `hsl(${v})` : v;
  };
  const bg = tok("background");
  const fg = tok("foreground");
  return {
    "--dmcw-bg": bg,
    "--dmcw-fg": fg,
    "--dmcw-accent": accentColor || tok("chart-1", "primary"),
    "--dmcw-accent-ink": s.inkOnAccent === "background" ? bg : fg,
    "--dmcw-accent-text": s.textMix >= 100 ? "var(--dmcw-accent)" : `color-mix(in oklab, var(--dmcw-accent) ${s.textMix}%, ${fg})`,
    "--dmcw-cell": s.dark ? `color-mix(in oklab, ${fg} 22%, ${bg})` : bg,
    "--dmcw-block": s.dark ? `color-mix(in oklab, ${bg} 45%, black)` : `color-mix(in oklab, ${fg} 92%, ${bg})`,
    // outline of the puzzle: on a dark page the black blocks would melt into the background without it
    "--dmcw-frame": s.dark ? `color-mix(in oklab, ${fg} 40%, ${bg})` : `color-mix(in oklab, ${fg} 92%, ${bg})`,
    "--dmcw-word": "color-mix(in oklab, var(--dmcw-accent) 17%, var(--dmcw-cell))",
    "--dmcw-cursor": "color-mix(in oklab, var(--dmcw-accent) 42%, var(--dmcw-cell))",
    "--dmcw-soft": `color-mix(in oklab, ${fg} 28%, transparent)`,
  } as React.CSSProperties;
}

/* Scoped rules: cell sizes follow the grid width (container query units), transitions and the calm variant. */
const STYLE = `
.dmcw-grid{container-type:inline-size}
.dmcw-cell{min-height:0;transition:background-color .32s ease,color .25s ease}
.dmcw-ch{font-size:1.25rem;font-size:calc(100cqi / var(--dmcw-n) * .54);line-height:1;transition:opacity .3s ease}
.dmcw-num{font-size:8px;font-size:max(7px,calc(100cqi / var(--dmcw-n) * .2));line-height:1;transition:opacity .3s ease}
@keyframes dmcw-type{0%{opacity:0;transform:translateY(22%) scale(.55)}70%{opacity:1;transform:translateY(-4%) scale(1.06)}100%{opacity:1;transform:none}}
@keyframes dmcw-pick{0%,100%{transform:none}40%{transform:scale(1.18);color:var(--dmcw-accent-text)}}
@keyframes dmcw-flash{0%{filter:brightness(1)}35%{filter:brightness(1.35)}100%{filter:brightness(1)}}
.dmcw-ch[data-typed]{animation:dmcw-type .24s cubic-bezier(.2,.8,.25,1) backwards}
.dmcw-pk{display:inline-block}
.dmcw-pk[data-pick]{animation:dmcw-pick .34s ease}
.dmcw-cell[data-flash]{animation:dmcw-flash .6s ease backwards}
.dmcw-fade{transition:opacity .45s ease,visibility .45s}
.dmcw-grid[data-play] .dmcw-cell{transition-duration:.12s,.12s}
.dmcw-open,.dmcw-grid[data-next] .dmcw-cell,.dmcw-clue{cursor:pointer}
@keyframes dmcw-shake{0%,100%{transform:none}20%{transform:translateX(-7%)}40%{transform:translateX(6%)}60%{transform:translateX(-4%)}80%{transform:translateX(2%)}}
.dmcw-cell[data-wrong]{animation:dmcw-shake .36s ease}
@keyframes dmcw-blink{0%,45%{opacity:1}55%,100%{opacity:.15}}
.dmcw-caret{animation:dmcw-blink 1.1s steps(1,end) infinite}
@media (prefers-reduced-motion:reduce){
.dmcw-cell,.dmcw-ch,.dmcw-pk,.dmcw-num,.dmcw-fade,.dmcw-caret{transition:none!important;animation:none!important}
}`;

/**
 * First screen with a live crossword. Next to the headline (under it on phones) the component builds a crossword
 * from its own words and solves it: the highlight moves from a clue to its cells, letters are typed one by one and
 * the crossings pick up letters that are already there. When the grid is solved, the cells of the key word (the
 * product name) flash in the accent colour, the rest dims, and the word flies into its place in the headline. After
 * a pause the grid is wiped, the word leaves the headline with it, and the next grid is built from other words.
 * The page opens on the first grid half solved, with the key word already standing in the headline.
 *
 * The clues are real text in two lists (Across, Down) with the answers for screen readers; the grid itself is
 * decorative. Colours come from the theme tokens; the grid appears after hydration, once the theme is read.
 * The clock stops off screen and in a hidden tab. With "reduce motion" switched on, the first grid is shown solved
 * with the key word in place, without any movement.
 *
 * The visitor can play along (interactive, on by default): pointing at the grid pauses the solver and lights up the
 * word under the pointer with its clue; a click or tap types that word in, a second click on a crossing switches to
 * the crossing word; the grid takes focus, arrow keys move the cursor, letters are checked as they are typed (a wrong
 * one shakes the cell) and Enter fills the selected word. When the visitor completes the grid, the key word flies into
 * the headline; a click on a solved grid brings the next one. A few seconds after the visitor stops, the solver goes
 * on from where the grid stands. With "reduce motion", all of this works without movement: words appear at once.
 */
export function CrosswordHero({
  eyebrow = "Version 4.0 · now with offline mode",
  heading = "Every piece falls into place with {word}",
  subheading = "Plans, docs and tasks in one calm workspace.",
  keyword = "Tilework",
  keywordClue = "The workspace where plans, docs and tasks fit together",
  puzzles = DEFAULT_PUZZLES,
  primaryAction = DEFAULT_PRIMARY,
  secondaryAction = DEFAULT_SECONDARY,
  acrossLabel = "Across",
  downLabel = "Down",
  answerLabel = "answer",
  loop = true,
  speed = 1,
  seed = 7,
  accentColor,
  interactive = true,
  hint = "Click or tap a word to fill it in, or type the letters",
  puzzleLabel = "Crossword. Arrow keys move between cells, typed letters fill the selected answer, Enter fills it in.",
  className,
}: CrosswordHeroProps) {
  const rawId = React.useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const headingId = `crossword-heading-${uid}`;
  const hintId = `${headingId}-hint`;

  const puzzlesKey = JSON.stringify(puzzles);
  const model = React.useMemo(
    () => buildModel(keyword, keywordClue, JSON.parse(puzzlesKey) as CrosswordHeroEntry[][], seed, speed),
    [keyword, keywordClue, puzzlesKey, seed, speed],
  );

  const rootRef = React.useRef<HTMLElement>(null);
  const gridRef = React.useRef<HTMLDivElement>(null);
  const slotRef = React.useRef<HTMLSpanElement>(null);
  const flyRef = React.useRef<HTMLDivElement>(null);
  const ctlRef = React.useRef<Ctl | null>(null);
  const [scheme, setScheme] = React.useState<Scheme | null>(null);
  // Before the clock starts (and without JavaScript) the headline already reads in full.
  const [view, setView] = React.useState<View>(() => ({
    grid: 0,
    t: 0,
    phase: "pre",
    active: -1,
    step: -1,
    arrived: model.keyLetters.length,
    play: false,
    cur: -1,
    user: null,
    rev: 0,
    wrong: -1,
    wrongCh: "",
    voiced: false,
  }));

  React.useEffect(() => {
    model.warnings.forEach((w) => console.warn(`[crossword-hero] ${w}`));
  }, [model]);

  // Theme: token format, light or dark, ink on the accent. Re-read when the host switches its theme.
  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const next = readScheme(root, accentColor);
      setScheme((prev) =>
        prev &&
        prev.hsl === next.hsl &&
        prev.dark === next.dark &&
        prev.inkOnAccent === next.inkOnAccent &&
        prev.textMix === next.textMix
          ? prev
          : next,
      );
    };
    update();
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const mo = new MutationObserver(schedule);
    const attributeFilter = ["class", "style", "data-theme", "data-mode"];
    mo.observe(document.documentElement, { attributes: true, attributeFilter });
    if (document.body) mo.observe(document.body, { attributes: true, attributeFilter });
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", schedule);
    return () => {
      mo.disconnect();
      media.removeEventListener("change", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [accentColor]);

  const ready = scheme !== null;

  // The clock: one rAF loop, advances only on screen and in a visible tab; React state changes only on events.
  // The visitor's moves are handled here too (ctlRef), because they move the same timeline.
  React.useEffect(() => {
    const root = rootRef.current;
    if (!root || !ready) return;
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = motionQuery.matches;
    let raf = 0;
    let last = 0;
    let visible = true;
    let grid = 0;
    const keyLen = model.keyLetters.length;
    const cellsTotal = model.n * model.n;
    // The first grid starts half solved, with the key word already in the headline: the first seconds (and a still
    // frame taken from them) show a filled grid and a whole headline. From the next grid on, the word leaves the
    // headline when the grid is wiped and flies back in from the solved grid.
    let t = openingTime(model.plans[0]!);
    let inPlace = true;
    let current: View = {
      grid: 0,
      t: 0,
      phase: "pre",
      active: -1,
      step: -1,
      arrived: keyLen,
      play: false,
      cur: -1,
      user: null,
      rev: 0,
      wrong: -1,
      wrongCh: "",
      voiced: false,
    };
    let fly: { grid: number; items: { dx: number; dy: number; s0: number }[] } | null = null;
    let flyDirty = true;

    // --- the visitor's game -------------------------------------------------------------------------------------
    // Cells the visitor filled in the current grid (on top of the ones the timeline has typed so far).
    let user = new Uint8Array(cellsTotal);
    let userCount = 0;
    let userSnap: Uint8Array | null = null;
    let rev = 0;
    let sel = -1; // the visitor's word (entry index), -1 — none
    let cur = -1; // cursor cell of that word
    let dirPref: Dir = 0;
    let lastClick = -1;
    let memory: { grid: number; sel: number; cur: number } | null = null;
    let wrong = -1;
    let wrongCh = "";
    let voiced = false;
    let reveals: { cell: number; at: number }[] = [];
    // The solver waits while the visitor is busy; engagedUntil — when it may go on.
    let engagedUntil = 0;
    let idleTimer: ReturnType<typeof setTimeout> | undefined;
    let wrongTimer: ReturnType<typeof setTimeout> | undefined;
    // With "reduce motion": no clock; solvedStill — the grid stands solved (the "still" view).
    let solvedStill = true;

    const resetUser = () => {
      user = new Uint8Array(cellsTotal);
      userCount = 0;
      userSnap = null;
      rev++;
      reveals = [];
      sel = -1;
      cur = -1;
      lastClick = -1;
      memory = null;
    };

    const base = (): Base => {
      const plan = model.plans[grid]!;
      if (reduced) {
        return solvedStill
          ? { grid, t: Infinity, phase: "still", active: -1, step: -1, arrived: keyLen }
          : { grid, t: plan.tSolve, phase: "solve", active: -1, step: -1, arrived: 0 };
      }
      return viewAt(plan, grid, t, inPlace, keyLen);
    };

    const compose = (): View => {
      const b = base();
      const play = sel >= 0;
      return {
        ...b,
        active: play ? sel : b.active,
        step: play ? -1 : b.step,
        play,
        cur: play ? cur : -1,
        user: userSnap,
        rev,
        wrong,
        wrongCh,
        voiced: play && voiced,
      };
    };

    const publish = (next: View = compose()) => {
      if (sameView(current, next)) return;
      current = next;
      setView(next);
    };

    const phaseNow = (): Phase =>
      reduced ? (solvedStill ? "still" : "solve") : phaseAt(model.plans[grid]!, t);
    const selectable = (ph: Phase) => ph === "solve" || ph === "hold" || ph === "still";
    const filledNow = (cell: number) =>
      user[cell] === 1 || (reduced && solvedStill) || (!reduced && model.plans[grid]!.fillAt[cell]! <= t);

    const fill = (cell: number) => {
      if (user[cell]) return;
      user[cell] = 1;
      userCount++;
      userSnap = user.slice();
      rev++;
    };

    const entriesAt = (cell: number) => {
      const g = model.grids[grid]!;
      const list: number[] = [];
      g.entries.forEach((e, i) => {
        if (e.cells.includes(cell)) list.push(i);
      });
      return list;
    };

    /** keep — stay on the current word when it runs through the cell; toggle — take the crossing word; dir — prefer dirPref. */
    const pickEntry = (cell: number, mode: "keep" | "toggle" | "dir") => {
      const g = model.grids[grid]!;
      const list = entriesAt(cell);
      if (!list.length) return -1;
      if (list.length === 1) return list[0]!;
      if (mode === "toggle" && list.includes(sel)) return list.find((e) => e !== sel)!;
      if (mode === "keep" && list.includes(sel)) return sel;
      return list.find((e) => g.entries[e]!.dir === dirPref) ?? list[0]!;
    };

    const firstOpenCell = (entry: number) => {
      const cells = model.grids[grid]!.entries[entry]?.cells ?? [];
      return cells.find((c) => !filledNow(c)) ?? cells[0] ?? -1;
    };

    const choose = (entry: number, cell: number) => {
      sel = entry;
      cur = cell;
      dirPref = model.grids[grid]!.entries[entry]?.dir ?? dirPref;
    };

    /** A word for the keyboard: the one picked before, else the first one with empty cells (in solving order). */
    const ensureSel = () => {
      if (sel >= 0) return;
      const g = model.grids[grid]!;
      if (memory && memory.grid === grid && g.entries[memory.sel]) {
        choose(memory.sel, memory.cur);
        return;
      }
      const order = model.plans[grid]!.order;
      const entry = order.find((e) => g.entries[e]!.cells.some((c) => !filledNow(c))) ?? order[0];
      if (entry === undefined) return;
      choose(entry, firstOpenCell(entry));
    };

    const scheduleIdle = () => {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(checkIdle, Math.max(0, engagedUntil - performance.now()) + 30);
    };
    const engage = (ms: number) => {
      engagedUntil = Math.max(engagedUntil, performance.now() + ms);
      scheduleIdle();
    };
    // The visitor has stopped: the solver takes the grid back from where it stands.
    function checkIdle() {
      if (performance.now() < engagedUntil) {
        scheduleIdle();
        return;
      }
      if (sel >= 0) memory = { grid, sel, cur };
      sel = -1;
      cur = -1;
      lastClick = -1;
      publish();
      start();
    }

    const kick = () => start();

    const finale = () => {
      reveals = [];
      sel = -1;
      cur = -1;
      lastClick = -1;
      memory = null;
      if (reduced) {
        solvedStill = true;
      } else {
        // The grid is solved by the visitor: the key word flashes and flies into the headline again.
        t = model.plans[grid]!.tSolved;
        inPlace = false;
        fly = null;
      }
      publish();
      kick();
    };

    const checkComplete = () => {
      if (phaseNow() !== "solve" || reveals.length) return;
      const g = model.grids[grid]!;
      if (g.letters.every((l, i) => l === null || filledNow(i))) finale();
    };

    const nextPuzzle = () => {
      if (!loop) return;
      if (reduced) {
        grid = (grid + 1) % model.grids.length;
        solvedStill = false;
        resetUser();
        publish();
        return;
      }
      // The solved grid is wiped as usual and the next one is built; the solver waits on it while the visitor plays.
      sel = -1;
      cur = -1;
      t = model.plans[grid]!.tErase;
      publish();
      kick();
    };

    const reveal = (entry: number) => {
      const cells = (model.grids[grid]!.entries[entry]?.cells ?? []).filter(
        (c) => !filledNow(c) && !reveals.some((r) => r.cell === c),
      );
      if (!cells.length) return;
      if (reduced) {
        cells.forEach(fill);
        publish();
        checkComplete();
        return;
      }
      const now = performance.now();
      const from = reveals.length ? Math.max(now, reveals[reveals.length - 1]!.at + REVEAL_MS) : now;
      cells.forEach((cell, i) => reveals.push({ cell, at: from + i * REVEAL_MS }));
      kick();
    };

    const flagWrong = (cell: number, ch: string) => {
      wrong = cell;
      wrongCh = ch;
      clearTimeout(wrongTimer);
      wrongTimer = setTimeout(() => {
        wrong = -1;
        wrongCh = "";
        publish();
      }, 460);
    };

    /** Next open cell from the cursor in a direction on screen (columns run right to left in an rtl page). */
    const moveCursor = (dr: number, dc: number) => {
      const n = model.n;
      const g = model.grids[grid]!;
      if (cur < 0) return;
      const rtl = gridRef.current ? getComputedStyle(gridRef.current).direction === "rtl" : false;
      const step = rtl ? -dc : dc;
      let r = Math.floor(cur / n);
      let c = cur % n;
      for (;;) {
        r += dr;
        c += step;
        if (r < 0 || c < 0 || r >= n || c >= n) return;
        if (g.letters[r * n + c] !== null) break;
      }
      cur = r * n + c;
      dirPref = dr ? 1 : 0;
      const entry = pickEntry(cur, "dir");
      if (entry >= 0) {
        sel = entry;
        dirPref = g.entries[entry]!.dir;
      }
    };

    const advance = () => {
      const cells = model.grids[grid]!.entries[sel]?.cells ?? [];
      const at = cells.indexOf(cur);
      const after = cells.slice(at + 1).find((c) => !filledNow(c));
      const before = cells.slice(0, at).find((c) => !filledNow(c));
      cur = after ?? before ?? cells[Math.min(cells.length - 1, at + 1)] ?? cur;
    };

    const ctl: Ctl = {
      hoverCell(cell) {
        engage(HOVER_MS);
        if (!selectable(phaseNow())) return;
        const entry = pickEntry(cell, "keep");
        if (entry < 0) return; // a black cell keeps the word picked before
        if (entry !== sel) voiced = false;
        choose(entry, cell);
        publish();
      },
      clickCell(cell) {
        engage(ACT_MS);
        const ph = phaseNow();
        if (ph === "hold" || ph === "still") {
          nextPuzzle();
          return;
        }
        if (ph !== "solve") return;
        voiced = true;
        const toggle = lastClick === cell;
        lastClick = cell;
        const entry = pickEntry(cell, toggle ? "toggle" : "keep");
        if (entry < 0) return;
        choose(entry, cell);
        reveal(entry);
        publish();
      },
      hoverEntry(entry) {
        engage(HOVER_MS);
        if (!selectable(phaseNow()) || !model.grids[grid]!.entries[entry]) return;
        if (entry !== sel) voiced = false;
        choose(entry, firstOpenCell(entry));
        publish();
      },
      clickEntry(entry) {
        engage(ACT_MS);
        const ph = phaseNow();
        if (!selectable(ph) || !model.grids[grid]!.entries[entry]) return;
        voiced = true;
        choose(entry, firstOpenCell(entry));
        lastClick = -1;
        if (ph === "solve") reveal(entry);
        publish();
      },
      key(ev) {
        if (ev.ctrlKey || ev.metaKey || ev.altKey) return false;
        const ph = phaseNow();
        voiced = true;
        const arrows: Record<string, [number, number]> = {
          ArrowUp: [-1, 0],
          ArrowDown: [1, 0],
          ArrowLeft: [0, -1],
          ArrowRight: [0, 1],
        };
        if (ev.key === "Enter" || ev.key === " ") {
          engage(KEY_MS);
          if (ph === "hold" || ph === "still") nextPuzzle();
          else if (ph === "solve") {
            ensureSel();
            if (sel >= 0) reveal(sel);
            publish();
          }
          return true;
        }
        const arrow = arrows[ev.key];
        if (arrow) {
          engage(KEY_MS);
          if (selectable(ph)) {
            if (sel < 0) ensureSel();
            else moveCursor(arrow[0], arrow[1]);
            publish();
          }
          return true;
        }
        if (ev.key === "Backspace") {
          engage(KEY_MS);
          if (ph !== "solve") return true;
          ensureSel();
          // Like a solver: an empty cell sends the cursor back one cell first; only the visitor's letters are erased.
          const erasable = (cell: number) => cell >= 0 && user[cell] === 1 && model.plans[grid]!.fillAt[cell]! > t;
          if (!erasable(cur)) {
            const cells = model.grids[grid]!.entries[sel]?.cells ?? [];
            const at = cells.indexOf(cur);
            if (at > 0 && !filledNow(cur)) cur = cells[at - 1]!;
          }
          if (erasable(cur)) {
            user[cur] = 0;
            userCount--;
            userSnap = user.slice();
            rev++;
          }
          publish();
          return true;
        }
        const typed = graphemes(ev.key);
        if (typed.length !== 1) return false;
        engage(KEY_MS);
        if (ph !== "solve") return true;
        ensureSel();
        const letter = model.grids[grid]!.letters[cur];
        if (cur < 0 || letter == null) return true;
        if (typed[0] === letter) {
          fill(cur);
          advance();
        } else {
          flagWrong(cur, typed[0]!);
        }
        publish();
        checkComplete();
        kick();
        return true;
      },
      focus() {
        engage(KEY_MS);
        voiced = true;
        if (selectable(phaseNow())) ensureSel();
        publish();
      },
      leave() {
        engagedUntil = Math.min(engagedUntil, performance.now() + LEAVE_MS);
        scheduleIdle();
      },
      touch() {
        engage(ACT_MS);
      },
    };
    ctlRef.current = ctl;

    // --- the flight of the key word -----------------------------------------------------------------------------
    const overlay = () => Array.from(flyRef.current?.children ?? []) as HTMLElement[];
    const hideOverlay = () => overlay().forEach((el) => (el.style.opacity = "0"));

    const measureFly = () => {
      const g = model.grids[grid];
      const gridEl = gridRef.current;
      const slot = slotRef.current;
      if (!g || !gridEl || !slot) return null;
      const box = root.getBoundingClientRect();
      const scale = root.offsetWidth ? box.width / root.offsetWidth : 1;
      const boxes = Array.from(slot.querySelectorAll<HTMLElement>("[data-slot]"));
      const cells = g.entries[g.keyEntry]?.cells ?? [];
      const els = overlay();
      const items = cells.map((cell, i) => {
        const cellEl = gridEl.querySelector<HTMLElement>(`[data-cell="${cell}"]`);
        const boxEl = boxes[i];
        const el = els[i];
        if (!cellEl || !boxEl || !el) return { dx: 0, dy: 0, s0: 1 };
        const c = cellEl.getBoundingClientRect();
        const s = boxEl.getBoundingClientRect();
        const slotFont = parseFloat(getComputedStyle(boxEl).fontSize) || 16;
        const cellFont = parseFloat(getComputedStyle(cellEl.querySelector(".dmcw-ch") ?? cellEl).fontSize) || slotFont;
        el.style.left = `${(s.left - box.left) / (scale || 1)}px`;
        el.style.top = `${(s.top - box.top) / (scale || 1)}px`;
        el.style.width = `${s.width / (scale || 1)}px`;
        el.style.height = `${s.height / (scale || 1)}px`;
        el.style.fontSize = `${slotFont}px`;
        return {
          dx: (c.left + c.width / 2 - (s.left + s.width / 2)) / (scale || 1),
          dy: (c.top + c.height / 2 - (s.top + s.height / 2)) / (scale || 1),
          s0: cellFont / slotFont,
        };
      });
      return { grid, items };
    };

    const paintFly = (plan: Plan) => {
      if (t < plan.tFly || t >= plan.tHold) return;
      if (!fly || fly.grid !== grid || flyDirty) {
        fly = measureFly();
        flyDirty = false;
      }
      if (!fly) return;
      const els = overlay();
      fly.items.forEach((it, i) => {
        const el = els[i];
        if (!el) return;
        const p = Math.min(1, Math.max(0, (t - plan.tFly - i * plan.stagger) / plan.flyMs));
        const e = easeInOut(p);
        const lift = Math.sin(Math.PI * e) * Math.min(90, Math.abs(it.dy) * 0.35 + 24);
        const x = it.dx * (1 - e);
        const y = it.dy * (1 - e) - lift;
        const s = it.s0 + (1 - it.s0) * e;
        el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
        el.style.opacity = "1";
      });
    };

    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min(64, Math.max(0, now - last));
      last = now;
      let plan = model.plans[grid]!;
      // While the visitor plays, the solver waits on the grid being solved and on the solved grid; the build, the
      // flash, the flight and the wipe always run to their end.
      const ph0 = phaseAt(plan, t);
      const frozen = performance.now() < engagedUntil && (ph0 === "solve" || ph0 === "hold");
      if (!frozen) t += dt;
      // Letters of the words the visitor clicked are typed in one by one.
      if (reveals.length) {
        const due = reveals.filter((r) => r.at <= now);
        if (due.length) {
          reveals = reveals.filter((r) => r.at > now);
          due.forEach((r) => fill(r.cell));
          if (!reveals.length) {
            publish();
            checkComplete();
            plan = model.plans[grid]!;
          }
        }
      }
      if (!loop && t >= plan.tErase) {
        // One pass only: stay on the solved grid with the key word in the headline.
        t = plan.tErase - 1;
        publish();
        if (!raf && (reveals.length || performance.now() < engagedUntil)) raf = requestAnimationFrame(tick);
        return;
      }
      if (t >= plan.tEnd) {
        t -= plan.tEnd;
        grid = (grid + 1) % model.plans.length;
        plan = model.plans[grid]!;
        fly = null;
        resetUser();
      }
      if (userCount && !frozen && phaseAt(plan, t) === "solve") {
        // Words the visitor has already filled are not typed again: the solver goes on to the next empty one.
        for (;;) {
          const w = plan.windows.find((x) => t >= x.start && t < x.end);
          const entry = w ? model.grids[grid]!.entries[w.entry] : undefined;
          if (!w || !entry || !entry.cells.every((c) => user[c] || plan.fillAt[c]! <= w.start)) break;
          t = w.end;
        }
      }
      if (t >= plan.tErase) inPlace = false;
      else if (t >= plan.tHold) inPlace = true;
      publish();
      paintFly(plan);
      if (running() && !raf) raf = requestAnimationFrame(tick);
    };

    const running = () => visible && !document.hidden && !reduced;
    function start() {
      if (reduced) {
        stop();
        hideOverlay();
        publish();
        return;
      }
      if (raf || !running()) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
    function stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    const onMotionChange = () => {
      reduced = motionQuery.matches;
      stop();
      grid = 0;
      resetUser();
      solvedStill = true;
      if (!reduced) {
        t = openingTime(model.plans[0]!);
        inPlace = true;
        fly = null;
      }
      publish();
      start();
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    const io = new IntersectionObserver(([entry]) => {
      visible = entry ? entry.isIntersecting : true;
      if (visible) start();
      else stop();
    });
    io.observe(root);
    const ro = new ResizeObserver(() => {
      flyDirty = true;
    });
    ro.observe(root);
    motionQuery.addEventListener("change", onMotionChange);
    document.addEventListener("visibilitychange", onVisibility);
    start();

    return () => {
      stop();
      clearTimeout(idleTimer);
      clearTimeout(wrongTimer);
      if (ctlRef.current === ctl) ctlRef.current = null;
      io.disconnect();
      ro.disconnect();
      motionQuery.removeEventListener("change", onMotionChange);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [ready, model, loop]);

  // The flying copies are hidden in the same commit that shows the key word in the headline.
  useIsomorphicLayoutEffect(() => {
    if (view.phase === "fly") return;
    Array.from(flyRef.current?.children ?? []).forEach((el) => ((el as HTMLElement).style.opacity = "0"));
  }, [view.phase, view.grid]);

  const n = model.n;
  const grid = model.grids[view.grid] ?? model.grids[0]!;
  const plan = model.plans[view.grid] ?? model.plans[0]!;
  const { phase } = view;
  const still = phase === "still";
  const keyEntry = grid.entries[grid.keyEntry];
  const keyCells = new Map<number, number>((keyEntry?.cells ?? []).map((c, i) => [c, i]));
  const activeEntry = view.active >= 0 ? grid.entries[view.active] : undefined;
  const activeCells = new Set(activeEntry?.cells ?? []);
  const window_ = plan.windows.find((w) => w.entry === view.active);
  const stepNow = window_ && view.step >= 0 ? window_.steps[view.step] : undefined;
  const play = view.play;
  const cursorCell = play
    ? view.cur
    : activeEntry
      ? stepNow
        ? stepNow.cell
        : activeEntry.cells[0]
      : -1;
  const solvedLook = phase === "solved" || phase === "fly" || phase === "hold" || still;
  const dimOthers = phase === "solved" || phase === "fly" || phase === "hold";
  const keyGone = phase === "fly" || phase === "hold" || phase === "erase";
  const shown = phase !== "pre" && phase !== "clear";
  const lettersOut = phase === "erase" || phase === "clear";
  const user = view.user;
  /** A cell shows its letter: typed by the solver by now, or filled by the visitor. */
  const cellFilled = (i: number) =>
    grid.letters[i] != null &&
    (still || (shown && phase !== "build" && (plan.fillAt[i]! <= view.t || (user !== null && user[i] === 1))));
  // A click on a solved grid brings the next one; while the grid is built or wiped, clicks wait.
  const canNext = interactive && loop && (phase === "hold" || still);
  const ctl = () => ctlRef.current;

  // Clue in the bar above the grid: the one being solved; the first one while the grid is built; the key word after.
  const barEntry =
    activeEntry ??
    (phase === "build" || phase === "pre" ? grid.entries[plan.order[0] ?? 0] : keyEntry) ??
    grid.entries[0];
  const dirName = (d: Dir) => (d ? downLabel : acrossLabel);

  const [before, after] = heading.includes("{word}")
    ? (heading.split("{word}", 2) as [string, string])
    : [heading.endsWith(" ") ? heading : `${heading} `, ""];
  const wide = (ch: string) => /[ᄀ-ᅟ⺀-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦]/.test(ch);

  const action =
    "inline-flex h-12 items-center justify-center rounded-[var(--radius)] border px-6 text-[15px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

  return (
    <section
      ref={rootRef}
      aria-labelledby={headingId}
      className={cn(
        "relative isolate flex min-h-full w-full flex-col overflow-hidden bg-background font-sans text-foreground",
        className,
      )}
      style={{ ...(scheme ? schemeVars(scheme, accentColor) : null), ["--dmcw-n" as string]: n } as React.CSSProperties}
    >
      <style>{STYLE}</style>
      <div className="relative flex flex-1 items-center">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-5 py-14 sm:px-12 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:items-center lg:gap-12 lg:py-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] xl:gap-20">
          {/* Left column on large screens; on phones its parts interleave with the grid (display: contents). */}
          <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:items-start">
            <div className="order-1 flex min-w-0 flex-col items-start">
              <span className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 font-mono text-xs leading-5 text-muted-foreground">
                <span aria-hidden className="grid size-3 grid-cols-2 gap-px">
                  <span className="bg-foreground" />
                  <span className="border border-border" />
                  <span className="border border-border" />
                  <span className="bg-foreground" />
                </span>
                {eyebrow}
              </span>
              <h1
                id={headingId}
                className="mt-5 max-w-[15ch] text-balance text-4xl font-semibold leading-[1.06] tracking-tight sm:text-5xl lg:text-[3rem] xl:text-6xl"
              >
                {before}
                <span ref={slotRef} className="whitespace-nowrap">
                  <span className="sr-only">{keyword}</span>
                  <span aria-hidden className="inline-flex gap-[0.06em] align-baseline">
                    {model.keyLetters.map((ch, i) => {
                      const here = i < view.arrived;
                      return (
                        <span
                          key={i}
                          data-slot=""
                          className={cn(
                            "inline-flex h-[1.06em] items-center justify-center border-b-[0.07em] font-mono font-semibold tracking-normal",
                            here ? "" : "border-border",
                          )}
                          style={{
                            width: wide(ch) ? "1.04em" : "0.68em",
                            borderColor: here ? "var(--dmcw-accent-text, currentColor)" : undefined,
                            color: here ? "var(--dmcw-accent-text, currentColor)" : "transparent",
                          }}
                        >
                          {ch}
                        </span>
                      );
                    })}
                  </span>
                </span>
                {after}
              </h1>
              {subheading ? (
                <p className="mt-5 max-w-[34rem] text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
                  {subheading}
                </p>
              ) : null}
            </div>

            <div className="order-2 flex flex-wrap items-center gap-3 lg:mt-7">
              <a
                href={primaryAction.href}
                className={cn(action, "border-transparent bg-primary text-primary-foreground hover:bg-primary/90")}
              >
                {primaryAction.label}
              </a>
              <a href={secondaryAction.href} className={cn(action, "border-border bg-background text-foreground hover:bg-muted")}>
                {secondaryAction.label}
              </a>
            </div>

            {/* Clue lists of every grid share one cell, so the block keeps the height of the longest: no layout shift. */}
            <div
              className="order-4 grid w-full min-w-0 lg:mt-7"
              onPointerLeave={interactive ? (ev) => ev.pointerType !== "touch" && ctl()?.leave() : undefined}
            >
              {model.grids.map((g, gi) => {
                const current = gi === view.grid;
                const plan_ = model.plans[gi]!;
                return (
                  <div
                    key={gi}
                    aria-hidden={current ? undefined : true}
                    className={cn(
                      "dmcw-fade grid grid-cols-1 gap-x-8 gap-y-5 [grid-area:1/1] sm:grid-cols-2",
                      current ? "visible opacity-100" : "invisible opacity-0",
                    )}
                  >
                    {([0, 1] as Dir[]).map((dir) => {
                      const items = g.entries
                        .map((e, i) => ({ e, i }))
                        .filter((x) => x.e.dir === dir)
                        .sort((a, b) => a.e.num - b.e.num);
                      if (!items.length) return null;
                      const titleId = `${headingId}-g${gi}-${dir}`;
                      return (
                        <div key={dir} className="min-w-0">
                          <p
                            id={titleId}
                            className="mb-2 border-b border-border pb-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground"
                          >
                            {dirName(dir)}
                          </p>
                          <ol aria-labelledby={titleId} className="flex flex-col gap-1">
                            {items.map(({ e, i }) => {
                              const w = plan_.windows.find((x) => x.entry === i);
                              const isActive = current && view.active === i;
                              const done =
                                current &&
                                (still ||
                                  (phase === "solve" && w !== undefined && view.t >= w.end) ||
                                  (phase === "solve" && e.cells.every(cellFilled)) ||
                                  phase === "solved" ||
                                  phase === "fly" ||
                                  phase === "hold" ||
                                  phase === "erase" ||
                                  phase === "clear");
                              return (
                                <li
                                  key={i}
                                  className={cn(
                                    "relative flex gap-2.5 rounded-[calc(var(--radius)-2px)] px-2 py-0.5 text-[13px] leading-snug transition-colors duration-300",
                                    isActive ? "bg-muted text-foreground" : done ? "text-foreground" : "text-muted-foreground",
                                    interactive && current && "dmcw-clue hover:text-foreground",
                                  )}
                                  // Pointing at a clue lights up its word in the grid; a click or tap types it in.
                                  onPointerMove={
                                    interactive && current
                                      ? (ev) => ev.pointerType !== "touch" && !isActive && ctl()?.hoverEntry(i)
                                      : undefined
                                  }
                                  onClick={interactive && current ? () => ctl()?.clickEntry(i) : undefined}
                                >
                                  <span
                                    aria-hidden
                                    className="absolute inset-y-1 start-0 w-[2px] rounded-full transition-opacity duration-300"
                                    style={{ background: "var(--dmcw-accent, currentColor)", opacity: isActive ? 1 : 0 }}
                                  />
                                  <span
                                    className="w-5 shrink-0 text-end font-mono font-semibold tabular-nums"
                                    style={e.key ? { color: "var(--dmcw-accent-text, currentColor)" } : undefined}
                                  >
                                    {e.num}
                                  </span>
                                  <span className="min-w-0">
                                    {e.clue}
                                    <span className="sr-only">{`, ${answerLabel}: ${e.text}`}</span>
                                  </span>
                                </li>
                              );
                            })}
                          </ol>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>

          {/* The puzzle: the cells are decorative (the lists hold the text); the grid itself is playable. */}
          <div
            aria-hidden={interactive ? undefined : true}
            className={cn(
              "dmcw-fade order-3 mx-auto w-full min-w-0 max-w-[27rem] select-none lg:max-w-none",
              ready ? "opacity-100" : "opacity-0",
            )}
            onPointerMove={
              interactive
                ? (ev) => {
                    if (ev.pointerType === "touch") return;
                    const cell = (ev.target as HTMLElement).closest?.("[data-cell]");
                    ctl()?.hoverCell(cell ? Number(cell.getAttribute("data-cell")) : -1);
                  }
                : undefined
            }
            onPointerDown={interactive ? (ev) => ev.pointerType === "touch" && ctl()?.touch() : undefined}
            onPointerLeave={interactive ? (ev) => ev.pointerType !== "touch" && ctl()?.leave() : undefined}
          >
            <div
              aria-hidden
              className="flex h-[3.4rem] items-center gap-3 border-x-2 border-t-2 border-foreground px-3"
              style={{
                borderColor: ready ? "var(--dmcw-frame)" : undefined,
                background: "var(--dmcw-word, transparent)",
              }}
            >
              <span
                className="shrink-0 font-mono text-[11px] font-semibold uppercase leading-none tracking-[0.14em]"
                style={{ color: "var(--dmcw-accent-text, currentColor)" }}
              >
                {barEntry ? `${barEntry.num} ${dirName(barEntry.dir)}` : ""}
              </span>
              <span className="line-clamp-2 min-w-0 flex-1 text-[13px] leading-snug text-foreground">{barEntry?.clue}</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
                {view.grid + 1}/{model.grids.length}
              </span>
            </div>
            <div
              ref={gridRef}
              {...(interactive
                ? {
                    role: "application",
                    tabIndex: 0,
                    "aria-label": puzzleLabel,
                    "aria-describedby": hint ? hintId : undefined,
                    onClick: (ev: React.MouseEvent<HTMLDivElement>) => {
                      const cell = (ev.target as HTMLElement).closest?.("[data-cell]");
                      if (cell) ctl()?.clickCell(Number(cell.getAttribute("data-cell")));
                    },
                    onKeyDown: (ev: React.KeyboardEvent<HTMLDivElement>) => {
                      if (ctl()?.key(ev)) ev.preventDefault();
                    },
                    onFocus: () => ctl()?.focus(),
                    onBlur: () => ctl()?.leave(),
                  }
                : { "aria-hidden": true })}
              data-play={play ? "" : undefined}
              data-next={canNext ? "" : undefined}
              className="dmcw-grid relative grid aspect-square w-full border-2 border-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              style={{
                gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`,
                // fixed rows too: a row with typed letters must not grow taller than an empty one
                gridTemplateRows: `repeat(${n}, minmax(0, 1fr))`,
                gap: "1px",
                background: "var(--dmcw-block, transparent)",
                borderColor: ready ? "var(--dmcw-frame)" : undefined,
              }}
            >
              {grid.letters.map((letter, i) => {
                const r = Math.floor(i / n);
                const c = i % n;
                const open = letter !== null;
                const placed = shown;
                const isBlock = !open && placed;
                const filled = cellFilled(i);
                const keyIndex = keyCells.get(i);
                const isKey = keyIndex !== undefined;
                const keyLit = isKey && solvedLook && !(phase === "fly" || phase === "hold");
                const isCursor = i === cursorCell && (phase === "solve" || play);
                const inWord = activeCells.has(i) && (phase === "solve" || play);
                const isWrong = view.wrong === i;
                const picking = isCursor && stepNow?.pick === true && stepNow.cell === i;
                let bg = "var(--dmcw-cell)";
                if (isBlock) bg = "var(--dmcw-block)";
                else if (keyLit) bg = "var(--dmcw-accent)";
                else if (isKey && keyGone && phase !== "erase") bg = "var(--dmcw-word)";
                else if (isCursor) bg = "var(--dmcw-cursor)";
                else if (inWord) bg = "var(--dmcw-word)";
                const delay =
                  phase === "build"
                    ? (r + c) * 26
                    : phase === "clear"
                      ? (2 * n - r - c) * 14
                      : keyLit && phase === "solved"
                        ? (keyIndex ?? 0) * 70
                        : 0;
                return (
                  <div
                    key={i}
                    aria-hidden
                    data-cell={i}
                    data-flash={keyLit && phase === "solved" ? "" : undefined}
                    data-wrong={isWrong ? "" : undefined}
                    className={cn(
                      "dmcw-cell relative flex items-center justify-center overflow-hidden",
                      interactive && open && "dmcw-open",
                    )}
                    style={{
                      background: bg,
                      transitionDelay: `${delay}ms`,
                      animationDelay: `${delay}ms`,
                      color: keyLit ? "var(--dmcw-accent-ink)" : "var(--dmcw-fg)",
                    }}
                  >
                    {open && grid.nums[i] ? (
                      <span
                        className="dmcw-num absolute start-[6%] top-[5%] font-mono font-medium tabular-nums"
                        style={{
                          opacity: placed && !lettersOut ? (dimOthers && !isKey ? 0.4 : 0.75) : 0,
                          transitionDelay: `${delay}ms`,
                        }}
                      >
                        {grid.nums[i]}
                      </span>
                    ) : null}
                    {filled ? (
                      <span
                        key={`${view.grid}-${i}`}
                        className="dmcw-ch font-mono font-semibold uppercase"
                        data-typed={still ? undefined : ""}
                        style={{
                          opacity:
                            lettersOut || (isKey && keyGone) ? 0 : dimOthers && !isKey && !(play && inWord) ? 0.32 : 1,
                          transitionDelay: lettersOut ? `${(r + c) * 12}ms` : "0ms",
                        }}
                      >
                        <span className="dmcw-pk" data-pick={picking ? "" : undefined}>
                          {letter}
                        </span>
                      </span>
                    ) : isWrong && view.wrongCh ? (
                      <span
                        className="dmcw-ch font-mono font-semibold uppercase"
                        style={{ color: "var(--dmcw-accent-text, currentColor)", opacity: 0.7 }}
                      >
                        {view.wrongCh}
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>
            {interactive ? (
              <>
                {hint ? (
                  <p
                    id={hintId}
                    className="mt-2.5 flex items-start gap-2 font-mono text-[11px] leading-4 text-muted-foreground"
                  >
                    <span
                      aria-hidden
                      className="dmcw-caret mt-0.5 inline-block h-3 w-[3px] shrink-0"
                      style={{ background: "var(--dmcw-accent, currentColor)" }}
                    />
                    <span className="min-w-0 text-pretty">{hint}</span>
                  </p>
                ) : null}
                {/* The word picked from the keyboard, by a click or a tap is read out with its clue (a hover is not). */}
                <span className="sr-only" aria-live="polite">
                  {play && view.voiced && activeEntry ? `${activeEntry.num} ${dirName(activeEntry.dir)}: ${activeEntry.clue}` : ""}
                </span>
              </>
            ) : null}
          </div>
        </div>
      </div>

      {/* Copies of the key word's letters that fly from the grid into the headline (positioned while flying). */}
      <div ref={flyRef} aria-hidden className="pointer-events-none absolute inset-0 z-20 overflow-visible">
        {model.keyLetters.map((ch, i) => (
          <span
            key={i}
            className="absolute left-0 top-0 flex items-center justify-center font-mono font-semibold leading-none will-change-transform"
            style={{ opacity: 0, color: "var(--dmcw-accent-text, currentColor)", transformOrigin: "50% 50%" }}
          >
            {ch}
          </span>
        ))}
      </div>
    </section>
  );
}

export default CrosswordHero;

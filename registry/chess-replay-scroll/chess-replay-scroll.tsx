"use client";
/**
 * Chess Replay Scroll (Dotmira catalog)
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

/** Annotation glyphs a move can carry, from best to worst. */
export type MoveGlyph = "!!" | "!" | "!?" | "?!" | "?" | "??";

/** The comment shown beside one move. A plain string is used as the text. */
export type ReplayComment = {
  /** Short headline of the step. */
  title?: string;
  /** One or two sentences under the headline. */
  text?: string;
};

export type ChessReplayLabels = {
  /** Word before the move number: "Move 5". */
  move: string;
  /** Headline of the starting position, before the first move. */
  start: string;
  /** Shown with the result when the last move is mate. */
  checkmate: string;
  /** Hint at the bottom of the stage before the first move. */
  scroll: string;
  /** Names of the annotation glyphs, shown next to the glyph. */
  glyphs: Record<MoveGlyph, string>;
  /** Hint under the timeline: what the pointer does on the board. */
  drag: string;
  /** Accessible names of the replay controls. */
  previous: string;
  next: string;
  play: string;
  pause: string;
  /** Accessible name of the timeline slider. */
  timeline: string;
};

export type ChessReplayScrollProps = Omit<React.ComponentPropsWithoutRef<"section">, "children"> & {
  /**
   * The game, one move per token, in coordinate notation: "e2e4", "g1-f3", "Ng1f3", "f3xe5", "e7e8=Q", "O-O".
   * Move numbers ("1.", "12...") and results ("1-0") are ignored. A token may end with "+" or "#" and with an
   * annotation glyph: "!!", "!", "!?", "?!", "?", "??". Positions are worked out by the component: captures,
   * castling, en passant and promotion included. A move that does not fit the position is skipped.
   * @default Legal's mate in 13 half-moves
   */
  moves?: string;
  /**
   * One comment per move token, in the same order (null leaves a move without a comment; the move itself is
   * still listed). A glyph on the move turns into an accent on the comment's headline.
   */
  comments?: ReadonlyArray<ReplayComment | string | null | undefined>;
  /** Heading of the panel beside the board. */
  heading?: string;
  /** Text of the starting position, shown before the first move. */
  intro?: string;
  /**
   * Starting position as FEN (placement, side to move, …; only the placement, the side to move and the move
   * number are read).
   * @default the standard starting position
   */
  start?: string;
  /** Which side sits at the bottom of the board. @default "white" */
  orientation?: "white" | "black";
  /**
   * Scroll length of the whole section (CSS length). The stage stays pinned for this length minus one screen.
   * Viewport units (vh, svh, dvh, lvh) are counted in heights of the pinned stage. By default every half-move
   * gets half a screen.
   */
  height?: string;
  /** Texts of the component itself, for other languages. */
  labels?: Partial<Omit<ChessReplayLabels, "glyphs">> & { glyphs?: Partial<Record<MoveGlyph, string>> };
  /** Extra classes for the outer `<section>`. */
  className?: string;
  /** Shown under the last comment once the game is over, for example a button. */
  children?: React.ReactNode;
  /**
   * The game can also be played by hand: drag across the board to scrub through the moves (a square of travel is one
   * half-move), click or tap it for the next move, hover a piece to see its route through the game; a timeline with
   * previous / play / next buttons and a slider (arrow keys, Home, End) sits above the comment, and the moves in the
   * move list jump to their position. Scrolling the page takes control back. With false the section follows the
   * scroll only, as a plain scroll story.
   * @default true
   */
  interactive?: boolean;
  /**
   * Once the visitor has played by hand and stops (or stays on the pinned stage without scrolling for a while), the
   * game replays by itself move by move and starts over after the mate. The pause button stops it for good; the page
   * scroll takes control back at any moment.
   * @default true
   */
  autoReplay?: boolean;
};

type Side = "w" | "b";
type Kind = "k" | "q" | "r" | "b" | "n" | "p";
type Piece = { side: Side; kind: Kind };
/** Where a piece is drawn: board columns and rows from the viewer's top left (fractions allowed), scale, rotation. */
type Pose = { x: number; y: number; s: number; r: number };
type Ply = {
  /** Index of the move token in `moves`: pairs the move with `comments[token]`. */
  token: number;
  side: Side;
  number: number;
  mover: number;
  rook: number;
  captured: number;
  from: number;
  to: number;
  check: "" | "+" | "#";
  glyph: MoveGlyph | null;
  notation: string;
};
type Game = {
  pieces: Piece[];
  plies: Ply[];
  /** frames[k]: poses after k half-moves; one extra frame at the end for the finale (the mated king lies down). */
  frames: Pose[][];
  /** kinds[k]: piece kinds after k half-moves (a promoted pawn changes kind). */
  kinds: Kind[][];
  /** The mated king, or -1. */
  mated: number;
};
type Ui = { step: number; kindFrame: number; finale: boolean };
/** Playing by hand: what the board, the timeline and the page scroll can ask for. */
type Engine = {
  onScroll: () => void;
  grab: () => void;
  scrub: (p: number) => void;
  drop: () => void;
  /** The next half-move; at the end, with `wrap`, back to the start. */
  next: (wrap?: boolean) => void;
  prev: () => void;
  /** -1 is the starting position, plies.length the finale. */
  goTo: (k: number) => void;
  toggle: () => void;
  setActive: (on: boolean) => void;
  isHand: () => boolean;
};

/* Scroll timeline, in units: the starting position, one unit per half-move, the finale. */
const INTRO = 0.6;
const FINALE = 1.4;
const SCREENS_PER_UNIT = 0.5;
/* Inside one half-move (0…1): the arrow is drawn, the piece travels, the captured piece leaves for the edge. */
const ARROW_END = 0.3;
const MOVE = [0.1, 0.6] as const;
const ROOK = [0.38, 0.75] as const;
const CAPTURE = [0.48, 0.82] as const;
const FINALE_SHOW = 0.3;
/* The pivot of a falling king: the middle of its base, below the centre of the square (in % of the square). */
const PIVOT = 32;

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w - - 0 1";
const LEGAL_MATE = "e2e4 e7e5 g1f3 d7d6 f1c4 c8g4 b1c3 g7g6? f3e5! g4d1?? c4f7+ e8e7 c3d5#";
const DEFAULT_COMMENTS: ReplayComment[] = [
  { title: "Claim the centre", text: "The king's pawn steps forward and opens the way for the queen and the bishop." },
  { title: "The same claim", text: "Black answers in kind and puts a pawn in the middle too." },
  { title: "Develop with a threat", text: "The knight comes out and attacks the pawn on e5 at once." },
  { title: "A solid guard", text: "The pawn protects e5 but shuts in the bishop behind it." },
  { title: "Aim at f7", text: "The bishop looks at the weakest square next to the black king." },
  { title: "The pin", text: "The bishop pins the knight: if it moves, the queen behind it falls." },
  { title: "One more piece", text: "White brings the other knight out and seems to ignore the pin." },
  { title: "A slow move", text: "Black spends a move on the flank while the centre is open." },
  { title: "The knight jumps anyway", text: "It takes the pawn and leaves the queen hanging on purpose." },
  { title: "The queen is taken", text: "Black grabs the queen and leaves the king without guards." },
  { title: "Check", text: "The bishop takes on f7 and drives the king out." },
  { title: "The only square", text: "The king has nowhere else to go." },
  { title: "Mate", text: "The second knight closes the net: three minor pieces beat a queen." },
];
const DEFAULT_LABELS: ChessReplayLabels = {
  move: "Move",
  start: "Starting position",
  checkmate: "Checkmate",
  scroll: "Scroll to play",
  glyphs: {
    "!!": "Brilliant",
    "!": "Good move",
    "!?": "Interesting",
    "?!": "Dubious",
    "?": "Mistake",
    "??": "Blunder",
  },
  drag: "Drag the board to replay · click for the next move",
  previous: "Previous move",
  next: "Next move",
  play: "Play the game",
  pause: "Pause the game",
  timeline: "Game timeline",
};

/* Playing by hand: timings in ms. */
const STEP_MS = 800;
const HOLD_STEP_MS = 950;
const HOLD_CALM_MS = 1700;
const HOLD_END_MS = 2600;
const HOLD_START_MS = 1000;
const REWIND_MS = 1700;
const BLEND_MS = 450;
const SNAP_MS = 260;
/* The visitor stops playing by hand → the game goes on by itself after this pause. */
const IDLE_HAND_MS = 3500;
/* The stage is pinned and the page has not been scrolled for this long → the game plays by itself. */
const IDLE_SCROLL_MS = 6000;
/* A page scroll bigger than this (px) while playing by hand hands control back to the scroll. */
const SCROLL_TAKEBACK = 8;
/* A pointer that moves less than this (px) before it is released is a click. */
const DRAG_SLOP = 6;
/* Where a half-move rests (0…1 of its slot): the piece has landed and the captured one has left. */
const REST = 0.9;

/** How a glyph shows: an accent on the headline, the glyph badge, the colour of the arrow. */
const ACCENTS: Record<MoveGlyph, { title: string; badge: string; stroke: string; fill: string }> = {
  "!!": {
    title:
      "rounded-sm bg-primary/15 underline decoration-primary decoration-[0.12em] underline-offset-[0.18em] [box-decoration-break:clone]",
    badge: "border-primary bg-primary text-primary-foreground",
    stroke: "stroke-primary",
    fill: "fill-primary",
  },
  "!": {
    title: "underline decoration-primary decoration-[0.1em] underline-offset-[0.2em]",
    badge: "border-primary text-primary",
    stroke: "stroke-primary",
    fill: "fill-primary",
  },
  "!?": {
    title: "underline decoration-primary decoration-dotted decoration-[0.12em] underline-offset-[0.22em]",
    badge: "border-dashed border-primary text-primary",
    stroke: "stroke-primary",
    fill: "fill-primary",
  },
  "?!": {
    title: "underline decoration-muted-foreground decoration-wavy decoration-[0.06em] underline-offset-[0.24em]",
    badge: "border-dashed border-muted-foreground text-muted-foreground",
    stroke: "stroke-muted-foreground",
    fill: "fill-muted-foreground",
  },
  "?": {
    title: "underline decoration-destructive decoration-wavy decoration-[0.06em] underline-offset-[0.24em]",
    badge: "border-destructive text-destructive",
    stroke: "stroke-destructive",
    fill: "fill-destructive",
  },
  "??": {
    title:
      "rounded-sm bg-destructive/10 underline decoration-destructive decoration-wavy decoration-[0.08em] underline-offset-[0.24em] [box-decoration-break:clone]",
    badge: "border-destructive bg-destructive text-background",
    stroke: "stroke-destructive",
    fill: "fill-destructive",
  },
};
const PLAIN_ARROW = { stroke: "stroke-foreground", fill: "fill-foreground" };

const VIEWPORT_LENGTH = /^\s*(\d*\.?\d+)\s*(?:vh|svh|dvh|lvh)\s*$/i;
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";
const GLYPH = "(!!|\\?\\?|!\\?|\\?!|!|\\?)?";
const COORD = new RegExp(`^([KQRBN])?([a-h][1-8])[-x:×–]?([a-h][1-8])(?:=?([QRBNqrbn]))?([+#])?${GLYPH}$`);
const CASTLE = new RegExp(`^([O0])-\\1(-\\1)?([+#])?${GLYPH}$`);
const FILES = "abcdefgh";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const backOut = (t: number) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
const squareName = (sq: number) => `${FILES[sq % 8]}${Math.floor(sq / 8) + 1}`;
const squareOf = (name: string) => FILES.indexOf(name[0]) + (Number(name[1]) - 1) * 8;

function parseStart(fen: string) {
  const [placement = "", turn = "w", , , , full = "1"] = fen.trim().split(/\s+/);
  const rows = placement.split("/");
  if (rows.length !== 8) return null;
  const board: number[] = new Array(64).fill(-1);
  const pieces: Piece[] = [];
  for (let row = 0; row < 8; row++) {
    let file = 0;
    for (const ch of rows[row]) {
      if (/[1-8]/.test(ch)) {
        file += Number(ch);
        continue;
      }
      const kind = ch.toLowerCase();
      if (!"kqrbnp".includes(kind) || file > 7) return null;
      board[(7 - row) * 8 + file] = pieces.length;
      pieces.push({ side: ch === kind ? "b" : "w", kind: kind as Kind });
      file++;
    }
    if (file !== 8) return null;
  }
  return { board, pieces, side: (turn === "b" ? "b" : "w") as Side, number: Math.max(1, parseInt(full, 10) || 1) };
}

/** Plays the moves on a board of piece ids and records where every piece is after each half-move. No engine:
 *  a move only has to start on a piece and not land on a piece of the same side. */
function buildGame(moves: string, start: string, orientation: "white" | "black"): Game {
  const setup = parseStart(start) ?? parseStart(START_FEN)!;
  const { board, pieces } = setup;
  const flip = orientation === "black";
  const bottom: Side = flip ? "b" : "w";
  const where = new Array<number>(pieces.length).fill(-1);
  board.forEach((id, sq) => {
    if (id >= 0) where[id] = sq;
  });
  const kinds = pieces.map((p) => p.kind);
  const trays: Record<Side, number> = { w: 0, b: 0 };
  const trayPose = new Array<Pose | null>(pieces.length).fill(null);
  const poseOn = (sq: number): Pose =>
    flip
      ? { x: 7 - (sq % 8), y: Math.floor(sq / 8), s: 1, r: 0 }
      : { x: sq % 8, y: 7 - Math.floor(sq / 8), s: 1, r: 0 };
  const poseOf = (id: number) => trayPose[id] ?? poseOn(where[id]);

  const frames: Pose[][] = [pieces.map((_, id) => poseOf(id))];
  const kindFrames: Kind[][] = [kinds.slice()];
  const plies: Ply[] = [];
  let side = setup.side;
  let number = setup.number;
  let token = -1;

  for (const raw of moves.split(/[\s,;]+/)) {
    const tok = raw.replace(/^\d+\.(?:\.\.|…)?/, "");
    if (!tok || /^(?:1-0|0-1|1\/2-1\/2|½-½|\*)$/.test(tok)) continue;
    token++;
    let from = -1;
    let to = -1;
    let promo: Kind | null = null;
    let check: Ply["check"] = "";
    let glyph: MoveGlyph | null = null;
    const castle = CASTLE.exec(tok);
    if (castle) {
      const king = where.findIndex((sq, id) => sq >= 0 && kinds[id] === "k" && pieces[id].side === side);
      from = king >= 0 ? where[king] : -1;
      to = from + (castle[2] ? -2 : 2);
      check = (castle[3] ?? "") as Ply["check"];
      glyph = (castle[4] ?? null) as MoveGlyph | null;
    } else {
      const m = COORD.exec(tok);
      if (!m) continue;
      from = squareOf(m[2]);
      to = squareOf(m[3]);
      promo = m[4] ? (m[4].toLowerCase() as Kind) : null;
      check = (m[5] ?? "") as Ply["check"];
      glyph = (m[6] ?? null) as MoveGlyph | null;
    }
    if (from < 0 || to < 0 || to > 63 || from === to) continue;
    const id = board[from];
    if (id < 0) continue;
    const mover = pieces[id];
    let captured = board[to];
    if (captured >= 0 && pieces[captured].side === mover.side) continue;
    if (kinds[id] === "p" && captured < 0 && from % 8 !== to % 8) {
      const passed = board[Math.floor(from / 8) * 8 + (to % 8)];
      if (passed >= 0 && pieces[passed].side !== mover.side && kinds[passed] === "p") captured = passed;
    }
    let rook = -1;
    let rookTo = -1;
    if (kinds[id] === "k" && Math.floor(from / 8) === Math.floor(to / 8) && Math.abs(to - from) === 2) {
      const rookFrom = to > from ? from - (from % 8) + 7 : from - (from % 8);
      const candidate = board[rookFrom];
      if (candidate >= 0 && kinds[candidate] === "r" && pieces[candidate].side === mover.side) {
        rook = candidate;
        rookTo = (from + to) / 2;
        board[rookFrom] = -1;
      }
    }
    if (captured >= 0) {
      board[where[captured]] = -1;
      where[captured] = -1;
      const taker = mover.side;
      trayPose[captured] = { x: trays[taker] * 0.5 - 0.25, y: taker === bottom ? 7.75 : -0.75, s: 0.5, r: 0 };
      trays[taker] = Math.min(15, trays[taker] + 1);
    }
    board[from] = -1;
    board[to] = id;
    where[id] = to;
    if (rook >= 0) {
      board[rookTo] = rook;
      where[rook] = rookTo;
    }
    const lastRank = Math.floor(to / 8) === (mover.side === "w" ? 7 : 0);
    const promoted = kinds[id] === "p" && lastRank ? (promo && promo !== "k" && promo !== "p" ? promo : "q") : null;
    const letter = kinds[id] === "p" ? "" : kinds[id].toUpperCase();
    if (promoted) kinds[id] = promoted;

    const notation =
      rook >= 0
        ? to > from
          ? "O-O"
          : "O-O-O"
        : `${letter}${squareName(from)}${captured >= 0 ? "×" : "–"}${squareName(to)}${promoted ? `=${promoted.toUpperCase()}` : ""}`;
    plies.push({
      token,
      side: mover.side,
      number,
      mover: id,
      rook,
      captured,
      from,
      to,
      check,
      glyph,
      notation: notation + check,
    });
    if (mover.side === "b") number++;
    side = mover.side === "w" ? "b" : "w";

    const prev = frames[frames.length - 1];
    const next = prev.slice();
    for (const moved of [id, rook, captured]) if (moved >= 0) next[moved] = poseOf(moved);
    frames.push(next);
    kindFrames.push(kinds.slice());
  }

  // Finale: after a mate the king of the side to move lies down inside its square (it falls about its base, so the
  // pose is shifted back by most of its height), toward the board's middle.
  const last = plies[plies.length - 1];
  const final = frames[frames.length - 1].slice();
  let mated = -1;
  if (last?.check === "#") {
    mated = pieces.findIndex((p, id) => p.kind === "k" && p.side !== last.side && where[id] >= 0);
    if (mated >= 0) {
      const at = final[mated];
      const dir = at.x >= 4 ? -1 : 1;
      final[mated] = { x: at.x - 0.3 * dir, y: at.y - 0.26, s: 0.94, r: 90 * dir };
    }
  }
  frames.push(final);
  kindFrames.push(kinds.slice());
  return { pieces, plies, frames, kinds: kindFrames, mated };
}

function transformOf(p: Pose): string {
  const move = `translate(${(p.x * 100).toFixed(2)}%, ${(p.y * 100).toFixed(2)}%)`;
  const scale = `scale(${p.s.toFixed(4)})`;
  return p.r
    ? `${move} translateY(${PIVOT}%) rotate(${p.r.toFixed(2)}deg) translateY(-${PIVOT}%) ${scale}`
    : `${move} ${scale}`;
}

const lerp = (a: Pose, b: Pose, t: number): Pose => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  s: a.s + (b.s - a.s) * t,
  r: a.r + (b.r - a.r) * t,
});

/** Pose of one piece at a moment of the timeline: slot -1 is the starting position, slot n the finale. */
function poseAt(g: Game, slot: number, f: number, reduced: boolean, id: number): { pose: Pose; lift: boolean; z: number } {
  if (slot < 0) return { pose: g.frames[0][id], lift: false, z: 1 };
  const a = g.frames[slot][id];
  const b = g.frames[slot + 1][id];
  if (reduced || a === b) return { pose: b, lift: false, z: 1 };
  if (slot >= g.plies.length) return { pose: lerp(a, b, backOut(clamp01((f - 0.04) / 0.5))), lift: false, z: 2 };
  const ply = g.plies[slot];
  if (id === ply.mover) {
    const m = inOut(clamp01((f - MOVE[0]) / (MOVE[1] - MOVE[0])));
    const pose = lerp(a, b, m);
    pose.s *= 1 + 0.14 * Math.sin(Math.PI * m);
    return { pose, lift: m > 0 && m < 1, z: 4 };
  }
  if (id === ply.rook) return { pose: lerp(a, b, inOut(clamp01((f - ROOK[0]) / (ROOK[1] - ROOK[0])))), lift: false, z: 3 };
  if (id === ply.captured)
    return { pose: lerp(a, b, inOut(clamp01((f - CAPTURE[0]) / (CAPTURE[1] - CAPTURE[0])))), lift: false, z: 2 };
  return { pose: b, lift: false, z: 1 };
}

/** Path of the move arrow in board units (one square = 1): straight, or an L for a knight. */
function arrowOf(g: Game, ply: Ply, flip: boolean) {
  const at = (sq: number) =>
    flip ? [7 - (sq % 8) + 0.5, Math.floor(sq / 8) + 0.5] : [(sq % 8) + 0.5, 7 - Math.floor(sq / 8) + 0.5];
  const [x0, y0] = at(ply.from);
  const [x1, y1] = at(ply.to);
  const knight = g.pieces[ply.mover].kind === "n";
  const points: number[][] = [[x0, y0]];
  if (knight) points.push(Math.abs(x1 - x0) > Math.abs(y1 - y0) ? [x1, y0] : [x0, y1]);
  points.push([x1, y1]);
  const shorten = (p: number[], q: number[], by: number) => {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [p[0] + ((q[0] - p[0]) / len) * by, p[1] + ((q[1] - p[1]) / len) * by];
  };
  points[0] = shorten(points[0], points[1], 0.2);
  const end = points.length - 1;
  const tip = points[end];
  const base = shorten(tip, points[end - 1], 0.34);
  points[end] = base;
  const ux = (tip[0] - base[0]) / 0.34;
  const uy = (tip[1] - base[1]) / 0.34;
  const head = [tip, [base[0] - uy * 0.2, base[1] + ux * 0.2], [base[0] + uy * 0.2, base[1] - ux * 0.2]]
    .map((p) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`)
    .join(" ");
  const d = points.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(3)} ${p[1].toFixed(3)}`).join(" ");
  return { d, head };
}

/** Resting points of the timeline (0…1): the start, every half-move once it has landed, the finale. */
function restsOf(g: Game): number[] {
  const n = g.plies.length;
  if (n === 0) return [0];
  const units = INTRO + n + FINALE;
  return [0, ...g.plies.map((_, k) => (INTRO + k + REST) / units), 1];
}

/** The squares one piece stands on through the game (board units, square centres) and where it was taken, if it was. */
function routeOf(g: Game, id: number) {
  const first = g.frames[0][id];
  const points: { x: number; y: number; ply: number }[] = [{ x: first.x + 0.5, y: first.y + 0.5, ply: -1 }];
  let taken = -1;
  for (let k = 0; k < g.plies.length; k++) {
    const ply = g.plies[k];
    if (ply.captured === id) {
      taken = k;
      break;
    }
    if (ply.mover === id || ply.rook === id) {
      const at = g.frames[k + 1][id];
      points.push({ x: at.x + 0.5, y: at.y + 0.5, ply: k });
    }
  }
  return { points, taken };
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

/* Layout in container units of the pinned stage, so the board fits any screen and any preview frame. --crs-s is
 * one square; the board is 8 squares wide and 9 high with the two rows of captured pieces. */
const CSS = `
.dm-crs-stage{container-type:size}
.dm-crs-frame{--crs-s:min(calc(52cqh / 9),calc(92cqw / 8));box-sizing:border-box;display:flex;width:100%;height:100%;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--crs-s) * .3);padding:3cqh 4cqw}
.dm-crs-boardwrap{flex:none;padding:calc(var(--crs-s) * .5) 0}
.dm-crs-board{position:relative;width:calc(var(--crs-s) * 8);height:calc(var(--crs-s) * 8)}
.dm-crs-panel{display:flex;min-height:0;width:min(92cqw,34rem);flex-direction:column;gap:.875rem}
.dm-crs-wide{display:none}
.dm-crs-title{font-size:clamp(1.05rem,.85rem + 1.5cqw,2.15rem);line-height:1.15}
.dm-crs-text{font-size:clamp(.85rem,.76rem + .5cqw,1.08rem)}
.dm-crs-label{font-size:calc(var(--crs-s) * .16);line-height:1}
.dm-crs-hatch{background-image:repeating-linear-gradient(135deg,currentColor 0 calc(var(--crs-s) * .03),transparent calc(var(--crs-s) * .03) calc(var(--crs-s) * .105))}
.dm-crs-piece{position:absolute;left:0;top:0;width:12.5%;height:12.5%;transform-origin:50% 50%;will-change:transform}
.dm-crs-piece>svg{display:block;box-sizing:border-box;width:100%;height:100%;padding:7%;overflow:visible}
.dm-crs-piece[data-lift]{filter:drop-shadow(0 calc(var(--crs-s) * .09) calc(var(--crs-s) * .06) rgb(0 0 0 / .3))}
.dm-crs-piece>svg{transform-origin:50% 62%;transition:transform .18s ease-out,opacity .2s ease-out}
.dm-crs-piece[data-hover]>svg{transform:translateY(-6%) scale(1.16);filter:drop-shadow(0 calc(var(--crs-s) * .08) calc(var(--crs-s) * .05) rgb(0 0 0 / .28))}
.dm-crs-board[data-trace] .dm-crs-piece:not([data-hover])>svg{opacity:.42}
.dm-crs-boardwrap[data-on]{cursor:grab;touch-action:pan-y;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.dm-crs-stage[data-scrub],.dm-crs-stage[data-scrub] .dm-crs-boardwrap{cursor:grabbing}
.dm-crs-still{transform-box:fill-box;transform-origin:center;animation:dm-crs-still 6s linear infinite}
@keyframes dm-crs-still{to{transform:rotate(360deg)}}
.dm-crs-sq{transition:opacity .15s ease-out}
.dm-crs-hint{opacity:.35}
@keyframes dm-crs-hint{0%,100%{opacity:.15}50%{opacity:.75}}
.dm-crs-stage[data-live] .dm-crs-hint{animation:dm-crs-hint 2.2s ease-in-out infinite}
@container (min-width: 40rem) and (min-aspect-ratio: 1/1){
.dm-crs-frame{--crs-s:min(calc(86cqh / 9),calc(50cqw / 8));flex-direction:row;gap:5cqw;padding:3cqh 4cqw}
.dm-crs-panel{width:min(38cqw,30rem)}
.dm-crs-wide{display:block}
}
@media (prefers-reduced-motion: reduce){.dm-crs-stage .dm-crs-hint{animation:none}.dm-crs-piece>svg,.dm-crs-sq{transition:none}.dm-crs-piece[data-hover]>svg{transform:scale(1.06)}.dm-crs-still{animation:none}}
`;

/**
 * «Chess replay»: a pinned stage with a chess board in the theme's colours. Scrolling plays a short game move by
 * move: the piece slides to its new square (halfway between squares when the scroll stops halfway), captured
 * pieces leave for the edge of the board, an arrow shows the idea of the move and a comment appears beside it.
 * Scrolling back takes the moves back. If the game ends in mate the king lies down and `children` (a button)
 * appear. With reduced motion the pieces change squares without sliding.
 *
 * The game can be played by hand as well (`interactive`): dragging across the board scrubs through the moves, a click
 * or a tap on it makes the next move (after the mate it rewinds), hovering a piece lifts it and draws its route through
 * the game; the timeline above the comment has previous / play / next buttons and a slider for the keyboard. After the
 * visitor stops, the game goes on by itself (`autoReplay`) and starts over after the mate; scrolling the page hands
 * control back to the scroll.
 *
 * Board, pieces and accents use theme utilities only (bg-background, fill-foreground, stroke-primary…), so they
 * are right in Tailwind CSS v3 (bare HSL tokens) and v4 projects from the first paint. Pieces follow printed chess
 * diagrams: in a light theme white is drawn hollow and black solid, dark squares are hatched. In a dark theme
 * (the `dark` variant) the fills swap, so the white side still looks light: white solid, black hollow.
 *
 * The game follows the page's own scrolling (the window): place the section in the normal flow of the page, not
 * inside an element with its own scrollbar (`overflow: auto` panels, dialogs), where the stage cannot be pinned.
 */
export function ChessReplayScroll({
  moves = LEGAL_MATE,
  comments = DEFAULT_COMMENTS,
  heading = "A trap in seven moves",
  intro = "Scroll to replay the game move by move. Scroll back and the moves are taken back.",
  start = START_FEN,
  orientation = "white",
  height,
  labels: labelsProp,
  className,
  style,
  children,
  interactive = true,
  autoReplay = true,
  ...rest
}: ChessReplayScrollProps) {
  const reduced = usePrefersReducedMotion();
  const labels = React.useMemo<ChessReplayLabels>(
    () => ({ ...DEFAULT_LABELS, ...labelsProp, glyphs: { ...DEFAULT_LABELS.glyphs, ...labelsProp?.glyphs } }),
    [labelsProp],
  );
  const game = React.useMemo(() => buildGame(moves, start, orientation), [moves, start, orientation]);
  const flip = orientation === "black";
  const n = game.plies.length;

  const sectionRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const pieceRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const lastTransform = React.useRef<string[]>([]);
  const arrowRef = React.useRef<SVGPathElement>(null);
  const headRef = React.useRef<SVGPolygonElement>(null);
  const glowRef = React.useRef<HTMLDivElement>(null);
  const barRef = React.useRef<HTMLDivElement>(null);
  const knobRef = React.useRef<HTMLDivElement>(null);
  const boardRef = React.useRef<HTMLDivElement>(null);
  const hoverSquareRef = React.useRef<HTMLDivElement>(null);
  const gameRef = React.useRef(game);
  const reducedRef = React.useRef(reduced);
  const settingsRef = React.useRef({ interactive, autoReplay });
  gameRef.current = game;
  reducedRef.current = reduced;
  settingsRef.current = { interactive, autoReplay };
  /** Poses drawn last (board units), for finding the piece under the pointer. */
  const posesRef = React.useRef<Pose[]>([]);
  /** The pointer over the board in board units (mouse and pen only), or null. */
  const pointerRef = React.useRef<{ x: number; y: number } | null>(null);
  /** Scroll progress of the pinned range (0…1) and whether the stage is pinned now. */
  const scrollRef = React.useRef({ p: 0, pinned: false });
  const engineRef = React.useRef<Engine | null>(null);

  const [ui, setUi] = React.useState<Ui>({ step: -1, kindFrame: 0, finale: false });
  const [stageHeight, setStageHeight] = React.useState(0);
  const [inView, setInView] = React.useState(false);
  const [pageVisible, setPageVisible] = React.useState(true);
  /** Played by hand (true) or following the page scroll (false). */
  const [hand, setHand] = React.useState(false);
  /** The game is replaying by itself (or will, once the visitor stops). */
  const [playing, setPlaying] = React.useState(false);
  const [hover, setHover] = React.useState(-1);
  /** The game is rewinding to the start: the panel keeps its comment instead of flicking through all of them. */
  const [rewinding, setRewinding] = React.useState(false);
  const panelStepRef = React.useRef(-1);

  const progress = useMotionValue(0);
  const { scrollY } = useScroll();

  /** The piece under the resting or moving pointer: the nearest piece centre within half a square. */
  const pickHover = React.useCallback(() => {
    const at = pointerRef.current;
    let best = -1;
    if (at) {
      let bestD = Infinity;
      posesRef.current.forEach((pose, id) => {
        const d = Math.hypot(pose.x + 0.5 - at.x, pose.y + 0.5 - at.y);
        if (d < 0.5 * pose.s + 0.02 && d < bestD) {
          bestD = d;
          best = id;
        }
      });
    }
    setHover((prev) => (prev === best ? prev : best));
  }, []);

  /** Draws the moment `p` (0…1 of the pinned range): piece transforms, arrow, glow and bar directly; the step,
   *  the piece kinds and the finale through state, only when they change. */
  const apply = React.useCallback((p: number) => {
    const g = gameRef.current;
    const calm = reducedRef.current;
    const count = g.plies.length;
    const t = p * (INTRO + count + FINALE);
    let slot = -1;
    let f = 0;
    if (count > 0 && t >= INTRO + count) {
      slot = count;
      f = clamp01((t - INTRO - count) / FINALE);
    } else if (count > 0 && t >= INTRO) {
      slot = Math.min(count - 1, Math.floor(t - INTRO));
      f = clamp01(t - INTRO - slot);
    }
    const cache = lastTransform.current;
    for (let id = 0; id < g.pieces.length; id++) {
      const el = pieceRefs.current[id];
      if (!el) continue;
      const { pose, lift, z } = poseAt(g, slot, f, calm, id);
      posesRef.current[id] = pose;
      const tf = transformOf(pose);
      if (cache[id] !== tf) {
        el.style.transform = tf;
        cache[id] = tf;
      }
      el.style.zIndex = String(z);
      if (lift) el.setAttribute("data-lift", "");
      else el.removeAttribute("data-lift");
    }
    const draw = slot < 0 ? 0 : calm || slot >= count ? 1 : clamp01(f / ARROW_END);
    if (arrowRef.current) arrowRef.current.style.strokeDashoffset = String(1 - draw);
    if (headRef.current) headRef.current.style.opacity = draw > 0.92 ? "1" : "0";
    const ply = slot >= 0 && slot < count ? g.plies[slot] : null;
    const glow = slot >= count && g.mated >= 0 ? 1 : ply?.check ? (calm ? 1 : clamp01((f - 0.55) / 0.15)) : 0;
    if (glowRef.current) glowRef.current.style.opacity = String(glow);
    if (barRef.current) barRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
    if (knobRef.current) knobRef.current.style.left = `${(p * 100).toFixed(3)}%`;
    posesRef.current.length = g.pieces.length;
    if (pointerRef.current) pickHover();

    const kindFrame = slot < 0 ? 0 : slot >= count ? count : calm || f >= MOVE[1] ? slot + 1 : slot;
    const finale = slot >= count && count > 0 && (calm || f >= FINALE_SHOW);
    setUi((prev) =>
      prev.step === slot && prev.kindFrame === kindFrame && prev.finale === finale
        ? prev
        : { step: slot, kindFrame, finale },
    );
  }, [pickHover]);

  // Progress through the pinned range, from the section's own rectangles on every window scroll. While the game is
  // played by hand the engine decides what to draw (a real scroll hands control back to the page).
  const syncProgress = React.useCallback(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    const box = section.getBoundingClientRect();
    const stageBox = stage.getBoundingClientRect();
    const range = box.height - stageBox.height;
    const p = range > 0 ? clamp01(-box.top / range) : box.top <= 0 ? 1 : 0;
    scrollRef.current = { p, pinned: box.top <= 0.5 && box.bottom >= stageBox.height - 0.5 };
    if (engineRef.current) engineRef.current.onScroll();
    else progress.set(p);
  }, [progress]);

  // The engine of playing by hand: tweens of the progress, the replay by itself, handing control back to the scroll.
  // Created once; reads the game, the motion setting and the props through refs.
  React.useEffect(() => {
    let raf = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let tween: { from: number; to: number | null; start: number; dur: number; done?: () => void } | null = null;
    let mode: "scroll" | "hand" = "scroll";
    let handY = 0;
    let paused = false;
    let chosen = false;
    let active = false;
    let dragging = false;

    const calm = () => reducedRef.current;
    const rests = () => restsOf(gameRef.current);
    const units = () => INTRO + gameRef.current.plies.length + FINALE;
    const clearTimer = () => {
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
    };
    let rewind = false;
    const endRewind = () => {
      if (!rewind) return;
      rewind = false;
      setRewinding(false);
    };
    const cancelTween = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      tween = null;
      endRewind();
    };
    const showPlaying = () =>
      setPlaying(mode === "hand" && !paused && (settingsRef.current.autoReplay || chosen));
    const frame = (now: number) => {
      raf = 0;
      if (!tween) return;
      const k = clamp01((now - tween.start) / tween.dur);
      const to = tween.to ?? scrollRef.current.p;
      progress.set(tween.from + (to - tween.from) * inOut(k));
      if (k < 1) {
        raf = requestAnimationFrame(frame);
        return;
      }
      const done = tween.done;
      tween = null;
      done?.();
    };
    /** Glides the progress to `to` (null: to the scroll's own progress, following it). */
    const tweenTo = (to: number | null, dur: number, done?: () => void) => {
      cancelTween();
      const from = progress.get();
      const target = to ?? scrollRef.current.p;
      if (dur <= 0 || Math.abs(target - from) < 1e-4) {
        progress.set(target);
        done?.();
        return;
      }
      tween = { from, to, start: performance.now(), dur, done };
      raf = requestAnimationFrame(frame);
    };
    /** Back to the start in one glide; the comment panel holds still meanwhile and then shows the start once. */
    const rewindTo = (done?: () => void) => {
      tweenTo(0, calm() ? 0 : REWIND_MS, () => {
        endRewind();
        done?.();
      });
      if (tween) {
        rewind = true;
        setRewinding(true);
      }
    };
    const wait = (ms: number, next: () => void) => {
      clearTimer();
      timer = setTimeout(() => {
        timer = undefined;
        next();
      }, ms);
    };
    const canRun = () =>
      mode === "hand" && !paused && active && !dragging && (settingsRef.current.autoReplay || chosen);

    /** One step of the replay by itself: the next half-move, the finale, then back to the start. */
    const autoStep = () => {
      if (!canRun()) return;
      const p = progress.get();
      if (p >= 0.999) {
        rewindTo(() => wait(HOLD_START_MS, autoStep));
        return;
      }
      const next = rests().find((r) => r > p + 1e-4) ?? 1;
      tweenTo(next, calm() ? 0 : STEP_MS, () =>
        wait(next >= 0.999 ? HOLD_END_MS : calm() ? HOLD_CALM_MS : HOLD_STEP_MS, autoStep),
      );
    };
    /** After the visitor's last action: the replay goes on by itself after a pause. */
    const settle = () => {
      clearTimer();
      if (canRun() && settingsRef.current.autoReplay) wait(IDLE_HAND_MS, autoStep);
    };
    /** Stage pinned and the page still: after a while the game plays by itself. */
    const armIdle = () => {
      clearTimer();
      const s = settingsRef.current;
      if (mode !== "scroll" || !s.interactive || !s.autoReplay || paused || !active || !scrollRef.current.pinned) return;
      wait(IDLE_SCROLL_MS, () => {
        if (mode !== "scroll" || !scrollRef.current.pinned || tween) return;
        takeOver();
        showPlaying();
        autoStep();
      });
    };
    const takeOver = () => {
      clearTimer();
      handY = window.scrollY;
      if (mode === "hand") return;
      mode = "hand";
      setHand(true);
    };
    const byHand = () => {
      takeOver();
      chosen = false;
      showPlaying();
    };
    const travel = (to: number, perUnit: number, min: number, max: number) => {
      const dist = Math.abs(to - progress.get()) * units();
      return calm() ? 0 : Math.round(Math.min(max, Math.max(min, dist * perUnit)));
    };

    const engine: Engine = {
      onScroll() {
        if (mode === "hand") {
          if (Math.abs(window.scrollY - handY) <= SCROLL_TAKEBACK) return;
          mode = "scroll";
          chosen = false;
          setHand(false);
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
        const near = rests().reduce((a, b) => (Math.abs(b - p) < Math.abs(a - p) ? b : a), 0);
        tweenTo(near, calm() ? 0 : SNAP_MS, settle);
      },
      next(wrap = true) {
        byHand();
        const p = progress.get();
        const next = rests().find((r) => r > p + 1e-4);
        if (next !== undefined) tweenTo(next, calm() ? 0 : STEP_MS, settle);
        else if (wrap) rewindTo(settle);
        else settle();
      },
      prev() {
        byHand();
        const p = progress.get();
        const prev = rests().filter((r) => r < p - 1e-4).pop();
        if (prev !== undefined) tweenTo(prev, calm() ? 0 : Math.round(STEP_MS * 0.75), settle);
        else settle();
      },
      goTo(k) {
        byHand();
        const all = rests();
        const to = all[Math.max(0, Math.min(all.length - 1, k + 1))];
        tweenTo(to, travel(to, 240, 320, 1600), settle);
      },
      toggle() {
        if (mode === "hand" && !paused && (settingsRef.current.autoReplay || chosen)) {
          paused = true;
          clearTimer();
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
        if (!on) clearTimer();
        else if (mode === "hand") settle();
        else armIdle();
      },
      isHand: () => mode === "hand",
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
  useIsomorphicLayoutEffect(syncProgress, [stageHeight, syncProgress]);
  // A new step renders new arrow and highlights; a new game or motion setting redraws everything.
  useIsomorphicLayoutEffect(() => {
    lastTransform.current = [];
    apply(progress.get());
  }, [ui.step, game, reduced, apply, progress]);

  // The pinned stage's height turns viewport lengths into pixels (right under a hiding address bar too).
  useIsomorphicLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const measure = () => setStageHeight(stage.clientHeight);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);

  // The idle hints run only while the section is on screen and the tab is visible.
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
  const live = inView && pageVisible && !reduced;
  // The replay by itself runs only on screen and in a visible tab (reduced motion too: then it steps without sliding).
  React.useEffect(() => {
    engineRef.current?.setActive(inView && pageVisible);
  }, [inView, pageVisible]);
  // Turning `interactive` off drops the pointer state.
  React.useEffect(() => {
    if (interactive) return;
    pointerRef.current = null;
    setHover(-1);
  }, [interactive]);

  // Keyboard focus inside the finale before it is shown brings the game to its end.
  const onFinaleFocus = React.useCallback(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage || progress.get() >= 0.999) return;
    const engine = engineRef.current;
    if (engine?.isHand()) {
      engine.goTo(gameRef.current.plies.length);
      return;
    }
    const range = section.offsetHeight - stage.offsetHeight;
    window.scrollTo({ top: window.scrollY + section.getBoundingClientRect().top + range, behavior: "auto" });
  }, [progress]);

  // The board under the pointer: drag across it to scrub, click or tap it for the next move, hover a piece (mouse,
  // pen) to trace it. A finger that moves up or down still scrolls the page (touch-action: pan-y).
  const dragRef = React.useRef<{ id: number; x0: number; p0: number; square: number; moved: boolean } | null>(null);
  const toBoard = (e: React.PointerEvent) => {
    const box = boardRef.current?.getBoundingClientRect();
    if (!box || box.width <= 0 || box.height <= 0) return null;
    return { x: ((e.clientX - box.left) / box.width) * 8, y: ((e.clientY - box.top) / box.height) * 8, square: box.width / 8 };
  };
  const trace = (e: React.PointerEvent) => {
    const ring = hoverSquareRef.current;
    const at = e.pointerType === "touch" || dragRef.current?.moved ? null : toBoard(e);
    pointerRef.current = at ? { x: at.x, y: at.y } : null;
    pickHover();
    if (!ring) return;
    if (at && at.x >= 0 && at.x < 8 && at.y >= 0 && at.y < 8) {
      ring.style.transform = `translate(${Math.floor(at.x) * 100}%, ${Math.floor(at.y) * 100}%)`;
      ring.style.opacity = "1";
    } else ring.style.opacity = "0";
  };
  const untrace = () => {
    pointerRef.current = null;
    pickHover();
    if (hoverSquareRef.current) hoverSquareRef.current.style.opacity = "0";
  };
  const boardHandlers = interactive
    ? {
        onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          const at = toBoard(e);
          if (!at) return;
          dragRef.current = { id: e.pointerId, x0: e.clientX, p0: progress.get(), square: at.square, moved: false };
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            /* capture is a convenience: the drag still works inside the board */
          }
        },
        onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
          const drag = dragRef.current;
          if (drag && drag.id === e.pointerId) {
            const dx = e.clientX - drag.x0;
            if (!drag.moved && Math.abs(dx) > DRAG_SLOP) {
              drag.moved = true;
              drag.x0 = e.clientX;
              engineRef.current?.grab();
              stageRef.current?.setAttribute("data-scrub", "");
              untrace();
            }
            if (drag.moved) {
              const units = INTRO + gameRef.current.plies.length + FINALE;
              engineRef.current?.scrub(drag.p0 + (e.clientX - drag.x0) / Math.max(1, drag.square) / units);
              return;
            }
          }
          trace(e);
        },
        onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
          const drag = dragRef.current;
          if (!drag || drag.id !== e.pointerId) return;
          dragRef.current = null;
          stageRef.current?.removeAttribute("data-scrub");
          if (drag.moved) engineRef.current?.drop();
          else engineRef.current?.next();
          trace(e);
        },
        onPointerCancel(e: React.PointerEvent<HTMLDivElement>) {
          const drag = dragRef.current;
          if (!drag || drag.id !== e.pointerId) return;
          dragRef.current = null;
          stageRef.current?.removeAttribute("data-scrub");
          if (drag.moved) engineRef.current?.drop();
          untrace();
        },
        onPointerLeave(e: React.PointerEvent<HTMLDivElement>) {
          if (!dragRef.current || dragRef.current.id !== e.pointerId) untrace();
        },
      }
    : {};

  // The timeline: press or drag along it to set the moment, arrow keys step one half-move, Home and End jump.
  const trackRef = React.useRef<HTMLDivElement>(null);
  const seekRef = React.useRef<number | null>(null);
  const seek = (e: React.PointerEvent) => {
    const box = trackRef.current?.getBoundingClientRect();
    if (!box || box.width <= 0) return;
    engineRef.current?.scrub((e.clientX - box.left) / box.width);
  };
  const onTrackKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "PageDown") engine.next(false);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown" || e.key === "PageUp") engine.prev();
    else if (e.key === "Home") engine.goTo(-1);
    else if (e.key === "End") engine.goTo(gameRef.current.plies.length);
    else return;
    e.preventDefault();
  };

  const units = INTRO + n + FINALE;
  const screens = height ? VIEWPORT_LENGTH.exec(height) : null;
  const sectionHeight = height
    ? screens && stageHeight > 0
      ? Math.max(1, Number(screens[1]) / 100) * stageHeight
      : height
    : stageHeight > 0
      ? (1 + units * SCREENS_PER_UNIT) * stageHeight
      : `${((1 + units * SCREENS_PER_UNIT) * 100).toFixed(0)}svh`;

  const step = ui.step;
  // While the game rewinds, the panel stays on the comment it showed when the rewind began.
  const panelStep = rewinding ? panelStepRef.current : step;
  panelStepRef.current = panelStep;
  const panelPly = panelStep >= 0 ? Math.min(panelStep, n - 1) : -1;
  const current = step >= 0 && step < n ? game.plies[step] : step >= n && n > 0 ? game.plies[n - 1] : null;
  const shownPly = step >= 0 ? Math.min(step, n - 1) : -1;
  const arrowPly = step < 0 ? (n > 0 ? game.plies[0] : null) : current;
  const arrow = arrowPly ? arrowOf(game, arrowPly, flip) : null;
  const tone = arrowPly?.glyph ? ACCENTS[arrowPly.glyph] : PLAIN_ARROW;
  const squarePos = (sq: number) =>
    flip ? { x: 7 - (sq % 8), y: Math.floor(sq / 8) } : { x: sq % 8, y: 7 - Math.floor(sq / 8) };
  const glowAt = (() => {
    if (step >= n && game.mated >= 0) return game.frames[n][game.mated];
    if (!current || !current.check || step >= n) return null;
    const king = game.pieces.findIndex((p, id) => p.kind === "k" && p.side !== current.side && game.frames[step + 1][id].s === 1);
    return king >= 0 ? game.frames[step + 1][king] : null;
  })();
  const mover = game.plies[n - 1]?.side;
  const result = mover === "w" ? "1–0" : "0–1";

  const commentOf = (ply: Ply): ReplayComment => {
    const c = comments[ply.token];
    return typeof c === "string" ? { text: c } : (c ?? {});
  };
  const firstFrame = game.frames[0];
  const route = interactive && hover >= 0 && hover < game.pieces.length ? routeOf(game, hover) : null;
  const sliderValue = step < 0 ? 0 : step >= n ? n : step + 1;
  const sliderText =
    step < 0 || !current
      ? labels.start
      : `${labels.move} ${current.number}${current.side === "w" ? "." : "…"} ${current.notation}${
          step >= n && game.mated >= 0 ? ` · ${labels.checkmate}` : ""
        }`;

  return (
    <section
      ref={sectionRef}
      {...rest}
      className={cn("relative w-full", className)}
      style={{ ...style, height: sectionHeight }}
    >
      <style>{CSS}</style>
      <div
        ref={stageRef}
        data-live={live ? "" : undefined}
        className="dm-crs-stage sticky top-0 isolate h-svh w-full overflow-hidden bg-background text-foreground"
      >
        <div className="dm-crs-frame">
          {/* Board: decorative, the moves and comments are text in the panel */}
          <div
            className="dm-crs-boardwrap"
            aria-hidden="true"
            data-on={interactive ? "" : undefined}
            {...boardHandlers}
          >
            <div className="rounded-[2px] border border-foreground p-[3px]">
              <div
                ref={boardRef}
                data-trace={route ? "" : undefined}
                className="dm-crs-board border-2 border-foreground"
              >
                <div className="absolute inset-0 grid grid-cols-8 grid-rows-8">
                  {Array.from({ length: 64 }, (_, i) => {
                    const x = i % 8;
                    const y = Math.floor(i / 8);
                    const file = flip ? 7 - x : x;
                    const rank = flip ? y : 7 - y;
                    const dark = (file + rank) % 2 === 0;
                    return (
                      <div
                        key={i}
                        className={cn(
                          "relative",
                          dark ? "dm-crs-hatch bg-muted/60 text-foreground/35" : "bg-background",
                        )}
                      >
                        {x === 0 ? (
                          <span className="dm-crs-label absolute left-[6%] top-[6%] font-mono text-muted-foreground">
                            {rank + 1}
                          </span>
                        ) : null}
                        {y === 7 ? (
                          <span className="dm-crs-label absolute bottom-[6%] right-[7%] font-mono text-muted-foreground">
                            {FILES[file]}
                          </span>
                        ) : null}
                      </div>
                    );
                  })}
                </div>

                {/* Squares of the current move */}
                {current && step < n
                  ? [current.from, current.to].map((sq, i) => {
                      const at = squarePos(sq);
                      return (
                        <div
                          key={`${step}-${i}`}
                          className={cn("absolute h-[12.5%] w-[12.5%]", i ? "bg-primary/25" : "bg-primary/15")}
                          style={{ left: `${at.x * 12.5}%`, top: `${at.y * 12.5}%` }}
                        />
                      );
                    })
                  : null}

                {/* The square under the pointer */}
                {interactive ? (
                  <div
                    ref={hoverSquareRef}
                    className="dm-crs-sq pointer-events-none absolute left-0 top-0 h-[12.5%] w-[12.5%] ring-2 ring-inset ring-primary/60"
                    style={{ opacity: 0 }}
                  />
                ) : null}

                {/* Glow under a king in check, and under the mated king */}
                {glowAt ? (
                  <div
                    ref={glowRef}
                    className="absolute h-[12.5%] w-[12.5%] text-destructive/55 bg-[radial-gradient(circle,currentColor_0%,transparent_70%)]"
                    style={{ left: `${Math.round(glowAt.x) * 12.5}%`, top: `${Math.round(glowAt.y) * 12.5}%`, opacity: 0 }}
                  />
                ) : null}

                {/* The idea of the move */}
                {arrow ? (
                  <svg
                    viewBox="0 0 8 8"
                    className="pointer-events-none absolute inset-0 size-full overflow-visible"
                    focusable="false"
                  >
                    {step < 0 ? (
                      <g className="dm-crs-hint">
                        <path
                          d={arrow.d}
                          fill="none"
                          strokeWidth={0.13}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeDasharray="0.12 0.16"
                          className="stroke-foreground"
                        />
                        <polygon points={arrow.head} className="fill-foreground" />
                      </g>
                    ) : (
                      <g key={step} style={{ opacity: arrowPly?.glyph ? 0.8 : 0.55 }}>
                        <path
                          ref={arrowRef}
                          d={arrow.d}
                          pathLength={1}
                          fill="none"
                          strokeWidth={0.15}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeDasharray="1 1"
                          strokeDashoffset={1}
                          className={tone.stroke}
                        />
                        <polygon ref={headRef} points={arrow.head} className={tone.fill} style={{ opacity: 0 }} />
                      </g>
                    )}
                  </svg>
                ) : null}

                {/* Route of the piece under the pointer: made moves solid, moves to come dashed */}
                {route ? (
                  <svg
                    viewBox="0 0 8 8"
                    className="pointer-events-none absolute inset-0 size-full overflow-visible"
                    focusable="false"
                  >
                    {route.points.slice(1).map((pt, i) => {
                      const from = route.points[i];
                      const done = pt.ply <= shownPly;
                      return (
                        <line
                          key={`l${i}`}
                          x1={from.x}
                          y1={from.y}
                          x2={pt.x}
                          y2={pt.y}
                          strokeWidth={done ? 0.07 : 0.05}
                          strokeLinecap="round"
                          strokeDasharray={done ? undefined : "0.1 0.12"}
                          className={done ? "stroke-primary" : "stroke-muted-foreground"}
                          opacity={done ? 0.75 : 0.9}
                        />
                      );
                    })}
                    {route.points.map((pt, i) => {
                      const ply = pt.ply >= 0 ? game.plies[pt.ply] : null;
                      const done = pt.ply <= shownPly;
                      return (
                        <g key={`p${i}`}>
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={i === 0 ? 0.2 : 0.1}
                            strokeWidth={0.04}
                            className={
                              i === 0
                                ? "fill-none stroke-primary"
                                : done
                                  ? "fill-primary stroke-primary"
                                  : "fill-background stroke-muted-foreground"
                            }
                          />
                          {ply ? (
                            <text
                              x={pt.x + 0.3}
                              y={pt.y - 0.27}
                              fontSize={0.2}
                              textAnchor="middle"
                              dominantBaseline="central"
                              className={cn("font-mono", done ? "fill-foreground" : "fill-muted-foreground")}
                            >
                              {ply.number}
                              {ply.side === "w" ? "." : "…"}
                            </text>
                          ) : null}
                        </g>
                      );
                    })}
                    {route.points.length === 1 && route.taken < 0 ? (
                      // a piece that never moves in this game: a dashed ring that turns slowly round its square
                      <circle
                        cx={route.points[0].x}
                        cy={route.points[0].y}
                        r={0.62}
                        strokeWidth={0.06}
                        strokeDasharray="0.16 0.11"
                        strokeLinecap="round"
                        className={cn("fill-none stroke-primary", !reduced && "dm-crs-still")}
                        opacity={0.85}
                      />
                    ) : null}
                    {route.taken >= 0
                      ? (() => {
                          const last = route.points[route.points.length - 1];
                          const r = 0.2;
                          return (
                            <path
                              d={`M${last.x - r} ${last.y - r}L${last.x + r} ${last.y + r}M${last.x + r} ${last.y - r}L${last.x - r} ${last.y + r}`}
                              strokeWidth={0.07}
                              strokeLinecap="round"
                              className="stroke-destructive"
                              opacity={route.taken <= shownPly ? 0.9 : 0.45}
                            />
                          );
                        })()
                      : null}
                  </svg>
                ) : null}

                {/* Pieces */}
                {game.pieces.map((piece, id) => (
                  <div
                    key={id}
                    ref={(el) => {
                      pieceRefs.current[id] = el;
                    }}
                    data-hover={interactive && hover === id ? "" : undefined}
                    className="dm-crs-piece"
                    style={{ transform: transformOf(firstFrame[id]) }}
                  >
                    <PieceArt kind={game.kinds[ui.kindFrame]?.[id] ?? piece.kind} side={piece.side} />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Panel: heading, the story as an ordered list, the move list and the finale */}
          <div className="dm-crs-panel">
            {/* The heading stays above the moves; before the first move it is the large title of the start */}
            <p
              aria-hidden="true"
              className={cn(
                "truncate font-mono text-xs uppercase tracking-[0.22em] text-muted-foreground",
                !reduced && "transition-opacity duration-300",
                panelStep < 0 ? "opacity-0" : "opacity-100",
              )}
            >
              {heading}
            </p>
            {interactive ? (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5">
                  <ReplayButton label={labels.previous} onClick={() => engineRef.current?.prev()}>
                    <path d="M3 2.5v7" strokeWidth={1.6} className="stroke-current" />
                    <path d="M9.5 2.6v6.8L4.6 6z" className="fill-current" />
                  </ReplayButton>
                  <ReplayButton label={playing ? labels.pause : labels.play} onClick={() => engineRef.current?.toggle()}>
                    {playing ? (
                      <path d="M3.6 2.6h1.6v6.8H3.6zM6.8 2.6h1.6v6.8H6.8z" className="fill-current" />
                    ) : (
                      <path d="M3.8 2.4v7.2L9.6 6z" className="fill-current" />
                    )}
                  </ReplayButton>
                  <ReplayButton label={labels.next} onClick={() => engineRef.current?.next()}>
                    <path d="M2.5 2.6v6.8L7.4 6z" className="fill-current" />
                    <path d="M9 2.5v7" strokeWidth={1.6} className="stroke-current" />
                  </ReplayButton>
                  <div
                    ref={trackRef}
                    role="slider"
                    tabIndex={0}
                    aria-label={labels.timeline}
                    aria-valuemin={0}
                    aria-valuemax={n}
                    aria-valuenow={sliderValue}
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
                      <div
                        ref={barRef}
                        className="h-full w-full origin-left bg-foreground"
                        style={{ transform: "scaleX(0)" }}
                      />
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
                  {labels.drag}
                </p>
              </div>
            ) : (
              <div aria-hidden="true" className="h-px w-full bg-border">
                <div ref={barRef} className="h-full w-full origin-left bg-foreground" style={{ transform: "scaleX(0)" }} />
              </div>
            )}

            <ol className="grid">
              <li
                aria-current={panelStep < 0 ? "step" : undefined}
                className={cn(
                  "[grid-area:1/1]",
                  !reduced && "transition-[opacity,transform] duration-300 ease-out",
                  panelStep < 0 ? "opacity-100" : "pointer-events-none translate-y-2 opacity-0",
                )}
              >
                <p className="font-mono text-xs text-muted-foreground">{labels.start}</p>
                <h2 className="dm-crs-title mt-3 text-balance font-sans font-semibold tracking-tight">{heading}</h2>
                <p className="dm-crs-text mt-2 text-pretty text-muted-foreground">{intro}</p>
              </li>
              {game.plies.map((ply, i) => {
                const note = commentOf(ply);
                const active = i === panelPly;
                const accent = ply.glyph ? ACCENTS[ply.glyph] : null;
                return (
                  <li
                    key={i}
                    aria-current={active ? "step" : undefined}
                    className={cn(
                      "[grid-area:1/1]",
                      !reduced && "transition-[opacity,transform] duration-300 ease-out",
                      active ? "opacity-100" : "pointer-events-none translate-y-2 opacity-0",
                    )}
                  >
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-muted-foreground">
                      <span>
                        {labels.move} {ply.number}
                        {ply.side === "w" ? "." : "…"}
                      </span>
                      <span className="text-foreground">{ply.notation}</span>
                      {ply.glyph ? (
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 leading-none",
                            accent?.badge,
                          )}
                        >
                          <span className="font-semibold">{ply.glyph}</span>
                          <span>{labels.glyphs[ply.glyph]}</span>
                        </span>
                      ) : null}
                    </p>
                    {note.title ? (
                      <h3 className="dm-crs-title mt-3 text-balance font-sans font-semibold tracking-tight">
                        <span className={accent?.title}>{note.title}</span>
                      </h3>
                    ) : null}
                    {note.text ? (
                      <p className="dm-crs-text mt-2 text-pretty text-muted-foreground">{note.text}</p>
                    ) : null}
                  </li>
                );
              })}
            </ol>

            {/* Move list: the same moves at a glance */}
            {n > 0 ? (
              <div aria-hidden="true" className="dm-crs-wide">
                <div className="flex flex-wrap gap-x-1 gap-y-1.5 border-t border-border pt-3 font-mono text-xs">
                  {game.plies.map((ply, i) => (
                    <span key={i} className="inline-flex items-center">
                      {ply.side === "w" || i === 0 ? (
                        <span className="mr-1 text-muted-foreground">
                          {ply.number}
                          {ply.side === "w" ? "." : "…"}
                        </span>
                      ) : null}
                      {(() => {
                        const chip = cn(
                          "rounded-[calc(var(--radius,0.5rem)*0.5)] px-1.5 py-0.5",
                          !reduced && "transition-colors duration-200",
                          i === shownPly
                            ? "bg-foreground text-background"
                            : i < shownPly
                              ? "text-foreground"
                              : "text-muted-foreground opacity-60",
                        );
                        const text = (
                          <>
                            {ply.notation}
                            {ply.glyph ?? ""}
                          </>
                        );
                        return interactive ? (
                          <button
                            type="button"
                            tabIndex={-1}
                            onClick={() => engineRef.current?.goTo(i)}
                            className={cn(chip, "cursor-pointer", i !== shownPly && "hover:bg-muted hover:opacity-100")}
                          >
                            {text}
                          </button>
                        ) : (
                          <span className={chip}>{text}</span>
                        );
                      })()}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Finale: the result and the call to action */}
            <div
              onFocusCapture={onFinaleFocus}
              className={cn(
                "flex flex-col items-start gap-4",
                !reduced && "transition-[opacity,transform] duration-500 ease-out",
                ui.finale ? "opacity-100" : "pointer-events-none translate-y-2 opacity-0",
              )}
            >
              {game.mated >= 0 ? (
                <p className="font-mono text-xs uppercase tracking-[0.22em] text-foreground">
                  {labels.checkmate} · {result}
                </p>
              ) : null}
              {children}
            </div>
          </div>
        </div>

        {/* Scroll hint before the first move */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-0 bottom-4 flex justify-center",
            !reduced && "transition-opacity duration-300",
            step < 0 && !hand ? "opacity-100" : "opacity-0",
          )}
        >
          <span className="flex items-center gap-2 rounded-full border border-border bg-background/85 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            {labels.scroll}
            <svg
              viewBox="0 0 24 24"
              className={cn("size-3.5", live && step < 0 && "animate-bounce")}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 5v14M6 13l6 6 6-6" />
            </svg>
          </span>
        </div>
      </div>
    </section>
  );
}

export default ChessReplayScroll;

/** One round button of the timeline; the glyph is drawn on a 12×12 grid. */
function ReplayButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="inline-flex size-8 flex-none items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <svg viewBox="0 0 12 12" className="size-3" fill="none" aria-hidden="true" focusable="false">
        {children}
      </svg>
    </button>
  );
}

/**
 * Piece silhouettes drawn for this board (geometric, 40×40). In a light theme white is hollow (fill of the
 * background, outline and details in the foreground colour) and black is solid (fill and outline in the foreground
 * colour, details cut out in the background colour). In a dark theme the two looks swap, so the light side is light.
 */
const PieceArt = React.memo(function PieceArt({ kind, side }: { kind: Kind; side: Side }) {
  return (
    <svg
      viewBox="0 0 40 40"
      focusable="false"
      strokeWidth={1.6}
      strokeLinejoin="round"
      strokeLinecap="round"
      className={
        side === "w"
          ? "fill-background stroke-foreground text-foreground dark:fill-foreground dark:text-background"
          : "fill-foreground stroke-foreground text-background dark:fill-background dark:text-foreground"
      }
    >
      {PIECE_SHAPES[kind]}
    </svg>
  );
});

const BASE = <rect x="9.5" y="30" width="21" height="5" rx="1.6" />;
const PIECE_SHAPES: Record<Kind, React.ReactNode> = {
  p: (
    <>
      <path d="M16.8 18.6h6.4c.3 4.6 1.6 8.4 3.8 11.4H13c2.2-3 3.5-6.8 3.8-11.4z" />
      {BASE}
      <rect x="15.2" y="16.4" width="9.6" height="2.6" rx="1.3" />
      <circle cx="20" cy="11.4" r="5" />
    </>
  ),
  r: (
    <>
      <path d="M14 15h12l1.4 15H12.6z" />
      {BASE}
      <path d="M11.5 7.5h3.6v3h3.1v-3h3.6v3h3.1v-3h3.6v6.3c0 .8-.6 1.4-1.4 1.4H12.9c-.8 0-1.4-.6-1.4-1.4z" />
      <path d="M14.4 21.5h11.2" fill="none" stroke="currentColor" strokeWidth={1.2} />
    </>
  ),
  b: (
    <>
      <path d="M16.8 21h6.4c.4 3.8 1.6 6.6 3.6 9H13.2c2-2.4 3.2-5.2 3.6-9z" />
      {BASE}
      <rect x="14.6" y="19.4" width="10.8" height="2.6" rx="1.3" />
      <path d="M20 7c4.3 3 6.6 6.6 6.6 9.6 0 2.6-2.2 3.6-6.6 3.6s-6.6-1-6.6-3.6c0-3 2.3-6.6 6.6-9.6z" />
      <circle cx="20" cy="5" r="2" />
      <path d="M22.2 10.6l-3.8 4.6" fill="none" stroke="currentColor" strokeWidth={1.2} />
    </>
  ),
  n: (
    <>
      <path d="M13 30c0-4.2 1.8-7 4.6-9.2l-3.4.4c-1.6.2-3 .6-4.4 1.6l-1.6-2.4c-.6-1-.4-2 .4-2.8L16 9.6l1-3.4 2.4 2.4C25.6 9.4 29 14.4 29 21.4V30z" />
      {BASE}
      <circle cx="14.6" cy="13.8" r="1" fill="currentColor" stroke="none" />
      <path d="M20.6 10.4c3.6 1.8 5.6 5.4 6 10" fill="none" stroke="currentColor" strokeWidth={1.2} />
    </>
  ),
  q: (
    <>
      <path d="M15.4 19h9.2l2.9 11H12.5z" />
      {BASE}
      <path d="M10.2 10.2l3 8.2h13.6l3-8.2-4.2 3.6-1.4-5.4-4.2 4.8-4.2-4.8-1.4 5.4z" />
      <rect x="13.4" y="17.6" width="13.2" height="2.6" rx="1.3" />
      <circle cx="10.2" cy="9.6" r="1.6" />
      <circle cx="15.4" cy="7.8" r="1.6" />
      <circle cx="20" cy="6.8" r="1.6" />
      <circle cx="24.6" cy="7.8" r="1.6" />
      <circle cx="29.8" cy="9.6" r="1.6" />
    </>
  ),
  k: (
    <>
      <path d="M15.2 19h9.6l2.8 11H12.4z" />
      {BASE}
      <path d="M12 12.6c0-1.4 1.2-2.6 2.6-2.6h10.8c1.4 0 2.6 1.2 2.6 2.6 0 2.4-1.2 4.4-2.8 5.8H14.8c-1.6-1.4-2.8-3.4-2.8-5.8z" />
      <rect x="13.4" y="17.6" width="13.2" height="2.6" rx="1.3" />
      <path d="M18.8 2.6h2.4V5h2.4v2.4h-2.4V10h-2.4V7.4h-2.4V5h2.4z" />
      <path d="M15.4 14h9.2" fill="none" stroke="currentColor" strokeWidth={1.2} />
    </>
  ),
};

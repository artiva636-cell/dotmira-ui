"use client";
/**
 * Chess Replay Scroll — usage example written by Dotmira (Dotmira catalog)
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

import { ChessReplayScroll } from "@/components/dotmira/chess-replay-scroll";

/* Legal's mate: 13 half-moves, two captures, a queen given away on purpose and mate by three minor pieces. */
const moves = "1. e2e4 e7e5 2. g1f3 d7d6 3. f1c4 c8g4 4. b1c3 g7g6? 5. f3e5! g4d1?? 6. c4f7+ e8e7 7. c3d5#";

/* One comment per move: White is the team, Black is everything that stands between it and the release. */
const story = [
  { title: "Open with one command", text: "A new project starts from a single line in the terminal, with sensible defaults already in place." },
  { title: "The deadline answers", text: "Launch day is set the same afternoon. The clock is running." },
  { title: "Connect the repository", text: "Every push now builds a preview that the whole team can open." },
  { title: "Old config holds the centre", text: "A legacy setup guards the middle of the board and slows every change down." },
  { title: "Aim at the weak spot", text: "Checks run on each pull request and point straight at the slowest test." },
  { title: "The pin", text: "A flaky test pins the release: nothing ships until it passes." },
  { title: "Bring the team in", text: "Reviewers join with one invite and comment right on the preview." },
  { title: "A slow move", text: "The other side spends a week on a side quest while the centre stays open." },
  { title: "Give up the queen", text: "Rollback takes one click, so even the boldest change can go out today." },
  { title: "The bait is taken", text: "The bug goes after the old release and leaves its own king uncovered." },
  { title: "Check", text: "Alerts fire before a single user notices that something is wrong." },
  { title: "One square left", text: "The incident has nowhere to hide: every log is in one place." },
  { title: "Shipped", text: "Two knights and a bishop finish the job. The release is live." },
];

export default function ChessReplayScrollDemo() {
  return (
    <main className="w-full bg-background font-sans text-foreground">
      <ChessReplayScroll
        heading="Shipping a release in seven moves"
        intro="Scroll down, drag across the board or click it to play the game. Every move is one step of the release; go back to take a move back."
        moves={moves}
        comments={story}
      >
        <a
          href="#"
          className="inline-flex h-11 items-center justify-center rounded-[var(--radius)] bg-primary px-6 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          Start a project
        </a>
      </ChessReplayScroll>

      <footer className="mx-auto flex min-h-[60svh] max-w-3xl flex-col items-center justify-center gap-4 px-6 py-24 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground">After the game</p>
        <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">The page scrolls on as usual.</h2>
        <p className="max-w-md text-pretty text-muted-foreground">
          Scroll back up and the pieces return to their squares one move at a time.
        </p>
      </footer>
    </main>
  );
}

"use client";
/**
 * Gyroid Maze Background — usage example written by Dotmira (Dotmira catalog)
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

import { GyroidMaze } from "@/components/dotmira/gyroid-maze";

const SEA = "oklch(0.62 0.11 205)";
const SAND = "oklch(0.74 0.11 70)";

/**
 * Usage example: the maze fills its container (at least 480 px tall) in sea blue and sand, one colour for each of the
 * two networks of channels. A small frosted note names them with matching swatches; the rest of the maze stays open
 * for the pointer to bend, drag and ink.
 */
export default function GyroidMazeDemo() {
  return (
    <GyroidMaze
      color={SEA}
      secondColor={SAND}
      className="flex h-full min-h-[480px] w-full items-center justify-center rounded-2xl border border-border p-6 pb-16 sm:p-10 sm:pb-16"
    >
      <article className="w-full max-w-sm rounded-2xl border border-border/60 bg-background/85 p-5 shadow-sm backdrop-blur-[3px] sm:p-6">
        <p className="font-mono text-[11px] tracking-[0.2em] text-muted-foreground uppercase">Section of a gyroid</p>
        <h2 className="mt-2 text-2xl leading-tight font-semibold tracking-tight text-foreground sm:text-3xl">Two mazes, one wall</h2>
        <p className="mt-2 text-sm leading-relaxed text-pretty text-muted-foreground">
          A single surface splits space into two networks of tunnels. They never meet, and each of them reaches everywhere.
        </p>
        <ul className="mt-4 flex flex-wrap gap-2 font-mono text-[11px] text-muted-foreground">
          {[
            ["Sea network", SEA],
            ["Sand network", SAND],
          ].map(([label, tint]) => (
            <li key={label} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/70 px-2.5 py-0.5">
              <span aria-hidden="true" className="size-2 rounded-full" style={{ background: tint }} />
              {label}
            </li>
          ))}
        </ul>
      </article>
    </GyroidMaze>
  );
}

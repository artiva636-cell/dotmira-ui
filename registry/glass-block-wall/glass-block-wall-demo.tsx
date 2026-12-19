"use client";
/**
 * Glass Block Wall Background — usage example written by Dotmira (Dotmira catalog)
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

import { GlassBlockWall } from "@/components/dotmira/glass-block-wall";

const HINTS = ["Move: shine a torch", "Click or tap: drop colour", "Drag: stir"];

/**
 * Example: the wall of glass blocks behind a short intro. It stretches to the height of its parent and never gets
 * lower than 480 px; the text lies on one frosted panel in the middle, and the blocks all around it keep answering
 * the pointer (a press on the panel's text drops a colour as well).
 */
export default function GlassBlockWallDemo() {
  return (
    <GlassBlockWall className="flex h-full min-h-[480px] w-full items-center justify-center rounded-lg border border-border px-4 py-10 sm:px-12">
      <section className="w-[min(100%,22rem)] rounded-xl border border-foreground/10 bg-background/85 p-6 shadow-lg backdrop-blur-md">
        <p className="text-center font-mono text-[11px] tracking-[0.3em] text-muted-foreground uppercase">Pressed glass</p>
        <h2 className="mt-3 text-center text-3xl leading-tight font-semibold tracking-tight text-foreground">
          Light behind the wall
        </h2>
        <p className="mt-3 text-center text-sm leading-relaxed text-foreground/75">
          Each block is a little lens of its own and bends the colours drifting past on the far side in its own way.
        </p>
        <ul className="mt-5 flex flex-wrap justify-center gap-1.5 font-mono text-[11px] text-muted-foreground">
          {HINTS.map((hint) => (
            <li key={hint} className="rounded-md border border-border bg-muted/70 px-2 py-0.5">
              {hint}
            </li>
          ))}
        </ul>
      </section>
    </GlassBlockWall>
  );
}

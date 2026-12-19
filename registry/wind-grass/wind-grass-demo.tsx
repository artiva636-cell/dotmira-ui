"use client";
/**
 * Wind Through Grass Background — usage example written by Dotmira (Dotmira catalog)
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

import { WindGrass } from "@/components/dotmira/wind-grass";

const HINTS = ["Move: part the grass", "Click or tap: send a gust", "Drag: turn the wind"];

/**
 * Example: an open field under a short intro. The field fills its container (at least 480 px tall); the text sits in
 * the sky above the grass on a light frosted plate, so the whole meadow below stays free for the pointer.
 */
export default function WindGrassDemo() {
  return (
    <WindGrass
      horizon={0.5}
      className="flex h-full min-h-[480px] w-full flex-col items-center rounded-lg border border-border px-4 pt-8 pb-10 sm:pt-12"
    >
      <section className="w-[min(100%,30rem)] rounded-xl border border-foreground/10 bg-background/80 px-6 py-5 text-center shadow-sm backdrop-blur-sm">
        <p className="font-mono text-[11px] tracking-[0.3em] text-muted-foreground uppercase">Open field</p>
        <h2 className="mt-2 text-3xl leading-tight font-semibold tracking-tight text-balance text-foreground sm:text-4xl">
          Let the wind in
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-pretty text-foreground/75">
          Gusts run over the meadow in waves, and every blade bends its own way.
        </p>
        <ul className="mt-4 flex flex-wrap justify-center gap-1.5 font-mono text-[11px] text-muted-foreground">
          {HINTS.map((hint) => (
            <li key={hint} className="rounded-md border border-border bg-muted/70 px-2 py-0.5">
              {hint}
            </li>
          ))}
        </ul>
      </section>
    </WindGrass>
  );
}

"use client";
/**
 * Sandpile Bloom Background — usage example written by Dotmira (Dotmira catalog)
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

import { SandpileBloom } from "@/components/dotmira/sandpile-bloom";

/**
 * Usage example: a section with the sandpile behind it. The copy stands on a band of the page colour that rises
 * from the bottom edge, so the lace in the middle stays in view and the text stays readable; the sand still answers
 * the pointer through the band.
 */
export default function SandpileBloomDemo() {
  return (
    <SandpileBloom className="grid min-h-[480px] w-full grid-rows-[1fr_auto] rounded-xl border border-border">
      <div aria-hidden="true" />
      <div className="relative px-6 pt-20 pb-10 text-center sm:pb-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/90 from-40% via-background/70 to-transparent"
        />
        <div className="relative mx-auto max-w-xl">
          <span className="inline-block rounded-full border border-border bg-background px-3 py-1 font-mono text-[11px] tracking-[0.25em] text-muted-foreground uppercase">
            Abelian sandpile
          </span>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl">
            Four grains, then it spills
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm text-pretty text-muted-foreground sm:text-base">
            A cell holding four grains passes one to each neighbour. Move to sprinkle sand, drag to draw a trail, click or tap to drop a handful.
          </p>
        </div>
      </div>
    </SandpileBloom>
  );
}

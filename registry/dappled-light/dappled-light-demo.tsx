"use client";
/**
 * Dappled Light Background — usage example written by Dotmira (Dotmira catalog)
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

import { DappledLight } from "@/components/dotmira/dappled-light";

/**
 * Usage example: a quiet section on a sunlit wall that fills its container (at least 480 px tall). The copy sits on
 * a small, light frosted card, so the window pane and the sun spots stay in view around it; the light answers the
 * pointer through the card too, and a click on the card's text also sends a gust.
 */
export default function DappledLightDemo() {
  return (
    <DappledLight className="grid h-full min-h-[480px] w-full place-items-center rounded-xl border border-border p-6 sm:p-10">
      <div className="relative w-full max-w-sm rounded-2xl border border-border/60 bg-background/60 px-5 py-5 text-center shadow-sm backdrop-blur-[2px] sm:px-6">
        <span className="font-mono text-[11px] tracking-[0.28em] text-muted-foreground uppercase">Komorebi</span>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-balance text-foreground sm:text-3xl">
          Light through the leaves
        </h2>
        <p className="mx-auto mt-2 max-w-xs text-sm text-pretty text-foreground/80">
          Every round spot is a tiny image of the sun, cast through a gap in the canopy.
        </p>
        <p className="mt-4 inline-flex flex-wrap justify-center gap-x-2 rounded-2xl border border-border bg-background/85 px-3 py-1 font-mono text-xs tracking-wide text-muted-foreground">
          <span>
            Move to part the leaves<span aria-hidden="true"> ·</span>
          </span>
          <span>
            click or tap for a gust<span aria-hidden="true"> ·</span>
          </span>
          <span>drag to turn the sun</span>
        </p>
      </div>
    </DappledLight>
  );
}

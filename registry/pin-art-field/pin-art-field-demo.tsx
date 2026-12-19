"use client";
/**
 * Pin Art Field Background — usage example written by Dotmira (Dotmira catalog)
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

import { PinArtField } from "@/components/dotmira/pin-art-field";

const HINTS = ["Move: press the pins in", "Click or tap: push a ball out", "Drag: draw in relief"];

/**
 * Example: a short intro over a pin art board that fills its container (at least 520 px tall). The text sits on a
 * small frosted plate near the top, so the shapes pressing in from behind and the visitor's own marks stay in view.
 */
export default function PinArtFieldDemo() {
  return (
    <PinArtField
      word="PIN"
      className="flex h-full min-h-[520px] w-full flex-col items-center rounded-lg border border-border px-4 pt-8 pb-10 sm:pt-10"
    >
      <section className="w-[min(100%,30rem)] rounded-xl border border-foreground/10 bg-background/80 px-6 py-5 text-center shadow-sm backdrop-blur-sm">
        <p className="font-mono text-[11px] tracking-[0.3em] text-muted-foreground uppercase">Pin art</p>
        <h2 className="mt-2 text-3xl leading-tight font-semibold tracking-tight text-balance text-foreground sm:text-4xl">
          Pressed from behind
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-pretty text-foreground/75">
          Shapes push the pins out at once; each pin sinks back on its own, so old marks linger under new ones.
        </p>
        <ul className="mt-4 flex flex-wrap justify-center gap-1.5 font-mono text-[11px] text-muted-foreground">
          {HINTS.map((hint) => (
            <li key={hint} className="rounded-md border border-border bg-muted/70 px-2 py-0.5">
              {hint}
            </li>
          ))}
        </ul>
      </section>
    </PinArtField>
  );
}

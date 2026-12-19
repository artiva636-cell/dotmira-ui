"use client";
/**
 * Halftone Light Field — usage example written by Dotmira (Dotmira catalog)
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

import { HalftoneField } from "@/components/dotmira/halftone-field";

export default function HalftoneFieldDemo() {
  return (
    <HalftoneField className="flex min-h-[460px] w-full items-center justify-center rounded-[var(--radius)] border border-border px-6 py-16">
      {/* A soft clearing behind the text keeps it readable over the dots */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,currentColor_15%,color-mix(in_oklab,currentColor_85%,transparent)_35%,transparent_70%)] text-background"
      />
      <div className="relative max-w-xl text-center">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground">Halftone field</p>
        <h2 className="mt-4 font-sans text-5xl font-semibold tracking-tight text-balance text-foreground sm:text-6xl">
          Light, printed in dots
        </h2>
        <p className="mx-auto mt-5 max-w-sm text-base text-pretty text-muted-foreground sm:text-lg">
          Every dot grows with a slow drifting glow. Move the pointer or tap to brighten the print.
        </p>
      </div>
    </HalftoneField>
  );
}

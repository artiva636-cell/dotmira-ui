"use client";
/**
 * Soap Film Background — usage example written by Dotmira (Dotmira catalog)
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

import { SoapFilm } from "@/components/dotmira/soap-film";

// Wider than tall, so the drainage reads top to bottom; the border plays the wire frame
export default function SoapFilmDemo() {
  return (
    <SoapFilm className="grid min-h-[460px] w-full place-items-center rounded-xl border-2 border-border p-8">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 text-background opacity-90"
        style={{ background: "radial-gradient(60% 42% at 50% 52%, currentColor 35%, transparent 100%)" }}
      />
      <section className="relative flex max-w-lg flex-col items-center gap-5 text-center">
        <span className="rounded-full border border-border px-3 py-1 text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
          Thin-film interference
        </span>
        <h2 className="text-4xl font-bold leading-[1.05] tracking-tight text-foreground sm:text-6xl">Thinner than light</h2>
        <p className="max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
          Every band is light meeting its own reflection inside a draining soap film. Move the pointer or tap to stir it.
        </p>
      </section>
    </SoapFilm>
  );
}

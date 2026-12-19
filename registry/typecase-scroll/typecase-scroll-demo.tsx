"use client";
/**
 * Type Case Scroll — usage example written by Dotmira (Dotmira catalog)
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

import { TypecaseScroll } from "@/components/dotmira/typecase-scroll";

/* About two hundred and thirty letters: six or seven lines on a laptop, every letter of them set by hand. */
const text =
  "Good type is almost invisible. Each letter of this paragraph comes out of its own cell in the case, " +
  "the spaces open up until every line is flush with the measure, and the finished line goes down into the page. " +
  "Scroll back and the letters return home.";

export default function TypecaseScrollDemo() {
  return (
    <main className="w-full bg-background font-sans text-foreground">
      <TypecaseScroll heading="Set by hand, line by line" text={text} />

      <footer className="mx-auto flex min-h-[60svh] max-w-3xl flex-col items-center justify-center gap-4 px-6 py-24 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground">Locked up</p>
        <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">The page is ready for the press.</h2>
        <p className="max-w-md text-pretty text-muted-foreground">
          Scroll back up and the type is distributed into the case again, one letter at a time.
        </p>
      </footer>
    </main>
  );
}

"use client";
/**
 * Slice Scan Scroll — usage example written by Dotmira (Dotmira catalog)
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

import { SliceScanScroll } from "@/components/dotmira/slice-scan-scroll";

/* Callouts sit on their own slices: `at` is the depth (0 front … 1 back), x and y the point the leader line goes to. */
const notes = [
  { at: 0.08, title: "Solid front wall", text: "Five millimetres of glass", x: -0.1, y: -0.08 },
  { at: 0.3, title: "Fragrance", text: "Fifty millilitres, with a meniscus", x: 0.14, y: -0.16 },
  { at: 0.48, title: "Dip tube", text: "Draws from the very bottom", x: 0, y: -0.12 },
  { at: 0.64, title: "Cap and collar", text: "The pump is sealed in metal", x: 0.085, y: 0.35 },
  { at: 0.79, title: "Air bubble", text: "Trapped since filling", x: -0.09, y: -0.25 },
];

export default function SliceScanScrollDemo() {
  return (
    <main className="w-full bg-background font-sans text-foreground">
      <SliceScanScroll
        specimen="flask"
        eyebrow="Cross-section · 64 mm"
        heading="What is inside the flask"
        text="Scroll and the plane moves through the bottle a millimetre at a time: thick glass, the fragrance, a dip tube thinner than a match and a cap held by a metal collar."
        depth={64}
        notes={notes}
      />
    </main>
  );
}

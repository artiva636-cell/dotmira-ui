"use client";
/**
 * Rack Focus Scroll — usage example written by Dotmira (Dotmira catalog)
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

import { RackFocusScroll } from "@/components/dotmira/rack-focus-scroll";

/* Five statements stand on the table one behind another: distance is in metres from the camera. */
const items = [
  { title: "Listen first", text: "A week of conversations before a single sketch.", distance: 0.6 },
  { title: "Draw it roughly", text: "Paper versions nobody is afraid to throw away.", distance: 0.85 },
  { title: "Test with five people", text: "Five sessions find most of the problems.", distance: 1.3 },
  { title: "Ship the small version", text: "One feature, done properly, in real hands.", distance: 2.1 },
  { title: "Measure, then decide", text: "Numbers settle what opinions start.", distance: 4 },
];

export default function RackFocusScrollDemo() {
  return (
    <main className="w-full bg-background font-sans text-foreground">
      <RackFocusScroll
        eyebrow="How we work · 50 mm"
        heading="One idea at a time"
        text="Scroll and the focus moves from the nearest card to the farthest. Whatever is not the point right now softens into the background."
        items={items}
        aperture={2.8}
      />
    </main>
  );
}

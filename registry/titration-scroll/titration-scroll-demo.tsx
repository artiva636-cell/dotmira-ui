"use client";
/**
 * Titration Scroll — usage example written by Dotmira (Dotmira catalog)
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

import { TitrationScroll } from "@/components/dotmira/titration-scroll";

/* Five divisions of the burette are five points of the story; the whole flask turns one drop past 25 mL. */
const steps = [
  { title: "Measure where you start", text: "Interviews and numbers before anything changes.", volume: 0 },
  { title: "Add one change at a time", text: "Small releases, each one checked on its own.", volume: 6 },
  { title: "Stir it into the work", text: "Every change mixed into the daily routine.", volume: 12 },
  { title: "Watch what lingers", text: "The effect stays a little longer each time.", volume: 18 },
  { title: "Slow down near the end", text: "Drop by drop, so nothing overshoots.", volume: 24 },
];

export default function TitrationScrollDemo() {
  return (
    <main className="min-h-full w-full bg-background font-sans text-foreground">
      <TitrationScroll
        eyebrow="From first test to result"
        heading="Nothing, nothing… then everything"
        text="Most of the work changes nothing you can see. Each step only lingers a little longer, until one last drop turns the whole flask."
        steps={steps}
        result={{ title: "The whole thing turns", text: "One last step, and the result is plain to everyone." }}
        action={{ label: "Start a project", href: "#start" }}
        endpoint={25}
      />
    </main>
  );
}

"use client";
/**
 * Stadium Card Stunt Hero — usage example written by Dotmira (Dotmira catalog)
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

import { CardStuntHero } from "@/components/dotmira/card-stunt-hero";

/** Usage example: the show is a list of pictures — words (up to 7 letters), figures and fan waves — that repeats. */
export default function CardStuntHeroDemo() {
  return (
    <CardStuntHero
      eyebrow="Live shows · seat-by-seat cues"
      heading="Get the whole crowd moving as one"
      subheading="Plan the show, cue every section and watch the stands answer in real time: one schedule for the stage, the screens and the seats."
      primaryAction={{ label: "Plan a show", href: "#" }}
      secondaryAction={{ label: "See a live demo", href: "#" }}
      pictures={[
        { word: "HELLO" },
        { shape: "heart" },
        { wave: true },
        { word: "ENCORE" },
        { shape: "star" },
        { wave: true },
      ]}
      holdSeconds={3.4}
      interactive
    />
  );
}

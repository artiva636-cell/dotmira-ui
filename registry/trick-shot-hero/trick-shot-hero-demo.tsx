"use client";
/**
 * Trick Shot Hero — usage example written by Dotmira (Dotmira catalog)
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

import { TrickShotHero } from "@/components/dotmira/trick-shot-hero";

/** Usage example: the balls spell `word` (up to 9 letters) after every break, the cue ball becomes its full stop. */
export default function TrickShotHeroDemo() {
  return (
    <TrickShotHero
      eyebrow="Task planning · for busy teams"
      heading="Scattered tasks, sorted in one move"
      subheading="Collect requests from every channel, let the board put each one where it belongs and watch the week line up before Monday."
      primaryAction={{ label: "Start planning", href: "#" }}
      secondaryAction={{ label: "See how it works", href: "#" }}
      word="SORTED"
      holdSeconds={2.8}
      autoplay
      interactive
    />
  );
}

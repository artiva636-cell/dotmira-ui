"use client";
/**
 * Pen Plotter Hero — usage example written by Dotmira (Dotmira catalog)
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

import { PlotterHero } from "@/components/dotmira/plotter-hero";

export default function PlotterHeroDemo() {
  return (
    <PlotterHero
      eyebrow="Release 4.0 · vector export"
      heading="Plot your next big idea"
      subheading="Sketch flows, wireframes and diagrams on an endless sheet, then hand clean vector files to the whole team in one click."
      primaryAction={{ label: "Start drawing", href: "#" }}
      secondaryAction={{ label: "See the gallery", href: "#" }}
      speed={1}
      holdSeconds={3}
      interactive
      hint="Hover to steer the pen · drag to draw · click or tap to plot a mark"
    />
  );
}

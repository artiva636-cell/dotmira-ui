"use client";
/**
 * Hanging Mobile Hero — usage example written by Dotmira (Dotmira catalog)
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

import { MobileSculptureHero } from "@/components/dotmira/mobile-sculpture-hero";

/** Usage example: three advantages and the main button hang from a balanced mobile above the headline. */
export default function MobileSculptureHeroDemo() {
  return (
    <MobileSculptureHero
      eyebrow="Product · Design · Balance"
      heading="Every part in balance"
      subheading="Each feature carries its own weight, so the whole product stays light, steady and always in motion."
      features={["Light to set up", "Steady at any scale", "Moves with your team"]}
      primaryAction={{ label: "Get started", href: "#" }}
      secondaryAction={{ label: "See how it works", href: "#" }}
      autoplay
      interactive
      hint="Move to blow · tap or drag a plate · hover the button to steady it"
    />
  );
}

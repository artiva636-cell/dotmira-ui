"use client";
/**
 * Darkroom Print Hero — usage example written by Dotmira (Dotmira catalog)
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

import { DarkroomHero } from "@/components/dotmira/darkroom-hero";

export default function DarkroomHeroDemo() {
  return (
    <DarkroomHero
      eyebrow="Contact sheets 2.0"
      heading="Let every detail come through"
      subheading="Sort a roll, mark the keepers and send prints to the lab from one calm contact sheet. Nothing to install, nothing to learn."
      primaryAction={{ label: "Start a roll", href: "#" }}
      secondaryAction={{ label: "See how it works", href: "#" }}
      safelight="#e0402c"
      ripple={4}
      holdSeconds={4.5}
      interactive
      hint="Move or drag to stir · click or tap to rock"
    />
  );
}

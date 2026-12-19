"use client";
/**
 * Overhead Projector Hero — usage example written by Dotmira (Dotmira catalog)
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

import { ProjectorHero } from "@/components/dotmira/projector-hero";

/** Usage example: three transparencies — the headline, an arrow to the main button and a highlighted word. */
export default function ProjectorHeroDemo() {
  return (
    <ProjectorHero
      eyebrow="Lessons · Pitches · Workshops"
      heading="Show the idea, one layer at a time"
      highlight="idea"
      subheading="Stack notes, arrows and highlights over your slides and reveal each one at the moment the room needs it."
      primaryAction={{ label: "Start a deck", href: "#" }}
      secondaryAction={{ label: "Watch a lesson", href: "#" }}
      note="Start here"
      holdSeconds={5}
      autoplay
      interactive
      hint="Move to point · drag a sheet · click or tap for the next one"
    />
  );
}

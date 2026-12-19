"use client";
/**
 * Pencil to Ink Scroll — usage example written by Dotmira (Dotmira catalog)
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

import { PENCIL_INK_ART, PencilInkScroll, type PencilInkArt } from "@/components/dotmira/pencil-ink-scroll";

/**
 * An illustration of your own, in three layers. Every path is in the units of the viewBox:
 *  - ink: the final lines in the order the inker draws them (the blue pencil is made from them automatically);
 *  - sketch: construction lines that stay in pencil;
 *  - fills: flat colour areas back to front — a theme variable or any CSS colour, `tint` mixes it with the paper;
 *  - hatch: closed areas that get hand hatching as shadows.
 */
const KITE: PencilInkArt = {
  viewBox: "0 0 216 200",
  ink: [
    "M128 20 L164 66 L128 128 L92 66 Z",
    { d: "M128 20 V128", width: 0.7 },
    { d: "M92 66 H164", width: 0.7 },
    { d: "M128 128 C118 146 142 156 126 172 C116 182 130 190 122 198", width: 0.7 },
    { d: "M128 66 Q70 120 18 196", width: 0.5 },
    "M0 176 Q54 150 110 170 T216 164",
    { d: "M168 112 q6 -6 12 0 q6 -6 12 0", width: 0.8 },
  ],
  sketch: ["M128 10 V140", "M86 66 H170", "M128 66 L18 196"],
  fills: [
    { d: "M0 0 H216 V200 H0 Z", color: "--chart-2", tint: 0.28, from: [128, 66] },
    { d: "M0 176 Q54 150 110 170 T216 164 V200 H0 Z", color: "--chart-4", tint: 0.55 },
    { d: "M128 20 L92 66 L128 128 Z", color: "--chart-1", tint: 0.9 },
    { d: "M128 20 L164 66 L128 128 Z", color: "--chart-3", tint: 0.75 },
  ],
  hatch: [
    { d: "M128 66 H164 L128 128 Z", angle: 45, gap: 3 },
    { d: "M140 200 Q150 172 216 164 V200 Z", angle: -45, gap: 3.6 },
  ],
};

const panels = [
  { title: "Chapter one", text: "The keeper lights the lamp at dusk.", art: PENCIL_INK_ART.lighthouse },
  { title: "Chapter two", text: "Coffee, steam and a quiet table.", art: PENCIL_INK_ART.cup },
  { title: "Chapter three", text: "A kite climbs over the hill.", art: KITE },
];

export default function PencilInkScrollDemo() {
  return (
    <main className="w-full bg-background font-sans text-foreground">
      <PencilInkScroll
        eyebrow="Studio diary · issue 12"
        heading="Every page starts in blue pencil"
        text="Scroll and the inker goes over the lines that matter, the pencil fades, flat colours land and the shadows are hatched in."
        panels={panels}
      />
    </main>
  );
}

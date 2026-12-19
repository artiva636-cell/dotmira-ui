"use client";
/**
 * Crate Dig Scroll — usage example written by Dotmira (Dotmira catalog)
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

import { CrateDigScroll } from "@/components/dotmira/crate-dig-scroll";

/* Six projects of a small studio, newest at the front of the crate. */
const projects = [
  { title: "Harbour wayfinding", text: "Signs, maps and a type family for twelve ferry piers.", meta: "Identity · 2026" },
  { title: "Night bakery", text: "Ordering app for a bakery that opens at four in the morning.", meta: "Product · 2025" },
  { title: "Field notes", text: "A quiet journal that syncs only when you ask it to.", meta: "App · 2025" },
  { title: "Open archive", text: "Eighty thousand city photos behind one search box.", meta: "Web · 2024" },
  { title: "Low tide", text: "An album launch with a tracklist you can play in the browser.", meta: "Music · 2024" },
  { title: "Grain studio", text: "A furniture workshop rebranded in three colours.", meta: "Brand · 2023" },
];

export default function CrateDigScrollDemo() {
  return (
    <main className="w-full bg-background font-sans text-foreground">
      <CrateDigScroll
        eyebrow="Selected work · 2023–2026"
        heading="Dig through the work"
        text="Scroll and the records tip forward one by one, the way fingers go through a crate. Every sleeve holds one project."
        items={projects}
      />
    </main>
  );
}

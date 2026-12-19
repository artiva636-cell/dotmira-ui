"use client";
/**
 * Shibori Dye Background — usage example written by Dotmira (Dotmira catalog)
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

import * as React from "react";
import { ShiboriDye, type ShiboriTechnique } from "@/components/dotmira/shibori-dye";

const CHOICES: { id: ShiboriTechnique | "cycle"; label: string; note: string }[] = [
  { id: "cycle", label: "All three", note: "A new binding with every dip." },
  { id: "itajime", label: "Itajime", note: "Folded like a fan and clamped between two boards." },
  { id: "kumo", label: "Kumo", note: "Pinched into points and bound tight with thread." },
  { id: "arashi", label: "Arashi", note: "Wrapped round a pole and pushed together." },
];

/**
 * Usage example: the cloth fills its container (at least 480 px tall) and is dipped again and again. A small frosted
 * note explains the craft; its buttons pick the binding, and pressing one dips the cloth again. The rest of the cloth
 * stays open for the pointer to wet, paint and drop dye on.
 */
export default function ShiboriDyeDemo() {
  const [technique, setTechnique] = React.useState<ShiboriTechnique | "cycle">("cycle");
  const [dips, setDips] = React.useState(0);
  const titleId = React.useId();
  const note = CHOICES.find((c) => c.id === technique)?.note ?? "";

  return (
    <ShiboriDye
      technique={technique}
      dipKey={dips}
      className="grid h-full min-h-[480px] w-full place-items-center rounded-xl border border-border px-5 pt-6 pb-16 sm:px-10 sm:pt-10"
    >
      <section aria-labelledby={titleId} className="w-full max-w-[23rem] rounded-xl border border-border bg-background/90 px-5 py-5 shadow-md backdrop-blur sm:px-7 sm:py-6">
        <span className="block font-mono text-[10px] tracking-[0.28em] text-muted-foreground uppercase">Indigo vat</span>
        <h2 id={titleId} className="mt-1.5 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Shibori
        </h2>
        <p className="mt-3 text-[15px] leading-6 text-muted-foreground">
          The cloth is folded, bound or clamped, then dipped. Wherever it is pressed tight the dye cannot reach, and a
          white shape stays.
        </p>
        <div role="group" aria-label="Binding" className="mt-4 flex flex-wrap gap-2">
          {CHOICES.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={technique === c.id}
              onClick={() => {
                setTechnique(c.id);
                setDips((n) => n + 1);
              }}
              className="rounded-full border border-border bg-background/70 px-3 py-1 font-mono text-[11px] text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-pressed:border-foreground/40 aria-pressed:bg-foreground aria-pressed:text-background"
            >
              {c.label}
            </button>
          ))}
        </div>
        <p aria-live="polite" className="mt-3 min-h-5 font-mono text-[11px] text-muted-foreground">
          {note}
        </p>
      </section>
    </ShiboriDye>
  );
}

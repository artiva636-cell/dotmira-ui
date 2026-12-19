"use client";
/**
 * Velvet Nap Background — usage example written by Dotmira (Dotmira catalog)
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

import { VelvetNap } from "@/components/dotmira/velvet-nap";

/**
 * Usage example: a section on emerald velvet. The copy sits on a small sewn-on label, so most of the cloth stays in
 * view around it for the pointer to brush; strokes that pass under the label show on the cloth around it.
 */
export default function VelvetNapDemo() {
  return (
    <VelvetNap
      color="oklch(0.52 0.1 168)"
      className="grid min-h-[480px] w-full place-items-center rounded-xl border border-border px-6 pt-10 pb-16"
    >
      <div className="relative max-w-xs rounded-xl border border-border/60 bg-background/80 px-5 py-4 text-center shadow-sm backdrop-blur-[2px]">
        <span className="font-mono text-[10px] tracking-[0.22em] text-muted-foreground uppercase">Cotton velvet, 2 mm pile</span>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-balance text-foreground sm:text-3xl">Soft to the touch</h2>
        <p className="mx-auto mt-2 text-sm text-pretty text-muted-foreground">
          Every pass of a hand lays the pile another way, and the light follows it. The fibres lift back slowly.
        </p>
      </div>
    </VelvetNap>
  );
}

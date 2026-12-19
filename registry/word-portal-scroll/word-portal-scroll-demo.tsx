"use client";
/**
 * Word Portal Scroll — usage example written by Dotmira (Dotmira catalog)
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

import { WordPortalScroll } from "@/components/dotmira/word-portal-scroll";

const facts = [
  { value: "1", label: "Word" },
  { value: "6", label: "Windows" },
  { value: "0", label: "Images" },
];

function RevealedPanel() {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-background px-6 text-foreground">
      {/* Colour pools and grid drawn with currentColor, so the theme colours work on Tailwind v3 and v4 alike */}
      <div aria-hidden="true" className="absolute inset-0 opacity-90">
        <div className="absolute inset-0 text-chart-3 bg-[radial-gradient(40%_45%_at_50%_12%,currentColor,transparent_70%)]" />
        <div className="absolute inset-0 text-chart-4 bg-[radial-gradient(55%_50%_at_50%_86%,currentColor,transparent_70%)]" />
        <div className="absolute inset-0 text-chart-2 bg-[radial-gradient(46%_52%_at_72%_42%,currentColor,transparent_72%)]" />
        <div className="absolute inset-0 text-chart-1 bg-[radial-gradient(48%_55%_at_28%_38%,currentColor,transparent_72%)]" />
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-0 text-border opacity-50 bg-[linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] bg-[size:56px_56px]"
      />
      <div className="relative mx-auto w-full max-w-3xl rounded-[calc(var(--radius)*2)] border border-border bg-background/75 p-6 text-center shadow-2xl backdrop-blur-md sm:p-10">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground">Chapter 02</p>
        <h2 className="mt-4 text-balance font-sans text-4xl font-semibold tracking-tight sm:text-6xl">
          You are on the other side of the word.
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-pretty text-base text-muted-foreground sm:text-lg">
          The section behind the letters is ordinary markup: headings, text and links that work as soon as the
          word has gone.
        </p>
        <dl className="mx-auto mt-8 grid max-w-lg grid-cols-3 gap-3">
          {facts.map((fact) => (
            <div key={fact.label} className="flex flex-col rounded-[var(--radius)] border border-border bg-card/80 px-3 py-4">
              <dt className="order-2 mt-1 text-xs text-muted-foreground">{fact.label}</dt>
              <dd className="font-mono text-2xl font-semibold tabular-nums">{fact.value}</dd>
            </div>
          ))}
        </dl>
        <a
          href="#"
          className="mt-8 inline-flex h-11 items-center justify-center rounded-[var(--radius)] bg-primary px-6 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          Keep reading
        </a>
      </div>
    </div>
  );
}

export default function WordPortalScrollDemo() {
  return (
    <main className="w-full bg-background font-sans text-foreground">
      <header className="mx-auto flex max-w-5xl flex-wrap items-end justify-between gap-4 border-b border-border px-6 py-8">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground">Chapter 01</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Scroll to step through the word.</h1>
        </div>
        <p className="max-w-xs text-sm text-muted-foreground">Each letter is a window onto the next section.</p>
      </header>

      <WordPortalScroll word="INSIDE">
        <RevealedPanel />
      </WordPortalScroll>

      <footer className="mx-auto flex min-h-[60svh] max-w-3xl flex-col items-center justify-center gap-4 px-6 py-24 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground">Chapter 03</p>
        <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">And back to the regular flow.</h2>
        <p className="max-w-md text-pretty text-muted-foreground">
          After the reveal the stage lets go and the page scrolls on as usual.
        </p>
      </footer>
    </main>
  );
}

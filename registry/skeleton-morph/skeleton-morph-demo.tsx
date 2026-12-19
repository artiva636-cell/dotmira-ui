"use client";
/**
 * Skeleton Morph Transition — usage example written by Dotmira (Dotmira catalog)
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

import { SkeletonMorph } from "@/components/dotmira/skeleton-morph";
import { cn } from "@/lib/utils";

const PAGES = [
  { id: "home", label: "Home" },
  { id: "stories", label: "Stories" },
  { id: "writer", label: "Writer" },
] as const;

type PageId = (typeof PAGES)[number]["id"];

/* Showcase pacing: a little slower than the component defaults, so every step of the rebuild is easy to follow */
const PACE = { fade: 260, duration: 760, reveal: 420, stagger: 22 } as const;
/* The tour opens in slow motion: Home turns into skeletons that glide towards Stories; two thirds of the way there
   the tour already asks for Writer, then for Home again, so the same skeletons flow on through all three layouts
   (changes mid-way) before the content shows. The rebuild can be followed the first time, and from 0.8 s to about
   7.8 s after the start (a still frame taken then too) the skeletons are in flight. Later changes use the showcase
   pace. */
const OPENING_PACE = [
  { fade: 300, duration: 2800, reveal: 500, stagger: 30 },
  { fade: 300, duration: 2800, reveal: 500, stagger: 30 },
  { fade: 300, duration: 3000, reveal: 500, stagger: 30 },
] as const;
const FIRST_MOVE_MS = 500;
const OPENING_GAPS_MS = [2300, 2000, 6000]; // two thirds of the first and second legs; the end of the third
const MOVE_EVERY_MS = 3200;

/**
 * Walks Home → Stories → Writer → Home … on its own. It waits while the demo is off screen or the tab is hidden,
 * does not start with "reduce motion", and stops for good once the visitor picks a page.
 */
function useTour(running: boolean, advance: () => void, frame: React.RefObject<HTMLElement | null>) {
  const step = React.useRef(advance);
  React.useEffect(() => {
    step.current = advance;
  });
  React.useEffect(() => {
    if (!running) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let onScreen = true;
    const watcher =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver((entries) => {
            onScreen = entries.some((entry) => entry.isIntersecting);
          });
    if (watcher && frame.current) watcher.observe(frame.current);
    let timer = 0;
    let moves = 0;
    const loop = (wait: number) => {
      timer = window.setTimeout(() => {
        if (onScreen && !document.hidden) {
          step.current();
          moves += 1;
        }
        loop(OPENING_GAPS_MS[moves - 1] ?? MOVE_EVERY_MS);
      }, wait);
    };
    loop(FIRST_MOVE_MS);
    return () => {
      window.clearTimeout(timer);
      watcher?.disconnect();
    };
  }, [running, frame]);
}

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

function Kicker({ children }: { children: React.ReactNode }) {
  return (
    <p data-skeleton="label" className="w-fit font-mono text-[11px] uppercase tracking-[0.24em] text-muted-foreground">
      {children}
    </p>
  );
}

function HarbourArt() {
  return (
    <div
      data-skeleton="media"
      aria-hidden="true"
      className="relative h-44 overflow-hidden rounded-[calc(var(--radius)+4px)] border border-border bg-muted min-[440px]:h-56"
    >
      <span className="absolute inset-x-0 bottom-0 h-[46%] bg-[repeating-linear-gradient(180deg,currentColor_0_1px,transparent_1px_10px)] text-foreground/15" />
      <span className="absolute right-[18%] top-[16%] size-16 rounded-full bg-primary" />
      <span className="absolute inset-x-0 top-[54%] h-px bg-foreground/30" />
      <span className="absolute bottom-[38%] left-[16%] h-5 w-20 rounded-b-[14px] bg-foreground/70" />
      <span className="absolute bottom-[calc(38%+20px)] left-[calc(16%+28px)] h-7 w-1 bg-foreground/70" />
      <span className="absolute bottom-3 left-3 rounded-full bg-background/90 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-foreground shadow-sm">
        59° N · 10° E
      </span>
    </div>
  );
}

function HomePage({ open }: { open: (id: PageId) => void }) {
  return (
    <section
      aria-labelledby="sm-home-title"
      className="grid min-h-[300px] items-center gap-5 p-5 min-[440px]:grid-cols-[1.15fr_1fr]"
    >
      <div className="flex flex-col items-start gap-3">
        <Kicker>Issue 14 · Winter</Kicker>
        <h1
          id="sm-home-title"
          data-skeleton="title"
          className="text-balance text-[2rem] font-semibold leading-[1.08] tracking-tight"
        >
          Slow travel, written down.
        </h1>
        <p data-skeleton="text" className="max-w-[34ch] text-sm leading-relaxed text-muted-foreground">
          Long reads from coastlines, ferries and night trains, by people who stayed a little longer.
        </p>
        <div className="mt-1 flex flex-wrap gap-2">
          <button
            type="button"
            data-skeleton="action"
            onClick={() => open("stories")}
            className={cn(
              "rounded-[var(--radius)] bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90",
              focusRing,
            )}
          >
            Read the issue
          </button>
          <button
            type="button"
            data-skeleton="action"
            onClick={() => open("writer")}
            className={cn(
              "rounded-[var(--radius)] border border-border px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground",
              focusRing,
            )}
          >
            Meet the writers
          </button>
        </div>
      </div>
      <HarbourArt />
    </section>
  );
}

const STORIES = [
  { title: "The last ferry north", meta: "12 min · Norway", art: "ferry" },
  { title: "A lighthouse keeper's ledger", meta: "9 min · Brittany", art: "light" },
  { title: "Sleeper car, berth 4", meta: "15 min · Alps", art: "rail" },
] as const;

function StoryArt({ kind }: { kind: (typeof STORIES)[number]["art"] }) {
  return (
    <div
      data-skeleton="media"
      aria-hidden="true"
      className="relative h-20 overflow-hidden rounded-[calc(var(--radius)-2px)] bg-muted"
    >
      {kind === "ferry" && (
        <>
          <span className="absolute inset-x-0 top-[58%] h-px bg-foreground/30" />
          <span className="absolute left-4 top-[38%] h-4 w-14 rounded-b-[10px] bg-foreground/60" />
          <span className="absolute right-4 top-3 size-6 rounded-full bg-primary" />
        </>
      )}
      {kind === "light" && (
        <>
          <span className="absolute bottom-0 left-1/2 h-14 w-4 -translate-x-1/2 rounded-t-sm bg-foreground/60" />
          <span className="absolute left-1/2 top-2 size-5 -translate-x-1/2 rounded-full bg-primary" />
          <span className="absolute inset-x-0 bottom-0 h-3 bg-foreground/15" />
        </>
      )}
      {kind === "rail" && (
        <>
          <span className="absolute inset-x-0 top-[62%] h-0.5 bg-[repeating-linear-gradient(90deg,currentColor_0_6px,transparent_6px_10px)] text-foreground/50" />
          <span className="absolute left-3 top-[34%] h-6 w-24 rounded-[6px] bg-primary" />
          <span className="absolute left-5 top-[42%] h-2 w-16 bg-[repeating-linear-gradient(90deg,currentColor_0_8px,transparent_8px_12px)] text-primary-foreground/70" />
        </>
      )}
    </div>
  );
}

function StoriesPage() {
  return (
    <section aria-labelledby="sm-stories-title" className="min-h-[300px] p-5">
      <Kicker>Latest</Kicker>
      <h2 id="sm-stories-title" data-skeleton="title" className="mt-2 w-fit text-2xl font-semibold tracking-tight">
        Stories from the road
      </h2>
      <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3">
        {STORIES.map((story) => (
          <li
            key={story.title}
            data-skeleton="card"
            className="flex flex-col gap-2 rounded-[var(--radius)] border border-border bg-card p-2 text-card-foreground"
          >
            <StoryArt kind={story.art} />
            <h3 data-skeleton="title" className="px-1 text-sm font-medium leading-snug">
              {story.title}
            </h3>
            <p data-skeleton="text" className="w-fit px-1 pb-1 font-mono text-[11px] text-muted-foreground">
              {story.meta}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

const FIGURES = [
  ["Stories", "23"],
  ["Crossings", "41"],
  ["Readers", "8.4k"],
] as const;

function WriterPage() {
  return (
    <section aria-labelledby="sm-writer-title" className="flex min-h-[300px] flex-col justify-center gap-4 p-5">
      <div className="flex items-center gap-4">
        <div
          data-skeleton="media"
          aria-hidden="true"
          className="grid size-20 shrink-0 place-items-center rounded-full bg-secondary font-mono text-lg font-semibold text-secondary-foreground ring-4 ring-muted"
        >
          ML
        </div>
        <div className="flex flex-col items-start gap-1.5">
          <Kicker>Contributing writer</Kicker>
          <h2 id="sm-writer-title" data-skeleton="title" className="text-2xl font-semibold tracking-tight">
            Mara Lindqvist
          </h2>
        </div>
      </div>
      <p data-skeleton="text" className="max-w-[52ch] text-sm leading-relaxed text-muted-foreground">
        Has crossed the Baltic eleven times by boat and writes about the people who keep the night shift at sea.
      </p>
      <dl className="grid grid-cols-3 gap-2">
        {FIGURES.map(([name, value]) => (
          <div
            key={name}
            data-skeleton="card"
            className="flex flex-col-reverse gap-0.5 rounded-[var(--radius)] border border-border bg-card px-3 py-2.5 text-card-foreground"
          >
            <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">{name}</dt>
            <dd className="text-xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <button
        type="button"
        data-skeleton="action"
        className={cn(
          "w-fit rounded-[var(--radius)] bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90",
          focusRing,
        )}
      >
        Follow Mara
      </button>
    </section>
  );
}

function TourIcon({ running }: { running: boolean }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="currentColor">
      {running ? <path d="M4 3h3v10H4zM9 3h3v10H9z" /> : <path d="M5 3l8 5-8 5z" />}
    </svg>
  );
}

/**
 * A small travel magazine with three differently laid out pages. Between pages the blocks turn into skeletons and
 * rebuild the next layout. The demo tours the pages by itself until a visitor picks one.
 */
export default function SkeletonMorphDemo() {
  const [page, setPage] = React.useState<PageId>("home");
  const [touring, setTouring] = React.useState(true);
  const frameRef = React.useRef<HTMLDivElement>(null);

  const [tourMoves, setTourMoves] = React.useState(0);
  const advance = React.useCallback(() => {
    setTourMoves((n) => n + 1);
    setPage((current) => PAGES[(PAGES.findIndex((p) => p.id === current) + 1) % PAGES.length].id);
  }, []);
  useTour(touring, advance, frameRef);

  const open = React.useCallback((id: PageId) => {
    setTouring(false);
    setPage(id);
  }, []);

  return (
    <div ref={frameRef} className="w-full max-w-[536px]">
      <div className="overflow-hidden rounded-[calc(var(--radius)+6px)] border border-border bg-background font-sans text-foreground shadow-sm">
        <header className="flex items-center gap-3 border-b border-border px-4 py-3">
          <span className="flex items-center gap-2">
            <span aria-hidden="true" className="flex h-6 items-end gap-[3px]">
              <span className="h-2.5 w-1.5 rounded-sm bg-foreground/40" />
              <span className="h-4 w-1.5 rounded-sm bg-foreground/70" />
              <span className="h-6 w-1.5 rounded-sm bg-primary" />
            </span>
            <span className="hidden text-sm font-semibold tracking-tight min-[400px]:inline">Driftwood</span>
          </span>
          <nav aria-label="Magazine" className="ml-auto">
            <ul className="flex items-center gap-0.5">
              {PAGES.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    aria-current={p.id === page ? "page" : undefined}
                    onClick={() => open(p.id)}
                    className={cn(
                      "rounded-[var(--radius)] px-2.5 py-1.5 text-sm transition-colors",
                      focusRing,
                      p.id === page
                        ? "bg-secondary font-medium text-secondary-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {p.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
          <button
            type="button"
            aria-pressed={touring}
            aria-label="Tour the pages automatically"
            onClick={() => setTouring((on) => !on)}
            className={cn(
              "grid size-8 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition-colors hover:text-foreground",
              focusRing,
            )}
          >
            <TourIcon running={touring} />
          </button>
        </header>

        <SkeletonMorph transitionKey={page} {...((touring && OPENING_PACE[tourMoves - 1]) || PACE)}>
          <main>
            {page === "home" && <HomePage open={open} />}
            {page === "stories" && <StoriesPage />}
            {page === "writer" && <WriterPage />}
          </main>
        </SkeletonMorph>
      </div>
    </div>
  );
}

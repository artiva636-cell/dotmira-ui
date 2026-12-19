"use client";
/**
 * Pleat Fold Transition — usage example written by Dotmira (Dotmira catalog)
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

import { PleatFold, PleatFoldProvider, PleatLink, type PleatDirection } from "@/components/dotmira/pleat-fold";
import { cn } from "@/lib/utils";

const SECTIONS = ["Studio", "Prints", "Journal"] as const;
/** Pause of the tour after the visitor's last move, click or key, ms. */
const IDLE_MS = 4500;
const FIRST_TURN_MS = 650;
const TURN_MS = 3400;

type View = { at: number; direction: PleatDirection };

const ring =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/** A sheet folded like an accordion, drawn in the theme colours. */
function FoldedSheet() {
  const bands = [0, 1, 2, 3, 4];
  return (
    <div aria-hidden="true" className="relative h-full min-h-[180px] [perspective:600px]">
      <div className="absolute inset-0 rounded-[var(--radius)] border border-border bg-muted" />
      <div className="absolute inset-x-5 top-5 bottom-5 flex flex-col">
        {bands.map((i) => (
          <div
            key={i}
            className={cn("relative flex-1 border-x border-primary/30", i % 2 ? "bg-primary/80" : "bg-primary")}
            style={{ transform: `rotateX(${i % 2 ? 28 : -28}deg)`, transformOrigin: i % 2 ? "50% 0%" : "50% 100%" }}
          >
            <span
              className="absolute inset-0"
              style={{
                background: i % 2
                  ? "linear-gradient(to bottom, rgba(0,0,0,0.22), rgba(0,0,0,0))"
                  : "linear-gradient(to bottom, rgba(255,255,255,0.18), rgba(0,0,0,0.12))",
              }}
            />
            <span className="absolute inset-x-3 top-1/2 h-px bg-primary-foreground/35" />
          </div>
        ))}
      </div>
      <span className="absolute left-5 top-1 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
        120 g · 5 folds
      </span>
    </div>
  );
}

function Watermark({ n }: { n: number }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -bottom-6 right-2 select-none font-mono text-[112px] font-bold leading-none text-foreground/[0.05]"
    >
      {String(n).padStart(2, "0")}
    </span>
  );
}

function StudioPage({ onPrints }: { onPrints: () => void }) {
  return (
    <section aria-labelledby="pleat-studio" className="relative grid h-full grid-cols-1 gap-5 overflow-hidden bg-background p-5 min-[460px]:grid-cols-[1.25fr_1fr]">
      <div className="relative z-[1] flex flex-col justify-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground">Risograph · Letterpress</p>
        <h2 id="pleat-studio" className="mt-2 text-balance text-[26px] font-semibold leading-[1.1] tracking-tight">
          Paper that remembers every fold
        </h2>
        <p className="mt-3 text-pretty text-sm leading-relaxed text-muted-foreground">
          Small runs of posters, zines and maps, printed by hand and folded on the same table.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <PleatLink direction="forward">
            <button
              type="button"
              onClick={onPrints}
              className={cn("inline-flex h-9 items-center rounded-[var(--radius)] bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90", ring)}
            >
              See the prints
            </button>
          </PleatLink>
          <a
            href="#"
            onClick={(e) => e.preventDefault()}
            className={cn("inline-flex h-9 items-center rounded-[var(--radius)] border border-border px-4 text-sm font-medium transition-colors hover:bg-muted", ring)}
          >
            Visit the studio
          </a>
        </div>
      </div>
      <div className="relative hidden min-[460px]:block">
        <FoldedSheet />
      </div>
      <Watermark n={1} />
    </section>
  );
}

const PRINTS = [
  { title: "Tide", run: 40, art: "repeating-radial-gradient(circle at 30% 120%, currentColor 0 3px, transparent 3px 9px)" },
  { title: "Kiln", run: 25, art: "repeating-linear-gradient(90deg, currentColor 0 6px, transparent 6px 12px)" },
  { title: "Orchard", run: 60, art: "radial-gradient(currentColor 2px, transparent 2.5px) 0 0 / 10px 10px" },
  { title: "Ridge", run: 30, art: "repeating-linear-gradient(135deg, currentColor 0 4px, transparent 4px 11px)" },
  { title: "Harbour", run: 50, art: "repeating-linear-gradient(0deg, currentColor 0 3px, transparent 3px 8px)" },
  { title: "Moss", run: 35, art: "conic-gradient(from 45deg, currentColor 0 25%, transparent 0 50%) 0 0 / 14px 14px" },
];

function PrintsPage() {
  return (
    <section aria-labelledby="pleat-prints" className="relative flex h-full flex-col overflow-hidden bg-muted/50 p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="pleat-prints" className="text-xl font-semibold tracking-tight">
          Winter prints
        </h2>
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">6 editions</p>
      </div>
      <ul className="mt-4 grid flex-1 grid-cols-3 gap-2.5">
        {PRINTS.map((print, i) => (
          <li key={print.title} className="flex min-h-0 flex-col overflow-hidden rounded-[var(--radius)] border border-border bg-card text-card-foreground">
            <div
              aria-hidden="true"
              className={cn("min-h-[56px] flex-1", i % 3 === 1 ? "bg-secondary text-foreground/60" : "bg-primary text-primary-foreground/45")}
            >
              <div className="h-full w-full" style={{ background: print.art }} />
            </div>
            <div className="flex items-center justify-between gap-1 px-2 py-1.5">
              <span className="truncate text-[13px] font-medium">{print.title}</span>
              <span className="hidden font-mono text-[10px] text-muted-foreground min-[400px]:inline">/{print.run}</span>
            </div>
          </li>
        ))}
      </ul>
      <Watermark n={2} />
    </section>
  );
}

const NOTES = [
  { date: "Nov 28", title: "Why we fold before we trim", tag: "Process" },
  { date: "Nov 14", title: "Mixing a green that prints twice", tag: "Ink" },
  { date: "Oct 30", title: "A map that opens like a fan", tag: "Folds" },
];

function JournalPage() {
  return (
    <section aria-labelledby="pleat-journal" className="relative flex h-full flex-col overflow-hidden bg-background p-5">
      <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground">From the press room</p>
      <h2 id="pleat-journal" className="mt-1 text-xl font-semibold tracking-tight">
        Journal
      </h2>
      <ol className="mt-3 flex-1 divide-y divide-border border-y border-border">
        {NOTES.map((note) => (
          <li key={note.title} className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-3 py-3">
            <span className="font-mono text-xs text-muted-foreground">{note.date}</span>
            <span className="text-[15px] font-medium leading-snug">{note.title}</span>
            <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] text-secondary-foreground">{note.tag}</span>
          </li>
        ))}
      </ol>
      <Watermark n={3} />
    </section>
  );
}

/**
 * A three-page print studio. Its pages change with the pleat fold; the visitor can drag a page up (next) or down
 * (previous), use the grip or the navigation. The tour turns the pages on its own and waits while someone is busy.
 */
export default function PleatFoldDemo() {
  const [view, setView] = React.useState<View>({ at: 0, direction: "forward" });
  const [touring, setTouring] = React.useState(true);
  const frameRef = React.useRef<HTMLDivElement>(null);
  const busyUntil = React.useRef(0);
  const stepRef = React.useRef({ at: 0, dir: 1 });

  const go = React.useCallback((at: number, direction: PleatDirection) => {
    stepRef.current = { at, dir: direction === "back" ? -1 : 1 };
    setView((v) => (v.at === at ? v : { at, direction }));
  }, []);

  // Only the visitor's own input pauses the tour (not events a host page may dispatch to wake hover effects)
  const touch = React.useCallback((event?: { nativeEvent?: Event }) => {
    if (event?.nativeEvent && !event.nativeEvent.isTrusted) return;
    busyUntil.current = Date.now() + IDLE_MS;
  }, []);

  // Tour: Studio → Prints → Journal → Prints → Studio …, quiet off screen, in a hidden tab and while the visitor acts
  React.useEffect(() => {
    if (!touring) return;
    let onScreen = true;
    const frame = frameRef.current;
    const io =
      typeof IntersectionObserver !== "undefined" && frame
        ? new IntersectionObserver(([entry]) => {
            onScreen = Boolean(entry?.isIntersecting);
          })
        : null;
    if (io && frame) io.observe(frame);
    const turn = () => {
      if (!onScreen || document.hidden || Date.now() < busyUntil.current) return;
      const step = stepRef.current;
      if (step.at + step.dir < 0 || step.at + step.dir >= SECTIONS.length) step.dir = -step.dir;
      go(step.at + step.dir, step.dir > 0 ? "forward" : "back");
    };
    let timer = 0;
    const first = window.setTimeout(() => {
      turn();
      timer = window.setInterval(turn, TURN_MS);
    }, FIRST_TURN_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
      io?.disconnect();
    };
  }, [touring, go]);

  const pull = (direction: PleatDirection) => {
    touch();
    const n = SECTIONS.length;
    go((view.at + (direction === "forward" ? 1 : n - 1)) % n, direction);
  };

  const visit = (at: number) => {
    touch();
    go(at, at < view.at ? "back" : "forward");
  };

  return (
    <PleatFoldProvider>
      <div
        ref={frameRef}
        onPointerDownCapture={touch}
        onPointerMoveCapture={touch}
        onKeyDownCapture={touch}
        className="w-full max-w-[536px] overflow-hidden rounded-[calc(var(--radius)+6px)] border border-border bg-background font-sans text-foreground shadow-sm"
      >
        <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
          <span className="flex shrink-0 items-center gap-2 whitespace-nowrap text-sm font-semibold tracking-tight">
            <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5 text-primary" fill="currentColor">
              <path d="M2 4h16l-3 4H5zM5 9h10l3 4H2zM2 14h16l-3 3H5z" opacity="0.9" />
            </svg>
            Pleat Press
          </span>
          <nav aria-label="Studio pages">
            <ul className="flex items-center gap-0.5">
              {SECTIONS.map((name, i) => {
                const active = i === view.at;
                return (
                  <li key={name}>
                    <PleatLink direction={i < view.at ? "back" : "forward"}>
                      <button
                        type="button"
                        aria-current={active ? "page" : undefined}
                        onClick={() => visit(i)}
                        className={cn(
                          "rounded-[var(--radius)] px-2 py-1 text-sm transition-colors min-[400px]:px-2.5",
                          ring,
                          active ? "bg-secondary font-medium text-secondary-foreground" : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {name}
                      </button>
                    </PleatLink>
                  </li>
                );
              })}
            </ul>
          </nav>
        </header>

        <PleatFold
          transitionKey={view.at}
          direction={view.direction}
          duration={700}
          onPull={pull}
          pullArea="surface"
          gripLabel="Drag to fold"
        >
          <div className="h-[316px]">
            {view.at === 0 && <StudioPage onPrints={() => visit(1)} />}
            {view.at === 1 && <PrintsPage />}
            {view.at === 2 && <JournalPage />}
          </div>
        </PleatFold>

        <footer className="flex items-center justify-between gap-3 border-t border-border px-4 py-2 text-xs text-muted-foreground">
          <span>Drag the page up or down, tap to turn</span>
          <button
            type="button"
            aria-pressed={touring}
            onClick={() => setTouring((on) => !on)}
            className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border px-2.5 py-0.5 font-mono transition-colors hover:text-foreground", ring)}
          >
            <span aria-hidden="true" className={cn("size-1.5 rounded-full", touring ? "bg-primary" : "bg-muted-foreground/50")} />
            Tour
          </button>
        </footer>
      </div>
    </PleatFoldProvider>
  );
}

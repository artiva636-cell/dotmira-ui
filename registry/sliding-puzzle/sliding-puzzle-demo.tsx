"use client";
/**
 * Sliding Puzzle Transition — usage example written by Dotmira (Dotmira catalog)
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

import {
  SlidingPuzzle,
  SlidingPuzzleLink,
  SlidingPuzzleProvider,
  useSlidingPuzzle,
  type PuzzleDirection,
} from "@/components/dotmira/sliding-puzzle";
import { cn } from "@/lib/utils";

const SECTIONS = ["Studio", "Tiles", "Visit"] as const;
/** Pause of the tour after the visitor's last move, click or key, ms. */
const IDLE_MS = 4500;
/** The first page turns a little later, so the opening view reads at rest; a bar under the header counts down to it. */
const FIRST_TURN_MS = 5200;
const TURN_MS = 3400;

type View = { at: number; direction: PuzzleDirection };

const ring =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/** Glaze patterns drawn in the current text colour. */
const GLAZES = [
  "radial-gradient(circle at 0 0, currentColor 0 38%, transparent 39%) 0 0 / 22px 22px",
  "repeating-linear-gradient(45deg, currentColor 0 3px, transparent 3px 9px)",
  "conic-gradient(from 90deg, currentColor 0 25%, transparent 0 50%, currentColor 0 75%, transparent 0) 0 0 / 18px 18px",
  "radial-gradient(currentColor 2.5px, transparent 3px) 0 0 / 11px 11px",
  "repeating-radial-gradient(circle at 50% 110%, currentColor 0 2px, transparent 2px 8px)",
  "repeating-linear-gradient(0deg, currentColor 0 2px, transparent 2px 7px), repeating-linear-gradient(90deg, currentColor 0 2px, transparent 2px 7px)",
];

/** A wall of glazed tiles in the theme colours. */
function Mosaic() {
  const tones = ["bg-primary text-primary-foreground/40", "bg-secondary text-foreground/25", "bg-muted text-foreground/30", "bg-foreground text-background/30"];
  return (
    <div aria-hidden="true" className="grid h-full grid-cols-4 grid-rows-4 gap-1.5 rounded-[var(--radius)] border border-border bg-background p-1.5">
      {Array.from({ length: 16 }, (_, i) => (
        <span
          key={i}
          className={cn("relative overflow-hidden rounded-[calc(var(--radius)-4px)]", tones[(i * 7 + Math.floor(i / 4)) % tones.length])}
        >
          {i === 10 ? (
            <span className="grid h-full place-items-center font-mono text-[11px] font-bold text-primary-foreground">15</span>
          ) : (
            <span className="absolute inset-0" style={{ background: GLAZES[(i * 5) % GLAZES.length] }} />
          )}
        </span>
      ))}
    </div>
  );
}

function Watermark({ n }: { n: number }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -bottom-7 right-3 select-none font-mono text-[120px] font-bold leading-none text-foreground/[0.06]"
    >
      {String(n).padStart(2, "0")}
    </span>
  );
}

function StudioPage({ visit }: { visit: (at: number) => void }) {
  return (
    <section aria-labelledby="puzzle-studio" className="relative grid h-full grid-cols-1 gap-6 overflow-hidden bg-background p-6 min-[520px]:grid-cols-[1.2fr_1fr]">
      <div className="relative z-[1] flex flex-col justify-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground">Handmade ceramic tiles</p>
        <h2 id="puzzle-studio" className="mt-2 text-balance text-[30px] font-semibold leading-[1.08] tracking-tight">
          Every piece has its place
        </h2>
        <p className="mt-3 text-pretty text-sm leading-relaxed text-muted-foreground">
          Pressed, glazed and fired in small batches, then laid out on the floor until the pattern fits.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <SlidingPuzzleLink direction="forward">
            <button
              type="button"
              onClick={() => visit(1)}
              className={cn("inline-flex h-9 items-center rounded-[var(--radius)] bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90", ring)}
            >
              Browse tiles
            </button>
          </SlidingPuzzleLink>
          <SlidingPuzzleLink direction="forward">
            <button
              type="button"
              onClick={() => visit(2)}
              className={cn("inline-flex h-9 items-center rounded-[var(--radius)] border border-border px-4 text-sm font-medium transition-colors hover:bg-muted", ring)}
            >
              Book a visit
            </button>
          </SlidingPuzzleLink>
        </div>
      </div>
      <div className="relative hidden min-[520px]:block">
        <Mosaic />
      </div>
      <Watermark n={1} />
    </section>
  );
}

const TILES = [
  { name: "Terrazzo", size: "20 × 20" },
  { name: "Zellige", size: "10 × 10" },
  { name: "Chequer", size: "15 × 15" },
  { name: "Speckle", size: "20 × 20" },
  { name: "Ripple", size: "12 × 24" },
  { name: "Lattice", size: "15 × 15" },
];

function TilesPage() {
  return (
    <section aria-labelledby="puzzle-tiles" className="relative flex h-full flex-col overflow-hidden bg-muted/50 p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="puzzle-tiles" className="text-2xl font-semibold tracking-tight">
          Spring glazes
        </h2>
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">6 patterns</p>
      </div>
      <ul className="mt-4 grid flex-1 grid-cols-3 gap-3">
        {TILES.map((tile, i) => (
          <li key={tile.name} className="flex min-h-0 flex-col overflow-hidden rounded-[var(--radius)] border border-border bg-card text-card-foreground">
            <div
              aria-hidden="true"
              className={cn(
                "min-h-[52px] flex-1",
                i % 3 === 0 ? "bg-primary text-primary-foreground/45" : i % 3 === 1 ? "bg-secondary text-foreground/35" : "bg-foreground text-background/35",
              )}
            >
              <div className="h-full w-full" style={{ background: GLAZES[i] }} />
            </div>
            <div className="flex items-center justify-between gap-1 px-2.5 py-1.5">
              <span className="truncate text-[13px] font-medium">{tile.name}</span>
              <span className="hidden font-mono text-[10px] text-muted-foreground min-[420px]:inline">{tile.size}</span>
            </div>
          </li>
        ))}
      </ul>
      <Watermark n={2} />
    </section>
  );
}

const HOURS = [
  { day: "Mon – Fri", time: "10:00 – 18:00" },
  { day: "Saturday", time: "11:00 – 16:00" },
  { day: "Sunday", time: "Kiln day, closed" },
];

function VisitPage() {
  return (
    <section aria-labelledby="puzzle-visit" className="relative grid h-full grid-cols-1 gap-5 overflow-hidden bg-background p-6 min-[520px]:grid-cols-[1fr_0.9fr]">
      <div className="relative z-[1] flex flex-col justify-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground">The workshop</p>
        <h2 id="puzzle-visit" className="mt-1 text-2xl font-semibold tracking-tight">
          Come and lay a floor
        </h2>
        <dl className="mt-4 divide-y divide-border border-y border-border text-sm">
          {HOURS.map((row) => (
            <div key={row.day} className="flex items-center justify-between gap-3 py-2.5">
              <dt className="font-medium">{row.day}</dt>
              <dd className="font-mono text-xs text-muted-foreground">{row.time}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="relative z-[1] hidden flex-col justify-between rounded-[var(--radius)] bg-primary p-5 text-primary-foreground min-[520px]:flex">
        <span aria-hidden="true" className="absolute inset-0 rounded-[var(--radius)] text-primary-foreground/20" style={{ background: GLAZES[3] }} />
        <p className="relative font-mono text-[11px] uppercase tracking-[0.2em] opacity-80">Saturday class</p>
        <p className="relative text-xl font-semibold leading-snug">Glaze your own tile and take it home fired</p>
        <p className="relative font-mono text-xs opacity-80">6 seats · 3 hours</p>
      </div>
      <Watermark n={3} />
    </section>
  );
}

/**
 * The studio inside the provider: header links copy the page and open the hole near the click, the page itself can be
 * played (drag a tile, tap, the control), and a tour turns the pages on its own while nobody is busy.
 */
function TileStudio() {
  const [view, setView] = React.useState<View>({ at: 0, direction: "forward" });
  const [touring, setTouring] = React.useState(true);
  const { prepare } = useSlidingPuzzle();
  const frameRef = React.useRef<HTMLDivElement>(null);
  const pageRef = React.useRef<HTMLDivElement>(null);
  const barRef = React.useRef<HTMLDivElement>(null);
  const busyUntil = React.useRef(0);
  const stepRef = React.useRef({ at: 0, dir: 1 });

  const go = React.useCallback((at: number, direction: PuzzleDirection) => {
    stepRef.current = { at, dir: direction === "back" ? -1 : 1 };
    setView((v) => (v.at === at ? v : { at, direction }));
  }, []);

  // Only the visitor's own input pauses the tour (not events a host page may dispatch to wake hover effects)
  const touch = React.useCallback((event?: { nativeEvent?: Event }) => {
    if (event?.nativeEvent && !event.nativeEvent.isTrusted) return;
    busyUntil.current = Date.now() + IDLE_MS;
  }, []);

  // Tour: Studio → Tiles → Visit → Tiles → Studio …; the hole opens in a different tile each time.
  // Quiet off screen, in a hidden tab and while the visitor acts.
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
      const step = stepRef.current;
      if (step.at + step.dir < 0 || step.at + step.dir >= SECTIONS.length) step.dir = -step.dir;
      const direction: PuzzleDirection = step.dir > 0 ? "forward" : "back";
      const box = pageRef.current?.getBoundingClientRect();
      if (box) prepare(direction, { x: box.left + box.width * (0.1 + 0.8 * Math.random()), y: box.top + box.height * (0.1 + 0.8 * Math.random()) });
      go(step.at + step.dir, direction);
    };
    // The countdown bar fills towards the next turn and empties while the visitor is busy
    let span = FIRST_TURN_MS;
    let nextAt = performance.now() + span;
    let shown = -1;
    let raf = 0;
    const show = (k: number) => {
      const bar = barRef.current;
      const v = Math.round(k * 400) / 400;
      if (!bar || v === shown) return;
      shown = v;
      bar.style.transform = `scaleX(${v})`;
    };
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (!onScreen || document.hidden) return;
      const wait = busyUntil.current - Date.now();
      if (wait > 0) {
        span = wait + TURN_MS;
        nextAt = t + span;
        show(0);
        return;
      }
      if (t >= nextAt) {
        turn();
        span = TURN_MS;
        nextAt = t + span;
      }
      show(1 - (nextAt - t) / span);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
      show(0);
    };
  }, [touring, go, prepare]);

  const turnBy = (direction: PuzzleDirection) => {
    touch();
    const n = SECTIONS.length;
    go((view.at + (direction === "forward" ? 1 : n - 1)) % n, direction);
  };

  const visit = (at: number) => {
    touch();
    go(at, at < view.at ? "back" : "forward");
  };

  return (
    <div className="flex min-h-full w-full items-center justify-center">
      <div
        ref={frameRef}
        onPointerDownCapture={touch}
        onPointerMoveCapture={touch}
        onKeyDownCapture={touch}
        className="w-full max-w-[900px] overflow-hidden rounded-[calc(var(--radius)+6px)] border border-border bg-background font-sans text-foreground shadow-sm"
      >
        <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <span className="flex shrink-0 items-center gap-2 whitespace-nowrap text-sm font-semibold tracking-tight">
            <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5 text-primary" fill="currentColor">
              <rect x="2" y="2" width="7" height="7" rx="1.5" />
              <rect x="11" y="2" width="7" height="7" rx="1.5" opacity="0.55" />
              <rect x="2" y="11" width="7" height="7" rx="1.5" opacity="0.55" />
            </svg>
            Tessera Works
          </span>
          <nav aria-label="Studio pages">
            <ul className="flex items-center gap-0.5">
              {SECTIONS.map((name, i) => {
                const active = i === view.at;
                return (
                  <li key={name}>
                    <SlidingPuzzleLink direction={i < view.at ? "back" : "forward"}>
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
                    </SlidingPuzzleLink>
                  </li>
                );
              })}
            </ul>
          </nav>
        </header>
        <div aria-hidden="true" className="h-[3px] w-full bg-muted">
          <div ref={barRef} className="h-full w-full origin-left bg-primary/70" style={{ transform: "scaleX(0)" }} />
        </div>

        <SlidingPuzzle transitionKey={view.at} direction={view.direction} onTurn={turnBy}>
          <div ref={pageRef} className="h-[440px]">
            {view.at === 0 && <StudioPage visit={visit} />}
            {view.at === 1 && <TilesPage />}
            {view.at === 2 && <VisitPage />}
          </div>
        </SlidingPuzzle>

        <footer className="flex items-center justify-between gap-3 border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
          <span>Drag a tile sideways or tap the page to shuffle</span>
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
    </div>
  );
}

/**
 * A three-page tile studio. Its pages change as a sliding puzzle: the old page is cut into tiles that shuffle with
 * real moves, then the new page's tiles slide home with the same moves reversed.
 */
export default function SlidingPuzzleDemo() {
  return (
    <SlidingPuzzleProvider>
      <TileStudio />
    </SlidingPuzzleProvider>
  );
}

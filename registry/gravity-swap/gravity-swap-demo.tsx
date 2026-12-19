"use client";
/**
 * Gravity Swap Transition — usage example written by Dotmira (Dotmira catalog)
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
  GravitySwap,
  GravitySwapLink,
  GravitySwapProvider,
  useGravitySwap,
  type GravityDirection,
} from "@/components/dotmira/gravity-swap";
import { cn } from "@/lib/utils";

const PAGES = ["Gym", "Routes", "Visit"] as const;
/** The first automatic change: late enough for the opening page to be read at rest. */
const FIRST_MS = 3000;
/** Then one change every … ms. */
const EVERY_MS = 3600;
/** After the visitor's own pointer or key input the autoplay waits this long. */
const IDLE_MS = 4500;

const focusRing = "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60";

/** Climbing holds on the wall: position (% of the panel), size (px), outline and tone. */
const HOLDS = [
  { left: 14, top: 12, w: 46, h: 34, r: "48% 52% 40% 60% / 55% 45% 55% 45%", tone: "bg-primary" },
  { left: 58, top: 8, w: 30, h: 30, r: "50%", tone: "bg-foreground" },
  { left: 36, top: 30, w: 62, h: 26, r: "999px", tone: "bg-primary/70" },
  { left: 72, top: 36, w: 38, h: 44, r: "40% 60% 55% 45% / 50% 40% 60% 50%", tone: "bg-muted-foreground" },
  { left: 10, top: 50, w: 34, h: 34, r: "30% 70% 50% 50%", tone: "bg-foreground" },
  { left: 46, top: 58, w: 44, h: 32, r: "60% 40% 45% 55% / 45% 55% 45% 55%", tone: "bg-primary" },
  { left: 24, top: 76, w: 54, h: 22, r: "999px", tone: "bg-muted-foreground" },
  { left: 70, top: 72, w: 32, h: 36, r: "50% 50% 40% 60%", tone: "bg-primary/70" },
];

/** A plywood climbing wall: the board and its bolt holes stay, the holds are blocks and fall. */
function Wall() {
  return (
    <figure className="relative m-0 h-full min-h-0 overflow-hidden rounded-xl border border-border bg-muted">
      <span
        aria-hidden="true"
        className="absolute inset-0 text-foreground/15"
        style={{ backgroundImage: "radial-gradient(currentColor 1.6px, transparent 2px)", backgroundSize: "26px 26px" }}
      />
      {HOLDS.map((hold) => (
        <span
          key={`${hold.left}-${hold.top}`}
          data-gravity=""
          aria-hidden="true"
          className={cn("absolute shadow-[inset_0_-4px_0_rgba(0,0,0,0.18)]", hold.tone)}
          style={{ left: `${hold.left}%`, top: `${hold.top}%`, width: hold.w, height: hold.h, borderRadius: hold.r }}
        />
      ))}
      <figcaption
        data-gravity="1.5"
        className="absolute bottom-3 right-3 rounded-md border border-border bg-background px-2.5 py-1 font-mono text-[11px] font-medium text-foreground shadow-sm"
      >
        V4 · Leaning Tower
      </figcaption>
    </figure>
  );
}

const STATS = [
  { value: "212", label: "problems" },
  { value: "4.5 m", label: "wall" },
  { value: "40°", label: "overhang" },
];

function GymPage({ open }: { open: (at: number) => void }) {
  return (
    <section aria-labelledby="gs-gym-title" className="flex h-full gap-7 bg-background px-7 py-6">
      <div className="flex min-w-0 flex-1 flex-col justify-center">
        <p data-gravity="" className="w-fit text-xs font-semibold uppercase tracking-widest text-primary">
          Bouldering gym · open late
        </p>
        <h2 id="gs-gym-title" data-gravity="2" className="mt-2 w-fit text-balance text-4xl font-bold leading-none tracking-tight">
          Gravity is the only rule
        </h2>
        <p data-gravity="" className="mt-4 max-w-sm text-pretty text-sm leading-6 text-muted-foreground">
          Two hundred problems on a forty-degree wall, reset every Monday. Fall as often as you like: the mats are thick.
        </p>
        <div data-gravity="" className="mt-5 flex w-fit gap-2 rounded-lg">
          <GravitySwapLink direction="forward">
            <button
              type="button"
              onClick={() => open(1)}
              className={cn("rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90", focusRing)}
            >
              See routes
            </button>
          </GravitySwapLink>
          <GravitySwapLink direction="forward">
            <button
              type="button"
              onClick={() => open(2)}
              className={cn("rounded-md bg-secondary px-4 py-2 text-sm font-semibold text-secondary-foreground hover:bg-secondary/80", focusRing)}
            >
              Day pass
            </button>
          </GravitySwapLink>
        </div>
        <ul className="mt-6 flex gap-2" aria-label="The wall in numbers">
          {STATS.map((stat) => (
            <li key={stat.label} data-gravity="" className="rounded-lg border border-border bg-card px-3 py-2 text-card-foreground">
              <strong className="block text-lg font-semibold leading-none">{stat.value}</strong>
              <span className="mt-1 block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{stat.label}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="hidden w-[44%] shrink-0 sm:block">
        <Wall />
      </div>
    </section>
  );
}

const ROUTES = [
  { grade: "V1", name: "Soft Landing", tone: "bg-secondary text-secondary-foreground", moves: 6 },
  { grade: "V3", name: "Apple Drop", tone: "bg-muted text-foreground", moves: 9 },
  { grade: "V4", name: "Leaning Tower", tone: "bg-primary/70 text-primary-foreground", moves: 11 },
  { grade: "V5", name: "Free Fall", tone: "bg-primary text-primary-foreground", moves: 8 },
  { grade: "V6", name: "Terminal Speed", tone: "bg-foreground/80 text-background", moves: 14 },
  { grade: "V8", name: "Escape Velocity", tone: "bg-foreground text-background", moves: 12 },
];

function RoutesPage() {
  return (
    <section aria-labelledby="gs-routes-title" className="flex h-full flex-col gap-5 bg-secondary/40 px-7 pb-16 pt-6">
      <header data-gravity="2" className="flex flex-wrap items-end justify-between gap-x-4">
        <h2 id="gs-routes-title" className="text-2xl font-bold tracking-tight">
          This week on the wall
        </h2>
        <span className="text-xs font-semibold uppercase tracking-widest text-primary">Reset Monday</span>
      </header>
      <ol className="grid min-h-0 flex-1 grid-cols-2 grid-rows-3 gap-3 sm:grid-cols-3 sm:grid-rows-2">
        {ROUTES.map((route) => (
          <li
            key={route.name}
            data-gravity=""
            className="flex min-h-0 flex-col justify-between rounded-xl border border-border bg-card p-3 text-card-foreground shadow-sm"
          >
            <span className={cn("grid size-10 place-items-center rounded-full text-sm font-bold", route.tone)}>{route.grade}</span>
            <span className="min-w-0">
              <span className="block truncate text-[15px] font-semibold">{route.name}</span>
              <span className="text-xs text-muted-foreground">{route.moves} moves</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

const HOURS = [
  ["Mon – Fri", "07:00 – 23:00"],
  ["Saturday", "09:00 – 22:00"],
  ["Sunday", "09:00 – 20:00"],
] as const;

function VisitPage() {
  return (
    <section aria-labelledby="gs-visit-title" className="flex h-full gap-7 bg-background px-7 py-6">
      <div className="flex min-w-0 flex-1 flex-col justify-center">
        <p data-gravity="" className="w-fit text-xs font-semibold uppercase tracking-widest text-primary">
          First time here
        </p>
        <h2 id="gs-visit-title" data-gravity="2" className="mt-2 w-fit text-3xl font-bold tracking-tight">
          Come and fall off
        </h2>
        <table data-gravity="" className="mt-5 w-full max-w-sm border-collapse text-sm">
          <caption className="sr-only">Opening hours</caption>
          <tbody>
            {HOURS.map(([day, time]) => (
              <tr key={day} className="border-b border-border last:border-0">
                <th scope="row" className="py-2 text-left font-medium">
                  {day}
                </th>
                <td className="py-2 text-right tabular-nums text-muted-foreground">{time}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="hidden w-[40%] shrink-0 flex-col justify-center gap-3 sm:flex">
        <article data-gravity="3" className="rounded-xl bg-primary p-5 text-primary-foreground shadow-md">
          <h3 className="text-xs font-semibold uppercase tracking-widest opacity-80">Day pass</h3>
          <p className="mt-3 text-xl font-semibold leading-snug">Shoes, chalk and a short intro on the mats</p>
          <p className="mt-3 text-xs opacity-80">No booking · any day</p>
        </article>
        <ul className="flex gap-2" aria-label="On site">
          {["Kids' corner", "Café", "Lockers"].map((item) => (
            <li key={item} data-gravity="" className="rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-card-foreground">
              {item}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

type View = { at: number; direction: GravityDirection };
type Countdown = { id: number; ms: number } | null;

/**
 * The gym inside the provider. Header links snapshot the page before it changes; the page itself can be played
 * (grab a block, tap, the round button), and autoplay walks Gym → Routes → Visit → Routes → … while nobody is busy.
 */
function ClimbingGym() {
  const [view, setView] = React.useState<View>({ at: 0, direction: "forward" });
  const [autoplay, setAutoplay] = React.useState(true);
  const [countdown, setCountdown] = React.useState<Countdown>(null);
  const gravity = useGravitySwap();
  const shellRef = React.useRef<HTMLDivElement>(null);
  const pageRef = React.useRef<HTMLDivElement>(null);
  const walk = React.useRef({ at: 0, step: 1 });
  const clock = React.useRef<{ next: number; resume: number; paused: boolean; start: ((ms: number) => void) | null }>({
    next: 0,
    resume: 0,
    paused: false,
    start: null,
  });

  const show = React.useCallback((at: number, direction: GravityDirection) => {
    walk.current = { at, step: direction === "back" ? -1 : 1 };
    setView((current) => (current.at === at ? current : { at, direction }));
  }, []);

  // Autoplay on timers; a countdown bar under the header fills towards the next change. Waits off screen and in a
  // hidden tab; going back (Visit → Routes → Gym) turns gravity upside down; a random block is knocked first.
  React.useEffect(() => {
    if (!autoplay) {
      setCountdown(null);
      return;
    }
    const c = clock.current;
    let onScreen = true;
    const shell = shellRef.current;
    const watcher =
      typeof IntersectionObserver === "function" && shell
        ? new IntersectionObserver((entries) => {
            onScreen = entries.some((entry) => entry.isIntersecting);
          })
        : null;
    if (watcher && shell) watcher.observe(shell);
    const start = (ms: number) => {
      window.clearTimeout(c.next);
      c.paused = false;
      c.next = window.setTimeout(advance, ms);
      setCountdown({ id: performance.now(), ms });
    };
    const advance = () => {
      if (!onScreen || document.visibilityState === "hidden") {
        c.next = window.setTimeout(advance, 700);
        return;
      }
      const w = walk.current;
      if (w.at + w.step < 0 || w.at + w.step >= PAGES.length) w.step = -w.step;
      const direction: GravityDirection = w.step > 0 ? "forward" : "back";
      const page = pageRef.current?.getBoundingClientRect();
      if (page) {
        gravity.prepare(direction, {
          x: page.left + page.width * (0.1 + 0.8 * Math.random()),
          y: page.top + page.height * (0.15 + 0.7 * Math.random()),
        });
      }
      show(w.at + w.step, direction);
      start(EVERY_MS);
    };
    c.start = start;
    start(FIRST_MS);
    return () => {
      window.clearTimeout(c.next);
      window.clearTimeout(c.resume);
      c.start = null;
      watcher?.disconnect();
    };
  }, [autoplay, gravity, show]);

  // The visitor's own input (not events a host page may dispatch) pauses autoplay; it resumes after a quiet spell
  const hold = (ev: React.SyntheticEvent) => {
    if (!ev.nativeEvent.isTrusted) return;
    const c = clock.current;
    if (!c.start) return;
    window.clearTimeout(c.next);
    window.clearTimeout(c.resume);
    c.resume = window.setTimeout(() => c.start?.(EVERY_MS), IDLE_MS);
    if (!c.paused) {
      c.paused = true;
      setCountdown(null);
    }
  };

  const turnBy = (direction: GravityDirection) => {
    const last = PAGES.length - 1;
    const at = direction === "forward" ? (view.at === last ? 0 : view.at + 1) : view.at === 0 ? last : view.at - 1;
    show(at, direction);
  };

  const open = (at: number) => show(at, at < view.at ? "back" : "forward");

  return (
    <div className="flex min-h-full w-full items-center justify-center">
      <div
        ref={shellRef}
        onPointerDownCapture={hold}
        onPointerMoveCapture={hold}
        onKeyDownCapture={hold}
        className="w-full max-w-[900px] overflow-hidden rounded-2xl border border-border bg-background text-foreground shadow-sm"
      >
        <style>{"@keyframes gs-demo-fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}"}</style>
        <div className="flex items-center gap-3 px-5 py-3">
          <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5 shrink-0 text-primary" fill="currentColor">
            <path d="M3 17 9.5 4l3 6 1.8-2.6L18 17Z" />
          </svg>
          <span className="mr-auto text-sm font-bold tracking-tight">Overhang</span>
          <nav aria-label="Gym pages" className="flex rounded-full border border-border p-0.5">
            {PAGES.map((name, i) => (
              <GravitySwapLink key={name} direction={i < view.at ? "back" : "forward"}>
                <button
                  type="button"
                  aria-current={i === view.at ? "page" : undefined}
                  onClick={() => open(i)}
                  className={cn(
                    "rounded-full px-3 py-1 text-[13px] font-medium",
                    focusRing,
                    i === view.at ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {name}
                </button>
              </GravitySwapLink>
            ))}
          </nav>
        </div>
        <div aria-hidden="true" className="h-0.5 bg-border">
          {countdown ? (
            <div
              key={countdown.id}
              className="h-full origin-left bg-primary"
              style={{ animation: `gs-demo-fill ${countdown.ms}ms linear both` }}
            />
          ) : null}
        </div>

        <GravitySwap
          transitionKey={view.at}
          direction={view.direction}
          onTurn={turnBy}
          controlClassName="left-7 translate-x-0"
        >
          <div ref={pageRef} className="h-[440px]">
            {view.at === 0 ? <GymPage open={open} /> : view.at === 1 ? <RoutesPage /> : <VisitPage />}
          </div>
        </GravitySwap>

        <div className="flex items-center gap-3 border-t border-border px-5 py-2.5 text-xs text-muted-foreground">
          <p className="mr-auto">Grab a block and pull it down or up, or tap the page</p>
          <button
            type="button"
            aria-pressed={autoplay}
            onClick={() => setAutoplay((on) => !on)}
            className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 font-medium hover:bg-muted hover:text-foreground", focusRing)}
          >
            <span aria-hidden="true" className={cn("size-2 rounded-full border border-current", autoplay && "border-primary bg-primary")} />
            Autoplay
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * A three-page bouldering gym. Its pages change by gravity: the blocks of the old page drop out of the frame, the
 * blocks of the new one fall in, bounce and settle; going back reverses gravity.
 */
export default function GravitySwapDemo() {
  return (
    <GravitySwapProvider>
      <ClimbingGym />
    </GravitySwapProvider>
  );
}

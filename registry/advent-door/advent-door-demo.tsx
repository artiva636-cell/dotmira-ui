"use client";
/**
 * Advent Door Transition — usage example written by Dotmira (Dotmira catalog)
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
  AdventDoor,
  AdventDoorLink,
  AdventDoorProvider,
  useAdventDoor,
  type DoorDirection,
} from "@/components/dotmira/advent-door";
import { cn } from "@/lib/utils";

/** The first automatic change: soon, so the first door opens while the visitor is still looking. */
const FIRST_MS = 1100;
/** Then one change every … ms (a change takes about 1.6 s). */
const EVERY_MS = 3600;
/** After the visitor's own pointer or key input the autoplay waits this long. */
const IDLE_MS = 4500;

const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const DAYS = [
  { item: "Beeswax candles", maker: "Ida Marsh", stall: 3, note: "Rolled from sheets of comb in the corner by the stove, still warm when you buy them." },
  { item: "Linen tea towels", maker: "Two Looms", stall: 9, note: "Woven on a pair of old floor looms, washed twice so they are soft from the first day." },
  { item: "Rye crackers", maker: "Bakehouse Nine", stall: 14, note: "Thin, dark and seeded, baked each morning and sold by weight in paper bags." },
  { item: "Wool mittens", maker: "Fern & Ash", stall: 6, note: "Knitted in pairs that never quite match, with a thumb gusset that actually fits." },
  { item: "Plum jam", maker: "Orchard Row", stall: 11, note: "From the last plums of the year, cooked slowly with nothing but sugar and a lemon." },
  { item: "Letterpress cards", maker: "Slow Type", stall: 2, note: "Set by hand from wooden type and printed on a press older than the depot itself." },
  { item: "Hand-thrown mugs", maker: "Ines Vale", stall: 12, note: "Each one thrown, trimmed and glazed here; the handle is pulled, never moulded." },
  { item: "Birch spoons", maker: "Greenwood", stall: 5, note: "Carved green with an axe and a knife, then left to dry slowly by the window." },
  { item: "Spiced nuts", maker: "Copper Pan", stall: 16, note: "Roasted in a copper pan in front of you, with cinnamon, salt and a little heat." },
  { item: "Paper stars", maker: "Fold Club", stall: 8, note: "Folded from old maps and sheet music, flat-packed so they survive the trip home." },
  { item: "Felt slippers", maker: "Hearth", stall: 10, note: "Wet-felted from a single piece of wool, with leather soles stitched on by hand." },
  { item: "Mulled cider", maker: "The Tram Bar", stall: 1, note: "Hot, cloudy and not too sweet, served in the mug you bought on day seven." },
] as const;

const TODAY = 7;

type Key = "calendar" | "visit" | `day-${number}`;
type View = { key: Key; direction: DoorDirection };

const dayKey = (n: number): Key => `day-${n}`;
const dayOf = (key: Key) => (key.startsWith("day-") ? Number(key.slice(4)) : 0);
const dayLabel = (n: number) => `Day ${n} · ${DAYS[n - 1]?.item ?? ""}`;
const nameOf = (key: Key) => (key === "calendar" ? "Calendar" : key === "visit" ? "Visit" : dayLabel(dayOf(key)));

/** Tile looks: the day of today is solid, the others alternate between card, secondary and muted. */
const TONES = ["bg-card text-card-foreground", "bg-secondary text-secondary-foreground", "bg-muted text-foreground"] as const;

function CalendarPage({ open, opened }: { open: (day: number) => void; opened: ReadonlySet<number> }) {
  return (
    <section aria-labelledby="ad-cal-title" className="flex h-full flex-col gap-5 px-6 pb-16 pt-5 sm:flex-row sm:items-center sm:gap-7 sm:pb-5">
      <div className="min-w-0 sm:w-[34%]">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Winter market · Dec 1–12</p>
        <h2 id="ad-cal-title" className="mt-2 text-balance text-3xl font-bold leading-[1.05] tracking-tight sm:text-4xl">
          Twelve small doors
        </h2>
        <p className="mt-3 max-w-xs text-pretty text-sm leading-6 text-muted-foreground">
          Behind each one, a maker from the old tram depot. Open today&apos;s, or any other.
        </p>
        <p className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <span aria-hidden="true" className="size-2.5 rounded-sm bg-primary" />
          Today is day {TODAY}
        </p>
      </div>
      <ol aria-label="Doors of the calendar" className="grid min-h-0 flex-1 grid-cols-4 grid-rows-3 gap-2.5 sm:h-full">
        {DAYS.map((day, i) => {
          const n = i + 1;
          const today = n === TODAY;
          return (
            <li key={day.item} className="min-h-0">
              <AdventDoorLink label={dayLabel(n)}>
                <button
                  type="button"
                  data-tile={n}
                  onClick={() => open(n)}
                  aria-label={`Day ${n}: ${day.item}`}
                  className={cn(
                    "relative flex h-full min-h-[74px] w-full select-none flex-col justify-between overflow-hidden rounded-lg border border-border p-2.5 text-left transition-colors",
                    today ? "border-transparent bg-primary text-primary-foreground" : TONES[i % TONES.length],
                    !today && "hover:border-foreground/30",
                    focusRing,
                  )}
                >
                  <span className="font-mono text-2xl font-bold leading-none tabular-nums">{String(n).padStart(2, "0")}</span>
                  <span className={cn("line-clamp-2 break-words text-[11px] font-medium leading-tight", today ? "opacity-80" : "text-muted-foreground")}>
                    {day.item}
                  </span>
                  {opened.has(n) ? (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-1 rounded-[5px] border border-dashed border-current opacity-35"
                    />
                  ) : null}
                </button>
              </AdventDoorLink>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function DayPage({ day, back, next }: { day: number; back: () => void; next: () => void }) {
  const data = DAYS[day - 1] ?? DAYS[0];
  const following = (day % DAYS.length) + 1;
  return (
    <section aria-labelledby="ad-day-title" className="flex h-full flex-col gap-6 bg-secondary/50 px-6 pb-16 pt-6 sm:flex-row sm:items-center sm:gap-8">
      <div
        aria-hidden="true"
        className="relative grid aspect-[4/5] w-28 shrink-0 place-items-center overflow-hidden rounded-xl bg-primary text-primary-foreground shadow-sm sm:w-[30%]"
      >
        <span
          className="absolute inset-0 opacity-15"
          style={{ backgroundImage: "radial-gradient(currentColor 1.4px, transparent 1.8px)", backgroundSize: "16px 16px" }}
        />
        <span className="relative font-mono text-6xl font-bold tabular-nums sm:text-8xl">{String(day).padStart(2, "0")}</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Day {day} · Hall B, stall {data.stall}
        </p>
        <h2 id="ad-day-title" className="mt-2 text-balance text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
          {data.item}
        </h2>
        <p className="mt-1 text-sm font-medium">by {data.maker}</p>
        <p className="mt-4 max-w-md text-pretty text-sm leading-6 text-muted-foreground">{data.note}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <AdventDoorLink direction="back" label="Calendar">
            <button
              type="button"
              onClick={back}
              className={cn("rounded-md border border-border bg-background px-3.5 py-2 text-sm font-medium hover:bg-muted", focusRing)}
            >
              Back to the calendar
            </button>
          </AdventDoorLink>
          <AdventDoorLink label={dayLabel(following)}>
            <button
              type="button"
              onClick={next}
              className={cn("rounded-md bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90", focusRing)}
            >
              Next door
            </button>
          </AdventDoorLink>
        </div>
      </div>
    </section>
  );
}

const HOURS = [
  ["Mon – Thu", "12:00 – 20:00"],
  ["Fri – Sat", "11:00 – 22:00"],
  ["Sunday", "11:00 – 18:00"],
] as const;

function VisitPage({ back }: { back: () => void }) {
  return (
    <section aria-labelledby="ad-visit-title" className="flex h-full flex-col justify-center gap-6 px-6 py-6 sm:flex-row sm:items-center sm:gap-8">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Old tram depot · Hall B</p>
        <h2 id="ad-visit-title" className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
          Come in from the cold
        </h2>
        <p className="mt-3 max-w-sm text-pretty text-sm leading-6 text-muted-foreground">
          Sixteen stalls under one roof, a stove in the middle and benches by the tracks. Bring a bag; most stalls take cards.
        </p>
        <AdventDoorLink direction="back" label="Calendar">
          <button
            type="button"
            onClick={back}
            className={cn("mt-5 rounded-md bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90", focusRing)}
          >
            See the calendar
          </button>
        </AdventDoorLink>
      </div>
      <table className="w-full max-w-xs border-collapse self-center text-sm sm:w-[40%]">
        <caption className="mb-2 text-left text-xs font-semibold uppercase tracking-widest text-muted-foreground">Opening hours</caption>
        <tbody>
          {HOURS.map(([days, time]) => (
            <tr key={days} className="border-b border-border last:border-0">
              <th scope="row" className="py-2.5 text-left font-medium">
                {days}
              </th>
              <td className="py-2.5 text-right tabular-nums text-muted-foreground">{time}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

type Due = { at: number; span: number } | null;

/**
 * A small scheduler for the autoplay: one slow interval checks whether the next step is due. The visitor's own input
 * (not events a host page may dispatch) pushes it back by a quiet spell; off screen and in a hidden tab it waits.
 * Returns the step that is due (for the countdown bar) and the handler that pushes it back.
 */
function useTour(enabled: boolean, step: () => void, frameRef: React.RefObject<HTMLElement | null>) {
  const [due, setDue] = React.useState<Due>(null);
  const plan = React.useRef({ at: 0, quiet: false, live: false });
  const latestStep = React.useRef(step);
  latestStep.current = step;

  React.useEffect(() => {
    const p = plan.current;
    if (!enabled) {
      p.live = false;
      setDue(null);
      return;
    }
    let seen = true;
    const el = frameRef.current;
    const io =
      typeof IntersectionObserver === "function" && el
        ? new IntersectionObserver((entries) => {
            seen = entries.some((entry) => entry.isIntersecting);
          })
        : null;
    if (io && el) io.observe(el);
    const schedule = (span: number) => {
      p.at = performance.now() + span;
      p.quiet = false;
      setDue({ at: p.at, span });
    };
    p.live = true;
    schedule(FIRST_MS);
    const id = window.setInterval(() => {
      if (performance.now() < p.at || !seen || document.visibilityState === "hidden") return;
      if (p.quiet) {
        // The visitor stopped: a short countdown, then the tour goes on
        schedule(1600);
        return;
      }
      latestStep.current();
      schedule(EVERY_MS);
    }, 100);
    return () => {
      p.live = false;
      window.clearInterval(id);
      io?.disconnect();
    };
  }, [enabled, frameRef]);

  const pushBack = React.useCallback((ev: React.SyntheticEvent) => {
    const p = plan.current;
    if (!ev.nativeEvent.isTrusted || !p.live) return;
    p.at = performance.now() + IDLE_MS;
    if (!p.quiet) {
      p.quiet = true;
      setDue(null);
    }
  }, []);

  return { due, pushBack };
}

/**
 * The market inside the provider. Every tile, nav link and button is a door; autoplay opens a tile, closes it again,
 * visits the hall now and then — while nobody is busy with the page.
 */
function Market() {
  const [view, setView] = React.useState<View>({ key: "calendar", direction: "forward" });
  const [opened, setOpened] = React.useState<ReadonlySet<number>>(() => new Set());
  const [autoplay, setAutoplay] = React.useState(true);
  const door = useAdventDoor();
  const frameRef = React.useRef<HTMLDivElement>(null);
  const viewRef = React.useRef(view);
  viewRef.current = view;
  const visits = React.useRef({ count: 0, lastDay: TODAY });

  const go = React.useCallback((key: Key, direction: DoorDirection) => {
    const day = dayOf(key);
    if (day) setOpened((set) => (set.has(day) ? set : new Set(set).add(day)));
    setView((current) => (current.key === key ? current : { key, direction }));
  }, []);

  const randomDay = () => {
    const last = visits.current.lastDay;
    let n = last;
    while (n === last) n = 1 + Math.floor(Math.random() * DAYS.length);
    visits.current.lastDay = n;
    return n;
  };

  // One step of the tour: from a page back to the calendar (its door closes), from the calendar into a tile —
  // or, every third time, into the hall through the nav link
  const tourStep = () => {
    const root = frameRef.current;
    if (viewRef.current.key !== "calendar") {
      door.prepare({ direction: "back" });
      go("calendar", "back");
      return;
    }
    visits.current.count += 1;
    if (visits.current.count % 3 === 0) {
      door.prepare({ from: root?.querySelector<HTMLElement>('[data-nav="visit"]') ?? undefined, label: "Visit" });
      go("visit", "forward");
      return;
    }
    const n = randomDay();
    door.prepare({ from: root?.querySelector<HTMLElement>(`[data-tile="${n}"]`) ?? undefined, label: dayLabel(n) });
    go(dayKey(n), "forward");
  };

  const { due, pushBack } = useTour(autoplay, tourStep, frameRef);

  const turn = (direction: DoorDirection) => {
    const current = view.key;
    if (direction === "back") {
      if (current !== "calendar") go("calendar", "back");
      return;
    }
    const day = dayOf(current);
    go(dayKey(day ? (day % DAYS.length) + 1 : randomDay()), "forward");
  };

  const day = dayOf(view.key);
  const onCalendar = view.key === "calendar";

  return (
    <div className="flex min-h-full w-full items-center justify-center p-3 sm:p-6">
      <div
        ref={frameRef}
        onPointerDownCapture={pushBack}
        onPointerMoveCapture={pushBack}
        onKeyDownCapture={pushBack}
        className="w-full max-w-[900px] overflow-hidden rounded-2xl border border-border bg-background text-foreground shadow-sm"
      >
        <style>{"@keyframes ad-demo-fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}"}</style>
        <AdventDoor
          transitionKey={view.key}
          direction={view.direction}
          labelFor={(key) => nameOf(key as Key)}
          onTurn={turn}
          controlClassName="left-5 right-auto"
          className="bg-background"
        >
          <header className="flex items-center gap-3 border-b border-border px-5 py-3">
            <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5 shrink-0 text-primary" fill="none" stroke="currentColor" strokeWidth="1.6">
              <rect x="3" y="2.5" width="14" height="15" rx="1.5" strokeDasharray="2.6 1.8" />
              <path d="M3 2.5 11 5v14.5" strokeLinejoin="round" fill="currentColor" fillOpacity="0.3" />
            </svg>
            <span className="mr-auto text-sm font-bold tracking-tight">Depot Market</span>
            <nav aria-label="Market pages" className="flex gap-1">
              <AdventDoorLink direction={onCalendar ? undefined : "back"} label="Calendar">
                <button
                  type="button"
                  aria-current={onCalendar ? "page" : undefined}
                  onClick={() => go("calendar", "back")}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-[13px] font-medium",
                    focusRing,
                    onCalendar ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  Calendar
                </button>
              </AdventDoorLink>
              <AdventDoorLink label="Visit">
                <button
                  type="button"
                  data-nav="visit"
                  aria-current={view.key === "visit" ? "page" : undefined}
                  onClick={() => go("visit", "forward")}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-[13px] font-medium",
                    focusRing,
                    view.key === "visit" ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  Visit
                </button>
              </AdventDoorLink>
            </nav>
          </header>
          <div className="sm:h-[400px]">
            {onCalendar ? (
              <CalendarPage open={(n) => go(dayKey(n), "forward")} opened={opened} />
            ) : day ? (
              <DayPage
                day={day}
                back={() => go("calendar", "back")}
                next={() => go(dayKey((day % DAYS.length) + 1), "forward")}
              />
            ) : (
              <VisitPage back={() => go("calendar", "back")} />
            )}
          </div>
        </AdventDoor>

        <div aria-hidden="true" className="h-0.5 bg-border">
          {due ? (
            <div
              key={due.at}
              className="h-full origin-left bg-primary motion-reduce:hidden"
              style={{ animation: `ad-demo-fill ${due.span}ms linear both` }}
            />
          ) : null}
        </div>
        <div className="flex items-center gap-3 px-5 py-2.5 text-xs text-muted-foreground">
          <p className="mr-auto">Hover a door to peek, drag it sideways to open, or click an empty spot</p>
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
 * A winter market with an advent calendar of twelve doors. Every page change cuts a door around the link that was
 * clicked, swings it open and lets the next page grow out of the dark opening; going back closes the door again.
 */
export default function AdventDoorDemo() {
  return (
    <AdventDoorProvider>
      <Market />
    </AdventDoorProvider>
  );
}

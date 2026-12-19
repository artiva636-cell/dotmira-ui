"use client";
/**
 * Sitemap Reroot Transition — usage example written by Dotmira (Dotmira catalog)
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

import { SitemapReroot, SitemapRerootLink, SitemapRerootProvider, type SitemapRoute } from "@/components/dotmira/sitemap-reroot";
import { cn } from "@/lib/utils";

/** The site of a small sailing school: eleven pages, three levels. */
const ROUTES: SitemapRoute[] = [
  { path: "/", label: "Home" },
  { path: "/courses", label: "Courses" },
  { path: "/courses/dinghy", label: "Dinghy" },
  { path: "/courses/keelboat", label: "Keelboat" },
  { path: "/fleet", label: "Fleet" },
  { path: "/journal", label: "Journal" },
  { path: "/journal/first-capsize", label: "First capsize" },
  { path: "/journal/reading-tides", label: "Reading tides" },
  { path: "/club", label: "Club" },
  { path: "/club/crew", label: "Crew" },
  { path: "/club/visit", label: "Visit" },
];

type Page = {
  kicker: string;
  title: string;
  text: string;
  facts: readonly (readonly [string, string])[];
  links: readonly string[];
  art: "compass" | "sail" | "hull" | "waves" | "flag";
  tint: string;
};

const PAGES: Record<string, Page> = {
  "/": {
    kicker: "Northwind sailing school",
    title: "Learn the wind, then the boat",
    text: "Small groups, patient skippers and a sheltered bay. Most people sail on their own by the third weekend.",
    facts: [["Season", "Apr – Oct"], ["Boats", "14"], ["Instructors", "9"]],
    links: ["/courses", "/fleet", "/journal"],
    art: "compass",
    tint: "bg-background",
  },
  "/courses": {
    kicker: "Courses",
    title: "Two ways onto the water",
    text: "Start in a dinghy to feel every gust, or go straight to a keelboat and learn to sail with a crew.",
    facts: [["Group", "4 people"], ["Weekends", "3"], ["Theory", "Evenings"]],
    links: ["/courses/dinghy", "/courses/keelboat"],
    art: "sail",
    tint: "bg-secondary/40",
  },
  "/courses/dinghy": {
    kicker: "Courses · Dinghy",
    title: "Capsize on purpose",
    text: "Two-person dinghies, a wetsuit and a warm changing room. You will tip over on day one, and right the boat yourself.",
    facts: [["Boat", "4.2 m"], ["Age", "12 and up"], ["Hours", "18"]],
    links: ["/journal/first-capsize", "/courses/keelboat"],
    art: "sail",
    tint: "bg-background",
  },
  "/courses/keelboat": {
    kicker: "Courses · Keelboat",
    title: "Crew of four, one tiller",
    text: "Reefing, mooring and night lights on an eight-metre keelboat. Everyone takes the helm, everyone coils ropes.",
    facts: [["Boat", "8 m"], ["Crew", "4"], ["Hours", "24"]],
    links: ["/fleet", "/journal/reading-tides"],
    art: "hull",
    tint: "bg-secondary/40",
  },
  "/fleet": {
    kicker: "Fleet",
    title: "Fourteen boats, all named after winds",
    text: "Mistral and Sirocco are the fast ones. Zephyr is the gentle one we keep for the first lesson of the season.",
    facts: [["Dinghies", "10"], ["Keelboats", "3"], ["Safety boat", "1"]],
    links: ["/courses", "/club/visit"],
    art: "hull",
    tint: "bg-background",
  },
  "/journal": {
    kicker: "Journal",
    title: "Notes from the pontoon",
    text: "Short stories from the season: first capsizes, odd weather and what the tide tables did not tell us.",
    facts: [["Posts", "26"], ["This month", "3"], ["Longest read", "6 min"]],
    links: ["/journal/first-capsize", "/journal/reading-tides"],
    art: "waves",
    tint: "bg-secondary/40",
  },
  "/journal/first-capsize": {
    kicker: "Journal · Story",
    title: "The first capsize is the best one",
    text: "Water is colder than you think and the boat comes up faster than you fear. Then you laugh, and then you sail.",
    facts: [["Read", "4 min"], ["Written by", "Ines"], ["Season", "Spring"]],
    links: ["/courses/dinghy", "/journal"],
    art: "waves",
    tint: "bg-background",
  },
  "/journal/reading-tides": {
    kicker: "Journal · Guide",
    title: "Reading tides without a table",
    text: "Watch the moorings: the way the buoys lean tells you where the water goes, and how fast, before any chart does.",
    facts: [["Read", "6 min"], ["Written by", "Tomas"], ["Level", "Keelboat"]],
    links: ["/courses/keelboat", "/club/crew"],
    art: "waves",
    tint: "bg-secondary/40",
  },
  "/club": {
    kicker: "Club",
    title: "Stay after the course",
    text: "Members borrow boats on weekdays, race on Thursday evenings and argue about knots over soup.",
    facts: [["Members", "140"], ["Races", "Thursdays"], ["Soup", "Always"]],
    links: ["/club/crew", "/club/visit"],
    art: "flag",
    tint: "bg-background",
  },
  "/club/crew": {
    kicker: "Club · Crew",
    title: "Nine skippers, one rule",
    text: "Nobody shouts on our boats. Every instructor started here as a student and still sails the Thursday races.",
    facts: [["Skippers", "9"], ["Average years", "11"], ["Rule", "No shouting"]],
    links: ["/club/visit", "/courses"],
    art: "flag",
    tint: "bg-secondary/40",
  },
  "/club/visit": {
    kicker: "Club · Visit",
    title: "Come down to the pontoon",
    text: "The clubhouse is open every day from nine. Bring shoes that can get wet and we will find you a boat.",
    facts: [["Open", "09:00 – 19:00"], ["Trial sail", "Saturdays"], ["Parking", "Free"]],
    links: ["/courses/dinghy", "/"],
    art: "compass",
    tint: "bg-background",
  },
};

const LABEL = new Map(ROUTES.map((route) => [route.path, route.label]));
const NAV = ["/", "/courses", "/fleet", "/journal", "/club"] as const;
/** The autoplay tour: each hop crosses a different part of the tree. */
const TOUR = [
  "/courses/dinghy",
  "/journal/reading-tides",
  "/club/crew",
  "/fleet",
  "/courses/keelboat",
  "/journal/first-capsize",
  "/club/visit",
  "/",
] as const;
/** First automatic change, then one every … ms; after the visitor's own input autoplay waits IDLE_MS. */
const FIRST_MS = 3400;
const EVERY_MS = 4400;
const IDLE_MS = 4500;

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

function Art({ kind }: { kind: Page["art"] }) {
  return (
    <svg viewBox="0 0 120 80" aria-hidden="true" className="h-24 w-full text-primary" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {kind === "compass" ? (
        <>
          <circle cx="60" cy="40" r="28" className="text-border" />
          <path d="M60 16v48M36 40h48" className="text-muted-foreground" strokeWidth="1.2" />
          <path d="m60 20 7 20-7 20-7-20Z" fill="currentColor" fillOpacity="0.15" />
          <path d="m60 20 7 20H53Z" fill="currentColor" />
        </>
      ) : kind === "sail" ? (
        <>
          <path d="M56 10v54" />
          <path d="M58 12c18 14 26 32 28 48H58Z" fill="currentColor" fillOpacity="0.15" />
          <path d="M54 22c-10 10-16 24-17 38h17Z" fill="currentColor" fillOpacity="0.35" />
          <path d="M30 66h60l-8 7H38Z" fill="currentColor" />
        </>
      ) : kind === "hull" ? (
        <>
          <path d="M14 46h92l-12 16H26Z" fill="currentColor" fillOpacity="0.2" />
          <path d="M40 46V18M40 20l26 24" />
          <path d="M8 70c10-5 18-5 28 0s18 5 28 0 18-5 28 0 14 4 20 2" className="text-muted-foreground" />
        </>
      ) : kind === "waves" ? (
        <>
          <path d="M6 30c12-8 22-8 34 0s22 8 34 0 22-8 34 0" />
          <path d="M6 46c12-8 22-8 34 0s22 8 34 0 22-8 34 0" className="text-muted-foreground" />
          <path d="M6 62c12-8 22-8 34 0s22 8 34 0 22-8 34 0" className="text-border" />
        </>
      ) : (
        <>
          <path d="M40 72V10" />
          <path d="M42 12h42l-12 12 12 12H42Z" fill="currentColor" fillOpacity="0.2" />
          <circle cx="40" cy="74" r="3" fill="currentColor" />
        </>
      )}
    </svg>
  );
}

/** The trail above the heading: Home / Courses / Dinghy. */
function Crumbs({ at, go }: { at: string; go: (path: string) => void }) {
  const chain: string[] = [];
  const parts = at.split("/").filter(Boolean);
  for (let n = 0; n <= parts.length; n++) chain.push(n === 0 ? "/" : "/" + parts.slice(0, n).join("/"));
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
        {chain.map((path, i) => (
          <li key={path} className="flex items-center gap-1">
            {i > 0 ? <span aria-hidden="true">/</span> : null}
            {path === at ? (
              <span aria-current="page" className="font-medium text-foreground">
                {LABEL.get(path)}
              </span>
            ) : (
              <SitemapRerootLink to={path}>
                <button type="button" onClick={() => go(path)} className={cn("rounded underline-offset-4 hover:text-foreground hover:underline", ring)}>
                  {LABEL.get(path)}
                </button>
              </SitemapRerootLink>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

function SchoolPage({ at, go }: { at: string; go: (path: string) => void }) {
  const page = PAGES[at] ?? PAGES["/"];
  if (!page) return null;
  return (
    <article aria-labelledby="sr-demo-title" className={cn("grid h-full grid-cols-1 gap-8 px-8 py-7 sm:grid-cols-[minmax(0,1fr)_14rem]", page.tint)}>
      <div className="flex min-w-0 flex-col justify-center">
        <Crumbs at={at} go={go} />
        <p className="mt-5 text-xs font-semibold uppercase tracking-widest text-primary">{page.kicker}</p>
        <h2 id="sr-demo-title" className="mt-2 text-balance text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
          {page.title}
        </h2>
        <p className="mt-4 max-w-md text-pretty text-sm leading-6 text-muted-foreground">{page.text}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          {page.links.map((path, i) => (
            <SitemapRerootLink key={path} to={path}>
              <button
                type="button"
                onClick={() => go(path)}
                className={cn(
                  "rounded-md px-4 py-2 text-sm font-semibold shadow-sm",
                  i === 0 ? "bg-primary text-primary-foreground hover:bg-primary/90" : "border border-border bg-card text-card-foreground hover:bg-muted",
                  ring,
                )}
              >
                {LABEL.get(path)} <span aria-hidden="true">→</span>
              </button>
            </SitemapRerootLink>
          ))}
        </div>
      </div>
      <aside className="hidden flex-col justify-center gap-4 sm:flex">
        <div className="rounded-xl border border-border bg-card p-4 text-card-foreground shadow-sm">
          <Art kind={page.art} />
        </div>
        <dl className="grid gap-1.5 rounded-xl border border-border bg-card p-4 text-sm text-card-foreground shadow-sm">
          {page.facts.map(([name, value]) => (
            <div key={name} className="flex items-baseline justify-between gap-3">
              <dt className="text-xs text-muted-foreground">{name}</dt>
              <dd className="m-0 font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </aside>
    </article>
  );
}

function SailingSchool() {
  const [at, setAt] = React.useState<string>("/");
  const [autoplay, setAutoplay] = React.useState(true);
  const [beat, setBeat] = React.useState<{ id: number; ms: number } | null>(null);
  const frameRef = React.useRef<HTMLDivElement>(null);
  const tour = React.useRef(0);
  const shown = React.useRef(at);
  const timers = React.useRef({ next: 0, wake: 0, run: null as ((ms: number) => void) | null, idle: false });

  const go = React.useCallback((path: string) => setAt(path), []);

  React.useEffect(() => {
    shown.current = at;
  }, [at]);

  // Autoplay: one page every few seconds along TOUR; waits off screen and in a hidden tab; a bar shows the countdown
  React.useEffect(() => {
    const t = timers.current;
    if (!autoplay) {
      setBeat(null);
      return;
    }
    let visible = true;
    const frame = frameRef.current;
    const sight =
      typeof IntersectionObserver === "function" && frame
        ? new IntersectionObserver((entries) => {
            visible = entries.some((entry) => entry.isIntersecting);
          })
        : null;
    if (sight && frame) sight.observe(frame);
    const step = () => {
      if (!visible || document.visibilityState === "hidden") {
        t.next = window.setTimeout(step, 800);
        return;
      }
      let next: string = TOUR[tour.current % TOUR.length] ?? "/";
      tour.current += 1;
      if (next === shown.current) {
        next = TOUR[tour.current % TOUR.length] ?? "/";
        tour.current += 1;
      }
      setAt(next);
      run(EVERY_MS);
    };
    const run = (ms: number) => {
      window.clearTimeout(t.next);
      t.idle = false;
      t.next = window.setTimeout(step, ms);
      setBeat({ id: performance.now(), ms });
    };
    t.run = run;
    run(FIRST_MS);
    return () => {
      window.clearTimeout(t.next);
      window.clearTimeout(t.wake);
      t.run = null;
      sight?.disconnect();
    };
  }, [autoplay]);

  // The visitor's own pointer or keys pause autoplay; it carries on after a quiet spell
  const pause = (ev: React.SyntheticEvent) => {
    if (!ev.nativeEvent.isTrusted) return;
    const t = timers.current;
    if (!t.run) return;
    window.clearTimeout(t.next);
    window.clearTimeout(t.wake);
    t.wake = window.setTimeout(() => t.run?.(EVERY_MS), IDLE_MS);
    if (!t.idle) {
      t.idle = true;
      setBeat(null);
    }
  };

  const section = "/" + (at.split("/").filter(Boolean)[0] ?? "");

  return (
    <div className="flex min-h-full w-full items-center justify-center p-4">
      <div
        ref={frameRef}
        onPointerMoveCapture={pause}
        onPointerDownCapture={pause}
        onKeyDownCapture={pause}
        className="w-full max-w-[900px] overflow-hidden rounded-2xl border border-border bg-background text-foreground shadow-sm"
      >
        <style>{"@keyframes sr-demo-beat{from{transform:scaleX(0)}to{transform:scaleX(1)}}"}</style>
        <header className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
          <span className="mr-auto inline-flex items-center gap-2 text-sm font-bold tracking-tight">
            <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5 text-primary" fill="currentColor">
              <path d="M10 2v13H4Z" opacity="0.55" />
              <path d="M11 4c3 3 5 7 5 11h-5Z" />
              <path d="M2 16h16l-2 2H4Z" />
            </svg>
            Northwind
          </span>
          <nav aria-label="Main" className="flex flex-wrap gap-0.5 rounded-full border border-border p-0.5">
            {NAV.map((path) => (
              <SitemapRerootLink key={path} to={path}>
                <button
                  type="button"
                  aria-current={path === section ? "page" : undefined}
                  onClick={() => go(path)}
                  className={cn(
                    "rounded-full px-3 py-1 text-[13px] font-medium",
                    ring,
                    path === section ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {LABEL.get(path)}
                </button>
              </SitemapRerootLink>
            ))}
          </nav>
        </header>
        <div aria-hidden="true" className="h-0.5 bg-border">
          {beat ? (
            <div key={beat.id} className="h-full origin-left bg-primary" style={{ animation: `sr-demo-beat ${beat.ms}ms linear both` }} />
          ) : null}
        </div>

        <SitemapReroot routes={ROUTES} path={at} onNavigate={go}>
          <div className="h-[440px]">
            <SchoolPage at={at} go={go} />
          </div>
        </SitemapReroot>

        <footer className="flex items-center gap-3 border-t border-border px-5 py-2.5 text-xs text-muted-foreground">
          <p className="m-0 mr-auto">Point at an edge to peek at the map, drag or tap the page to fold it, then pick a page</p>
          <button
            type="button"
            aria-pressed={autoplay}
            onClick={() => setAutoplay((on) => !on)}
            className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 font-medium hover:bg-muted hover:text-foreground", ring)}
          >
            <span aria-hidden="true" className={cn("size-2 rounded-full border border-current", autoplay && "border-primary bg-primary")} />
            Autoplay
          </button>
        </footer>
      </div>
    </div>
  );
}

/**
 * A sailing school's eleven pages. Every change of page folds the page into its node on the site map, turns the map
 * around the destination with the route between the two pages marked, and unfolds the new page.
 */
export default function SitemapRerootDemo() {
  return (
    <SitemapRerootProvider>
      <SailingSchool />
    </SitemapRerootProvider>
  );
}

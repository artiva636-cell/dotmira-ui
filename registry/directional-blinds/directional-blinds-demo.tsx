"use client";
/**
 * Directional Blinds — usage example written by Dotmira (Dotmira catalog)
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

import { DirectionalBlinds, useNavigationDirection, type BlindsDirection } from "@/components/dotmira/directional-blinds";
import { cn } from "@/lib/utils";

const PAGES = [
  { id: "home", name: "Home" },
  { id: "work", name: "Work" },
  { id: "about", name: "About" },
] as const;

type PageId = (typeof PAGES)[number]["id"];

const ORDER: readonly PageId[] = PAGES.map((p) => p.id);
const FIRST_STEP_MS = 550;
const STEP_MS = 3000;
/* Slower than the component defaults, so the slats and the label are easy to follow in a showcase */
const TIMING = { duration: 560, stagger: 60, hold: 420 } as const;

function indexOf(id: string | number) {
  return Math.max(0, ORDER.indexOf(id as PageId));
}

/** Auto tour Home → Work → About → Work → Home …, paused off screen, in a hidden tab and with reduced motion. */
function useAutoTour(enabled: boolean, go: (id: PageId) => void, root: React.RefObject<HTMLElement | null>) {
  const step = React.useRef({ at: 0, dir: 1 });
  React.useEffect(() => {
    if (!enabled) return;
    if (typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    let visible = true;
    const io =
      typeof IntersectionObserver !== "undefined" && root.current
        ? new IntersectionObserver(([entry]) => {
            visible = Boolean(entry?.isIntersecting);
          })
        : null;
    if (io && root.current) io.observe(root.current);
    const tick = () => {
      if (!visible || document.hidden) return;
      const s = step.current;
      if (s.at + s.dir < 0 || s.at + s.dir >= ORDER.length) s.dir = -s.dir;
      s.at += s.dir;
      go(ORDER[s.at]);
    };
    let interval = 0;
    const first = window.setTimeout(() => {
      tick();
      interval = window.setInterval(tick, STEP_MS);
    }, FIRST_STEP_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(interval);
      io?.disconnect();
    };
  }, [enabled, go, root]);
  return step;
}

function Arrow({ back }: { back: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn("size-[0.8em] shrink-0", back && "-scale-x-100")}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 12h15M13 6l6 6-6 6" />
    </svg>
  );
}

function BlindsLabel({ page, direction }: { page: string | number; direction: BlindsDirection }) {
  const i = indexOf(page);
  const back = direction === "back";
  return (
    <>
      <span className="font-mono text-[11px] font-medium uppercase tracking-[0.42em] opacity-75">
        {String(i + 1).padStart(2, "0")} / {String(PAGES.length).padStart(2, "0")} · {back ? "Back" : "Next"}
      </span>
      <span className="flex items-center gap-[0.3em] text-[clamp(2.25rem,10cqw,3.75rem)] font-semibold tracking-tight">
        {back && <Arrow back />}
        {PAGES[i].name}
        {!back && <Arrow back={false} />}
      </span>
      <span className="h-px w-16 bg-current opacity-40" />
    </>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="font-mono text-xs uppercase tracking-[0.22em] text-muted-foreground">{children}</p>;
}

const linkBase =
  "inline-flex items-center gap-1.5 rounded-[var(--radius)] text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

function HomeArt() {
  return (
    <div
      aria-hidden="true"
      className="relative hidden min-h-[200px] overflow-hidden rounded-[var(--radius)] border border-border bg-muted min-[440px]:block"
    >
      <span className="absolute inset-0 bg-[radial-gradient(currentColor_1px,transparent_1px)] bg-[size:12px_12px] text-foreground/15" />
      <span className="absolute -right-10 -top-10 size-40 rounded-full border border-foreground/20" />
      <span className="absolute -right-4 -top-4 size-28 rounded-full border border-foreground/25" />
      <span className="absolute right-6 top-6 size-16 rounded-full bg-primary shadow-lg" />
      <div className="absolute inset-x-3 bottom-3 rounded-[calc(var(--radius)-2px)] border border-border bg-background/90 p-2.5 shadow-sm">
        <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
          <span>Launches</span>
          <span className="text-foreground">+18%</span>
        </div>
        <div className="mt-2 flex h-10 items-end gap-1">
          {[34, 48, 40, 62, 55, 74, 68, 90].map((h, i) => (
            <span key={i} className={cn("flex-1 rounded-sm", i === 7 ? "bg-primary" : "bg-foreground/20")} style={{ height: `${h}%` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

function HomePage({ go }: { go: (id: PageId) => void }) {
  return (
    <section aria-labelledby="ds-home-title" className="grid min-h-[280px] items-center gap-4 p-5 min-[440px]:grid-cols-[1.35fr_1fr]">
      <div className="flex flex-col gap-4">
        <div>
          <Eyebrow>Independent design studio</Eyebrow>
          <h1 id="ds-home-title" className="mt-3 text-balance text-[2rem] font-semibold leading-[1.05] tracking-tight">
            We shape calm, useful software.
          </h1>
          <p className="mt-3 max-w-[40ch] text-sm leading-relaxed text-muted-foreground">
            Product design and front-end for teams who would rather ship than shout.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              go("work");
            }}
            className={cn(linkBase, "bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90")}
          >
            See our work <span aria-hidden="true">→</span>
          </a>
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              go("about");
            }}
            className={cn(linkBase, "border border-border px-4 py-2 text-foreground hover:bg-accent hover:text-accent-foreground")}
          >
            About us
          </a>
        </div>
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">48 launches · 12 years</p>
      </div>
      <HomeArt />
    </section>
  );
}

const PROJECTS = [
  { name: "Tidewater", field: "Banking", art: "orbit" },
  { name: "Ledgerline", field: "Logistics", art: "stripes" },
  { name: "Quiet Hours", field: "Health", art: "arch" },
] as const;

function ProjectArt({ kind }: { kind: (typeof PROJECTS)[number]["art"] }) {
  if (kind === "orbit") {
    return (
      <>
        <span className="absolute left-4 top-1/2 size-12 -translate-y-1/2 rounded-full bg-primary" />
        <span className="absolute left-10 top-1/2 size-16 -translate-y-1/2 rounded-full border border-foreground/30" />
        <span className="absolute bottom-3 right-3 h-1.5 w-10 rounded-full bg-foreground/20" />
        <span className="absolute bottom-6 right-3 h-1.5 w-6 rounded-full bg-foreground/20" />
      </>
    );
  }
  if (kind === "stripes") {
    return (
      <>
        <span className="absolute inset-0 bg-[repeating-linear-gradient(90deg,currentColor_0_1px,transparent_1px_9px)] text-foreground opacity-15" />
        <span className="absolute right-4 top-4 size-10 rounded-[calc(var(--radius)-2px)] bg-primary" />
        <span className="absolute bottom-3 left-3 h-6 w-16 rounded-[calc(var(--radius)-4px)] bg-background shadow-sm" />
      </>
    );
  }
  return (
    <>
      <span className="absolute bottom-0 left-1/2 h-14 w-20 -translate-x-1/2 rounded-t-full bg-primary" />
      <span className="absolute bottom-0 left-1/2 h-8 w-10 -translate-x-1/2 rounded-t-full bg-muted" />
      <span className="absolute right-4 top-4 size-2 rounded-full bg-foreground/40" />
    </>
  );
}

function WorkPage() {
  return (
    <section aria-labelledby="ds-work-title" className="min-h-[280px] p-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <Eyebrow>Case studies</Eyebrow>
          <h2 id="ds-work-title" className="mt-2 text-3xl font-semibold tracking-tight">
            Selected work
          </h2>
        </div>
        <p className="font-mono text-xs text-muted-foreground">2023 — 2026</p>
      </div>
      <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-3">
        {PROJECTS.map((p) => (
          <li key={p.name} className="rounded-[var(--radius)] border border-border bg-card p-2 text-card-foreground">
            <div className="relative h-24 overflow-hidden rounded-[calc(var(--radius)-2px)] bg-muted" aria-hidden="true">
              <ProjectArt kind={p.art} />
            </div>
            <p className="mt-2 px-1 text-sm font-medium">{p.name}</p>
            <p className="px-1 pb-1 font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">{p.field}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

const VALUES = [
  ["Fewer, better screens", "Every view earns its place."],
  ["Prototypes over decks", "Tested in the browser early."],
  ["Handover you can keep", "Clean code that stays yours."],
] as const;

function AboutPage() {
  return (
    <section aria-labelledby="ds-about-title" className="flex min-h-[280px] flex-wrap content-center gap-x-6 gap-y-4 p-5">
      <div className="flex-[1_1_13rem]">
        <Eyebrow>About</Eyebrow>
        <h2 id="ds-about-title" className="mt-2 text-balance text-3xl font-semibold leading-tight tracking-tight">
          Small team, long view.
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Nine designers and engineers in one room.</p>
        <div className="mt-3 flex -space-x-2" aria-hidden="true">
          {["MK", "JO", "AL", "RS"].map((initials) => (
            <span
              key={initials}
              className="grid size-8 place-items-center rounded-full border-2 border-background bg-secondary font-mono text-[10px] font-semibold text-secondary-foreground"
            >
              {initials}
            </span>
          ))}
        </div>
      </div>
      <ol className="flex-[1_1_13rem] divide-y divide-border self-center rounded-[var(--radius)] border border-border bg-secondary/60 px-3 text-secondary-foreground">
        {VALUES.map(([title, text], i) => (
          <li key={title} className="flex gap-3 py-2">
            <span className="pt-0.5 font-mono text-xs text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
            <div>
              <p className="text-sm font-medium">{title}</p>
              <p className="text-[13px] text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * A three-page studio site whose pages change behind directional blinds. It tours the pages on its own
 * (forward, forward, back, back) until a visitor picks a page in the navigation.
 */
export default function DirectionalBlindsDemo() {
  const [page, setPage] = React.useState<PageId>("home");
  const [auto, setAuto] = React.useState(true);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const direction = useNavigationDirection(page, { order: ORDER });
  const tour = useAutoTour(auto, setPage, rootRef);

  // A visitor's choice stops the tour; the next tour starts from the page they are on
  const visit = React.useCallback(
    (id: PageId) => {
      setAuto(false);
      tour.current = { at: indexOf(id), dir: 1 };
      setPage(id);
    },
    [tour],
  );

  const current = PAGES[indexOf(page)];

  return (
    <div ref={rootRef} className="w-full max-w-[536px]">
      <div className="overflow-hidden rounded-[calc(var(--radius)+6px)] border border-border bg-background font-sans text-foreground shadow-sm">
        <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              visit("home");
            }}
            className="flex items-center gap-2 rounded-[var(--radius)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span
              aria-hidden="true"
              className="grid size-7 place-items-center rounded-[calc(var(--radius)-2px)] bg-primary font-mono text-[11px] font-bold text-primary-foreground"
            >
              A
            </span>
            <span className="text-sm font-semibold tracking-tight">Arden</span>
          </a>
          <nav aria-label="Main">
            <ul className="flex items-center gap-0.5">
              {PAGES.map((p) => {
                const active = p.id === page;
                return (
                  <li key={p.id}>
                    <a
                      href="#"
                      aria-current={active ? "page" : undefined}
                      onClick={(e) => {
                        e.preventDefault();
                        visit(p.id);
                      }}
                      className={cn(
                        "block rounded-[var(--radius)] px-2.5 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        active
                          ? "bg-secondary font-medium text-secondary-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {p.name}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        </header>

        <DirectionalBlinds
          transitionKey={page}
          direction={direction}
          {...TIMING}
          label={({ key, direction: dir }) => <BlindsLabel page={key} direction={dir} />}
        >
          <main>
            {page === "home" && <HomePage go={visit} />}
            {page === "work" && <WorkPage />}
            {page === "about" && <AboutPage />}
          </main>
        </DirectionalBlinds>

        <footer className="flex items-center justify-between gap-3 border-t border-border px-4 py-2 font-mono text-xs text-muted-foreground">
          <span>
            {String(indexOf(page) + 1).padStart(2, "0")} / {String(PAGES.length).padStart(2, "0")} — {current.name}
          </span>
          <button
            type="button"
            aria-pressed={auto}
            onClick={() => setAuto((on) => !on)}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-0.5 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span
              aria-hidden="true"
              className={cn("size-1.5 rounded-full", auto ? "bg-primary motion-safe:animate-pulse" : "bg-muted-foreground/50")}
            />
            Auto tour
          </button>
        </footer>
      </div>
    </div>
  );
}

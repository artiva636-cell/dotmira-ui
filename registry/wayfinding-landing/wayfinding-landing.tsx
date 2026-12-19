"use client";
/**
 * Wayfinding Signs Landing Page (Dotmira catalog)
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
import { cn } from "@/lib/utils";

/** A link button of the landing page. */
export type WayfindingAction = {
  /** Visible text of the link. */
  label: string;
  /** Link target. */
  href: string;
};

/** One feature plate in hall A. */
export type WayfindingFeature = {
  /** Feature name on the plate. */
  title: string;
  /** One or two sentences about it. */
  text: string;
};

/** One step of the route in hall B. */
export type WayfindingStep = {
  /** Step name. */
  title: string;
  /** One sentence about the step. */
  text: string;
};

/** One review, shown as a notice on the announcement board in hall C. */
export type WayfindingNotice = {
  /** The announcement itself (what the customer said). */
  text: string;
  /** Who said it. */
  name: string;
  /** Role and company under the name. */
  role: string;
  /** Time printed on the board next to the notice, for example "09:40". */
  time: string;
};

/** One plan, shown as a check-in desk in hall D. */
export type WayfindingDesk = {
  /** Plan name. */
  name: string;
  /** Price as it should be printed, for example "$14" or "Let's talk". */
  price: string;
  /** What the price is for, for example "per seat a month". */
  period: string;
  /** One sentence about who the desk is for. */
  text: string;
  /** Three or four short lines of what is included. */
  points: string[];
  /** Button text of the desk. */
  action: string;
  /** Marks the desk with the shortest queue (the recommended plan). */
  featured?: boolean;
};

export type WayfindingLandingProps = {
  /** Product name in the header sign and in the footer. Default: "Waypost". */
  productName?: string;
  /** Main heading of the first screen. Default: "Every answer, signposted." */
  headline?: string;
  /** One or two sentences under the heading. */
  tagline?: string;
  /** Filled main action: header sign, first screen and the boarding gate. Default: { label: "Proceed to boarding", href: "#" }. */
  primaryAction?: WayfindingAction;
  /** Outlined second action of the first screen. Default: { label: "Walk the route", href: "#" }. */
  secondaryAction?: WayfindingAction;
  /** Four feature plates of hall A; missing ones are taken from the built-in set. */
  features?: WayfindingFeature[];
  /** Three steps of hall B; missing ones are taken from the built-in set. */
  steps?: WayfindingStep[];
  /** Reviews on the announcement board of hall C. */
  notices?: WayfindingNotice[];
  /** Plans at the check-in desks of hall D (best with three). */
  desks?: WayfindingDesk[];
  /** Heading of the boarding gate E (the closing call to action). */
  boardingTitle?: string;
  /** Sentence under the boarding heading. */
  boardingText?: string;
  /**
   * Colours of the five direction lines A–E, any CSS colour (theme tokens such as "var(--chart-1)" work too).
   * Default: vermilion, teal, blue, violet and magenta of medium lightness, readable on dark and light plates.
   */
  lineColors?: string[];
  /**
   * The directory runs by itself: every few seconds the next direction lights up and its coloured line runs from the
   * sign to its hall on the page map; the board of notices turns over. The visitor's pointer, taps and keys take over
   * and the loop comes back a few seconds after they stop. Reduced motion always keeps the signs still; the pointer,
   * the map and every sign still answer.
   */
  autoplay?: boolean;
  /**
   * With `autoplay`: when the visitor has walked off the first screen and then rests (no pointer, wheel, touch or key)
   * for this many ms, the page glides back to the first screen and the directory runs again. `0` (default) never moves
   * a reading visitor. Reduced motion, a hidden tab or a landing scrolled out of sight never move the page.
   */
  returnAfter?: number;
  /** Short note under the first-screen buttons telling what the pointer does; "" hides it. */
  hint?: string;
  /** Extra classes for the outer element. */
  className?: string;
};

const DEFAULT_PRODUCT = "Waypost";
const DEFAULT_HEADLINE = "Every answer, signposted.";
const DEFAULT_TAGLINE =
  "Waypost turns scattered docs, tickets and threads into one clear set of signs, so anyone on the team reaches the right page in two turns instead of twenty.";
const DEFAULT_PRIMARY: WayfindingAction = { label: "Proceed to boarding", href: "#" };
const DEFAULT_SECONDARY: WayfindingAction = { label: "Walk the route", href: "#" };
const DEFAULT_HINT = "Point at the directory and a route lights up · tap a sign to walk there · drag “You are here” on the page map";
const DEFAULT_BOARDING_TITLE = "Your team, boarding in minutes.";
const DEFAULT_BOARDING_TEXT =
  "Connect the first space, put up the first signs and watch the questions find their own way to the right page.";
const DEFAULT_LINES = ["#f0653a", "#12a597", "#3d7cf0", "#9a5cf0", "#e2468a"];

const DEFAULT_FEATURES: WayfindingFeature[] = [
  {
    title: "Signs, not search results",
    text: "A question lands on one plate with the answer and the turn to its source, not on forty links to guess between.",
  },
  {
    title: "Routes for newcomers",
    text: "Chain pages into a coloured route, and a new teammate walks from setup to the first release without asking around.",
  },
  {
    title: "Honest distances",
    text: "Every sign shows the reading time, the owner and the last change, so stale corners show up before anyone gets lost.",
  },
  {
    title: "One plan for every tool",
    text: "Docs, tickets, chats and runbooks share one floor plan, each in its own colour, with a “You are here” on every page.",
  },
];

const DEFAULT_STEPS: WayfindingStep[] = [
  { title: "Connect", text: "Point Waypost at the places your team already writes: docs, tickets, chats and runbooks." },
  { title: "Sign", text: "Pages get letters, colours and plates, and the arrows between them follow the real links." },
  { title: "Follow", text: "People ask a question or follow a stripe, and each sign says where to turn and how far it is." },
];

const DEFAULT_NOTICES: WayfindingNotice[] = [
  {
    text: "Attention, new starters: the setup route now ends at your first merged change. Follow the teal stripe and ask nobody where anything lives.",
    name: "Mara Lindqvist",
    role: "Platform lead, Northpine",
    time: "08:15",
  },
  {
    text: "The on-call runbook has moved closer. Every alert now carries a sign with the page, the owner and the next two turns.",
    name: "Tomás Herrera",
    role: "Site reliability, Brightwater Labs",
    time: "09:40",
  },
  {
    text: "Notice to all product managers: questions in our team channel fell by half once the docs got letters and arrows.",
    name: "Priya Raman",
    role: "Product director, Kelpie Freight",
    time: "12:05",
  },
  {
    text: "Lost and found: three hundred forgotten pages. The signs marked them stale, we archived them, and nobody missed a single one.",
    name: "Jonas Weber",
    role: "Engineering manager, Lantern Health",
    time: "16:30",
  },
];

const DEFAULT_DESKS: WayfindingDesk[] = [
  {
    name: "Solo",
    price: "Free",
    period: "for one person",
    text: "For a single writer keeping their own corner of the building tidy.",
    points: ["One floor plan", "Up to 50 signs", "Reading times on every page"],
    action: "Check in",
  },
  {
    name: "Team",
    price: "Per seat",
    period: "for the whole team",
    text: "For teams that want everyone walking the same map.",
    points: ["Unlimited signs and routes", "A colour line for every tool", "Stale-page alerts"],
    action: "Check in the team",
    featured: true,
  },
  {
    name: "Company",
    price: "Let's talk",
    period: "for the whole building",
    text: "For organisations with many floors and doors that stay closed.",
    points: ["Single sign-on and audit trail", "Private floors per department", "A named desk agent"],
    action: "Book the desk",
  },
];

/** The five halls of the page; index + 1 is the target number (0 is the first screen). */
const HALLS = [
  { letter: "A", name: "Features", short: "Features", note: "Four ways to find things", lead: "Four ways Waypost keeps a team from wandering." },
  { letter: "B", name: "How it works", short: "Route", note: "Three steps to a signed building", lead: "From scattered pages to a signed building in three steps." },
  { letter: "C", name: "Notices", short: "Notices", note: "What teams announce", lead: "What teams announced after the signs went up." },
  { letter: "D", name: "Check-in", short: "Check-in", note: "Three desks, one queue", lead: "Pick a desk. Every desk checks in the whole team." },
  { letter: "E", name: "Boarding", short: "Boarding", note: "Start in five minutes", lead: "The last turn: the gate is right ahead." },
] as const;
const HALL_COUNT = HALLS.length;

const NAV_COUNT = 4;
const FOOTER_LINKS = ["Docs", "Changelog", "Privacy", "Terms"];

/** A bold signage arrow pointing right (0°); the engine turns it in steps of 45°. */
const ARROW_PATH = "M3 10.3h11.4L9.8 5.7l2.4-2.4L20.9 12l-8.7 8.7-2.4-2.4 4.6-4.6H3z";

/** How long each direction stays lit while the directory runs by itself, ms. */
const CYCLE_MS = 2600;
/** After the visitor points at a sign, the directory starts running again after this long, ms. */
const HOLD_MS = 3400;
/** How long a notice stays on the board, ms. */
const NOTICE_MS = 6500;
/** Map estimate before the first measurement (top and height of each part, share of the page). */
const MAP_GUESS: [number, number][] = [
  [0, 0.17],
  [0.17, 0.2],
  [0.37, 0.12],
  [0.49, 0.16],
  [0.65, 0.19],
  [0.84, 0.12],
  [0.96, 0.04],
];

/** Reading time printed on the signs: words at a careful 180 a minute, seconds under a minute. */
function readingTime(...texts: string[]) {
  const words = texts.join(" ").split(/\s+/).filter(Boolean).length;
  const seconds = (words / 180) * 60;
  if (seconds < 55) return `${Math.max(10, Math.round(seconds / 5) * 5)} s`;
  return `${Math.round(seconds / 60)} min`;
}

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const lineStyle = (k: number) =>
  ({ "--wl-line": k >= 1 && k <= HALL_COUNT ? `var(--wl-c${k})` : "currentColor" }) as React.CSSProperties;

const STYLES = `
.wl-arrow{transform:rotate(90deg);transition:transform .6s cubic-bezier(.3,.75,.25,1),opacity .3s ease}
.wl-dot{opacity:0;transform:scale(.3);transition:opacity .3s ease,transform .35s ease}
[data-wl-arrow][data-here] .wl-arrow{opacity:0}
[data-wl-arrow][data-here] .wl-dot{opacity:1;transform:none}
.wl-row{transition:background-color .45s ease}
.wl-row[data-active]{background-color:color-mix(in srgb,var(--wl-line) 28%,transparent)}
.wl-stripe{transition:width .45s cubic-bezier(.3,.75,.25,1)}
.wl-row[data-active] .wl-stripe,[data-wl-sign][data-here] .wl-stripe{width:11px}
.wl-ring{transition:box-shadow .45s ease}
.wl-row[data-active] .wl-ring{box-shadow:0 0 0 3px var(--wl-line)}
.wl-bar{transform:scaleX(0);transform-origin:0 50%;transition:transform .45s cubic-bezier(.3,.75,.25,1)}
.wl-nav[data-active] .wl-bar{transform:none}
.wl-block{opacity:.5;transition:opacity .45s ease,box-shadow .45s ease}
.wl-block[data-current],.wl-block[data-active]{opacity:1}
.wl-block[data-active]{box-shadow:0 0 0 2px var(--wl-line)}
.wl-map{cursor:grab;touch-action:none;-webkit-user-select:none;user-select:none}
.wl-map[data-dragging]{cursor:grabbing}
.wl-frame{box-shadow:0 0 0 999px color-mix(in srgb,currentColor 14%,transparent)}
.wl-here-tag{opacity:0;transform:translateY(4px);transition:opacity .45s ease,transform .45s ease}
[data-wl-sign][data-here] .wl-here-tag{opacity:1;transform:none}
.wl-guide{transition:opacity .35s ease}
.wl-line{stroke-dasharray:1 1;stroke-dashoffset:0;transition:stroke-dashoffset .75s cubic-bezier(.4,0,.2,1)}
.wl-flow{stroke-dasharray:2 12;opacity:0;transition:opacity .4s ease;animation:wl-flow .9s linear infinite}
.wl-end{opacity:0;transition:opacity .35s ease}
.wl-guide[data-drawn] .wl-flow{opacity:.95}
.wl-guide[data-drawn] .wl-end{opacity:1}
@keyframes wl-flow{to{stroke-dashoffset:-14}}
.wl-notice{animation:wl-in .55s ease both}
@keyframes wl-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.wl-seg{transition:background-color .45s ease}
.wl-card-bar{transition:height .4s cubic-bezier(.3,.75,.25,1)}
.wl-card:hover .wl-card-bar,.wl-card:focus-within .wl-card-bar{height:8px}
@media (prefers-reduced-motion:reduce){
.wl-arrow,.wl-dot,.wl-row,.wl-stripe,.wl-ring,.wl-bar,.wl-block,.wl-here-tag,.wl-line,.wl-flow,.wl-end,.wl-seg,.wl-card-bar{transition:none}
.wl-flow{animation:none}
.wl-notice{animation:none}
}
`;

/** Arrow tile: the engine turns its arrow toward the real place of hall `target` on the page. */
function Arrow({ target, here = false, className }: { target: number; here?: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      data-wl-arrow={target}
      data-wl-hereable={here ? "" : undefined}
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
    >
      <svg viewBox="0 0 24 24" className="wl-arrow h-[68%] w-[68%]">
        <path d={ARROW_PATH} fill="currentColor" />
      </svg>
      <span className="wl-dot absolute h-[32%] w-[32%] rounded-full bg-current" />
    </span>
  );
}

/** A fixed arrow (no engine) turned by `rotate` degrees. */
function StaticArrow({ className, rotate = 0 }: { className?: string; rotate?: number }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className} style={rotate ? { transform: `rotate(${rotate}deg)` } : undefined}>
      <path d={ARROW_PATH} fill="currentColor" />
    </svg>
  );
}

/** The hall sign at the top of each section: stripe, letter, name, reading time and arrows to the neighbours. */
function HallSign({
  k,
  ids,
  headingId,
  time,
}: {
  k: number;
  ids: string[];
  headingId: string;
  time: string;
}) {
  const hall = HALLS[k - 1];
  const prev = k - 1;
  const next = k + 1 <= HALL_COUNT ? k + 1 : -1;
  const neighbour =
    "group inline-flex items-center gap-2 rounded-md py-1 pl-1 pr-2.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  const tile = "size-7 rounded-[5px] border border-border bg-background text-foreground";
  return (
    <div data-wl-sign={k} className="flex flex-wrap items-center gap-x-4 gap-y-3" style={lineStyle(k)}>
      <div
        id={ids[k]}
        data-wl-target={k}
        tabIndex={-1}
        className="relative flex items-center gap-3 overflow-hidden rounded-md bg-foreground py-2 pl-5 pr-5 text-background shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <span aria-hidden className="wl-stripe absolute inset-y-0 left-0 w-[6px]" style={{ background: "var(--wl-line)" }} />
        <span
          aria-hidden
          className="flex size-11 shrink-0 items-center justify-center rounded-[5px] bg-background text-2xl font-bold text-foreground md:size-12 md:text-3xl"
        >
          {hall.letter}
        </span>
        <h2 id={headingId} className="text-2xl font-semibold tracking-tight md:text-3xl">
          <span className="sr-only">Hall {hall.letter}: </span>
          {hall.name}
        </h2>
        <span className="ml-1 font-mono text-xs tabular-nums">
          <span className="sr-only">, reading time </span>
          <span className="opacity-70">{time}</span>
        </span>
      </div>
      <span
        aria-hidden
        className="wl-here-tag inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em]"
      >
        <span className="size-2 rounded-full" style={{ background: "var(--wl-line)" }} />
        You are here
      </span>
      <div className="flex flex-wrap items-center gap-1 sm:ml-auto">
        <a href={`#${ids[prev]}`} data-wl-go={prev} className={neighbour}>
          <Arrow target={prev} className={tile} />
          {prev === 0 ? "Start" : `${HALLS[prev - 1].letter} · ${HALLS[prev - 1].short}`}
        </a>
        {next > 0 && (
          <a href={`#${ids[next]}`} data-wl-go={next} className={neighbour}>
            <Arrow target={next} className={tile} />
            {`${HALLS[next - 1].letter} · ${HALLS[next - 1].short}`}
          </a>
        )}
      </div>
    </div>
  );
}

/** The announcement board of hall C: one notice at a time, turning over by itself while in view. */
function NoticeBoard({ notices, autoplay }: { notices: WayfindingNotice[]; autoplay: boolean }) {
  const [index, setIndex] = React.useState(0);
  const boxRef = React.useRef<HTMLDivElement>(null);
  const count = notices.length;

  React.useEffect(() => {
    const box = boxRef.current;
    if (!box || count < 2 || !autoplay) return;
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = reduceQuery.matches;
    let inView = false;
    let paused = false;
    let timer = 0;
    const stop = () => {
      if (timer) window.clearInterval(timer);
      timer = 0;
    };
    const start = () => {
      stop();
      if (!reduced && inView && !paused && !document.hidden) {
        timer = window.setInterval(() => setIndex((i) => (i + 1) % count), NOTICE_MS);
      }
    };
    const io = new IntersectionObserver((entries) => {
      inView = entries.some((e) => e.isIntersecting);
      start();
    });
    io.observe(box);
    const pause = () => {
      paused = true;
      stop();
    };
    const resume = () => {
      paused = false;
      start();
    };
    const onFocusOut = (e: FocusEvent) => {
      if (!box.contains(e.relatedTarget as Node | null)) resume();
    };
    const onReduce = () => {
      reduced = reduceQuery.matches;
      start();
    };
    box.addEventListener("pointerenter", pause);
    box.addEventListener("pointerleave", resume);
    box.addEventListener("focusin", pause);
    box.addEventListener("focusout", onFocusOut);
    document.addEventListener("visibilitychange", start);
    reduceQuery.addEventListener("change", onReduce);
    return () => {
      stop();
      io.disconnect();
      box.removeEventListener("pointerenter", pause);
      box.removeEventListener("pointerleave", resume);
      box.removeEventListener("focusin", pause);
      box.removeEventListener("focusout", onFocusOut);
      document.removeEventListener("visibilitychange", start);
      reduceQuery.removeEventListener("change", onReduce);
    };
  }, [count, autoplay]);

  if (!count) return null;
  const notice = notices[Math.min(index, count - 1)];
  const step = (d: number) => setIndex((i) => (i + d + count) % count);
  const navButton =
    "inline-flex size-9 items-center justify-center rounded-[5px] bg-background text-foreground transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-background focus-visible:ring-offset-2 focus-visible:ring-offset-foreground";

  return (
    <div ref={boxRef} className="overflow-hidden rounded-lg bg-foreground text-background shadow-lg" style={lineStyle(3)}>
      <div className="flex items-center gap-3 px-4 py-3 md:px-7">
        <span
          aria-hidden
          className="flex size-7 items-center justify-center rounded-[4px] bg-background text-sm font-bold text-foreground"
        >
          C
        </span>
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em]">
          Notice <span className="tabular-nums">{index + 1}</span> of {count}
        </p>
        <p className="ml-auto font-mono text-sm tabular-nums">
          <span className="opacity-70">{notice.time}</span>
        </p>
      </div>
      <div aria-hidden className="h-[3px]" style={{ background: "var(--wl-line)" }} />
      <figure key={index} className="wl-notice min-h-[270px] px-4 py-8 sm:min-h-[220px] md:min-h-[210px] md:px-7 md:py-9">
        <blockquote className="max-w-4xl text-2xl font-semibold leading-snug tracking-tight md:text-[30px] md:leading-[1.25]">
          “{notice.text}”
        </blockquote>
        <figcaption className="mt-6 text-sm">
          <span className="font-semibold">{notice.name}</span>
          <span className="opacity-70"> · {notice.role}</span>
        </figcaption>
      </figure>
      <div className="flex items-center gap-3 px-4 pb-5 md:px-7">
        <div aria-hidden className="flex flex-1 gap-1.5">
          {notices.map((_, i) => (
            <span
              key={i}
              className="wl-seg h-1.5 flex-1 rounded-full"
              style={{
                background: i === index ? "var(--wl-line)" : "color-mix(in srgb, currentColor 22%, transparent)",
              }}
            />
          ))}
        </div>
        <button type="button" aria-label="Previous notice" onClick={() => step(-1)} className={navButton}>
          <StaticArrow className="size-5" rotate={180} />
        </button>
        <button type="button" aria-label="Next notice" onClick={() => step(1)} className={navButton}>
          <StaticArrow className="size-5" />
        </button>
      </div>
    </div>
  );
}

/**
 * Landing page template in the language of wayfinding signs: a hanging header sign, a directory board on the first
 * screen, halls A–E instead of section numbers, coloured direction lines, reading times instead of walking minutes and
 * a live «You are here» map of the page. Every arrow points at the real place of its hall and turns as the page moves.
 */
export default function WayfindingLanding({
  productName = DEFAULT_PRODUCT,
  headline = DEFAULT_HEADLINE,
  tagline = DEFAULT_TAGLINE,
  primaryAction = DEFAULT_PRIMARY,
  secondaryAction = DEFAULT_SECONDARY,
  features,
  steps,
  notices = DEFAULT_NOTICES,
  desks = DEFAULT_DESKS,
  boardingTitle = DEFAULT_BOARDING_TITLE,
  boardingText = DEFAULT_BOARDING_TEXT,
  lineColors,
  autoplay = true,
  returnAfter = 0,
  hint = DEFAULT_HINT,
  className,
}: WayfindingLandingProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const ids = React.useMemo(() => ["start", "a", "b", "c", "d", "e"].map((s) => `wl-${uid}-${s}`), [uid]);
  const headingIds = React.useMemo(() => ["h1", "ha", "hb", "hc", "hd", "he"].map((s) => `wl-${uid}-${s}`), [uid]);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const liveRef = React.useRef<HTMLParagraphElement>(null);

  const plates = React.useMemo(
    () => DEFAULT_FEATURES.map((fallback, i) => (features && features[i]) || fallback),
    [features],
  );
  const route = React.useMemo(() => DEFAULT_STEPS.map((fallback, i) => (steps && steps[i]) || fallback), [steps]);

  const times = React.useMemo(
    () => [
      readingTime(HALLS[0].lead, ...plates.flatMap((p) => [p.title, p.text])),
      readingTime(HALLS[1].lead, ...route.flatMap((s) => [s.title, s.text])),
      readingTime(HALLS[2].lead, ...notices.flatMap((n) => [n.text, n.name, n.role])),
      readingTime(HALLS[3].lead, ...desks.flatMap((d) => [d.name, d.price, d.period, d.text, ...d.points])),
      readingTime(HALLS[4].lead, boardingTitle, boardingText),
    ],
    [plates, route, notices, desks, boardingTitle, boardingText],
  );

  React.useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const q = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s);
    const all = <T extends Element = HTMLElement>(s: string) => Array.from(root.querySelectorAll<T>(s));
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = reduceQuery.matches;

    const header = q("[data-wl-header]");
    const hero = q('[data-wl-part="0"]');
    const board = q("[data-wl-board]");
    const map = q("[data-wl-map]");
    const frame = q("[data-wl-frame]");
    const guide = q<SVGSVGElement>("[data-wl-guide]");
    const line = q<SVGPathElement>("[data-wl-line]");
    const flow = q<SVGPathElement>("[data-wl-flow]");
    const end = q<SVGCircleElement>("[data-wl-end]");
    const live = liveRef.current;
    const parts = Array.from({ length: HALL_COUNT + 2 }, (_, k) => q(`[data-wl-part="${k}"]`));
    const targets = Array.from({ length: HALL_COUNT + 1 }, (_, k) => q(`[data-wl-target="${k}"]`));
    const arrows = all("[data-wl-arrow]");
    const rows = all("[data-wl-row]");
    const navs = all("[data-wl-nav]");
    const blocks = all("[data-wl-mapblock]");
    const mapLabels = all("[data-wl-maplabel]");
    const signs = all("[data-wl-sign]");
    const hereLabels = all("[data-wl-here-label]");
    const placeName = (k: number) => (k <= 0 ? "Start" : `${HALLS[k - 1].letter} · ${HALLS[k - 1].name}`);

    /* --- the scrolling box: the nearest scrolling ancestor, or the window ------------------------------------------ */
    let scroller: HTMLElement | null = null;
    const findScroller = () => {
      let el = root.parentElement;
      while (el && el !== document.body && el !== document.documentElement) {
        const st = getComputedStyle(el);
        if (/(auto|scroll|overlay)/.test(st.overflowY) && el.scrollHeight > el.clientHeight + 1) return el;
        el = el.parentElement;
      }
      return null;
    };
    scroller = findScroller();
    /** The visible band of the scrolling box in viewport coordinates, and that box's own scale (CSS zoom/transform). */
    const view = () => {
      if (scroller) {
        const r = scroller.getBoundingClientRect();
        const scale = scroller.offsetWidth > 0 && r.width > 0 ? r.width / scroller.offsetWidth : 1;
        return { top: r.top, h: r.height, scale };
      }
      return { top: 0, h: document.documentElement.clientHeight || window.innerHeight, scale: 1 };
    };
    const scrollByPx = (delta: number, smooth: boolean) => {
      if (Math.abs(delta) < 0.5) return;
      const behavior: ScrollBehavior = smooth && !reduced ? "smooth" : "auto";
      if (scroller) scroller.scrollBy({ top: delta / view().scale, behavior });
      else window.scrollBy({ top: delta, behavior });
    };
    /** Root scale: the catalog card draws the preview with CSS zoom, so rects are divided by it for local units. */
    const rootScale = () => {
      const w = root.getBoundingClientRect().width;
      return root.offsetWidth > 0 && w > 0 ? w / root.offsetWidth : 1;
    };
    const headerH = () => (header ? header.getBoundingClientRect().height : 0);

    /* --- page map ------------------------------------------------------------------------------------------------ */
    let shares: [number, number][] = MAP_GUESS.map((p) => [p[0], p[1]]);
    const measureMap = () => {
      const rr = root.getBoundingClientRect();
      if (rr.height <= 0) return;
      shares = parts.map((el, k) => {
        if (!el) return MAP_GUESS[k];
        const r = el.getBoundingClientRect();
        const top = k === 0 ? 0 : (r.top - rr.top) / rr.height;
        const bottom = (r.bottom - rr.top) / rr.height;
        return [clamp(top), clamp(bottom - top)];
      });
      blocks.forEach((el) => {
        const k = Number(el.dataset.wlMapblock);
        const [top, h] = shares[k] ?? MAP_GUESS[k];
        el.style.top = `calc(${(top * 100).toFixed(3)}% + 1px)`;
        el.style.height = `calc(${(h * 100).toFixed(3)}% - 2px)`;
      });
      mapLabels.forEach((el) => {
        const k = Number(el.dataset.wlMaplabel);
        el.style.top = `calc(${((shares[k]?.[0] ?? 0) * 100).toFixed(3)}% + 2px)`;
      });
    };
    const partAt = (f: number) => {
      let k = 0;
      for (let i = 0; i < shares.length; i++) if (f >= shares[i][0]) k = i;
      return Math.min(k, HALL_COUNT);
    };

    /* --- state ------------------------------------------------------------------------------------------------- */
    let active = 0;
    let current = -1;
    let holdUntil = 0;
    let heroInView = true;
    let rootInView = true;
    let timer = 0;
    let homeTimer = 0;
    let lastInput = performance.now();
    const backAfter = Number.isFinite(returnAfter) && returnAfter > 0 ? Math.max(1500, returnAfter) : 0;
    let raf = 0;
    let drawnTimer = 0;
    let pendingAnnounce = -1;

    const announce = (text: string) => {
      if (live) live.textContent = text;
    };

    /* --- the coloured guide line from the lit directory row to its hall on the map --------------------------------- */
    const placeGuide = () => {
      if (!guide || !line || !flow || !end) return false;
      const row = rows.find((el) => Number(el.dataset.wlRow) === active);
      const block = blocks.find((el) => Number(el.dataset.wlMapblock) === active);
      const mr = map?.getBoundingClientRect();
      const v = view();
      const rowR = row?.getBoundingClientRect();
      const br = board?.getBoundingClientRect();
      const kr = block?.getBoundingClientRect();
      const top = v.top + headerH();
      const visible =
        !!rowR && !!mr && !!br && !!kr && mr.width > 0 && rowR.height > 0 && br.right < mr.left - 8 &&
        rowR.bottom > top && rowR.top < v.top + v.h && heroInView;
      guide.style.opacity = visible ? "1" : "0";
      if (!visible || !rowR || !mr || !br || !kr) return false;
      const rr = root.getBoundingClientRect();
      const s = rootScale();
      const X = (x: number) => (x - rr.left) / s;
      const Y = (y: number) => (y - rr.top) / s;
      const x0 = X(br.right);
      const y0 = Y(rowR.top + rowR.height / 2);
      const xc = X(mr.left) - 12;
      const x1 = X(mr.left) + 12;
      const y1 = Y(clamp(kr.top + Math.min(kr.height / 2, 22), kr.top + 4, kr.bottom - 4));
      const dy = y1 - y0;
      const dir = dy >= 0 ? 1 : -1;
      const r = Math.min(12, Math.abs(dy) / 2, (xc - x0) / 2);
      const d =
        r < 1
          ? `M${x0} ${y0}H${xc}V${y1}H${x1}`
          : `M${x0.toFixed(1)} ${y0.toFixed(1)}H${(xc - r).toFixed(1)}Q${xc.toFixed(1)} ${y0.toFixed(1)} ${xc.toFixed(1)} ${(y0 + dir * r).toFixed(1)}V${(y1 - dir * r).toFixed(1)}Q${xc.toFixed(1)} ${y1.toFixed(1)} ${(xc + r).toFixed(1)} ${y1.toFixed(1)}H${x1.toFixed(1)}`;
      line.setAttribute("d", d);
      flow.setAttribute("d", d);
      end.setAttribute("cx", x1.toFixed(1));
      end.setAttribute("cy", y1.toFixed(1));
      return true;
    };
    const drawGuide = () => {
      if (!guide || !line) return;
      if (drawnTimer) window.clearTimeout(drawnTimer);
      drawnTimer = 0;
      guide.removeAttribute("data-drawn");
      if (!placeGuide()) return;
      if (reduced) {
        line.style.transition = "none";
        line.style.strokeDashoffset = "0";
        guide.setAttribute("data-drawn", "");
        return;
      }
      line.style.transition = "none";
      line.style.strokeDashoffset = "1";
      void line.getBoundingClientRect();
      line.style.transition = "";
      line.style.strokeDashoffset = "0";
      drawnTimer = window.setTimeout(() => {
        drawnTimer = 0;
        guide.setAttribute("data-drawn", "");
      }, 700);
    };

    const setActive = (k: number) => {
      if (k === active || k < 1 || k > HALL_COUNT) return;
      active = k;
      const mark = (list: HTMLElement[], key: string) =>
        list.forEach((el) => el.toggleAttribute("data-active", Number(el.dataset[key]) === k));
      mark(rows, "wlRow");
      mark(navs, "wlNav");
      mark(blocks, "wlMapblock");
      guide?.style.setProperty("--wl-line", `var(--wl-c${k})`);
      drawGuide();
    };
    const hold = (ms = HOLD_MS) => {
      holdUntil = performance.now() + ms;
      schedule();
    };

    /* --- arrows, «You are here», map frame — read on scroll and resize ------------------------------------------- */
    const update = () => {
      raf = 0;
      const v = view();
      const rr = root.getBoundingClientRect();
      const hh = headerH();
      // the hall whose sign has passed the reading line (a little under the header sign) is where the visitor is
      const lineY = v.top + hh + (v.h - hh) * 0.3;
      let now = 0;
      for (let k = 1; k <= HALL_COUNT; k++) {
        const el = parts[k];
        if (el && el.getBoundingClientRect().top <= lineY) now = k;
      }
      if (now !== current) {
        current = now;
        signs.forEach((el) => el.toggleAttribute("data-here", Number(el.dataset.wlSign) === now));
        blocks.forEach((el) => el.toggleAttribute("data-current", Number(el.dataset.wlMapblock) === now));
        hereLabels.forEach((el) => {
          el.textContent = placeName(now);
        });
        map?.setAttribute("aria-valuetext", placeName(now));
      }
      if (pendingAnnounce === now) {
        pendingAnnounce = -1;
        announce(`You are here: ${placeName(now)}`);
      }

      for (const el of arrows) {
        const a = el.getBoundingClientRect();
        if (a.width <= 0) continue;
        const k = Number(el.dataset.wlArrow);
        const here = el.hasAttribute("data-wl-hereable") && k === now;
        el.toggleAttribute("data-here", here);
        if (here) continue;
        const t = targets[k];
        if (!t) continue;
        const b = t.getBoundingClientRect();
        const tx = b.left + Math.min(b.width / 2, 48);
        const ty = b.top + b.height / 2;
        const deg = (Math.atan2(ty - (a.top + a.height / 2), tx - (a.left + a.width / 2)) * 180) / Math.PI;
        const snapped = Math.round(deg / 45) * 45;
        const prev = Number(el.dataset.wlAngle ?? 90);
        const next = prev + ((((snapped - prev) % 360) + 540) % 360) - 180;
        if (next !== prev) {
          el.dataset.wlAngle = String(next);
          const svg = el.firstElementChild as SVGElement | null;
          if (svg) svg.style.transform = `rotate(${next}deg)`;
        }
      }

      if (frame && map && rr.height > 0) {
        const f0 = clamp((v.top - rr.top) / rr.height);
        const f1 = clamp((v.top + v.h - rr.top) / rr.height);
        frame.style.top = `${(f0 * 100).toFixed(3)}%`;
        frame.style.height = `${(Math.max(0.02, f1 - f0) * 100).toFixed(3)}%`;
        const range = rr.height - v.h;
        const progress = range > 0 ? clamp((v.top - rr.top) / range) : 0;
        map.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
      }
      placeGuide();
    };
    const requestUpdate = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    /* --- self-running directory ------------------------------------------------------------------------------- */
    const tick = () => {
      timer = 0;
      if (!autoplay || reduced || !heroInView || document.hidden) return;
      const wait = holdUntil - performance.now();
      if (wait > 0) {
        timer = window.setTimeout(tick, wait + 60);
        return;
      }
      setActive((active % HALL_COUNT) + 1);
      timer = window.setTimeout(tick, CYCLE_MS);
    };
    function schedule() {
      if (timer || !autoplay || reduced || !heroInView || document.hidden) return;
      timer = window.setTimeout(tick, Math.max(CYCLE_MS, holdUntil - performance.now() + 60));
    }
    const unschedule = () => {
      if (timer) window.clearTimeout(timer);
      timer = 0;
    };

    /* --- back to the first screen after the visitor rests elsewhere (returnAfter) ------------------------------- */
    const canGoHome = () => backAfter > 0 && autoplay && !reduced && !heroInView && rootInView && !document.hidden;
    const unarmHome = () => {
      if (homeTimer) window.clearTimeout(homeTimer);
      homeTimer = 0;
    };
    const armHome = () => {
      unarmHome();
      if (!canGoHome()) return;
      homeTimer = window.setTimeout(checkHome, Math.max(200, backAfter - (performance.now() - lastInput) + 60));
    };
    const checkHome = () => {
      homeTimer = 0;
      if (!canGoHome()) return;
      const idle = performance.now() - lastInput;
      if (idle < backAfter || drag) {
        armHome();
        return;
      }
      // glide to the top of the landing without taking focus; the directory starts again when the hero shows
      scrollByPx(root.getBoundingClientRect().top - view().top, true);
      holdUntil = 0;
      homeTimer = window.setTimeout(armHome, 2400);
    };
    const onInput = () => {
      lastInput = performance.now();
      if (!homeTimer) armHome();
    };

    /* --- going to a hall ---------------------------------------------------------------------------------------- */
    const go = (k: number, smooth = true) => {
      const t = targets[k];
      if (!t) return;
      if (k >= 1) {
        setActive(k);
        hold();
      }
      const v = view();
      const delta =
        k === 0
          ? root.getBoundingClientRect().top - v.top
          : t.getBoundingClientRect().top - (v.top + headerH() + 16 * rootScale());
      pendingAnnounce = k;
      scrollByPx(delta, smooth);
      t.focus({ preventScroll: true });
      requestUpdate();
    };

    /* --- map dragging ------------------------------------------------------------------------------------------- */
    let drag: { id: number; grab: number; startY: number; moved: boolean } | null = null;
    let savedSelect: { user: string; webkit: string } | null = null;
    const lockSelect = () => {
      if (savedSelect) return;
      const s = document.documentElement.style;
      savedSelect = { user: s.userSelect, webkit: s.getPropertyValue("-webkit-user-select") };
      s.userSelect = "none";
      s.setProperty("-webkit-user-select", "none");
    };
    const unlockSelect = () => {
      if (!savedSelect) return;
      const s = document.documentElement.style;
      s.userSelect = savedSelect.user;
      if (savedSelect.webkit) s.setProperty("-webkit-user-select", savedSelect.webkit);
      else s.removeProperty("-webkit-user-select");
      savedSelect = null;
    };
    const mapShare = (clientY: number) => {
      if (!map) return 0;
      const r = map.getBoundingClientRect();
      return r.height > 0 ? clamp((clientY - r.top) / r.height) : 0;
    };
    const frameShares = () => {
      const v = view();
      const rr = root.getBoundingClientRect();
      if (rr.height <= 0) return { f0: 0, size: 1 };
      const f0 = clamp((v.top - rr.top) / rr.height);
      return { f0, size: clamp(v.h / rr.height) };
    };
    const scrubTo = (top: number) => {
      const v = view();
      const rr = root.getBoundingClientRect();
      const size = clamp(v.h / rr.height);
      const f = clamp(top, 0, Math.max(0, 1 - size));
      scrollByPx(rr.top + f * rr.height - v.top, false);
    };

    const onPointerDown = (e: PointerEvent) => {
      const t = e.target as Element | null;
      if (!t) return;
      if (map && map.contains(t)) {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        const f = mapShare(e.clientY);
        const { f0, size } = frameShares();
        const onFrame = f >= f0 && f <= f0 + size;
        drag = { id: e.pointerId, grab: onFrame ? f - f0 : size / 2, startY: e.clientY, moved: false };
        try {
          map.setPointerCapture(e.pointerId);
        } catch {
          /* capture is a nicety */
        }
        map.setAttribute("data-dragging", "");
        lockSelect();
        hold();
        e.preventDefault();
        map.focus({ preventScroll: true });
        return;
      }
      const row = t.closest<HTMLElement>("[data-wl-row],[data-wl-nav]");
      if (row) {
        setActive(Number(row.dataset.wlRow ?? row.dataset.wlNav));
        hold();
      }
    };
    const endDrag = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const wasClick = !drag.moved;
      drag = null;
      map?.removeAttribute("data-dragging");
      unlockSelect();
      if (wasClick && e.type === "pointerup") {
        go(partAt(mapShare(e.clientY)));
      } else {
        pendingAnnounce = current;
        requestUpdate();
      }
      hold();
    };
    const onPointerMove = (e: PointerEvent) => {
      if (drag) {
        if (e.pointerId !== drag.id) return;
        if (!drag.moved && Math.abs(e.clientY - drag.startY) < 4) return;
        drag.moved = true;
        scrubTo(mapShare(e.clientY) - drag.grab);
        return;
      }
      if (e.pointerType === "touch") return;
      const t = e.target as Element | null;
      if (!t) return;
      const nav = t.closest<HTMLElement>("[data-wl-nav]");
      if (nav) {
        setActive(Number(nav.dataset.wlNav));
        hold();
        return;
      }
      if (map && map.contains(t)) {
        const k = partAt(mapShare(e.clientY));
        if (k >= 1) {
          setActive(k);
          hold();
        }
        return;
      }
      if (hero && hero.contains(t)) {
        // the row under the pointer, or the row nearest to it in height: anywhere on the first screen picks a direction
        const own = t.closest<HTMLElement>("[data-wl-row]");
        let k = own ? Number(own.dataset.wlRow) : 0;
        if (!k) {
          let best = Infinity;
          for (const el of rows) {
            const r = el.getBoundingClientRect();
            if (r.height <= 0) continue;
            const d = Math.abs(e.clientY - (r.top + r.height / 2));
            if (d < best) {
              best = d;
              k = Number(el.dataset.wlRow);
            }
          }
        }
        if (k) {
          setActive(k);
          hold();
        }
      }
    };
    const onHeroLeave = () => {
      holdUntil = Math.min(holdUntil, performance.now() + 1200);
      unschedule();
      schedule();
    };

    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest<HTMLElement>("[data-wl-go]");
      if (!a || !root.contains(a)) return;
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      go(Number(a.dataset.wlGo));
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (!t) return;
      if (map && t === map) {
        const k = pendingAnnounce >= 0 ? pendingAnnounce : Math.max(0, current);
        let to = -1;
        if (e.key === "ArrowDown" || e.key === "ArrowRight" || e.key === "PageDown") to = Math.min(HALL_COUNT, k + 1);
        else if (e.key === "ArrowUp" || e.key === "ArrowLeft" || e.key === "PageUp") to = Math.max(0, k - 1);
        else if (e.key === "Home") to = 0;
        else if (e.key === "End") to = HALL_COUNT;
        if (to < 0) return;
        e.preventDefault();
        if (to !== k) go(to);
        map.focus({ preventScroll: true });
        return;
      }
      const row = t.closest<HTMLElement>("[data-wl-row]");
      if (row && (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Home" || e.key === "End")) {
        e.preventDefault();
        const i = rows.indexOf(row);
        const n = rows.length;
        const j = e.key === "Home" ? 0 : e.key === "End" ? n - 1 : (i + (e.key === "ArrowDown" ? 1 : -1) + n) % n;
        rows[j]?.focus();
      }
    };
    const onFocusIn = (e: FocusEvent) => {
      const t = (e.target as Element | null)?.closest<HTMLElement>("[data-wl-row],[data-wl-nav]");
      if (!t) return;
      setActive(Number(t.dataset.wlRow ?? t.dataset.wlNav));
      hold();
    };

    const onReduce = () => {
      reduced = reduceQuery.matches;
      unschedule();
      drawGuide();
      schedule();
      armHome();
    };
    const onVisibility = () => {
      if (document.hidden) {
        unschedule();
        unarmHome();
      } else {
        schedule();
        armHome();
      }
    };
    const onScroll = () => requestUpdate();
    const onResize = () => {
      scroller = findScroller();
      measureMap();
      requestUpdate();
    };

    const resize = new ResizeObserver(onResize);
    resize.observe(root);
    const io = hero
      ? new IntersectionObserver((entries) => {
          heroInView = entries.some((en) => en.isIntersecting);
          if (heroInView) {
            unarmHome();
            schedule();
          } else {
            unschedule();
            armHome();
          }
          requestUpdate();
        })
      : null;
    if (hero && io) io.observe(hero);
    const rootIo = backAfter
      ? new IntersectionObserver((entries) => {
          rootInView = entries.some((en) => en.isIntersecting);
          if (rootInView) armHome();
          else unarmHome();
        })
      : null;
    rootIo?.observe(root);
    const INPUTS = ["pointerdown", "pointermove", "wheel", "touchstart", "keydown"] as const;
    if (backAfter) for (const type of INPUTS) window.addEventListener(type, onInput, { capture: true, passive: true });

    measureMap();
    update();
    setActive(1);
    schedule();
    document.fonts?.ready
      .then(() => {
        measureMap();
        requestUpdate();
      })
      .catch(() => undefined);

    reduceQuery.addEventListener("change", onReduce);
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", onResize);
    root.addEventListener("pointerdown", onPointerDown);
    root.addEventListener("pointermove", onPointerMove, { passive: true });
    root.addEventListener("pointerup", endDrag);
    root.addEventListener("pointercancel", endDrag);
    root.addEventListener("lostpointercapture", endDrag);
    root.addEventListener("click", onClick);
    root.addEventListener("keydown", onKeyDown);
    root.addEventListener("focusin", onFocusIn);
    hero?.addEventListener("pointerleave", onHeroLeave);

    return () => {
      unschedule();
      unarmHome();
      rootIo?.disconnect();
      if (backAfter) for (const type of INPUTS) window.removeEventListener(type, onInput, { capture: true });
      if (raf) cancelAnimationFrame(raf);
      if (drawnTimer) window.clearTimeout(drawnTimer);
      resize.disconnect();
      io?.disconnect();
      unlockSelect();
      reduceQuery.removeEventListener("change", onReduce);
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", onResize);
      root.removeEventListener("pointerdown", onPointerDown);
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerup", endDrag);
      root.removeEventListener("pointercancel", endDrag);
      root.removeEventListener("lostpointercapture", endDrag);
      root.removeEventListener("click", onClick);
      root.removeEventListener("keydown", onKeyDown);
      root.removeEventListener("focusin", onFocusIn);
      hero?.removeEventListener("pointerleave", onHeroLeave);
    };
  }, [autoplay, returnAfter]);

  // the five direction colours; everything else (plates, text, borders, rings) comes from the host theme's tokens
  const lineVars = React.useMemo(() => {
    const style: Record<string, string> = {};
    DEFAULT_LINES.forEach((fallback, i) => {
      style[`--wl-c${i + 1}`] = (lineColors && lineColors[i]) || fallback;
    });
    return style as React.CSSProperties;
  }, [lineColors]);

  const button =
    "inline-flex h-12 items-center justify-center gap-3 rounded-md text-sm font-semibold transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
  const mono = "font-mono text-[11px] font-semibold uppercase tracking-[0.18em]";
  const sectionShell = "mx-auto w-full max-w-6xl px-4 md:px-8";

  return (
    <div
      ref={rootRef}
      className={cn(
        "wl-root relative isolate flex min-h-full w-full flex-col overflow-x-clip bg-background font-sans text-foreground antialiased",
        className,
      )}
      style={lineVars}
    >
      <style>{STYLES}</style>
      <p ref={liveRef} aria-live="polite" className="sr-only" />

      {/* guide line overlay: from the lit row of the directory to its hall on the page map */}
      <svg
        data-wl-guide
        aria-hidden
        className="wl-guide pointer-events-none absolute inset-0 z-[25] h-full w-full overflow-visible opacity-0"
        fill="none"
      >
        <path
          data-wl-line
          className="wl-line"
          pathLength={1}
          stroke="var(--wl-line)"
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path data-wl-flow className="wl-flow text-background" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
        <circle data-wl-end className="wl-end text-background" r={6.5} fill="var(--wl-line)" stroke="currentColor" strokeWidth={2.5} />
      </svg>

      {/* hanging header sign */}
      <header data-wl-header className="sticky top-0 z-30 px-3 md:px-6">
        {/* the ceiling the sign hangs from: page content slides under it, not over the rods */}
        <div aria-hidden className="absolute inset-x-0 top-0 h-3 border-t border-border bg-background" />
        <div aria-hidden className="relative mx-auto h-3 max-w-6xl">
          <span className="absolute left-[14%] top-0 h-3 w-[3px] rounded-b-sm bg-foreground" />
          <span className="absolute right-[14%] top-0 h-3 w-[3px] rounded-b-sm bg-foreground" />
        </div>
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 rounded-md bg-foreground pl-2 pr-2 text-background shadow-lg md:gap-4">
          <a
            href="#"
            className="flex shrink-0 items-center gap-2 rounded-[5px] pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-background"
          >
            <span
              aria-hidden
              className="flex size-10 items-center justify-center rounded-[5px] bg-background text-xl font-bold text-foreground"
            >
              {productName.slice(0, 1)}
            </span>
            <span className="text-lg font-semibold tracking-tight">{productName}</span>
          </a>
          <nav aria-label="Halls of this page" className="hidden items-center gap-1 lg:flex">
            {HALLS.slice(0, NAV_COUNT).map((hall, i) => {
              const k = i + 1;
              return (
                <a
                  key={hall.letter}
                  href={`#${ids[k]}`}
                  data-wl-go={k}
                  data-wl-nav={k}
                  style={lineStyle(k)}
                  className="wl-nav relative flex items-center gap-2 rounded-[5px] px-2 py-1.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-background"
                >
                  <span
                    aria-hidden
                    className="flex size-6 items-center justify-center rounded-[4px] bg-background text-[13px] font-bold text-foreground"
                  >
                    {hall.letter}
                  </span>
                  {hall.short}
                  <Arrow target={k} here className="size-5" />
                  <span aria-hidden className="wl-bar absolute inset-x-2 -bottom-[3px] h-[3px] rounded-full" style={{ background: "var(--wl-line)" }} />
                </a>
              );
            })}
          </nav>
          <p className="ml-auto flex min-w-0 items-center gap-2 text-xs lg:hidden">
            <span className={cn(mono, "hidden text-[10px] sm:inline")}>
              <span className="opacity-70">You are here</span>
            </span>
            <span data-wl-here-label className="truncate font-semibold">
              Start
            </span>
          </p>
          <div className="flex shrink-0 items-center gap-2 lg:ml-auto">
            <a
              href="#"
              className="hidden h-10 items-center rounded-[5px] px-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-background xl:inline-flex"
            >
              <span className="opacity-80">Sign in</span>
            </a>
            <a
              href={primaryAction.href}
              className="hidden h-10 items-center gap-2 rounded-[5px] bg-background pl-3 pr-2 text-sm font-semibold text-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-background focus-visible:ring-offset-2 focus-visible:ring-offset-foreground sm:inline-flex"
            >
              {primaryAction.label}
              <StaticArrow className="size-4" />
            </a>
          </div>
        </div>
      </header>

      <div className="relative flex flex-1">
        <div className="min-w-0 flex-1">
          {/* first screen: Level 0 with the directory */}
          <section data-wl-part={0} aria-labelledby={headingIds[0]} className="relative">
            <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 px-4 pb-14 pt-10 md:px-8 md:pt-14 lg:min-h-[610px] lg:grid-cols-[minmax(0,1.04fr)_minmax(0,1fr)] lg:gap-10 lg:pb-14 lg:pt-10">
              <div>
                <div data-wl-sign={0} className="flex flex-wrap items-center gap-3" style={lineStyle(0)}>
                  <span className="inline-flex items-center gap-2 rounded-[5px] bg-foreground py-1 pl-1 pr-3 text-background">
                    <span
                      aria-hidden
                      className="flex size-6 items-center justify-center rounded-[3px] bg-background font-mono text-xs font-bold text-foreground"
                    >
                      0
                    </span>
                    <span className={mono}>Level 0 · Main concourse</span>
                  </span>
                  <span
                    aria-hidden
                    className="wl-here-tag inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em]"
                  >
                    <span className="size-2 rounded-full bg-foreground" />
                    You are here
                  </span>
                </div>
                <div id={ids[0]} data-wl-target={0} tabIndex={-1} className="mt-7 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <h1
                    id={headingIds[0]}
                    className="max-w-[13ch] text-5xl font-bold leading-[0.98] tracking-[-0.035em] md:text-[64px]"
                  >
                    {headline}
                  </h1>
                </div>
                <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">{tagline}</p>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <a href={primaryAction.href} className={cn(button, "bg-foreground pl-5 pr-2 text-background hover:opacity-90")}>
                    {primaryAction.label}
                    <span aria-hidden className="flex size-8 items-center justify-center rounded-[4px] bg-background text-foreground">
                      <StaticArrow className="size-5" />
                    </span>
                  </a>
                  <a href={secondaryAction.href} className={cn(button, "border border-border px-5 hover:bg-muted")}>
                    {secondaryAction.label}
                  </a>
                </div>
                {hint ? (
                  <p className="mt-6 flex max-w-xl items-start gap-2.5 text-[13px] leading-snug text-muted-foreground">
                    <span aria-hidden className="mt-[3px] flex size-3.5 shrink-0 items-center justify-center rounded-[3px] bg-foreground text-background">
                      <StaticArrow className="size-2.5" />
                    </span>
                    {hint}
                  </p>
                ) : null}
              </div>

              {/* directory board */}
              <div data-wl-board className="rounded-lg bg-foreground p-2 text-background shadow-xl">
                <div className="flex items-center justify-between gap-3 px-3 pb-2.5 pt-2">
                  <p className={mono}>Directory</p>
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em]">
                    <span className="opacity-70">This page · {HALL_COUNT} halls</span>
                  </p>
                </div>
                <nav aria-label="Directory of this page">
                  <ul className="flex flex-col gap-1">
                    {HALLS.map((hall, i) => {
                      const k = i + 1;
                      return (
                        <li key={hall.letter}>
                          <a
                            href={`#${ids[k]}`}
                            data-wl-go={k}
                            data-wl-row={k}
                            style={lineStyle(k)}
                            className="wl-row relative flex items-center gap-3 overflow-hidden rounded-md py-2 pl-4 pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-background md:py-2.5"
                          >
                            <span aria-hidden className="wl-stripe absolute inset-y-0 left-0 w-[6px]" style={{ background: "var(--wl-line)" }} />
                            <span
                              aria-hidden
                              className="wl-ring flex size-10 shrink-0 items-center justify-center rounded-[5px] bg-background text-xl font-bold text-foreground"
                            >
                              {hall.letter}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="sr-only">Hall {hall.letter}: </span>
                              <span className="block truncate text-lg font-semibold leading-tight tracking-tight">{hall.name}</span>
                              <span className="block truncate text-[13px] leading-snug">
                                <span className="opacity-70">{hall.note}</span>
                              </span>
                            </span>
                            <span className="shrink-0 font-mono text-sm tabular-nums">
                              <span className="sr-only">, </span>
                              <span className="opacity-80">{times[i]}</span>
                            </span>
                            <Arrow target={k} className="size-9 rounded-[5px] bg-background text-foreground" />
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </nav>
              </div>
            </div>
          </section>

          {/* hall A — features */}
          <section data-wl-part={1} aria-labelledby={headingIds[1]} className="border-t border-border py-16 md:py-20">
            <div className={sectionShell}>
              <HallSign k={1} ids={ids} headingId={headingIds[1]} time={times[0]} />
              <p className="mt-5 max-w-2xl text-lg text-muted-foreground">{HALLS[0].lead}</p>
              <ul className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {plates.map((plate, i) => (
                  <li
                    key={i}
                    className="wl-card relative flex flex-col overflow-hidden rounded-md border border-border bg-card p-5 pt-6 text-card-foreground"
                    style={lineStyle(1)}
                  >
                    <span aria-hidden className="wl-card-bar absolute inset-x-0 top-0 h-1" style={{ background: "var(--wl-line)" }} />
                    <span className="inline-flex w-fit items-center rounded-[4px] bg-foreground px-1.5 py-0.5 font-mono text-xs font-bold text-background">
                      A{i + 1}
                    </span>
                    <h3 className="mt-4 text-lg font-semibold leading-snug tracking-tight">{plate.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{plate.text}</p>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* hall B — how it works */}
          <section data-wl-part={2} aria-labelledby={headingIds[2]} className="border-t border-border bg-muted py-16 md:py-20">
            <div className={sectionShell}>
              <HallSign k={2} ids={ids} headingId={headingIds[2]} time={times[1]} />
              <p className="mt-5 max-w-2xl text-lg text-muted-foreground">{HALLS[1].lead}</p>
              <ol className="mt-10 grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)] md:items-stretch">
                {route.map((s, i) => (
                  <React.Fragment key={i}>
                    <li className="relative overflow-hidden rounded-md border border-border bg-card p-5 pt-6 text-card-foreground" style={lineStyle(2)}>
                      <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: "var(--wl-line)" }} />
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 min-w-9 items-center justify-center rounded-[5px] bg-foreground px-1.5 font-mono text-sm font-bold text-background">
                          B{i + 1}
                        </span>
                        <h3 className="text-lg font-semibold tracking-tight">{s.title}</h3>
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
                    </li>
                    {i < route.length - 1 ? (
                      <li aria-hidden className="flex items-center justify-center py-1 text-foreground md:px-1 md:py-0">
                        <StaticArrow className="size-8 rotate-90 md:rotate-0" />
                      </li>
                    ) : null}
                  </React.Fragment>
                ))}
              </ol>
            </div>
          </section>

          {/* hall C — notices (reviews) */}
          <section data-wl-part={3} aria-labelledby={headingIds[3]} className="border-t border-border py-16 md:py-20">
            <div className={sectionShell}>
              <HallSign k={3} ids={ids} headingId={headingIds[3]} time={times[2]} />
              <p className="mt-5 max-w-2xl text-lg text-muted-foreground">{HALLS[2].lead}</p>
              <div className="mt-10">
                <NoticeBoard notices={notices} autoplay={autoplay} />
              </div>
            </div>
          </section>

          {/* hall D — check-in desks (plans) */}
          <section data-wl-part={4} aria-labelledby={headingIds[4]} className="border-t border-border bg-muted py-16 md:py-20">
            <div className={sectionShell}>
              <HallSign k={4} ids={ids} headingId={headingIds[4]} time={times[3]} />
              <p className="mt-5 max-w-2xl text-lg text-muted-foreground">{HALLS[3].lead}</p>
              <ul className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
                {desks.map((desk, i) => (
                  <li
                    key={i}
                    className={cn(
                      "relative flex flex-col overflow-hidden rounded-md border bg-card text-card-foreground",
                      desk.featured ? "border-transparent shadow-lg" : "border-border",
                    )}
                    style={{ ...lineStyle(4), ...(desk.featured ? { boxShadow: "0 0 0 2px var(--wl-line)" } : null) }}
                  >
                    <div className="flex items-center justify-between gap-3 bg-foreground px-4 py-2.5 text-background">
                      <span className="font-mono text-sm font-bold">Desk D{i + 1}</span>
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em]">
                        <span aria-hidden className="size-2 rounded-full" style={{ background: "var(--wl-line)" }} />
                        {desk.featured ? "Shortest queue" : "Open"}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <h3 className="text-xl font-semibold tracking-tight">{desk.name}</h3>
                      <p className="mt-3 flex flex-wrap items-baseline gap-x-2">
                        <span className="text-4xl font-bold tracking-tight">{desk.price}</span>
                        <span className="text-sm text-muted-foreground">{desk.period}</span>
                      </p>
                      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{desk.text}</p>
                      <ul className="mt-5 flex-1 space-y-2.5 text-sm">
                        {desk.points.map((point) => (
                          <li key={point} className="flex items-start gap-2.5">
                            <StaticArrow className="mt-0.5 size-4 shrink-0" />
                            {point}
                          </li>
                        ))}
                      </ul>
                      <a
                        href="#"
                        className={cn(
                          button,
                          "mt-6 h-11",
                          desk.featured ? "bg-foreground text-background hover:opacity-90" : "border border-border hover:bg-muted",
                        )}
                      >
                        {desk.action}
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* gate E — boarding (call to action) */}
          <section data-wl-part={5} aria-labelledby={headingIds[5]} className="border-t border-border py-16 md:py-20">
            <div className={sectionShell}>
              <HallSign k={5} ids={ids} headingId={headingIds[5]} time={times[4]} />
              <p className="mt-5 max-w-2xl text-lg text-muted-foreground">{HALLS[4].lead}</p>
              <div className="relative mt-10 overflow-hidden rounded-xl bg-foreground text-background shadow-xl" style={lineStyle(5)}>
                <div className="grid grid-cols-1 items-center gap-8 p-6 md:grid-cols-[auto_minmax(0,1fr)] md:p-10">
                  <span
                    aria-hidden
                    className="flex size-24 items-center justify-center rounded-lg bg-background text-6xl font-bold text-foreground md:size-32 md:text-7xl"
                  >
                    E
                  </span>
                  <div>
                    <p className={mono}>
                      <span className="opacity-70">Gate E · Boarding</span>
                    </p>
                    <p className="mt-3 max-w-2xl text-3xl font-semibold leading-tight tracking-tight md:text-4xl">{boardingTitle}</p>
                    <p className="mt-3 max-w-xl leading-relaxed">
                      <span className="opacity-80">{boardingText}</span>
                    </p>
                    <div className="mt-7 flex flex-wrap gap-3">
                      <a
                        href={primaryAction.href}
                        className={cn(
                          button,
                          "bg-background pl-5 pr-2 text-foreground hover:opacity-90 focus-visible:ring-background focus-visible:ring-offset-foreground",
                        )}
                      >
                        {primaryAction.label}
                        <span aria-hidden className="flex size-8 items-center justify-center rounded-[4px] bg-foreground text-background">
                          <StaticArrow className="size-5" />
                        </span>
                      </a>
                      <a
                        href={`#${ids[4]}`}
                        data-wl-go={4}
                        className={cn(button, "px-4 focus-visible:ring-background focus-visible:ring-offset-foreground")}
                      >
                        <Arrow target={4} className="size-7 rounded-[4px] bg-background text-foreground" />
                        Back to the desks
                      </a>
                    </div>
                  </div>
                </div>
                <div aria-hidden className="h-2" style={{ background: "var(--wl-line)" }} />
              </div>
            </div>
          </section>

          <footer data-wl-part={6} className="border-t border-border">
            <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm text-muted-foreground md:px-8">
              <p>
                © 2026 {productName} · <span className="font-mono text-xs uppercase tracking-[0.14em]">Level 0, Main concourse</span>
              </p>
              <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
                {FOOTER_LINKS.map((item) => (
                  <a
                    key={item}
                    href="#"
                    className="rounded-sm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {item}
                  </a>
                ))}
              </nav>
            </div>
          </footer>
        </div>

        {/* «You are here»: a live map of this page */}
        <aside aria-label="You are here" className="relative hidden w-[118px] shrink-0 border-l border-border lg:block">
          <div className="sticky top-[76px] flex h-[min(600px,calc(100svh-92px))] min-h-[300px] flex-col px-3 pb-4 pt-5">
            <p className="whitespace-nowrap font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">You are here</p>
            <p data-wl-here-label className="mt-1 truncate text-sm font-semibold">
              Start
            </p>
            <div
              data-wl-map
              role="slider"
              tabIndex={0}
              aria-label="Page map: drag or use the arrow keys to move between halls"
              aria-orientation="vertical"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={0}
              aria-valuetext="Start"
              className="wl-map relative mt-3 min-h-0 flex-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <div aria-hidden className="absolute inset-0 overflow-hidden rounded-md border border-border bg-background">
                {MAP_GUESS.map(([top, h], k) => (
                  <React.Fragment key={k}>
                    <span
                      data-wl-mapblock={k}
                      className={cn(
                        "wl-block absolute left-5 right-1.5 rounded-[3px]",
                        k === 0 || k > HALL_COUNT ? "border border-border bg-muted" : "",
                      )}
                      style={{
                        top: `calc(${top * 100}% + 1px)`,
                        height: `calc(${h * 100}% - 2px)`,
                        ...(k >= 1 && k <= HALL_COUNT ? { background: `var(--wl-c${k})`, ...lineStyle(k) } : null),
                      }}
                    />
                    {k >= 1 && k <= HALL_COUNT ? (
                      <span
                        data-wl-maplabel={k}
                        className="absolute left-0.5 w-4 text-center font-mono text-[10px] font-bold leading-none"
                        style={{ top: `calc(${top * 100}% + 2px)` }}
                      >
                        {HALLS[k - 1].letter}
                      </span>
                    ) : null}
                  </React.Fragment>
                ))}
                <span
                  data-wl-frame
                  className="wl-frame absolute left-4 right-0.5 rounded-[4px] border-2 border-foreground text-foreground"
                  style={{ top: "0%", height: "18%" }}
                >
                  <span className="absolute left-0.5 top-0.5 rounded-[2px] bg-foreground px-1 py-px font-mono text-[9px] font-bold uppercase leading-none text-background">
                    You
                  </span>
                </span>
              </div>
            </div>
            <p className="mt-2 text-[11px] leading-snug text-muted-foreground">Drag or tap to move</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

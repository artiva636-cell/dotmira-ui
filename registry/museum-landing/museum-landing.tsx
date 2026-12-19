"use client";
/**
 * Museum Exhibition Landing Page (Dotmira catalog)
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
export type MuseumAction = {
  /** Visible text of the link. */
  label: string;
  /** Link target. */
  href: string;
};

/** One feature, shown as a framed exhibit with a museum wall label. */
export type MuseumExhibit = {
  /** Title of the piece (the feature name). */
  title: string;
  /** Year or period after the title, as on a wall label. */
  year: string;
  /** The «medium» line in italics: what the feature is made of. */
  medium: string;
  /** One or two sentences about the feature. */
  text: string;
};

/** One entry of the guestbook (a review). */
export type MuseumGuestEntry = {
  /** What the visitor wrote. */
  text: string;
  /** Who signed it. */
  name: string;
  /** Role and team under the signature. */
  role: string;
  /** Date written next to the signature. */
  date: string;
};

export type MuseumLandingProps = {
  /** Product name in the header, on the ticket and in the footer. Default: "Plinthwork". */
  productName?: string;
  /** Exhibition title on the first screen. Default: "Every component, on display." */
  headline?: string;
  /** One or two sentences under the title. */
  tagline?: string;
  /** Filled main action: header, first screen and ticket desk. Default: { label: "Open your gallery", href: "#" }. */
  primaryAction?: MuseumAction;
  /** Outlined second action of the first screen. Default: { label: "Take the tour", href: "#" }. */
  secondaryAction?: MuseumAction;
  /** The four exhibits of the collection (features); missing ones are taken from the built-in set. */
  exhibits?: MuseumExhibit[];
  /** Guestbook entries (reviews), two to a spread. */
  guestbook?: MuseumGuestEntry[];
  /** Colour of the spotlights, any CSS colour. Default: "#ffc477" (warm halogen). */
  lightColor?: string;
  /** Accent of the audio-guide numbers, the visitor on the plan and the current exhibit. Default: "#c2410c". */
  accentColor?: string;
  /**
   * The hall runs by itself: ceiling spotlights sweep slowly over the walls, the visitor walks the floor plan and
   * stops at every piece (that piece is lit brighter), the guestbook turns its pages. Anything the visitor does takes
   * over; a few seconds after the visitor stops, the loop comes back. Off — the lights stay on their pieces and the
   * visitor waits for the visitor. Reduced motion always keeps the hall still; pointer, plan and buttons still answer.
   */
  autoplay?: boolean;
  /** Short note under the first-screen buttons telling what the pointer does; "" hides it. */
  hint?: string;
  /** Extra classes for the outer section. */
  className?: string;
};

const DEFAULT_PRODUCT = "Plinthwork";
const DEFAULT_HEADLINE = "Every component, on display.";
const DEFAULT_TAGLINE =
  "Turn your design system into a gallery the whole team can walk through: live pieces in frames, labels that stay true to the code and a floor plan for every newcomer.";
const DEFAULT_PRIMARY: MuseumAction = { label: "Open your gallery", href: "#" };
const DEFAULT_SECONDARY: MuseumAction = { label: "Take the tour", href: "#" };
const DEFAULT_HINT = "Move the pointer and a spotlight follows it · drag the visitor on the plan · tap a number to visit the piece";

const DEFAULT_EXHIBITS: MuseumExhibit[] = [
  {
    title: "Living specimens",
    year: "2026",
    medium: "Components, tokens and live states",
    text: "Every component hangs in its own frame and runs for real: hover it, resize it, flip the theme. No screenshots drifting out of date.",
  },
  {
    title: "Labels that never lie",
    year: "2025",
    medium: "Props, owners and usage notes",
    text: "Each label is read from the code itself, so the props, the owner and the last change are always the ones that shipped.",
  },
  {
    title: "The restoration log",
    year: "2021–2026",
    medium: "Versions, reviews and side-by-side changes",
    text: "Open the history of any piece and see who restored what, when and why, with the old and the new hanging side by side.",
  },
  {
    title: "Guided tours",
    year: "2026",
    medium: "Routes, collections and notes",
    text: "String pieces into a route for a new teammate: the patterns that matter first, in the order they will meet them.",
  },
];

const DEFAULT_GUESTBOOK: MuseumGuestEntry[] = [
  {
    text: "Our new designers learned the system in one morning by following a single tour. Nobody asks where the real button lives any more.",
    name: "Ines Barros",
    role: "Design lead, Northfield Studio",
    date: "14 March",
  },
  {
    text: "The labels are the part I trust. If a label says the prop exists, it exists, and it does what the note says.",
    name: "Tomasz Wrona",
    role: "Front-end engineer, Kestrel Maps",
    date: "2 April",
  },
  {
    text: "Product managers walk the halls now. They point at a piece instead of describing it, and our reviews got twice as short.",
    name: "Rafael Duarte",
    role: "Design systems, Orchard Bank",
    date: "19 May",
  },
  {
    text: "Reviewing a change feels like visiting the restoration room: before and after on one wall, with a note from whoever did it.",
    name: "Aiko Mori",
    role: "Product designer, Tidewater",
    date: "7 June",
  },
  {
    text: "I send the tour to every new hire on day one. It is the best onboarding page we have, and nobody had to write it.",
    name: "Lea Novak",
    role: "Engineering manager, Brightline",
    date: "30 July",
  },
  {
    text: "We finally deleted the slide deck called final-final-components. The gallery is the only source anyone opens.",
    name: "Daniel Okafor",
    role: "Staff engineer, Lumen Health",
    date: "11 September",
  },
];

const NAV = ["Collection", "Floor plan", "Guestbook", "Visit"];
const FOOTER_LINKS = ["Docs", "Changelog", "Privacy", "Terms"];
const STATS = [
  { value: "48,000", label: "pieces on display in team galleries" },
  { value: "1,900", label: "galleries opened this year" },
  { value: "9 min", label: "average first tour for a newcomer" },
];

const NUMBERS = ["101", "102", "103", "104", "105", "106"];
const STOP_COUNT = NUMBERS.length;

/* --- floor plan geometry (viewBox units) ------------------------------------------------------------------------- */
const VB_W = 400;
const VB_H = 260;
/** Where the visitor stands, in walking order; the route is closed (back to the entrance). */
const ROUTE: [number, number][] = [
  [65, 244],
  [70, 204],
  [60, 150],
  [66, 98],
  [100, 62],
  [158, 74],
  [200, 158],
  [246, 94],
  [300, 62],
  [342, 88],
  [340, 130],
  [334, 172],
  [300, 200],
  [234, 212],
  [166, 204],
  [104, 218],
];
/** Route point of each stop 101…106. */
const STOP_ROUTE = [2, 4, 8, 10, 12, 14];
/** Where each piece is on the plan: its number button sits on it, and the visitor turns to it while standing. */
const MARKS: [number, number][] = [
  [10, 150],
  [100, 10],
  [300, 10],
  [390, 130],
  [300, 234],
  [166, 236],
];
const SEG = 20;

type RoutePoint = { x: number; y: number; s: number };
const GEO = (() => {
  const n = ROUTE.length;
  const pts: RoutePoint[] = [];
  let s = 0;
  let px = 0;
  let py = 0;
  for (let i = 0; i < n; i++) {
    const p0 = ROUTE[(i - 1 + n) % n];
    const p1 = ROUTE[i];
    const p2 = ROUTE[(i + 1) % n];
    const p3 = ROUTE[(i + 2) % n];
    for (let j = 0; j < SEG; j++) {
      const t = j / SEG;
      const t2 = t * t;
      const t3 = t2 * t;
      const cr = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      const x = cr(p0[0], p1[0], p2[0], p3[0]);
      const y = cr(p0[1], p1[1], p2[1], p3[1]);
      if (pts.length) s += Math.hypot(x - px, y - py);
      pts.push({ x, y, s });
      px = x;
      py = y;
    }
  }
  const length = s + Math.hypot(pts[0].x - px, pts[0].y - py);
  const stopS = STOP_ROUTE.map((i) => pts[i * SEG].s);
  const d = `M${pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("L")}Z`;
  return { pts, length, stopS, d };
})();

const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const wrapS = (s: number) => ((s % GEO.length) + GEO.length) % GEO.length;
/** Shortest signed way along the closed route from a to b. */
const routeDelta = (a: number, b: number) => {
  const L = GEO.length;
  let d = wrapS(b - a);
  if (d > L / 2) d -= L;
  return d;
};
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const bump = (t: number) => (t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * t));

function pointAt(s: number) {
  const { pts, length } = GEO;
  const v = wrapS(s);
  let lo = 0;
  let hi = pts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (pts[mid].s <= v) lo = mid;
    else hi = mid - 1;
  }
  const a = pts[lo];
  const b = pts[(lo + 1) % pts.length];
  const sb = lo + 1 < pts.length ? b.s : length;
  const t = sb > a.s ? (v - a.s) / (sb - a.s) : 0;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dx: b.x - a.x, dy: b.y - a.y };
}

/** Nearest place on the route to a plan point, as a distance along it. */
function projectOnRoute(x: number, y: number) {
  const { pts, length } = GEO;
  let best = Infinity;
  let bestS = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const vx = b.x - a.x;
    const vy = b.y - a.y;
    const len2 = vx * vx + vy * vy || 1;
    const t = clamp(((x - a.x) * vx + (y - a.y) * vy) / len2);
    const qx = a.x + vx * t;
    const qy = a.y + vy * t;
    const dist = (qx - x) ** 2 + (qy - y) ** 2;
    if (dist < best) {
      best = dist;
      const sb = i + 1 < pts.length ? b.s : length;
      bestS = a.s + (sb - a.s) * t;
    }
  }
  return bestS;
}

const START = pointAt(GEO.stopS[0]);

/*
 * Styles that utilities cannot say. Panels, text and buttons follow the theme through Tailwind token utilities; the
 * spotlight and accent colours are props (custom properties on the root). The frames are fixed materials (gilt, oak,
 * ebony, limewash), like real frames, and read on both themes.
 */
const STYLES = `
.ml-head{position:absolute;top:7px;width:16px;height:30px;margin-left:-8px;transform-origin:8px 4px}
.ml-head-body{position:absolute;left:3px;top:6px;width:10px;height:17px;border-radius:3px 3px 5px 5px;background:linear-gradient(90deg,#2a2a2e,#5a5a60 55%,#2a2a2e)}
.ml-head-lens{position:absolute;left:2px;top:21px;width:12px;height:5px;border-radius:50%;background:var(--ml-light);box-shadow:0 2px 8px var(--ml-light)}
.ml-head-stem{position:absolute;left:7px;top:0;width:2px;height:7px;background:#4a4a50}
.ml-rail{background:linear-gradient(#55555b,#2f2f34)}
.ml-gilt{background:linear-gradient(135deg,#7a5a22,#d9b563 22%,#a07c34 45%,#ecd08a 68%,#8a6728 88%,#c9a24f)}
.ml-oak{background:linear-gradient(135deg,#4a321f,#86613f 35%,#5e4229 60%,#9a7350 82%,#3e2a19)}
.ml-ebony{background:linear-gradient(135deg,#111113,#3b3b40 40%,#18181b 70%,#2c2c30)}
.ml-lime{background:linear-gradient(135deg,#d9d4c9,#fbfaf6 40%,#e4dfd4 70%,#cfc9bc)}
.ml-frame{box-shadow:0 18px 30px -18px rgba(0,0,0,.6),inset 0 0 0 1px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.25)}
.ml-mat{box-shadow:inset 0 2px 7px rgba(0,0,0,.22),inset 0 0 0 1px rgba(0,0,0,.08)}
.ml-badge{transition:background-color .4s ease,color .4s ease,border-color .4s ease,box-shadow .4s ease}
.ml-badge[data-current]{background:var(--ml-accent);border-color:var(--ml-accent);color:#fff;box-shadow:0 0 0 4px color-mix(in srgb,var(--ml-accent) 22%,transparent)}
.ml-chip{transition:background-color .4s ease,color .4s ease,border-color .4s ease}
[data-ml-section][data-current] .ml-chip{background:var(--ml-accent);border-color:var(--ml-accent);color:#fff}
.ml-label{transition:border-color .5s ease,box-shadow .5s ease}
[data-ml-section][data-current] .ml-label{border-color:color-mix(in srgb,var(--ml-accent) 60%,transparent);box-shadow:0 0 0 1px color-mix(in srgb,var(--ml-accent) 25%,transparent)}
.ml-plan{cursor:grab;touch-action:none;-webkit-user-select:none;user-select:none}
.ml-plan[data-dragging]{cursor:grabbing}
[data-ml-lit]>.ml-still{visibility:hidden}
.ml-art-move{transition:transform .7s cubic-bezier(.3,.7,.2,1)}
.ml-ex:hover .ml-art-knob,.ml-ex:focus-within .ml-art-knob{transform:translateX(18px)}
.ml-ex:hover .ml-art-thumb,.ml-ex:focus-within .ml-art-thumb{transform:translateX(34px)}
.ml-ex:hover .ml-art-tag,.ml-ex:focus-within .ml-art-tag{transform:rotate(-6deg)}
.ml-art-tag{transform-box:fill-box;transform-origin:50% 0}
.ml-art-dot{transition:fill-opacity .5s ease}
.ml-ex:hover .ml-art-dot,.ml-ex:focus-within .ml-art-dot{fill-opacity:1}
.ml-art-path{stroke-dasharray:4 5;transition:stroke-dashoffset 1.2s ease}
.ml-ex:hover .ml-art-path,.ml-ex:focus-within .ml-art-path{stroke-dashoffset:-36}
.ml-ruled{background-image:repeating-linear-gradient(to bottom,transparent 0 31px,color-mix(in srgb,currentColor 11%,transparent) 31px 32px)}
.ml-spine{background:linear-gradient(90deg,transparent,rgba(0,0,0,.14) 45%,rgba(0,0,0,.2) 50%,rgba(0,0,0,.14) 55%,transparent)}
.ml-page{animation:ml-page-in .6s ease both}
@keyframes ml-page-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.ml-leaf{backface-visibility:hidden;background-image:linear-gradient(90deg,rgba(0,0,0,.08),transparent 35%,transparent 80%,rgba(0,0,0,.06))}
.ml-leaf-next{transform-origin:0 50%;animation:ml-leaf-next .8s cubic-bezier(.45,.05,.3,1) forwards}
.ml-leaf-prev{transform-origin:100% 50%;animation:ml-leaf-prev .8s cubic-bezier(.45,.05,.3,1) forwards}
@keyframes ml-leaf-next{0%{transform:rotateY(0);opacity:1}85%{opacity:1}100%{transform:rotateY(-180deg);opacity:0}}
@keyframes ml-leaf-prev{0%{transform:rotateY(0);opacity:1}85%{opacity:1}100%{transform:rotateY(180deg);opacity:0}}
.ml-stub{writing-mode:vertical-rl}
@media (prefers-reduced-motion:reduce){
.ml-badge,.ml-chip,.ml-label,.ml-art-move,.ml-art-dot,.ml-art-path{transition:none}
.ml-page{animation:none}
.ml-leaf-next,.ml-leaf-prev{display:none}
}
`;

/** Ceiling track of a room with its lamp heads (the engine turns the heads toward their light). */
function Track({ count }: { count: number }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-[6] h-10">
      <div className="ml-rail absolute inset-x-3 top-[5px] h-[5px] rounded-full opacity-80 md:inset-x-6" />
      {Array.from({ length: count }, (_, i) => (
        <span key={i} data-ml-head={i} className="ml-head" style={{ left: `${((i + 0.5) / count) * 100}%` }}>
          <span className="ml-head-stem" />
          <span className="ml-head-body" />
          <span className="ml-head-lens" />
        </span>
      ))}
    </div>
  );
}

/** The light layer of a room: a canvas the engine draws on, and a still picture for the first paint / no canvas. */
function LightLayer({ still }: { still: string }) {
  return (
    <>
      <canvas data-ml-light aria-hidden className="pointer-events-none absolute inset-0 z-[5] h-full w-full" />
      <div aria-hidden className="ml-still pointer-events-none absolute inset-0 z-[5]" style={{ backgroundImage: still }} />
    </>
  );
}

const stillPools = (spots: [number, number][]) =>
  spots
    .map(
      ([x, y]) =>
        `radial-gradient(ellipse 22% 34% at ${x}% ${y}%,color-mix(in srgb,var(--ml-light) 26%,transparent),transparent 70%)`,
    )
    .join(",");

/** The four pictures inside the frames: small drawings of each feature (decorative). */
function Artwork({ index }: { index: number }) {
  const accent = "var(--ml-accent)";
  if (index === 0)
    return (
      <svg aria-hidden viewBox="0 0 160 120" className="h-full w-full" fill="none">
        <circle cx="42" cy="14" r="2.5" fill="currentColor" fillOpacity=".5" />
        <rect x="14" y="22" width="56" height="20" rx="10" fill={accent} />
        <rect x="28" y="30" width="28" height="4" rx="2" fill="#fff" fillOpacity=".9" />
        <circle cx="112" cy="14" r="2.5" fill="currentColor" fillOpacity=".5" />
        <rect x="92" y="22" width="40" height="20" rx="10" fill="currentColor" fillOpacity=".18" />
        <circle className="ml-art-move ml-art-knob" cx="102" cy="32" r="7" fill="currentColor" />
        <circle cx="16" cy="62" r="2.5" fill="currentColor" fillOpacity=".5" />
        <line x1="16" y1="76" x2="140" y2="76" stroke="currentColor" strokeOpacity=".25" strokeWidth="4" strokeLinecap="round" />
        <line x1="16" y1="76" x2="66" y2="76" stroke={accent} strokeWidth="4" strokeLinecap="round" />
        <circle className="ml-art-move ml-art-thumb" cx="66" cy="76" r="7.5" fill="currentColor" />
        {[18, 66, 114].map((x) => (
          <g key={x}>
            <rect x={x} y="96" width="30" height="12" rx="1.5" fill="currentColor" fillOpacity=".08" stroke="currentColor" strokeOpacity=".35" />
            <line x1={x + 5} y1="102" x2={x + 22} y2="102" stroke="currentColor" strokeOpacity=".5" strokeWidth="1.5" />
          </g>
        ))}
      </svg>
    );
  if (index === 1)
    return (
      <svg aria-hidden viewBox="0 0 120 150" className="h-full w-full" fill="none">
        <path d="M44 16c-8 0-8 4-8 10s-4 8-8 8c4 0 8 2 8 8s0 10 8 10" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M76 16c8 0 8 4 8 10s4 8 8 8c-4 0-8 2-8 8s0 10-8 10" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="60" cy="34" r="4" fill={accent} />
        <path d="M60 38c0 16-6 22-2 34" stroke="currentColor" strokeOpacity=".55" strokeWidth="1.5" strokeDasharray="3 3" />
        <g className="ml-art-move ml-art-tag">
          <rect x="22" y="72" width="76" height="60" rx="3" fill="currentColor" fillOpacity=".06" stroke="currentColor" strokeOpacity=".55" strokeWidth="1.5" />
          <circle cx="58" cy="80" r="3" stroke="currentColor" strokeOpacity=".55" />
          <rect x="31" y="92" width="44" height="5" rx="1.5" fill="currentColor" fillOpacity=".75" />
          <rect x="31" y="103" width="58" height="3" rx="1.5" fill="currentColor" fillOpacity=".35" />
          <rect x="31" y="111" width="50" height="3" rx="1.5" fill="currentColor" fillOpacity=".35" />
          <rect x="31" y="119" width="22" height="5" rx="2.5" fill={accent} />
        </g>
      </svg>
    );
  if (index === 2)
    return (
      <svg aria-hidden viewBox="0 0 160 100" className="h-full w-full" fill="none">
        {[
          [30, 18, 8],
          [70, 26, 14],
          [110, 12, 20],
          [140, 30, 6],
        ].map(([x, plus, minus], i) => (
          <g key={x}>
            <rect x={x - 7} y={58 - plus} width="6" height={plus} rx="1.5" fill={accent} fillOpacity=".85" />
            <rect x={x + 1} y={58 - minus} width="6" height={minus} rx="1.5" fill="currentColor" fillOpacity=".35" />
            <line x1={x} y1="62" x2={x} y2="68" stroke="currentColor" strokeOpacity=".4" />
            <circle
              className={i === 3 ? "ml-art-dot" : undefined}
              cx={x}
              cy="76"
              r="5"
              fill="currentColor"
              fillOpacity={i === 3 ? 0 : 1}
              stroke="currentColor"
              strokeWidth="2"
            />
            <rect x={x - 9} y="88" width="18" height="3" rx="1.5" fill="currentColor" fillOpacity=".4" />
          </g>
        ))}
        <line x1="14" y1="76" x2="148" y2="76" stroke="currentColor" strokeOpacity=".3" strokeWidth="2" />
      </svg>
    );
  return (
    <svg aria-hidden viewBox="0 0 120 120" className="h-full w-full" fill="none">
      <path
        className="ml-art-path"
        d="M18 100C30 70 64 96 66 70S28 44 44 26s50 4 58 18"
        stroke="currentColor"
        strokeOpacity=".6"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {[
        [18, 100],
        [66, 70],
        [44, 26],
        [102, 44],
      ].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="9" fill={i === 3 ? accent : "currentColor"} />
          <g className={i === 3 ? undefined : "text-card"}>
            <text x={x} y={y + 3.5} textAnchor="middle" fontSize="10" fontFamily="ui-monospace,monospace" fill={i === 3 ? "#fff" : "currentColor"}>
              {i + 1}
            </text>
          </g>
        </g>
      ))}
    </svg>
  );
}

const FRAMES = [
  { material: "ml-gilt", box: "h-[64%] aspect-[4/3]" },
  { material: "ml-oak", box: "h-[90%] aspect-[4/5]" },
  { material: "ml-ebony", box: "h-[56%] aspect-[16/10]" },
  { material: "ml-lime", box: "h-[78%] aspect-square" },
];

/** Guestbook: an open book, two entries a spread; pages turn by click, buttons, or by themselves. */
function Guestbook({
  entries,
  autoplay,
  headingId,
}: {
  entries: MuseumGuestEntry[];
  autoplay: boolean;
  headingId: string;
}) {
  const count = Math.max(1, Math.ceil(entries.length / 2));
  const [state, setState] = React.useState({ spread: 0, turn: 0, dir: 1 });
  const bookRef = React.useRef<HTMLDivElement>(null);
  const lastUser = React.useRef(0);
  const spread = Math.min(state.spread, count - 1);

  const go = React.useCallback(
    (dir: number, user: boolean) => {
      if (user) lastUser.current = performance.now();
      setState((s) => ({ spread: (((s.spread + dir) % count) + count) % count, turn: s.turn + 1, dir }));
    },
    [count],
  );

  React.useEffect(() => {
    const book = bookRef.current;
    if (!book || !autoplay || count < 2) return;
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let inView = false;
    let inside = false;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) inView = e.isIntersecting;
    });
    io.observe(book);
    const enter = () => {
      inside = true;
    };
    const leave = () => {
      inside = false;
    };
    book.addEventListener("pointerenter", enter);
    book.addEventListener("pointerleave", leave);
    book.addEventListener("focusin", enter);
    book.addEventListener("focusout", leave);
    const timer = window.setInterval(() => {
      if (reduceQuery.matches || !inView || inside || document.hidden) return;
      if (performance.now() - lastUser.current < 9000) return;
      go(1, false);
    }, 7500);
    return () => {
      window.clearInterval(timer);
      io.disconnect();
      book.removeEventListener("pointerenter", enter);
      book.removeEventListener("pointerleave", leave);
      book.removeEventListener("focusin", enter);
      book.removeEventListener("focusout", leave);
    };
  }, [autoplay, count, go]);

  const onPage = (dir: number) => () => {
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed && sel.toString().trim()) return;
    go(dir, true);
  };
  const pages = [entries[spread * 2], entries[spread * 2 + 1]];
  const navButton =
    "inline-flex h-10 items-center justify-center gap-2 rounded-md border border-border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-40";

  return (
    <div>
      <div
        ref={bookRef}
        aria-labelledby={headingId}
        role="group"
        className="relative grid grid-cols-1 overflow-hidden rounded-lg border border-border bg-card text-card-foreground shadow-md md:grid-cols-2"
        style={{ perspective: "1800px" }}
      >
        <div aria-hidden className="ml-spine pointer-events-none absolute inset-y-0 left-1/2 z-[1] hidden w-10 -translate-x-1/2 md:block" />
        {pages.map((entry, side) =>
          entry ? (
            <figure
              key={`${spread}-${side}`}
              onClick={onPage(side === 0 ? -1 : 1)}
              className={cn(
                "ml-page ml-ruled relative flex min-h-[260px] cursor-pointer flex-col justify-between px-6 pb-6 pt-7 md:min-h-[300px] md:px-10 md:pb-8 md:pt-10",
                side === 1 && "border-t border-border md:border-l md:border-t-0",
              )}
              style={side === 1 ? { animationDelay: ".12s" } : undefined}
            >
              <blockquote className="font-serif text-xl italic leading-8 md:text-[22px]">“{entry.text}”</blockquote>
              <figcaption className="mt-6 flex items-end justify-between gap-4 text-sm">
                <span>
                  <span className="block font-serif text-base font-semibold not-italic">{entry.name}</span>
                  <span className="text-muted-foreground">{entry.role}</span>
                </span>
                <span className="shrink-0 font-mono text-xs text-muted-foreground">{entry.date}</span>
              </figcaption>
            </figure>
          ) : (
            <div key={`${spread}-${side}`} aria-hidden className="ml-ruled hidden min-h-[300px] md:block" />
          ),
        )}
        {state.turn > 0 ? (
          <div
            key={state.turn}
            aria-hidden
            className={cn(
              "ml-leaf pointer-events-none absolute inset-y-0 z-[2] hidden w-1/2 bg-card md:block",
              state.dir > 0 ? "ml-leaf-next left-1/2" : "ml-leaf-prev left-0",
            )}
          />
        ) : null}
      </div>
      <div className="mt-4 flex items-center justify-between gap-4">
        <button type="button" className={navButton} onClick={() => go(-1, true)} disabled={count < 2} aria-label="Previous page of the guestbook">
          <span aria-hidden>←</span> Previous
        </button>
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
          Page {spread + 1} of {count}
        </p>
        <button type="button" className={navButton} onClick={() => go(1, true)} disabled={count < 2} aria-label="Next page of the guestbook">
          Next <span aria-hidden>→</span>
        </button>
      </div>
    </div>
  );
}

type Lamp = {
  spot: HTMLElement;
  head: HTMLElement | null;
  stop: number;
  ax: number;
  ay: number;
  hx: number;
  hy: number;
  hr: number;
  amx: number;
  amy: number;
  f1: number;
  f2: number;
  ph: number;
  x: number;
  y: number;
  r: number;
  i: number;
  rot: number;
  placed: boolean;
};
type Room = {
  el: HTMLElement;
  canvas: HTMLCanvasElement | null;
  ctx: CanvasRenderingContext2D | null;
  beams: HTMLCanvasElement | null;
  bctx: CanvasRenderingContext2D | null;
  lamps: Lamp[];
  w: number;
  h: number;
  res: number;
  inView: boolean;
  dirty: boolean;
  snap: boolean;
  lost: boolean;
  grab: Lamp | null;
  px: number;
  py: number;
  lastMove: number;
  swellAt: number;
};

/** After the visitor stops moving, a spotlight they took over glides back to its sweep after this long, ms. */
const IDLE_MS = 2600;
/** After the visitor used the plan, the walking visitor starts again after this long, ms. */
const HOLD_MS = 4200;
/** How long the walking visitor stands at each piece, ms. */
const DWELL_MS = 1900;
/** Walking speed on the plan, viewBox units a second. */
const SPEED = 44;
const SWELL_MS = 800;
const FOLLOW_R = 165;
/** While the visitor holds a spotlight, the other lamps of that room dim to this share, so the held one stands out. */
const HELD_DIM = 0.4;
/** The beams are drawn at this fraction of CSS pixels and scaled up: the upscaling softens their edges. */
const BEAM_SCALE = 1 / 8;

/**
 * Landing page template laid out as a museum exhibition: the first screen is the entrance hall with the exhibition
 * title and a floor plan, the features hang on the wall as framed exhibits with wall labels, the reviews are a
 * guestbook and the call to action is the ticket desk. Ceiling spotlights sweep the walls, one follows the pointer;
 * a visitor walks the plan and the plan numbers lead to the pieces.
 */
export default function MuseumLanding({
  productName = DEFAULT_PRODUCT,
  headline = DEFAULT_HEADLINE,
  tagline = DEFAULT_TAGLINE,
  primaryAction = DEFAULT_PRIMARY,
  secondaryAction = DEFAULT_SECONDARY,
  exhibits,
  guestbook = DEFAULT_GUESTBOOK,
  lightColor = "#ffc477",
  accentColor = "#c2410c",
  autoplay = true,
  hint = DEFAULT_HINT,
  className,
}: MuseumLandingProps) {
  const uid = React.useId().replace(/:/g, "");
  const headingId = `ml-${uid}-h1`;
  const planHeadingId = `ml-${uid}-plan`;
  const planBodyId = `ml-${uid}-planbody`;
  const hallHeadingId = `ml-${uid}-hall`;
  const bookHeadingId = `ml-${uid}-book`;
  const deskHeadingId = `ml-${uid}-desk`;
  const rootRef = React.useRef<HTMLElement>(null);
  const liveRef = React.useRef<HTMLParagraphElement>(null);
  const [planOpen, setPlanOpen] = React.useState(true);

  const pieces = React.useMemo(
    () => DEFAULT_EXHIBITS.map((fallback, i) => (exhibits && exhibits[i]) || fallback),
    [exhibits],
  );
  const stopTitles = React.useMemo(() => [...pieces.map((p) => p.title), "Guestbook", "Ticket desk"], [pieces]);
  const titlesKey = stopTitles.join("\u0001");

  React.useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const titles = titlesKey.split("\u0001");
    const all = <T extends Element>(selector: string) => Array.from(root.querySelectorAll<T>(selector));
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
    let reduced = reduceQuery.matches;

    const plan = root.querySelector<HTMLElement>("[data-ml-plan]");
    const visitor = root.querySelector<SVGGElement>("[data-ml-visitor]");
    const face = root.querySelector<SVGGElement>("[data-ml-face]");
    const badges = all<HTMLButtonElement>("[data-ml-go]");
    const sections = new Map<number, HTMLElement>();
    all<HTMLElement>("[data-ml-section]").forEach((el) => sections.set(Number(el.dataset.mlSection), el));
    const readState = root.querySelector<HTMLElement>("[data-ml-read-state]");
    const readNo = root.querySelector<HTMLElement>("[data-ml-read-no]");
    const readTitle = root.querySelector<HTMLElement>("[data-ml-read-title]");
    const live = liveRef.current;

    // --- colours: the spotlight colour and whether the theme is light (multiply a dim) or dark (screen a glow) ------
    const probe = document.createElement("canvas");
    probe.width = probe.height = 1;
    let pctx: CanvasRenderingContext2D | null = null;
    try {
      pctx = probe.getContext("2d", { willReadFrequently: true });
    } catch {
      pctx = null;
    }
    const rgbaOf = (css: string): [number, number, number, number] | null => {
      if (!pctx || !css) return null;
      pctx.clearRect(0, 0, 1, 1);
      pctx.fillStyle = "rgba(0,0,0,0)";
      pctx.fillStyle = css;
      pctx.fillRect(0, 0, 1, 1);
      const d = pctx.getImageData(0, 0, 1, 1).data;
      return [d[0], d[1], d[2], d[3]];
    };
    const lightRgb = (() => {
      const c = rgbaOf(getComputedStyle(root).getPropertyValue("--ml-light").trim());
      return c && c[3] > 0 ? `${c[0]},${c[1]},${c[2]}` : "255,196,119";
    })();
    let lightTheme = true;
    const readTheme = () => {
      let el: HTMLElement | null = root;
      let c: [number, number, number, number] | null = null;
      while (el) {
        c = rgbaOf(getComputedStyle(el).backgroundColor);
        if (c && c[3] > 0) break;
        el = el.parentElement;
      }
      const next = c && c[3] > 0 ? (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255 > 0.45 : !darkQuery.matches;
      if (next === lightTheme && rooms.length && rooms[0].canvas?.style.mixBlendMode) return;
      lightTheme = next;
      for (const room of rooms) {
        if (room.canvas) room.canvas.style.mixBlendMode = lightTheme ? "multiply" : "screen";
        room.dirty = true;
      }
      poke();
    };

    // --- rooms and their lamps ---------------------------------------------------------------------------------
    const rooms: Room[] = all<HTMLElement>("[data-ml-room]").map((el) => {
      const canvas = el.querySelector<HTMLCanvasElement>(":scope > canvas[data-ml-light]");
      let ctx: CanvasRenderingContext2D | null = null;
      try {
        ctx = canvas ? canvas.getContext("2d") : null;
      } catch {
        ctx = null;
      }
      let beams: HTMLCanvasElement | null = null;
      let bctx: CanvasRenderingContext2D | null = null;
      if (ctx) {
        beams = document.createElement("canvas");
        try {
          bctx = beams.getContext("2d");
        } catch {
          bctx = null;
        }
      }
      const heads = Array.from(el.querySelectorAll<HTMLElement>("[data-ml-head]"));
      const spots = Array.from(el.querySelectorAll<HTMLElement>("[data-ml-spot]")).sort(
        (a, b) => Number(a.dataset.mlSpot) - Number(b.dataset.mlSpot),
      );
      const lamps: Lamp[] = spots.map((spot, i) => ({
        spot,
        head: heads[i] ?? null,
        stop: spot.dataset.mlSpotStop !== undefined ? Number(spot.dataset.mlSpotStop) : -1,
        ax: 0,
        ay: 30,
        hx: 0,
        hy: 0,
        hr: 120,
        amx: 0,
        amy: 0,
        f1: (Math.PI * 2) / (5.6 + (i % 4) * 0.9),
        f2: (Math.PI * 2) / (4.3 + (i % 3) * 0.8),
        ph: i * 2.1 + el.offsetTop * 0.001,
        x: 0,
        y: 0,
        r: 120,
        i: 0.8,
        rot: 0,
        placed: false,
      }));
      return {
        el,
        canvas,
        ctx,
        beams,
        bctx,
        lamps,
        w: 0,
        h: 0,
        res: 1,
        inView: false,
        dirty: true,
        snap: true,
        lost: false,
        grab: null,
        px: 0,
        py: 0,
        lastMove: 0,
        swellAt: 0,
      };
    });

    /** Element box in the room's own CSS pixels: a preview scaled with CSS zoom or transform is divided out. */
    const roomBox = (room: Room) => {
      const box = room.el.getBoundingClientRect();
      const scale = room.el.offsetWidth > 0 && box.width > 0 ? box.width / room.el.offsetWidth : 1;
      return { box, scale };
    };
    const measureRoom = (room: Room) => {
      const { box, scale } = roomBox(room);
      room.w = room.el.offsetWidth;
      room.h = room.el.offsetHeight;
      room.res = Math.max(0.5, Math.min(window.devicePixelRatio || 1, 2) * 0.5);
      if (room.canvas) {
        const cw = Math.max(1, Math.round(room.w * room.res));
        const ch = Math.max(1, Math.round(room.h * room.res));
        if (room.canvas.width !== cw) room.canvas.width = cw;
        if (room.canvas.height !== ch) room.canvas.height = ch;
      }
      if (room.beams) {
        const bw = Math.ceil(room.w * BEAM_SCALE) + 1;
        const bh = Math.ceil(room.h * BEAM_SCALE) + 1;
        if (room.beams.width !== bw) room.beams.width = bw;
        if (room.beams.height !== bh) room.beams.height = bh;
      }
      const n = room.lamps.length;
      room.lamps.forEach((lamp, i) => {
        const r = lamp.spot.getBoundingClientRect();
        const sx = (r.left - box.left) / scale;
        const sy = (r.top - box.top) / scale;
        const sw = r.width / scale;
        const sh = r.height / scale;
        lamp.hx = sx + sw / 2;
        lamp.hy = sy + sh / 2;
        lamp.hr = clamp(Math.sqrt(Math.max(1, sw * sh)) * 0.64, 90, 190);
        lamp.amx = Math.min(sw * 0.45, 170);
        lamp.amy = Math.min(sh * 0.3, 60);
        lamp.ax = ((i + 0.5) / n) * room.w;
        lamp.ay = 30;
        if (!lamp.placed) {
          lamp.x = lamp.hx;
          lamp.y = lamp.hy;
          lamp.r = lamp.hr;
          lamp.placed = true;
        }
      });
      room.dirty = true;
      room.snap = true;
    };
    const toRoom = (room: Room, clientX: number, clientY: number) => {
      const { box, scale } = roomBox(room);
      return { x: (clientX - box.left) / scale, y: (clientY - box.top) / scale };
    };
    const lampNear = (room: Room, x: number) => {
      let best: Lamp | null = null;
      let bestD = Infinity;
      for (const lamp of room.lamps) {
        const d = Math.abs(lamp.ax - x);
        if (d < bestD) {
          bestD = d;
          best = lamp;
        }
      }
      return best;
    };

    // --- the visitor on the plan -------------------------------------------------------------------------------
    type Walk =
      | { mode: "walk" }
      | { mode: "dwell"; until: number; stop: number }
      | { mode: "hold"; until: number }
      | { mode: "goto"; from: number; delta: number; t0: number; dur: number; stop: number };
    let vs = GEO.stopS[0];
    let walk: Walk = { mode: "dwell", until: performance.now() + DWELL_MS, stop: 0 };
    let current = 0;
    const canWalk = () => autoplay && !reduced;

    const setReadout = (state: string, k: number) => {
      if (readState) readState.textContent = state;
      if (readNo) readNo.textContent = NUMBERS[k];
      if (readTitle) readTitle.textContent = titles[k] ?? "";
    };
    const setCurrent = (k: number, user: boolean) => {
      if (k !== current) {
        current = k;
        badges.forEach((b) => {
          if (Number(b.dataset.mlGo) === k) b.setAttribute("data-current", "");
          else b.removeAttribute("data-current");
        });
        sections.forEach((el, i) => {
          if (i === k) el.setAttribute("data-current", "");
          else el.removeAttribute("data-current");
        });
        for (const room of rooms) room.dirty = true;
      }
      setReadout("Now at", k);
      if (user && live) live.textContent = `Stop ${NUMBERS[k]}: ${titles[k] ?? ""}`;
    };
    const nextStopAhead = (s: number) => {
      let best = 0;
      let bestD = Infinity;
      GEO.stopS.forEach((ss, k) => {
        let d = wrapS(ss - s);
        if (d < 0.5) d += GEO.length;
        if (d < bestD) {
          bestD = d;
          best = k;
        }
      });
      return { k: best, d: bestD };
    };
    const nearestStop = (s: number) => {
      let best = 0;
      let bestD = Infinity;
      GEO.stopS.forEach((ss, k) => {
        const d = Math.abs(routeDelta(s, ss));
        if (d < bestD) {
          bestD = d;
          best = k;
        }
      });
      return { k: best, d: bestD };
    };
    let faceDeg = 0;
    const placeVisitor = (facing: number | null) => {
      if (!visitor) return;
      const p = pointAt(vs);
      visitor.setAttribute("transform", `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})`);
      let deg: number;
      if (facing !== null) deg = (Math.atan2(MARKS[facing][1] - p.y, MARKS[facing][0] - p.x) * 180) / Math.PI;
      else deg = (Math.atan2(p.dy, p.dx) * 180) / Math.PI;
      if (Math.abs(deg - faceDeg) > 0.2 && face) {
        faceDeg = deg;
        face.setAttribute("transform", `rotate(${deg.toFixed(1)})`);
      }
    };
    const goTo = (k: number, user: boolean) => {
      setCurrent(k, user);
      const target = GEO.stopS[k];
      const delta = routeDelta(vs, target);
      const now = performance.now();
      if (reduced || Math.abs(delta) < 1) {
        vs = target;
        walk = { mode: "hold", until: now + HOLD_MS };
        placeVisitor(k);
      } else {
        walk = { mode: "goto", from: vs, delta, t0: now, dur: clamp(Math.abs(delta) / 260, 0.45, 1.3) * 1000, stop: k };
      }
      poke();
    };
    /** Advances the visitor; true while it moves under its own animation (needs frames). */
    const stepVisitor = (now: number, dt: number) => {
      if (drag) return false;
      if (walk.mode === "goto") {
        const k = clamp((now - walk.t0) / walk.dur);
        vs = wrapS(walk.from + walk.delta * easeInOut(k));
        if (k >= 1) {
          const stop = walk.stop;
          vs = GEO.stopS[stop];
          walk = { mode: "hold", until: now + HOLD_MS };
          placeVisitor(stop);
          return false;
        }
        placeVisitor(null);
        return true;
      }
      if (!canWalk()) return false;
      if (walk.mode === "hold") {
        if (now >= walk.until) {
          const n = nearestStop(vs);
          walk = { mode: "dwell", until: now + 700, stop: n.k };
        }
        return false;
      }
      if (walk.mode === "dwell") {
        if (now >= walk.until) {
          walk = { mode: "walk" };
          const next = nextStopAhead(vs);
          setReadout("Next", next.k);
        }
        return false;
      }
      const next = nextStopAhead(vs);
      const step = SPEED * dt;
      if (step >= next.d) {
        vs = GEO.stopS[next.k];
        walk = { mode: "dwell", until: now + DWELL_MS, stop: next.k };
        setCurrent(next.k, false);
        placeVisitor(next.k);
      } else {
        vs = wrapS(vs + step);
        placeVisitor(null);
      }
      return false;
    };

    // --- frames ------------------------------------------------------------------------------------------------
    let raf = 0;
    let last = 0;
    let animT = 0;
    let rootInView = true;
    let pageVisible = !document.hidden;
    let settleUntil = 0;
    const sweeping = () => autoplay && !reduced;

    const lampIntensity = (lamp: Lamp) => {
      if (lamp.stop < 0) return 0.85;
      if (lamp.stop === current) return 1;
      return lamp.stop >= 4 ? 0.7 : 0.55;
    };
    const stepRoom = (room: Room, now: number, dt: number) => {
      if (!room.inView) return false;
      if (room.grab && now - room.lastMove > IDLE_MS) room.grab = null;
      let busy = false;
      let swell = 0;
      if (room.swellAt) {
        const t = (now - room.swellAt) / SWELL_MS;
        if (t >= 1) room.swellAt = 0;
        else {
          swell = bump(t);
          busy = true;
        }
      }
      const snap = room.snap;
      room.snap = false;
      const sw = sweeping();
      for (const lamp of room.lamps) {
        const grabbed = lamp === room.grab;
        let tx: number;
        let ty: number;
        let tr: number;
        let ti: number;
        if (grabbed) {
          tx = room.px;
          ty = room.py;
          tr = FOLLOW_R * (1 + 0.3 * swell);
          ti = Math.min(1.15, 1 + 0.15 * swell);
        } else {
          tx = lamp.hx + (sw ? lamp.amx * Math.sin(animT * lamp.f1 + lamp.ph) : 0);
          ty = lamp.hy + (sw ? lamp.amy * Math.sin(animT * lamp.f2 + lamp.ph * 1.3) : 0);
          tr = lamp.hr;
          ti = lampIntensity(lamp) * (room.grab ? HELD_DIM : 1);
        }
        const rate = grabbed ? (reduced ? 30 : 13) : reduced ? 10 : 2.6;
        const k = snap ? 1 : 1 - Math.exp(-dt * rate);
        const dx = tx - lamp.x;
        const dy = ty - lamp.y;
        const dr = tr - lamp.r;
        const di = ti - lamp.i;
        lamp.x += dx * k;
        lamp.y += dy * k;
        lamp.r += dr * k;
        lamp.i += di * Math.min(1, snap ? 1 : 1 - Math.exp(-dt * 3));
        if (Math.abs(dx) > 0.3 || Math.abs(dy) > 0.3 || Math.abs(dr) > 0.3 || Math.abs(di) > 0.004) busy = true;
        if (lamp.head) {
          const rot = (-Math.atan2(lamp.x - lamp.ax, Math.max(1, lamp.y - lamp.ay)) * 180) / Math.PI;
          if (Math.abs(rot - lamp.rot) > 0.15) {
            lamp.rot = rot;
            lamp.head.style.transform = `rotate(${rot.toFixed(1)}deg)`;
          }
        }
      }
      if (busy || sw) room.dirty = true;
      return busy;
    };

    const beam = (ctx: CanvasRenderingContext2D, lamp: Lamp, a0: number, a1: number) => {
      const dx = lamp.x - lamp.ax;
      const dy = lamp.y - lamp.ay;
      const len = Math.hypot(dx, dy);
      if (len < 4) return;
      const nx = -dy / len;
      const ny = dx / len;
      const fade = clamp(1 - (len - 380) / 640, 0.12, 1);
      // a wide cone and a brighter core; the low-resolution layer they are drawn on softens the edges
      for (const [wide, share] of [
        [0.9, 0.6],
        [0.5, 0.4],
      ]) {
        const half = lamp.r * wide;
        const g = ctx.createLinearGradient(lamp.ax, lamp.ay, lamp.x, lamp.y);
        g.addColorStop(0, `rgba(${lightRgb},${(a0 * fade * share).toFixed(3)})`);
        g.addColorStop(1, `rgba(${lightRgb},${(a1 * fade * share).toFixed(3)})`);
        ctx.beginPath();
        ctx.moveTo(lamp.ax + nx * 6, lamp.ay + ny * 6);
        ctx.lineTo(lamp.x + nx * half, lamp.y + ny * half);
        ctx.lineTo(lamp.x - nx * half, lamp.y - ny * half);
        ctx.lineTo(lamp.ax - nx * 6, lamp.ay - ny * 6);
        ctx.closePath();
        ctx.fillStyle = g;
        ctx.fill();
      }
    };
    const pool = (ctx: CanvasRenderingContext2D, lamp: Lamp, a: number, edge: number) => {
      const angle = Math.atan2(lamp.y - lamp.ay, lamp.x - lamp.ax);
      ctx.save();
      ctx.translate(lamp.x, lamp.y);
      ctx.rotate(angle);
      ctx.scale(1.16, 1);
      const r = lamp.r;
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, `rgba(${lightRgb},${a.toFixed(3)})`);
      g.addColorStop(0.45, `rgba(${lightRgb},${(a * 0.93).toFixed(3)})`);
      g.addColorStop(edge, `rgba(${lightRgb},${(a * 0.45).toFixed(3)})`);
      g.addColorStop(1, `rgba(${lightRgb},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    };
    const drawBeams = (room: Room) => {
      const b = room.bctx;
      if (!b || !room.beams) return false;
      b.setTransform(1, 0, 0, 1, 0, 0);
      b.globalCompositeOperation = "source-over";
      b.clearRect(0, 0, room.beams.width, room.beams.height);
      b.setTransform(BEAM_SCALE, 0, 0, BEAM_SCALE, 0, 0);
      b.globalCompositeOperation = lightTheme ? "source-over" : "lighter";
      for (const lamp of room.lamps) {
        if (lightTheme) beam(b, lamp, 0.22 * lamp.i, 0.6 * lamp.i);
        else beam(b, lamp, 0.07 * lamp.i, 0.16 * lamp.i);
      }
      return true;
    };
    const drawRoom = (room: Room) => {
      const ctx = room.ctx;
      if (!ctx || room.lost || !room.w) return;
      room.dirty = false;
      ctx.setTransform(room.res, 0, 0, room.res, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, room.w, room.h);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      const softBeams = drawBeams(room);
      const beamsW = room.beams ? room.beams.width / BEAM_SCALE : 0;
      const beamsH = room.beams ? room.beams.height / BEAM_SCALE : 0;
      if (lightTheme) {
        // white cube: the wall is dimmed (multiply), every lamp cuts its light out of the dim
        ctx.fillStyle = "rgba(40,28,14,0.27)";
        ctx.fillRect(0, 0, room.w, room.h);
        ctx.globalCompositeOperation = "destination-out";
        if (softBeams && room.beams) ctx.drawImage(room.beams, 0, 0, beamsW, beamsH);
        else for (const lamp of room.lamps) beam(ctx, lamp, 0.22 * lamp.i, 0.6 * lamp.i);
        for (const lamp of room.lamps) pool(ctx, lamp, Math.min(1, lamp.i), 0.8);
        ctx.globalCompositeOperation = "source-over";
        for (const lamp of room.lamps) pool(ctx, lamp, (lamp === room.grab ? 0.55 : 0.22) * Math.min(1, lamp.i), 0.75);
      } else {
        // dark hall: light is added (screen), overlapping pools add up
        ctx.globalCompositeOperation = "lighter";
        if (softBeams && room.beams) ctx.drawImage(room.beams, 0, 0, beamsW, beamsH);
        else for (const lamp of room.lamps) beam(ctx, lamp, 0.07 * lamp.i, 0.16 * lamp.i);
        for (const lamp of room.lamps) pool(ctx, lamp, 0.3 * lamp.i, 0.78);
      }
      ctx.globalCompositeOperation = "source-over";
      if (room.el.dataset.mlLit === undefined) room.el.dataset.mlLit = "";
    };

    function frame(now: number) {
      raf = 0;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      if (sweeping()) animT += dt;
      let busy = sweeping();
      if (stepVisitor(now, dt)) busy = true;
      if (canWalk()) busy = true;
      for (const room of rooms) if (stepRoom(room, now, dt)) busy = true;
      for (const room of rooms) if (room.inView && room.dirty) drawRoom(room);
      if ((busy || now < settleUntil) && rootInView && pageVisible) raf = requestAnimationFrame(frame);
      else last = 0;
    }
    function poke() {
      settleUntil = performance.now() + 600;
      if (!raf && rootInView && pageVisible) raf = requestAnimationFrame(frame);
    }

    // --- input -------------------------------------------------------------------------------------------------
    let drag: { id: number } | null = null;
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
    const planPoint = (clientX: number, clientY: number) => {
      // the plan box and the pointer are both in client pixels, so a scaled preview cancels out
      const r = plan!.getBoundingClientRect();
      return { x: ((clientX - r.left) / Math.max(1, r.width)) * VB_W, y: ((clientY - r.top) / Math.max(1, r.height)) * VB_H };
    };
    const dragTo = (clientX: number, clientY: number, user: boolean) => {
      const p = planPoint(clientX, clientY);
      vs = projectOnRoute(p.x, p.y);
      const n = nearestStop(vs);
      if (n.d < 22) {
        if (n.k !== current) setCurrent(n.k, user);
        placeVisitor(n.k);
      } else {
        placeVisitor(null);
        setReadout("Next", nextStopAhead(vs).k);
      }
      walk = { mode: "hold", until: performance.now() + HOLD_MS };
    };
    const aimAt = (room: Room, x: number, y: number, swell: boolean) => {
      const lamp = lampNear(room, x);
      if (!lamp) return;
      const now = performance.now();
      room.grab = lamp;
      room.px = x;
      room.py = y;
      room.lastMove = now;
      if (swell) room.swellAt = now;
      for (const other of rooms) if (other !== room && other.grab) other.grab = null;
      poke();
    };
    const roomOf = (target: EventTarget | null) => {
      const el = target instanceof Element ? target.closest<HTMLElement>("[data-ml-room]") : null;
      return el ? rooms.find((r) => r.el === el) ?? null : null;
    };
    const interactive = (target: EventTarget | null) =>
      target instanceof Element && !!target.closest("a,button,input,select,textarea,label,[data-ml-plan],[role=button]");

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (plan && target && plan.contains(target) && !target.closest("button")) {
        if (e.button !== 0) return;
        drag = { id: e.pointerId };
        try {
          plan.setPointerCapture(e.pointerId);
        } catch {
          /* capture is a nicety */
        }
        plan.setAttribute("data-dragging", "");
        lockSelect();
        if (e.pointerType === "mouse") e.preventDefault();
        dragTo(e.clientX, e.clientY, true);
        poke();
        return;
      }
      if (e.pointerType !== "mouse" && !interactive(target)) {
        const room = roomOf(target);
        if (room) {
          const p = toRoom(room, e.clientX, e.clientY);
          aimAt(room, p.x, p.y, true);
        }
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (drag) {
        if (e.pointerId === drag.id) dragTo(e.clientX, e.clientY, true);
        return;
      }
      const room = roomOf(e.target);
      if (!room) {
        for (const r of rooms) r.grab = null;
        return;
      }
      const p = toRoom(room, e.clientX, e.clientY);
      aimAt(room, p.x, p.y, false);
    };
    const endDrag = (e: Event) => {
      if (!drag) return;
      if ("pointerId" in e && (e as PointerEvent).pointerId !== drag.id) return;
      drag = null;
      plan?.removeAttribute("data-dragging");
      unlockSelect();
      const n = nearestStop(vs);
      if (n.d < 22) {
        vs = GEO.stopS[n.k];
        placeVisitor(n.k);
      }
      walk = { mode: "hold", until: performance.now() + HOLD_MS };
      poke();
    };
    const onPointerLeave = () => {
      // the pointer left the page: the lamps it held go back to their sweep a moment later
      const soon = performance.now() - IDLE_MS + 900;
      for (const room of rooms) if (room.grab) room.lastMove = Math.min(room.lastMove, soon);
    };

    const scrollToEl = (el: HTMLElement) => {
      const behavior: ScrollBehavior = reduced ? "auto" : "smooth";
      let parent = el.parentElement;
      while (parent && parent !== document.body && parent !== document.documentElement) {
        const st = getComputedStyle(parent);
        if (/(auto|scroll)/.test(st.overflowY) && parent.scrollHeight > parent.clientHeight + 1) break;
        parent = parent.parentElement;
      }
      const r = el.getBoundingClientRect();
      if (parent && parent !== document.body && parent !== document.documentElement) {
        const pr = parent.getBoundingClientRect();
        const scale = parent.offsetWidth > 0 && pr.width > 0 ? pr.width / parent.offsetWidth : 1;
        const h = r.height / scale;
        const offset = (r.top - pr.top) / scale - Math.max(16, (parent.clientHeight - h) / 2);
        parent.scrollTo({ top: parent.scrollTop + offset, behavior });
      } else {
        const top = window.scrollY + r.top - Math.max(16, (window.innerHeight - r.height) / 2);
        window.scrollTo({ top: Math.max(0, top), behavior });
      }
    };
    const focusTarget = (k: number) => {
      const heading = root.querySelector<HTMLElement>(`[data-ml-target="${k}"]`);
      heading?.focus({ preventScroll: true });
    };

    const onClick = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (!target) return;
      const keyboard = e.detail === 0;
      const go = target.closest<HTMLElement>("[data-ml-go]");
      if (go) {
        const k = Number(go.dataset.mlGo);
        goTo(k, true);
        const section = sections.get(k);
        if (section) scrollToEl(section);
        if (keyboard) focusTarget(k);
        return;
      }
      const step = target.closest<HTMLElement>("[data-ml-step]");
      if (step) {
        const base = current < 0 ? 0 : current;
        goTo((base + Number(step.dataset.mlStep) + STOP_COUNT) % STOP_COUNT, true);
        return;
      }
      const mark = target.closest<HTMLElement>("[data-ml-mark]");
      if (mark) {
        goTo(Number(mark.dataset.mlMark), true);
        return;
      }
      const planLink = target.closest<HTMLElement>("[data-ml-plan-link]");
      if (planLink) {
        const card = root.querySelector<HTMLElement>("[data-ml-plan-card]");
        if (card) scrollToEl(card);
        if (keyboard) root.querySelector<HTMLElement>(`#${CSS.escape(planHeadingId)}`)?.focus({ preventScroll: true });
        return;
      }
      if (interactive(target)) return;
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed && sel.toString().trim()) return;
      const room = roomOf(target);
      if (room) {
        const p = toRoom(room, e.clientX, e.clientY);
        aimAt(room, p.x, p.y, true);
      }
      const piece = target.closest<HTMLElement>("[data-ml-section]");
      if (piece) {
        const k = Number(piece.dataset.mlSection);
        if (k !== current) goTo(k, true);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.dataset || target.dataset.mlGo === undefined) return;
      const i = badges.indexOf(target as HTMLButtonElement);
      if (i < 0) return;
      let next = -1;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % badges.length;
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i - 1 + badges.length) % badges.length;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = badges.length - 1;
      if (next < 0) return;
      e.preventDefault();
      badges[next].focus();
      goTo(Number(badges[next].dataset.mlGo), true);
    };
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || !target.matches(":focus-visible")) return;
      const room = roomOf(target);
      if (room) {
        const { box, scale } = roomBox(room);
        const r = target.getBoundingClientRect();
        aimAt(room, (r.left + r.width / 2 - box.left) / scale, (r.top + r.height / 2 - box.top) / scale, false);
      }
      const piece = target.closest<HTMLElement>("[data-ml-section]");
      if (piece && target.dataset.mlMark === undefined) {
        const k = Number(piece.dataset.mlSection);
        if (k !== current) setCurrent(k, false);
      }
    };

    const onReduce = () => {
      reduced = reduceQuery.matches;
      for (const room of rooms) room.snap = true;
      poke();
    };
    const onVisibility = () => {
      pageVisible = !document.hidden;
      last = 0;
      if (pageVisible) poke();
      else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    const onContextLost = (room: Room) => (e: Event) => {
      e.preventDefault();
      room.lost = true;
      delete room.el.dataset.mlLit;
    };
    const onContextRestored = (room: Room) => () => {
      room.lost = false;
      room.dirty = true;
      poke();
    };
    const lostHandlers = rooms.map((room) => {
      const lost = onContextLost(room);
      const restored = onContextRestored(room);
      room.canvas?.addEventListener("contextlost", lost);
      room.canvas?.addEventListener("contextrestored", restored);
      return { room, lost, restored };
    });

    let measureFrame = 0;
    const resize = new ResizeObserver(() => {
      if (measureFrame) return;
      measureFrame = requestAnimationFrame(() => {
        measureFrame = 0;
        rooms.forEach(measureRoom);
        poke();
      });
    });
    rooms.forEach((room) => resize.observe(room.el));
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === root) rootInView = entry.isIntersecting;
          const room = rooms.find((r) => r.el === entry.target);
          if (room) {
            if (entry.isIntersecting && !room.inView) room.snap = true;
            room.inView = entry.isIntersecting;
            room.dirty = true;
          }
        }
        if (rootInView) poke();
      },
      { rootMargin: "120px" },
    );
    io.observe(root);
    rooms.forEach((room) => io.observe(room.el));
    const themeWatch = new MutationObserver(readTheme);
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    if (document.body) themeWatch.observe(document.body, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });

    rooms.forEach(measureRoom);
    readTheme();
    placeVisitor(0);
    setReadout("Now at", 0);
    document.fonts?.ready
      .then(() => {
        rooms.forEach(measureRoom);
        poke();
      })
      .catch(() => undefined);

    reduceQuery.addEventListener("change", onReduce);
    darkQuery.addEventListener("change", readTheme);
    document.addEventListener("visibilitychange", onVisibility);
    root.addEventListener("pointerdown", onPointerDown);
    root.addEventListener("pointermove", onPointerMove, { passive: true });
    root.addEventListener("pointerup", endDrag);
    root.addEventListener("pointercancel", endDrag);
    root.addEventListener("lostpointercapture", endDrag);
    root.addEventListener("pointerleave", onPointerLeave);
    root.addEventListener("click", onClick);
    root.addEventListener("keydown", onKeyDown);
    root.addEventListener("focusin", onFocusIn);
    poke();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      if (measureFrame) cancelAnimationFrame(measureFrame);
      resize.disconnect();
      io.disconnect();
      themeWatch.disconnect();
      unlockSelect();
      lostHandlers.forEach(({ room, lost, restored }) => {
        room.canvas?.removeEventListener("contextlost", lost);
        room.canvas?.removeEventListener("contextrestored", restored);
      });
      reduceQuery.removeEventListener("change", onReduce);
      darkQuery.removeEventListener("change", readTheme);
      document.removeEventListener("visibilitychange", onVisibility);
      root.removeEventListener("pointerdown", onPointerDown);
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerup", endDrag);
      root.removeEventListener("pointercancel", endDrag);
      root.removeEventListener("lostpointercapture", endDrag);
      root.removeEventListener("pointerleave", onPointerLeave);
      root.removeEventListener("click", onClick);
      root.removeEventListener("keydown", onKeyDown);
      root.removeEventListener("focusin", onFocusIn);
    };
  }, [autoplay, lightColor, titlesKey, planHeadingId]);

  const rootStyle = { "--ml-light": lightColor, "--ml-accent": accentColor } as React.CSSProperties;
  const button =
    "inline-flex h-11 items-center justify-center rounded-md px-5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
  const eyebrow = "font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground";
  const roomTouch = { touchAction: "pan-y pinch-zoom" } as React.CSSProperties;

  return (
    <section
      ref={rootRef}
      aria-labelledby={headingId}
      className={cn("ml-root relative isolate flex min-h-full w-full flex-col overflow-hidden bg-background font-sans text-foreground", className)}
      style={rootStyle}
    >
      <style>{STYLES}</style>
      <p ref={liveRef} aria-live="polite" className="sr-only" />

      {/* header */}
      <header className="relative z-[7] border-b border-border">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-4 md:gap-6 md:px-8">
          <a href="#" className="flex shrink-0 items-center gap-2.5 rounded-sm font-serif text-lg font-semibold tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
              <path d="M3 9.5 12 4l9 5.5H3Z" />
              <path d="M5.5 10v8M10 10v8M14 10v8M18.5 10v8M3 20.5h18" strokeLinecap="round" />
            </svg>
            {productName}
          </a>
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {NAV.map((item) => (
              <a
                key={item}
                href="#"
                className="rounded-sm px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {item}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <a
              href="#"
              className="hidden h-9 items-center rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex"
            >
              Sign in
            </a>
            <a href={primaryAction.href} className={cn(button, "h-9 whitespace-nowrap bg-primary px-4 text-primary-foreground hover:bg-primary/90")}>
              {primaryAction.label}
            </a>
          </div>
        </div>
      </header>

      {/* Hall 1: the entrance hall */}
      <div data-ml-room="hero" className="relative isolate" style={roomTouch}>
        <LightLayer still={stillPools([[24, 36], [30, 70], [76, 52]])} />
        <Track count={3} />
        <div className="relative mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 px-4 pb-14 pt-16 md:min-h-[600px] md:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] md:gap-12 md:px-8 md:pb-16 md:pt-20">
          <div>
            <p className={eyebrow}>Hall 1 · Permanent exhibition</p>
            <div data-ml-spot="0" className="mt-4">
              <h1 id={headingId} className="max-w-[12ch] font-serif text-5xl font-semibold leading-[1.02] tracking-tight md:text-6xl">
                {headline}
              </h1>
            </div>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">{tagline}</p>
            <div data-ml-spot="1" className="mt-8 flex flex-wrap items-center gap-3">
              <a href={primaryAction.href} className={cn(button, "bg-primary text-primary-foreground hover:bg-primary/90")}>
                {primaryAction.label}
              </a>
              <a href={secondaryAction.href} className={cn(button, "border border-border bg-background text-foreground hover:bg-muted")}>
                {secondaryAction.label}
              </a>
            </div>
            {hint ? (
              <p className="mt-6 flex max-w-xl items-start gap-2.5 text-[13px] leading-snug text-muted-foreground">
                <span aria-hidden className="mt-[5px] size-2 shrink-0 rounded-full bg-[var(--ml-accent)]" />
                {hint}
              </p>
            ) : null}
          </div>

          {/* floor plan with the audio guide */}
          <div
            data-ml-spot="2"
            data-ml-plan-card
            className="relative rounded-xl border border-border bg-card p-4 text-card-foreground shadow-sm md:p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id={planHeadingId} tabIndex={-1} className={cn(eyebrow, "rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring")}>
                Floor plan · Hall 1
              </h2>
              <button
                type="button"
                aria-expanded={planOpen}
                aria-controls={planBodyId}
                onClick={() => setPlanOpen((open) => !open)}
                className="rounded-md border border-border px-2.5 py-1 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden"
              >
                {planOpen ? "Hide plan" : "Show plan"}
              </button>
            </div>
            <div id={planBodyId} className={cn(planOpen ? "block" : "hidden", "md:block")}>
              <div className="mt-2 px-3 py-3.5">
                <div data-ml-plan role="group" aria-labelledby={planHeadingId} className="ml-plan relative aspect-[400/260] w-full">
                  <svg aria-hidden viewBox={`0 0 ${VB_W} ${VB_H}`} className="absolute inset-0 h-full w-full overflow-visible" fill="none">
                    <rect x="10" y="10" width="380" height="240" fill="currentColor" fillOpacity=".035" />
                    <path d="M90 250H390V10H10V250H40" stroke="currentColor" strokeWidth="5" strokeLinejoin="miter" />
                    <path d="M200 10V112" stroke="currentColor" strokeWidth="5" />
                    <rect x="110" y="138" width="44" height="12" rx="3" fill="currentColor" fillOpacity=".12" />
                    <rect x="252" y="140" width="44" height="12" rx="3" fill="currentColor" fillOpacity=".12" />
                    {MARKS.slice(0, 4).map(([x, y], i) => (
                      <line
                        key={i}
                        x1={i === 0 || i === 3 ? x : x - 26}
                        y1={i === 0 || i === 3 ? y - 22 : y}
                        x2={i === 0 || i === 3 ? x : x + 26}
                        y2={i === 0 || i === 3 ? y + 22 : y}
                        stroke="var(--ml-accent)"
                        strokeWidth="7"
                      />
                    ))}
                    <rect x="282" y="229" width="36" height="10" rx="2" fill="currentColor" fillOpacity=".45" />
                    <rect x="138" y="231" width="56" height="10" rx="2" fill="currentColor" fillOpacity=".45" />
                    <path d={GEO.d} stroke="currentColor" strokeOpacity=".35" strokeWidth="1.5" strokeDasharray="2 5" strokeLinecap="round" />
                    <text x="65" y="259" textAnchor="middle" fontSize="8" letterSpacing="1.5" fill="currentColor" fillOpacity=".6" fontFamily="ui-monospace,monospace">
                      ENTRANCE
                    </text>
                    <g data-ml-visitor transform={`translate(${START.x.toFixed(2)} ${START.y.toFixed(2)})`}>
                      <circle r="13" fill="var(--ml-accent)" fillOpacity=".16" />
                      <g data-ml-face transform="rotate(180)">
                        <path d="M7 -4.5 L15 0 L7 4.5 Z" fill="var(--ml-accent)" />
                      </g>
                      <g className="text-card">
                        <circle r="6.5" fill="var(--ml-accent)" stroke="currentColor" strokeWidth="2" />
                      </g>
                    </g>
                  </svg>
                  {MARKS.map(([x, y], k) => (
                    <button
                      key={k}
                      type="button"
                      data-ml-go={k}
                      data-current={k === 0 ? "" : undefined}
                      aria-label={`Stop ${NUMBERS[k]}: ${stopTitles[k]}`}
                      className="ml-badge absolute flex h-7 min-w-7 items-center justify-center rounded-full border border-border bg-background px-1.5 font-mono text-[11px] font-semibold text-foreground hover:border-foreground/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                      style={{ left: `${(x / VB_W) * 100}%`, top: `${(y / VB_H) * 100}%`, transform: "translate(-50%, -50%)" }}
                    >
                      {NUMBERS[k]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-3 border-t border-border pt-3">
              <p className="min-w-0 flex-1 text-sm">
                <span className="block font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                  Audio guide · <span data-ml-read-state>Now at</span>
                </span>
                <span className="mt-0.5 block">
                  <span data-ml-read-no className="font-mono font-semibold text-[var(--ml-accent)]">
                    {NUMBERS[0]}
                  </span>{" "}
                  <span data-ml-read-title className="font-serif text-[15px] font-semibold">
                    {stopTitles[0]}
                  </span>
                </span>
              </p>
              <div className="flex shrink-0 gap-1.5">
                <button
                  type="button"
                  data-ml-step="-1"
                  aria-label="Previous stop"
                  className="inline-flex size-8 items-center justify-center rounded-md border border-border text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span aria-hidden>←</span>
                </button>
                <button
                  type="button"
                  data-ml-step="1"
                  aria-label="Next stop"
                  className="inline-flex size-8 items-center justify-center rounded-md border border-border text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span aria-hidden>→</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Hall 2: the collection — the features as framed exhibits */}
      <div data-ml-room="hall" className="relative isolate border-t border-border" style={roomTouch}>
        <LightLayer still={stillPools([[12.5, 40], [37.5, 40], [62.5, 40], [87.5, 40]])} />
        <Track count={4} />
        <div className="relative mx-auto w-full max-w-6xl px-4 pb-16 pt-16 md:px-8 md:pt-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className={eyebrow}>Hall 2 · The collection</p>
              <h2 id={hallHeadingId} className="mt-3 max-w-2xl font-serif text-3xl font-semibold tracking-tight md:text-4xl">
                Four pieces every team ends up visiting.
              </h2>
            </div>
            <button
              type="button"
              data-ml-plan-link
              className="rounded-md px-2 py-1 font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span aria-hidden>↑ </span>Floor plan
            </button>
          </div>
          <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {pieces.map((piece, i) => (
              <article
                key={i}
                data-ml-section={i}
                data-current={i === 0 ? "" : undefined}
                aria-labelledby={`ml-${uid}-ex${i}`}
                className="ml-ex flex flex-col"
              >
                <div className="flex h-[220px] items-center justify-center">
                  <div data-ml-spot={i} data-ml-spot-stop={i} className={cn("ml-frame relative max-w-full rounded-[3px] p-[9px]", FRAMES[i].material, FRAMES[i].box)}>
                    <div className="ml-mat relative h-full w-full rounded-[1px] bg-card text-card-foreground">
                      <div className="absolute inset-[11%]">
                        <Artwork index={i} />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="ml-label mt-5 flex-1 rounded-md border border-border bg-card px-4 py-3.5 text-card-foreground shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <h3
                      id={`ml-${uid}-ex${i}`}
                      tabIndex={-1}
                      data-ml-target={i}
                      className="rounded-sm font-serif text-lg font-semibold leading-snug focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {piece.title}
                      <span className="font-normal text-muted-foreground">, {piece.year}</span>
                    </h3>
                    <button
                      type="button"
                      data-ml-mark={i}
                      aria-label={`Show stop ${NUMBERS[i]} on the floor plan`}
                      className="ml-chip mt-0.5 shrink-0 rounded-full border border-border px-2 py-0.5 font-mono text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {NUMBERS[i]}
                    </button>
                  </div>
                  <p className="mt-1 text-sm italic text-muted-foreground">{piece.medium}</p>
                  <p className="mt-2.5 text-sm leading-relaxed">{piece.text}</p>
                </div>
              </article>
            ))}
          </div>

          <dl className="mt-16 grid grid-cols-1 overflow-hidden rounded-lg border border-border bg-card text-card-foreground sm:grid-cols-3">
            {STATS.map((s, i) => (
              <div key={s.value} className={cn("flex flex-col-reverse gap-1 px-5 py-5", i > 0 && "border-t border-border sm:border-l sm:border-t-0")}>
                <dt className="text-sm text-muted-foreground">{s.label}</dt>
                <dd className="font-serif text-3xl font-semibold tracking-tight">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* Hall 3: the guestbook (reviews) */}
      <div data-ml-section={4} className="border-t border-border bg-muted/40">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 md:px-8 md:py-20">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className={eyebrow}>Hall 3 · Guestbook</p>
              <h2
                id={bookHeadingId}
                tabIndex={-1}
                data-ml-target={4}
                className="mt-3 rounded-sm font-serif text-3xl font-semibold tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:text-4xl"
              >
                Notes left by visitors.
              </h2>
            </div>
            <span aria-hidden className="ml-chip mt-1 shrink-0 rounded-full border border-border px-2 py-0.5 font-mono text-[11px] font-semibold">
              {NUMBERS[4]}
            </span>
          </div>
          <div className="mt-8">
            <Guestbook entries={guestbook.length ? guestbook : DEFAULT_GUESTBOOK} autoplay={autoplay} headingId={bookHeadingId} />
          </div>
        </div>
      </div>

      {/* the ticket desk (call to action) */}
      <div data-ml-room="desk" data-ml-section={5} className="relative isolate border-t border-border" style={roomTouch}>
        <LightLayer still={stillPools([[28, 50], [72, 50]])} />
        <Track count={2} />
        <div className="relative mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 px-4 pb-16 pt-16 md:grid-cols-2 md:px-8 md:pb-20 md:pt-20">
          <div data-ml-spot="0" data-ml-spot-stop="5">
            <div className="flex items-center gap-3">
              <p className={eyebrow}>Ticket desk</p>
              <span aria-hidden className="ml-chip rounded-full border border-border px-2 py-0.5 font-mono text-[11px] font-semibold">
                {NUMBERS[5]}
              </span>
            </div>
            <h2
              id={deskHeadingId}
              tabIndex={-1}
              data-ml-target={5}
              className="mt-3 rounded-sm font-serif text-4xl font-semibold leading-tight tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:text-5xl"
            >
              Your gallery opens today.
            </h2>
            <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">
              Bring the components you already have. {productName} hangs them, writes their labels and draws the first floor plan for your team.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href={primaryAction.href} className={cn(button, "bg-primary text-primary-foreground hover:bg-primary/90")}>
                {primaryAction.label}
              </a>
              <a href="#" className={cn(button, "border border-border bg-background text-foreground hover:bg-muted")}>
                Talk to a curator
              </a>
            </div>
          </div>
          <div data-ml-spot="1" data-ml-spot-stop="5" className="relative mx-auto w-full max-w-[440px]">
            <div className="relative flex overflow-hidden rounded-lg border border-border bg-card text-card-foreground shadow-md">
              <div className="min-w-0 flex-1 p-5 md:p-6">
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{productName} · Halls 1–3</p>
                <p className="mt-2 font-serif text-3xl font-semibold leading-tight">Admit one team</p>
                <p className="mt-1.5 text-sm text-muted-foreground">Valid every day, for everyone you invite.</p>
                <dl className="mt-5 grid grid-cols-3 gap-3 font-mono text-xs">
                  <div>
                    <dt className="text-muted-foreground">Halls</dt>
                    <dd className="mt-0.5 font-semibold">1–3</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Seats</dt>
                    <dd className="mt-0.5 font-semibold">Whole team</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">No.</dt>
                    <dd className="mt-0.5 font-semibold">000417</dd>
                  </div>
                </dl>
              </div>
              <div className="flex w-16 shrink-0 items-center justify-center border-l-2 border-dashed border-border md:w-20">
                <span className="ml-stub font-mono text-[11px] font-semibold uppercase tracking-[0.3em] text-[var(--ml-accent)]">Hall pass</span>
              </div>
            </div>
            <span aria-hidden className="absolute -top-2.5 size-5 rounded-full border border-border bg-background" style={{ right: "calc(4rem - 11px)" }} />
            <span aria-hidden className="absolute -bottom-2.5 size-5 rounded-full border border-border bg-background" style={{ right: "calc(4rem - 11px)" }} />
          </div>
        </div>
      </div>

      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm text-muted-foreground md:px-8">
          <p>
            © 2026 {productName} · <span className="font-serif italic">Halls open every day</span>
          </p>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
            {FOOTER_LINKS.map((item) => (
              <a key={item} href="#" className="rounded-sm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                {item}
              </a>
            ))}
          </nav>
        </div>
      </footer>
    </section>
  );
}

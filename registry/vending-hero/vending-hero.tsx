"use client";
/**
 * Vending Machine Hero (Dotmira catalog)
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

/** A call-to-action link of the hero. */
export type VendingHeroAction = {
  /** Visible text of the link. */
  label: string;
  /** Link target. */
  href: string;
};

/** One product behind the glass: a short feature name and one line about it. */
export type VendingHeroProduct = {
  /** Short name printed on the pack (two or three words). */
  name: string;
  /** One sentence shown on the card in the tray and read by screen readers. */
  detail?: string;
};

/** Short texts of the machine's little screen (shown in capitals). */
export type VendingHeroScreen = {
  /** Waiting for a choice. Default: "Pick a code". */
  ready?: string;
  /** A token has been dropped into the slot. Default: "Token in · pick". */
  credit?: string;
  /** The chosen spiral is empty. Default: "Empty · tap to refill". */
  refill?: string;
  /** The product has dropped. Default: "In the tray". */
  tray?: string;
};

export type VendingHeroProps = {
  /** Small line above the headline. Default: "Team workspace · All in stock". */
  eyebrow?: string;
  /** Main headline (the real h1 of the section). */
  heading?: string;
  /** Short line under the headline; empty to hide. */
  subheading?: string;
  /** Products behind the glass, up to five; each one sits on its own spiral with a code (A1, A2, B1 …). */
  products?: VendingHeroProduct[];
  /** Filled main action under the headline. Default: { label: "Get started", href: "#" }. */
  primaryAction?: VendingHeroAction;
  /** Outlined second action under the headline; null to hide. Default: { label: "See how it works", href: "#" }. */
  secondaryAction?: VendingHeroAction | null;
  /**
   * The last product of the machine: its pack sits on the last spiral and, once it drops, it rises from the tray as a
   * real button link. Default: { label: "Open your workspace", href: "#" }.
   */
  prize?: VendingHeroAction;
  /** Name on the plate at the top of the machine. Default: "Feature bar". */
  machineName?: string;
  /**
   * When true, the machine sells by itself in a loop: a token rolls into the slot, the code is typed on the screen, the
   * spiral turns and the pack slides off its end into the tray; two features, then the prize button, then the spirals
   * are refilled. With "reduce motion" switched on in the system it stands still. Default: true.
   */
  autoplay?: boolean;
  /**
   * Lets the visitor use the machine: hovering a pack shows its code and nudges its spiral, a click or tap buys it, the
   * keypad types a code, the token can be dragged into the slot, a click on the card in the tray takes it. Keyboard:
   * arrow keys pick a pack on the focused glass, Enter or Space buys it, A–C and 1–2 type a code. The loop waits while
   * the visitor plays and goes on 3 s after they stop. Default: true.
   */
  interactive?: boolean;
  /** Seconds the prize button stays in the tray at the end of each round before the spirals are refilled. Default: 3.2. */
  holdSeconds?: number;
  /** Colours of the pack labels, any CSS colours, used in turn. Default: the theme's --chart-1 … --chart-5. */
  colors?: string[];
  /** Texts of the little screen. */
  screen?: VendingHeroScreen;
  /** Small note under the machine when interactive; empty to hide. */
  hint?: string;
  /** Accessible name of the glass with the products (it takes keyboard focus when interactive). */
  machineLabel?: string;
  /** Keyboard help, read by screen readers when the glass gets focus. */
  keysLabel?: string;
  /**
   * Announced to screen readers when a product the visitor chose reaches the tray; {code}, {name} and {detail} are
   * replaced.
   */
  vendedLabel?: string;
  /** Extra classes for the outer section. */
  className?: string;
};

type Slot = {
  stocked: boolean;
  /** Turns of the spiral so far (0…1). */
  phase: number;
  tease: number;
  lift: number;
  restockT0: number;
  /** Distance from the pack to the bottom of the glass, px. */
  fall: number;
  coilKey: string;
  packKey: string;
};

type Job = {
  slot: number;
  t0: number;
  user: boolean;
  coin: number;
  code: number;
  spin: number;
  fall: number;
  riseAt: number;
  rise: number;
  phase: 0 | 1 | 2 | 3;
};

type CoinMode = "home" | "drag" | "glide" | "slot" | "gone" | "appear";

type Api = {
  vend: (i: number) => void;
  key: (key: string) => boolean;
  take: () => void;
  focus: (on: boolean) => void;
  trayHold: (on: boolean) => void;
};

const DEFAULT_PRODUCTS: VendingHeroProduct[] = [
  { name: "Live sync", detail: "Every edit reaches every device in under a second." },
  { name: "Smart search", detail: "Find any file, message or task by what it says." },
  { name: "Team spaces", detail: "A room for each project, with its own access." },
  { name: "Audit log", detail: "Every change recorded: who made it and when." },
  { name: "Open API", detail: "Connect your own tools through clear, documented calls." },
];
const DEFAULT_PRIMARY: VendingHeroAction = { label: "Get started", href: "#" };
const DEFAULT_SECONDARY: VendingHeroAction = { label: "See how it works", href: "#" };
const DEFAULT_PRIZE: VendingHeroAction = { label: "Open your workspace", href: "#" };
const DEFAULT_SCREEN: Required<VendingHeroScreen> = {
  ready: "Pick a code",
  credit: "Token in · pick",
  refill: "Empty · tap to refill",
  tray: "In the tray",
};

const ROWS = "ABC";
const MAX_PRODUCTS = 5;
const TAU = Math.PI * 2;

/* Timeline of one sale, ms: the token, the code on the screen, one turn of the spiral, the fall, the rise in the tray. */
const FULL = { coin: 480, code: 560, spin: 1100, fall: 430, rise: 480, sink: 320, restock: 540, stagger: 90 };
/* With "reduce motion": no spin and no fall, the pack and the tray card simply cross-fade. */
const CALM = { coin: 0, code: 0, spin: 0, fall: 220, rise: 240, sink: 220, restock: 240, stagger: 0 };
const PRESENT_MS = 1900;
const RESUME_MS = 3000;
const FIRST_MS = 450;
const PENDING_MS = 4000;
const RECENT_MS = 2600;
const COIN_RETURN_MS = 800;
const COIL_TURNS = 3.25;

const STYLES = `
.vh-root{--vh-glare:rgba(255,255,255,.3);--vh-shadow:rgba(15,15,20,.16)}
.dark .vh-root,[data-theme="dark"] .vh-root,[data-mode="dark"] .vh-root,.vh-root.dark{--vh-glare:rgba(255,255,255,.075);--vh-shadow:rgba(0,0,0,.55)}
.vh-glare{background:linear-gradient(100deg,transparent 0%,var(--vh-glare) 46%,transparent 78%)}
.vh-pack{transform-origin:50% 100%;will-change:transform,opacity}
.vh-pack[data-vh-empty]{opacity:0}
.vh-slot[data-vh-hot] .vh-pack{box-shadow:0 0 0 2px var(--vh-ring),0 10px 18px -12px var(--vh-shadow)}
.vh-slot[data-vh-hot] .vh-tag{color:var(--vh-ring)}
.vh-ti{visibility:hidden;opacity:0}
.vh-ti[data-vh-first]{visibility:visible;opacity:1}
.vh-root[data-vh-int="1"] .vh-slot{cursor:pointer}
.vh-root[data-vh-int="1"] .vh-coin{cursor:grab;touch-action:none}
.vh-root[data-vh-drag],.vh-root[data-vh-drag] *{cursor:grabbing!important}
.vh-key{transition:transform .08s,background-color .15s}
.vh-key:active{transform:translateY(1px)}
`;

/*
 * Theme tokens come in two formats: whole colours (Tailwind CSS v4 shadcn themes, --chart-1: oklch(…)) and bare HSL
 * numbers (Tailwind CSS v3 themes, --chart-1: 12 76% 61%). The format is checked once after mount.
 */
const HSL_TRIPLET = /^-?[\d.]+(?:deg|rad|grad|turn)?(?:\s+|\s*,\s*)-?[\d.]+%(?:\s+|\s*,\s*)-?[\d.]+%/;
const CHART_FALLBACK = ["12 76% 61%", "173 58% 39%", "197 37% 24%", "43 74% 66%", "27 87% 67%"];
const CHART_FALLBACK_HEX = ["#e76e50", "#2a9d90", "#274754", "#e8c468", "#f4a462"];
const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const clamp01 = (v: number) => clamp(v, 0, 1);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t: number) => {
  const c = 1.45;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};
const f2 = (v: number) => v.toFixed(2);
const codeOf = (i: number) => `${ROWS[Math.floor(i / 2)] ?? "?"}${(i % 2) + 1}`;
const fill = (tpl: string, map: Record<string, string>) => tpl.replace(/\{(\w+)\}/g, (m, k: string) => map[k] ?? m);

/**
 * The spiral seen from the front and a little above: turns recede and rise towards the back of the shelf. Returns the
 * whole wire (drawn behind the pack) and the near half of the first turn (drawn over the pack, so it sits in the coil).
 * Units: the slot's 100 × 100 box.
 */
function coilPaths(phase: number): [string, string] {
  const back: string[] = [];
  const front: string[] = [];
  const steps = Math.round(COIL_TURNS * 30);
  let pen = false;
  for (let k = 0; k <= steps; k += 1) {
    const s = (k / steps) * COIL_TURNS;
    const d = s / COIL_TURNS;
    const th = TAU * (s - phase);
    const x = 50 + (40 - d * 4) * Math.sin(th);
    const y = 81 - d * 24 + (9 - d * 3) * Math.cos(th);
    const pt = `${x.toFixed(1)} ${y.toFixed(1)}`;
    back.push((k ? "L" : "M") + pt);
    if (s <= 1 && Math.cos(th) > -0.08) {
      front.push((pen ? "L" : "M") + pt);
      pen = true;
    } else pen = false;
  }
  return [back.join(""), front.join("")];
}

const isControl = (target: EventTarget | null) =>
  target instanceof Element && !!target.closest("a,button,input,select,textarea,label,[role=button]");

/**
 * First screen with a compact vending machine beside the headline: feature packs sit on wire spirals behind the glass,
 * each with its code on the shelf. In a loop the machine sells by itself — a token rolls into the slot, the code is
 * typed on the little screen, the spiral turns once, the pack slides off its end and drops, and a card with the
 * feature rises in the tray. After two features the last pack drops: it rises from the tray as a real button link.
 * Then the spirals are refilled and the round starts again with the next features.
 *
 * The visitor uses it like a real machine (`interactive`): hovering a pack lights it, nudges its spiral and shows its
 * code on the screen; a click or tap buys it; the keypad types a code; the token can be dragged into the slot; an
 * empty spiral is refilled with a tap; a click on the card in the tray takes it. Keyboard: arrow keys choose a pack on
 * the focused glass, Enter or Space buys it, A–C and 1–2 type a code. The headline, the feature names and the links are
 * real markup; with "reduce motion" nothing moves by itself and a sale is a quiet cross-fade. The loop pauses off screen
 * and in a hidden tab.
 */
export function VendingHero({
  eyebrow = "Team workspace · All in stock",
  heading = "Everything your team needs, one code away",
  subheading = "Sync, search, shared spaces and an open API are ready the moment you sign up. Pick a feature to see what it does.",
  products = DEFAULT_PRODUCTS,
  primaryAction = DEFAULT_PRIMARY,
  secondaryAction = DEFAULT_SECONDARY,
  prize = DEFAULT_PRIZE,
  machineName = "Feature bar",
  autoplay = true,
  interactive = true,
  holdSeconds = 3.2,
  colors,
  screen,
  hint = "Hover a pack · click or tap to buy · drag the token into the slot",
  machineLabel = "Vending machine with features",
  keysLabel = "Arrow keys choose a pack, Enter or Space buys it; letters A to C and digits 1 and 2 type a code; Escape clears.",
  vendedLabel = "{code} {name} dropped into the tray. {detail}",
  className,
}: VendingHeroProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const headingId = `vh-heading-${uid}`;
  const keysId = `vh-keys-${uid}`;

  const rootRef = React.useRef<HTMLElement>(null);
  const machineRef = React.useRef<HTMLDivElement>(null);
  const glassRef = React.useRef<HTMLDivElement>(null);
  const glareRef = React.useRef<HTMLDivElement>(null);
  const slotRefs = React.useRef<Array<HTMLLIElement | null>>([]);
  const packRefs = React.useRef<Array<HTMLDivElement | null>>([]);
  const coilBackRefs = React.useRef<Array<SVGPathElement | null>>([]);
  const coilFrontRefs = React.useRef<Array<SVGPathElement | null>>([]);
  const trayRef = React.useRef<HTMLDivElement>(null);
  const trayItemRefs = React.useRef<Array<HTMLDivElement | null>>([]);
  const prizeLinkRef = React.useRef<HTMLAnchorElement>(null);
  const codeRef = React.useRef<HTMLSpanElement>(null);
  const msgRef = React.useRef<HTMLSpanElement>(null);
  const slitRef = React.useRef<HTMLSpanElement>(null);
  const dishRef = React.useRef<HTMLDivElement>(null);
  const coinRef = React.useRef<HTMLSpanElement>(null);
  const liveRef = React.useRef<HTMLParagraphElement>(null);
  const apiRef = React.useRef<Api | null>(null);

  const [hsl, setHsl] = React.useState(false);

  const list = React.useMemo(
    () => products.filter((p) => p && typeof p.name === "string" && p.name.trim()).slice(0, MAX_PRODUCTS),
    [products],
  );
  const n = list.length;
  const prizeIndex = n;
  const slotCount = n + 1;
  const rows = Math.ceil(slotCount / 2);
  const screenTexts = { ...DEFAULT_SCREEN, ...screen };

  // Texts the animation reads every frame live in a ref, so editing them never restarts the machine.
  const textRef = React.useRef({ list, prize, screen: screenTexts, vendedLabel });
  useIsomorphicLayoutEffect(() => {
    textRef.current = { list, prize, screen: screenTexts, vendedLabel };
  });

  const rootStyle = React.useMemo(() => {
    const style: Record<string, string> = {
      "--vh-ring": hsl ? "hsl(var(--ring, 0 0% 45%))" : "var(--ring, #737373)",
    };
    for (let k = 0; k < 5; k += 1) {
      style[`--vh-c${k}`] =
        colors && colors.length
          ? colors[k % colors.length]
          : hsl
            ? `hsl(var(--chart-${k + 1}, ${CHART_FALLBACK[k]}))`
            : `var(--chart-${k + 1}, ${CHART_FALLBACK_HEX[k]})`;
    }
    return style as React.CSSProperties;
  }, [hsl, colors]);

  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    setHsl(HSL_TRIPLET.test(getComputedStyle(root).getPropertyValue("--foreground").trim()));
  }, []);

  // The machine: one clock that runs only while the section is on screen and the tab is visible.
  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    const machine = machineRef.current;
    const glass = glassRef.current;
    const tray = trayRef.current;
    const dish = dishRef.current;
    if (!root || !machine || !glass || !tray || !dish) return;
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = reduceQuery.matches;
    const T = () => (reduced ? CALM : FULL);

    let clock = 0;
    let last = 0;
    let raf = 0;
    let onScreen = true;
    let pageVisible = !document.hidden;
    let animUntil = 0;

    const slots: Slot[] = Array.from({ length: slotCount }, (_, i) => ({
      stocked: i !== prizeIndex,
      phase: 0,
      tease: 0,
      lift: 0,
      restockT0: -1e9,
      fall: 300,
      coilKey: "",
      packKey: "",
    }));
    // The tray starts with the prize button in it (the server render shows the same), its spiral empty.
    const trayState = { cur: prizeIndex, curT0: -1e9, prev: -1, prevT0: -1e9, bumpT0: -1e9 };
    let job: Job | null = null;
    let queued: number | null = null;
    let credit = false;
    let pendingRow: number | null = null;
    let pendingT0 = 0;
    let recent: { slot: number; t: number } | null = null;
    let hover = -1;
    let sel = 0;
    let kbd = false;
    let focused = false;
    let trayHeld = false;
    let lastUser = -1e9;
    let plan: Array<{ k: "restock" } | { k: "vend"; slot: number }> = [];
    let nextAt = FIRST_MS;
    let featCursor = 0;
    const glare = { x: 0.3, target: 0.3, pointer: false };
    let glassW = glass.offsetWidth;

    const coin = { mode: "home" as CoinMode, x: 0, y: 0, fx: 0, fy: 0, tx: 0, ty: 0, t0: 0, dur: 0, insert: false, credit: false };
    const slit = { x: 0, y: -80 };
    let drag: { id: number; ox: number; oy: number } | null = null;

    const cache = new WeakMap<Element, string>();
    const put = (el: HTMLElement | SVGElement | null, key: string, apply: () => void) => {
      if (!el || cache.get(el) === key) return;
      cache.set(el, key);
      apply();
    };
    const extend = (ms: number) => {
      animUntil = Math.max(animUntil, clock + ms);
    };

    const scaleOf = (el: HTMLElement) => {
      const box = el.getBoundingClientRect();
      return el.offsetWidth > 0 && box.width > 0 ? box.width / el.offsetWidth : 1;
    };

    const measure = () => {
      const gH = glass.offsetHeight;
      glassW = glass.offsetWidth;
      slots.forEach((sl, i) => {
        const li = slotRefs.current[i];
        const pk = packRefs.current[i];
        if (li && pk) sl.fall = gH - (li.offsetTop + pk.offsetTop) + 8;
      });
      const s = slitRef.current;
      if (s) {
        const k = scaleOf(dish);
        const a = dish.getBoundingClientRect();
        const b = s.getBoundingClientRect();
        slit.x = (b.left + b.width / 2 - (a.left + a.width / 2)) / k;
        slit.y = (b.top + b.height / 2 - (a.top + a.height / 2)) / k;
      }
    };

    const announce = (text: string) => {
      const el = liveRef.current;
      if (el) el.textContent = text;
    };

    // ---- the token ----
    const coinGlide = (tx: number, ty: number, dur: number, insert: boolean, giveCredit: boolean) => {
      coin.fx = coin.x;
      coin.fy = coin.y;
      coin.tx = tx;
      coin.ty = ty;
      coin.t0 = clock;
      coin.dur = Math.max(1, dur);
      coin.mode = "glide";
      coin.credit = giveCredit;
      coin.insert = insert;
      extend(dur + 1200);
    };

    // ---- sales ----
    const restock = (i: number, delay: number) => {
      const sl = slots[i];
      if (!sl || sl.stocked) return;
      sl.stocked = true;
      sl.restockT0 = clock + delay;
      extend(delay + T().restock + 50);
    };
    const restockAll = () => {
      let k = 0;
      slots.forEach((sl, i) => {
        // the prize pack waits for its turn while its card is still in the tray: one call to action at a time
        if (i === prizeIndex && trayState.cur === prizeIndex) return;
        if (!sl.stocked) {
          restock(i, k * T().stagger);
          k += 1;
        }
      });
      return k;
    };

    const startJob = (i: number, user: boolean) => {
      const t = T();
      let coinMs = 0;
      if (credit) credit = false;
      else if (coin.mode === "home" && !reduced) {
        coinMs = t.coin;
        coinGlide(slit.x, slit.y, t.coin - 150, true, false);
      }
      const code = t.code;
      job = {
        slot: i,
        t0: clock,
        user,
        coin: coinMs,
        code,
        spin: t.spin,
        fall: t.fall,
        riseAt: coinMs + code + t.spin + (reduced ? 0 : t.fall * 0.72),
        rise: t.rise,
        phase: 0,
      };
      pendingRow = null;
      recent = null;
    };

    const userVend = (i: number) => {
      if (i < 0 || i >= slotCount) return;
      lastUser = clock;
      kick();
      if (job && job.slot === i) return;
      if (!slots[i].stocked) {
        restock(i, 0);
        recent = null;
        return;
      }
      if (job) {
        // a sale the machine plays by itself gives way at once while nothing has dropped yet: the visitor's pick starts now
        if (!job.user && job.phase === 0) job = null;
        else {
          queued = i;
          return;
        }
      }
      startJob(i, true);
    };

    const take = () => {
      if (trayState.cur < 0 || trayState.cur === prizeIndex) return;
      lastUser = clock;
      trayState.prev = trayState.cur;
      trayState.prevT0 = clock;
      trayState.cur = -1;
      extend(T().sink + 50);
      kick();
    };

    const stepJob = () => {
      if (!job) return;
      const e = clock - job.t0;
      const spinEnd = job.coin + job.code + job.spin;
      const fallEnd = spinEnd + job.fall;
      if (job.phase === 0 && e >= spinEnd) {
        job.phase = 1;
        slots[job.slot].phase = 0;
        if (trayState.cur >= 0) {
          trayState.prev = trayState.cur;
          trayState.prevT0 = clock;
          trayState.cur = -1;
        }
      }
      if (job.phase === 1 && e >= job.riseAt) {
        job.phase = 2;
        trayState.cur = job.slot;
        trayState.curT0 = clock;
        trayState.bumpT0 = clock;
      }
      if (job.phase === 2 && e >= fallEnd) {
        job.phase = 3;
        slots[job.slot].stocked = false;
      }
      if (job.phase === 3 && e >= Math.max(fallEnd, job.riseAt + job.rise)) {
        const done = job;
        job = null;
        recent = { slot: done.slot, t: clock };
        if (done.user) {
          const tx = textRef.current;
          const p = done.slot === prizeIndex ? { name: tx.prize.label, detail: "" } : tx.list[done.slot];
          if (p) announce(fill(tx.vendedLabel, { code: codeOf(done.slot), name: p.name, detail: p.detail ?? "" }).trim());
          lastUser = clock;
        } else {
          nextAt = clock + (done.slot === prizeIndex ? Math.max(0.5, holdSeconds) * 1000 : PRESENT_MS);
        }
        extend(RECENT_MS + 50);
        if (queued !== null) {
          const q = queued;
          queued = null;
          if (slots[q]?.stocked) startJob(q, true);
        }
      }
    };

    const director = () => {
      if (!autoplay || reduced || job || queued !== null) return;
      if (clock < nextAt) return;
      if (clock - lastUser < RESUME_MS || trayHeld || coin.mode === "drag" || pendingRow !== null) {
        nextAt = Math.max(nextAt, clock + 200);
        return;
      }
      if (!plan.length) {
        const feats: number[] = [];
        for (let k = 0; k < Math.min(2, n); k += 1) {
          feats.push(featCursor % n);
          featCursor += 1;
        }
        plan = [{ k: "restock" }, ...feats.map((slot) => ({ k: "vend" as const, slot })), { k: "vend", slot: prizeIndex }];
      }
      const step = plan.shift();
      if (!step) return;
      if (step.k === "restock") {
        const count = restockAll();
        nextAt = clock + (count ? FULL.restock + count * FULL.stagger + 500 : 0);
        return;
      }
      if (!slots[step.slot].stocked) {
        restock(step.slot, 0);
        plan.unshift(step);
        nextAt = clock + FULL.restock + 200;
        return;
      }
      startJob(step.slot, false);
    };

    // ---- per frame ----
    // the lit pack: one the visitor chose while another sale runs, else the keyboard choice, else the hovered one
    const hotSlot = () => (queued !== null ? queued : kbd && focused ? sel : hover);
    const update = (dt: number) => {
      const hot = hotSlot();
      let moving = false;
      slots.forEach((sl, i) => {
        const mine = job && job.slot === i;
        const tt = hot === i && sl.stocked && !mine && !reduced ? 0.11 : 0;
        const lt = hot === i && sl.stocked && !mine ? 1 : 0;
        sl.tease += (tt - sl.tease) * (1 - Math.exp(-dt / 140));
        sl.lift += (lt - sl.lift) * (1 - Math.exp(-dt / 110));
        if (Math.abs(tt - sl.tease) > 0.0008 || Math.abs(lt - sl.lift) > 0.004) moving = true;
        else {
          sl.tease = tt;
          sl.lift = lt;
        }
      });

      // the glare on the glass follows the pointer; by itself it drifts slowly across
      if (!glare.pointer) glare.target = autoplay && !reduced ? 0.45 + 0.55 * Math.sin(clock / 4200) : 0.3;
      glare.x += (glare.target - glare.x) * (1 - Math.exp(-dt / 170));
      if (Math.abs(glare.target - glare.x) > 0.002) moving = true;

      if (pendingRow !== null && clock - pendingT0 > PENDING_MS) pendingRow = null;

      // the token
      if (coin.mode === "glide") {
        const p = clamp01((clock - coin.t0) / coin.dur);
        const k = easeInOut(p);
        coin.x = coin.fx + (coin.tx - coin.fx) * k;
        coin.y = coin.fy + (coin.ty - coin.fy) * k - Math.sin(p * Math.PI) * (coin.fx === coin.tx ? 0 : 14);
        if (p >= 1) {
          if (coin.insert) {
            coin.mode = "slot";
            coin.t0 = clock;
          } else coin.mode = "home";
        }
      } else if (coin.mode === "slot" && clock - coin.t0 >= 150) {
        coin.mode = "gone";
        coin.t0 = clock;
        if (coin.credit) credit = true;
      } else if (coin.mode === "gone" && clock - coin.t0 >= COIN_RETURN_MS) {
        coin.mode = "appear";
        coin.t0 = clock;
        coin.x = 0;
        coin.y = 0;
      } else if (coin.mode === "appear" && clock - coin.t0 >= 260) coin.mode = "home";
      if (coin.mode !== "home" && coin.mode !== "drag") moving = true;

      stepJob();
      director();
      return moving;
    };

    const render = () => {
      const t = T();
      const hot = hotSlot();
      const tx = textRef.current;

      slots.forEach((sl, i) => {
        const li = slotRefs.current[i];
        const pk = packRefs.current[i];
        const falling = !!job && job.slot === i && job.phase >= 1;
        put(li, `${hot === i ? 1 : 0}${falling ? 1 : 0}`, () => {
          if (!li) return;
          if (hot === i) li.dataset.vhHot = "1";
          else delete li.dataset.vhHot;
          // a falling pack passes in front of the shelves below it, as behind real glass
          li.style.zIndex = falling ? "3" : "";
        });

        let y = -sl.lift * 3;
        let s = 1;
        let r = 0;
        let o = 1;
        let ph = sl.phase + sl.tease;
        const mine = job && job.slot === i ? job : null;
        if (mine) {
          const e = clock - mine.t0;
          const spinStart = mine.coin + mine.code;
          const spinEnd = spinStart + mine.spin;
          if (e >= spinStart && mine.spin > 0) {
            const u = easeInOut(clamp01((e - spinStart) / mine.spin));
            ph = sl.phase + u;
            y = u * 7;
            s = 1 + u * 0.08;
            r = Math.sin(u * TAU) * 1.6;
          }
          if (e >= spinEnd) {
            const v = clamp01((e - spinEnd) / Math.max(1, mine.fall));
            if (reduced) {
              y = 0;
              o = 1 - v;
            } else {
              y = 7 + sl.fall * v * v;
              s = 1.08;
              r = v * 16;
            }
          }
        } else if (!sl.stocked) {
          o = 0;
        } else {
          const p = clamp01((clock - sl.restockT0) / Math.max(1, t.restock));
          if (p < 1) {
            const k = easeOut(p);
            o = clock < sl.restockT0 ? 0 : clamp01(p * 1.6);
            if (!reduced) {
              y += -(1 - k) * 12;
              s = 0.84 + 0.16 * k;
              ph = sl.phase + sl.tease - (1 - k) * 0.35;
            }
          }
        }
        const pkKey = `${y.toFixed(1)}|${s.toFixed(3)}|${r.toFixed(1)}|${f2(o)}`;
        put(pk, pkKey, () => {
          if (!pk) return;
          pk.style.transform = `translate3d(0,${y.toFixed(1)}px,0) rotate(${r.toFixed(1)}deg) scale(${s.toFixed(3)})`;
          pk.style.opacity = f2(o);
          delete pk.dataset.vhEmpty;
        });

        const key = ph.toFixed(3);
        if (sl.coilKey !== key) {
          sl.coilKey = key;
          const [back, front] = coilPaths(ph);
          coilBackRefs.current[i]?.setAttribute("d", back);
          coilFrontRefs.current[i]?.setAttribute("d", front);
        }
      });

      // the tray: the card coming in rises from below, the one going out sinks
      const items = trayItemRefs.current;
      for (let k = 0; k < items.length; k += 1) {
        const el = items[k];
        if (!el) continue;
        let key = "off";
        let y = 0;
        let o = 0;
        if (k === trayState.cur) {
          const p = clamp01((clock - trayState.curT0) / Math.max(1, t.rise));
          y = reduced ? 0 : (1 - easeOutBack(p)) * 110;
          o = reduced ? p : clamp01(p * 2.5);
          key = `${y.toFixed(1)}|${f2(o)}`;
        } else if (k === trayState.prev) {
          const q = clamp01((clock - trayState.prevT0) / Math.max(1, t.sink));
          if (q < 1) {
            y = reduced ? 0 : q * q * 110;
            o = 1 - q;
            key = `${y.toFixed(1)}|${f2(o)}`;
          }
        }
        put(el, key, () => {
          delete el.dataset.vhFirst;
          if (key === "off") {
            el.style.visibility = "hidden";
            el.style.opacity = "0";
            el.style.transform = "";
          } else {
            el.style.visibility = "visible";
            el.style.opacity = f2(o);
            el.style.transform = y ? `translate3d(0,${y.toFixed(1)}%,0)` : "";
          }
        });
      }
      // the prize link is a real stop for the keyboard only while it is in the tray
      const link = prizeLinkRef.current;
      const shown = trayState.cur === prizeIndex && clock - trayState.curT0 > t.rise * 0.4;
      put(link, shown ? "on" : "off", () => {
        if (!link) return;
        if (shown) {
          link.removeAttribute("tabindex");
          link.removeAttribute("aria-hidden");
          link.style.pointerEvents = "";
        } else {
          link.setAttribute("tabindex", "-1");
          link.setAttribute("aria-hidden", "true");
          link.style.pointerEvents = "none";
        }
      });
      const bp = clamp01((clock - trayState.bumpT0) / 220);
      const bump = reduced || bp >= 1 ? 0 : Math.sin(bp * Math.PI) * 2.5;
      put(tray, bump.toFixed(1), () => {
        tray.style.transform = bump ? `translate3d(0,${bump.toFixed(1)}px,0)` : "";
      });

      // the token
      const coinEl = coinRef.current;
      if (coinEl) {
        let sx = 1;
        let o = 1;
        if (coin.mode === "slot") {
          const p = clamp01((clock - coin.t0) / 150);
          sx = 1 - 0.85 * p;
          o = 1 - p * 0.6;
        } else if (coin.mode === "gone") o = 0;
        else if (coin.mode === "appear") {
          const p = clamp01((clock - coin.t0) / 260);
          o = p;
          sx = 0.7 + 0.3 * p;
        }
        const x = coin.mode === "appear" ? 0 : coin.x;
        const y = coin.mode === "appear" ? 0 : coin.y;
        const key = `${x.toFixed(1)}|${y.toFixed(1)}|${f2(sx)}|${f2(o)}|${coin.mode === "drag" ? 1 : 0}`;
        put(coinEl, key, () => {
          coinEl.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${f2(sx)},${coin.mode === "appear" ? f2(sx) : "1"})`;
          coinEl.style.opacity = f2(o);
          coinEl.style.zIndex = coin.mode === "drag" || coin.mode === "glide" ? "30" : "";
        });
      }

      // the little screen
      let codeTxt = "--";
      let msg = credit ? tx.screen.credit : tx.screen.ready;
      const nameOf = (i: number) => (i === prizeIndex ? tx.prize.label : (tx.list[i]?.name ?? ""));
      // a pack the visitor points at is named even while the machine sells one by itself
      const pointed = job && !job.user && hot >= 0 && hot < slotCount && hot !== job.slot ? hot : -1;
      if (pointed >= 0) {
        codeTxt = codeOf(pointed);
        msg = slots[pointed].stocked ? nameOf(pointed) : tx.screen.refill;
      } else if (job) {
        const e = clock - job.t0;
        const c = codeOf(job.slot);
        if (e < job.coin) {
          msg = tx.screen.credit;
        } else if (e < job.coin + job.code * 0.4) {
          codeTxt = `${c[0]}_`;
          msg = nameOf(job.slot);
        } else {
          codeTxt = c;
          msg = job.phase >= 2 ? tx.screen.tray : nameOf(job.slot);
        }
        if (reduced) {
          codeTxt = c;
          msg = job.phase >= 2 ? tx.screen.tray : nameOf(job.slot);
        }
      } else if (pendingRow !== null) {
        codeTxt = `${ROWS[pendingRow]}_`;
      } else if (hot >= 0 && hot < slotCount) {
        codeTxt = codeOf(hot);
        msg = slots[hot].stocked ? nameOf(hot) : tx.screen.refill;
      } else if (!credit && recent && clock - recent.t < RECENT_MS) {
        codeTxt = codeOf(recent.slot);
        msg = tx.screen.tray;
      }
      put(codeRef.current, codeTxt, () => {
        if (codeRef.current) codeRef.current.textContent = codeTxt;
      });
      put(msgRef.current, msg, () => {
        if (msgRef.current) msgRef.current.textContent = msg;
      });

      // the glare
      const gl = glareRef.current;
      if (gl) {
        const gx = (glare.x - 0.5) * glassW * 1.1;
        put(gl, gx.toFixed(1), () => {
          gl.style.transform = `translate3d(${gx.toFixed(1)}px,0,0) skewX(-8deg)`;
        });
      }
    };

    const busy = (moving: boolean) =>
      (autoplay && !reduced) ||
      !!job ||
      queued !== null ||
      moving ||
      coin.mode === "drag" ||
      clock < animUntil ||
      pendingRow !== null;

    const frame = (now: number) => {
      raf = 0;
      const dt = last ? Math.min(64, now - last) : 16;
      last = now;
      clock += dt;
      const moving = update(dt);
      render();
      if (busy(moving)) schedule();
      else last = 0;
    };
    const schedule = () => {
      if (!raf && onScreen && pageVisible) raf = requestAnimationFrame(frame);
    };
    function kick() {
      schedule();
    }

    // ---- pointer ----
    const slotOf = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return -1;
      const li = target.closest("[data-vh-slot]");
      if (!li || !glass.contains(li)) return -1;
      return Number((li as HTMLElement).dataset.vhSlot);
    };
    const onRootMove = (e: PointerEvent) => {
      const box = glass.getBoundingClientRect();
      if (box.width > 0) {
        glare.target = clamp((e.clientX - box.left) / box.width, -0.35, 1.35);
        glare.pointer = true;
      }
      if (e.pointerType === "mouse") {
        const i = slotOf(e.target);
        if (i !== hover) hover = i;
        if (kbd) kbd = false;
      }
      if (e.target instanceof Node && machine.contains(e.target)) lastUser = clock;
      if (drag && e.pointerId === drag.id) {
        const k = scaleOf(dish);
        const a = dish.getBoundingClientRect();
        coin.x = (e.clientX - (a.left + a.width / 2)) / k - drag.ox;
        coin.y = (e.clientY - (a.top + a.height / 2)) / k - drag.oy;
      }
      kick();
    };
    const onRootLeave = (e: PointerEvent) => {
      if (drag) return;
      if (e.pointerType === "mouse") hover = -1;
      glare.pointer = false;
      kick();
    };
    const onGlassClick = (e: MouseEvent) => {
      const i = slotOf(e.target);
      if (i >= 0) userVend(i);
    };
    const onTrayClick = (e: MouseEvent) => {
      if (isControl(e.target)) return;
      take();
    };

    const blockSelect = (e: Event) => e.preventDefault();
    const lockSelection = () => {
      root.style.userSelect = "none";
      root.style.setProperty("-webkit-user-select", "none");
      document.body.style.userSelect = "none";
      document.body.style.setProperty("-webkit-user-select", "none");
      document.addEventListener("selectstart", blockSelect, true);
    };
    const unlockSelection = () => {
      root.style.userSelect = "";
      root.style.removeProperty("-webkit-user-select");
      document.body.style.userSelect = "";
      document.body.style.removeProperty("-webkit-user-select");
      document.removeEventListener("selectstart", blockSelect, true);
    };

    const coinEl = coinRef.current;
    const onCoinDown = (e: PointerEvent) => {
      if (drag || (e.pointerType === "mouse" && e.button !== 0)) return;
      if (coin.mode !== "home" && coin.mode !== "glide") return;
      e.preventDefault();
      const k = scaleOf(dish);
      const a = dish.getBoundingClientRect();
      const px = (e.clientX - (a.left + a.width / 2)) / k;
      const py = (e.clientY - (a.top + a.height / 2)) / k;
      coin.mode = "drag";
      drag = { id: e.pointerId, ox: px - coin.x, oy: py - coin.y };
      root.dataset.vhDrag = "1";
      lockSelection();
      lastUser = clock;
      try {
        coinEl?.setPointerCapture(e.pointerId);
      } catch {
        /* capture is a nicety */
      }
      kick();
    };
    const endDrag = (e: PointerEvent, cancelled: boolean) => {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      delete root.dataset.vhDrag;
      unlockSelection();
      try {
        coinEl?.releasePointerCapture(e.pointerId);
      } catch {
        /* already released */
      }
      lastUser = clock;
      const d = Math.hypot(coin.x - slit.x, coin.y - slit.y);
      coin.mode = "home";
      if (!cancelled && d < 36 && !credit) coinGlide(slit.x, slit.y, 140, true, true);
      else coinGlide(0, 0, reduced ? 160 : 280, false, false);
      kick();
    };
    const onCoinUp = (e: PointerEvent) => endDrag(e, false);
    const onCoinCancel = (e: PointerEvent) => endDrag(e, true);

    // ---- keyboard (the glass) ----
    const key = (k: string) => {
      const cols = 2;
      const move = (to: number) => {
        sel = clamp(to, 0, slotCount - 1);
        kbd = true;
        lastUser = clock;
        kick();
      };
      if (k === "ArrowRight") move(kbd ? sel + 1 : sel);
      else if (k === "ArrowLeft") move(kbd ? sel - 1 : sel);
      else if (k === "ArrowDown") move(kbd ? (sel + cols < slotCount ? sel + cols : sel) : sel);
      else if (k === "ArrowUp") move(kbd ? (sel - cols >= 0 ? sel - cols : sel) : sel);
      else if (k === "Home") move(0);
      else if (k === "End") move(slotCount - 1);
      else if (k === "Enter" || k === " ") {
        kbd = true;
        userVend(sel);
      } else if (k === "Escape") {
        pendingRow = null;
        kbd = false;
        lastUser = clock;
        kick();
      } else {
        const up = k.toUpperCase();
        const row = ROWS.indexOf(up);
        if (up.length === 1 && row >= 0 && row < rows) {
          pendingRow = row;
          pendingT0 = clock;
          lastUser = clock;
          kick();
        } else if (k === "1" || k === "2") {
          if (pendingRow === null) return true;
          const i = pendingRow * 2 + Number(k) - 1;
          pendingRow = null;
          if (i < slotCount) {
            sel = i;
            userVend(i);
          } else kick();
        } else return false;
      }
      return true;
    };

    const onReduce = () => {
      reduced = reduceQuery.matches;
      kick();
    };
    const onVisibility = () => {
      pageVisible = !document.hidden;
      last = 0;
      kick();
    };
    const io =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(
            ([entry]) => {
              onScreen = entry.isIntersecting;
              last = 0;
              kick();
            },
            { rootMargin: "64px" },
          );
    io?.observe(root);
    const ro =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            measure();
            kick();
          });
    ro?.observe(glass);
    ro?.observe(machine);
    reduceQuery.addEventListener("change", onReduce);
    document.addEventListener("visibilitychange", onVisibility);
    if (interactive) {
      root.addEventListener("pointermove", onRootMove);
      root.addEventListener("pointerleave", onRootLeave);
      glass.addEventListener("click", onGlassClick);
      tray.addEventListener("click", onTrayClick);
      coinEl?.addEventListener("pointerdown", onCoinDown);
      coinEl?.addEventListener("pointerup", onCoinUp);
      coinEl?.addEventListener("pointercancel", onCoinCancel);
    }
    apiRef.current = {
      vend: userVend,
      key,
      take,
      focus: (on) => {
        focused = on;
        if (!on) kbd = false;
        kick();
      },
      trayHold: (on) => {
        trayHeld = on;
        lastUser = clock;
        kick();
      },
    };
    measure();
    render();
    kick();

    return () => {
      apiRef.current = null;
      if (raf) cancelAnimationFrame(raf);
      io?.disconnect();
      ro?.disconnect();
      reduceQuery.removeEventListener("change", onReduce);
      document.removeEventListener("visibilitychange", onVisibility);
      root.removeEventListener("pointermove", onRootMove);
      root.removeEventListener("pointerleave", onRootLeave);
      glass.removeEventListener("click", onGlassClick);
      tray.removeEventListener("click", onTrayClick);
      coinEl?.removeEventListener("pointerdown", onCoinDown);
      coinEl?.removeEventListener("pointerup", onCoinUp);
      coinEl?.removeEventListener("pointercancel", onCoinCancel);
      if (drag) unlockSelection();
      delete root.dataset.vhDrag;
    };
  }, [autoplay, interactive, slotCount, holdSeconds]);

  const onGlassKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || !apiRef.current || e.altKey || e.ctrlKey || e.metaKey) return;
    if (apiRef.current.key(e.key)) e.preventDefault();
  };

  const keypad = [...ROWS.slice(0, rows).split(""), "1", "2", "×"];
  const arrow = (
    <svg aria-hidden focusable="false" width={14} height={10} viewBox="0 0 14 10" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      <path d="M1 5h11M8.5 1.5 12 5 8.5 8.5" />
    </svg>
  );
  const ring = "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
  const [initBack, initFront] = coilPaths(0);

  return (
    <section
      ref={rootRef}
      aria-labelledby={headingId}
      data-vh-int={interactive ? "1" : "0"}
      className={cn(
        "vh-root relative isolate flex min-h-full w-full items-center justify-center overflow-hidden bg-background font-sans text-foreground",
        interactive && "[touch-action:pan-y]",
        className,
      )}
      style={rootStyle}
    >
      <style>{STYLES}</style>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 [background-image:radial-gradient(ellipse_60%_55%_at_72%_50%,color-mix(in_oklab,currentColor_5%,transparent),transparent_70%)]"
      />

      <div className="grid w-full max-w-[64rem] grid-cols-1 items-center gap-10 px-4 py-10 sm:px-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-14 lg:py-8">
        <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
          <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase leading-5 tracking-[0.2em] text-muted-foreground sm:text-xs">
            <span aria-hidden className="size-1.5 rounded-full bg-primary" />
            {eyebrow}
          </span>
          <h1
            id={headingId}
            className="mt-4 max-w-[15em] text-balance text-[2.2rem] font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-[3.25rem]"
          >
            {heading}
          </h1>
          {subheading ? (
            <p className="mt-4 max-w-[34rem] text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">{subheading}</p>
          ) : null}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
            <a
              href={primaryAction.href}
              className={cn(
                "inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius)] bg-primary px-5 text-[15px] font-medium text-primary-foreground transition-colors hover:bg-primary/90",
                ring,
              )}
            >
              {primaryAction.label}
              {arrow}
            </a>
            {secondaryAction ? (
              <a
                href={secondaryAction.href}
                className={cn(
                  "inline-flex h-11 items-center justify-center rounded-[var(--radius)] border border-border bg-background px-5 text-[15px] font-medium text-foreground transition-colors hover:bg-muted",
                  ring,
                )}
              >
                {secondaryAction.label}
              </a>
            ) : null}
          </div>
        </div>

        <div className="flex w-full flex-col items-center gap-3">
          <div
            ref={machineRef}
            className="relative w-full max-w-[24rem] rounded-[calc(var(--radius)+12px)] border border-border bg-card p-3 text-card-foreground shadow-[0_1px_0_var(--vh-shadow),0_30px_60px_-34px_var(--vh-shadow)]"
          >
            <div className="mb-2.5 flex items-center justify-between px-1">
              <span className="truncate font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-muted-foreground">{machineName}</span>
              <span aria-hidden className="flex gap-1">
                <span className="size-1.5 rounded-full bg-border" />
                <span className="size-1.5 rounded-full bg-border" />
                <span className="size-1.5 rounded-full bg-primary" />
              </span>
            </div>

            <div className="flex gap-2.5">
              <div
                ref={glassRef}
                role="group"
                aria-label={machineLabel}
                aria-describedby={interactive ? keysId : undefined}
                tabIndex={interactive ? 0 : undefined}
                onKeyDown={interactive ? onGlassKey : undefined}
                onFocus={(e) => {
                  if (e.target === e.currentTarget) apiRef.current?.focus(true);
                }}
                onBlur={(e) => {
                  if (e.target === e.currentTarget) apiRef.current?.focus(false);
                }}
                className={cn(
                  "relative min-w-0 flex-1 overflow-hidden rounded-[var(--radius)] border border-border bg-muted/40 [touch-action:manipulation]",
                  ring,
                )}
              >
                <ul className="relative grid grid-cols-2">
                  {Array.from({ length: slotCount }, (_, i) => {
                    const isPrize = i === prizeIndex;
                    const p = isPrize ? null : list[i];
                    return (
                      <li
                        key={i}
                        ref={(el) => {
                          slotRefs.current[i] = el;
                        }}
                        data-vh-slot={i}
                        aria-hidden={isPrize ? true : undefined}
                        className="vh-slot relative h-[94px] select-none sm:h-[100px] lg:h-[106px]"
                      >
                        <svg aria-hidden focusable="false" viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full text-foreground">
                          <path
                            ref={(el) => {
                              coilBackRefs.current[i] = el;
                            }}
                            d={initBack}
                            fill="none"
                            stroke="currentColor"
                            strokeOpacity={0.42}
                            strokeWidth={1.4}
                            vectorEffect="non-scaling-stroke"
                            strokeLinecap="round"
                          />
                        </svg>
                        <div
                          ref={(el) => {
                            packRefs.current[i] = el;
                          }}
                          data-vh-empty={isPrize ? "1" : undefined}
                          className={cn(
                            "vh-pack absolute bottom-[17%] left-[20%] right-[20%] top-[18%] flex flex-col overflow-hidden rounded-[calc(var(--radius)-2px)] border shadow-[0_6px_14px_-10px_var(--vh-shadow)]",
                            isPrize ? "border-transparent bg-primary text-primary-foreground" : "border-border bg-background text-foreground",
                          )}
                        >
                          <span
                            aria-hidden
                            className="block h-1.5 w-full shrink-0"
                            style={{ background: isPrize ? "transparent" : `var(--vh-c${i % 5})` }}
                          />
                          <span
                            className={cn(
                              "flex flex-1 items-center justify-center text-center font-semibold [overflow-wrap:anywhere]",
                              isPrize ? "px-1 text-[10px] leading-[1.15]" : "px-1.5 text-[11px] leading-tight sm:text-xs",
                            )}
                          >
                            <span className="line-clamp-3 text-balance">{isPrize ? prize.label : p?.name}</span>
                          </span>
                          {p?.detail ? <span className="sr-only">{p.detail}</span> : null}
                        </div>
                        <svg aria-hidden focusable="false" viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full text-foreground">
                          <path
                            ref={(el) => {
                              coilFrontRefs.current[i] = el;
                            }}
                            d={initFront}
                            fill="none"
                            stroke="currentColor"
                            strokeOpacity={0.62}
                            strokeWidth={1.8}
                            vectorEffect="non-scaling-stroke"
                            strokeLinecap="round"
                          />
                        </svg>
                        <span className="vh-tag absolute inset-x-1.5 bottom-0 flex h-[13%] items-center justify-center border-t border-border bg-card/80 font-mono text-[9px] font-medium tracking-[0.18em] text-muted-foreground sm:text-[10px]">
                          {codeOf(i)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <div ref={glareRef} aria-hidden className="vh-glare pointer-events-none absolute inset-y-0 left-1/4 w-1/2 mix-blend-screen" />
              </div>

              <div className="relative z-[2] flex w-[5.5rem] shrink-0 flex-col gap-2.5">
                <div aria-hidden className="rounded-[calc(var(--radius)-2px)] bg-foreground px-2 py-1.5 font-mono text-background">
                  <span ref={codeRef} className="block text-lg leading-6 tracking-[0.14em] tabular-nums">
                    --
                  </span>
                  <span ref={msgRef} className="line-clamp-2 block min-h-[2.3em] text-[9px] uppercase leading-[1.15] tracking-[0.08em] opacity-80">
                    {screenTexts.ready}
                  </span>
                </div>
                <div aria-hidden className="grid grid-cols-3 gap-1">
                  {keypad.map((k) => (
                    <button
                      key={k}
                      type="button"
                      tabIndex={-1}
                      disabled={!interactive}
                      onClick={() => apiRef.current?.key(k === "×" ? "Escape" : k)}
                      className="vh-key h-8 lg:h-9 rounded-[calc(var(--radius)-4px)] border border-border bg-background font-mono text-[11px] font-medium text-foreground shadow-[0_1px_0_var(--vh-shadow)] hover:bg-muted disabled:opacity-60"
                    >
                      {k}
                    </button>
                  ))}
                </div>
                <div aria-hidden className="mt-auto flex flex-col items-center gap-1.5 rounded-[calc(var(--radius)-2px)] border border-border bg-muted/60 py-2">
                  <span ref={slitRef} className="block h-7 w-1.5 rounded-full bg-foreground/75 shadow-[0_0_0_3px_var(--vh-shadow)]" />
                  <span className="font-mono text-[8px] uppercase tracking-[0.2em] text-muted-foreground">token</span>
                </div>
                <div ref={dishRef} className="relative h-11 rounded-[calc(var(--radius)-2px)] border border-border bg-muted shadow-[inset_0_4px_8px_-4px_var(--vh-shadow)]">
                  <span
                    ref={coinRef}
                    aria-hidden
                    className="vh-coin absolute left-1/2 top-1/2 -ml-[13px] -mt-[13px] block size-[26px] select-none rounded-full border-2 border-foreground/40 bg-card shadow-[0_2px_4px_var(--vh-shadow)]"
                  >
                    <span className="absolute inset-[4px] rounded-full border border-foreground/25" />
                    <span className="absolute left-1/2 top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary" />
                  </span>
                </div>
              </div>
            </div>

            <div
              ref={trayRef}
              className="relative mt-2.5 h-[68px] overflow-hidden rounded-[var(--radius)] border border-border bg-muted shadow-[inset_0_8px_14px_-8px_var(--vh-shadow)]"
            >
              {list.map((p, i) => (
                <div
                  key={i}
                  ref={(el) => {
                    trayItemRefs.current[i] = el;
                  }}
                  aria-hidden
                  className="vh-ti absolute inset-1.5 flex cursor-pointer items-center gap-3 rounded-[calc(var(--radius)-2px)] border border-border bg-background px-3 text-left"
                >
                  <span className="block h-8 w-1.5 shrink-0 rounded-full" style={{ background: `var(--vh-c${i % 5})` }} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold leading-5">{p.name}</span>
                    {p.detail ? <span className="line-clamp-2 block text-[11px] leading-[1.25] text-muted-foreground">{p.detail}</span> : null}
                  </span>
                  <span className="shrink-0 font-mono text-[10px] tracking-[0.16em] text-muted-foreground">{codeOf(i)}</span>
                </div>
              ))}
              <div
                ref={(el) => {
                  trayItemRefs.current[prizeIndex] = el;
                }}
                data-vh-first="1"
                className="vh-ti absolute inset-0 flex items-center justify-center p-1.5"
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") apiRef.current?.trayHold(true);
                }}
                onPointerLeave={() => apiRef.current?.trayHold(false)}
                onFocus={() => apiRef.current?.trayHold(true)}
                onBlur={() => apiRef.current?.trayHold(false)}
              >
                <a
                  ref={prizeLinkRef}
                  href={prize.href}
                  className={cn(
                    "inline-flex h-full w-full items-center justify-center gap-2 rounded-[calc(var(--radius)-2px)] bg-primary px-4 text-[15px] font-semibold text-primary-foreground shadow-[0_6px_16px_-10px_var(--vh-shadow)] transition-colors hover:bg-primary/90",
                    ring,
                  )}
                >
                  {prize.label}
                  {arrow}
                </a>
              </div>
            </div>
          </div>

          {interactive && hint ? (
            <p className="max-w-[24rem] select-none text-balance text-center font-mono text-[10.5px] uppercase leading-5 tracking-[0.14em] text-muted-foreground sm:text-[11px]">
              {hint}
            </p>
          ) : null}
          {interactive ? (
            <span id={keysId} className="sr-only">
              {keysLabel}
            </span>
          ) : null}
          <p ref={liveRef} aria-live="polite" className="sr-only" />
        </div>
      </div>
    </section>
  );
}

export default VendingHero;

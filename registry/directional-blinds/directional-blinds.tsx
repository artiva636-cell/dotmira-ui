"use client";
/**
 * Directional Blinds (Dotmira catalog)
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

/** Which way the visitor is travelling: "forward" sweeps in reading direction, "back" sweeps against it. */
export type BlindsDirection = "forward" | "back";

/** What a `label` render function receives: the page being opened and the way the slats travel. */
export type BlindsLabelInfo = {
  /** The incoming `transitionKey`. */
  key: string | number;
  /** The direction of the running transition. */
  direction: BlindsDirection;
};

/**
 * Props of {@link DirectionalBlinds}.
 */
export type DirectionalBlindsProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  /**
   * Identity of the view that is shown: a route path, a tab id, a step number.
   * Every change closes the slats, swaps the content while it is covered and opens them again.
   * Required.
   */
  transitionKey: string | number;
  /**
   * Direction of travel for the next change. `"forward"` closes and opens the slats left to right,
   * `"back"` right to left (mirrored automatically inside `dir="rtl"`). Pair it with
   * {@link useNavigationDirection} to infer it from the key history. Default `"forward"`.
   */
  direction?: BlindsDirection;
  /** The current view. While the slats close, the previous view stays on screen. */
  children?: React.ReactNode;
  /** Number of vertical slats, 2–24. Default `7`. */
  slats?: number;
  /** Time in milliseconds one slat takes to close (and, again, to open). Default `360`. */
  duration?: number;
  /** Delay in milliseconds between neighbouring slats. Default `36`. */
  stagger?: number;
  /** Time in milliseconds the content stays covered after the swap. Default `120`. */
  hold?: number;
  /** CSS easing of every slat movement. Default `"cubic-bezier(0.76, 0, 0.24, 1)"`. */
  easing?: string;
  /**
   * Text or element painted across the closed slats, for example the name of the next page.
   * A function receives `{ key, direction }` of the running transition. Default: none.
   */
  label?: React.ReactNode | ((info: BlindsLabelInfo) => React.ReactNode);
  /**
   * `"user"` follows the visitor's "reduce motion" setting, `"always"` forces the reduced version,
   * `"never"` ignores the setting. The reduced version is a short cross-fade without slats. Default `"user"`.
   */
  reducedMotion?: "user" | "always" | "never";
  /**
   * When the new view is taller or shorter, ease the wrapper between the two heights while the slats cover it
   * (skipped in the reduced version). Default `true`.
   */
  animateHeight?: boolean;
  /** Called with the new key once the old content is covered and the new one has been put in place. */
  onCovered?: (key: string | number) => void;
  /** Called with the key when the transition has fully finished. */
  onComplete?: (key: string | number) => void;
  /**
   * Extra classes for every slat, e.g. `"bg-foreground text-background"` to change the slat colour (the fine ribs
   * follow the text colour). Default: `bg-primary text-primary-foreground` with vane shading and a cast shadow.
   */
  slatClassName?: string;
  /**
   * Extra classes for the label box. Default style: large semibold sans, `text-primary-foreground`, centred on
   * the visible part of the wrapper (so it stays on screen when the wrapper is a long page).
   */
  labelClassName?: string;
};

type Phase = "idle" | "closing" | "covered" | "opening" | "fading-out" | "fade-swap" | "fading-in";

type Engine = {
  phase: Phase;
  /** +1 when the slats travel to the right, -1 to the left. */
  sign: 1 | -1;
  anims: Animation[];
  timers: number[];
  /** Bumped on every new run and on unmount; stale callbacks compare against it. */
  token: number;
  hadFocus: boolean;
  /** Wrapper height just before the swap, for the height easing. */
  fromHeight: number;
  /** Stops a running height easing and restores the wrapper's own overflow at once. */
  stopHeight: (() => void) | null;
  /** Keeps the label in the visible part of a tall wrapper while the slats are out. */
  onScroll: (() => void) | null;
};

const DEFAULT_EASING = "cubic-bezier(0.76, 0, 0.24, 1)";
/** Extra distance (px) a waiting slat is parked beyond its edge, so neither its shadow nor a sub-pixel sliver shows. */
const PARK = 48;

/** translateX that parks a slat panel fully outside its slot on the side `side` (+1 right, -1 left). */
function parked(side: 1 | -1) {
  return `translateX(calc(${side * 100}% + ${side * PARK}px))`;
}

/*
 * Slat surface. The base colour is the slat's own (bg-primary by default) and the ribs use its text colour
 * (text-primary-foreground), so a theme or slatClassName recolours everything; light and shade are neutral
 * white/black, so they read the same on light and dark slats. --db-sign (+1 or -1) mirrors the shading with
 * the direction of travel.
 */
/** A louvre-like vane: lit trailing edge, shaded leading edge. */
const VANE =
  "linear-gradient(90deg, rgb(255 255 255 / 0.2) 0, rgb(255 255 255 / 0.06) 9%, transparent 32%, transparent 58%, rgb(0 0 0 / 0.24) 100%)";
/** Fine horizontal ribs, like woven blind fabric. */
const RIBS = "repeating-linear-gradient(0deg, color-mix(in oklab, currentColor 6%, transparent) 0 1px, transparent 1px 5px)";
/** Every second slat is a touch darker, so the closed set reads as separate vanes. */
const TINT = "linear-gradient(rgb(0 0 0 / 0.06), rgb(0 0 0 / 0.06))";
/** Light across the whole closed set; it lives on the still counter-layer, so it does not travel with the slats. */
const SHEEN =
  "radial-gradient(120% 90% at 20% 0%, rgb(255 255 255 / 0.16), transparent 62%), radial-gradient(90% 80% at 100% 100%, rgb(0 0 0 / 0.2), transparent 70%)";
/** Shadow the leading edge casts on the content still uncovered. */
const SLAT_SHADOW = "calc(var(--db-sign, 1) * 18px) 0 34px -6px rgb(0 0 0 / 0.38)";
/** Darkening of a slat while it turns (moves); it clears as the slat settles. */
const SHADE = 0.4;

const useIsoLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

function clampInt(value: number | undefined, min: number, max: number, fallback: number) {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function nonNegative(value: number | undefined, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : fallback;
}

/** `true` while the visitor asks the system for less motion. */
function usePrefersReducedMotion() {
  const [reduced, setReduced] = React.useState(false);
  React.useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, []);
  return reduced;
}

/** Current horizontal offset of an element in px, including a running animation. */
function translateXOf(el: HTMLElement) {
  try {
    const transform = getComputedStyle(el).transform;
    if (!transform || transform === "none") return 0;
    return new DOMMatrixReadOnly(transform).m41;
  } catch {
    return 0;
  }
}

/**
 * Page transition with vertical blinds that follow the navigation direction.
 *
 * Whenever `transitionKey` changes, `slats` vertical slats close across the content one after another in the
 * direction of travel (forward: left to right, back: right to left), the content is swapped while it is covered,
 * and the slats open again, continuing the same way. An optional `label` (for example the next page name) is
 * painted across the closed slats. With "reduce motion" the change is a short cross-fade.
 *
 * Accessibility: the slats are decorative (`aria-hidden`), the wrapper is `aria-busy` during the change, and the
 * swap never moves focus, except when the focused element was inside the old content and disappeared with it:
 * then focus goes to the content wrapper instead of being lost to `<body>`. When the component is off screen or
 * the tab is hidden, the content is swapped instantly.
 *
 * @example Plain state (tabs, steps, a wizard) — the recommended way: you own the key, nothing else is needed
 * ```tsx
 * const [step, setStep] = useState(0);
 * const direction = useNavigationDirection(step, { order: [0, 1, 2] });
 * <DirectionalBlinds transitionKey={step} direction={direction} label={`Step ${step + 1}`}>
 *   <Step index={step} />
 * </DirectionalBlinds>
 * ```
 *
 * @example React Router — pass the location to `<Routes>` so the old route stays until it is covered
 * ```tsx
 * function AnimatedRoutes() {
 *   const location = useLocation();
 *   // Path plus query: /search?q=a → /search?q=b is a change too
 *   const routeKey = location.pathname + location.search;
 *   // location.key is unique per history entry, so going back to an earlier entry reads as "back"
 *   const direction = useNavigationDirection(location.key);
 *   return (
 *     <DirectionalBlinds transitionKey={routeKey} direction={direction}>
 *       <Routes location={location}>
 *         <Route path="/" element={<Home />} />
 *         <Route path="/work" element={<Work />} />
 *       </Routes>
 *     </DirectionalBlinds>
 *   );
 * }
 * ```
 *
 * @example Next.js App Router — UNOFFICIAL pattern, check it after every Next.js upgrade
 * ```tsx
 * // app/page-transition.tsx. Render it from app/layout.tsx, inside <Suspense> (useSearchParams needs it):
 * //   <Suspense fallback={children}><PageTransition>{children}</PageTransition></Suspense>
 * // Not from template.tsx: it remounts on every navigation, so the wrapper would lose the previous page.
 * "use client";
 * import { useContext, useRef } from "react";
 * import { usePathname, useSearchParams } from "next/navigation";
 * // NOT a public Next.js API: an internal module that has moved between releases. It keeps the old page
 * // rendered while the slats close (the "frozen router" pattern). If the import breaks after an upgrade, drop
 * // FrozenRouter and render {children} directly: the transition still runs, but the new page appears at once
 * // under the closing slats instead of after they have covered the old one.
 * import { LayoutRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
 *
 * function FrozenRouter({ children }: { children: React.ReactNode }) {
 *   const context = useContext(LayoutRouterContext);
 *   const frozen = useRef(context).current;
 *   return <LayoutRouterContext.Provider value={frozen}>{children}</LayoutRouterContext.Provider>;
 * }
 *
 * export function PageTransition({ children }: { children: React.ReactNode }) {
 *   const pathname = usePathname();
 *   const query = useSearchParams().toString();
 *   // Path plus query: a change of the query alone (/search?q=a → /search?q=b) must play a transition too,
 *   // because the content (and the FrozenRouter inside it) is remounted only when this key changes
 *   const routeKey = query ? `${pathname}?${query}` : pathname;
 *   const direction = useNavigationDirection(routeKey);
 *   return (
 *     <DirectionalBlinds transitionKey={routeKey} direction={direction} label={pathname}>
 *       <FrozenRouter>{children}</FrozenRouter>
 *     </DirectionalBlinds>
 *   );
 * }
 * ```
 */
export function DirectionalBlinds({
  transitionKey,
  direction = "forward",
  children,
  slats,
  duration,
  stagger,
  hold,
  easing = DEFAULT_EASING,
  label,
  reducedMotion = "user",
  animateHeight = true,
  onCovered,
  onComplete,
  slatClassName,
  labelClassName,
  className,
  ...rest
}: DirectionalBlindsProps) {
  const count = clampInt(slats, 2, 24, 7);
  const systemReduced = usePrefersReducedMotion();
  const reduced = reducedMotion === "always" || (reducedMotion === "user" && systemReduced);

  const [shownKey, setShownKey] = React.useState(transitionKey);
  const inSync = Object.is(shownKey, transitionKey);

  const rootRef = React.useRef<HTMLDivElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const overlayRef = React.useRef<HTMLDivElement>(null);
  const panelRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const counterRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const shadeRefs = React.useRef<(HTMLSpanElement | null)[]>([]);
  const visibleRef = React.useRef(true);
  const shownKeyRef = React.useRef(shownKey);
  // Children of the last render in which the key matched: shown while the slats close over them
  const syncedChildren = React.useRef<React.ReactNode>(children);
  const engine = React.useRef<Engine>({
    phase: "idle",
    sign: 1,
    anims: [],
    timers: [],
    token: 0,
    hadFocus: false,
    fromHeight: 0,
    stopHeight: null,
    onScroll: null,
  });

  const latest = React.useRef({
    transitionKey,
    direction,
    duration: nonNegative(duration, 360),
    stagger: nonNegative(stagger, 36),
    hold: nonNegative(hold, 120),
    easing,
    reduced,
    animateHeight,
    onCovered,
    onComplete,
  });

  useIsoLayoutEffect(() => {
    latest.current = {
      transitionKey,
      direction,
      duration: nonNegative(duration, 360),
      stagger: nonNegative(stagger, 36),
      hold: nonNegative(hold, 120),
      easing,
      reduced,
      animateHeight,
      onCovered,
      onComplete,
    };
    if (inSync) syncedChildren.current = children;
  });

  // --- engine helpers (they only touch refs, so any render's copy is safe to call) ---------------------------

  const clearRun = () => {
    const e = engine.current;
    for (const a of e.anims) a.cancel();
    for (const t of e.timers) window.clearTimeout(t);
    e.anims = [];
    e.timers = [];
  };

  /**
   * The label is centred on the part of the wrapper that is on screen, so it stays visible when the component
   * wraps a whole long page; a wrapper that fits the viewport keeps it centred on itself.
   */
  const placeLabel = () => {
    const root = rootRef.current;
    const overlay = overlayRef.current;
    if (!root || !overlay) return;
    const rect = root.getBoundingClientRect();
    const height = root.offsetHeight;
    const scale = height && rect.height ? rect.height / height : 1;
    const viewport = window.innerHeight || document.documentElement.clientHeight || 0;
    const top = Math.max(0, -rect.top) / scale;
    const bottom = Math.min(rect.height, viewport - rect.top) / scale;
    if (bottom - top < 1 || (top < 1 && bottom > height - 1)) {
      overlay.style.removeProperty("--db-label-top");
      overlay.style.removeProperty("--db-label-height");
      return;
    }
    overlay.style.setProperty("--db-label-top", `${top}px`);
    overlay.style.setProperty("--db-label-height", `${bottom - top}px`);
  };

  const setActive = (on: boolean) => {
    const e = engine.current;
    overlayRef.current?.toggleAttribute("data-active", on);
    if (on) rootRef.current?.setAttribute("aria-busy", "true");
    else rootRef.current?.removeAttribute("aria-busy");
    if (on && !e.onScroll) {
      let frame = 0;
      const onScroll = () => {
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          placeLabel();
        });
      };
      e.onScroll = () => {
        cancelAnimationFrame(frame);
        window.removeEventListener("scroll", onScroll, true);
      };
      window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    } else if (!on && e.onScroll) {
      e.onScroll();
      e.onScroll = null;
    }
  };

  const finish = () => {
    clearRun();
    setActive(false);
    engine.current.phase = "idle";
    latest.current.onComplete?.(shownKeyRef.current);
    // The key changed again during the last step: run once more for the newest one
    if (!Object.is(latest.current.transitionKey, shownKeyRef.current)) begin();
  };

  /** Put the latest key on screen (React commit follows, then `afterSwap` runs from the layout effect). */
  const swap = (phase: "covered" | "fade-swap" | "idle") => {
    const e = engine.current;
    const content = contentRef.current;
    e.hadFocus = Boolean(content && document.activeElement && content.contains(document.activeElement));
    e.fromHeight = rootRef.current?.offsetHeight ?? 0;
    e.phase = phase;
    const next = latest.current.transitionKey;
    if (Object.is(next, shownKeyRef.current)) afterSwap();
    else setShownKey(next);
  };

  const afterSwap = () => {
    const e = engine.current;
    const content = contentRef.current;
    if (e.hadFocus && content && !content.contains(document.activeElement)) {
      // Focusable only for this hand-over, so clicks on the content never focus the wrapper
      content.tabIndex = -1;
      content.addEventListener("blur", () => content.removeAttribute("tabindex"), { once: true });
      content.focus({ preventScroll: true });
    }
    e.hadFocus = false;
    if (e.phase === "covered") {
      easeHeight();
      latest.current.onCovered?.(shownKeyRef.current);
      const token = e.token;
      e.timers.push(window.setTimeout(() => token === engine.current.token && open(), latest.current.hold));
    } else if (e.phase === "fade-swap") {
      latest.current.onCovered?.(shownKeyRef.current);
      fadeIn();
    } else if (e.phase === "idle") {
      latest.current.onComplete?.(shownKeyRef.current);
    }
  };

  /** The new view has another height: ease from the old one behind the closed slats. */
  const easeHeight = () => {
    const e = engine.current;
    const root = rootRef.current;
    e.stopHeight?.();
    if (!root || !latest.current.animateHeight || typeof root.animate !== "function") return;
    const from = e.fromHeight;
    const to = root.offsetHeight;
    if (!from || Math.abs(to - from) < 2) return;
    // overflow: clip (unlike hidden) does not make the wrapper a scroll container, so position: sticky children
    // (a header, a sidebar) keep sticking during the easing. Without clip support a taller-than-viewport wrapper
    // is not eased at all, for the same reason.
    const clip = typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("overflow", "clip");
    if (!clip && Math.max(from, to) > (window.innerHeight || 0)) return;
    const overflow = root.style.overflow;
    root.style.overflow = clip ? "clip" : "hidden";
    const a = root.animate([{ height: `${from}px` }, { height: `${to}px` }], {
      duration: latest.current.hold + latest.current.duration * 0.6,
      easing: latest.current.easing,
    });
    let done = false;
    const stop = () => {
      if (done) return;
      done = true;
      a.cancel();
      root.style.overflow = overflow;
      if (engine.current.stopHeight === stop) engine.current.stopHeight = null;
    };
    a.onfinish = stop;
    e.stopHeight = stop;
  };

  const canAnimate = () => {
    const root = rootRef.current;
    return Boolean(
      root && typeof root.animate === "function" && visibleRef.current &&
        !(typeof document !== "undefined" && document.hidden),
    );
  };

  const close = (dir: BlindsDirection, fromCurrent: boolean) => {
    const e = engine.current;
    const root = rootRef.current;
    if (!root) return;
    const { duration: d, stagger: s, easing: ease } = latest.current;
    const rtl = getComputedStyle(root).direction === "rtl";
    const sign: 1 | -1 = (dir === "forward") !== rtl ? 1 : -1;

    // Positions of a half-open set of slats must be read before their animations are cancelled
    const starts = fromCurrent
      ? panelRefs.current.slice(0, count).map((p) => (p ? translateXOf(p) : 0))
      : null;
    const shadeStarts = fromCurrent
      ? shadeRefs.current.slice(0, count).map((el) => (el ? Number(getComputedStyle(el).opacity) || 0 : 0))
      : null;
    clearRun();
    e.token += 1;
    const token = e.token;
    e.phase = "closing";
    e.sign = sign;
    overlayRef.current?.style.setProperty("--db-sign", String(sign));
    placeLabel();
    setActive(true);

    const finished: Promise<unknown>[] = [];
    for (let i = 0; i < count; i += 1) {
      const panel = panelRefs.current[i];
      const counter = counterRefs.current[i];
      if (!panel || !counter) continue;
      const order = sign === 1 ? i : count - 1 - i;
      let from = parked(sign === 1 ? -1 : 1);
      let back = parked(sign);
      let time = d;
      let delay = order * s;
      if (starts) {
        const x = starts[i] ?? 0;
        const width = panel.offsetWidth || 1;
        from = `translateX(${x}px)`;
        back = `translateX(${-x}px)`;
        time = Math.max(120, d * Math.min(1, Math.abs(x) / width));
        delay = order * s * 0.5;
      }
      const timing: KeyframeAnimationOptions = { duration: time, delay, easing: ease, fill: "both" };
      const a = panel.animate([{ transform: from }, { transform: "translateX(0)" }], timing);
      const b = counter.animate([{ transform: back }, { transform: "translateX(0)" }], timing);
      e.anims.push(a, b);
      finished.push(a.finished, b.finished);
      const shade = shadeRefs.current[i];
      if (shade) e.anims.push(shade.animate([{ opacity: shadeStarts?.[i] ?? SHADE }, { opacity: 0 }], timing));
    }
    Promise.all(finished).then(
      () => {
        if (token === engine.current.token) swap("covered");
      },
      () => undefined,
    );
  };

  const open = () => {
    const e = engine.current;
    // The key moved on while the content was covered: show the newest one first, stay covered
    if (!Object.is(latest.current.transitionKey, shownKeyRef.current)) {
      swap("covered");
      return;
    }
    const { duration: d, stagger: s, easing: ease } = latest.current;
    const sign = e.sign;
    clearRun();
    e.token += 1;
    const token = e.token;
    e.phase = "opening";
    const finished: Promise<unknown>[] = [];
    for (let i = 0; i < count; i += 1) {
      const panel = panelRefs.current[i];
      const counter = counterRefs.current[i];
      if (!panel || !counter) continue;
      const order = sign === 1 ? i : count - 1 - i;
      const timing: KeyframeAnimationOptions = { duration: d, delay: order * s, easing: ease, fill: "both" };
      const a = panel.animate(
        [{ transform: "translateX(0)" }, { transform: parked(sign) }],
        timing,
      );
      const b = counter.animate(
        [{ transform: "translateX(0)" }, { transform: parked(sign === 1 ? -1 : 1) }],
        timing,
      );
      e.anims.push(a, b);
      finished.push(a.finished, b.finished);
      const shade = shadeRefs.current[i];
      if (shade) e.anims.push(shade.animate([{ opacity: 0 }, { opacity: SHADE }], timing));
    }
    Promise.all(finished).then(
      () => {
        if (token === engine.current.token) finish();
      },
      () => undefined,
    );
  };

  const fadeOut = () => {
    const e = engine.current;
    const content = contentRef.current;
    clearRun();
    setActive(false);
    e.token += 1;
    const token = e.token;
    if (!content) {
      swap("idle");
      return;
    }
    e.phase = "fading-out";
    rootRef.current?.setAttribute("aria-busy", "true");
    const a = content.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: "ease-out", fill: "forwards" });
    e.anims.push(a);
    a.finished.then(
      () => {
        if (token === engine.current.token) swap("fade-swap");
      },
      () => undefined,
    );
  };

  const fadeIn = () => {
    const e = engine.current;
    const content = contentRef.current;
    clearRun();
    e.token += 1;
    const token = e.token;
    if (!content) {
      finish();
      return;
    }
    e.phase = "fading-in";
    const a = content.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-in", fill: "both" });
    e.anims.push(a);
    a.finished.then(
      () => {
        if (token === engine.current.token) finish();
      },
      () => undefined,
    );
  };

  const begin = () => {
    const e = engine.current;
    // Already on the way to "covered": the newest key is picked up at the swap
    if (e.phase === "closing" || e.phase === "covered" || e.phase === "fading-out" || e.phase === "fade-swap") return;
    if (!canAnimate()) {
      clearRun();
      setActive(false);
      e.token += 1;
      swap("idle");
      return;
    }
    if (latest.current.reduced || e.phase === "fading-in") {
      fadeOut();
      return;
    }
    close(latest.current.direction, e.phase === "opening");
  };

  // --- effects ----------------------------------------------------------------------------------------------

  // A new key: start (or redirect) the transition
  React.useEffect(() => {
    // begin() reads everything else from refs, so these keys are the only real inputs
    if (!inSync) begin();
  }, [inSync, transitionKey, shownKey]);

  // The swapped content has been committed: restore focus if needed and open the slats
  useIsoLayoutEffect(() => {
    if (Object.is(shownKeyRef.current, shownKey)) return;
    shownKeyRef.current = shownKey;
    afterSwap();
  }, [shownKey]);

  // Off screen or in a hidden tab, changes are instant: no work for a page nobody sees
  React.useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => {
      visibleRef.current = Boolean(entry?.isIntersecting);
    });
    io.observe(root);
    return () => io.disconnect();
  }, []);

  // Unmount: stop everything, late promises and timers see a new token and do nothing
  React.useEffect(() => {
    const e = engine.current;
    return () => {
      for (const a of e.anims) a.cancel();
      for (const t of e.timers) window.clearTimeout(t);
      e.anims = [];
      e.timers = [];
      e.stopHeight?.();
      e.onScroll?.();
      e.onScroll = null;
      e.token += 1;
      e.phase = "idle";
    };
  }, []);

  const content = inSync ? children : syncedChildren.current;
  const labelNode =
    typeof label === "function" ? label({ key: transitionKey, direction }) : label;

  return (
    <div ref={rootRef} data-slot="directional-blinds" className={cn("relative isolate", className)} {...rest}>
      <div ref={contentRef} data-slot="directional-blinds-content" className="outline-none">
        <React.Fragment key={String(shownKey)}>{content}</React.Fragment>
      </div>
      <div
        ref={overlayRef}
        aria-hidden="true"
        data-slot="directional-blinds-slats"
        className="pointer-events-none absolute inset-0 z-10 hidden overflow-hidden rounded-[inherit] [container-type:inline-size] data-[active]:pointer-events-auto data-[active]:block"
      >
        {Array.from({ length: count }, (_, i) => (
          <div
            key={i}
            className="absolute inset-y-0 overflow-hidden"
            style={{
              left: `calc(${i} * 100cqw / ${count})`,
              // 1px overlap hides hairline seams between neighbouring slats
              width: i === count - 1 ? `calc(100cqw / ${count})` : `calc(100cqw / ${count} + 1px)`,
            }}
          >
            <div
              ref={(el) => {
                panelRefs.current[i] = el;
              }}
              className={cn(
                "absolute inset-0 overflow-hidden bg-primary text-primary-foreground will-change-transform",
                slatClassName,
              )}
              style={{ transform: parked(-1), boxShadow: SLAT_SHADOW }}
            >
              <span
                className="absolute inset-0"
                style={{
                  backgroundImage: i % 2 ? `${VANE}, ${RIBS}, ${TINT}` : `${VANE}, ${RIBS}`,
                  transform: "scaleX(var(--db-sign, 1))",
                }}
              />
              <span className="absolute inset-y-0 left-0 w-px bg-current opacity-30" />
              <div
                ref={(el) => {
                  counterRefs.current[i] = el;
                }}
                className="absolute inset-0 will-change-transform"
              >
                <div
                  className="absolute inset-y-0"
                  style={{ left: `calc(${-i} * 100cqw / ${count})`, width: "100cqw", backgroundImage: SHEEN }}
                />
                {labelNode != null && labelNode !== false && (
                  <div
                    className={cn(
                      "absolute flex flex-col items-center justify-center gap-3 px-6 text-center font-sans text-[clamp(1.5rem,6cqw,3.25rem)] font-semibold leading-[1.05] tracking-tight text-primary-foreground",
                      labelClassName,
                    )}
                    style={{
                      left: `calc(${-i} * 100cqw / ${count})`,
                      width: "100cqw",
                      top: "var(--db-label-top, 0px)",
                      height: "var(--db-label-height, 100%)",
                    }}
                  >
                    {labelNode}
                  </div>
                )}
              </div>
              <span
                ref={(el) => {
                  shadeRefs.current[i] = el;
                }}
                className="absolute inset-0 bg-black opacity-0"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

type HistoryState<K> = { key: K; stack: K[]; direction: BlindsDirection };

function stepHistory<K>(state: HistoryState<K>, key: K, order: readonly K[] | undefined, depth: number): HistoryState<K> {
  const stack = state.stack;
  const at = stack.lastIndexOf(key);
  let direction: BlindsDirection;
  if (order) {
    const from = order.indexOf(state.key);
    const to = order.indexOf(key);
    if (from >= 0 && to >= 0) direction = to >= from ? "forward" : "back";
    else direction = at >= 0 && at < stack.length - 1 ? "back" : "forward";
  } else {
    direction = at >= 0 && at < stack.length - 1 ? "back" : "forward";
  }
  const nextStack = direction === "back" && at >= 0 ? stack.slice(0, at + 1) : [...stack, key].slice(-depth);
  return { key, stack: nextStack, direction };
}

/**
 * Infers the navigation direction from the history of keys seen so far.
 *
 * - A key that is already in the history (and is not the current one) means "back"; the history is cut back to it.
 * - Any other key means "forward" and is added to the history.
 * - With `order` (for example the nav items in their visual order) the direction is the order of the two keys
 *   instead: moving to an item further along is "forward", to an earlier one "back". Keys outside `order` fall back
 *   to the history rule.
 *
 * Returns the direction of the last change (`"forward"` before the first one). The result is ready in the same
 * render in which the key changes, so it can be passed straight to {@link DirectionalBlinds}.
 *
 * @param key The current key: a pathname, a history entry key (React Router `location.key`), a tab id.
 * @param options.order Optional fixed order of keys. Default: none (history rule only).
 * @param options.depth How many keys the history keeps. Default `50`.
 */
export function useNavigationDirection<K extends string | number>(
  key: K,
  options: { order?: readonly K[]; depth?: number } = {},
): BlindsDirection {
  const depth = clampInt(options.depth, 2, 500, 50);
  const [state, setState] = React.useState<HistoryState<K>>(() => ({ key, stack: [key], direction: "forward" }));
  if (!Object.is(state.key, key)) {
    // Derived state: updating during render is the documented way to adjust state to a changed prop
    const next = stepHistory(state, key, options.order, depth);
    setState(next);
    return next.direction;
  }
  return state.direction;
}

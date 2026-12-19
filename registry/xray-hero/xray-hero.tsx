"use client";
/**
 * X-Ray Blueprint Hero (Dotmira catalog)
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
export type XRayHeroAction = {
  /** Visible text of the link. */
  label: string;
  /** Link target. */
  href: string;
};

export type XRayHeroProps = {
  /** Main headline. Default: "Design that holds up under inspection". */
  heading?: string;
  /** Short line under the headline. Default: a sentence about structure and spacing. */
  subheading?: string;
  /** Filled main action. Default: { label: "Start building", href: "#" }. */
  primaryAction?: XRayHeroAction;
  /** Outlined second action. Default: { label: "Read the specs", href: "#" }. */
  secondaryAction?: XRayHeroAction;
  /**
   * Diameter of the lens in px. It is reduced automatically on narrow screens so the lens never covers
   * more than about two thirds of the section width. Default: 220.
   */
  lensSize?: number;
  /**
   * When true, the lens drifts slowly along a smooth path while nobody points at the section, and comes back
   * to drifting after a short idle. When false, the lens rests at a fixed spot until it is moved.
   * With "reduce motion" switched on in the system, the lens never drifts. While a link in the section has
   * keyboard focus, the lens stops drifting and steps aside so it never covers the focused link. Default: true.
   */
  drift?: boolean;
  /** Small caption on the lens ring. Default: "blueprint". */
  lensLabel?: string;
  /** Extra classes for the outer section. */
  className?: string;
};

type Variant = "surface" | "blueprint";
type Rect = { x: number; y: number; w: number; h: number };
type BpName =
  | "copy"
  | "heading"
  | "subheading"
  | "actions"
  | "primary"
  | "secondary"
  | "window"
  | "sidebar"
  | "main"
  | "metric"
  | "chart"
  | "row";
type Marks = { width: number; height: number; items: Partial<Record<BpName, Rect>> };

const DEFAULT_PRIMARY: XRayHeroAction = { label: "Start building", href: "#" };
const DEFAULT_SECONDARY: XRayHeroAction = { label: "Read the specs", href: "#" };
const BAR_HEIGHTS = [38, 52, 44, 63, 57, 71, 49, 66, 80, 62, 74, 88, 69, 92];
const IDLE_MS = 2400;
const LEAVE_MS = 900;

/*
 * Theme tokens come in two formats. shadcn themes for Tailwind CSS v4 keep whole colours
 * (--foreground: oklch(0.145 0 0)); themes for Tailwind CSS v3 keep bare HSL numbers
 * (--foreground: 222.2 84% 4.9%). The component checks the format once after mount and wraps
 * the tokens in hsl() when needed, so its own colours work in both kinds of project.
 */
const HSL_TRIPLET = /^-?[\d.]+(?:deg|rad|grad|turn)?(?:\s+|\s*,\s*)-?[\d.]+%(?:\s+|\s*,\s*)-?[\d.]+%/;
const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

/** Returns tok(name, fallback?): a CSS colour for the theme token `--name` in the host project's format. */
function useThemeToken(ref: React.RefObject<HTMLElement | null>) {
  const [hsl, setHsl] = React.useState(false);
  useIsomorphicLayoutEffect(() => {
    const el = ref.current;
    if (el) setHsl(HSL_TRIPLET.test(getComputedStyle(el).getPropertyValue("--foreground").trim()));
  }, [ref]);
  return React.useCallback(
    (name: string, fallback?: string) => {
      const value = fallback ? `var(--${name}, var(--${fallback}))` : `var(--${name})`;
      return hsl ? `hsl(${value})` : value;
    },
    [hsl],
  );
}

/* Colours of the drawing layer, all derived from the theme tokens of the host project. */
function drawingTokens(tok: (name: string, fallback?: string) => string): React.CSSProperties {
  return {
    "--xr-fg": tok("foreground"),
    "--xr-bg": tok("background"),
    "--xr-ink": "color-mix(in oklab, var(--xr-fg) 80%, transparent)",
    "--xr-line": "color-mix(in oklab, var(--xr-fg) 45%, transparent)",
    "--xr-accent": tok("chart-2", "foreground"),
    "--xr-grid": "color-mix(in oklab, var(--xr-fg) 5%, transparent)",
    "--xr-grid-major": "color-mix(in oklab, var(--xr-fg) 11%, transparent)",
    "--xr-paper": "color-mix(in oklab, var(--xr-accent) 7%, var(--xr-bg))",
  } as React.CSSProperties;
}

/*
 * The drawing layer's base colour is the bg-background utility (right in either token format from the first
 * paint); the tinted paper derived from the tokens lies on top of it as a solid image layer.
 */
const BLUEPRINT_PAPER: React.CSSProperties = {
  backgroundImage: [
    "linear-gradient(to right, var(--xr-grid-major) 1px, transparent 1px)",
    "linear-gradient(to bottom, var(--xr-grid-major) 1px, transparent 1px)",
    "linear-gradient(to right, var(--xr-grid) 1px, transparent 1px)",
    "linear-gradient(to bottom, var(--xr-grid) 1px, transparent 1px)",
    "linear-gradient(var(--xr-paper), var(--xr-paper))",
  ].join(", "),
  backgroundSize: "50px 50px, 50px 50px, 10px 10px, 10px 10px, 100% 100%",
};

const SURFACE_DOTS: React.CSSProperties = {
  backgroundImage: "radial-gradient(color-mix(in oklab, var(--xr-fg) 11%, transparent) 1px, transparent 1px)",
  backgroundSize: "24px 24px",
  maskImage: "radial-gradient(ellipse 70% 60% at 50% 45%, black 20%, transparent 75%)",
  WebkitMaskImage: "radial-gradient(ellipse 70% 60% at 50% 45%, black 20%, transparent 75%)",
};

/**
 * First screen with an "x-ray" lens: a circular lens shows the same hero drawn as a technical drawing —
 * outlines, a fine grid, element names and measured sizes in px. The lens follows the pointer with a soft
 * spring (and the finger while dragging on touch screens) and drifts on its own when nobody points at it.
 *
 * Colours come from the theme tokens of the host. The section, the text and the drawing layer's base use Tailwind
 * utilities, right in either token format from the first paint. The lens appears only after hydration; the faint
 * dot texture of the surface reads the tokens at runtime, so on Tailwind CSS v3 themes (bare HSL tokens) it shows
 * up at hydration.
 */
export function XRayHero({
  heading = "Design that holds up under inspection",
  subheading = "Every block on the page sits on a grid, keeps its spacing and knows its size. Move the lens to see the drawing underneath.",
  primaryAction = DEFAULT_PRIMARY,
  secondaryAction = DEFAULT_SECONDARY,
  lensSize = 220,
  drift = true,
  lensLabel = "blueprint",
  className,
}: XRayHeroProps) {
  const rawId = React.useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const headingId = `xray-heading-${uid}`;

  const rootRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const blueprintRef = React.useRef<HTMLDivElement>(null);
  const ringRef = React.useRef<HTMLDivElement>(null);
  const coordsRef = React.useRef<HTMLSpanElement>(null);
  const [marks, setMarks] = React.useState<Marks | null>(null);
  const tok = useThemeToken(rootRef);
  const tokens = React.useMemo(() => drawingTokens(tok), [tok]);

  // Measure the drawing layer: element boxes for the annotations, in the layer's own px.
  React.useEffect(() => {
    const layer = blueprintRef.current;
    if (!layer) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const box = layer.getBoundingClientRect();
      const scale = layer.offsetWidth ? box.width / layer.offsetWidth : 1;
      if (!scale || !layer.offsetWidth) return;
      const items: Marks["items"] = {};
      layer.querySelectorAll<HTMLElement>("[data-bp]").forEach((el) => {
        const r = el.getBoundingClientRect();
        items[el.dataset.bp as BpName] = {
          x: (r.left - box.left) / scale,
          y: (r.top - box.top) / scale,
          w: r.width / scale,
          h: r.height / scale,
        };
      });
      setMarks({ width: layer.offsetWidth, height: layer.offsetHeight, items });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    schedule();
    const ro = new ResizeObserver(schedule);
    ro.observe(layer);
    layer.querySelectorAll("[data-bp]").forEach((el) => ro.observe(el));
    return () => {
      ro.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [heading, subheading, primaryAction.label, secondaryAction.label]);

  // Lens: spring towards a target (pointer, drift path or resting spot); one rAF loop, paused when not needed.
  React.useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    const layer = blueprintRef.current;
    const ring = ringRef.current;
    if (!root || !stage || !layer || !ring) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = motionQuery.matches;
    let width = stage.offsetWidth;
    let height = stage.offsetHeight;
    let radius = 0;
    let mode: "drift" | "pointer" | "rest" | "aside" = drift && !reduced ? "drift" : "rest";
    // Keyboard focus inside the section: the lens steps aside so it never covers the focused link.
    let focused: HTMLElement | null = null;
    let lensOff = false;
    let clock = 0;
    let raf = 0;
    let last = 0;
    let visible = true;
    let dragging = false;
    let idleTimer: ReturnType<typeof setTimeout> | undefined;
    const pos = { x: 0, y: 0 };
    const vel = { x: 0, y: 0 };
    const target = { x: 0, y: 0 };

    const restPoint = () =>
      width >= 1024 ? { x: width * 0.555, y: height * 0.46 } : { x: width * 0.5, y: Math.min(height * 0.3, 420) };
    // Lissajous path (frequency ratio 2:3); the phases start it above the middle and sweep it over the headline first.
    const driftPoint = (t: number) => ({
      x: width * 0.5 + Math.max(0, Math.min(width * 0.34, width / 2 - radius * 0.75)) * Math.sin(t * 0.42 + 3.15),
      y: height * 0.47 + Math.max(0, Math.min(height * 0.24, height / 2 - radius * 0.75)) * Math.sin(t * 0.63 - 1.25),
    });
    // Resting spot while a link has keyboard focus: the first candidate whose lens circle keeps clear of the
    // focused element (plus room for its focus ring); the app window comes first. If none is clear, hide the lens.
    const asidePoint = () => {
      const box = stage.getBoundingClientRect();
      const scale = stage.offsetWidth ? box.width / stage.offsetWidth : 1;
      const toStage = (r: DOMRect): Rect => ({
        x: (r.left - box.left) / (scale || 1),
        y: (r.top - box.top) / (scale || 1),
        w: r.width / (scale || 1),
        h: r.height / (scale || 1),
      });
      const keep = focused ? toStage(focused.getBoundingClientRect()) : null;
      const win = layer.querySelector<HTMLElement>('[data-bp="window"]');
      const candidates: { x: number; y: number }[] = [];
      if (win) {
        const w = toStage(win.getBoundingClientRect());
        candidates.push({ x: w.x + w.w / 2, y: w.y + w.h / 2 });
      }
      candidates.push(
        { x: width * 0.5, y: height - radius },
        { x: width - radius, y: height - radius },
        { x: radius, y: height - radius },
        { x: width - radius, y: radius },
        { x: radius, y: radius },
      );
      const clear = (c: { x: number; y: number }) => {
        if (!keep) return true;
        const margin = 10;
        const dx = Math.max(keep.x - margin - c.x, 0, c.x - (keep.x + keep.w + margin));
        const dy = Math.max(keep.y - margin - c.y, 0, c.y - (keep.y + keep.h + margin));
        return Math.hypot(dx, dy) > radius + 2;
      };
      const spot = candidates.find(clear);
      lensOff = !spot;
      return spot ?? restPoint();
    };
    const sizeLens = () => {
      width = stage.offsetWidth;
      height = stage.offsetHeight;
      radius = Math.max(44, Math.min(lensSize / 2, width * 0.32, height * 0.36));
      ring.style.width = `${radius * 2}px`;
      ring.style.height = `${radius * 2}px`;
    };
    const paint = () => {
      const x = Math.round(pos.x * 10) / 10;
      const y = Math.round(pos.y * 10) / 10;
      const off = lensOff && mode === "aside";
      layer.style.clipPath = `circle(${off ? 0 : radius}px at ${x}px ${y}px)`;
      ring.style.transform = `translate3d(${x - radius}px, ${y - radius}px, 0)`;
      ring.style.opacity = off ? "0" : "1";
      if (coordsRef.current) coordsRef.current.textContent = `${Math.round(x)}·${Math.round(y)}`;
    };
    const aim = () => {
      if (mode === "drift") Object.assign(target, driftPoint(clock));
      else if (mode === "rest") Object.assign(target, restPoint());
      else if (mode === "aside") Object.assign(target, asidePoint());
    };
    const settled = () =>
      Math.abs(pos.x - target.x) < 0.3 && Math.abs(pos.y - target.y) < 0.3 && Math.hypot(vel.x, vel.y) < 2;
    const running = () => visible && !document.hidden;

    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min(0.034, Math.max(0, (now - last) / 1000));
      last = now;
      if (mode === "drift") clock += dt;
      aim();
      // Soft, slightly under-damped spring (semi-implicit Euler).
      const stiffness = 90;
      const damping = 15;
      vel.x += ((target.x - pos.x) * stiffness - vel.x * damping) * dt;
      vel.y += ((target.y - pos.y) * stiffness - vel.y * damping) * dt;
      pos.x += vel.x * dt;
      pos.y += vel.y * dt;
      paint();
      if (running() && (mode === "drift" || !settled())) raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (raf || !running()) return;
      if (reduced) {
        aim();
        Object.assign(pos, target);
        vel.x = vel.y = 0;
        paint();
        return;
      }
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };
    const idleMode = () => (focused ? "aside" : drift && !reduced ? "drift" : "rest");
    const goIdle = (delay: number) => {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        if (dragging) return;
        // With reduced motion the lens stays where the visitor left it.
        if (reduced) return;
        mode = idleMode();
        start();
      }, delay);
    };
    const follow = (event: PointerEvent) => {
      const box = stage.getBoundingClientRect();
      const scale = stage.offsetWidth ? box.width / stage.offsetWidth : 1;
      target.x = Math.min(width, Math.max(0, (event.clientX - box.left) / (scale || 1)));
      target.y = Math.min(height, Math.max(0, (event.clientY - box.top) / (scale || 1)));
      mode = "pointer";
      if (reduced) {
        Object.assign(pos, target);
        paint();
      } else {
        start();
      }
      goIdle(IDLE_MS);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch" && !dragging) return;
      follow(event);
    };
    const onDown = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;
      dragging = true;
      follow(event);
    };
    const onUp = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;
      dragging = false;
      goIdle(IDLE_MS);
    };
    const onLeave = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      goIdle(LEAVE_MS);
    };
    const onMotionChange = () => {
      reduced = motionQuery.matches;
      stop();
      if (mode !== "pointer") mode = idleMode();
      start();
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    const onFocusIn = (event: FocusEvent) => {
      const el = event.target instanceof HTMLElement ? event.target : null;
      let keyboard = true;
      try {
        keyboard = !!el && el.matches(":focus-visible");
      } catch {
        keyboard = !!el;
      }
      if (!el || !keyboard) return;
      focused = el;
      clearTimeout(idleTimer);
      mode = "aside";
      stop();
      start();
    };
    const onFocusOut = (event: FocusEvent) => {
      if (event.relatedTarget instanceof Node && root.contains(event.relatedTarget)) return;
      focused = null;
      lensOff = false;
      if (mode === "aside") {
        mode = idleMode();
        stop();
        start();
      }
    };

    sizeLens();
    aim();
    Object.assign(pos, target);
    paint();
    start();

    const ro = new ResizeObserver(() => {
      sizeLens();
      if (mode !== "pointer") {
        aim();
        if (reduced || !raf) Object.assign(pos, target);
      }
      paint();
      start();
    });
    ro.observe(stage);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry ? entry.isIntersecting : true;
      if (visible) start();
      else stop();
    });
    io.observe(root);

    root.addEventListener("pointermove", onMove, { passive: true });
    root.addEventListener("pointerdown", onDown, { passive: true });
    root.addEventListener("pointerup", onUp, { passive: true });
    root.addEventListener("pointercancel", onUp, { passive: true });
    root.addEventListener("pointerleave", onLeave, { passive: true });
    root.addEventListener("focusin", onFocusIn);
    root.addEventListener("focusout", onFocusOut);
    motionQuery.addEventListener("change", onMotionChange);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stop();
      clearTimeout(idleTimer);
      ro.disconnect();
      io.disconnect();
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointercancel", onUp);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("focusin", onFocusIn);
      root.removeEventListener("focusout", onFocusOut);
      motionQuery.removeEventListener("change", onMotionChange);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [lensSize, drift]);

  const content = { heading, subheading, primaryAction, secondaryAction };

  return (
    <section
      ref={rootRef}
      aria-labelledby={headingId}
      className={cn(
        "relative isolate flex min-h-full w-full flex-col overflow-hidden bg-background font-sans text-foreground [touch-action:pan-y]",
        className,
      )}
      style={tokens}
    >
      <div ref={stageRef} className="relative grid flex-1 min-h-[640px] lg:min-h-[min(820px,100svh)]">
        <div aria-hidden className="pointer-events-none absolute inset-0" style={SURFACE_DOTS} />
        <HeroLayout variant="surface" headingId={headingId} {...content} />
        <div
          ref={blueprintRef}
          aria-hidden
          className="pointer-events-none relative z-10 grid select-none bg-background [grid-area:1/1]"
          style={{ ...BLUEPRINT_PAPER, clipPath: "circle(0px at 50% 50%)" }}
        >
          <HeroLayout variant="blueprint" {...content} />
          {marks ? <BlueprintMarks marks={marks} uid={uid} /> : null}
        </div>
        <div
          ref={ringRef}
          aria-hidden
          className="pointer-events-none absolute left-0 top-0 z-20 rounded-full opacity-0"
          style={{
            width: lensSize,
            height: lensSize,
            boxShadow: [
              "0 0 0 1px var(--xr-accent)",
              "0 0 0 5px color-mix(in oklab, var(--xr-accent) 14%, transparent)",
              "0 24px 60px -18px color-mix(in oklab, var(--xr-fg) 40%, transparent)",
            ].join(", "),
          }}
        >
          <span className="absolute left-1/2 top-1/2 h-px w-4 -translate-x-1/2 bg-[var(--xr-accent)]" />
          <span className="absolute left-1/2 top-1/2 h-4 w-px -translate-y-1/2 bg-[var(--xr-accent)]" />
          <span className="absolute left-1/2 top-0 h-2 w-px bg-[var(--xr-accent)]" />
          <span className="absolute right-0 top-1/2 h-px w-2 bg-[var(--xr-accent)]" />
          <span className="absolute left-0 top-1/2 h-px w-2 bg-[var(--xr-accent)]" />
          <span className="absolute bottom-0 left-1/2 flex -translate-x-1/2 translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--xr-accent)] bg-background px-2.5 py-1 font-mono text-[10px] uppercase leading-none tracking-[0.16em] text-[var(--xr-accent)]">
            <span>{lensLabel}</span>
            <span ref={coordsRef} className="tabular-nums opacity-70" />
          </span>
        </div>
      </div>
    </section>
  );
}

type LayoutProps = {
  variant: Variant;
  headingId?: string;
  heading: string;
  subheading: string;
  primaryAction: XRayHeroAction;
  secondaryAction: XRayHeroAction;
};

/**
 * The hero itself. Rendered twice with the same structure and box sizes: once as the real page ("surface")
 * and once as its technical drawing ("blueprint"), so both line up pixel for pixel.
 */
function HeroLayout({ variant, headingId, heading, subheading, primaryAction, secondaryAction }: LayoutProps) {
  const bp = variant === "blueprint";
  const Heading = bp ? "div" : "h1";
  const actionBase =
    "inline-flex h-12 items-center justify-center rounded-[var(--radius)] border px-6 text-[15px] font-medium";
  const focus =
    "outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

  return (
    <div className={cn("flex items-center [grid-area:1/1]", bp ? "relative" : "relative z-0")}>
      <div className="mx-auto grid w-full max-w-6xl items-center gap-14 px-6 py-16 sm:px-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:gap-10 lg:py-20 xl:gap-16">
        <div data-bp="copy" className="flex min-w-0 flex-col items-start">
          <span
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-xs leading-5",
              bp
                ? "border-dashed [border-color:var(--xr-line)] text-[var(--xr-accent)]"
                : "border-border bg-background/70 text-muted-foreground",
            )}
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                bp ? "border [border-color:var(--xr-accent)]" : "border border-transparent bg-foreground",
              )}
            />
            Layout engine 2.4
          </span>
          <Heading
            id={bp ? undefined : headingId}
            data-bp="heading"
            className={cn(
              "mt-6 max-w-[13ch] text-balance text-5xl font-semibold leading-[1.02] tracking-tight sm:text-6xl lg:text-[4.5rem]",
              bp ? "text-transparent [-webkit-text-stroke:1px_var(--xr-ink)]" : "text-foreground",
            )}
          >
            {heading}
          </Heading>
          <p
            data-bp="subheading"
            className={cn(
              "mt-6 max-w-[34rem] text-pretty text-lg leading-relaxed",
              bp ? "text-[var(--xr-accent)]" : "text-muted-foreground",
            )}
          >
            {subheading}
          </p>
          <div data-bp="actions" className="mt-10 flex flex-wrap items-center gap-3">
            {bp ? (
              <>
                <span data-bp="primary" className={cn(actionBase, "border-dashed [border-color:var(--xr-ink)] text-[var(--xr-accent)]")}>
                  {primaryAction.label}
                </span>
                <span data-bp="secondary" className={cn(actionBase, "border-dashed [border-color:var(--xr-line)] text-[var(--xr-accent)]")}>
                  {secondaryAction.label}
                </span>
              </>
            ) : (
              <>
                <a
                  href={primaryAction.href}
                  className={cn(actionBase, focus, "border-transparent bg-primary text-primary-foreground hover:bg-primary/90")}
                >
                  {primaryAction.label}
                </a>
                <a
                  href={secondaryAction.href}
                  className={cn(actionBase, focus, "border-border bg-background text-foreground hover:bg-muted")}
                >
                  {secondaryAction.label}
                </a>
              </>
            )}
          </div>
        </div>
        <ProductMock bp={bp} />
      </div>
    </div>
  );
}

/** A fictional app window built from plain boxes; decorative. */
function ProductMock({ bp }: { bp: boolean }) {
  const box = bp ? "border-dashed [border-color:var(--xr-line)] bg-transparent" : "border-border bg-card";
  const fill = bp ? "border border-dashed [border-color:var(--xr-line)] bg-transparent" : "border border-transparent bg-muted";
  const ink = bp ? "text-[var(--xr-accent)]" : "text-muted-foreground";
  const strong = bp ? "text-[var(--xr-accent)]" : "text-card-foreground";
  const figure = bp ? "text-transparent [-webkit-text-stroke:0.75px_var(--xr-ink)]" : "text-card-foreground";
  const metrics = [
    { label: "Requests", value: "48.2k", bar: "w-3/4" },
    { label: "Latency", value: "112 ms", bar: "w-1/2" },
    { label: "Uptime", value: "99.98%", bar: "w-11/12" },
  ];
  const rows = [
    { name: "Checkout flow", state: "Live", w: "w-24" },
    { name: "Search index", state: "Review", w: "w-16" },
    { name: "Billing page", state: "Draft", w: "w-20" },
  ];

  return (
    <div
      aria-hidden
      data-bp="window"
      className={cn(
        "relative w-full min-w-0 overflow-hidden rounded-[calc(var(--radius)+6px)] border",
        bp ? box : "border-border bg-card shadow-[0_30px_80px_-30px_color-mix(in_oklab,var(--xr-fg)_35%,transparent)]",
      )}
    >
      <div className={cn("flex h-10 items-center gap-2 border-b px-4", bp ? "border-dashed [border-color:var(--xr-line)]" : "border-border")}>
        {[0, 1, 2].map((i) => (
          <span key={i} className={cn("size-2.5 rounded-full", fill)} />
        ))}
        <span className={cn("ml-3 rounded-full px-3 py-0.5 font-mono text-[11px] leading-4", fill, ink)}>
          workspace / overview
        </span>
      </div>
      <div className="grid sm:grid-cols-[136px_minmax(0,1fr)] lg:grid-cols-[120px_minmax(0,1fr)] xl:grid-cols-[136px_minmax(0,1fr)]">
        <div
          data-bp="sidebar"
          className={cn("hidden flex-col gap-1.5 border-r p-3 sm:flex", bp ? "border-dashed [border-color:var(--xr-line)]" : "border-border")}
        >
          {["Overview", "Pipelines", "Releases", "Settings"].map((item, i) => (
            <span
              key={item}
              className={cn(
                "flex h-8 items-center gap-2 rounded-[calc(var(--radius)-2px)] border px-2 text-xs",
                i === 0
                  ? bp
                    ? "border-dashed [border-color:var(--xr-line)]"
                    : "border-transparent bg-muted"
                  : "border-transparent",
                i === 0 ? strong : ink,
              )}
            >
              <span className={cn("size-3 shrink-0 rounded-[3px]", fill)} />
              {item}
            </span>
          ))}
        </div>
        <div data-bp="main" className="flex min-w-0 flex-col gap-3 p-4">
          <div className="grid grid-cols-3 gap-3">
            {metrics.map((m, i) => (
              <div
                key={m.label}
                data-bp={i === 0 ? "metric" : undefined}
                className={cn("min-w-0 rounded-[var(--radius)] border p-3", box)}
              >
                <div className={cn("truncate text-[11px] leading-4", ink)}>{m.label}</div>
                <div className={cn("mt-1 truncate text-base font-semibold leading-7 tracking-tight sm:text-lg lg:text-base xl:text-lg", figure)}>{m.value}</div>
                <div className={cn("mt-2 h-1.5 rounded-full", fill)}>
                  <div
                    className={cn(
                      "h-full rounded-full",
                      m.bar,
                      bp ? "border-r [border-color:var(--xr-accent)]" : "bg-[var(--xr-accent)]",
                    )}
                  />
                </div>
              </div>
            ))}
          </div>
          <div data-bp="chart" className={cn("rounded-[var(--radius)] border p-3", box)}>
            <div className="flex items-center justify-between">
              <span className={cn("text-xs font-medium", strong)}>Weekly throughput</span>
              <span className={cn("flex items-center gap-1.5 text-[11px]", ink)}>
                <span className={cn("size-2 rounded-full", bp ? "border [border-color:var(--xr-ink)]" : "bg-primary")} />
                builds
              </span>
            </div>
            <div className="mt-3 flex h-28 items-end gap-1.5">
              {BAR_HEIGHTS.map((h, i) => (
                <span
                  key={i}
                  style={{ height: `${h}%` }}
                  className={cn(
                    "min-w-0 flex-1 rounded-t-[3px] border",
                    bp
                      ? "border-dashed [border-color:var(--xr-line)]"
                      : i === BAR_HEIGHTS.length - 1
                        ? "border-transparent bg-[var(--xr-accent)]"
                        : "border-transparent bg-primary/85",
                  )}
                />
              ))}
            </div>
          </div>
          <div className={cn("rounded-[var(--radius)] border", box)}>
            {rows.map((r, i) => (
              <div
                key={r.name}
                data-bp={i === 0 ? "row" : undefined}
                className={cn(
                  "flex h-10 items-center gap-3 px-3",
                  i > 0 && (bp ? "border-t border-dashed [border-color:var(--xr-line)]" : "border-t border-border"),
                )}
              >
                <span className={cn("size-5 shrink-0 rounded-full", fill)} />
                <span className={cn("shrink-0 whitespace-nowrap text-xs", strong)}>{r.name}</span>
                <span className={cn("hidden h-1.5 min-w-0 shrink rounded-full sm:block", r.w, fill)} />
                <span
                  className={cn(
                    "ml-auto rounded-full border px-2 py-0.5 text-[10px] leading-4",
                    bp ? "border-dashed [border-color:var(--xr-line)] text-[var(--xr-accent)]" : "border-border text-muted-foreground",
                  )}
                >
                  {r.state}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const TAG_H = 15;
const CHAR_W = 6.1;

function Tag({ x, y, text, anchor = "start" }: { x: number; y: number; text: string; anchor?: "start" | "end" }) {
  const w = text.length * CHAR_W + 10;
  const left = anchor === "end" ? x - w : x;
  return (
    <g>
      <rect x={left} y={y} width={w} height={TAG_H} rx={3} fill="var(--xr-bg)" stroke="var(--xr-accent)" strokeWidth={1} />
      <text x={left + 5} y={y + 10.5} fontSize={10} fill="var(--xr-accent)" letterSpacing={0.2}>
        {text}
      </text>
    </g>
  );
}

function Label({ x, y, text }: { x: number; y: number; text: string }) {
  const w = text.length * CHAR_W + 8;
  return (
    <g>
      <rect x={x - w / 2} y={y - TAG_H / 2} width={w} height={TAG_H} rx={3} fill="var(--xr-accent)" />
      <text x={x} y={y + 3.5} fontSize={10} textAnchor="middle" fill="var(--xr-bg)">
        {text}
      </text>
    </g>
  );
}

/** Horizontal dimension line with end ticks and a centred value. */
function DimH({ x1, x2, y, text }: { x1: number; x2: number; y: number; text?: string }) {
  return (
    <g>
      <line x1={x1} x2={x2} y1={y} y2={y} stroke="var(--xr-accent)" strokeWidth={1} />
      <line x1={x1} x2={x1} y1={y - 5} y2={y + 5} stroke="var(--xr-accent)" strokeWidth={1} />
      <line x1={x2} x2={x2} y1={y - 5} y2={y + 5} stroke="var(--xr-accent)" strokeWidth={1} />
      <Label x={(x1 + x2) / 2} y={y} text={text ?? `${Math.round(x2 - x1)}`} />
    </g>
  );
}

/** Vertical dimension line with end ticks and a centred value. */
function DimV({ x, y1, y2, text }: { x: number; y1: number; y2: number; text?: string }) {
  return (
    <g>
      <line x1={x} x2={x} y1={y1} y2={y2} stroke="var(--xr-accent)" strokeWidth={1} />
      <line x1={x - 5} x2={x + 5} y1={y1} y2={y1} stroke="var(--xr-accent)" strokeWidth={1} />
      <line x1={x - 5} x2={x + 5} y1={y2} y2={y2} stroke="var(--xr-accent)" strokeWidth={1} />
      <Label x={x} y={(y1 + y2) / 2} text={text ?? `${Math.round(y2 - y1)}`} />
    </g>
  );
}

const size = (r: Rect) => `${Math.round(r.w)}×${Math.round(r.h)}`;

/** Guides, outlines, names and measured sizes drawn over the blueprint layer. */
function BlueprintMarks({ marks, uid }: { marks: Marks; uid: string }) {
  const { width: W, height: H, items: m } = marks;
  const hatch = `xray-hatch-${uid}`;
  const parts: React.ReactNode[] = [];
  const guide = (key: string, x1: number, y1: number, x2: number, y2: number) =>
    parts.push(
      <line key={key} x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--xr-line)" strokeWidth={1} strokeDasharray="2 5" />,
    );

  const { copy, heading, subheading, actions, primary, secondary, window: win, sidebar, main, metric, chart, row } = m;

  if (copy) guide("g-left", copy.x, 0, copy.x, H);
  if (win) guide("g-right", win.x + win.w, 0, win.x + win.w, H);
  if (heading) guide("g-top", 0, heading.y, W, heading.y);
  if (actions) guide("g-bottom", 0, actions.y + actions.h, W, actions.y + actions.h);

  if (heading) {
    parts.push(
      <rect key="o-h" x={heading.x} y={heading.y} width={heading.w} height={heading.h} fill="none" stroke="var(--xr-accent)" strokeDasharray="4 3" />,
      <Tag key="t-h" x={heading.x} y={heading.y - TAG_H - 4} text={`h1.heading ${size(heading)}`} />,
    );
  }
  if (heading && subheading) {
    parts.push(<DimH key="d-hw" x1={heading.x} x2={heading.x + heading.w} y={(heading.y + heading.h + subheading.y) / 2} />);
  }
  if (subheading) {
    parts.push(
      <rect key="o-s" x={subheading.x} y={subheading.y} width={subheading.w} height={subheading.h} fill="none" stroke="var(--xr-accent)" strokeDasharray="4 3" />,
      <Tag key="t-s" x={subheading.x} y={subheading.y + subheading.h + 5} text={`p.subheading ${size(subheading)}`} />,
    );
  }
  // Chain of vertical sizes and gaps along the left margin of the copy column.
  if (copy && heading && subheading && actions && copy.x >= 40) {
    const x = copy.x - 20;
    parts.push(
      <DimV key="c-1" x={x} y1={heading.y} y2={heading.y + heading.h} />,
      <DimV key="c-2" x={x} y1={heading.y + heading.h} y2={subheading.y} />,
      <DimV key="c-3" x={x} y1={subheading.y} y2={subheading.y + subheading.h} />,
      <DimV key="c-4" x={x} y1={subheading.y + subheading.h} y2={actions.y} />,
      <DimV key="c-5" x={x} y1={actions.y} y2={actions.y + actions.h} />,
    );
  }
  if (primary) parts.push(<Tag key="t-p" x={primary.x} y={primary.y + primary.h + 6} text={`a.primary ${size(primary)}`} />);
  if (primary && secondary && Math.abs(primary.y - secondary.y) < 2) {
    parts.push(<DimH key="d-gap" x1={primary.x + primary.w} x2={secondary.x} y={primary.y - 9} />);
  }
  if (copy && win && win.x > copy.x + copy.w + 8) {
    parts.push(<DimH key="d-col" x1={copy.x + copy.w} x2={win.x} y={win.y + win.h / 2} />);
  }
  if (win) {
    parts.push(<Tag key="t-w" x={win.x} y={win.y - TAG_H - 6} text={`div.app-window ${size(win)}`} />);
    if (H - (win.y + win.h) >= 34) parts.push(<DimH key="d-ww" x1={win.x} x2={win.x + win.w} y={win.y + win.h + 18} />);
    if (W - (win.x + win.w) >= 34) parts.push(<DimV key="d-wh" x={win.x + win.w + 18} y1={win.y} y2={win.y + win.h} />);
  }
  if (main) {
    // Padding of the main area, hatched like a spacing overlay.
    const pad = 16;
    parts.push(
      <rect key="p-t" x={main.x} y={main.y} width={main.w} height={pad} fill={`url(#${hatch})`} />,
      <rect key="p-l" x={main.x} y={main.y + pad} width={pad} height={main.h - pad * 2} fill={`url(#${hatch})`} />,
      <Label key="p-n" x={main.x + main.w / 2} y={main.y + pad / 2} text="16" />,
    );
  }
  if (sidebar) parts.push(<Tag key="t-sb" x={sidebar.x + 6} y={sidebar.y + sidebar.h - TAG_H - 8} text="nav" />);
  if (metric) parts.push(<Tag key="t-m" x={metric.x + metric.w - 4} y={metric.y + 4} anchor="end" text={size(metric)} />);
  if (chart) parts.push(<Tag key="t-c" x={chart.x + chart.w - 6} y={chart.y + 26} anchor="end" text={`chart.bars ${size(chart)}`} />);
  if (row) parts.push(<Tag key="t-r" x={row.x + row.w - 70} y={row.y + (row.h - TAG_H) / 2} anchor="end" text={`li ${Math.round(row.h)}`} />);

  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible font-mono" width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <defs>
        <pattern id={hatch} width={6} height={6} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1={0} y1={0} x2={0} y2={6} stroke="var(--xr-accent)" strokeWidth={1.2} opacity={0.55} />
        </pattern>
      </defs>
      {parts}
    </svg>
  );
}

export default XRayHero;

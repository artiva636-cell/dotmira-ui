"use client";
/**
 * Modular Synth Landing Page (Dotmira catalog)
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
export type ModularSynthAction = {
  /** Visible text of the link. */
  label: string;
  /** Link target. */
  href: string;
};

export type ModularSynthLandingProps = {
  /** Product name on the brand plate, in the quote and in the footer. Default: "Wirefold". */
  productName?: string;
  /** Main headline of the generator module (the first screen). Default: "Patch your work together." */
  headline?: string;
  /** One or two sentences under the headline. */
  tagline?: string;
  /** Filled main action, also repeated in the master module at the end. Default: { label: "Start patching", href: "#" }. */
  primaryAction?: ModularSynthAction;
  /** Outlined second action of the first screen. Default: { label: "See a patch run", href: "#" }. */
  secondaryAction?: ModularSynthAction;
  /**
   * Colours of the patch cables in signal order (any CSS colours; repeated when there are fewer than eight). The
   * first one is also the colour of the wave on the oscilloscope. Panels, text and buttons follow the theme tokens.
   */
  cableColors?: string[];
  /** Colour of the LEDs and of the lit sequencer steps, any CSS colour. Default: "#ff5b3a". */
  ledColor?: string;
  /** Starting tempo of the step sequencer, 70–160 beats a minute (the TEMPO knob changes it). Default: 112. */
  bpm?: number;
  /**
   * The rack plays by itself: the sequencer runs, pulses travel along the cables, the cables sway and the generator
   * knobs drift slowly until the visitor touches something, and drift again a few seconds after the visitor stops.
   * Off — everything waits for the visitor (the RUN button starts the sequencer). Reduced motion always keeps the
   * rack still: no running lights, no sway; knobs, cables, steps and the oscilloscope still answer the visitor.
   */
  autoplay?: boolean;
  /** Short note under the generator knobs telling what the pointer does; "" hides it. */
  hint?: string;
  /** Extra classes for the outer section. */
  className?: string;
};

type ModuleId = "gen" | "scope" | "f1" | "f2" | "f3" | "seq" | "stats" | "quote" | "master";
type KnobKey = "rate" | "shape" | "depth" | "tempo" | "level";
type Corner = "tl" | "tr" | "bl" | "br";
type Point = { x: number; y: number };

const DEFAULT_PRODUCT = "Wirefold";
const DEFAULT_HEADLINE = "Patch your work together.";
const DEFAULT_TAGLINE =
  "Connect the tools your team already uses with cables instead of code. Plug a source into a module, watch the signal travel and change the route with one drag.";
const DEFAULT_PRIMARY: ModularSynthAction = { label: "Start patching", href: "#" };
const DEFAULT_SECONDARY: ModularSynthAction = { label: "See a patch run", href: "#" };
const DEFAULT_CABLES = ["#e8553f", "#f0b23a", "#2ea79f", "#5b7be8", "#c464d4", "#7dbb48", "#f07c3a", "#47aee0"];
const DEFAULT_HINT = "Move over the panel or drag the screen · tap a module · turn the knobs · pull a cable by its plug";

const NAV = ["Modules", "How it works", "Numbers", "Docs"];

const FEATURES: { id: ModuleId; code: string; name: string; title: string; text: string; cutoff: number }[] = [
  {
    id: "f1",
    code: "VCF-A",
    name: "Route",
    title: "Send each event where it belongs",
    text: "Split a signal by any field and patch every branch to its own destination. No nested conditions, just one more cable.",
    cutoff: 0.72,
  },
  {
    id: "f2",
    code: "VCF-B",
    name: "Shape",
    title: "Reshape data on the way",
    text: "Rename, merge and convert fields inside a module. Every change shows on the panel before anything leaves the rack.",
    cutoff: 0.5,
  },
  {
    id: "f3",
    code: "VCF-C",
    name: "Gate",
    title: "Let through only what matters",
    text: "Thresholds, quiet hours and rate limits sit on the cable itself, so a noisy source never wakes the person on call.",
    cutoff: 0.3,
  },
];

const STAGES = [
  { title: "Plug in a source", text: "Connect a form, a webhook or a table. Its events show up as a live signal at once." },
  { title: "Add modules", text: "Drop routing, shaping and gating modules into the rack, in any order you like." },
  { title: "Patch the cables", text: "Drag a cable from an output to an input. The flow runs exactly the way it is wired." },
  { title: "Watch it run", text: "Every hop lights up as data passes, so a quiet cable points straight at the problem." },
];

const STATS = [
  { value: "2.4M", label: "signals routed every day", level: 0.86 },
  { value: "180+", label: "ready modules to patch in", level: 0.62 },
  { value: "35 ms", label: "median hop between modules", level: 0.38 },
];

const QUOTE = {
  text: "We swapped forty brittle scripts for six cables. When something breaks, everyone can see which wire went quiet.",
  name: "Mara Lindqvist",
  role: "Operations lead, Halden Freight",
};

const FOOTER_LINKS = ["Changelog", "Status", "Privacy", "Terms"];

const MODULE_NAMES: Record<ModuleId, string> = {
  gen: "Generator",
  scope: "Scope",
  f1: "Route",
  f2: "Shape",
  f3: "Gate",
  seq: "Sequencer",
  stats: "Meters",
  quote: "Tape",
  master: "Master",
};

/*
 * Signal order. Two columns and more (md, 768px): the rack is read like a real one, a snake — left to right in the
 * first row, back from right to left in the filter row, and so on — so every cable either hangs in the rail under two
 * neighbouring modules or drops a short way at the side of the rack. One column: straight down, every cable a short
 * loop at the right edge. The jack corners below are chosen for exactly these two orders.
 */
const WIDE_CHAIN: [ModuleId, ModuleId][] = [
  ["gen", "scope"],
  ["scope", "f3"],
  ["f3", "f2"],
  ["f2", "f1"],
  ["f1", "seq"],
  ["seq", "quote"],
  ["quote", "stats"],
  ["stats", "master"],
];
const NARROW_CHAIN: [ModuleId, ModuleId][] = [
  ["gen", "scope"],
  ["scope", "f1"],
  ["f1", "f2"],
  ["f2", "f3"],
  ["f3", "seq"],
  ["seq", "stats"],
  ["stats", "quote"],
  ["quote", "master"],
];
const CABLES = WIDE_CHAIN.length;

/** Where each module's input and output sit from md up (below md the input is top right, the output bottom right). */
const JACKS: Record<ModuleId, { in?: Corner; out?: Corner }> = {
  gen: { out: "br" },
  scope: { in: "bl", out: "br" },
  f1: { in: "br", out: "bl" },
  f2: { in: "br", out: "bl" },
  f3: { in: "tr", out: "bl" },
  seq: { in: "tl", out: "br" },
  stats: { in: "br", out: "bl" },
  quote: { in: "tr", out: "bl" },
  master: { in: "tl" },
};
const CORNER_CLASS: Record<Corner, string> = {
  tl: "md:left-3 md:top-2",
  tr: "md:right-3 md:top-2",
  bl: "md:left-3 md:bottom-2",
  br: "md:right-3 md:bottom-2",
};

const STEPS = 8;
const DEFAULT_GATES = [true, false, true, true, false, true, false, true];
const BPM_MIN = 70;
const BPM_MAX = 160;
/** How long a pulse takes to run along one cable, ms. */
const CABLE_MS = 430;
/** After the visitor stops, the generator knobs start drifting again after this long, ms… */
const IDLE_MS = 4500;
/** …and take this long to come fully back to the drift, ms. */
const RESUME_MS = 2600;
const PULSE_POOL = 28;

const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const smooth = (x: number) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const angleOf = (v: number) => -135 + clamp(v) * 270;
const SHAPES = ["Sine", "Triangle", "Saw", "Square"];

/** The four waves, one period over p ∈ [0, 1), all between −1 and 1 and starting on a rising zero. */
function wave(p: number, shape: number) {
  const f = p - Math.floor(p);
  const sine = Math.sin(2 * Math.PI * f);
  // peaks where the sine peaks (f = ¼), so the morph between neighbours never cancels the wave out
  const tri = 4 * Math.abs(((f + 0.75) % 1) - 0.5) - 1;
  const saw = 2 * ((f + 0.5) % 1) - 1;
  const square = Math.tanh(7 * sine) / Math.tanh(7);
  const list = [sine, tri, saw, square];
  const s = clamp(shape) * 3;
  const i = Math.min(2, Math.floor(s));
  return mix(list[i], list[i + 1], smooth(s - i));
}

function bezier(a: Point, c1: Point, c2: Point, b: Point, t: number): Point {
  const u = 1 - t;
  const w0 = u * u * u;
  const w1 = 3 * u * u * t;
  const w2 = 3 * u * t * t;
  const w3 = t * t * t;
  return { x: w0 * a.x + w1 * c1.x + w2 * c2.x + w3 * b.x, y: w0 * a.y + w1 * c1.y + w2 * c2.y + w3 * b.y };
}

const rateText = (v: number) => `${(0.5 + v * 7.5).toFixed(1)} Hz`;
const shapeText = (v: number) => SHAPES[Math.round(clamp(v) * 3)];
const pctText = (v: number) => `${Math.round(clamp(v) * 100)}%`;
const bpmOf = (v: number) => Math.round(BPM_MIN + clamp(v) * (BPM_MAX - BPM_MIN));
const KNOB_TEXT: Record<KnobKey, (v: number) => string> = {
  rate: rateText,
  shape: shapeText,
  depth: pctText,
  tempo: (v) => `${bpmOf(v)} BPM`,
  level: pctText,
};

/*
 * Styles that utilities cannot say. Colours come from the theme through Tailwind utilities on the elements and
 * through currentColor here; the cable and LED colours are props (custom properties on the root).
 */
const STYLES = `
.ms-tint{background:#efe2c4;mix-blend-mode:multiply;opacity:.5}
.ms-rail{background-image:radial-gradient(circle at 50% 50%,currentColor 0 2.5px,transparent 3px),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor);background-size:44px 100%,100% 1px,100% 1px;background-position:22px 0,0 0,0 100%;background-repeat:repeat-x,no-repeat,no-repeat}
.ms-ear{background-image:radial-gradient(circle at 50% 50%,currentColor 0 3px,transparent 3.5px);background-size:100% 56px;background-repeat:repeat-y}
.ms-screw{background:radial-gradient(circle,transparent 45%,currentColor 47% 60%,transparent 62%),linear-gradient(45deg,transparent 44%,currentColor 45% 55%,transparent 56%)}
.ms-led{background:var(--ms-led);opacity:calc(.22 + .78 * var(--ms-glow,0));box-shadow:0 0 calc(2px + 10px * var(--ms-glow,0)) color-mix(in srgb,var(--ms-led) 70%,transparent)}
.ms-jack{background:radial-gradient(circle,#0b0b0c 0 34%,#5d5d63 36% 44%,#c9c9cf 46% 58%,#8a8a92 60% 66%,transparent 68%)}
.ms-knob-rotor{transform:rotate(var(--ms-a,0deg))}
.ms-knob-rotor::after{content:"";position:absolute;left:50%;top:9%;width:3px;height:34%;margin-left:-1.5px;border-radius:2px;background:currentColor}
.ms-screen{background-image:linear-gradient(currentColor 1px,transparent 1px),linear-gradient(90deg,currentColor 1px,transparent 1px);background-size:12.5% 16.666%;background-position:-0.5px -0.5px}
.ms-pad{transition:box-shadow .16s ease,background-color .2s ease}
.ms-pad .ms-pad-led{background:var(--ms-led);opacity:.14;transition:opacity .18s ease,box-shadow .18s ease}
.ms-pad[aria-pressed="true"] .ms-pad-led{opacity:.62}
.ms-pad[data-head] {box-shadow:0 0 0 2px var(--ms-led)}
.ms-pad[data-head][aria-pressed="true"] .ms-pad-led{opacity:1;box-shadow:0 0 10px color-mix(in srgb,var(--ms-led) 70%,transparent)}
.ms-stage{transition:border-color .3s ease}
.ms-stage[data-active]{border-color:color-mix(in srgb,var(--ms-led) 70%,transparent)}
.ms-stage .ms-stage-no{transition:color .3s ease}
.ms-stage[data-active] .ms-stage-no{color:var(--ms-led)}
.ms-meter{background-image:repeating-linear-gradient(to top,transparent 0 5px,currentColor 5px 6px)}
.ms-meter-fill{transform-origin:50% 100%;background:linear-gradient(to top,#2ea79f,#f0b23a 70%,var(--ms-led))}
.ms-cutoff{transition:transform .35s ease}
.ms-filter:hover .ms-cutoff,.ms-filter:focus-within .ms-cutoff{transform:translateX(18%)}
.ms-run [data-when]{display:none}
.ms-run[aria-pressed="true"] [data-when="on"],.ms-run[aria-pressed="false"] [data-when="off"]{display:inline}
.ms-root[data-ms-drawn] .ms-still{visibility:hidden}
@media (prefers-reduced-motion:reduce){.ms-pad,.ms-pad .ms-pad-led,.ms-stage,.ms-cutoff{transition:none}}
`;

/** A rail of the rack between two rows: a strip with screw holes, optionally carrying the section title. */
function Rail({ title, align = "center" }: { title?: string; align?: "center" | "quarter" }) {
  return (
    <div className={cn("relative flex h-10 items-center", align === "center" ? "justify-center" : "justify-center md:justify-start md:pl-[17%]")}>
      <div aria-hidden className="ms-rail pointer-events-none absolute inset-x-0 top-1/2 h-4 -translate-y-1/2 text-foreground/20" />
      {title ? (
        <h2 className="relative rounded-sm border border-border bg-card px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-card-foreground/80 shadow-sm">
          {title}
        </h2>
      ) : null}
    </div>
  );
}

/** A socket of a module. The plug and the cable are drawn over it by the rack; pressing it takes hold of the plug. */
function Jack({ module, dir }: { module: ModuleId; dir: "in" | "out" }) {
  const corner = JACKS[module][dir];
  if (!corner) return null;
  return (
    <button
      type="button"
      data-ms-jack={`${module}:${dir}`}
      aria-label={`${MODULE_NAMES[module]} ${dir === "in" ? "input" : "output"}: pull the cable`}
      className={cn(
        "ms-jack absolute z-20 size-8 cursor-grab touch-none select-none rounded-full outline-none",
        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card active:cursor-grabbing",
        dir === "in" ? "right-3 top-2" : "bottom-2 right-3",
        "md:inset-auto",
        CORNER_CLASS[corner],
      )}
    />
  );
}

/** One module of the rack: a panel with a label strip on top, a strip below and its jacks. */
function Module({
  id,
  code,
  label,
  footer,
  className,
  bodyClassName,
  children,
}: {
  id: ModuleId;
  code: string;
  label: string;
  footer?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <article
      data-ms-module={id}
      className={cn(
        "relative isolate flex min-w-0 flex-col overflow-hidden rounded-md border border-border bg-card text-card-foreground shadow-sm",
        className,
      )}
    >
      <div aria-hidden className="ms-tint pointer-events-none absolute inset-0 -z-10" />
      <div className="flex h-12 items-center gap-2.5 border-b border-border/80 px-14 font-mono text-[11px] uppercase tracking-[0.18em] text-card-foreground/70">
        <span aria-hidden data-ms-led={id} className="ms-led size-2 shrink-0 rounded-full" />
        <span className="font-semibold text-card-foreground">{code}</span>
        <span aria-hidden>·</span>
        <span className="truncate">{label}</span>
      </div>
      <div className={cn("flex flex-1 flex-col p-5 md:p-6", bodyClassName)}>{children}</div>
      <div className="flex h-12 items-center justify-center gap-2 border-t border-border/80 px-14 text-center font-mono text-[10px] uppercase tracking-[0.18em] text-card-foreground/70">
        {footer}
      </div>
      <Jack module={id} dir="in" />
      <Jack module={id} dir="out" />
    </article>
  );
}

const TICKS = Array.from({ length: 11 }, (_, i) => -135 + i * 27);

/** A knob: a slider for keyboards and screen readers, dragged up/right to turn it up. */
function Knob({ id, label, value, big = false }: { id: KnobKey; label: string; value: number; big?: boolean }) {
  const style = { "--ms-a": `${angleOf(value)}deg` } as React.CSSProperties;
  return (
    <div className="flex flex-col items-center gap-2">
      <div
        role="slider"
        tabIndex={0}
        data-ms-knob={id}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value * 100)}
        aria-valuetext={KNOB_TEXT[id](value)}
        style={style}
        className={cn(
          "relative cursor-grab touch-none select-none rounded-full outline-none active:cursor-grabbing",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-card",
          big ? "size-20 md:size-24" : "size-14 md:size-16",
        )}
      >
        <span aria-hidden className="absolute -inset-2 text-card-foreground/45">
          {TICKS.map((deg) => (
            // the rotation is the only transform here (no transform utilities that would fight the inline style)
            <span key={deg} className="absolute inset-0" style={{ transform: `rotate(${deg}deg)` }}>
              <span className="absolute left-1/2 top-0 -ml-px h-1.5 w-0.5 rounded-full bg-current" />
            </span>
          ))}
        </span>
        <span aria-hidden className="absolute inset-0 rounded-full border border-border bg-background shadow-[0_3px_0_rgba(0,0,0,0.18),inset_0_1px_0_rgba(255,255,255,0.25)]" />
        <span aria-hidden className="absolute inset-[18%] rounded-full border border-border/80 bg-muted" />
        <span aria-hidden data-ms-rotor className="ms-knob-rotor absolute inset-0 rounded-full text-foreground" />
      </div>
      <span aria-hidden className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-card-foreground/70">
        {label}
      </span>
    </div>
  );
}

/** A small decorative filter response: flat, then rolling off at the cutoff, which slides right on hover. */
function CutoffGlyph({ cutoff }: { cutoff: number }) {
  const x = 12 + cutoff * 120;
  return (
    <svg aria-hidden viewBox="0 0 160 48" className="h-10 w-full max-w-[200px] overflow-visible text-card-foreground/60">
      <path d="M0 47.5H160" stroke="currentColor" strokeOpacity=".3" fill="none" />
      <g className="ms-cutoff">
        <path d={`M0 14H${x - 14}C${x} 14 ${x + 2} 8 ${x + 8} 12C${x + 22} 26 ${x + 30} 44 ${x + 44} 47`} stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
        <circle cx={x + 6} cy={11} r={3} fill="var(--ms-led)" />
      </g>
    </svg>
  );
}

/**
 * Landing page template of a fictional automation product, built as a rack of a modular synthesizer: every section is
 * a module with a label strip and jacks (generator — the first screen, filters — features, a step sequencer — how it
 * works, meters — numbers, tape — a quote, master — the call to action). Patch cables run from the output of one
 * module into the input of the next, sag and sway, and pulses run along them in time with the sequencer. The visitor
 * plays it: the pointer over the first screen (or a finger dragged over the screen) bends the wave on the oscilloscope,
 * knobs turn by dragging or with the arrow keys, a plug can be pulled out of its jack and springs back, steps of the
 * sequencer switch on and off. No sound. Panels and text follow the theme tokens; light (beige panels) and dark.
 */
export function ModularSynthLanding({
  productName = DEFAULT_PRODUCT,
  headline = DEFAULT_HEADLINE,
  tagline = DEFAULT_TAGLINE,
  primaryAction = DEFAULT_PRIMARY,
  secondaryAction = DEFAULT_SECONDARY,
  cableColors = DEFAULT_CABLES,
  ledColor = "#ff5b3a",
  bpm = 112,
  autoplay = true,
  hint = DEFAULT_HINT,
  className,
}: ModularSynthLandingProps) {
  const rootRef = React.useRef<HTMLElement>(null);
  const rackRef = React.useRef<HTMLDivElement>(null);
  const heroRef = React.useRef<HTMLDivElement>(null);
  const svgRef = React.useRef<SVGSVGElement>(null);
  const screenRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const headingId = React.useId();
  const readoutId = React.useId();

  // a stable list: an inline array from the parent must not rebuild the engine (and reset the knobs) on every render
  const coloursKey = (cableColors.length ? cableColors : DEFAULT_CABLES).join("|");
  const colours = React.useMemo(() => coloursKey.split("|"), [coloursKey]);
  const traceColour = colours[0];
  const startTempo = clamp((bpm - BPM_MIN) / (BPM_MAX - BPM_MIN));
  // the starting values only; the knobs keep their own state afterwards
  const initial = React.useMemo(
    () => ({ rate: 0.35, shape: 0.15, depth: 0.7, tempo: startTempo, level: 0.8 }),
    [startTempo],
  );

  React.useEffect(() => {
    const root = rootRef.current;
    const rack = rackRef.current;
    const hero = heroRef.current;
    const svg = svgRef.current;
    const screen = screenRef.current;
    const canvas = canvasRef.current;
    if (!root || !rack || !hero || !svg || !screen || !canvas) return;

    const all = <T extends Element>(selector: string) => Array.from(root.querySelectorAll<T>(selector));
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const wideQuery = window.matchMedia("(min-width: 768px)");
    let reduced = reduceQuery.matches;
    let wide = wideQuery.matches;

    // --- elements ------------------------------------------------------------------------------------------------
    const knobEls = new Map<KnobKey, HTMLElement>();
    all<HTMLElement>("[data-ms-knob]").forEach((el) => knobEls.set(el.dataset.msKnob as KnobKey, el));
    const jackEls = new Map<string, HTMLButtonElement>();
    all<HTMLButtonElement>("[data-ms-jack]").forEach((el) => jackEls.set(el.dataset.msJack ?? "", el));
    const ledEls = new Map<ModuleId, HTMLElement>();
    all<HTMLElement>("[data-ms-led]").forEach((el) => ledEls.set(el.dataset.msLed as ModuleId, el));
    const pads = all<HTMLButtonElement>("[data-ms-pad]");
    const stages = all<HTMLElement>("[data-ms-stage]");
    const bars = all<HTMLElement>("[data-ms-bar]");
    const meters = all<HTMLElement>("[data-ms-meter]");
    const reads = new Map<KnobKey, HTMLElement>();
    all<HTMLElement>("[data-ms-read]").forEach((el) => reads.set(el.dataset.msRead as KnobKey, el));
    const runButton = root.querySelector<HTMLButtonElement>("[data-ms-run]");
    const cableParts = Array.from(svg.querySelectorAll<SVGGElement>("[data-ms-cable]")).map((g) => ({
      paths: Array.from(g.querySelectorAll<SVGPathElement>("path")),
      plugs: Array.from(g.querySelectorAll<SVGGElement>("[data-plug]")),
      d: "",
    }));
    const pulseEls = Array.from(svg.querySelectorAll<SVGGElement>("[data-ms-pulse]"));
    const ctx = canvas.getContext("2d");

    // --- state ---------------------------------------------------------------------------------------------------
    const base: Record<KnobKey, number> = { ...initial };
    // what the knobs show now (NaN: not written yet, so the first frame writes every knob)
    const shown: Record<KnobKey, number> = { rate: NaN, shape: NaN, depth: NaN, tempo: NaN, level: NaN };
    const gates = DEFAULT_GATES.slice();
    // the pads show what the engine holds (also when the engine is rebuilt with new colours or tempo)
    pads.forEach((pad, i) => {
      pad.setAttribute("aria-pressed", gates[i] ? "true" : "false");
      pad.setAttribute("aria-label", `Step ${i + 1}, ${gates[i] ? "on" : "off"}`);
    });
    let running = autoplay && !reduced;
    let step = 0;
    let nextStepAt = 0;
    let autoW = autoplay && !reduced ? 1 : 0;
    let lastInput = -Infinity;
    const cv = { x: 0, y: 0, tx: 0, ty: 0, w: 0, tw: 0 };
    let cvHoldUntil = 0; // a tap on the first screen holds the X–Y control there for a moment
    let phase = 0;
    let blip = 0;
    let bounce = 0;
    let statHover = -1;
    let statHoverUntil = 0;
    const meterLevel = STATS.map((s) => s.level * initial.level);
    const glow = new Map<ModuleId, number>();
    let rackW = 0;
    let rackH = 0;
    const jackPos = new Map<string, Point>();
    let pointer: Point | null = null;
    let settleUntil = 0;
    let scopeSeen = true;
    let drawnKey = "";

    type Cable = {
      from: ModuleId;
      to: ModuleId;
      off: Point;
      vel: Point;
      endA: Point;
      velA: Point;
      endB: Point;
      velB: Point;
      held: "a" | "b" | null;
      hold: Point;
      a: Point;
      c1: Point;
      c2: Point;
      b: Point;
      d: string;
    };
    const zero = () => ({ x: 0, y: 0 });
    const cables: Cable[] = Array.from({ length: CABLES }, () => ({
      from: "gen",
      to: "scope",
      off: zero(),
      vel: zero(),
      endA: zero(),
      velA: zero(),
      endB: zero(),
      velB: zero(),
      held: null,
      hold: zero(),
      a: zero(),
      c1: zero(),
      c2: zero(),
      b: zero(),
      d: "",
    }));
    type Pulse = { t0: number; gain: number; last: number; only: number };
    let pulses: Pulse[] = [];

    type Drag =
      | { kind: "knob"; key: KnobKey; el: HTMLElement; start: number; from: Point; id: number }
      | { kind: "jack"; cable: number; end: "a" | "b"; el: HTMLElement; from: Point; moved: boolean; id: number }
      | { kind: "screen"; id: number };
    let drag: Drag | null = null;
    let suppressClick = false;
    let savedSelect: { user: string; webkit: string } | null = null;

    // --- geometry: everything in the rack's own CSS pixels, so a scaled preview (CSS zoom, transform) is divided out
    const rackBox = () => {
      const box = rack.getBoundingClientRect();
      const scale = rack.offsetWidth > 0 && box.width > 0 ? box.width / rack.offsetWidth : 1;
      return { box, scale };
    };
    const toLocal = (clientX: number, clientY: number): Point => {
      const { box, scale } = rackBox();
      return { x: (clientX - box.left) / scale, y: (clientY - box.top) / scale };
    };
    const localRect = (el: Element) => {
      const { box, scale } = rackBox();
      const r = el.getBoundingClientRect();
      return { x: (r.left - box.left) / scale, y: (r.top - box.top) / scale, w: r.width / scale, h: r.height / scale };
    };

    const measure = () => {
      wide = wideQuery.matches;
      rackW = rack.offsetWidth;
      rackH = rack.offsetHeight;
      svg.setAttribute("viewBox", `0 0 ${rackW} ${rackH}`);
      const { box, scale } = rackBox();
      jackEls.forEach((el, id) => {
        const r = el.getBoundingClientRect();
        jackPos.set(id, { x: (r.left + r.width / 2 - box.left) / scale, y: (r.top + r.height / 2 - box.top) / scale });
      });
      const chain = wide ? WIDE_CHAIN : NARROW_CHAIN;
      chain.forEach(([from, to], i) => {
        cables[i].from = from;
        cables[i].to = to;
        const label = `${MODULE_NAMES[from]} to ${MODULE_NAMES[to]}`;
        jackEls.get(`${from}:out`)?.setAttribute("aria-label", `Cable ${label}: pull it out of the ${MODULE_NAMES[from]} output`);
        jackEls.get(`${to}:in`)?.setAttribute("aria-label", `Cable ${label}: pull it out of the ${MODULE_NAMES[to]} input`);
      });
      poke();
    };

    // --- values --------------------------------------------------------------------------------------------------
    const lfo = (now: number) => ({
      rate: 0.35 + 0.22 * Math.sin((2 * Math.PI * now) / 9100),
      shape: 0.5 - 0.5 * Math.cos((2 * Math.PI * now) / 15000),
      depth: 0.68 + 0.14 * Math.sin((2 * Math.PI * now) / 6700),
    });
    const drifted = (key: "rate" | "shape" | "depth", now: number) => clamp(mix(base[key], lfo(now)[key], autoW * 0.85));
    /** The visitor touched something: the drift lets go of the knobs where they are now, without a jump. */
    const interact = (now: number) => {
      if (autoW > 0) {
        (["rate", "shape", "depth"] as const).forEach((k) => (base[k] = drifted(k, now)));
        autoW = 0;
      }
      lastInput = now;
      poke();
    };
    /** A knob is taken by hand: the pointer's X–Y control lets go of the wave where it is now, without a jump. */
    const foldCv = () => {
      if (Number.isFinite(shown.rate)) base.rate = shown.rate;
      if (Number.isFinite(shown.shape)) base.shape = shown.shape;
      cv.w = 0;
      cv.tw = 0;
    };
    const effective = (key: KnobKey, now: number) => {
      if (key === "tempo" || key === "level") return base[key];
      let v = drifted(key, now);
      if (key === "rate") v += cv.w * cv.x * 0.45;
      if (key === "shape") v += cv.w * cv.y * 0.5;
      return clamp(v);
    };

    const writeKnob = (key: KnobKey, v: number) => {
      if (Math.abs(shown[key] - v) < 0.0015) return;
      shown[key] = v;
      const el = knobEls.get(key);
      if (el) {
        el.style.setProperty("--ms-a", `${angleOf(v).toFixed(1)}deg`);
        const now = String(Math.round(v * 100));
        if (el.getAttribute("aria-valuenow") !== now) {
          el.setAttribute("aria-valuenow", now);
          el.setAttribute("aria-valuetext", KNOB_TEXT[key](v));
        }
      }
      const read = reads.get(key);
      const text = KNOB_TEXT[key](v);
      if (read && read.textContent !== text) read.textContent = text;
    };

    // --- sequencer -----------------------------------------------------------------------------------------------
    const showStep = (s: number) => {
      pads.forEach((pad, i) => {
        if (i === s) pad.setAttribute("data-head", "");
        else pad.removeAttribute("data-head");
      });
      const stage = Math.floor(s / 2);
      stages.forEach((el, i) => {
        if (i === stage) el.setAttribute("data-active", "");
        else el.removeAttribute("data-active");
      });
      bars.forEach((el, i) => {
        el.style.transform = `scaleX(${i < stage ? 1 : i === stage ? ((s % 2) + 1) / 2 : 0})`;
      });
    };
    const stepMs = () => 60000 / bpmOf(base.tempo) / 2;
    const onStep = (now: number) => {
      showStep(step);
      glow.set("gen", 1);
      if (gates[step] && !reduced && base.level > 0.02) pulses.push({ t0: now, gain: base.level, last: -1, only: -1 });
    };
    const setRunning = (on: boolean) => {
      running = on;
      runButton?.setAttribute("aria-pressed", on ? "true" : "false");
      nextStepAt = 0;
      poke();
    };

    // --- cables --------------------------------------------------------------------------------------------------
    const shapeCable = (c: Cable, i: number, now: number) => {
      const pa = jackPos.get(`${c.from}:out`);
      const pb = jackPos.get(`${c.to}:in`);
      if (!pa || !pb) return;
      const a = c.held === "a" ? c.hold : { x: pa.x + c.endA.x, y: pa.y + c.endA.y };
      const b = c.held === "b" ? c.hold : { x: pb.x + c.endB.x, y: pb.y + c.endB.y };
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      // Mostly sideways: the cable hangs below both plugs. Mostly a drop: it bows out towards the nearer side of the
      // rack. In between (a plug being dragged around) the two shapes are blended, so the cable never jumps.
      const across = smooth((Math.abs(dx) / (Math.abs(dy) + 1) - 0.6) / 0.8);
      const sag = clamp(dist * 0.32 + 30, 36, 120);
      const side = (a.x + b.x) / 2 > rackW / 2 ? 1 : -1;
      const bow = clamp(Math.abs(dy) * 0.32, 14, 26);
      const sway = reduced || !autoplay ? 0 : 1;
      const sx = sway * 2.2 * Math.sin(now / 900 + i * 1.7);
      const sy = sway * 2.6 * Math.sin(now / 700 + i * 2.3);
      const ox = c.off.x + sx;
      const oy = c.off.y + sy;
      c.a = a;
      c.b = b;
      c.c1 = {
        x: mix(a.x + side * bow, a.x + dx * 0.22, across) + ox,
        y: mix(a.y + dy * 0.3 + 8, a.y + sag, across) + oy,
      };
      c.c2 = {
        x: mix(b.x + side * bow, b.x - dx * 0.22, across) + ox,
        y: mix(b.y - dy * 0.3 + 8, b.y + sag, across) + oy,
      };
      const f = (n: number) => n.toFixed(1);
      c.d = `M${f(a.x)} ${f(a.y)}C${f(c.c1.x)} ${f(c.c1.y)} ${f(c.c2.x)} ${f(c.c2.y)} ${f(b.x)} ${f(b.y)}`;
    };
    const paintCable = (c: Cable, i: number) => {
      const parts = cableParts[i];
      if (!parts || parts.d === c.d) return;
      parts.d = c.d;
      parts.paths.forEach((p) => p.setAttribute("d", c.d));
      parts.plugs[0]?.setAttribute("transform", `translate(${c.a.x.toFixed(1)} ${c.a.y.toFixed(1)})`);
      parts.plugs[1]?.setAttribute("transform", `translate(${c.b.x.toFixed(1)} ${c.b.y.toFixed(1)})`);
    };
    /** Springs of one cable: the body (pushed by the pointer, plucked) and both plug ends (pulled out, let go). */
    const physics = (c: Cable, dt: number) => {
      const s = dt / 1000;
      const spring = (p: Point, v: Point, k: number, damp: number) => {
        v.x += (-k * p.x - damp * v.x) * s;
        v.y += (-k * p.y - damp * v.y) * s;
        p.x += v.x * s;
        p.y += v.y * s;
        const m = Math.hypot(p.x, p.y);
        if (m > 60) {
          p.x *= 60 / m;
          p.y *= 60 / m;
        }
      };
      if (pointer && !drag && !reduced) {
        let best = Infinity;
        let at: Point = c.a;
        for (let k = 1; k < 12; k++) {
          const p = bezier(c.a, c.c1, c.c2, c.b, k / 12);
          const d = Math.hypot(p.x - pointer.x, p.y - pointer.y);
          if (d < best) {
            best = d;
            at = p;
          }
        }
        // the pointer pushes the cable away: about 25 px at the most, against the body spring below
        const reach = 90;
        if (best < reach) {
          const push = (1 - best / reach) ** 2 * 2200 * s;
          const n = best || 1;
          c.vel.x += ((at.x - pointer.x) / n) * push;
          c.vel.y += ((at.y - pointer.y) / n) * push;
        }
      }
      spring(c.off, c.vel, 70, 5.5);
      if (c.held !== "a") spring(c.endA, c.velA, 160, 9);
      if (c.held !== "b") spring(c.endB, c.velB, 160, 9);
    };
    const restingCable = (c: Cable) =>
      !c.held &&
      Math.hypot(c.off.x, c.off.y, c.vel.x / 30, c.vel.y / 30) < 0.05 &&
      Math.hypot(c.endA.x, c.endA.y, c.velA.x / 30, c.velA.y / 30) < 0.05 &&
      Math.hypot(c.endB.x, c.endB.y, c.velB.x / 30, c.velB.y / 30) < 0.05;
    const pluck = (i: number, now: number, strength = 1) => {
      const c = cables[i];
      if (!reduced) {
        c.vel.y += 380 * strength;
        c.vel.x += (Math.random() - 0.5) * 220 * strength;
      }
      if (!reduced && base.level > 0.02) {
        for (let k = 0; k < 3; k++) pulses.push({ t0: now + k * 120, gain: base.level, last: -1, only: i });
      } else {
        glow.set(c.to, 1);
      }
      poke();
    };

    // --- pulses and LEDs -----------------------------------------------------------------------------------------
    const arrive = (module: ModuleId) => {
      glow.set(module, 1);
      if (module === "scope") blip = 1;
      if (module === "stats") bounce = 1;
    };
    const paintPulses = (now: number) => {
      let used = 0;
      const keep: Pulse[] = [];
      for (const p of pulses) {
        const pos = (now - p.t0) / CABLE_MS;
        if (pos < 0) {
          keep.push(p);
          continue;
        }
        // a pulse runs the whole chain, or only its own cable (a plucked one); `last` — the last cable it has finished
        const first = p.only >= 0 ? p.only : 0;
        const span = p.only >= 0 ? 1 : CABLES;
        const idx = Math.floor(pos);
        const done = Math.min(idx, span);
        for (let j = p.last + 1; j < done; j++) arrive(cables[first + j].to);
        p.last = Math.max(p.last, done - 1);
        if (idx >= span) continue;
        keep.push(p);
        const cableIndex = first + idx;
        const c = cables[cableIndex];
        const el = pulseEls[used];
        if (!c || !el) continue;
        used++;
        const t = pos - idx;
        const at = bezier(c.a, c.c1, c.c2, c.b, t);
        el.setAttribute("transform", `translate(${at.x.toFixed(1)} ${at.y.toFixed(1)}) scale(${(0.7 + 0.5 * p.gain).toFixed(2)})`);
        el.style.opacity = (0.35 + 0.65 * p.gain).toFixed(2);
        const colour = colours[cableIndex % colours.length];
        if (el.dataset.c !== colour) {
          el.dataset.c = colour;
          el.style.color = colour;
        }
      }
      pulses = keep;
      for (let i = used; i < pulseEls.length; i++) {
        if (pulseEls[i].style.opacity !== "0") pulseEls[i].style.opacity = "0";
      }
    };
    const paintLeds = (dt: number) => {
      ledEls.forEach((el, id) => {
        const g = (glow.get(id) ?? 0) * Math.exp(-dt / 260);
        glow.set(id, g < 0.01 ? 0 : g);
        if (g >= 0.01) easing = true;
        const v = g.toFixed(2);
        if (el.style.getPropertyValue("--ms-glow") !== v) el.style.setProperty("--ms-glow", v);
      });
    };
    /** Glows, meters and the scope blip still easing out: frames keep coming until they settle. */
    let easing = false;
    const paintMeters = (dt: number, now: number) => {
      bounce *= Math.exp(-dt / 420);
      if (bounce < 0.005) bounce = 0;
      if (statHover >= 0 && statHoverUntil && now > statHoverUntil) statHover = -1;
      meters.forEach((el, i) => {
        const target = clamp(
          STATS[i].level * base.level * (0.8 + (reduced ? 0 : 0.28 * bounce)) + (i === statHover ? 0.32 : 0),
        );
        meterLevel[i] += (target - meterLevel[i]) * (reduced ? 1 : 1 - Math.exp(-dt / 120));
        if (Math.abs(target - meterLevel[i]) > 0.002) easing = true;
        const v = `scaleY(${meterLevel[i].toFixed(3)})`;
        if (el.style.transform !== v) el.style.transform = v;
      });
    };

    // --- oscilloscope (canvas 2D) --------------------------------------------------------------------------------
    const drawScope = (dt: number, animate: boolean) => {
      if (!ctx || !scopeSeen) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      const rate = shown.rate;
      const shape = shown.shape;
      const depth = shown.depth;
      if (animate) phase = (phase + (dt / 1000) * (0.2 + rate * 0.55)) % 1000;
      blip *= Math.exp(-dt / 240);
      if (blip < 0.005) blip = 0;
      else easing = true;
      const key = `${w}|${h}|${rate.toFixed(3)}|${shape.toFixed(3)}|${depth.toFixed(3)}|${phase.toFixed(4)}|${blip.toFixed(2)}|${cv.w.toFixed(2)}|${cv.x.toFixed(3)}|${cv.y.toFixed(3)}`;
      if (key === drawnKey) return;
      drawnKey = key;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const pw = Math.round(w * dpr);
      const ph = Math.round(h * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const cycles = 1 + rate * 5;
      // a pulse arriving from the generator lifts the wave a little (never past the screen edge)
      const amp = Math.min(h / 2 - 8, (0.14 + depth * 0.72) * (h / 2 - 10) * (1 + blip * 0.16));
      const n = Math.max(80, Math.round(w / 2));
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const x = (i / n) * w;
        const y = h / 2 - amp * wave((i / n) * cycles - phase, shape);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.strokeStyle = traceColour;
      ctx.globalAlpha = 0.16 + blip * 0.1;
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      if (cv.w > 0.04) {
        // where the pointer is on the X–Y control: a small ring with cross hairs
        const px = ((cv.x + 1) / 2) * w;
        const py = ((1 - cv.y) / 2) * h;
        ctx.globalAlpha = Math.min(1, cv.w) * 0.85;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, 9, 0, Math.PI * 2);
        ctx.moveTo(px - 16, py);
        ctx.lineTo(px - 11, py);
        ctx.moveTo(px + 11, py);
        ctx.lineTo(px + 16, py);
        ctx.moveTo(px, py - 16);
        ctx.lineTo(px, py - 11);
        ctx.moveTo(px, py + 11);
        ctx.lineTo(px, py + 16);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      root.setAttribute("data-ms-drawn", "");
    };

    // --- the loop ------------------------------------------------------------------------------------------------
    let raf = 0;
    let last = 0;
    let inView = true;
    let pageVisible = document.visibilityState !== "hidden";
    const ambient = () => autoplay && !reduced;
    const busy = (now: number) =>
      ambient() ||
      running ||
      drag !== null ||
      now < settleUntil ||
      pulses.length > 0 ||
      easing ||
      !cables.every(restingCable) ||
      cvHoldUntil > 0 ||
      Math.abs(cv.w - cv.tw) > 0.005;

    const frame = (now: number) => {
      raf = 0;
      const dt = last ? Math.min(64, now - last) : 16;
      last = now;
      easing = false;

      // a tapped X–Y point glides back after a moment
      if (cvHoldUntil && now > cvHoldUntil && !drag) {
        cvHoldUntil = 0;
        if (!pointer) cv.tw = 0;
      }
      // the drift comes back a while after the visitor stops
      if (autoplay && !reduced && !drag && cv.tw === 0 && now - lastInput > IDLE_MS) {
        autoW = Math.min(1, autoW + dt / RESUME_MS);
      }
      const ease = reduced ? 1 : 1 - Math.exp(-dt / 90);
      cv.x += (cv.tx - cv.x) * ease;
      cv.y += (cv.ty - cv.y) * ease;
      cv.w += (cv.tw - cv.w) * (reduced ? 1 : 1 - Math.exp(-dt / 160));
      if (cv.w < 0.002 && cv.tw === 0) cv.w = 0;
      (Object.keys(base) as KnobKey[]).forEach((k) => writeKnob(k, effective(k, now)));

      if (running) {
        const every = stepMs();
        if (!nextStepAt || now - nextStepAt > 1000) nextStepAt = now;
        while (now >= nextStepAt) {
          step = (step + 1) % STEPS;
          nextStepAt += every;
          onStep(now);
        }
      }

      cables.forEach((c, i) => {
        if (!reduced) physics(c, dt);
        else {
          c.off = zero();
          c.vel = zero();
          if (c.held !== "a") c.endA = zero();
          if (c.held !== "b") c.endB = zero();
        }
        shapeCable(c, i, now);
        paintCable(c, i);
      });
      paintPulses(now);
      paintLeds(dt);
      paintMeters(dt, now);
      // the trace scrolls while the rack plays or the visitor plays the wave; with reduced motion it stands still
      drawScope(dt, !reduced && (ambient() || drag?.kind === "screen" || cv.w > 0.01));

      if (inView && pageVisible && busy(now)) raf = requestAnimationFrame(frame);
      else last = 0;
    };
    /** Something changed: make sure a frame comes, and keep frames coming for a moment for eased values. */
    function poke() {
      settleUntil = performance.now() + 700;
      if (!raf && inView && pageVisible) raf = requestAnimationFrame(frame);
    }

    // --- input ---------------------------------------------------------------------------------------------------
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
    const cableAt = (jackId: string): { cable: number; end: "a" | "b" } | null => {
      const [module, dir] = jackId.split(":") as [ModuleId, "in" | "out"];
      const i = cables.findIndex((c) => (dir === "out" ? c.from === module : c.to === module));
      return i < 0 ? null : { cable: i, end: dir === "out" ? "a" : "b" };
    };
    const setScreenCv = (clientX: number, clientY: number) => {
      const r = localRect(screen);
      const p = toLocal(clientX, clientY);
      cv.tx = clamp(((p.x - r.x) / Math.max(1, r.w)) * 2 - 1, -1, 1);
      cv.ty = clamp(1 - ((p.y - r.y) / Math.max(1, r.h)) * 2, -1, 1);
      cv.tw = 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 || drag) return;
      suppressClick = false;
      const target = e.target instanceof Element ? e.target : null;
      if (!target) return;
      const now = performance.now();
      const knob = target.closest<HTMLElement>("[data-ms-knob]");
      const jack = target.closest<HTMLElement>("[data-ms-jack]");
      const stat = target.closest<HTMLElement>("[data-ms-stat]");
      if (stat && e.pointerType === "touch") {
        statHover = Number(stat.dataset.msStat);
        statHoverUntil = now + 900;
        poke();
      }
      // Knobs and jacks take focus the native way (no focus ring after a mouse press); the page selects no text
      // while they are dragged (lockSelect, set before the browser's own mousedown handling).
      if (knob) {
        if (e.pointerType === "touch") e.preventDefault();
        const key = knob.dataset.msKnob as KnobKey;
        interact(now);
        foldCv();
        drag = { kind: "knob", key, el: knob, start: base[key], from: toLocal(e.clientX, e.clientY), id: e.pointerId };
        knob.setPointerCapture?.(e.pointerId);
        lockSelect();
      } else if (jack) {
        const link = cableAt(jack.dataset.msJack ?? "");
        if (!link) return;
        if (e.pointerType === "touch") e.preventDefault();
        interact(now);
        drag = { kind: "jack", ...link, el: jack, from: toLocal(e.clientX, e.clientY), moved: false, id: e.pointerId };
        jack.setPointerCapture?.(e.pointerId);
        lockSelect();
      } else if (screen.contains(target)) {
        e.preventDefault();
        interact(now);
        drag = { kind: "screen", id: e.pointerId };
        screen.setPointerCapture?.(e.pointerId);
        setScreenCv(e.clientX, e.clientY);
        lockSelect();
      } else if (e.pointerType === "touch" && !target.closest("a,button,input,select,textarea")) {
        // a finger has no hover: a tap on the first screen sets the X–Y control there for a moment
        const p = toLocal(e.clientX, e.clientY);
        const r = localRect(hero);
        if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
          interact(now);
          cv.tx = clamp(((p.x - r.x) / Math.max(1, r.w)) * 2 - 1, -1, 1);
          cv.ty = clamp(1 - ((p.y - r.y) / Math.max(1, r.h)) * 2, -1, 1);
          cv.tw = 1;
          cvHoldUntil = now + 1500;
          poke();
        }
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (drag && e.pointerId === drag.id) {
        const p = toLocal(e.clientX, e.clientY);
        if (drag.kind === "knob") {
          // up and to the right turn it up; 180 px of travel is the whole range
          const delta = (p.x - drag.from.x - (p.y - drag.from.y)) / 180;
          base[drag.key] = clamp(drag.start + delta);
          if (drag.key === "tempo") nextStepAt = Math.min(nextStepAt, now + stepMs());
        } else if (drag.kind === "jack") {
          const c = cables[drag.cable];
          if (!drag.moved && Math.hypot(p.x - drag.from.x, p.y - drag.from.y) > 6) {
            drag.moved = true;
            c.held = drag.end;
          }
          if (drag.moved) c.hold = p;
        } else {
          setScreenCv(e.clientX, e.clientY);
        }
        lastInput = now;
        poke();
        return;
      }
      if (e.pointerType === "touch") return;
      pointer = toLocal(e.clientX, e.clientY);
      const target = e.target instanceof Element ? e.target : null;
      const stat = target?.closest<HTMLElement>("[data-ms-stat]");
      statHover = stat ? Number(stat.dataset.msStat) : -1;
      statHoverUntil = 0;
      // the first screen is an X–Y control: across — rate of the wave, up and down — its shape
      const r = localRect(hero);
      const inside = pointer.x >= r.x && pointer.x <= r.x + r.w && pointer.y >= r.y && pointer.y <= r.y + r.h;
      if (inside && !target?.closest("a,button,[data-ms-knob]")) {
        if (cv.tw === 0) interact(now);
        cv.tx = clamp(((pointer.x - r.x) / r.w) * 2 - 1, -1, 1);
        cv.ty = clamp(1 - ((pointer.y - r.y) / r.h) * 2, -1, 1);
        cv.tw = 1;
        lastInput = now;
      } else {
        cv.tw = 0;
      }
      poke();
    };
    const endDrag = (e: PointerEvent) => {
      const ended = drag;
      if (!ended || e.pointerId !== ended.id) return;
      drag = null;
      const now = performance.now();
      if (ended.kind === "jack") {
        const c = cables[ended.cable];
        if (ended.moved && c.held) {
          // let go: the plug flies back into its jack on a spring and the cable swings
          const home = jackPos.get(ended.end === "a" ? `${c.from}:out` : `${c.to}:in`);
          if (home && !reduced) {
            const off = { x: c.hold.x - home.x, y: c.hold.y - home.y };
            const m = Math.hypot(off.x, off.y);
            const k = m > 60 ? 60 / m : 1;
            if (ended.end === "a") c.endA = { x: off.x * k, y: off.y * k };
            else c.endB = { x: off.x * k, y: off.y * k };
          }
          c.held = null;
          suppressClick = e.type === "pointerup";
          pluck(ended.cable, now, 0.6);
        }
      } else if (ended.kind === "screen" && e.pointerType === "touch") {
        cv.tw = 0;
      }
      try {
        const el = ended.kind === "screen" ? screen : ended.el;
        if (el.hasPointerCapture?.(e.pointerId)) el.releasePointerCapture(e.pointerId);
      } catch {
        /* already released */
      }
      lastInput = now;
      unlockSelect();
      poke();
    };
    const onPointerLeave = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pointer = null;
      if (!drag) cv.tw = 0;
      statHover = -1;
      poke();
    };
    const onClick = (e: MouseEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      if (!target) return;
      const now = performance.now();
      const jack = target.closest<HTMLElement>("[data-ms-jack]");
      if (jack) {
        if (suppressClick) {
          suppressClick = false;
          return;
        }
        const link = cableAt(jack.dataset.msJack ?? "");
        if (link) {
          interact(now);
          pluck(link.cable, now);
        }
        return;
      }
      const pad = target.closest<HTMLButtonElement>("[data-ms-pad]");
      if (pad) {
        const i = Number(pad.dataset.msPad);
        gates[i] = !gates[i];
        pad.setAttribute("aria-pressed", gates[i] ? "true" : "false");
        pad.setAttribute("aria-label", `Step ${i + 1}, ${gates[i] ? "on" : "off"}`);
        if (!running) {
          step = i;
          showStep(step);
          if (gates[i]) {
            if (!reduced && base.level > 0.02) pulses.push({ t0: now, gain: base.level, last: -1, only: -1 });
            else glow.set("gen", 1);
          }
        }
        interact(now);
        return;
      }
      const stage = target.closest<HTMLElement>("[data-ms-stage]");
      if (stage && !target.closest("a,button")) {
        step = Number(stage.dataset.msStage) * 2;
        showStep(step);
        nextStepAt = now + stepMs();
        if (!running && gates[step]) glow.set("gen", 1);
        interact(now);
        return;
      }
      if (target.closest("[data-ms-run]")) {
        setRunning(!running);
        interact(now);
        return;
      }
      // a click or tap on a module panel plucks its cables and sends a pulse down the chain (not on controls, and
      // not when the click ends a text selection)
      const module = target.closest<HTMLElement>("[data-ms-module]");
      if (!module || target.closest("a,button,input,select,textarea,[data-ms-knob]")) return;
      if (window.getSelection?.()?.isCollapsed === false) return;
      const id = module.dataset.msModule as ModuleId;
      interact(now);
      cables.forEach((c, i) => {
        if (c.from === id || c.to === id) pluck(i, now, 0.8);
      });
      if (!reduced && base.level > 0.02) pulses.push({ t0: now, gain: base.level, last: -1, only: -1 });
      glow.set(id, 1);
      blip = 1;
      poke();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      const knob = target?.closest<HTMLElement>("[data-ms-knob]");
      if (!knob) return;
      const key = knob.dataset.msKnob as KnobKey;
      const steps: Record<string, number> = { ArrowUp: 0.05, ArrowRight: 0.05, ArrowDown: -0.05, ArrowLeft: -0.05, PageUp: 0.2, PageDown: -0.2 };
      if (!(e.key in steps) && e.key !== "Home" && e.key !== "End") return;
      e.preventDefault();
      interact(performance.now());
      foldCv();
      base[key] = clamp(e.key === "Home" ? 0 : e.key === "End" ? 1 : base[key] + steps[e.key]);
      poke();
    };

    // --- life cycle ----------------------------------------------------------------------------------------------
    const onReduce = () => {
      reduced = reduceQuery.matches;
      if (reduced) {
        autoW = 0;
        pulses = [];
        if (running && autoplay) setRunning(false);
      } else if (autoplay && !running) {
        setRunning(true);
      }
      drawnKey = "";
      poke();
    };
    const onWide = () => measure();
    const onVisibility = () => {
      pageVisible = document.visibilityState !== "hidden";
      if (pageVisible) poke();
    };

    let measureFrame = 0;
    const resize = new ResizeObserver(() => {
      if (measureFrame) return;
      measureFrame = requestAnimationFrame(() => {
        measureFrame = 0;
        measure();
        drawnKey = "";
      });
    });
    resize.observe(rack);
    const viewIo = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === root) inView = entry.isIntersecting;
          else scopeSeen = entry.isIntersecting;
        }
        if (inView) poke();
      },
      { rootMargin: "80px" },
    );
    viewIo.observe(root);
    viewIo.observe(screen);

    runButton?.setAttribute("aria-pressed", running ? "true" : "false");
    measure();
    showStep(step);
    document.fonts?.ready.then(() => measure()).catch(() => undefined);

    reduceQuery.addEventListener("change", onReduce);
    wideQuery.addEventListener("change", onWide);
    document.addEventListener("visibilitychange", onVisibility);
    root.addEventListener("pointerdown", onPointerDown);
    root.addEventListener("pointermove", onPointerMove, { passive: true });
    root.addEventListener("pointerup", endDrag);
    root.addEventListener("pointercancel", endDrag);
    root.addEventListener("lostpointercapture", endDrag as EventListener);
    root.addEventListener("pointerleave", onPointerLeave);
    root.addEventListener("click", onClick);
    root.addEventListener("keydown", onKeyDown);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      if (measureFrame) cancelAnimationFrame(measureFrame);
      resize.disconnect();
      viewIo.disconnect();
      unlockSelect();
      reduceQuery.removeEventListener("change", onReduce);
      wideQuery.removeEventListener("change", onWide);
      document.removeEventListener("visibilitychange", onVisibility);
      root.removeEventListener("pointerdown", onPointerDown);
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerup", endDrag);
      root.removeEventListener("pointercancel", endDrag);
      root.removeEventListener("lostpointercapture", endDrag as EventListener);
      root.removeEventListener("pointerleave", onPointerLeave);
      root.removeEventListener("click", onClick);
      root.removeEventListener("keydown", onKeyDown);
    };
  }, [autoplay, colours, traceColour, initial]);

  const rootStyle = { "--ms-led": ledColor } as React.CSSProperties;
  const button =
    "inline-flex h-11 items-center justify-center rounded-md px-5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card";

  return (
    <section
      ref={rootRef}
      aria-labelledby={headingId}
      className={cn("ms-root relative isolate flex min-h-full w-full flex-col overflow-hidden bg-background font-sans text-foreground", className)}
      style={rootStyle}
    >
      <style>{STYLES}</style>
      <div ref={rackRef} className="relative mx-auto w-full max-w-[1280px] flex-1 px-4 py-4 md:px-8 md:py-5">
        {/* rack ears: the side rails with their holes */}
        <div aria-hidden className="ms-ear pointer-events-none absolute inset-y-0 left-0 hidden w-8 border-r border-border/60 bg-muted/50 text-foreground/20 md:block" />
        <div aria-hidden className="ms-ear pointer-events-none absolute inset-y-0 right-0 hidden w-8 border-l border-border/60 bg-muted/50 text-foreground/20 md:block" />

        {/* 1U header panel */}
        <header className="relative isolate flex h-14 items-center gap-4 overflow-hidden rounded-md border border-border bg-card px-4 text-card-foreground shadow-sm md:px-5">
          <div aria-hidden className="ms-tint pointer-events-none absolute inset-0 -z-10" />
          <span aria-hidden className="ms-screw size-3 shrink-0 rounded-full text-card-foreground/40" />
          <a href="#" className="flex items-center gap-2 rounded-sm font-mono text-sm font-bold uppercase tracking-[0.2em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M2 12c2.5-7 5-7 7.5 0s5 7 7.5 0 3.5-4.5 5-3" />
            </svg>
            {productName}
          </a>
          <nav aria-label="Main" className="ml-auto hidden items-center gap-1 md:flex">
            {NAV.map((item) => (
              <a
                key={item}
                href="#"
                className="rounded-sm px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-card-foreground/75 transition-colors hover:text-card-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {item}
              </a>
            ))}
          </nav>
          <a href={primaryAction.href} className={cn(button, "ml-auto h-9 bg-primary px-4 text-primary-foreground hover:bg-primary/90 md:ml-2")}>
            {primaryAction.label}
          </a>
          <span aria-hidden className="ms-screw hidden size-3 shrink-0 rounded-full text-card-foreground/40 sm:block" />
        </header>

        <div className="h-3" />

        {/* row 1: generator (first screen) and scope */}
        <div ref={heroRef} className="grid gap-3 md:min-h-[520px] md:grid-cols-12">
          <Module
            id="gen"
            code="GEN-1"
            label="Generator"
            className="md:col-span-7"
            footer={
              <>
                <span>Signal out</span>
                <span aria-hidden>→</span>
              </>
            }
          >
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-card-foreground/70">Visual automation rack</p>
            <h1
              id={headingId}
              className="mt-4 text-balance text-4xl font-semibold leading-[1.04] tracking-tight sm:text-5xl lg:text-[3.6rem]"
            >
              {headline}
            </h1>
            <p className="mt-5 max-w-xl text-pretty text-base leading-relaxed text-card-foreground/80 md:text-lg">{tagline}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href={primaryAction.href} className={cn(button, "bg-primary text-primary-foreground hover:bg-primary/90")}>
                {primaryAction.label}
              </a>
              <a href={secondaryAction.href} className={cn(button, "border border-border bg-background text-foreground hover:bg-muted")}>
                {secondaryAction.label}
              </a>
            </div>
            <div className="mt-auto pt-8">
              <div className="flex flex-wrap items-end gap-6 md:gap-8">
                <Knob id="rate" label="Rate" value={initial.rate} />
                <Knob id="shape" label="Shape" value={initial.shape} />
                <Knob id="depth" label="Depth" value={initial.depth} />
              </div>
              {hint ? (
                <p className="mt-4 flex items-center gap-2 font-mono text-[13px] uppercase leading-snug tracking-[0.12em] text-card-foreground/80">
                  <span aria-hidden className="ms-led size-1.5 shrink-0 rounded-full" style={{ "--ms-glow": 1 } as React.CSSProperties} />
                  {hint}
                </p>
              ) : null}
            </div>
          </Module>

          <Module id="scope" code="SCP-2" label="Scope" className="md:col-span-5" footer={<span>X–Y control · drag the screen</span>}>
            <div
              ref={screenRef}
              role="img"
              aria-label="Oscilloscope showing the demo wave"
              aria-describedby={readoutId}
              className="ms-screen relative aspect-[4/3] w-full cursor-crosshair select-none [touch-action:pan-y] overflow-hidden rounded-md border border-border bg-background text-foreground/[0.08] shadow-[inset_0_2px_12px_rgba(0,0,0,0.18)]"
            >
              <svg aria-hidden viewBox="0 0 400 300" preserveAspectRatio="none" className="ms-still absolute inset-0 size-full">
                <path
                  d="M0 150C33 40 67 40 100 150S167 260 200 150 267 40 300 150 367 260 400 150"
                  fill="none"
                  stroke={traceColour}
                  strokeWidth="2.5"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              <canvas ref={canvasRef} aria-hidden className="absolute inset-0 size-full" />
              <div aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-foreground/20" />
              <div aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-foreground/20" />
            </div>
            <dl id={readoutId} className="mt-5 grid grid-cols-3 gap-2 font-mono">
              {(
                [
                  ["rate", "Rate"],
                  ["shape", "Shape"],
                  ["depth", "Depth"],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="rounded-sm border border-border bg-background/70 px-2.5 py-2">
                  <dt className="text-[10px] uppercase tracking-[0.18em] text-card-foreground/70">{label}</dt>
                  <dd data-ms-read={key} className="mt-0.5 truncate text-sm font-semibold tabular-nums">
                    {KNOB_TEXT[key](initial[key])}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-auto pt-5 text-sm leading-relaxed text-card-foreground/80">
              Every module shows what passes through it. Here it is a demo wave; in your rack it is your data.
            </p>
          </Module>
        </div>

        <Rail title="What it does" align="quarter" />

        {/* row 2: three filters (features) */}
        <div className="grid gap-3 md:grid-cols-3">
          {FEATURES.map((f) => (
            <Module
              key={f.id}
              id={f.id}
              code={f.code}
              label={f.name}
              className="ms-filter"
              footer={<span>Cutoff · {Math.round(f.cutoff * 100)}</span>}
            >
              <CutoffGlyph cutoff={f.cutoff} />
              <h3 className="mt-4 text-xl font-semibold tracking-tight">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-card-foreground/80">{f.text}</p>
            </Module>
          ))}
        </div>

        <Rail title="How it works" />

        {/* row 3: the step sequencer (how it works) */}
        <Module
          id="seq"
          code="SEQ-8"
          label="Sequencer"
          footer={<span>Steps light the way · click a step to switch it</span>}
        >
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
            <button
              type="button"
              data-ms-run
              aria-pressed={autoplay ? "true" : "false"}
              className="ms-run inline-flex h-10 items-center gap-2 rounded-md border border-border bg-background px-4 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
            >
              <span aria-hidden className="ms-led size-2 rounded-full" style={{ "--ms-glow": 0.8 } as React.CSSProperties} />
              <span data-when="on">Stop</span>
              <span data-when="off">Run</span>
            </button>
            <div className="flex items-center gap-4">
              <Knob id="tempo" label="Tempo" value={startTempo} />
              <span data-ms-read="tempo" className="font-mono text-sm font-semibold tabular-nums">
                {KNOB_TEXT.tempo(startTempo)}
              </span>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-8 gap-1.5 md:gap-3">
            {DEFAULT_GATES.map((on, i) => (
              <button
                key={i}
                type="button"
                data-ms-pad={i}
                aria-pressed={on ? "true" : "false"}
                aria-label={`Step ${i + 1}, ${on ? "on" : "off"}`}
                className="ms-pad flex h-12 flex-col items-center justify-center gap-1.5 rounded-md border border-border bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card md:h-14"
              >
                <span aria-hidden className="ms-pad-led size-2.5 rounded-full" />
                <span aria-hidden className="font-mono text-[10px] text-card-foreground/70">
                  {i + 1}
                </span>
              </button>
            ))}
          </div>
          <ol className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
            {STAGES.map((s, i) => (
              <li key={s.title} data-ms-stage={i} className="ms-stage cursor-pointer rounded-md border border-border bg-background/60 p-4">
                <div className="flex items-center gap-3">
                  <span className="ms-stage-no font-mono text-xs font-semibold tabular-nums text-card-foreground/70">0{i + 1}</span>
                  <span aria-hidden className="h-0.5 flex-1 overflow-hidden rounded-full bg-border">
                    <span data-ms-bar className="block h-full origin-left bg-[var(--ms-led)]" style={{ transform: "scaleX(0)" }} />
                  </span>
                </div>
                <h3 className="mt-3 text-lg font-semibold tracking-tight">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-card-foreground/80">{s.text}</p>
              </li>
            ))}
          </ol>
        </Module>

        <Rail title="In numbers" />

        {/* row 4: meters (numbers) and tape (a quote) */}
        <div className="grid gap-3 md:grid-cols-12">
          <Module id="stats" code="VU-3" label="Meters" className="md:col-span-7" footer={<span>Levels follow the signal</span>}>
            <ul className="grid flex-1 grid-cols-3 gap-3">
              {STATS.map((s, i) => (
                <li key={s.label} data-ms-stat={i} className="flex gap-3">
                  <span aria-hidden className="ms-meter relative h-28 w-3 shrink-0 overflow-hidden rounded-sm bg-muted text-card md:h-32 md:w-3.5">
                    <span
                      data-ms-meter
                      className="ms-meter-fill absolute inset-0"
                      style={{ transform: `scaleY(${(s.level * 0.8).toFixed(3)})` }}
                    />
                    <span className="ms-meter absolute inset-0 text-card" />
                  </span>
                  <span className="flex min-w-0 flex-col justify-end">
                    <span className="text-2xl font-semibold tabular-nums tracking-tight md:text-3xl">{s.value}</span>
                    <span className="mt-1 text-xs leading-snug text-card-foreground/80 md:text-sm">{s.label}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Module>
          <Module id="quote" code="TAPE" label="Field notes" className="md:col-span-5" footer={<span>Recorded on site</span>}>
            <figure className="flex flex-1 flex-col">
              <div aria-hidden className="mb-4 h-6 w-28 -rotate-2 rounded-[2px] bg-[#f0b23a]/70" />
              <blockquote className="text-pretty text-lg font-medium leading-snug md:text-xl">“{QUOTE.text}”</blockquote>
              <figcaption className="mt-auto pt-5 text-sm">
                <span className="font-semibold">{QUOTE.name}</span>
                <span className="text-card-foreground/75"> · {QUOTE.role}</span>
              </figcaption>
            </figure>
          </Module>
        </div>

        <Rail align="quarter" />

        {/* row 5: master (call to action) */}
        <Module id="master" code="MST-1" label="Master" footer={<span>End of the chain · {productName}</span>}>
          <div className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
            <div>
              <h2 className="text-balance text-3xl font-semibold tracking-tight md:text-4xl">Patch your first flow tonight.</h2>
              <p className="mt-3 max-w-xl text-card-foreground/80">
                Start with an empty rack and three modules. Move to a bigger rack when the cables get crowded; every patch
                comes with you.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a href={primaryAction.href} className={cn(button, "bg-primary text-primary-foreground hover:bg-primary/90")}>
                  {primaryAction.label}
                </a>
                <a href="#" className={cn(button, "border border-border bg-background text-foreground hover:bg-muted")}>
                  Read the patch guide
                </a>
              </div>
            </div>
            <div className="flex items-center gap-5 md:flex-col md:gap-2">
              <Knob id="level" label="Level" value={initial.level} big />
              <span data-ms-read="level" className="font-mono text-sm font-semibold tabular-nums">
                {KNOB_TEXT.level(initial.level)}
              </span>
            </div>
          </div>
        </Module>

        {/* bottom rail: the footer */}
        <footer className="mt-3 flex flex-col gap-3 rounded-md border border-border bg-muted/60 px-4 py-4 font-mono text-[11px] uppercase tracking-[0.14em] text-foreground/75 md:flex-row md:items-center md:px-5">
          <span>© 2026 {productName}</span>
          <span className="normal-case tracking-normal md:ml-4">Product, names and numbers on this page are fictional.</span>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-4 gap-y-1 md:ml-auto">
            {FOOTER_LINKS.map((item) => (
              <a key={item} href="#" className="rounded-sm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                {item}
              </a>
            ))}
          </nav>
        </footer>

        {/* the patch cables and the pulses on them: over the panels, never in the way of the pointer */}
        <svg ref={svgRef} aria-hidden className="pointer-events-none absolute inset-0 z-30 size-full overflow-visible" fill="none">
          {Array.from({ length: CABLES }, (_, i) => (
            <g key={i} data-ms-cable={i} style={{ color: colours[i % colours.length] }}>
              <path stroke="#000" strokeOpacity="0.22" strokeWidth="7" strokeLinecap="round" transform="translate(0 3)" />
              <path stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
              <path stroke="#fff" strokeOpacity="0.32" strokeWidth="1.4" strokeLinecap="round" transform="translate(-0.6 -1.2)" />
              {[0, 1].map((end) => (
                <g key={end} data-plug={end} transform="translate(-100 -100)">
                  <circle r="10" fill="#000" fillOpacity="0.2" cy="2" />
                  <circle r="9" fill="currentColor" />
                  <circle r="9" fill="none" stroke="#000" strokeOpacity="0.25" />
                  <circle r="4.2" fill="#18181b" />
                  <circle r="1.6" cx="-1" cy="-1" fill="#fff" fillOpacity="0.5" />
                </g>
              ))}
            </g>
          ))}
          {Array.from({ length: PULSE_POOL }, (_, i) => (
            <g key={i} data-ms-pulse style={{ opacity: 0 }}>
              <circle r="11" fill="#fff" fillOpacity="0.3" />
              <circle r="5" fill="#fff" stroke="currentColor" strokeWidth="2.5" />
            </g>
          ))}
        </svg>
      </div>
    </section>
  );
}

export default ModularSynthLanding;

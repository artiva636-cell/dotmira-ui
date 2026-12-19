"use client";
/**
 * Dot Grid Spotlight (Dotmira catalog)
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

// Styles kept inside the component, so nothing else has to be imported. React 19 hoists this <style> into <head>
// once (by href), however many instances are on the page. Dark theme: the .dark class or the system setting.
const CSS = `.vx-dots {
  --vx-dot: rgba(10, 10, 10, 0.16);
  --vx-dot-lit: rgba(10, 10, 10, 0.9);
  --vx-plate: #ffffff;
  --vx-gap: 18px;
  --vx-radius: 170px;
  position: relative;
  display: grid;
  place-items: center;
  width: 100%;
  min-height: 100vh;
  overflow: hidden;
  background-image: radial-gradient(circle, var(--vx-dot) 1px, transparent 1.5px);
  background-size: var(--vx-gap) var(--vx-gap);
  background-position: center;
}

/* The same grid, brighter, visible only inside a circle around the pointer. */
.vx-dots::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-image: radial-gradient(circle, var(--vx-dot-lit) 1.5px, transparent 2px);
  background-size: var(--vx-gap) var(--vx-gap);
  background-position: center;
  -webkit-mask-image: radial-gradient(circle var(--vx-radius) at var(--vx-x, 50%) var(--vx-y, 50%), #000 0%, rgba(0, 0, 0, 0.45) 45%, transparent 100%);
  mask-image: radial-gradient(circle var(--vx-radius) at var(--vx-x, 50%) var(--vx-y, 50%), #000 0%, rgba(0, 0, 0, 0.45) 45%, transparent 100%);
  opacity: 0.55;
  transition: opacity 0.4s ease;
}

.vx-dots.is-active::after {
  opacity: 1;
}

.vx-dots__hint {
  position: relative;
  z-index: 1;
  margin: 0;
  padding: 6px 12px;
  border: 1px solid var(--vx-dot);
  border-radius: 999px;
  background: var(--vx-plate);
  color: var(--vx-dot-lit);
  font: 500 12px/1 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

@media (prefers-color-scheme: dark) {
  :where(:root:not(.light)) .vx-dots {
    --vx-dot: rgba(255, 255, 255, 0.14);
    --vx-dot-lit: rgba(255, 255, 255, 0.92);
    --vx-plate: #000000;
  }
}

/* Dark theme by class (shadcn, next-themes). */
:where(.dark) .vx-dots {
  --vx-dot: rgba(255, 255, 255, 0.14);
  --vx-dot-lit: rgba(255, 255, 255, 0.92);
  --vx-plate: #000000;
}

@media (prefers-reduced-motion: reduce) {
  .vx-dots::after {
    transition: none;
  }
}`;

export type DotGridBackgroundProps = {
  /** Content shown above the grid. When empty, the small hint label is shown. */
  children?: React.ReactNode;
  /** Text of the hint label shown when there is no content. Default: "Move the cursor"; empty string hides it. */
  hint?: string;
  /** Extra classes for the field (it fills the screen height by default: min-height 100vh). */
  className?: string;
  /** Inline styles for the field, e.g. { minHeight: 320 } or the CSS variables --vx-gap and --vx-radius. */
  style?: React.CSSProperties;
};

/** A quiet dot grid background; the dots around the cursor light up. Pure CSS masks, no canvas. */
export function DotGridBackground({ children, hint = "Move the cursor", className, style }: DotGridBackgroundProps) {
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const field = ref.current;
    if (!field) return;
    let frame = 0;
    let x = 0;
    let y = 0;

    const apply = () => {
      frame = 0;
      field.style.setProperty("--vx-x", `${x}px`);
      field.style.setProperty("--vx-y", `${y}px`);
    };

    const onMove = (event: PointerEvent) => {
      const rect = field.getBoundingClientRect();
      x = event.clientX - rect.left;
      y = event.clientY - rect.top;
      field.classList.add("is-active");
      if (!frame) frame = requestAnimationFrame(apply);
    };

    const onLeave = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      field.classList.remove("is-active");
      field.style.removeProperty("--vx-x");
      field.style.removeProperty("--vx-y");
    };

    field.addEventListener("pointermove", onMove);
    field.addEventListener("pointerleave", onLeave);
    return () => {
      field.removeEventListener("pointermove", onMove);
      field.removeEventListener("pointerleave", onLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <>
      <style href="dotmira-dot-grid-background" precedence="default">
        {CSS}
      </style>
      <div ref={ref} className={className ? `vx-dots ${className}` : "vx-dots"} style={style}>
        {children ? (
          <div style={{ position: "relative", zIndex: 1 }}>{children}</div>
        ) : hint ? (
          <p className="vx-dots__hint">{hint}</p>
        ) : null}
      </div>
    </>
  );
}

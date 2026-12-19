"use client";
/**
 * Glow Button (Dotmira catalog)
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
const CSS = `.vx-glow {
  --vx-surface: #0a0a0a;
  --vx-text: #fafafa;
  --vx-edge: #0a0a0a;
  --vx-ring: rgba(10, 10, 10, 0.12);
  --vx-halo: rgba(10, 10, 10, 0.45);
  --vx-spot: rgba(255, 255, 255, 0.32);
  position: relative;
  isolation: isolate;
  overflow: hidden;
  padding: 0.95em 2em;
  border: 1px solid var(--vx-edge);
  border-radius: 999px;
  background: var(--vx-surface);
  color: var(--vx-text);
  font: 500 15px/1 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  cursor: pointer;
  box-shadow: 0 0 0 0 var(--vx-ring), 0 0 0 0 var(--vx-halo);
  transition: box-shadow 0.35s ease, transform 0.2s ease;
}

/* Soft light spot that follows the pointer inside the button. */
.vx-glow::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  background: radial-gradient(circle 140px at var(--vx-x, 50%) var(--vx-y, 50%), var(--vx-spot), transparent 70%);
  opacity: 0;
  transition: opacity 0.35s ease;
}

.vx-glow:hover,
.vx-glow:focus-visible {
  box-shadow: 0 0 0 4px var(--vx-ring), 0 12px 44px -10px var(--vx-halo);
}

.vx-glow:hover::before,
.vx-glow:focus-visible::before {
  opacity: 1;
}

.vx-glow:focus-visible {
  outline: 2px solid var(--vx-edge);
  outline-offset: 4px;
}

.vx-glow:active {
  transform: scale(0.98);
}

@media (prefers-color-scheme: dark) {
  :where(:root:not(.light)) .vx-glow {
    --vx-surface: #050505;
    --vx-text: #f5f5f5;
    --vx-edge: rgba(255, 255, 255, 0.45);
    --vx-ring: rgba(255, 255, 255, 0.1);
    --vx-halo: rgba(255, 255, 255, 0.38);
    --vx-spot: rgba(255, 255, 255, 0.2);
  }
}

/* Dark theme by class (shadcn, next-themes). */
:where(.dark) .vx-glow {
  --vx-surface: #050505;
  --vx-text: #f5f5f5;
  --vx-edge: rgba(255, 255, 255, 0.45);
  --vx-ring: rgba(255, 255, 255, 0.1);
  --vx-halo: rgba(255, 255, 255, 0.38);
  --vx-spot: rgba(255, 255, 255, 0.2);
}

@media (prefers-reduced-motion: reduce) {
  .vx-glow,
  .vx-glow::before {
    transition: none;
  }

  .vx-glow:active {
    transform: none;
  }
}`;

export type GlowButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Text or content of the button. Default: "Hover me". */
  children?: React.ReactNode;
};

/** A pill button with a soft halo on hover and a light spot that follows the pointer. */
export function GlowButton({
  children = "Hover me",
  className,
  type = "button",
  onPointerMove,
  onPointerLeave,
  ...rest
}: GlowButtonProps) {
  function handlePointerMove(event: React.PointerEvent<HTMLButtonElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--vx-x", `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty("--vx-y", `${event.clientY - rect.top}px`);
    onPointerMove?.(event);
  }

  function handlePointerLeave(event: React.PointerEvent<HTMLButtonElement>) {
    event.currentTarget.style.removeProperty("--vx-x");
    event.currentTarget.style.removeProperty("--vx-y");
    onPointerLeave?.(event);
  }

  return (
    <>
      <style href="dotmira-glow-button" precedence="default">
        {CSS}
      </style>
      <button
        {...rest}
        type={type}
        className={className ? `vx-glow ${className}` : "vx-glow"}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <span className="vx-glow__label">{children}</span>
      </button>
    </>
  );
}

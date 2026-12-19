"use client";
/**
 * Typewriter Text (Dotmira catalog)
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
const CSS = `.vx-type {
  --vx-ink: #0a0a0a;
  margin: 0;
  padding: 0 16px;
  color: var(--vx-ink);
  font: 500 clamp(20px, 6vw, 36px)/1.3 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  letter-spacing: -0.01em;
  text-align: center;
}

.vx-type__line {
  white-space: pre-wrap;
}

.vx-type__caret {
  display: inline-block;
  width: 0.55ch;
  height: 1.05em;
  margin-inline-start: 2px;
  vertical-align: -0.15em;
  background: var(--vx-ink);
  animation: vx-type-blink 1s steps(1, end) infinite;
}

.vx-type__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}

@keyframes vx-type-blink {
  50% {
    opacity: 0;
  }
}

@media (prefers-color-scheme: dark) {
  :where(:root:not(.light)) .vx-type {
    --vx-ink: #f5f5f5;
  }
}

/* Dark theme by class (shadcn, next-themes). */
:where(.dark) .vx-type {
  --vx-ink: #f5f5f5;
}

@media (prefers-reduced-motion: reduce) {
  .vx-type__caret {
    animation: none;
  }
}`;

const DEFAULT_PHRASES = ["Monochrome by design.", "Type anything.", "Ship it today."];

export type TypewriterTextProps = {
  /** Phrases typed and erased in turn. Default: three short lines. */
  phrases?: string[];
  /** Delay between typed letters, ms (a little random time is added). Default: 70. */
  typeMs?: number;
  /** Delay between erased letters, ms. Default: 35. */
  deleteMs?: number;
  /** How long a typed phrase stays before it is erased, ms. Default: 1400. */
  holdMs?: number;
  /** Pause before the next phrase, ms. Default: 400. */
  gapMs?: number;
  /** Extra classes for the paragraph. */
  className?: string;
};

/**
 * Phrases are typed and erased letter by letter with a blinking caret, in a loop. Screen readers get the full text at
 * once; with reduced motion the first phrase is shown without typing.
 */
export function TypewriterText({
  phrases = DEFAULT_PHRASES,
  typeMs = 70,
  deleteMs = 35,
  holdMs = 1400,
  gapMs = 400,
  className,
}: TypewriterTextProps) {
  const [text, setText] = React.useState("");
  // A stable key, so that a new array with the same phrases does not restart the typing.
  const phrasesKey = JSON.stringify(phrases);

  React.useEffect(() => {
    const list = (JSON.parse(phrasesKey) as unknown[]).map(String);
    if (list.length === 0) {
      setText("");
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setText(list[0]);
      return;
    }

    let index = 0;
    let length = 0;
    let deleting = false;
    let timer: number | undefined;

    const tick = () => {
      const chars = Array.from(list[index]);
      if (!deleting) {
        length += 1;
        setText(chars.slice(0, length).join(""));
        if (length >= chars.length) {
          deleting = true;
          timer = window.setTimeout(tick, holdMs);
        } else {
          timer = window.setTimeout(tick, typeMs + Math.random() * 60);
        }
        return;
      }
      length -= 1;
      setText(chars.slice(0, Math.max(length, 0)).join(""));
      if (length <= 0) {
        length = 0;
        deleting = false;
        index = (index + 1) % list.length;
        timer = window.setTimeout(tick, gapMs);
      } else {
        timer = window.setTimeout(tick, deleteMs);
      }
    };

    tick();
    return () => window.clearTimeout(timer);
  }, [phrasesKey, typeMs, deleteMs, holdMs, gapMs]);

  return (
    <>
      <style href="dotmira-typewriter-text" precedence="default">
        {CSS}
      </style>
      <p className={className ? `vx-type ${className}` : "vx-type"}>
        <span className="vx-type__sr">{phrases.join(" ")}</span>
        <span className="vx-type__line" aria-hidden="true">
          <span className="vx-type__text">{text}</span>
          <span className="vx-type__caret" />
        </span>
      </p>
    </>
  );
}

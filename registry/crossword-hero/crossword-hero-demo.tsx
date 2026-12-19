"use client";
/**
 * Crossword Hero — usage example written by Dotmira (Dotmira catalog)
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

import { CrosswordHero } from "@/components/dotmira/crossword-hero";

/** Usage example: the product name is the key word; each clue is one advantage, and each list is its own grid. */
export default function CrosswordHeroDemo() {
  return (
    <CrosswordHero
      eyebrow="Version 4.0 · now with offline mode"
      heading="Every piece falls into place with {word}"
      subheading="Plans, docs and tasks in one calm workspace."
      keyword="Tilework"
      keywordClue="The workspace where plans, docs and tasks fit together"
      puzzles={[
        [
          { answer: "Offline", clue: "Keeps working on a plane and syncs when you land" },
          { answer: "Template", clue: "Starts every new project from a ready layout" },
          { answer: "Review", clue: "Comments sit right next to the line they are about" },
          { answer: "Roles", clue: "Decide who can view, edit or approve each page" },
          { answer: "Export", clue: "Takes your work out as PDF, Markdown or CSV" },
        ],
        [
          { answer: "Search", clue: "Finds any note, file or task in a blink" },
          { answer: "History", clue: "Rolls any page back to how it looked last week" },
          { answer: "Invite", clue: "Brings a teammate in with a single link" },
          { answer: "Timeline", clue: "Puts every deadline on one scrolling line" },
          { answer: "Owner", clue: "Each task shows who is on it" },
        ],
        [
          { answer: "Widget", clue: "Pins live charts to the top of any page" },
          { answer: "Private", clue: "Keeps drafts visible only to you" },
          { answer: "Alerts", clue: "Pings you only when something needs your eyes" },
          { answer: "Kanban", clue: "Moves cards across columns as work moves" },
          { answer: "Plugins", clue: "Talks to the tools your team already uses" },
        ],
      ]}
      primaryAction={{ label: "Get started", href: "#" }}
      secondaryAction={{ label: "See all features", href: "#" }}
    />
  );
}

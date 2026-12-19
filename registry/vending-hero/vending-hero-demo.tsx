"use client";
/**
 * Vending Machine Hero — usage example written by Dotmira (Dotmira catalog)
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

import { VendingHero } from "@/components/dotmira/vending-hero";

/** Usage example: five features on the spirals behind the glass; the last pack drops into the tray as the main button. */
export default function VendingHeroDemo() {
  return (
    <VendingHero
      eyebrow="Team workspace · All in stock"
      heading="Everything your team needs, one code away"
      subheading="Sync, search, shared spaces and an open API are ready the moment you sign up. Pick a feature to see what it does."
      products={[
        { name: "Live sync", detail: "Every edit reaches every device in under a second." },
        { name: "Smart search", detail: "Find any file, message or task by what it says." },
        { name: "Team spaces", detail: "A room for each project, with its own access." },
        { name: "Audit log", detail: "Every change recorded: who made it and when." },
        { name: "Open API", detail: "Connect your own tools through clear, documented calls." },
      ]}
      primaryAction={{ label: "Get started", href: "#" }}
      secondaryAction={{ label: "See how it works", href: "#" }}
      prize={{ label: "Open your workspace", href: "#" }}
      machineName="Feature bar"
      holdSeconds={3.2}
      autoplay
      interactive
    />
  );
}

"use client";
/**
 * Museum Exhibition Landing Page — usage example written by Dotmira (Dotmira catalog)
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

import MuseumLanding from "@/components/dotmira/museum-landing";

/** Usage example: the whole landing page with its built-in exhibits; name, title, text, actions and colours come through props. */
export default function MuseumLandingDemo() {
  return (
    <MuseumLanding
      productName="Plinthwork"
      headline="Every component, on display."
      tagline="Turn your design system into a gallery the whole team can walk through: live pieces in frames, labels that stay true to the code and a floor plan for every newcomer."
      primaryAction={{ label: "Open your gallery", href: "#" }}
      secondaryAction={{ label: "Take the tour", href: "#" }}
      lightColor="#ffc477"
      accentColor="#c2410c"
      autoplay
    />
  );
}

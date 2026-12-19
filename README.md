# Dotmira UI

43 original animated React components by [Dotmira](https://dotmira.com): hero sections, landing pages,
scroll effects, page transitions, interactive backgrounds and a few small effects. Free and open source under the
MIT license. Install any of them into your project with the shadcn CLI.

Built with React and Tailwind CSS; the scroll effects also use motion. Every component is a single file you own:
read it, change it, ship it.

## About Dotmira

[Dotmira](https://dotmira.com) is a catalog of 23,000+ web effects, animations, UI components and website templates,
gathered in one place, each with a live preview and ready-to-use code. Browsing and live previews are free, and a
free account gets code for a few elements every day. The components in this repository are Dotmira's own work and are
available here to everyone, with no account at all.

## Install

This repository is a shadcn registry. Run the commands in a project that
already uses the shadcn CLI (`npx shadcn@latest init`).

**1. Straight from the registry URL** (nothing to configure):

```bash
npx shadcn@latest add https://artiva636-cell.github.io/dotmira-ui/r/xray-hero.json
```

**2. With the `@dotmira-ui` namespace.** Add the registry to `components.json` once:

```json
{
  "registries": {
    "@dotmira-ui": "https://artiva636-cell.github.io/dotmira-ui/r/{name}.json"
  }
}
```

then install by name:

```bash
npx shadcn@latest add @dotmira-ui/xray-hero
```

When `@dotmira-ui` is listed in the shadcn registry directory, the CLI finds it by itself and this step is not
needed.

Every component also has a ready-made usage example: add `-demo` to the name
(`npx shadcn@latest add @dotmira-ui/xray-hero-demo`). It installs the component and a demo file next to it.

Files go to `components/dotmira/`. Then use the component:

```tsx
import { XRayHero } from "@/components/dotmira/xray-hero";

export default function Page() {
  return <XRayHero />;
}
```

All props are optional and documented at the top of each file.

## Requirements

- React 19 and Tailwind CSS v4 (tested with Next.js 16, App Router).
- Every component is a client component (`"use client"`).
- The scroll effects use the `motion` package; the CLI installs it when needed. Apart from `motion` (and the small
  `cn` helper the shadcn CLI may add), no other packages are used.
- Most components import `cn` from `@/lib/utils`, the helper every shadcn project has; the CLI adds it if it is
  missing.
- Every animation respects `prefers-reduced-motion` and switches to a calm version.

## Components

### Hero sections

| Preview | Component | Install |
| --- | --- | --- |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/crossword-hero-dark.webp"><img src="previews/crossword-hero.webp" alt="Crossword Hero" width="200"></picture> | **Crossword Hero**<br>Hero section with a crossword from a custom word list: clues light up, letters are typed in, and the solved key word flies into the headline. Pointing at the grid pauses it and lights up a word; a click or tap fills it in, letters can be typed too. | `npx shadcn@latest add @dotmira-ui/crossword-hero` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/darkroom-hero-dark.webp"><img src="previews/darkroom-hero.webp" alt="Darkroom Print Hero" width="200"></picture> | **Darkroom Print Hero**<br>Hero section that develops like a photo print under a red darkroom lamp: headline, links and a contact sheet come through, light tones first. Moving or dragging the pointer stirs the tray and speeds developing; a click rocks it. | `npx shadcn@latest add @dotmira-ui/darkroom-hero` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/fridge-poetry-hero-dark.webp"><img src="previews/fridge-poetry-hero.webp" alt="Fridge Poetry Hero" width="200"></picture> | **Fridge Poetry Hero**<br>Hero section whose headline is made of word magnets on a fridge door. Every few seconds the magnets peel off, travel without crossing and snap into another wording of the same message. | `npx shadcn@latest add @dotmira-ui/fridge-poetry-hero` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/mobile-sculpture-hero-dark.webp"><img src="previews/mobile-sculpture-hero.webp" alt="Hanging Mobile Hero" width="200"></picture> | **Hanging Mobile Hero**<br>Hero section with a balanced hanging mobile above the headline: plates with short benefits and the main button turn edge-on and back on thin wires. The pointer blows a breeze, a click or tap pushes a plate, and a plate can be pulled and let go to swing. | `npx shadcn@latest add @dotmira-ui/mobile-sculpture-hero` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/projector-hero-dark.webp"><img src="previews/projector-hero.webp" alt="Overhead Projector Hero" width="200"></picture> | **Overhead Projector Hero**<br>Hero section on an overhead projector: sheets slide onto the glass one by one, the headline, a marker arrow to the button and a highlighted word, then come off and the show repeats. The pen's shadow follows the pointer, sheets can be dragged, a click or tap lays the next one. | `npx shadcn@latest add @dotmira-ui/projector-hero` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/plotter-hero-dark.webp"><img src="previews/plotter-hero.webp" alt="Pen Plotter Hero" width="200"></picture> | **Pen Plotter Hero**<br>Hero section with a pen plotter that letters the headline in single-stroke type, underlines it and adds a small diagram, then feeds the sheet out and takes the next pen. Hovering steers the carriage, a drag draws with the pen down, a click plots a mark. | `npx shadcn@latest add @dotmira-ui/plotter-hero` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/card-stunt-hero-dark.webp"><img src="previews/card-stunt-hero.webp" alt="Stadium Card Stunt Hero" width="200"></picture> | **Stadium Card Stunt Hero**<br>Hero section with a stadium card stunt under the headline: row by row, hundreds of flip cards spell a word, then a figure, then a fan wave, and the show repeats. Moving the pointer makes fans flinch and flip their cards, dragging holds cards up, a click or tap starts a wave. | `npx shadcn@latest add @dotmira-ui/card-stunt-hero` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/trick-shot-hero-dark.webp"><img src="previews/trick-shot-hero.webp" alt="Trick Shot Hero" width="200"></picture> | **Trick Shot Hero**<br>Hero section with a pool table under the headline: lettered balls break from a rack, collide, bounce off the cushions and come to rest in one row that spells a word, the cue ball as its full stop. The cue follows the pointer, a click or tap shoots, dragging back adds power. | `npx shadcn@latest add @dotmira-ui/trick-shot-hero` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/vending-hero-dark.webp"><img src="previews/vending-hero.webp" alt="Vending Machine Hero" width="200"></picture> | **Vending Machine Hero**<br>Hero section with a vending machine beside the headline: feature packs sit on spirals behind the glass. A token drops in, a code is typed, the spiral turns and the pack falls into the tray; the last pack rises as the main button. | `npx shadcn@latest add @dotmira-ui/vending-hero` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/xray-hero-dark.webp"><img src="previews/xray-hero.webp" alt="X-Ray Blueprint Hero" width="200"></picture> | **X-Ray Blueprint Hero**<br>Hero section with a headline, two links and an app window mock. A round lens drifts over it and follows the pointer, showing the same layout as a technical drawing: grid, outlines, element names and sizes in px. | `npx shadcn@latest add @dotmira-ui/xray-hero` |

### Landing pages

| Preview | Component | Install |
| --- | --- | --- |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/modular-synth-landing-dark.webp"><img src="previews/modular-synth-landing.webp" alt="Modular Synth Landing Page" width="200"></picture> | **Modular Synth Landing Page**<br>Landing page template built as a modular synth rack: every section is a module with jacks, patch cables sag between them and carry pulses in time with a step sequencer. The pointer bends the wave on an oscilloscope, knobs turn, a plug pulled out springs back. | `npx shadcn@latest add @dotmira-ui/modular-synth-landing` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/museum-landing-dark.webp"><img src="previews/museum-landing.webp" alt="Museum Exhibition Landing Page" width="200"></picture> | **Museum Exhibition Landing Page**<br>Landing page template as a museum exhibition: features hang as framed exhibits with wall labels, ceiling spotlights sweep the walls and one follows the pointer, a visitor walks the floor plan whose numbers lead to the pieces. Guestbook reviews, ticket desk. | `npx shadcn@latest add @dotmira-ui/museum-landing` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/spreadsheet-landing-dark.webp"><img src="previews/spreadsheet-landing.webp" alt="Spreadsheet Landing Page" width="200"></picture> | **Spreadsheet Landing Page**<br>Landing page template built as a spreadsheet: formula bar, column letters, row numbers, a merged heading cell, a calculator that really recalculates, feature rows with formulas, a comparison table, testimonials as cell notes and sheet tabs for navigation. React and Tailwind, light and dark themes. | `npx shadcn@latest add @dotmira-ui/spreadsheet-landing` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/typewritten-landing-dark.webp"><img src="previews/typewritten-landing.webp" alt="Typewritten Landing Page" width="200"></picture> | **Typewritten Landing Page**<br>Landing page template for a developer tool, laid out as a typed document: monospace text on CSS paper, a terminal that types commands and prints output in a loop, index-card features, a memo, letters and a FAQ. React and Tailwind, light and dark themes. | `npx shadcn@latest add @dotmira-ui/typewritten-landing` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/wayfinding-landing-dark.webp"><img src="previews/wayfinding-landing.webp" alt="Wayfinding Signs Landing Page" width="200"></picture> | **Wayfinding Signs Landing Page**<br>Landing page template in the language of wayfinding signs: halls A–E, a directory board, colored direction lines and reading times. Every arrow points at the real place of its section and turns as the page moves; a live “You are here” map drags the page. | `npx shadcn@latest add @dotmira-ui/wayfinding-landing` |

### Scroll reveals

| Preview | Component | Install |
| --- | --- | --- |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/chess-replay-scroll-dark.webp"><img src="previews/chess-replay-scroll.webp" alt="Chess Replay Scroll" width="200"></picture> | **Chess Replay Scroll**<br>A pinned scroll section replays a chess game: pieces slide between squares, captured ones go to the edge, an arrow shows each idea and a comment appears beside it. Drag across the board to scrub, click for the next move, hover a piece to trace its route; mate reveals a button. | `npx shadcn@latest add @dotmira-ui/chess-replay-scroll` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/crate-dig-scroll-dark.webp"><img src="previews/crate-dig-scroll.webp" alt="Crate Dig Scroll" width="200"></picture> | **Crate Dig Scroll**<br>Cards stand in a wooden crate like records, and scrolling tips the sleeves forward one by one: each turns on its bottom edge, falls onto the pack and bounces, and the next waits with its top edge in view. Pointing lifts a sleeve, dragging flips, a click digs to a record. | `npx shadcn@latest add @dotmira-ui/crate-dig-scroll` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/pencil-ink-scroll-dark.webp"><img src="previews/pencil-ink-scroll.webp" alt="Pencil to Ink Scroll" width="200"></picture> | **Pencil to Ink Scroll**<br>Illustrations pass through three stages of a comic page on scroll: a blue pencil sketch with unsure repeats, ink over the right lines with a broad nib, then flat theme colors and hatched shadows. The pointer inks the lines it crosses, and a click floods a shape with color. | `npx shadcn@latest add @dotmira-ui/pencil-ink-scroll` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/rack-focus-scroll-dark.webp"><img src="previews/rack-focus-scroll.webp" alt="Rack Focus Scroll" width="200"></picture> | **Rack Focus Scroll**<br>Statements stand one behind another like objects on a table, and scrolling racks the focus from card to card: the rest soften by the real circle of confusion, lights behind open into bokeh, a focus ring shows meters, feet and depth of field. Pointing at a card focuses it, dragging turns the ring. | `npx shadcn@latest add @dotmira-ui/rack-focus-scroll` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/slice-scan-scroll-dark.webp"><img src="previews/slice-scan-scroll.webp" alt="Slice Scan Scroll" width="200"></picture> | **Slice Scan Scroll**<br>A pinned scroll section moves a cutting plane through a solid object and draws its true cross-section, layer by layer, with the slices already passed stacked faintly behind it. Moving the pointer tilts the plane and names the material under it, dragging scans, a click goes to the next callout. | `npx shadcn@latest add @dotmira-ui/slice-scan-scroll` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/typecase-scroll-dark.webp"><img src="previews/typecase-scroll.webp" alt="Type Case Scroll" width="200"></picture> | **Type Case Scroll**<br>A pinned scroll section sets a paragraph by hand: each letter flies from its own cell of a type case into the composing stick, the spaces widen until the line is flush, and the line drops into the page. Drag to set or distribute, click for the next word, point at a letter to trace its cell. | `npx shadcn@latest add @dotmira-ui/typecase-scroll` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/word-portal-scroll-dark.webp"><img src="previews/word-portal-scroll.webp" alt="Word Portal Scroll" width="200"></picture> | **Word Portal Scroll**<br>A tall scroll section pins one large word to the screen, then flies into the stem of one of its letters. The letters act as windows onto the next block, which ends up fully shown and clickable. | `npx shadcn@latest add @dotmira-ui/word-portal-scroll` |

### Scroll progress

| Preview | Component | Install |
| --- | --- | --- |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/titration-scroll-dark.webp"><img src="previews/titration-scroll.webp" alt="Titration Scroll" width="200"></picture> | **Titration Scroll**<br>A pinned scroll section with a burette over a flask on a stirrer: scrolling lets drops fall, each one blooms pink and is stirred away, the divisions of the scale reveal the steps, and one drop at the endpoint turns the whole flask. Click for a drop, hold to pour, drag to titrate. | `npx shadcn@latest add @dotmira-ui/titration-scroll` |

### Page transitions

| Preview | Component | Install |
| --- | --- | --- |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/advent-door-dark.webp"><img src="previews/advent-door.webp" alt="Advent Door Transition" width="200"></picture> | **Advent Door Transition**<br>Page transition for React and Tailwind: a click perforates a door around the link, it swings open in 3D with card thickness and a shadow, and the next page grows out of the dark opening behind it. Back closes the door. | `npx shadcn@latest add @dotmira-ui/advent-door` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/directional-blinds-dark.webp"><img src="previews/directional-blinds.webp" alt="Directional Blinds" width="200"></picture> | **Directional Blinds**<br>Page transition for React and Tailwind: vertical slats close over the content in the direction of navigation, the page changes while covered, and the slats open the same way. The next page name can sit on the slats; a hook tells forward from back. | `npx shadcn@latest add @dotmira-ui/directional-blinds` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/gravity-swap-dark.webp"><img src="previews/gravity-swap.webp" alt="Gravity Swap Transition" width="200"></picture> | **Gravity Swap Transition**<br>Page transition for React and Tailwind: the blocks of the old page let go one by one, spin and fall out of the frame, then the new page's blocks drop in, bounce and settle in place. Back flips gravity. | `npx shadcn@latest add @dotmira-ui/gravity-swap` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/pleat-fold-dark.webp"><img src="previews/pleat-fold.webp" alt="Pleat Fold Transition" width="200"></picture> | **Pleat Fold Transition**<br>Page transition for React and Tailwind: a copy of the old page folds like an accordion into shaded 3D pleats up to the top edge, and the new page unfolds from it the same way; going back works from the bottom edge. The page can also be folded by hand with a drag. | `npx shadcn@latest add @dotmira-ui/pleat-fold` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/sitemap-reroot-dark.webp"><img src="previews/sitemap-reroot.webp" alt="Sitemap Reroot Transition" width="200"></picture> | **Sitemap Reroot Transition**<br>Page transition for React and Tailwind: the page folds into its node on a radial site map, the tree turns until the destination sits in the middle, the route between the two pages lights up, then the new page unfolds. Peek under an edge, drag or tap to fold, pick any node. | `npx shadcn@latest add @dotmira-ui/sitemap-reroot` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/skeleton-morph-dark.webp"><img src="previews/skeleton-morph.webp" alt="Skeleton Morph Transition" width="200"></picture> | **Skeleton Morph Transition**<br>Page transition for React and Next.js: the blocks of the old page turn into loading skeletons, the skeletons move and resize into the layout of the new page, extra ones fade, missing ones grow, and the new content appears inside them. Blocks are marked with one attribute. | `npx shadcn@latest add @dotmira-ui/skeleton-morph` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/sliding-puzzle-dark.webp"><img src="previews/sliding-puzzle.webp" alt="Sliding Puzzle Transition" width="200"></picture> | **Sliding Puzzle Transition**<br>Page transition for React and Tailwind: the old page is cut into tiles, one drops out and the rest shuffle with real sliding puzzle moves; then the tiles turn into the new page and slide home with the same moves reversed. A tile can be dragged, and a tap shuffles. | `npx shadcn@latest add @dotmira-ui/sliding-puzzle` |

### Animated backgrounds

| Preview | Component | Install |
| --- | --- | --- |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/dappled-light-dark.webp"><img src="previews/dappled-light.webp" alt="Dappled Light Background" width="200"></picture> | **Dappled Light Background**<br>React background on WebGL: sunlight falls on a wall through leaves, every gap casting a soft ellipse of the sun, while a window frame throws crisp bars. A breeze sways the spots and gusts sweep across. | `npx shadcn@latest add @dotmira-ui/dappled-light` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/halftone-field-dark.webp"><img src="previews/halftone-field.webp" alt="Halftone Light Field" width="200"></picture> | **Halftone Light Field**<br>React background on WebGL in the style of newspaper halftone print: dot sizes follow slowly drifting pools of light, and the pointer or a tap adds a glow. Props set dot size, gap, speed, contrast and screen angle; colors come from the theme, with a CSS fallback. | `npx shadcn@latest add @dotmira-ui/halftone-field` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/sandpile-bloom-dark.webp"><img src="previews/sandpile-bloom.webp" alt="Sandpile Bloom Background" width="200"></picture> | **Sandpile Bloom Background**<br>React background on WebGL that grows lace from the abelian sandpile rule: sand falls on one to three points, a cell with four grains spills to its neighbors, and soft avalanches sweep the grid. Moving the pointer sprinkles sand, dragging draws a trail, a click drops a handful; Canvas 2D fallback. | `npx shadcn@latest add @dotmira-ui/sandpile-bloom` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/soap-film-dark.webp"><img src="previews/soap-film.webp" alt="Soap Film Background" width="200"></picture> | **Soap Film Background**<br>React background on WebGL that shows a soap film draining under gravity: colors come from thin-film interference computed per wavelength, with a black film at the top and swirling bands below. The pointer stirs the film. | `npx shadcn@latest add @dotmira-ui/soap-film` |

### Interactive backgrounds

| Preview | Component | Install |
| --- | --- | --- |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/dot-grid-background-dark.webp"><img src="previews/dot-grid-background.webp" alt="Dot Grid Spotlight" width="200"></picture> | **Dot Grid Spotlight**<br>A quiet dot grid background; the dots around the cursor light up. Pure CSS masks, no canvas. | `npx shadcn@latest add @dotmira-ui/dot-grid-background` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/glass-block-wall-dark.webp"><img src="previews/glass-block-wall.webp" alt="Glass Block Wall Background" width="200"></picture> | **Glass Block Wall Background**<br>React background on WebGL: a wall of glass blocks set in mortar, each a thick lens with a pillow face, a beveled rim and pressed waves of its own, bending soft color shapes drifting behind it. The pointer carries a torch behind the glass, a click drops a color, dragging stirs; CSS fallback. | `npx shadcn@latest add @dotmira-ui/glass-block-wall` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/gyroid-maze-dark.webp"><img src="previews/gyroid-maze.webp" alt="Gyroid Maze Background" width="200"></picture> | **Gyroid Maze Background**<br>React background on WebGL: a flat cut drifts through a gyroid surface, and its section is a living maze of smooth channels that merge and split, lit by a raking light with soft shadows. The pointer bends the cut and opens the channels, dragging moves it deeper, a tap pours ink; Canvas 2D fallback. | `npx shadcn@latest add @dotmira-ui/gyroid-maze` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/pin-art-field-dark.webp"><img src="previews/pin-art-field.webp" alt="Pin Art Field Background" width="200"></picture> | **Pin Art Field Background**<br>React background on WebGL: a pin art board seen at an angle, metal pins with flat heads and long shadows. Hidden shapes and letters press in from behind; the pins slide out at once and sink back one by one, leaving traces. | `npx shadcn@latest add @dotmira-ui/pin-art-field` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/shibori-dye-dark.webp"><img src="previews/shibori-dye.webp" alt="Shibori Dye Background" width="200"></picture> | **Shibori Dye Background**<br>React background on WebGL: cotton is dipped in indigo after shibori binding, and itajime boards, kumo spider circles or arashi pole stripes stay white with feathered edges as the vat line rises. The pointer wets the cloth, a drag paints dye, a tap drops it; Canvas 2D fallback. | `npx shadcn@latest add @dotmira-ui/shibori-dye` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/velvet-nap-dark.webp"><img src="previews/velvet-nap.webp" alt="Velvet Nap Background" width="200"></picture> | **Velvet Nap Background**<br>React background on WebGL where an invisible hand strokes velvet in slow loops: the pile lies down along its path, catching the light or turning dark, then slowly lifts back. Moving the pointer brushes the pile, dragging presses it flat, a tap leaves a swirl; Canvas 2D fallback. | `npx shadcn@latest add @dotmira-ui/velvet-nap` |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/wind-grass-dark.webp"><img src="previews/wind-grass.webp" alt="Wind Through Grass Background" width="200"></picture> | **Wind Through Grass Background**<br>React background on WebGL: a meadow of tall grass seen side-on, thousands of blades swaying as gust fronts run over it and bent blades show their pale side. The pointer parts the grass like a hand and the trail slowly closes, a click sends a gust in a ring, dragging turns the wind; CSS fallback. | `npx shadcn@latest add @dotmira-ui/wind-grass` |

### Buttons

| Preview | Component | Install |
| --- | --- | --- |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/glow-button-dark.webp"><img src="previews/glow-button.webp" alt="Glow Button" width="200"></picture> | **Glow Button**<br>A pill button with a soft halo on hover and a light spot that follows the pointer. | `npx shadcn@latest add @dotmira-ui/glow-button` |

### Text animations

| Preview | Component | Install |
| --- | --- | --- |
| <picture><source media="(prefers-color-scheme: dark)" srcset="previews/typewriter-text-dark.webp"><img src="previews/typewriter-text.webp" alt="Typewriter Text" width="200"></picture> | **Typewriter Text**<br>Phrases are typed and erased letter by letter with a blinking caret. Screen readers get the full text at once. | `npx shadcn@latest add @dotmira-ui/typewriter-text` |

## License

MIT, Copyright (c) 2026 Dotmira. See [LICENSE](LICENSE). Use the components in personal and commercial projects,
change them as you like, and keep the license notice: the comment at the top of each file.

The MIT license covers everything in this repository: the code in `registry/` and `docs/r/` and the preview images
in `previews/`. It does not grant rights to the Dotmira name and logo.

More effects, animations, components and templates: [dotmira.com](https://dotmira.com).

## Maintainers

`registry/` holds the source files and `registry.json` the list of items. The installable registry in `docs/r/` is
built from them with the shadcn CLI and served by GitHub Pages (branch `main`, folder `/docs`):

```bash
npx shadcn@4.24.1 build ./registry.json --output ./docs/r
```

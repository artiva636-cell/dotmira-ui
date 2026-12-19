"use client"
/**
 * Spreadsheet Landing Page (Dotmira catalog)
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

import * as React from "react"

import { cn as cx } from "@/lib/utils"

/* -----------------------------------------------------------------------------------------------
 * Content. Everything the page says lives here: edit these constants to make the template yours.
 * `{product}` is replaced with the product name. Formulas are real: the small evaluator below
 * computes them (numbers, "text", names of other cells, + - * / &, comparisons and the functions
 * SUM, ROUND, IF, COUNTIF, HEADLINE). Feature formulas are examples and are only shown.
 * --------------------------------------------------------------------------------------------- */

const DEFAULT_PRODUCT_NAME = "Tallyroom"
const DEFAULT_HEADLINE = "Plans that add themselves up."
const DEFAULT_TAGLINE =
  "Shared planning sheets for small teams. Budgets, forecasts and hiring plans recalculate as you type, and every number can show where it came from."

/**
 * Function names as the formula bar shows them. Translate the right-hand side to localise the formulas
 * (for example SUM → СУММ, IF → ЕСЛИ); the evaluator keeps working with the names on the left.
 */
const FUNCTION_NAMES: Record<string, string> = {
  SUM: "SUM",
  ROUND: "ROUND",
  IF: "IF",
  COUNTIF: "COUNTIF",
  HEADLINE: "HEADLINE",
  TRACE: "TRACE",
  SCENARIO: "SCENARIO",
  CHECK: "CHECK",
  HISTORY: "HISTORY",
  SHARE: "SHARE",
}

const NAV_LINKS = ["Product", "Templates", "Formulas", "Changelog"]
const FILE_NAME = "team-capacity"

const SHEETS = [
  { key: "overview", label: "Overview" },
  { key: "features", label: "Features" },
  { key: "compare", label: "Compare" },
  { key: "notes", label: "Notes" },
  { key: "questions", label: "Questions" },
  { key: "start", label: "Start" },
] as const
type SheetKey = (typeof SHEETS)[number]["key"]

const HERO = {
  noticeTag: "New",
  notice: "names instead of cell addresses",
  status: "Recalculated just now",
  hint: "Type in the tinted cells. Everything that depends on them recalculates.",
  primaryFormula: '=IF(hours_back>0,"Start a sheet","Add your team")',
  secondaryLabel: "See the formulas",
  quarterLabel: "Quarter",
  totalLabel: "Running total, h",
  chartTitle: "Hours back, running total",
}

/** The calculator of the first sheet: two inputs, one constant, two results. */
const CALC = {
  team: { label: "Team size", value: 12 },
  hours: { label: "Hours saved per person a week", value: 3 },
  weeks: { label: "Working weeks a year", value: 46 },
  hours_back: { label: "Hours back a year", formula: "=ROUND(team*hours*weeks,0)" },
  weeks_back: { label: "Work weeks back", formula: "=ROUND(hours_back/40,1)" },
}

const QUARTERS = [
  { name: "q1", label: "Q1", formula: "=ROUND(hours_back/4,0)" },
  { name: "q2", label: "Q2", formula: "=q1+ROUND(hours_back/4,0)" },
  { name: "q3", label: "Q3", formula: "=q2+ROUND(hours_back/4,0)" },
  { name: "q4", label: "Q4", formula: "=q3+ROUND(hours_back/4,0)" },
] as const

/** What the sheet types by itself, one edit per round; the last edit brings the defaults back. */
const AUTOPLAY_EDITS: { name: "team" | "hours"; text: string }[] = [
  { name: "team", text: "18" },
  { name: "hours", text: "5" },
  { name: "team", text: "7" },
  { name: "hours", text: "3" },
  { name: "team", text: "12" },
]

const FEATURES_HEAD = {
  title: "What the sheet does",
  intro: "Six things a plan needs that a file of numbers does not do on its own.",
  columns: ["Feature", "What it does", "Formula", "Weekly use"],
}
const FEATURES = [
  {
    name: "f_names",
    title: "Names, not addresses",
    body: "Write =SUM(travel) instead of a range of cells. Names follow the data when rows move or a column is inserted.",
    formula: "=SUM(travel)",
    trend: [12, 14, 13, 18, 21, 20, 26, 29],
  },
  {
    name: "f_trace",
    title: "Every number explains itself",
    body: "Select a result and the formula bar walks back through each step to the input someone typed, and who typed it.",
    formula: "=TRACE(hours_back)",
    trend: [8, 9, 12, 11, 15, 17, 16, 22],
  },
  {
    name: "f_scenario",
    title: "Scenarios side by side",
    body: "Copy the plan into a scenario, change one input and compare both versions in the same sheet before anyone decides.",
    formula: '=SCENARIO("lean",team,8)',
    trend: [5, 7, 6, 9, 8, 12, 14, 13],
  },
  {
    name: "f_check",
    title: "Inputs that check themselves",
    body: "An input cell knows what it expects. A wrong value is flagged in the cell, long before it reaches a total.",
    formula: "=CHECK(team>0)",
    trend: [10, 10, 12, 15, 14, 16, 19, 21],
  },
  {
    name: "f_history",
    title: "History for each cell",
    body: "Every change keeps the old value, the time and the author. Roll back one cell instead of the whole file.",
    formula: "=HISTORY(team,3)",
    trend: [4, 6, 5, 7, 9, 8, 11, 12],
  },
  {
    name: "f_share",
    title: "Share as a page",
    body: "Publish any sheet as a read-only page with the formulas shown or hidden. Comments stay attached to their cells.",
    formula: '=SHARE(plan,"read")',
    trend: [6, 5, 8, 9, 12, 11, 15, 18],
  },
]

type Mark = "yes" | "partly" | "no"
const COMPARE = {
  title: "How it compares",
  intro: "A summary table of what changes when a plan moves out of a file. Fold a group with its arrow.",
  capability: "Capability",
  columns: [
    { name: "main", label: "{product}" },
    { name: "file", label: "Shared file" },
    { name: "deck", label: "Slide deck" },
    { name: "wiki", label: "Wiki page" },
  ],
  marks: { yes: "Yes", partly: "Partly", no: "No" } as Record<Mark, string>,
  totalLabel: "Count of Yes",
  groups: [
    {
      title: "Numbers",
      rows: [
        { label: "Recalculates as you type", marks: ["yes", "yes", "no", "no"] as Mark[] },
        { label: "Names instead of cell addresses", marks: ["yes", "partly", "no", "no"] as Mark[] },
      ],
    },
    {
      title: "Trust",
      rows: [
        { label: "Shows where a number came from", marks: ["yes", "partly", "no", "no"] as Mark[] },
        { label: "History for each cell", marks: ["yes", "no", "no", "partly"] as Mark[] },
      ],
    },
    {
      title: "Sharing",
      rows: [
        { label: "Read-only page for others", marks: ["yes", "partly", "yes", "yes"] as Mark[] },
        { label: "Comments on a single value", marks: ["yes", "yes", "no", "partly"] as Mark[] },
      ],
    },
  ],
}

const NOTES_HEAD = {
  title: "Notes from teams",
  intro: "Three teams, one measure each, before and after. The notes in the last column are theirs.",
  columns: ["Team and measure", "Before", "After", "Change", "Note"],
}
const NOTES = [
  {
    team: "Finance, a design studio of 14",
    measure: "Days to close the month",
    before: 5,
    after: 2,
    quote:
      "We stopped mailing files called final-v7. The plan lives in one sheet, and anyone can see why a number changed.",
    name: "Mira Okafor",
    role: "Finance lead",
  },
  {
    team: "Operations, a bakery chain of 40",
    measure: "Hours a week on shift plans",
    before: 6,
    after: 1.5,
    quote: "The inputs check themselves. When a store types a wrong number, the cell says so before payroll ever sees it.",
    name: "Jonas Brandt",
    role: "Operations manager",
  },
  {
    team: "Research, a lab of 9",
    measure: "Meetings per budget review",
    before: 3,
    after: 1,
    quote: "Reviewers click a total and read the formula in plain words. Our budget meetings got shorter and calmer.",
    name: "Leela Narayan",
    role: "Lab administrator",
  },
]

const FAQ_HEAD = { title: "Questions", intro: "Open a row group to read the answer." }
const FAQ = [
  {
    q: "Can I bring my existing spreadsheets?",
    a: "Yes. Import a file and {product} keeps your formulas, then suggests names for the ranges they use. You decide which names to keep.",
  },
  {
    q: "Do people need to learn a new formula language?",
    a: "No. Familiar functions such as SUM, IF and ROUND work as they always have. Names are optional and mix freely with cell addresses.",
  },
  {
    q: "Who can change an input?",
    a: "Each input cell has an owner. Others can propose a value, and the owner accepts it with one click, so totals never change by accident.",
  },
  {
    q: "Does it work offline?",
    a: "Sheets open and recalculate without a connection. Changes sync when you are back online, and conflicts are shown cell by cell.",
  },
  {
    q: "Can I share a plan with someone outside the team?",
    a: "Publish a sheet as a read-only page. You choose whether visitors see the formulas or only the results.",
  },
]

const START = {
  label: "Ready when you are",
  title: "Your next plan can explain itself.",
  body: "Open a blank sheet or start from the capacity plan above. Your inputs, your names, your formulas.",
  primaryFormula: '=IF(team>0,"Open a sheet for "&team&IF(team=1," person"," people"),"Add your team first")',
  secondaryLabel: "Book a walkthrough",
}

const FOOTER_COLUMNS = [
  { title: "Product", links: ["Templates", "Formulas", "Changelog", "Status"] },
  { title: "Company", links: ["About", "Careers", "Contact", "Press kit"] },
  { title: "Legal", links: ["Terms", "Privacy", "Security", "Licences"] },
]
const FOOTER_NOTE = "Names, teams and numbers on this page are fictional."

/* --------------------------------------------------------------------------------------------- */

/** Props of {@link SpreadsheetLanding}. Everything else is edited in the constants at the top of the file. */
export type SpreadsheetLandingProps = {
  /** Product name in the navigation, comparison table, answers and footer. Default: "Tallyroom" (fictional). */
  productName?: string
  /** Heading of the first screen; the formula bar shows it as =HEADLINE("…"). Default: "Plans that add themselves up." */
  headline?: string
  /** One or two sentences under the heading, repeated in the footer. */
  tagline?: string
  /** The active cell walks, types and fills by itself while the first sheet is on screen. Default: true. */
  autoplay?: boolean
  /** Extra classes for the outer element. Default: none. */
  className?: string
}

const fill = (text: string, product: string) => text.replaceAll("{product}", product)

/* ---------- a tiny formula evaluator ---------- */

type Val = number | string | boolean | Val[]

class FormulaError extends Error {}

const TOKEN_SOURCE = String.raw`\s*(?:(\d+(?:\.\d+)?)|"((?:[^"]|"")*)"|([A-Za-z_][A-Za-z0-9_]*)|(<>|>=|<=|[-+*/&(),<>=]))`
type Token = { kind: "num" | "str" | "id" | "op"; text: string }

function tokenize(source: string): Token[] {
  const re = new RegExp(TOKEN_SOURCE, "y")
  const tokens: Token[] = []
  let at = 0
  while (at < source.length && source.slice(at).trim()) {
    re.lastIndex = at
    const m = re.exec(source)
    if (!m) throw new FormulaError("#VALUE!")
    at = re.lastIndex
    if (m[1] !== undefined) tokens.push({ kind: "num", text: m[1] })
    else if (m[2] !== undefined) tokens.push({ kind: "str", text: m[2].replace(/""/g, '"') })
    else if (m[3] !== undefined) tokens.push({ kind: "id", text: m[3] })
    else tokens.push({ kind: "op", text: m[4] })
  }
  return tokens
}

const flat = (v: Val): Val[] => (Array.isArray(v) ? v.flatMap(flat) : [v])
const num = (v: Val): number => {
  if (Array.isArray(v)) return num(v[0] ?? 0)
  if (typeof v === "number") return v
  if (typeof v === "boolean") return v ? 1 : 0
  const n = parseFloat(v)
  if (Number.isNaN(n) && v.trim()) throw new FormulaError("#VALUE!")
  return Number.isNaN(n) ? 0 : n
}
const text = (v: Val): string => (typeof v === "number" ? String(Math.round(v * 1e6) / 1e6) : typeof v === "boolean" ? (v ? "TRUE" : "FALSE") : Array.isArray(v) ? text(v[0] ?? "") : v)
const truthy = (v: Val) => (typeof v === "string" ? v.length > 0 && v.toUpperCase() !== "FALSE" : num(v) !== 0)

function call(name: string, args: Val[]): Val {
  switch (name) {
    case "SUM":
      return flat(args).reduce<number>((s, v) => s + (typeof v === "number" ? v : 0), 0)
    case "ROUND": {
      const f = 10 ** Math.trunc(num(args[1] ?? 0))
      const x = num(args[0] ?? 0)
      return (Math.sign(x) * Math.round(Math.abs(x) * f)) / f
    }
    case "IF":
      return truthy(args[0] ?? false) ? (args[1] ?? true) : (args[2] ?? false)
    case "COUNTIF": {
      const want = text(args[1] ?? "").toLowerCase()
      return flat(args[0] ?? []).filter((v) => text(v).toLowerCase() === want).length
    }
    case "HEADLINE":
      return text(args[0] ?? "")
    default:
      throw new FormulaError("#NAME?")
  }
}

/** Evaluates one formula ("=…"); names are looked up through `lookup`. Throws FormulaError with the error text. */
function evaluate(formula: string, lookup: (name: string) => Val): Val {
  const tokens = tokenize(formula.replace(/^=/, ""))
  let p = 0
  const isOp = (...ops: string[]) => tokens[p]?.kind === "op" && ops.includes(tokens[p].text)
  const expect = (op: string) => {
    if (!isOp(op)) throw new FormulaError("#VALUE!")
    p++
  }
  const compare = (): Val => {
    let a = concat()
    while (isOp("=", "<>", "<", ">", "<=", ">=")) {
      const op = tokens[p++].text
      const b = concat()
      const both = typeof a === "number" && typeof b === "number"
      const x: number | string = both ? (a as number) : text(a).toLowerCase()
      const y: number | string = both ? (b as number) : text(b).toLowerCase()
      a = op === "=" ? x === y : op === "<>" ? x !== y : op === "<" ? x < y : op === ">" ? x > y : op === "<=" ? x <= y : x >= y
    }
    return a
  }
  const concat = (): Val => {
    let a = additive()
    while (isOp("&")) {
      p++
      a = text(a) + text(additive())
    }
    return a
  }
  const additive = (): Val => {
    let a = term()
    while (isOp("+", "-")) {
      const op = tokens[p++].text
      const b = term()
      a = op === "+" ? num(a) + num(b) : num(a) - num(b)
    }
    return a
  }
  const term = (): Val => {
    let a = unary()
    while (isOp("*", "/")) {
      const op = tokens[p++].text
      const b = num(unary())
      if (op === "/" && b === 0) throw new FormulaError("#DIV/0!")
      a = op === "*" ? num(a) * b : num(a) / b
    }
    return a
  }
  const unary = (): Val => {
    if (isOp("-")) {
      p++
      return -num(unary())
    }
    if (isOp("+")) {
      p++
      return num(unary())
    }
    return primary()
  }
  const primary = (): Val => {
    const token = tokens[p++]
    if (!token) throw new FormulaError("#VALUE!")
    if (token.kind === "num") return parseFloat(token.text)
    if (token.kind === "str") return token.text
    if (token.kind === "op") {
      if (token.text !== "(") throw new FormulaError("#VALUE!")
      const inner = compare()
      expect(")")
      return inner
    }
    if (isOp("(")) {
      p++
      const args: Val[] = []
      if (!isOp(")")) {
        args.push(compare())
        while (isOp(",")) {
          p++
          args.push(compare())
        }
      }
      expect(")")
      return call(token.text.toUpperCase(), args)
    }
    if (/^(true|false)$/i.test(token.text)) return token.text.toUpperCase() === "TRUE"
    return lookup(token.text)
  }
  const result = compare()
  if (p < tokens.length) throw new FormulaError("#VALUE!")
  return result
}

type CellDef = { formula?: string; value?: Val }

/** Recalculates every named cell; a formula that fails shows its error text, as a spreadsheet does. */
function recalc(defs: Record<string, CellDef>): Record<string, Val> {
  const out: Record<string, Val> = {}
  const busy = new Set<string>()
  const get = (name: string): Val => {
    if (name in out) return out[name]
    const def = defs[name]
    if (!def) throw new FormulaError("#NAME?")
    if (busy.has(name)) throw new FormulaError("#REF!")
    busy.add(name)
    try {
      out[name] = def.formula ? evaluate(def.formula, get) : (def.value ?? "")
    } finally {
      busy.delete(name)
    }
    return out[name]
  }
  for (const name of Object.keys(defs)) {
    try {
      get(name)
    } catch (error) {
      out[name] = error instanceof FormulaError ? error.message : "#VALUE!"
    }
  }
  return out
}

const NUMBER = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 })
/** Cell text of a value: grouped numbers, a real minus sign, TRUE/FALSE. */
function shown(v: Val | undefined): string {
  if (v === undefined) return ""
  if (Array.isArray(v)) return v.map(shown).join(", ")
  if (typeof v === "number") return Number.isFinite(v) ? NUMBER.format(v).replace(/^-/, "−") : "#NUM!"
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE"
  return v.replace(/^-(?=\d)/, "−")
}
/** Formula as the formula bar shows it, with the function names of FUNCTION_NAMES. */
const showFormula = (formula: string) => formula.replace(/\b([A-Z][A-Z0-9]*)(?=\()/g, (m) => FUNCTION_NAMES[m] ?? m)
const quote = (s: string) => `"${s.replace(/"/g, '""')}"`

/* ---------- motion and layout preferences ---------- */

const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect

function useMedia(query: string) {
  const [matches, setMatches] = React.useState(false)
  React.useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return
    const mq = window.matchMedia(query)
    const sync = () => setMatches(mq.matches)
    sync()
    mq.addEventListener?.("change", sync)
    return () => mq.removeEventListener?.("change", sync)
  }, [query])
  return matches
}

/* ---------- the shared sheet state ---------- */

type Place = readonly [row: number, col: number, rowSpan?: number, colSpan?: number]
type Places = { m: Place | null; d: Place | null }
type Info = { label: string; formula?: string; value: Val }

type SheetState = {
  active: string | null
  range: string[] | null
  draft: { name: string; text: string } | null
  flashes: Record<string, number>
  reduced: boolean
  desktop: boolean
  select: (name: string, user: boolean) => void
  pulse: (names: string[]) => void
  register: (name: string, sheet: SheetKey) => (el: HTMLElement | null) => void
  cells: React.MutableRefObject<Map<string, { el: HTMLElement; sheet: SheetKey }>>
  places: React.MutableRefObject<Map<string, Places>>
}

const SheetContext = React.createContext<SheetState | null>(null)
function useSheet() {
  const ctx = React.useContext(SheetContext)
  if (!ctx) throw new Error("SpreadsheetLanding parts must be rendered inside SpreadsheetLanding")
  return ctx
}

/* ---------- cursor geometry: offsets (not client rects), so a CSS zoom on the page cannot skew it ---------- */

type Box = { x: number; y: number; w: number; h: number }

function boxWithin(el: HTMLElement, root: HTMLElement): Box | null {
  let x = 0
  let y = 0
  let node: HTMLElement | null = el
  while (node && node !== root) {
    x += node.offsetLeft
    y += node.offsetTop
    node = node.offsetParent as HTMLElement | null
  }
  if (node !== root || !el.offsetWidth) return null
  return { x, y, w: el.offsetWidth, h: el.offsetHeight }
}

function union(boxes: (Box | null)[]): Box | null {
  const list = boxes.filter((b): b is Box => !!b)
  if (!list.length) return null
  const x = Math.min(...list.map((b) => b.x))
  const y = Math.min(...list.map((b) => b.y))
  return { x, y, w: Math.max(...list.map((b) => b.x + b.w)) - x, h: Math.max(...list.map((b) => b.y + b.h)) - y }
}

const sameBox = (a: Box | null, b: Box | null) =>
  a === b || (!!a && !!b && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h)

/** Where the active cell and the selected range of this sheet are, relative to `wrapRef` (position: relative). */
function useCursorGeometry(wrapRef: React.RefObject<HTMLElement | null>, sheet: SheetKey, localRange: string[] | null) {
  const { active, range, cells } = useSheet()
  const [tick, setTick] = React.useState(0)
  const [geo, setGeo] = React.useState<{ cursor: Box | null; range: Box | null }>({ cursor: null, range: null })

  React.useEffect(() => {
    const el = wrapRef.current
    if (!el || typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(() => setTick((t) => t + 1))
    ro.observe(el)
    return () => ro.disconnect()
  }, [wrapRef])

  useIsomorphicLayoutEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return
    const mine = (name: string) => cells.current.get(name)?.sheet === sheet
    const boxOf = (name: string) => {
      const entry = cells.current.get(name)
      return entry ? boxWithin(entry.el, wrap) : null
    }
    const cursor = active && mine(active) ? boxOf(active) : null
    const names = range && range.length && mine(range[0]) ? range : localRange
    const selected = names ? union(names.map(boxOf)) : null
    setGeo((prev) => (sameBox(prev.cursor, cursor) && sameBox(prev.range, selected) ? prev : { cursor, range: selected }))
  }, [active, range, localRange, tick, sheet, cells, wrapRef])

  return geo
}

/** The active-cell frame with its fill handle, and the dashed range of a fill. Decorative: focus and text carry the meaning. */
function Cursor({ cursor, range }: { cursor: Box | null; range: Box | null }) {
  const { reduced, draft } = useSheet()
  // a frame that appears in this sheet is drawn in place; it glides only from cell to cell
  const appear = React.useRef(0)
  const was = React.useRef(false)
  if (!!cursor !== was.current) {
    if (cursor) appear.current += 1
    was.current = !!cursor
  }
  const glide = reduced ? "" : "transition-[transform,width,height] duration-300 ease-[cubic-bezier(.2,.8,.2,1)]"
  return (
    <>
      {range ? (
        <div
          aria-hidden="true"
          className={cx("pointer-events-none absolute top-0 left-0 z-[3] border-2 border-dashed border-primary/70 bg-primary/[0.07]", glide)}
          style={{ transform: `translate(${range.x - 1}px,${range.y - 1}px)`, width: range.w + 2, height: range.h + 2 }}
        />
      ) : null}
      {cursor ? (
        <div
          key={appear.current}
          aria-hidden="true"
          className={cx("pointer-events-none absolute top-0 left-0 z-[4] border-primary", draft ? "border-[3px]" : "border-2", glide)}
          style={{ transform: `translate(${cursor.x - 1}px,${cursor.y - 1}px)`, width: cursor.w + 2, height: cursor.h + 2 }}
        >
          <span className="absolute -right-[5px] -bottom-[5px] size-2 bg-primary ring-2 ring-background" />
        </div>
      ) : null}
    </>
  )
}

/** A short highlight when a cell's value changes (or a fill passes over it). */
function Flash({ name }: { name: string }) {
  const { flashes, reduced } = useSheet()
  const n = flashes[name] ?? 0
  if (!n || reduced) return null
  return <span key={n} aria-hidden="true" className="sl-flash pointer-events-none absolute inset-0 text-primary" />
}

/* ---------- a sheet section: gutter, gridlines, merged cells, all placed for phone (4 columns) and desktop (8) ---------- */

type GridCell = {
  key: string
  m: Place | null
  d: Place | null
  /** a named cell: clicking or focusing it shows its formula in the formula bar */
  name?: string
  /** drawn over the gridlines (a chart object), not instead of them */
  overlay?: boolean
  decorative?: boolean
  /** alignment and padding of the cell; default: centred vertically, small padding */
  layout?: string
  /** background of the cell; default: the page background (it hides the gridlines under a merged cell) */
  bg?: string
  children?: React.ReactNode
  /** extra classes, applied last */
  className?: string
}

const span = (p: Place) => ({ row: `${p[0]} / span ${p[2] ?? 1}`, col: `${p[1] + 1} / span ${p[3] ?? 1}` })

function blanksFor(cells: GridCell[], layout: "m" | "d", rows: number, cols: number) {
  const taken = new Set<string>()
  for (const cell of cells) {
    const p = cell[layout]
    if (!p || cell.overlay) continue
    for (let r = p[0]; r < p[0] + (p[2] ?? 1); r++) for (let c = p[1]; c < p[1] + (p[3] ?? 1); c++) taken.add(`${r}:${c}`)
  }
  const out: [number, number][] = []
  for (let r = 1; r <= rows; r++) for (let c = 1; c <= cols; c++) if (!taken.has(`${r}:${c}`)) out.push([r, c])
  return out
}

const CELL_LAYOUT = "items-center px-2.5 py-1.5 lg:px-3"
const padded = (py: string) => `items-center px-2.5 lg:px-3 ${py}`
const GRID_COLUMNS =
  "grid-cols-[var(--sl-gutter)_repeat(4,minmax(0,1fr))] lg:grid-cols-[var(--sl-gutter)_repeat(8,minmax(0,1fr))]"
const GUTTER = "items-center justify-center font-mono text-[0.68rem] tabular-nums select-none"
/** header cell colours: plain, or lit when the active cell is in its row or column */
/** 1, 2, … n — the numbers down the left edge of a sheet. */
function gutterNumbers(n: number) {
  const out: number[] = []
  for (let k = 1; k <= n; k++) out.push(k)
  return out
}

const headerTone = (on: boolean) => (on ? "bg-primary/15 font-semibold text-primary" : "bg-muted text-muted-foreground")

function Grid({
  sheet,
  rows,
  cells,
  sweep,
  flush = false,
}: {
  sheet: SheetKey
  rows: { m: number; d: number }
  cells: GridCell[]
  /** no bottom border: the next block (a table) continues the sheet */
  flush?: boolean
  /** named cells a fill handle sweeps over when the section comes into view */
  sweep?: string[]
}) {
  const ctx = useSheet()
  const wrapRef = React.useRef<HTMLDivElement>(null)
  const [localRange, setLocalRange] = React.useState<string[] | null>(null)
  const { cursor, range } = useCursorGeometry(wrapRef, sheet, localRange)

  for (const cell of cells) if (cell.name) ctx.places.current.set(cell.name, { m: cell.m, d: cell.d })

  const layoutKey = cells.map((c) => `${c.m}|${c.d}|${c.overlay ? 1 : 0}`).join(";")
  const blanks = React.useMemo(
    () => ({ m: blanksFor(cells, "m", rows.m, 4), d: blanksFor(cells, "d", rows.d, 8) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [layoutKey, rows.m, rows.d],
  )

  const activeCell = ctx.active ? cells.find((c) => c.name === ctx.active) : undefined
  const activePlace = activeCell ? (ctx.desktop ? activeCell.d : activeCell.m) : null
  const rowOn = (r: number) => !!activePlace && r >= activePlace[0] && r < activePlace[0] + (activePlace[2] ?? 1)

  // The fill handle sweeps once each time the section comes into view (at most every 12 s)
  const sweepKey = sweep?.join(",") ?? ""
  const pulse = ctx.pulse
  React.useEffect(() => {
    const el = wrapRef.current
    const names = sweepKey ? sweepKey.split(",") : []
    if (!el || !names.length || ctx.reduced || typeof IntersectionObserver === "undefined") return
    let timers: number[] = []
    let last = -Infinity
    const stop = () => {
      timers.forEach((t) => window.clearTimeout(t))
      timers = []
    }
    const run = () => {
      stop()
      names.forEach((_, i) => {
        timers.push(
          window.setTimeout(() => {
            setLocalRange(names.slice(0, i + 1))
            pulse([names[i]])
          }, 250 + i * 170),
        )
      })
      timers.push(window.setTimeout(() => setLocalRange(null), 250 + names.length * 170 + 900))
    }
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1]
        if (entry.isIntersecting && !document.hidden && performance.now() - last > 12000) {
          last = performance.now()
          run()
        } else if (!entry.isIntersecting) {
          stop()
          setLocalRange(null)
        }
      },
      { rootMargin: "0px 0px -30% 0px" },
    )
    io.observe(el)
    return () => {
      stop()
      io.disconnect()
    }
  }, [sweepKey, ctx.reduced, pulse])

  return (
    <div ref={wrapRef} className={cx("relative grid auto-rows-[minmax(2.5rem,auto)] gap-px bg-border", !flush && "border-b border-border", GRID_COLUMNS)}>
      {gutterNumbers(Math.max(rows.m, rows.d)).map((row) => {
        // the row number column: phone rows past rows.m and desktop rows past rows.d are not drawn
        const visibility = row > rows.m ? "hidden lg:flex" : row > rows.d ? "flex lg:hidden" : "flex"
        return (
          <div key={`g${row}`} aria-hidden="true" style={{ gridColumn: 1, gridRow: row }} className={`${visibility} ${GUTTER} ${headerTone(rowOn(row))}`}>
            {row}
          </div>
        )
      })}
      {blanks.m.map(([r, c]) => (
        <div key={`m${r}:${c}`} aria-hidden="true" style={{ gridRow: r, gridColumn: c + 1 }} className="bg-background lg:hidden" />
      ))}
      {blanks.d.map(([r, c]) => (
        <div key={`d${r}:${c}`} aria-hidden="true" style={{ gridRow: r, gridColumn: c + 1 }} className="hidden bg-background lg:block" />
      ))}
      {cells.map((cell) => {
        const m = cell.m ? span(cell.m) : null
        const d = cell.d ? span(cell.d) : null
        const vars = { "--sl-rm": m?.row, "--sl-cm": m?.col, "--sl-rd": d?.row, "--sl-cd": d?.col } as React.CSSProperties
        const name = cell.name
        return (
          <div
            key={cell.key}
            ref={name ? ctx.register(name, sheet) : undefined}
            aria-hidden={cell.decorative || undefined}
            onClick={name ? () => ctx.select(name, true) : undefined}
            onFocus={name ? () => ctx.select(name, true) : undefined}
            style={vars}
            className={cx(
              "relative min-w-0",
              cell.layout ?? CELL_LAYOUT,
              m ? "flex [grid-column:var(--sl-cm)] [grid-row:var(--sl-rm)]" : "hidden",
              d ? "lg:flex lg:[grid-column:var(--sl-cd)] lg:[grid-row:var(--sl-rd)]" : "lg:hidden",
              cell.overlay ? "z-[1]" : (cell.bg ?? "bg-background"),
              name && "cursor-cell",
              cell.className,
            )}
          >
            {cell.children}
            {name ? <Flash name={name} /> : null}
          </div>
        )
      })}
      <Cursor cursor={cursor} range={range} />
    </div>
  )
}

/* ---------- small pieces ---------- */

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
const cellButton = "h-full w-full min-w-0 cursor-cell bg-transparent focus-visible:outline-none"
const primaryButton = cx(
  "min-h-10 items-center justify-center gap-2 rounded-[3px] bg-primary px-4 text-sm font-semibold text-primary-foreground transition-[filter,transform] hover:brightness-110 active:translate-y-px",
  focusRing,
)
const sectionTitle = "text-2xl leading-tight font-semibold tracking-tight text-balance sm:text-3xl lg:text-4xl"
const smallCaps = "text-[0.68rem] font-medium tracking-[0.14em] text-muted-foreground uppercase"

function SheetDivider({ index, label }: { index: number; label: string }) {
  return (
    <div aria-hidden="true" className="flex h-8 items-center gap-3 border-b border-border bg-muted/60 px-3 font-mono text-[0.68rem] text-muted-foreground">
      <span className="tracking-[0.14em] uppercase">
        Sheet {index + 1} of {SHEETS.length}
      </span>
      <span className="h-px flex-1 border-t border-dashed border-border" />
      <b className="font-sans text-foreground">{label}</b>
    </div>
  )
}

function Sparkline({ data, draw }: { data: number[]; draw: number }) {
  const max = Math.max(...data)
  const min = Math.min(...data)
  const points = data.map((v, i) => `${((i / (data.length - 1)) * 100).toFixed(1)},${(27 - ((v - min) / (max - min || 1)) * 23).toFixed(1)}`).join(" ")
  return (
    <svg aria-hidden="true" viewBox="0 0 100 30" preserveAspectRatio="none" className="h-7 w-full text-primary">
      <polyline points={`0,30 ${points} 100,30`} fill="currentColor" fillOpacity={0.12} stroke="none" />
      <g key={draw} className={draw ? "sl-draw" : undefined}>
        <polyline points={points} fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </g>
    </svg>
  )
}

/** A round upper bound for the chart axis: 1, 2, 2.5 or 5 times a power of ten. */
function niceMax(v: number) {
  const step = 10 ** Math.floor(Math.log10(Math.max(v, 1)))
  return ([1, 2, 2.5, 5, 10].map((k) => k * step).find((k) => k >= v) ?? 10 * step) || 1
}

/** Corner squares of an inserted chart object, as in a spreadsheet when the chart is selected. */
const HANDLE_SPOTS = ["-top-1 -left-1", "-top-1 -right-1", "-bottom-1 -left-1", "-right-1 -bottom-1"]
/** Dashed gridlines across the plot area: the axis maximum, two thirds, one third and zero. */
const GRIDLINES = ["top", "upper", "lower", "base"]

function Chart({ values, labels, title }: { values: number[]; labels: string[]; title: string }) {
  const top = niceMax(Math.max(...values, 1))
  const captionId = React.useId()
  const readout = labels.map((label, k) => label + " " + shown(values[k])).join(", ")
  const columns = values.map((value, k) => ({
    label: labels[k],
    value,
    height: Math.max(0, Math.min(100, (value / top) * 100)),
    // later quarters are drawn stronger, so the growth reads at a glance
    strength: 0.5 + (0.5 * (k + 1)) / values.length,
  }))
  return (
    <figure
      aria-labelledby={captionId}
      className="relative m-0 flex h-48 w-full flex-col rounded-[3px] border border-border bg-card p-3 text-card-foreground shadow-[0_10px_30px_-18px_rgb(0_0_0/0.35)] lg:h-full lg:p-4"
    >
      {HANDLE_SPOTS.map((spot) => (
        <i key={spot} aria-hidden="true" className={`absolute ${spot} size-2 border border-primary bg-background`} />
      ))}
      <figcaption id={captionId} className="flex items-baseline justify-between gap-3 text-xs">
        <strong className="font-semibold">{title}</strong>
        <em aria-hidden="true" className="font-mono text-muted-foreground not-italic [font-variant-numeric:tabular-nums]">
          max {shown(top)} h
        </em>
        <span className="sr-only">{readout}</span>
      </figcaption>
      <div aria-hidden="true" className="relative mt-3 flex min-h-0 flex-1 items-stretch gap-2 pt-4 lg:gap-3">
        <div className="pointer-events-none absolute inset-x-0 top-4 bottom-0 flex flex-col justify-between">
          {GRIDLINES.map((line) => (
            <hr key={line} className="m-0 border-0 border-t border-dashed border-border" />
          ))}
        </div>
        {columns.map((col) => (
          <div key={col.label} className="relative flex-1">
            <small
              style={{ bottom: `calc(${col.height}% + 0.25rem)` }}
              className="absolute inset-x-0 text-center font-mono text-[0.65rem] text-muted-foreground [font-variant-numeric:tabular-nums] transition-[bottom] duration-500 ease-out motion-reduce:transition-none"
            >
              {shown(col.value)}
            </small>
            <b
              style={{ height: `${col.height}%`, opacity: col.strength }}
              className="absolute inset-x-0 bottom-0 rounded-t-sm bg-primary transition-[height] duration-500 ease-out motion-reduce:transition-none"
            />
          </div>
        ))}
      </div>
      <p aria-hidden="true" className="m-0 mt-1.5 flex gap-2 border-t border-border pt-1 lg:gap-3">
        {columns.map((col) => (
          <small key={col.label} className="flex-1 text-center font-mono text-[0.65rem] text-muted-foreground">
            {col.label}
          </small>
        ))}
      </p>
    </figure>
  )
}

/* ---------- sheets ---------- */

type Computed = Record<string, Val>

function OverviewSheet({
  values,
  q,
  texts,
  onText,
  headline,
  tagline,
  featuresHref,
  onJump,
}: {
  values: Computed
  q: number[]
  texts: Record<"team" | "hours", string>
  onText: (name: "team" | "hours", value: string) => void
  headline: string
  tagline: string
  featuresHref: string
  onJump: (key: SheetKey) => (e: React.MouseEvent) => void
}) {
  const { draft } = useSheet()
  const uid = React.useId()
  const labelId = (name: string) => `${uid}-${name}`
  const hintId = `${uid}-hint`

  const label = (name: keyof typeof CALC, m: Place, d: Place): GridCell => ({
    key: `l-${name}`,
    m,
    d,
    children: (
      <span id={labelId(name)} className="text-[0.72rem] leading-tight text-muted-foreground lg:text-xs">
        {CALC[name].label}
      </span>
    ),
  })
  const input = (name: "team" | "hours", m: Place, d: Place): GridCell => {
    const editing = draft?.name === name
    return {
      key: `v-${name}`,
      m,
      d,
      name,
      className: "justify-end",
      bg: "bg-primary/[0.07]",
      children: (
        <>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={name === "team" ? 4 : 3}
            autoComplete="off"
            aria-labelledby={labelId(name)}
            aria-describedby={hintId}
            value={texts[name]}
            onChange={(e) => onText(name, e.target.value.replace(/\D+/g, "").slice(0, name === "team" ? 4 : 3))}
            onFocus={(e) => e.currentTarget.select()}
            className={cx(
              "w-full min-w-0 cursor-cell bg-transparent text-right font-mono text-lg tabular-nums outline-none lg:text-xl",
              editing && "opacity-0",
            )}
          />
          {editing ? (
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-end px-2.5 font-mono text-lg tabular-nums lg:px-3 lg:text-xl">
              {draft.text}
              <span className="sl-caret" />
            </span>
          ) : null}
        </>
      ),
    }
  }
  const output = (name: string, labelText: string, formula: string, m: Place, d: Place, strong = false): GridCell => ({
    key: `v-${name}`,
    m,
    d,
    name,
    className: "justify-end",
    children: (
      <button
        type="button"
        aria-label={`${labelText}: ${shown(values[name])}. Formula ${showFormula(formula)}`}
        className={cx(cellButton, "text-right font-mono tabular-nums", strong ? "text-lg font-semibold lg:text-xl" : "text-base lg:text-lg")}
      >
        {shown(values[name])}
      </button>
    ),
  })

  const cells: GridCell[] = [
    {
      key: "notice",
      m: [1, 1, 1, 4],
      d: [1, 1, 1, 4],
      children: (
        <p className="flex min-w-0 items-center gap-2 text-xs">
          <span className="shrink-0 rounded-[2px] bg-primary px-1.5 py-0.5 font-mono text-[0.62rem] font-semibold tracking-wider text-primary-foreground uppercase">
            {HERO.noticeTag}
          </span>
          <span className="truncate text-muted-foreground">{HERO.notice}</span>
        </p>
      ),
    },
    {
      key: "status",
      m: null,
      d: [1, 7, 1, 2],
      decorative: true,
      className: "justify-end",
      children: (
        <span className="flex items-center gap-2 text-[0.7rem] text-muted-foreground">
          <span className="size-1.5 rounded-full bg-primary" />
          {HERO.status}
        </span>
      ),
    },
    {
      key: "headline",
      m: [2, 1, 1, 4],
      d: [2, 1, 2, 5],
      name: "headline",
      layout: padded("py-4 lg:py-5"),
      children: (
        <h1 className="text-[2.15rem] leading-[1.04] font-semibold tracking-tight text-balance sm:text-5xl lg:text-[3.3rem] xl:text-6xl">{headline}</h1>
      ),
    },
    {
      key: "tagline",
      m: [3, 1, 1, 4],
      d: [4, 1, 1, 5],
      name: "tagline",
      layout: padded("py-3"),
      children: <p className="max-w-[40rem] text-base leading-relaxed text-muted-foreground lg:text-lg">{tagline}</p>,
    },
    {
      key: "cta",
      m: [4, 1, 1, 2],
      d: [5, 1, 1, 2],
      name: "cta",
      layout: "items-stretch p-1.5",
      children: (
        <a href="#" className={cx(primaryButton, "flex h-full w-full")}>
          {shown(values.cta)}
          <span aria-hidden="true" className="font-mono text-xs opacity-80">
            ↵
          </span>
        </a>
      ),
    },
    {
      key: "secondary",
      m: [4, 3, 1, 2],
      d: [5, 3, 1, 2],
      children: (
        <a href={featuresHref} onClick={onJump("features")} className={cx("inline-flex min-h-10 items-center gap-2 rounded-[3px] text-sm font-medium underline-offset-4 hover:underline", focusRing)}>
          {HERO.secondaryLabel}
          <span aria-hidden="true">→</span>
        </a>
      ),
    },
    {
      key: "hint",
      m: [5, 1, 1, 4],
      d: [6, 1, 1, 5],
      children: (
        <p id={hintId} className="flex items-center gap-2 text-xs text-muted-foreground">
          <span aria-hidden="true" className="inline-block size-3 shrink-0 border border-primary/50 bg-primary/[0.12]" />
          {HERO.hint}
        </p>
      ),
    },
    label("team", [6, 1, 1, 2], [7, 1]),
    input("team", [6, 3, 1, 2], [8, 1]),
    label("hours", [7, 1, 1, 2], [7, 2]),
    input("hours", [7, 3, 1, 2], [8, 2]),
    label("weeks", [8, 1, 1, 2], [7, 3]),
    {
      key: "v-weeks",
      m: [8, 3, 1, 2],
      d: [8, 3],
      name: "weeks",
      className: "justify-end font-mono text-lg tabular-nums lg:text-xl",
      children: shown(values.weeks),
    },
    label("hours_back", [9, 1, 1, 2], [7, 4]),
    output("hours_back", CALC.hours_back.label, CALC.hours_back.formula, [9, 3, 1, 2], [8, 4], true),
    label("weeks_back", [10, 1, 1, 2], [7, 5]),
    output("weeks_back", CALC.weeks_back.label, CALC.weeks_back.formula, [10, 3, 1, 2], [8, 5]),
    {
      key: "q-head",
      m: null,
      d: [9, 1],
      bg: "bg-muted/40",
      children: <span className={smallCaps}>{HERO.quarterLabel}</span>,
    },
    {
      key: "q-total",
      m: null,
      d: [10, 1],
      children: <span className="text-[0.72rem] leading-tight text-muted-foreground lg:text-xs">{HERO.totalLabel}</span>,
    },
    ...QUARTERS.flatMap((quarter, i): GridCell[] => [
      {
        key: `qh-${quarter.name}`,
        m: [11, i + 1],
        d: [9, i + 2],
        className: "justify-end",
        bg: "bg-muted/40",
        children: <span className={smallCaps}>{quarter.label}</span>,
      },
      {
        key: `qv-${quarter.name}`,
        m: [12, i + 1],
        d: [10, i + 2],
        name: quarter.name,
        className: "justify-end",
        children: (
          <button
            type="button"
            aria-label={`${HERO.totalLabel}, ${quarter.label}: ${shown(q[i])}. Formula ${showFormula(quarter.formula)}`}
            className={cx(cellButton, "text-right font-mono text-sm tabular-nums lg:text-base")}
          >
            {shown(q[i])}
          </button>
        ),
      },
    ]),
    {
      key: "chart",
      m: [13, 1, 1, 4],
      d: [2, 6, 9, 3],
      overlay: true,
      layout: "items-stretch p-2 lg:py-3 lg:pr-3 lg:pl-4",
      children: <Chart values={q} labels={QUARTERS.map((x) => x.label)} title={HERO.chartTitle} />,
    },
  ]

  return <Grid sheet="overview" rows={{ m: 14, d: 11 }} cells={cells} />
}

function headCells(title: string, intro: string, titleId: string, wide = 6): GridCell[] {
  return [
    {
      key: "title",
      m: [1, 1, 1, 4],
      d: [1, 1, 1, wide],
      layout: padded("py-4 lg:py-5"),
      children: (
        <h2 id={titleId} className={sectionTitle}>
          {title}
        </h2>
      ),
    },
    {
      key: "intro",
      m: [2, 1, 1, 4],
      d: [2, 1, 1, wide],
      layout: padded("py-2.5"),
      children: <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground lg:text-base">{intro}</p>,
    },
  ]
}

function FeaturesSheet({ titleId }: { titleId: string }) {
  const { flashes } = useSheet()
  const header = (key: string, label: string, d: Place, extra?: string): GridCell => ({
    key,
    m: null,
    d,
    className: extra,
    bg: "bg-muted/40",
    children: <span className={smallCaps}>{label}</span>,
  })
  const cells: GridCell[] = [
    ...headCells(FEATURES_HEAD.title, FEATURES_HEAD.intro, titleId),
    header("h-name", FEATURES_HEAD.columns[0], [3, 1, 1, 2]),
    header("h-body", FEATURES_HEAD.columns[1], [3, 3, 1, 3]),
    header("h-formula", FEATURES_HEAD.columns[2], [3, 6, 1, 2]),
    header("h-trend", FEATURES_HEAD.columns[3], [3, 8], "justify-end"),
    ...FEATURES.flatMap((f, i): GridCell[] => [
      {
        key: `${f.name}-title`,
        m: [3 + 3 * i, 1, 1, 4],
        d: [4 + i, 1, 1, 2],
        layout: padded("py-2.5"),
        children: <h3 className="text-sm leading-snug font-semibold lg:text-[0.95rem]">{f.title}</h3>,
      },
      {
        key: `${f.name}-body`,
        m: [4 + 3 * i, 1, 1, 4],
        d: [4 + i, 3, 1, 3],
        layout: padded("py-2.5"),
        children: <p className="text-sm leading-relaxed text-muted-foreground">{f.body}</p>,
      },
      {
        key: `${f.name}-formula`,
        m: [5 + 3 * i, 1, 1, 3],
        d: [4 + i, 6, 1, 2],
        name: f.name,
        children: (
          <button
            type="button"
            aria-label={`${f.title}. Example formula ${showFormula(f.formula)}`}
            className={cx(cellButton, "truncate text-left font-mono text-[0.8rem] text-primary")}
          >
            {showFormula(f.formula)}
          </button>
        ),
      },
      {
        key: `${f.name}-trend`,
        m: [5 + 3 * i, 4],
        d: [4 + i, 8],
        decorative: true,
        children: <Sparkline data={f.trend} draw={flashes[f.name] ?? 0} />,
      },
    ]),
  ]
  return <Grid sheet="features" rows={{ m: 3 + 3 * FEATURES.length, d: 4 + FEATURES.length }} cells={cells} sweep={FEATURES.map((f) => f.name)} />
}

function CompareSheet({ titleId, product, values }: { titleId: string; product: string; values: Computed }) {
  const ctx = useSheet()
  const wrapRef = React.useRef<HTMLDivElement>(null)
  const [folded, setFolded] = React.useState<Set<string>>(() => new Set())
  const { cursor, range } = useCursorGeometry(wrapRef, "compare", null)
  const uid = React.useId()

  const first = 3
  let row = first
  const numbered = COMPARE.groups.map((g) => {
    const head = ++row
    const rows = g.rows.map(() => ++row)
    return { head, rows }
  })
  const totalRow = ++row
  const totalActive = !!ctx.active && COMPARE.columns.some((c) => `yes_${c.name}` === ctx.active)
  COMPARE.columns.forEach((c, i) => ctx.places.current.set(`yes_${c.name}`, { m: null, d: [totalRow, 5 + i] }))

  const gutterCell = (n: number, on = false) => (
    <td aria-hidden="true" className={cx("sticky left-0 z-[2] border-r border-b border-border lg:static", GUTTER, headerTone(on))}>
      {n}
    </td>
  )
  const line = "border-r border-b border-border"
  const pad = "px-2.5 py-2 lg:px-3"
  const sticky = "sticky left-[var(--sl-gutter)] z-[2] lg:static"

  return (
    <>
      <Grid sheet="compare" rows={{ m: 2, d: 2 }} cells={headCells(COMPARE.title, COMPARE.intro, titleId)} flush />
      <div className="sl-scroll overflow-x-auto border-b border-border">
        <div ref={wrapRef} className="relative min-w-[32rem] lg:min-w-0">
          <table className="w-full table-fixed border-separate border-spacing-0 text-left text-sm">
            <caption className="sr-only">
              {COMPARE.title}: {COMPARE.columns.map((c) => fill(c.label, product)).join(", ")}
            </caption>
            <colgroup>
              <col style={{ width: "var(--sl-gutter)" }} />
              {/* on phones the label columns are narrow and stay put, the values scroll beside them */}
              {gutterNumbers(8).map((col) => (
                <col key={col} className={col <= 4 ? "w-11 lg:w-auto" : undefined} />
              ))}
            </colgroup>
            <thead>
              <tr>
                {gutterCell(first)}
                <th scope="col" colSpan={4} className={cx(line, pad, sticky, "bg-muted", smallCaps)}>
                  {COMPARE.capability}
                </th>
                {COMPARE.columns.map((c, i) => (
                  <th key={c.name} scope="col" className={cx(line, pad, "bg-muted text-right text-xs font-semibold", i === 0 ? "text-primary" : "text-foreground")}>
                    {fill(c.label, product)}
                  </th>
                ))}
              </tr>
            </thead>
            {COMPARE.groups.map((g, gi) => {
              const isFolded = folded.has(g.title)
              const groupId = `${uid}-g${gi}`
              return (
                <tbody key={g.title}>
                  <tr>
                    {gutterCell(numbered[gi].head)}
                    <th scope="colgroup" colSpan={8} className={cx(line, "bg-muted/40 p-0")}>
                      <button
                        type="button"
                        aria-expanded={!isFolded}
                        aria-controls={g.rows.map((_, ri) => `${groupId}-${ri}`).join(" ")}
                        onClick={() =>
                          setFolded((prev) => {
                            const next = new Set(prev)
                            if (next.has(g.title)) next.delete(g.title)
                            else next.add(g.title)
                            return next
                          })
                        }
                        className="sticky left-[var(--sl-gutter)] flex min-h-10 w-max max-w-full items-center gap-2 px-2.5 text-left text-sm font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring lg:static lg:px-3"
                      >
                        <span aria-hidden="true" className={cx("inline-block font-mono text-xs text-primary transition-transform motion-reduce:transition-none", isFolded && "-rotate-90")}>
                          ▾
                        </span>
                        {g.title}
                        <span className="font-normal text-muted-foreground">({g.rows.length})</span>
                      </button>
                    </th>
                  </tr>
                  {g.rows.map((r, ri) => (
                    <tr key={r.label} id={`${groupId}-${ri}`} hidden={isFolded}>
                      {gutterCell(numbered[gi].rows[ri])}
                      <th scope="row" colSpan={4} className={cx(line, pad, sticky, "bg-background font-normal")}>
                        {r.label}
                      </th>
                      {r.marks.map((mark, mi) => (
                        <td
                          key={mi}
                          className={cx(
                            line,
                            pad,
                            "text-right font-mono text-xs",
                            mi === 0 ? "bg-primary/[0.07]" : "bg-background",
                            mark !== "yes" ? "text-muted-foreground" : mi === 0 ? "font-semibold text-primary" : "font-semibold text-foreground",
                          )}
                        >
                          {mark === "yes" ? <span aria-hidden="true">✓ </span> : null}
                          {COMPARE.marks[mark]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              )
            })}
            <tfoot>
              <tr>
                {gutterCell(totalRow, totalActive)}
                <th scope="row" colSpan={4} className={cx(line, pad, sticky, "bg-muted font-semibold")}>
                  {COMPARE.totalLabel}
                </th>
                {COMPARE.columns.map((c) => {
                  const name = `yes_${c.name}`
                  const formula = `=COUNTIF(${c.name},"yes")`
                  return (
                    <td
                      key={c.name}
                      ref={ctx.register(name, "compare")}
                      onClick={() => ctx.select(name, true)}
                      onFocus={() => ctx.select(name, true)}
                      className={cx(line, "relative bg-muted p-0")}
                    >
                      <button
                        type="button"
                        aria-label={`${COMPARE.totalLabel}, ${fill(c.label, product)}: ${shown(values[name])}. Formula ${showFormula(formula)}`}
                        className={cx(cellButton, "min-h-10 px-2.5 text-right font-mono text-sm font-semibold tabular-nums lg:px-3")}
                      >
                        {shown(values[name])}
                      </button>
                      <Flash name={name} />
                    </td>
                  )
                })}
              </tr>
            </tfoot>
          </table>
          <Cursor cursor={cursor} range={range} />
        </div>
      </div>
    </>
  )
}

function NotesSheet({ titleId, values }: { titleId: string; values: Computed }) {
  const header = (key: string, label: string, d: Place, extra?: string): GridCell => ({
    key,
    m: null,
    d,
    className: extra,
    bg: "bg-muted/40",
    children: <span className={smallCaps}>{label}</span>,
  })
  const [hTeam, hBefore, hAfter, hChange, hNote] = NOTES_HEAD.columns
  const mobileLabel = (label: string) => <span className="mr-auto text-[0.7rem] text-muted-foreground lg:hidden">{label}</span>
  const cells: GridCell[] = [
    ...headCells(NOTES_HEAD.title, NOTES_HEAD.intro, titleId),
    header("h-team", hTeam, [3, 1, 1, 2]),
    header("h-before", hBefore, [3, 3], "justify-end"),
    header("h-after", hAfter, [3, 4], "justify-end"),
    header("h-change", hChange, [3, 5], "justify-end"),
    header("h-note", hNote, [3, 6, 1, 3]),
    ...NOTES.flatMap((n, i): GridCell[] => {
      const k = i + 1
      const formula = `=ROUND((after_${k}-before_${k})/before_${k}*100,0)&"%"`
      return [
        {
          key: `team-${k}`,
          m: [3 + 3 * i, 1, 1, 4],
          d: [4 + i, 1, 1, 2],
          layout: padded("py-2.5"),
          children: (
            <div className="min-w-0">
              <p className="text-sm font-semibold">{n.team}</p>
              <p className="text-xs text-muted-foreground">{n.measure}</p>
            </div>
          ),
        },
        {
          key: `before-${k}`,
          m: [4 + 3 * i, 1],
          d: [4 + i, 3],
          name: `before_${k}`,
          className: "justify-end gap-2 font-mono text-sm tabular-nums",
          children: (
            <>
              {mobileLabel(hBefore)}
              {shown(n.before)}
            </>
          ),
        },
        {
          key: `after-${k}`,
          m: [4 + 3 * i, 2],
          d: [4 + i, 4],
          name: `after_${k}`,
          className: "justify-end gap-2 font-mono text-sm tabular-nums",
          children: (
            <>
              {mobileLabel(hAfter)}
              {shown(n.after)}
            </>
          ),
        },
        {
          key: `change-${k}`,
          m: [4 + 3 * i, 3, 1, 2],
          d: [4 + i, 5],
          name: `change_${k}`,
          className: "justify-end gap-2",
          children: (
            <>
              {mobileLabel(hChange)}
              <button
                type="button"
                aria-label={`${hChange}, ${n.measure}: ${shown(values[`change_${k}`])}. Formula ${showFormula(formula)}`}
                className="h-full min-w-0 cursor-cell bg-transparent text-right font-mono text-sm font-semibold text-primary tabular-nums focus-visible:outline-none"
              >
                {shown(values[`change_${k}`])}
              </button>
              {/* the corner mark of a cell that has a note */}
              <span aria-hidden="true" className="absolute top-0 right-0 size-0 border-t-[9px] border-l-[9px] border-t-primary border-l-transparent" />
            </>
          ),
        },
        {
          key: `note-${k}`,
          m: [5 + 3 * i, 1, 1, 4],
          d: [4 + i, 6, 1, 3],
          layout: padded("py-2.5 lg:py-3"),
          children: (
            <figure className="relative m-0 w-full rounded-[3px] border border-border bg-card p-3 text-card-foreground shadow-[0_8px_24px_-18px_rgb(0_0_0/0.4)] lg:before:absolute lg:before:top-3 lg:before:-left-4 lg:before:h-px lg:before:w-4 lg:before:bg-primary/60 lg:before:content-['']">
              <blockquote className="text-sm leading-relaxed">
                <p>{n.quote}</p>
              </blockquote>
              <figcaption className="mt-2 flex flex-wrap items-baseline gap-x-2 text-xs">
                <span className="font-semibold">{n.name}</span>
                <span className="text-muted-foreground">{n.role}</span>
              </figcaption>
            </figure>
          ),
        },
      ]
    }),
  ]
  return <Grid sheet="notes" rows={{ m: 3 + 3 * NOTES.length, d: 4 + NOTES.length }} cells={cells} />
}

function QuestionsSheet({ titleId, product }: { titleId: string; product: string }) {
  return (
    <>
      <Grid sheet="questions" rows={{ m: 2, d: 2 }} cells={headCells(FAQ_HEAD.title, FAQ_HEAD.intro, titleId)} />
      <div className="border-b border-border">
        {FAQ.map((item, i) => {
          const n = 3 + i * 2
          return (
            <details key={item.q} className="group" open={i === 0}>
              <summary className="grid cursor-pointer list-none grid-cols-[var(--sl-gutter)_minmax(0,1fr)] border-b border-border focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                <span aria-hidden="true" className={cx("flex border-r border-border", GUTTER, headerTone(false))}>
                  {n}
                </span>
                <span className="flex min-h-11 items-center gap-3 bg-background px-2.5 py-2 text-sm font-medium transition-colors hover:bg-muted/40 lg:px-3 lg:text-[0.95rem]">
                  <span aria-hidden="true" className="grid size-4 shrink-0 place-items-center border border-border font-mono text-[0.7rem] leading-none text-primary">
                    <span className="group-open:hidden">+</span>
                    <span className="hidden group-open:inline">−</span>
                  </span>
                  {item.q}
                </span>
              </summary>
              <div className="grid grid-cols-[var(--sl-gutter)_minmax(0,1fr)] border-b border-border">
                <span aria-hidden="true" className={cx("flex border-r border-border", GUTTER, headerTone(false))}>
                  {n + 1}
                </span>
                <p className="bg-background py-3 pr-2.5 pl-9 text-sm leading-relaxed text-muted-foreground lg:pr-3 lg:pl-10">{fill(item.a, product)}</p>
              </div>
            </details>
          )
        })}
      </div>
    </>
  )
}

function StartSheet({ titleId, values }: { titleId: string; values: Computed }) {
  const cells: GridCell[] = [
    {
      key: "label",
      m: [1, 1, 1, 4],
      d: [1, 1, 1, 4],
      children: <span className={smallCaps}>{START.label}</span>,
    },
    {
      key: "title",
      m: [2, 1, 1, 4],
      d: [2, 1, 2, 6],
      layout: padded("py-4"),
      children: (
        <h2 id={titleId} className="text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl lg:text-5xl">
          {START.title}
        </h2>
      ),
    },
    {
      key: "body",
      m: [3, 1, 1, 4],
      d: [4, 1, 1, 5],
      layout: padded("py-3"),
      children: <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">{START.body}</p>,
    },
    {
      key: "start",
      m: [4, 1, 1, 4],
      d: [5, 1, 1, 3],
      name: "start",
      layout: "items-stretch p-1.5",
      children: (
        <a href="#" className={cx(primaryButton, "flex h-full w-full")}>
          {shown(values.start)}
          <span aria-hidden="true" className="font-mono text-xs opacity-80">
            ↵
          </span>
        </a>
      ),
    },
    {
      key: "secondary",
      m: [5, 1, 1, 4],
      d: [5, 4, 1, 2],
      children: (
        <a href="#" className={cx("inline-flex min-h-10 items-center gap-2 rounded-[3px] text-sm font-medium underline-offset-4 hover:underline", focusRing)}>
          {START.secondaryLabel}
          <span aria-hidden="true">→</span>
        </a>
      ),
    },
  ]
  return <Grid sheet="start" rows={{ m: 6, d: 6 }} cells={cells} />
}

/* ---------- the page ---------- */

const LETTERS = "ABCDEFGH".split("")

/**
 * Landing page of a fictional planning tool laid out as a spreadsheet: a formula bar, column letters and row numbers,
 * a merged heading cell, a live calculator whose results really recalculate (a small formula evaluator), a chart object,
 * features as table rows with formulas and sparklines, a summary table with foldable groups, testimonials as cell
 * notes, questions as row groups, and sheet tabs at the bottom that move between the sections.
 *
 * The active cell walks by itself while the first sheet is on screen: it types a new number into an input, the results
 * recalculate, the fill handle drags the quarterly formula across and the chart follows; then it rests on the main
 * button, whose label is an IF formula. It pauses off screen, in a hidden tab and while the visitor uses the sheet.
 * With reduced motion nothing moves by itself and nothing glides or flashes.
 *
 * Colours and fonts come from the theme tokens through Tailwind utilities (bg-background, bg-muted, bg-border,
 * text-primary …), so light and dark themes, Tailwind CSS v3 (bare HSL tokens) and v4 projects all work as they are.
 */
export function SpreadsheetLanding({
  productName = DEFAULT_PRODUCT_NAME,
  headline = DEFAULT_HEADLINE,
  tagline = DEFAULT_TAGLINE,
  className,
  autoplay = true,
}: SpreadsheetLandingProps) {
  const product = productName.trim() || DEFAULT_PRODUCT_NAME
  const rootClass = cx("sl-root relative isolate flex min-h-[100svh] w-full flex-col overflow-x-clip bg-background font-sans text-foreground antialiased", className)
  const heading = headline.trim() || DEFAULT_HEADLINE
  const reduced = useMedia("(prefers-reduced-motion: reduce)")
  const desktop = useMedia("(min-width: 1024px)")
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "")
  const sectionId = (key: SheetKey) => `sl-${uid}-${key}`
  const titleId = (key: SheetKey) => `sl-${uid}-${key}-title`

  const [texts, setTexts] = React.useState<Record<"team" | "hours", string>>({
    team: String(CALC.team.value),
    hours: String(CALC.hours.value),
  })
  const [active, setActive] = React.useState<string | null>("headline")
  const [range, setRange] = React.useState<string[] | null>(null)
  const [draft, setDraft] = React.useState<{ name: string; text: string } | null>(null)
  const [frozen, setFrozen] = React.useState<(number | null)[] | null>(null)
  const [flashes, setFlashes] = React.useState<Record<string, number>>({})
  const [current, setCurrent] = React.useState<SheetKey>("overview")
  const [menuOpen, setMenuOpen] = React.useState(false)
  const [said, setSaid] = React.useState("")
  const menuId = React.useId()
  // one render after mount: cell positions registered during the first render light the column letters at once
  const [, setMounted] = React.useState(false)
  React.useEffect(() => setMounted(true), [])

  const cells = React.useRef(new Map<string, { el: HTMLElement; sheet: SheetKey }>())
  const places = React.useRef(new Map<string, Places>())
  const refCallbacks = React.useRef(new Map<string, (el: HTMLElement | null) => void>())
  const holdUntil = React.useRef(0)
  const focusInHero = React.useRef(false)
  const restartTape = React.useRef(false)
  const heroRef = React.useRef<HTMLElement>(null)

  /* the workbook: every named cell, recalculated from the inputs */
  const headlineFormula = `=HEADLINE(${quote(heading)})`
  const values = React.useMemo(() => {
    const defs: Record<string, CellDef> = {
      headline: { formula: headlineFormula },
      tagline: { value: tagline },
      team: { value: parseInt(texts.team, 10) || 0 },
      hours: { value: parseInt(texts.hours, 10) || 0 },
      weeks: { value: CALC.weeks.value },
      hours_back: { formula: CALC.hours_back.formula },
      weeks_back: { formula: CALC.weeks_back.formula },
      cta: { formula: HERO.primaryFormula },
      start: { formula: START.primaryFormula },
    }
    QUARTERS.forEach((x) => (defs[x.name] = { formula: x.formula }))
    COMPARE.columns.forEach((c, i) => {
      defs[c.name] = { value: COMPARE.groups.flatMap((g) => g.rows.map((r) => r.marks[i])) }
      defs[`yes_${c.name}`] = { formula: `=COUNTIF(${c.name},"yes")` }
    })
    NOTES.forEach((n, i) => {
      const k = i + 1
      defs[`before_${k}`] = { value: n.before }
      defs[`after_${k}`] = { value: n.after }
      defs[`change_${k}`] = { formula: `=ROUND((after_${k}-before_${k})/before_${k}*100,0)&"%"` }
    })
    return recalc(defs)
  }, [texts, headlineFormula, tagline])

  // quarters shown in the sheet: while the fill handle has not reached a quarter yet, it keeps its old value
  const q = QUARTERS.map((x, i) => {
    const v = values[x.name]
    return frozen?.[i] ?? (typeof v === "number" ? v : 0)
  })
  const qRef = React.useRef(q)
  qRef.current = q

  /* what the formula bar shows for each named cell */
  const info = React.useMemo(() => {
    const map: Record<string, Info> = {
      headline: { label: "Headline", formula: headlineFormula, value: heading },
      tagline: { label: "Tagline", value: tagline },
      cta: { label: "Main button", formula: HERO.primaryFormula, value: values.cta },
      start: { label: "Start button", formula: START.primaryFormula, value: values.start },
      team: { label: CALC.team.label, value: values.team },
      hours: { label: CALC.hours.label, value: values.hours },
      weeks: { label: CALC.weeks.label, value: values.weeks },
      hours_back: { label: CALC.hours_back.label, formula: CALC.hours_back.formula, value: values.hours_back },
      weeks_back: { label: CALC.weeks_back.label, formula: CALC.weeks_back.formula, value: values.weeks_back },
    }
    QUARTERS.forEach((x) => (map[x.name] = { label: `${HERO.totalLabel}, ${x.label}`, formula: x.formula, value: values[x.name] }))
    FEATURES.forEach((f) => (map[f.name] = { label: f.title, formula: f.formula, value: "" }))
    COMPARE.columns.forEach((c) => {
      map[`yes_${c.name}`] = { label: `${COMPARE.totalLabel}, ${fill(c.label, product)}`, formula: `=COUNTIF(${c.name},"yes")`, value: values[`yes_${c.name}`] }
    })
    NOTES.forEach((n, i) => {
      const k = i + 1
      map[`before_${k}`] = { label: `${n.measure}, before`, value: n.before }
      map[`after_${k}`] = { label: `${n.measure}, after`, value: n.after }
      map[`change_${k}`] = { label: `${n.measure}, change`, formula: `=ROUND((after_${k}-before_${k})/before_${k}*100,0)&"%"`, value: values[`change_${k}`] }
    })
    return map
  }, [values, headlineFormula, heading, tagline, product])

  /* a value that changes flashes once (quarters flash as the fill handle reaches them) */
  const pulse = React.useCallback((names: string[]) => {
    if (!names.length) return
    setFlashes((prev) => {
      const next = { ...prev }
      names.forEach((name) => (next[name] = (next[name] ?? 0) + 1))
      return next
    })
  }, [])
  const watched = {
    hours_back: values.hours_back,
    weeks_back: values.weeks_back,
    cta: values.cta,
    start: values.start,
    ...Object.fromEntries(QUARTERS.map((x, i) => [x.name, q[i]])),
  } as Record<string, Val>
  const watchedKey = JSON.stringify(watched)
  const previous = React.useRef<Record<string, Val> | null>(null)
  React.useEffect(() => {
    const now = JSON.parse(watchedKey) as Record<string, Val>
    const before = previous.current
    previous.current = now
    if (before) pulse(Object.keys(now).filter((k) => JSON.stringify(now[k]) !== JSON.stringify(before[k])))
  }, [watchedKey, pulse])

  /* the visitor takes over: whatever the sheet was doing by itself stops at once */
  const interrupt = React.useCallback(() => {
    holdUntil.current = performance.now() + 9000
    restartTape.current = true
    setDraft(null)
    setRange(null)
    setFrozen(null)
  }, [])

  const select = React.useCallback(
    (name: string, user: boolean) => {
      if (user) interrupt()
      setActive(name)
    },
    [interrupt],
  )

  const register = React.useCallback((name: string, sheet: SheetKey) => {
    const key = `${sheet}:${name}`
    let callback = refCallbacks.current.get(key)
    if (!callback) {
      callback = (el: HTMLElement | null) => {
        if (el) cells.current.set(name, { el, sheet })
        else if (cells.current.get(name)?.sheet === sheet) cells.current.delete(name)
      }
      refCallbacks.current.set(key, callback)
    }
    return callback
  }, [])

  const onText = (name: "team" | "hours", value: string) => {
    interrupt()
    setActive(name)
    setTexts((prev) => ({ ...prev, [name]: value }))
  }

  // results after a visitor's edit are read out once, after typing settles
  const infoRef = React.useRef(info)
  infoRef.current = info
  React.useEffect(() => {
    if (performance.now() > holdUntil.current) return
    const t = window.setTimeout(() => {
      const i = infoRef.current
      setSaid(`${i.hours_back.label}: ${shown(i.hours_back.value)}. ${i.weeks_back.label}: ${shown(i.weeks_back.value)}.`)
    }, 900)
    return () => window.clearTimeout(t)
  }, [texts])

  /* the self-running sheet */
  React.useEffect(() => {
    if (!autoplay || reduced) return
    type Step = { wait: number; run: () => void }
    const buildTape = (round: number): Step[] => {
      const edit = AUTOPLAY_EDITS[round % AUTOPLAY_EDITS.length]
      const tape: Step[] = [
        { wait: round === 0 ? 500 : 1700, run: () => setActive("headline") },
        { wait: round === 0 ? 1100 : 2000, run: () => setActive(edit.name) },
        { wait: 600, run: () => setDraft({ name: edit.name, text: "" }) },
      ]
      Array.from(edit.text).forEach((_, i) => {
        tape.push({ wait: 190 + ((i * 53) % 90), run: () => setDraft({ name: edit.name, text: edit.text.slice(0, i + 1) }) })
      })
      tape.push({
        wait: 450,
        run: () => {
          setFrozen(qRef.current.slice())
          setTexts((prev) => ({ ...prev, [edit.name]: edit.text }))
          setDraft(null)
        },
      })
      tape.push({ wait: 1000, run: () => setActive("hours_back") })
      tape.push({ wait: 1500, run: () => setActive("q1") })
      QUARTERS.forEach((_, k) => {
        tape.push({
          wait: k === 0 ? 500 : 280,
          run: () => {
            setRange(QUARTERS.slice(0, k + 1).map((x) => x.name))
            setFrozen((prev) => (prev ? prev.map((v, i) => (i <= k ? null : v)) : prev))
          },
        })
      })
      tape.push({
        wait: 900,
        run: () => {
          setRange(null)
          setFrozen(null)
        },
      })
      tape.push({ wait: 500, run: () => setActive("cta") })
      return tape
    }

    let round = 0
    let tape = buildTape(round)
    let index = 0
    let timer = 0
    let running = false
    let onScreen = typeof IntersectionObserver === "undefined"

    const busy = () => focusInHero.current || performance.now() < holdUntil.current
    const schedule = () => {
      if (running && !timer) timer = window.setTimeout(tick, tape[index].wait)
    }
    const tick = () => {
      timer = 0
      if (!running) return
      if (busy()) {
        timer = window.setTimeout(tick, 700)
        return
      }
      if (restartTape.current) {
        restartTape.current = false
        round += 1
        tape = buildTape(round)
        index = 0
      }
      tape[index].run()
      index += 1
      if (index >= tape.length) {
        round += 1
        tape = buildTape(round)
        index = 0
      }
      schedule()
    }
    // only while the first sheet is on screen and the tab is visible
    const update = () => {
      const should = onScreen && !document.hidden
      if (should === running) return
      running = should
      if (running) {
        schedule()
        return
      }
      if (timer) {
        window.clearTimeout(timer)
        timer = 0
      }
      // paused half-way: drop the unfinished edit or fill, start a fresh round when the sheet is back
      restartTape.current = true
      setDraft(null)
      setRange(null)
      setFrozen(null)
    }
    let io: IntersectionObserver | undefined
    if (heroRef.current && typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver((entries) => {
        onScreen = entries[entries.length - 1].isIntersecting
        update()
      })
      io.observe(heroRef.current)
    }
    document.addEventListener("visibilitychange", update)
    update()
    return () => {
      running = false
      if (timer) window.clearTimeout(timer)
      io?.disconnect()
      document.removeEventListener("visibilitychange", update)
      setDraft(null)
      setRange(null)
      setFrozen(null)
    }
  }, [autoplay, reduced])

  /* The sheet tab follows the reader: the current sheet is the last one whose top has passed a reading line a third of
     the way down the window (below the sticky bars), so at the very top it is always the first sheet, whatever the
     window height. At the end of the page the last sheet on screen wins, even if it is too short to reach the line. */
  React.useEffect(() => {
    let frame = 0
    const pick = () => {
      frame = 0
      const line = Math.max(140, window.innerHeight / 3)
      const atEnd = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      let next: SheetKey = SHEETS[0].key
      for (const sheet of SHEETS) {
        const top = document.getElementById(`sl-${uid}-${sheet.key}`)?.getBoundingClientRect().top
        if (top === undefined) continue
        if (top <= line || (atEnd && top < window.innerHeight)) next = sheet.key
      }
      setCurrent(next)
    }
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(pick)
    }
    pick()
    // capture: also hears a scrolling container the page may be placed in
    document.addEventListener("scroll", schedule, { capture: true, passive: true })
    window.addEventListener("resize", schedule)
    return () => {
      window.cancelAnimationFrame(frame)
      document.removeEventListener("scroll", schedule, { capture: true })
      window.removeEventListener("resize", schedule)
    }
  }, [uid])

  React.useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [menuOpen])

  const jump = (key: SheetKey) => (e: React.MouseEvent) => {
    const el = document.getElementById(sectionId(key))
    if (!el) return
    e.preventDefault()
    setMenuOpen(false)
    el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" })
    el.focus({ preventScroll: true })
    setCurrent(key)
  }

  const ctx: SheetState = { active, range, draft, flashes, reduced, desktop, select, pulse, register, cells, places }

  const activeInfo = active ? info[active] : undefined
  const place = active ? places.current.get(active) : undefined
  const activeCols = place ? (desktop ? place.d : place.m) : null
  const colOn = (c: number) => !!activeCols && c >= activeCols[1] && c < activeCols[1] + (activeCols[3] ?? 1)
  const barText = draft ? draft.text : activeInfo ? (activeInfo.formula ? showFormula(activeInfo.formula) : shown(activeInfo.value)) : ""
  const mode = draft ? "Edit" : range ? "Fill" : "Ready"
  const sum = activeInfo && typeof activeInfo.value === "number" ? `Sum ${shown(activeInfo.value)}` : ""

  return (
    <SheetContext.Provider value={ctx}>
      <div className={rootClass}>
        <style>{STYLES}</style>

        {/* Navigation */}
        <header className="border-b border-border bg-background">
          <nav aria-label="Main" className="flex h-14 items-center justify-between gap-4 px-3 sm:px-4 lg:px-5">
            <a href="#" className={cx("flex min-w-0 items-center gap-2.5 rounded-[3px]", focusRing)}>
              <span aria-hidden="true" className="grid size-7 shrink-0 grid-cols-2 grid-rows-2 gap-px overflow-hidden rounded-[3px] border border-foreground/80 bg-foreground/80">
                <span className="bg-primary" />
                <span className="bg-background" />
                <span className="bg-background" />
                <span className="bg-background" />
              </span>
              <span className="truncate text-sm font-semibold tracking-tight">{product}</span>
              <span aria-hidden="true" className="hidden truncate font-mono text-xs text-muted-foreground lg:inline">
                / {FILE_NAME}
              </span>
            </a>
            <ul className="hidden items-center gap-6 text-sm md:flex">
              {NAV_LINKS.map((label) => (
                <li key={label}>
                  <a href="#" className={cx("rounded-[3px] text-muted-foreground transition-colors hover:text-foreground", focusRing)}>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="flex items-center gap-2">
              <a href="#" className={cx("hidden rounded-[3px] px-3 py-2 text-sm text-muted-foreground hover:text-foreground sm:inline-block", focusRing)}>
                Sign in
              </a>
              <a href="#" className={cx(primaryButton, "hidden sm:inline-flex")}>
                Start a sheet
              </a>
              <button
                type="button"
                aria-expanded={menuOpen}
                aria-controls={menuId}
                onClick={() => setMenuOpen((v) => !v)}
                className={cx("inline-flex min-h-10 items-center rounded-[3px] border border-border px-3 text-sm md:hidden", focusRing)}
              >
                {menuOpen ? "Close" : "Menu"}
              </button>
            </div>
          </nav>
          <div id={menuId} hidden={!menuOpen} className="border-t border-border md:hidden">
            <ul className="flex flex-col px-3 py-2 sm:px-4">
              {[...NAV_LINKS, "Sign in"].map((label, i) => (
                <li key={label}>
                  <a href="#" onClick={() => setMenuOpen(false)} className={cx("flex items-baseline gap-3 rounded-[3px] py-2.5 text-sm", focusRing)}>
                    <span aria-hidden="true" className="w-5 font-mono text-xs text-muted-foreground">
                      {i + 1}
                    </span>
                    {label}
                  </a>
                </li>
              ))}
              <li className="pt-2 pb-1 sm:hidden">
                <a href="#" onClick={() => setMenuOpen(false)} className={cx(primaryButton, "flex w-full")}>
                  Start a sheet
                </a>
              </li>
            </ul>
          </div>
        </header>

        {/* Formula bar and column letters */}
        <div className="sticky top-0 z-20 bg-background">
          <div role="group" aria-label="Formula bar" className="flex h-10 items-stretch border-b border-border text-sm">
            <div className="flex w-24 shrink-0 items-center border-r border-border px-2.5 font-mono text-xs sm:w-36 lg:w-44">
              <span className="sr-only">Selected cell: </span>
              <span className="truncate">{active ?? ""}</span>
            </div>
            <div aria-hidden="true" className="flex w-10 shrink-0 items-center justify-center border-r border-border font-mono text-xs text-muted-foreground italic">
              fx
            </div>
            <div className="flex min-w-0 flex-1 items-center px-3 font-mono text-[0.78rem] lg:text-[0.82rem]">
              <span className="truncate">
                {barText}
                {draft ? <span aria-hidden="true" className="sl-caret" /> : null}
              </span>
            </div>
          </div>
          <div aria-hidden="true" className={cx("grid h-6 gap-px border-b border-border bg-border", GRID_COLUMNS)}>
            <span className="relative bg-muted">
              <span className="absolute right-1 bottom-1 size-0 border-b-[7px] border-l-[7px] border-b-muted-foreground/50 border-l-transparent" />
            </span>
            {LETTERS.map((letter, i) => (
              <span
                key={letter}
                className={cx("items-center justify-center font-mono text-[0.68rem]", i < 4 ? "flex" : "hidden lg:flex", headerTone(colOn(i + 1)))}
              >
                {letter}
              </span>
            ))}
          </div>
        </div>

        <main className="flex-1">
          <section
            ref={heroRef}
            id={sectionId("overview")}
            data-sheet="overview"
            tabIndex={-1}
            aria-labelledby={titleId("overview")}
            className="scroll-mt-16 outline-none"
            onFocus={() => (focusInHero.current = true)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                focusInHero.current = false
                holdUntil.current = Math.max(holdUntil.current, performance.now() + 4000)
              }
            }}
          >
            <span id={titleId("overview")} className="sr-only">
              {SHEETS[0].label}
            </span>
            <OverviewSheet
              values={values}
              q={q}
              texts={texts}
              onText={onText}
              headline={heading}
              tagline={tagline}
              featuresHref={`#${sectionId("features")}`}
              onJump={jump}
            />
          </section>

          {(["features", "compare", "notes", "questions", "start"] as const).map((key) => {
            const index = SHEETS.findIndex((s) => s.key === key)
            return (
              <section key={key} id={sectionId(key)} data-sheet={key} tabIndex={-1} aria-labelledby={titleId(key)} className="scroll-mt-16 outline-none">
                <SheetDivider index={index} label={SHEETS[index].label} />
                {key === "features" ? <FeaturesSheet titleId={titleId(key)} /> : null}
                {key === "compare" ? <CompareSheet titleId={titleId(key)} product={product} values={values} /> : null}
                {key === "notes" ? <NotesSheet titleId={titleId(key)} values={values} /> : null}
                {key === "questions" ? <QuestionsSheet titleId={titleId(key)} product={product} /> : null}
                {key === "start" ? <StartSheet titleId={titleId(key)} values={values} /> : null}
              </section>
            )
          })}
        </main>

        {/* Footer */}
        <footer className="border-t border-border bg-muted/30">
          <div className="grid gap-10 px-4 py-12 sm:px-6 md:grid-cols-12 lg:px-8">
            <div className="md:col-span-4">
              <p className="text-sm font-semibold">{product}</p>
              <p className="mt-3 max-w-xs text-sm leading-6 text-muted-foreground">{tagline}</p>
            </div>
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-8">
              {FOOTER_COLUMNS.map((col) => (
                <div key={col.title}>
                  <p className={smallCaps}>{col.title}</p>
                  <ul className="mt-3 space-y-2 text-sm">
                    {col.links.map((label) => (
                      <li key={label}>
                        <a href="#" className={cx("rounded-[3px] hover:underline", focusRing)}>
                          {label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-5 text-xs text-muted-foreground sm:px-6 lg:px-8">
            <span>© 2026 {product}</span>
            <span>{FOOTER_NOTE}</span>
          </div>
        </footer>

        {/* Sheet tabs and status bar */}
        <div className="sticky bottom-0 z-20 flex h-10 items-stretch border-t border-border bg-muted">
          <nav aria-label="Sheets" className="sl-scroll flex min-w-0 flex-1 items-stretch overflow-x-auto">
            {SHEETS.map((s) => {
              const on = current === s.key
              return (
                <a
                  key={s.key}
                  href={`#${sectionId(s.key)}`}
                  onClick={jump(s.key)}
                  aria-current={on ? "true" : undefined}
                  className={cx(
                    "relative flex shrink-0 items-center border-r border-border px-3.5 text-xs whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-4 sm:text-[0.8rem]",
                    on ? "bg-background font-semibold text-foreground" : "text-muted-foreground hover:bg-background/60 hover:text-foreground",
                  )}
                >
                  {on ? <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 bg-primary" /> : null}
                  {s.label}
                </a>
              )
            })}
          </nav>
          <div aria-hidden="true" className="hidden shrink-0 items-center gap-4 border-l border-border px-3 font-mono text-[0.7rem] text-muted-foreground sm:flex">
            <span className="flex items-center gap-1.5">
              <span className={cx("size-1.5 rounded-full", mode === "Ready" ? "bg-muted-foreground/60" : "bg-primary")} />
              {mode}
            </span>
            {sum ? <span className="tabular-nums">{sum}</span> : null}
          </div>
        </div>

        <p aria-live="polite" className="sr-only">
          {said}
        </p>
      </div>
    </SheetContext.Provider>
  )
}

export default SpreadsheetLanding

/* ---------- motion details: CSS only; colours come from currentColor, which the utilities set from the tokens ---------- */

const STYLES = `
.sl-root{--sl-gutter:2.25rem}
@media (min-width:1024px){.sl-root{--sl-gutter:3rem}}
.sl-flash{background:currentColor;opacity:0;animation:sl-flash .9s ease-out}
@keyframes sl-flash{from{opacity:.22}to{opacity:0}}
.sl-caret{display:inline-block;width:2px;height:1.1em;margin-left:2px;vertical-align:-.18em;background:currentColor;animation:sl-blink 1s steps(1,end) infinite}
@keyframes sl-blink{0%,50%{opacity:1}51%,100%{opacity:0}}
.sl-draw{animation:sl-draw .9s ease-out both}
@keyframes sl-draw{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
.sl-scroll{scrollbar-width:thin}
@media (prefers-reduced-motion:reduce){.sl-flash{display:none}.sl-caret,.sl-draw{animation:none}}
`

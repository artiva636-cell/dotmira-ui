"use client"
/**
 * Typewritten Landing Page (Dotmira catalog)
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

import { cn } from "@/lib/utils"

/* -----------------------------------------------------------------------------------------------
 * Content. Everything a page says lives here: edit these constants to make the template yours.
 * `{cli}` in terminal commands is replaced with the product name in lower case (Platenrun → platenrun).
 * --------------------------------------------------------------------------------------------- */

const DEFAULT_PRODUCT_NAME = "Platenrun"
const DEFAULT_TAGLINE =
  "Runbooks as plain text. Write the steps once, run them on any machine and keep a typed record of every run."

const NAV_LINKS = [
  { label: "Manual", href: "#" },
  { label: "Runbooks", href: "#" },
  { label: "Changelog", href: "#" },
  { label: "Field notes", href: "#" },
]

const HERO = {
  file: "README.run",
  revision: "Rev. 2.4",
  notice: "New in 2.4: signed run records",
  heading: "Write the steps once. Run them anywhere.",
  primaryLabel: "Install",
  secondaryLabel: "Read the manual",
  stamp: "Field tested",
}

/** One line printed by the terminal: text, optional status at the right edge after a dotted leader. */
type PrintedLine = { text: string; mark?: string; tone?: "ok" | "skip" | "seal" }
type TerminalSession = { command: string; output: PrintedLine[] }

const TERMINAL_HEADER = "{cli} 2.4 · tty1 · typed session"
const TERMINAL_SESSIONS: TerminalSession[] = [
  {
    command: "{cli} init deploy-api",
    output: [
      { text: "created  runbooks/deploy-api.run" },
      { text: "created  runs/" },
      { text: "ready", mark: "1 runbook", tone: "ok" },
    ],
  },
  {
    command: "{cli} run deploy-api --dry",
    output: [
      { text: "1/4  check branch", mark: "ok", tone: "ok" },
      { text: "2/4  build image", mark: "ok", tone: "ok" },
      { text: "3/4  migrate database", mark: "skip", tone: "skip" },
      { text: "4/4  switch traffic", mark: "skip", tone: "skip" },
      { text: "record  runs/0007.txt", mark: "signed", tone: "seal" },
    ],
  },
  {
    command: "{cli} diff 0006 0007",
    output: [
      { text: "-  2/4 build image   4m 12s" },
      { text: "+  2/4 build image   1m 48s" },
      { text: "1 step changed", mark: "done", tone: "ok" },
    ],
  },
]

const FEATURES = [
  {
    code: "PT",
    title: "Plain text",
    body: "A runbook is a .run file you can read without the tool. Review it in a pull request, print it, mail it.",
    stamp: "Filed",
  },
  {
    code: "AM",
    title: "Any machine",
    body: "One static binary. The same steps on a laptop, a build runner or a server at three in the morning.",
    stamp: "Checked",
  },
  {
    code: "TR",
    title: "Typed record",
    body: "Every run leaves a timestamped, signed transcript next to the runbook. Nobody has to remember who did what.",
    stamp: "Signed",
  },
  {
    code: "SD",
    title: "Safe by default",
    body: "Dry runs come first. Steps marked destructive wait for a typed confirmation before they touch anything.",
    stamp: "Approved",
  },
  {
    code: "DR",
    title: "Diffable runs",
    body: "Compare two runs line by line and see which step got slower, which one failed and what changed between them.",
    stamp: "Filed",
  },
  {
    code: "NS",
    title: "No server",
    body: "Nothing to host and nothing to log in to. History lives in your repository, next to the code it deploys.",
    stamp: "Checked",
  },
]

const MEMO = {
  number: "No. 0007",
  to: "Everyone who deploys",
  from: "The ops desk",
  date: "Thursday morning",
  subject: "How a runbook becomes a record",
  steps: [
    {
      title: "Type the steps.",
      body: "Write a .run file in plain words: one step per line, each with the command it runs.",
      code: 'step "build image"  sh "make image"',
    },
    {
      title: "Run it dry.",
      body: "The dry run prints the whole plan and marks what it would change. Nothing is touched yet.",
      code: "{cli} run deploy-api --dry",
    },
    {
      title: "Run it for real.",
      body: "Steps run in order and stop at the first failure. Destructive ones ask you to type yes.",
      code: "{cli} run deploy-api",
    },
    {
      title: "Keep the record.",
      body: "A signed transcript lands in runs/. Resume from the failed step or compare it with last week.",
      code: "{cli} log --last 5",
    },
  ],
  signature: "— the ops desk",
}

const LETTERS = [
  {
    date: "12 October",
    greeting: "Dear {product} team,",
    body: "Our release checklist used to live on a page nobody opened. Now it is a file in the repository, and the run log answers “who did what” before anyone asks.",
    closing: "Yours sincerely,",
    signature: "I. Varga",
    name: "Ines Varga",
    role: "Release engineer, a small logistics team",
    stamp: "",
  },
  {
    date: "3 November",
    greeting: "To whom it may concern,",
    body: "I printed a run transcript for a compliance review, and the reviewer read it like a letter. Every step, every time, every signature, on two pages.",
    closing: "With thanks,",
    signature: "T. Reid",
    name: "Tomas Reid",
    role: "Platform lead, a payments start-up",
    stamp: "Received",
  },
  {
    date: "21 November",
    greeting: "Hello,",
    body: "We run the same runbook on six laptops and two build services. On the first day the dry run caught a migration that would have run twice.",
    closing: "Best regards,",
    signature: "A. Osei",
    name: "Amara Osei",
    role: "Backend developer, an open mapping project",
    stamp: "",
  },
]

const FAQ = [
  {
    q: "Does it replace my build pipeline?",
    a: "No. It runs inside the pipeline exactly as it runs on your laptop, so the steps you test locally are the steps that ship.",
  },
  {
    q: "What goes into a .run file?",
    a: "Plain text: named steps, the commands they run, the questions they ask and the steps they depend on. No templating language to learn.",
  },
  {
    q: "Where are the run records kept?",
    a: "In a runs/ folder next to the runbook, as text files. Commit them, archive them or print them; they are yours.",
  },
  {
    q: "Can it work offline?",
    a: "Yes. Nothing calls home. Signing uses a key on your machine, and verification needs only the record and the public key.",
  },
  {
    q: "What happens when a step fails halfway?",
    a: "The run stops, the record says where and why, and resume continues from that step once you have fixed the cause.",
  },
]

const CTA = {
  label: "Request for a copy",
  heading: "Type it once. Run it for years.",
  body: "Install the command line tool, write your first runbook and file the first signed record before lunch.",
  install: "npm i -g {cli}",
  primaryLabel: "Install",
  secondaryLabel: "Read the manual",
  stub: "Copy No. 0417",
  stamp: "Approved",
}

const FOOTER_COLUMNS = [
  { title: "Product", links: ["Manual", "Runbooks", "Changelog", "Releases"] },
  { title: "Desk", links: ["About", "Field notes", "Contact", "Press kit"] },
  { title: "Papers", links: ["Terms", "Privacy", "Security", "Licences"] },
]
const FOOTER_NOTE = "Typed in monospace. Names, letters and the product on this page are fictional."

/* --------------------------------------------------------------------------------------------- */

/** Props of {@link TypewrittenLanding}. Everything else is edited in the constants at the top of the file. */
export type TypewrittenLandingProps = {
  /** Product name shown in the navigation, hero, letters, call to action and footer; its lower-case form becomes the
   *  command in the terminal. Default: "Platenrun" (a fictional tool). */
  productName?: string
  /** One or two sentences under the hero heading. Default: a sentence about plain-text runbooks. */
  tagline?: string
  /** Extra classes for the outer element, e.g. to change its minimum height or font. Default: none. */
  className?: string
}

const fill = (text: string, cli: string, product: string) =>
  text.replaceAll("{cli}", cli).replaceAll("{product}", product)

const cliOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "") || "run"

/* ---------- motion preference ---------- */

const ReducedMotion = React.createContext(false)

function usePrefersReducedMotion() {
  const [reduced, setReduced] = React.useState(false)
  React.useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return
    const query = window.matchMedia("(prefers-reduced-motion: reduce)")
    const sync = () => setReduced(query.matches)
    sync()
    query.addEventListener?.("change", sync)
    return () => query.removeEventListener?.("change", sync)
  }, [])
  return reduced
}

/* ---------- typed letters: tiny deterministic misalignment, as a real typewriter leaves it ---------- */

function hash(n: number) {
  let x = (n + 1) * 2654435761
  x ^= x >>> 13
  x = Math.imul(x, 1274126177)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967295
}

function strike(index: number): React.CSSProperties | undefined {
  const a = hash(index)
  const b = hash(index + 7919)
  if (a < 0.35) return undefined
  return {
    transform: `translateY(${((b - 0.5) * 0.07).toFixed(3)}em) rotate(${a > 0.85 ? ((b - 0.5) * 3).toFixed(2) : 0}deg)`,
    opacity: (0.8 + a * 0.2).toFixed(2),
  }
}

/** Text whose letters sit slightly off the line; screen readers get the plain text. */
function Typed({ text, seed = 0 }: { text: string; seed?: number }) {
  const words = text.split(" ")
  let k = seed * 101
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, wi) => (
          <React.Fragment key={wi}>
            <span className="inline-block whitespace-nowrap">
              {Array.from(word).map((ch) => {
                const n = k++
                return (
                  <span key={n} className="inline-block" style={strike(n)}>
                    {ch}
                  </span>
                )
              })}
            </span>
            {wi < words.length - 1 ? " " : null}
          </React.Fragment>
        ))}
      </span>
    </>
  )
}

/* ---------- gentle reveal of sections below the fold ---------- */

function Reveal({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const reduced = React.useContext(ReducedMotion)
  const [phase, setPhase] = React.useState<"still" | "waiting" | "shown">("still")

  React.useEffect(() => {
    const el = ref.current
    if (!el || reduced || typeof IntersectionObserver === "undefined") {
      setPhase("still")
      return
    }
    // Already on screen at mount: leave it as it is (no flash, nothing hidden before JavaScript runs)
    if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return
    setPhase("waiting")
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setPhase("shown")
          io.disconnect()
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [reduced])

  return (
    <div
      ref={ref}
      className={cn(
        "transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-none",
        phase === "waiting" && "translate-y-5 opacity-0",
        className,
      )}
      style={phase === "shown" && delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  )
}

/* ---------- the teletype terminal ---------- */

type Row = { id: number; kind: "blank" | "head" | "cmd" | "out" | "tear"; text: string; mark?: string; tone?: PrintedLine["tone"] }
type Paper = { rows: Row[]; draft: string | null; next: number }
type Step =
  | { delay: number; kind: "prompt" }
  | { delay: number; kind: "key"; text: string }
  | { delay: number; kind: "enter"; text: string }
  | { delay: number; kind: "print"; line: PrintedLine }
  | { delay: number; kind: "tear" }

const KEPT_ROWS = 28
const BLANK_ROWS = 18

function buildTape(cli: string): Step[] {
  const tape: Step[] = []
  TERMINAL_SESSIONS.forEach((session, si) => {
    const command = fill(session.command, cli, "")
    tape.push({ delay: si === 0 ? 320 : 1500, kind: "prompt" })
    Array.from(command).forEach((ch, i) => {
      const jitter = Math.round(hash(si * 97 + i) * 46)
      tape.push({ delay: (ch === " " ? 95 : 38) + jitter, kind: "key", text: command.slice(0, i + 1) })
    })
    tape.push({ delay: 300, kind: "enter", text: command })
    session.output.forEach((line, li) => tape.push({ delay: li === 0 ? 260 : 150, kind: "print", line }))
  })
  tape.push({ delay: 2200, kind: "tear" })
  return tape
}

function feed(paper: Paper, row: Omit<Row, "id">): Paper {
  const rows = [...paper.rows, { ...row, id: paper.next }]
  return { ...paper, rows: rows.length > KEPT_ROWS ? rows.slice(rows.length - KEPT_ROWS) : rows, next: paper.next + 1 }
}

function blankPaper(cli: string): Paper {
  let paper: Paper = { rows: [], draft: null, next: 0 }
  for (let i = 0; i < BLANK_ROWS; i++) paper = feed(paper, { kind: "blank", text: "" })
  return feed(paper, { kind: "head", text: fill(TERMINAL_HEADER, cli, "") })
}

function apply(paper: Paper, step: Step): Paper {
  switch (step.kind) {
    case "prompt":
      return { ...paper, draft: "" }
    case "key":
      return { ...paper, draft: step.text }
    case "enter":
      return { ...feed(paper, { kind: "cmd", text: step.text }), draft: null }
    case "print":
      return feed(paper, { kind: "out", ...step.line })
    case "tear":
      return feed(feed({ ...paper, draft: null }, { kind: "tear", text: "cut here" }), { kind: "blank", text: "" })
  }
}

function typedOut(cli: string, tape: Step[]): Paper {
  // The whole session, already typed, with the prompt waiting at the end (reduced motion shows only this)
  const paper = tape.filter((s) => s.kind !== "tear").reduce(apply, blankPaper(cli))
  return { ...paper, draft: "" }
}

// Live typing starts below the previous page, already printed and marked "cut here": the paper is never empty
const startPaper = (cli: string, tape: Step[]) => apply(typedOut(cli, tape), { delay: 0, kind: "tear" })

function Teletype({ cli }: { cli: string }) {
  const reduced = React.useContext(ReducedMotion)
  const tape = React.useMemo(() => buildTape(cli), [cli])
  const [paper, setPaper] = React.useState<Paper>(() => typedOut(cli, tape))
  const frameRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    if (reduced) {
      setPaper(typedOut(cli, tape))
      return
    }
    setPaper(startPaper(cli, tape))
    let index = 0
    let timer = 0
    let running = false
    let onScreen = typeof IntersectionObserver === "undefined"

    const tick = () => {
      timer = 0
      const step = tape[index]
      index = (index + 1) % tape.length
      setPaper((p) => apply(p, step))
      schedule()
    }
    const schedule = () => {
      if (running && !timer) timer = window.setTimeout(tick, tape[index].delay)
    }
    // Typing runs only while the terminal is on screen and the tab is visible
    const update = () => {
      const should = onScreen && !document.hidden
      if (should === running) return
      running = should
      if (running) schedule()
      else if (timer) {
        window.clearTimeout(timer)
        timer = 0
      }
    }
    let io: IntersectionObserver | undefined
    if (frameRef.current && typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver((entries) => {
        onScreen = entries[entries.length - 1].isIntersecting
        update()
      })
      io.observe(frameRef.current)
    }
    document.addEventListener("visibilitychange", update)
    update()
    return () => {
      running = false
      if (timer) window.clearTimeout(timer)
      io?.disconnect()
      document.removeEventListener("visibilitychange", update)
    }
  }, [reduced, tape, cli])

  const lastId = paper.rows.length ? paper.rows[paper.rows.length - 1].id : 0

  return (
    <figure className="relative m-0" aria-label={`Example terminal session that types ${TERMINAL_SESSIONS.length} commands and prints their output`}>
      <div
        ref={frameRef}
        aria-hidden="true"
        className="tl-lift bg-card overflow-hidden rounded-[calc(var(--radius)*0.6)] border border-foreground/80"
      >
        <div className="flex items-center justify-between gap-3 bg-foreground px-4 py-2 text-[0.7rem] tracking-[0.2em] text-background uppercase">
          <span className="truncate">tty1 · {cli}</span>
          <span className="flex shrink-0 items-center gap-2">
            <span className={cn("size-2 rounded-full bg-destructive", !reduced && "tl-blink")} />
            {reduced ? "Ready" : "Printing"}
          </span>
        </div>
        <div className="tl-feedpaper bg-card relative h-[18.5rem] overflow-hidden text-[0.76rem] sm:h-[22rem] sm:text-[0.86rem]">
          <div key={lastId} className={cn("absolute inset-x-0 bottom-0 flex flex-col", !reduced && "tl-feed")}>
            {paper.rows.map((row) => (
              <TerminalRow key={row.id} row={row} />
            ))}
            <div className={rowClass(paper.next)}>
              {paper.draft !== null ? (
                <span className="min-w-0 break-all whitespace-pre-wrap">
                  <span className="text-destructive">$ </span>
                  <span className="font-bold">{paper.draft}</span>
                  <span className={cn("tl-caret", !reduced && "tl-blink")} />
                </span>
              ) : (
                <span className={cn("tl-caret", !reduced && "tl-blink")} />
              )}
            </div>
          </div>
        </div>
      </div>
    </figure>
  )
}

const rowClass = (id: number) =>
  cn(
    "relative flex min-h-[1.75em] items-center px-[2.4em] leading-[1.75em]",
    Math.floor(id / 3) % 2 === 0 && "tl-band",
    id % 2 === 0 && "tl-hole",
  )

function TerminalRow({ row }: { row: Row }) {
  if (row.kind === "tear") {
    return (
      <div className={cn(rowClass(row.id), "gap-3 text-[0.85em] tracking-[0.3em] text-muted-foreground uppercase")}>
        <span className="h-px flex-1 border-t border-dashed border-muted-foreground/60" />
        {row.text}
        <span className="h-px flex-1 border-t border-dashed border-muted-foreground/60" />
      </div>
    )
  }
  return (
    <div className={rowClass(row.id)}>
      {row.kind === "head" ? (
        <span className="text-muted-foreground">{row.text}</span>
      ) : row.kind === "cmd" ? (
        <span className="min-w-0 break-all whitespace-pre-wrap">
          <span className="text-destructive">$ </span>
          <span className="font-bold">{row.text}</span>
        </span>
      ) : row.kind === "out" ? (
        <>
          <span className="min-w-0 shrink whitespace-pre-wrap text-muted-foreground">{row.text}</span>
          {row.mark ? (
            <>
              <span className="tl-leader mx-2 min-w-4 flex-1" />
              <span
                className={cn(
                  "shrink-0",
                  row.tone === "ok" && "font-bold",
                  row.tone === "skip" && "text-muted-foreground",
                  row.tone === "seal" &&
                    "rounded-[2px] border border-destructive px-1.5 text-[0.8em] leading-[1.5] tracking-widest text-destructive uppercase",
                )}
              >
                {row.mark}
              </span>
            </>
          ) : null}
        </>
      ) : null}
    </div>
  )
}

/* ---------- small pieces ---------- */

function Stamp({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn("tl-stamp", className)}>{children}</span>
}

function CopyLine({ command }: { command: string }) {
  const [copied, setCopied] = React.useState(false)
  React.useEffect(() => {
    if (!copied) return
    const t = window.setTimeout(() => setCopied(false), 1600)
    return () => window.clearTimeout(t)
  }, [copied])
  const copy = () => {
    try {
      void navigator.clipboard?.writeText(command).catch(() => {})
    } catch {
      /* clipboard unavailable: still confirm, the command is visible */
    }
    setCopied(true)
  }
  return (
    <div className="flex max-w-full items-stretch border border-dashed border-foreground/50 text-sm">
      <code className="flex min-w-0 items-center gap-2 overflow-x-auto px-3 py-2 whitespace-nowrap">
        <span className="text-destructive" aria-hidden="true">
          $
        </span>
        {command}
      </code>
      <button
        type="button"
        onClick={copy}
        className="shrink-0 border-l border-dashed border-foreground/50 px-3 text-xs tracking-[0.18em] uppercase transition-colors hover:bg-foreground hover:text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        aria-label={copied ? "Command copied" : `Copy command: ${command}`}
      >
        <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
      </button>
    </div>
  )
}

const buttonBase =
  "inline-flex min-h-11 items-center justify-center gap-2 text-sm font-bold tracking-[0.14em] uppercase transition-[transform,background-color,color] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:translate-y-px"
const buttonPrimary = cn(buttonBase, "tl-key-shadow rounded-[calc(var(--radius)*0.4)] bg-primary px-5 text-primary-foreground hover:-translate-y-0.5")
const buttonGhost = cn(buttonBase, "-ml-3 rounded-[calc(var(--radius)*0.4)] px-3 text-foreground hover:bg-foreground/5")

function SectionHead({ index, label, title, intro, seed }: { index: string; label: string; title: string; intro?: string; seed: number }) {
  return (
    <div className="mb-10 grid gap-4 lg:mb-14 lg:grid-cols-12 lg:items-end">
      <p className="text-xs tracking-[0.28em] text-muted-foreground uppercase lg:col-span-3 lg:pb-2">
        § {index} · {label}
      </p>
      <div className="lg:col-span-9">
        <h2 className="tl-ink text-3xl leading-[1.12] font-bold tracking-tight text-balance sm:text-4xl lg:text-[2.75rem]">
          <Typed text={title} seed={seed} />
        </h2>
        {intro ? <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">{intro}</p> : null}
      </div>
    </div>
  )
}

const CARD_TILT = ["-rotate-[0.6deg]", "rotate-[0.5deg]", "-rotate-[0.3deg]", "rotate-[0.4deg]", "-rotate-[0.5deg]", "rotate-[0.6deg]"]
const LETTER_TILT = ["-rotate-[0.8deg]", "rotate-[0.6deg] lg:translate-y-6", "-rotate-[0.4deg]"]

/* ---------- the page ---------- */

/*
 * Theme tokens come in two formats. shadcn themes for Tailwind CSS v4 keep whole colours
 * (--foreground: oklch(0.145 0 0)); themes for Tailwind CSS v3 keep bare HSL numbers
 * (--foreground: 222.2 84% 4.9%). The component checks the format after mount and wraps
 * the tokens in hsl() when needed, so its own colours work in both kinds of project.
 *
 * Light or dark is read from the tokens too: the lightness of the computed --background decides it
 * (data-tl-theme on the root). It is read again when the page switches theme: a class, data-theme or data-mode
 * change on the root or an ancestor, any attribute of <html> or <body>, a stylesheet change in <head>, a change
 * of the system colour scheme, or any other change of the resolved --background (seen by an invisible probe
 * through a CSS transition). A host that turns off all transitions and switches the theme only through the CSSOM
 * (insertRule, adoptedStyleSheets) must also touch a class, data-theme or data-mode, or the result stays stale.
 */
const HSL_TRIPLET = /^-?[\d.]+(?:deg|rad|grad|turn)?(?:\s+|\s*,\s*)-?[\d.]+%(?:\s+|\s*,\s*)-?[\d.]+%/
const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)

/** OKLab lightness (0 black … 1 white) of a computed CSS colour, or null when it cannot be told (unknown, transparent). */
function lightnessOf(computed: string): number | null {
  const m = /^([a-z-]+)\((.*)\)$/i.exec(computed.trim())
  if (!m) return null
  const fn = m[1].toLowerCase()
  const parts = m[2].split(/[\s,/]+/).filter(Boolean)
  const space = fn === "color" ? (parts.shift() ?? "") : fn
  const num = (s: string | undefined, scale = 1) =>
    s === undefined ? NaN : s.endsWith("%") ? parseFloat(s) / 100 : parseFloat(s) / scale
  const alpha = parts.length > 3 ? num(parts[3]) : 1
  if (!(alpha > 0.05)) return null
  if (fn === "oklch" || fn === "oklab") return num(parts[0])
  if (fn === "lab" || fn === "lch") return num(parts[0], 100)
  let rgb: number[]
  if (fn === "rgb" || fn === "rgba") rgb = parts.slice(0, 3).map((s) => num(s, 255))
  else if (/^(srgb|srgb-linear|display-p3|a98-rgb|rec2020|prophoto-rgb)$/.test(space)) rgb = parts.slice(0, 3).map((s) => num(s))
  else return null
  if (rgb.length < 3 || rgb.some((v) => Number.isNaN(v))) return null
  const [r, g, b] = space === "srgb-linear" ? rgb : rgb.map(toLinear)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const md = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return 0.2104542553 * l + 0.793617785 * md - 0.0040720468 * s
}

/** Theme switches also show up on these attributes of the root and its ancestors (on <html> and <body>: any attribute) */
const THEME_ATTRS = ["class", "data-theme", "data-mode"]

/*
 * Invisible probe whose colour is the host's --background (whole colour or bare HSL numbers). Its 1 ms transition
 * fires a transitionrun whenever the resolved colour changes, however the host switched it (a stylesheet loaded,
 * swapped or edited through the CSSOM, light-dark(), anything else). It takes no space and is never seen.
 */
const PROBE_STYLE: React.CSSProperties = {
  position: "absolute",
  top: 0,
  left: 0,
  width: 0,
  height: 0,
  overflow: "hidden",
  visibility: "hidden",
  pointerEvents: "none",
  color: "var(--background)",
  backgroundColor: "hsl(var(--background))",
  transition: "color 1ms linear, background-color 1ms linear",
}

/**
 * Returns tok(name, fallback?): a CSS colour for the theme token `--name` in the host project's format.
 * Also keeps data-tl-theme="dark" | "light" on the element, from the lightness of its --background.
 *
 * Re-read on: class / data-theme / data-mode of the root and its ancestors; any attribute of <html> and <body>
 * (where theme customizers write classes, data-* and inline tokens); stylesheets added, removed or edited in
 * <head>; the system colour scheme; the probe's transitionrun. All triggers of one frame are folded into a single
 * requestAnimationFrame, and nothing is recomputed while the raw tokens (and color-scheme) stay the same, so a host
 * that writes inline styles every frame costs one getComputedStyle read per frame and no probe work.
 */
function useThemeTokens(ref: React.RefObject<HTMLElement | null>, probeRef: React.RefObject<HTMLElement | null>) {
  const [hsl, setHsl] = React.useState(false)
  useIsomorphicLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    let last = ""
    const measure = (force: boolean) => {
      const style = getComputedStyle(el)
      const fg = style.getPropertyValue("--foreground").trim()
      const raw = style.getPropertyValue("--background").trim()
      // light-dark() and system colours resolve against color-scheme, so it belongs to the key
      const key = `${raw}|${fg}|${style.getPropertyValue("color-scheme")}`
      if (!force && key === last) return
      last = key
      setHsl(HSL_TRIPLET.test(fg))
      let lightness: number | null = null
      if (raw) {
        const probe = document.createElement("span")
        probe.style.color = HSL_TRIPLET.test(raw) ? `hsl(${raw})` : raw
        if (probe.style.color) {
          probe.style.display = "none"
          el.appendChild(probe)
          lightness = lightnessOf(getComputedStyle(probe).color)
          probe.remove()
        }
      }
      // Set here rather than through React state, so a theme switch shows in the same frame
      if (lightness === null) el.removeAttribute("data-tl-theme")
      else el.setAttribute("data-tl-theme", lightness < 0.5 ? "dark" : "light")
    }
    measure(true)

    let frame = 0
    let forced = false
    const schedule = (force = false) => {
      forced = forced || force
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        const f = forced
        forced = false
        measure(f)
      })
    }

    const observer = new MutationObserver((records) => {
      for (const record of records) {
        record.addedNodes.forEach((node) => {
          // a <link> stylesheet changes the tokens only once it has loaded
          if (node instanceof HTMLLinkElement) node.addEventListener("load", () => schedule(), { once: true })
        })
      }
      schedule()
    })
    const html = document.documentElement
    const body = document.body
    observer.observe(el, { attributes: true, attributeFilter: THEME_ATTRS })
    for (let node = el.parentElement; node; node = node.parentElement) {
      if (node === html || node === body) observer.observe(node, { attributes: true })
      else observer.observe(node, { attributes: true, attributeFilter: THEME_ATTRS })
    }
    if (document.head) {
      observer.observe(document.head, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["href", "media", "disabled", "rel"],
      })
    }

    const probe = probeRef.current
    // the probe's transition events are its own business: they do not bubble to the host (capture listeners still see them)
    const onProbe = (e: Event) => {
      e.stopPropagation()
      if (e.type === "transitionrun") schedule(true)
    }
    const probeEvents = ["transitionrun", "transitionstart", "transitionend", "transitioncancel"]
    probeEvents.forEach((type) => probe?.addEventListener(type, onProbe))

    const scheme = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-color-scheme: dark)") : null
    const onScheme = () => schedule(true)
    scheme?.addEventListener("change", onScheme)
    return () => {
      observer.disconnect()
      probeEvents.forEach((type) => probe?.removeEventListener(type, onProbe))
      scheme?.removeEventListener("change", onScheme)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [ref, probeRef])
  return React.useCallback(
    (name: string, fallback?: string) => {
      const value = fallback ? `var(--${name}, var(--${fallback}))` : `var(--${name})`
      return hsl ? `hsl(${value})` : value
    },
    [hsl],
  )
}


/**
 * Landing page of a fictional developer tool laid out like a typed document: monospace type on CSS paper, a teletype
 * terminal that types and prints by itself, index-card features, a numbered memo, typed letters, questions and a
 * stub-style call to action. Colours and fonts come from the theme tokens; light and dark ("carbon paper") themes.
 *
 * Dark mode follows the host's tokens: when --background is dark (a .dark class, [data-theme="dark"], a
 * prefers-color-scheme rule of the host, any other switch), the carbon look is on; with light tokens it is off,
 * whatever the system scheme. In server-rendered HTML, before the script runs, a .dark / [data-theme="dark"]
 * ancestor already shows the dark look; a host that turns dark only through prefers-color-scheme gets it at
 * hydration. On Tailwind CSS v3 themes (bare HSL tokens) the first paint before hydration shows the plain
 * background and card colours without the desk tint, paper grain, rules and shadows; they appear at hydration.
 */
export function TypewrittenLanding({ productName = DEFAULT_PRODUCT_NAME, tagline = DEFAULT_TAGLINE, className }: TypewrittenLandingProps) {
  const reduced = usePrefersReducedMotion()
  const product = productName.trim() || DEFAULT_PRODUCT_NAME
  const cli = cliOf(product)
  const [menuOpen, setMenuOpen] = React.useState(false)
  const menuId = React.useId()
  const rootRef = React.useRef<HTMLDivElement>(null)
  const probeRef = React.useRef<HTMLSpanElement>(null)
  const tok = useThemeTokens(rootRef, probeRef)
  const tokens = {
    "--tl-fg": tok("foreground"),
    "--tl-bg": tok("background"),
    "--tl-muted": tok("muted"),
    "--tl-card": tok("card"),
    "--tl-card-fg": tok("card-foreground"),
    "--tl-danger": tok("destructive"),
  } as React.CSSProperties

  React.useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [menuOpen])

  return (
    <ReducedMotion.Provider value={reduced}>
      <div ref={rootRef} style={tokens} className={cn("tl-root relative isolate min-h-[100svh] w-full overflow-x-clip bg-background font-mono text-foreground antialiased", className)}>
        <style>{STYLES}</style>
        <span ref={probeRef} aria-hidden="true" style={PROBE_STYLE} />

        {/* Navigation */}
        <header className="tl-desk-glass sticky top-0 z-30 border-b border-dashed border-foreground/25">
          <nav aria-label="Main" className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
            <a href="#" className="group flex items-center gap-3 rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
              <span aria-hidden="true" className="grid size-8 place-items-center border-2 border-foreground text-sm font-bold">
                {product.charAt(0).toUpperCase()}
              </span>
              <span className="text-sm font-bold tracking-[0.3em] uppercase">{product}</span>
            </a>
            <ul className="hidden items-center gap-7 text-sm md:flex">
              {NAV_LINKS.map((link) => (
                <li key={link.label}>
                  <a href={link.href} className="tl-under-hover rounded-[2px] py-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="flex items-center gap-2">
              <a href="#" className="hidden rounded-[2px] px-3 py-2 text-sm text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring sm:inline-block">
                Sign in
              </a>
              <a href="#" className={cn(buttonPrimary, "hidden min-h-9 text-xs sm:inline-flex")}>
                Get a copy
              </a>
              <button
                type="button"
                className="inline-flex min-h-10 items-center border border-foreground/60 px-3 text-xs tracking-[0.2em] uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:hidden"
                aria-expanded={menuOpen}
                aria-controls={menuId}
                onClick={() => setMenuOpen((v) => !v)}
              >
                {menuOpen ? "Close" : "Menu"}
              </button>
            </div>
          </nav>
          <div id={menuId} hidden={!menuOpen} className="border-t border-dashed border-foreground/25 md:hidden">
            <ul className="mx-auto flex max-w-6xl flex-col px-5 py-3 sm:px-8">
              {[...NAV_LINKS, { label: "Sign in", href: "#" }].map((link, i) => (
                <li key={link.label}>
                  <a href={link.href} onClick={() => setMenuOpen(false)} className="flex items-baseline gap-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-ring">
                    <span className="text-xs text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
                    {link.label}
                  </a>
                </li>
              ))}
              <li className="pt-2 pb-1 sm:hidden">
                <a href="#" onClick={() => setMenuOpen(false)} className={cn(buttonPrimary, "w-full")}>
                  Get a copy
                </a>
              </li>
            </ul>
          </div>
        </header>

        <main className="tl-grid mx-auto max-w-6xl">
          {/* Hero */}
          <section aria-labelledby="tl-hero-title" className="relative px-5 pt-10 pb-16 sm:px-8 sm:pt-14 lg:pt-16 lg:pb-24">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-dashed border-foreground/25 pb-3 text-xs tracking-[0.22em] text-muted-foreground uppercase">
              <span>File: {product}/{HERO.file}</span>
              <span>{HERO.revision} · Page 1 of 1</span>
            </div>
            <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
              <div className="lg:col-span-6">
                <Stamp className="-rotate-2 text-[0.68rem]">{HERO.notice}</Stamp>
                <h1 id="tl-hero-title" className="tl-ink mt-7 text-[2.35rem] leading-[1.06] font-bold tracking-tight sm:text-5xl lg:text-[3.55rem]">
                  <Typed text={HERO.heading} seed={1} />
                </h1>
                <p className="mt-6 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">{tagline}</p>
                <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                  <a href="#" className={buttonPrimary}>
                    {HERO.primaryLabel} {product}
                  </a>
                  <a href="#" className={buttonGhost}>
                    <span className="tl-under">{HERO.secondaryLabel}</span>
                    <span aria-hidden="true">→</span>
                  </a>
                </div>
                <div className="mt-8 max-w-md">
                  <CopyLine command={fill(CTA.install, cli, product)} />
                </div>
              </div>
              <div className="relative lg:col-span-6">
                <Teletype cli={cli} />
                <Stamp className="absolute -top-5 right-3 rotate-[7deg] bg-[var(--tl-paper)] text-xs sm:-right-3">
                  {HERO.stamp}
                </Stamp>
              </div>
            </div>
          </section>

          {/* Features: index cards */}
          <section aria-labelledby="tl-features" className="border-t border-dashed border-foreground/25 px-5 py-16 sm:px-8 lg:py-24">
            <div id="tl-features">
              <SectionHead index="02" label="Index" title="Six promises, filed on cards." intro="Each card is one thing the tool keeps doing, run after run. Nothing on this list needs a dashboard." seed={2} />
            </div>
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
              {FEATURES.map((f, i) => (
                <li key={f.code}>
                  <Reveal delay={(i % 3) * 90}>
                    <article className={cn("tl-sheet bg-card group relative h-full transition-transform duration-300 hover:-translate-y-1 hover:rotate-0 motion-reduce:transition-none", CARD_TILT[i % CARD_TILT.length])}>
                      <header className="tl-card-head flex items-baseline justify-between px-5 pt-4 pb-2.5 text-[0.7rem] tracking-[0.22em] text-muted-foreground uppercase">
                        <span>Card {String(i + 1).padStart(2, "0")} / {String(FEATURES.length).padStart(2, "0")}</span>
                        <span>{f.code}</span>
                      </header>
                      <div className="tl-ruled tl-ruled-half px-5 pt-[calc(var(--tl-row)*0.5)] pb-[calc(var(--tl-row)*1.5)]">
                        <h3 className="leading-[var(--tl-row)] font-bold tracking-[0.12em] uppercase">
                          <span className="tl-under">{f.title}</span>
                        </h3>
                        <p className="mt-[var(--tl-row)] text-[0.92rem] leading-[var(--tl-row)] text-foreground/80">{f.body}</p>
                      </div>
                      <Stamp className="absolute right-4 bottom-3 -rotate-6 text-[0.62rem]">{f.stamp}</Stamp>
                    </article>
                  </Reveal>
                </li>
              ))}
            </ul>
          </section>

          {/* How it works: a numbered memo */}
          <section aria-labelledby="tl-how" className="border-t border-dashed border-foreground/25 px-5 py-16 sm:px-8 lg:py-24">
            <div id="tl-how">
              <SectionHead index="03" label="Procedure" title="How it works, in four steps." seed={3} />
            </div>
            <Reveal>
              <article className="tl-sheet bg-card relative mx-auto max-w-4xl overflow-hidden">
                <span aria-hidden="true" className="absolute inset-y-0 left-8 w-px bg-destructive/40 sm:left-14" />
                <div className="relative py-8 pr-5 pl-12 sm:py-10 sm:pr-12 sm:pl-20">
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <p className="text-2xl font-bold tracking-[0.35em] uppercase sm:text-3xl">Memorandum</p>
                    <p className="text-sm text-muted-foreground">{MEMO.number}</p>
                  </div>
                  <dl className="mt-6 grid grid-cols-[4.5rem_1fr] gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[5.5rem_1fr]">
                    {[
                      ["To:", MEMO.to],
                      ["From:", MEMO.from],
                      ["Date:", MEMO.date],
                      ["Re:", MEMO.subject],
                    ].map(([k, v]) => (
                      <React.Fragment key={k}>
                        <dt className="tracking-[0.18em] text-muted-foreground uppercase">{k}</dt>
                        <dd className={cn("m-0", k === "Re:" && "font-bold")}>{v}</dd>
                      </React.Fragment>
                    ))}
                  </dl>
                  <div aria-hidden="true" className="mt-6 border-t-2 border-double border-foreground/40 pt-px" />
                  <ol className="mt-7 space-y-7 text-[0.95rem] leading-7">
                    {MEMO.steps.map((s, i) => (
                      <li key={s.title} className="grid grid-cols-[2.25rem_minmax(0,1fr)] sm:grid-cols-[3rem_minmax(0,1fr)]">
                        <span className="font-bold text-destructive">{i + 1}.</span>
                        <div>
                          <p>
                            <span className="tl-under font-bold">{s.title}</span> <span className="text-foreground/80">{s.body}</span>
                          </p>
                          <code className="mt-2 block w-fit max-w-full overflow-x-auto bg-foreground/[0.06] px-2 py-0.5 text-[0.85rem] whitespace-nowrap">
                            {fill(s.code, cli, product)}
                          </code>
                        </div>
                      </li>
                    ))}
                  </ol>
                  <div className="mt-10 flex flex-wrap items-end justify-between gap-6">
                    <p className="tl-sign text-lg">{MEMO.signature}</p>
                    <Stamp className="rotate-[-8deg] text-sm">Approved</Stamp>
                  </div>
                </div>
              </article>
            </Reveal>
          </section>

          {/* Testimonials: typed letters */}
          <section aria-labelledby="tl-letters" className="border-t border-dashed border-foreground/25 px-5 py-16 sm:px-8 lg:py-24">
            <div id="tl-letters">
              <SectionHead index="04" label="Correspondence" title="Letters from the field." intro="Short notes from people who run it every week. Kept on file, unedited." seed={4} />
            </div>
            <ul className="grid gap-8 lg:grid-cols-3">
              {LETTERS.map((l, i) => (
                <li key={l.name}>
                  <Reveal delay={i * 110}>
                    <figure className={cn("tl-sheet bg-card tl-fold relative m-0 px-6 py-7", LETTER_TILT[i % LETTER_TILT.length])}>
                      <p className="text-right text-xs tracking-[0.18em] text-muted-foreground uppercase">{l.date}</p>
                      <blockquote className="mt-4 text-[0.92rem] leading-7">
                        <p>{fill(l.greeting, cli, product)}</p>
                        <p className="mt-3 text-foreground/85">{l.body}</p>
                      </blockquote>
                      <figcaption className="mt-5 text-sm">
                        <span className="block text-muted-foreground">{l.closing}</span>
                        <span aria-hidden="true" className="tl-sign mt-1 block text-xl">
                          {l.signature}
                        </span>
                        <span className="mt-2 block border-t border-dashed border-foreground/30 pt-2 font-bold">{l.name}</span>
                        <span className="block text-xs leading-5 text-muted-foreground">{l.role}</span>
                      </figcaption>
                      {l.stamp ? <Stamp className="absolute top-5 left-5 -rotate-[10deg] text-[0.62rem]">{l.stamp}</Stamp> : null}
                    </figure>
                  </Reveal>
                </li>
              ))}
            </ul>
          </section>

          {/* FAQ */}
          <section aria-labelledby="tl-faq" className="border-t border-dashed border-foreground/25 px-5 py-16 sm:px-8 lg:py-24">
            <div id="tl-faq">
              <SectionHead index="05" label="Questions" title="Questions, answered on paper." seed={5} />
            </div>
            <Reveal className="mx-auto max-w-4xl">
              <div className="tl-sheet bg-card divide-y divide-dashed divide-foreground/20">
                {FAQ.map((item, i) => (
                  <details key={item.q} className="group" open={i === 0}>
                    <summary className="flex cursor-pointer list-none items-start gap-4 px-5 py-5 text-[0.95rem] font-bold transition-colors hover:bg-foreground/[0.03] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-8 [&::-webkit-details-marker]:hidden">
                      <span className="shrink-0 text-xs leading-6 font-normal tracking-[0.18em] text-muted-foreground">Q.{String(i + 1).padStart(2, "0")}</span>
                      <span className="flex-1 leading-6">{item.q}</span>
                      <span aria-hidden="true" className="shrink-0 leading-6 text-destructive">
                        <span className="group-open:hidden">[+]</span>
                        <span className="hidden group-open:inline">[–]</span>
                      </span>
                    </summary>
                    <div className="flex gap-4 px-5 pb-6 text-[0.92rem] leading-7 text-foreground/80 sm:px-8">
                      <span aria-hidden="true" className="shrink-0 text-xs leading-7 tracking-[0.18em] text-muted-foreground">A.&nbsp;&nbsp;</span>
                      <p className="max-w-2xl">{item.a}</p>
                    </div>
                  </details>
                ))}
              </div>
            </Reveal>
          </section>

          {/* Call to action: a ticket with a stub */}
          <section aria-labelledby="tl-cta" className="border-t border-dashed border-foreground/25 px-5 py-16 sm:px-8 lg:py-24">
            <Reveal>
              <div className="tl-sheet bg-card tl-ticket relative grid lg:grid-cols-12">
                <div className="relative px-6 py-10 sm:px-10 lg:col-span-9 lg:py-14">
                  <p className="text-xs tracking-[0.28em] text-muted-foreground uppercase">§ 06 · {CTA.label}</p>
                  <h2 id="tl-cta" className="tl-ink mt-5 text-3xl leading-[1.1] font-bold tracking-tight sm:text-4xl lg:text-5xl">
                    <Typed text={CTA.heading} seed={6} />
                  </h2>
                  <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground">{CTA.body}</p>
                  <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                    <a href="#" className={buttonPrimary}>
                      {CTA.primaryLabel} {product}
                    </a>
                    <a href="#" className={buttonGhost}>
                      <span className="tl-under">{CTA.secondaryLabel}</span>
                    </a>
                  </div>
                  <div className="mt-8 max-w-md">
                    <CopyLine command={fill(CTA.install, cli, product)} />
                  </div>
                </div>
                <div className="tl-stub relative flex flex-row items-center justify-between gap-4 border-t-2 border-dashed border-foreground/30 px-6 py-6 sm:px-10 lg:col-span-3 lg:flex-col lg:items-start lg:justify-center lg:border-t-0 lg:border-l-2 lg:px-8">
                  <div>
                    <p className="text-xs tracking-[0.22em] text-muted-foreground uppercase">Keep this stub</p>
                    <p className="mt-2 text-xl font-bold tracking-[0.12em]">{CTA.stub}</p>
                  </div>
                  <Stamp className="rotate-[-12deg] text-base lg:mt-6">{CTA.stamp}</Stamp>
                </div>
              </div>
            </Reveal>
          </section>
        </main>

        {/* Footer */}
        <footer className="border-t border-dashed border-foreground/25">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-12">
            <div className="md:col-span-4">
              <p className="text-sm font-bold tracking-[0.3em] uppercase">{product}</p>
              <p className="mt-3 max-w-xs text-sm leading-6 text-muted-foreground">{tagline}</p>
            </div>
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-8">
              {FOOTER_COLUMNS.map((col) => (
                <div key={col.title}>
                  <p className="text-xs tracking-[0.25em] text-muted-foreground uppercase">{col.title}</p>
                  <ul className="mt-3 space-y-2 text-sm">
                    {col.links.map((label) => (
                      <li key={label}>
                        <a href="#" className="tl-under-hover rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                          {label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-dashed border-foreground/20 px-5 py-6 text-xs text-muted-foreground sm:px-8">
            <span>© 2026 {product}</span>
            <span>{FOOTER_NOTE}</span>
          </div>
        </footer>
      </div>
    </ReducedMotion.Provider>
  )
}

export default TypewrittenLanding

/* ---------- paper, ink and stamps: CSS only, every colour from the theme tokens ---------- */

/*
 * Dark ("carbon paper") look. It follows the host's tokens: data-tl-theme="dark" on the root, set after mount from
 * the lightness of --background. Before that (server HTML, first paint) a .dark or [data-theme="dark"] ancestor, or
 * that class or attribute on the template root itself, turns it on, unless the tokens have since been read as light.
 * The system colour scheme alone does not: a page whose tokens stay light keeps the light look.
 */
const DARK_SCOPE = `:is(.dark,[data-theme="dark"])`
function dark(selector: string, body: string) {
  const tail = selector === ".tl-root" ? "" : ` ${selector}`
  const roots = [
    `.tl-root[data-tl-theme="dark"]`,
    `${DARK_SCOPE} .tl-root:not([data-tl-theme="light"])`,
    `.tl-root${DARK_SCOPE}:not([data-tl-theme="light"])`,
  ]
  return `${roots.map((root) => root + tail).join(",")}{${body}}`
}

/*
 * Large surfaces take their base colour from Tailwind utilities (bg-background on the root, bg-card on the sheets),
 * which the host's Tailwind config resolves in either token format. The desk and paper tints derived from the tokens
 * lie on top of it as a solid image layer, so they cover the base exactly once the token format is known.
 */
const STYLES = `
.tl-root{
  --tl-row:1.75rem;
  --tl-stamp:var(--tl-danger);
  --tl-desk:color-mix(in oklab,var(--tl-muted) 70%,var(--tl-bg));
  --tl-paper:var(--tl-card);
  --tl-grain:color-mix(in oklab,var(--tl-fg) 9%,transparent);
  --tl-rule:color-mix(in oklab,var(--tl-fg) 8%,transparent);
  --tl-shade:color-mix(in oklab,black 20%,transparent);
  background-image:
    radial-gradient(var(--tl-grain) 0.55px,transparent 0.9px),
    radial-gradient(var(--tl-grain) 0.5px,transparent 0.85px),
    radial-gradient(120% 70% at 50% 0%,color-mix(in oklab,var(--tl-bg) 70%,transparent),transparent 70%),
    linear-gradient(var(--tl-desk),var(--tl-desk));
  background-size:7px 7px,11px 13px,100% 100%,100% 100%;
  background-position:0 0,3px 5px,0 0,0 0;
}
${dark(".tl-root", `  --tl-desk:color-mix(in oklab,var(--tl-muted) 38%,var(--tl-bg));
  --tl-paper:var(--tl-bg);
  --tl-grain:color-mix(in oklab,var(--tl-fg) 7%,transparent);
  --tl-rule:color-mix(in oklab,var(--tl-fg) 7%,transparent);
  --tl-shade:color-mix(in oklab,black 60%,transparent);`)}
.tl-desk-glass{background-color:color-mix(in oklab,var(--tl-desk) 88%,transparent);backdrop-filter:blur(6px)}
.tl-grid{border-inline:1px dashed color-mix(in oklab,var(--tl-fg) 14%,transparent)}
.tl-ink{text-shadow:0 0 0.035em color-mix(in oklab,currentColor 60%,transparent)}
${dark(".tl-ink", `text-shadow:0 0 0.025em color-mix(in oklab,currentColor 40%,transparent)`)}
.tl-sheet{
  position:relative;
  color:var(--tl-card-fg);
  border:1px solid color-mix(in oklab,var(--tl-fg) 12%,transparent);
  box-shadow:0 1px 0 color-mix(in oklab,var(--tl-fg) 6%,transparent),0 22px 40px -30px var(--tl-shade);
  background-image:
    radial-gradient(var(--tl-grain) 0.5px,transparent 0.8px),
    radial-gradient(circle at 15% 10%,color-mix(in oklab,var(--tl-fg) 3%,transparent),transparent 45%),
    linear-gradient(var(--tl-paper),var(--tl-paper));
  background-size:9px 9px,100% 100%,100% 100%;
}
${dark(".tl-sheet", `  color:var(--tl-fg);
  background-image:
    radial-gradient(var(--tl-grain) 0.5px,transparent 0.8px),
    radial-gradient(circle at 85% 15%,color-mix(in oklab,var(--tl-fg) 5%,transparent),transparent 50%),
    radial-gradient(circle at 10% 90%,color-mix(in oklab,var(--tl-fg) 4%,transparent),transparent 40%),
    linear-gradient(var(--tl-paper),var(--tl-paper));
  background-size:9px 9px,100% 100%,100% 100%,100% 100%;`)}
.tl-lift{background-image:linear-gradient(var(--tl-paper),var(--tl-paper));box-shadow:0 30px 60px -36px var(--tl-shade),0 2px 0 color-mix(in oklab,var(--tl-fg) 8%,transparent)}
.tl-ruled{
  background-image:linear-gradient(to bottom,transparent calc(var(--tl-row) - 1px),var(--tl-rule) calc(var(--tl-row) - 1px),var(--tl-rule) var(--tl-row));
  background-size:100% var(--tl-row);
}
.tl-ruled-half{background-position:0 calc(var(--tl-row)*0.5)}
.tl-card-head{border-bottom:3px double color-mix(in oklab,var(--tl-stamp) 55%,transparent)}
.tl-under{
  background-image:linear-gradient(to right,currentColor 70%,transparent 70%);
  background-size:0.6em 1.5px;background-repeat:repeat-x;background-position:0 100%;padding-bottom:0.12em;
}
.tl-under-hover{background-image:linear-gradient(to right,currentColor 70%,transparent 70%);background-size:0.6em 0;background-repeat:repeat-x;background-position:0 100%;transition:background-size .2s}
.tl-under-hover:hover,.tl-under-hover:focus-visible{background-size:0.6em 1.5px}
.tl-leader{align-self:center;height:0;border-bottom:2px dotted color-mix(in oklab,var(--tl-fg) 28%,transparent)}
.tl-sign{transform:rotate(-2deg) skewX(-10deg);transform-origin:left bottom;letter-spacing:0.04em;color:color-mix(in oklab,var(--tl-fg) 85%,var(--tl-stamp))}
.tl-fold::before,.tl-fold::after{content:"";position:absolute;left:0;right:0;height:1px;pointer-events:none;background:linear-gradient(to right,transparent,color-mix(in oklab,var(--tl-fg) 10%,transparent) 15%,color-mix(in oklab,var(--tl-fg) 10%,transparent) 85%,transparent)}
.tl-fold::before{top:33.3%}.tl-fold::after{top:66.6%}
.tl-stamp{
  display:inline-flex;align-items:center;gap:.5em;white-space:nowrap;
  color:var(--tl-stamp);border:2px solid currentColor;outline:1px solid currentColor;outline-offset:2px;border-radius:3px;
  padding:.42em .75em;font-weight:700;letter-spacing:.2em;text-transform:uppercase;line-height:1;
  opacity:.88;
  -webkit-mask-image:radial-gradient(circle,transparent .6px,#000 1.1px);mask-image:radial-gradient(circle,transparent .6px,#000 1.1px);
  -webkit-mask-size:5px 6px;mask-size:5px 6px;
}
.tl-ticket{overflow:hidden}
.tl-stub{background-image:repeating-linear-gradient(135deg,transparent 0 9px,color-mix(in oklab,var(--tl-fg) 4%,transparent) 9px 10px)}
.tl-key-shadow{box-shadow:0 3px 0 color-mix(in oklab,var(--tl-fg) 35%,transparent)}
.tl-key-shadow:active{box-shadow:0 1px 0 color-mix(in oklab,var(--tl-fg) 35%,transparent)}
.tl-feedpaper{background-image:linear-gradient(var(--tl-paper),var(--tl-paper))}
.tl-feedpaper::before,.tl-feedpaper::after{content:"";position:absolute;top:0;bottom:0;width:0;border-left:1px dashed color-mix(in oklab,var(--tl-fg) 20%,transparent);z-index:1}
.tl-feedpaper::before{left:1.8em}.tl-feedpaper::after{right:1.8em}
.tl-band{background-color:color-mix(in oklab,var(--tl-muted) 75%,transparent)}
${dark(".tl-band", `background-color:color-mix(in oklab,var(--tl-muted) 45%,transparent)`)}
.tl-hole::before,.tl-hole::after{
  content:"";position:absolute;top:50%;width:.7em;height:.7em;margin-top:-.35em;border-radius:999px;
  background:var(--tl-desk);box-shadow:inset 0 1px 1.5px color-mix(in oklab,var(--tl-fg) 30%,transparent);
}
.tl-hole::before{left:.55em}.tl-hole::after{right:.55em}
.tl-caret{display:inline-block;width:.62em;height:1.15em;margin-left:.08em;vertical-align:-.2em;background:currentColor}
.tl-blink{animation:tl-blink 1.05s steps(1,end) infinite}
.tl-feed{animation:tl-feed .18s ease-out}
@keyframes tl-blink{0%,55%{opacity:1}56%,100%{opacity:0}}
@keyframes tl-feed{from{transform:translateY(1.75em)}to{transform:translateY(0)}}
@media (prefers-reduced-motion:reduce){.tl-blink,.tl-feed{animation:none}}
`

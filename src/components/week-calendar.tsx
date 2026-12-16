import * as React from "react"
import { AlertTriangle, CalendarDays, CircleCheck, CalendarRange, Check, ChevronDown, ChevronLeft, ChevronRight, Copy, DollarSign, LayoutGrid, List, Minus, PanelRight, Plus, Settings, Smartphone, X } from "lucide-react"
import { toast } from "sonner"

import { LogPopover } from "@/components/log-popover"
import { fixedText, leftText, useReview, useReviewCount } from "@/components/review-pane"
import { defaultFix, effectOf, titleOf, type Problem } from "@/review"
import { actions, getState, nowValue } from "@/store"
import { setUI, useUI } from "@/ui"
import { WEEK_NO, YESTERDAY } from "@/data"
import {
  DAY,
  DAYS,
  TODAY,
  endOf,
  fmtClock,
  fmtDuration,
  loggedOnDay,
  earnedOnDay,
  fmtUSD,
  descOf,
  overlaps,
  plannedOnDay,
  projectOf,
  clientOf,
  type TimeBlock,
  type TimeLog,
} from "@/data"
import { useNow, useStore } from "@/store"
import { cn } from "@/lib/utils"

const BASE_PX = 60
const ZOOM_PX = 132
const HOURS = Array.from({ length: 24 }, (_, i) => i)
const RANGES = { Day: [1], "3 Days": [0, 1, 2], Week: [0, 1, 2, 3, 4, 5, 6] } as const
type Range = keyof typeof RANGES

export type ViewMode = "calendar" | "list"

export function Toolbar({ mode, setMode, range, setRange }: { mode: ViewMode; setMode: (m: ViewMode) => void; range?: Range; setRange?: (r: Range) => void }) {
  const [open, setOpen] = React.useState(false)
  return (
    <div className="flex items-center gap-2 px-6 pb-3 whitespace-nowrap @max-2xl:px-4">
      <div className="flex items-center rounded-lg border">
        <button className="grid size-9 place-items-center" aria-label="Previous">
          <ChevronLeft className="size-4" />
        </button>
        <span className="flex items-center gap-2 px-3 text-sm">
          <CalendarDays className="size-4" /> <span className="@max-xl:sr-only">This week</span> <span className="hidden text-muted-foreground @3xl:inline">• W{WEEK_NO}</span>
        </span>
        <button className="grid size-9 place-items-center" aria-label="Next">
          <ChevronRight className="size-4" />
        </button>
      </div>
      <div className="ml-auto flex items-center gap-2">
        {mode === "calendar" && range && setRange && (
          <div className="relative">
            <button onClick={() => setOpen((o) => !o)} className="flex h-9 items-center gap-2 rounded-lg border px-3 text-sm font-medium">
              {range} <ChevronDown className="size-4" />
            </button>
            {open && (
              <div className="absolute right-0 z-30 mt-1 w-32 rounded-lg border bg-popover p-1 shadow-md">
                {(Object.keys(RANGES) as Range[]).map((r) => (
                  <button
                    key={r}
                    onClick={() => {
                      setRange(r)
                      setOpen(false)
                    }}
                    className={cn("block w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted", r === range && "text-[var(--tg-accent)]")}
                  >
                    {r}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        <div className="flex h-9 items-center overflow-hidden rounded-lg border text-sm">
          <button className="grid h-full w-10 place-items-center text-muted-foreground @max-2xl:hidden" aria-label="Calendar">
            <CalendarRange className="size-4" />
          </button>
          <button
            onClick={() => setMode("calendar")}
            className={cn("flex h-full items-center gap-1.5 px-3", mode === "calendar" ? "bg-[var(--tg-accent-soft)] text-[var(--tg-accent-ink)]" : "text-muted-foreground")}
          >
            <CalendarDays className="size-4" /> <span className="@max-xl:sr-only">Split</span>
          </button>
          <button
            aria-label="List"
            onClick={() => setMode("list")}
            className={cn("flex h-full items-center gap-1.5 px-3", mode === "list" ? "bg-[var(--tg-accent-soft)] text-[var(--tg-accent-ink)]" : "text-muted-foreground")}
          >
            <List className="size-4" /> {mode === "list" && "List"}
          </button>
          <span className="grid h-full w-10 place-items-center text-muted-foreground @max-2xl:hidden">
            <LayoutGrid className="size-4" />
          </span>
        </div>
        <Settings className="size-5 text-muted-foreground @max-2xl:hidden" aria-hidden />
        <PaneToggle />
      </div>
    </div>
  )
}

// Once a day is confirmed, this green chip is all that's left of the review. Click it to reopen the day.
function ConfirmedChip({ day }: { day: number }) {
  const [open, setOpen] = React.useState(false)
  const ref = React.useRef<HTMLSpanElement>(null)
  React.useEffect(() => {
    if (!open) return
    const away = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    document.addEventListener("mousedown", away)
    document.addEventListener("keydown", esc)
    return () => {
      document.removeEventListener("mousedown", away)
      document.removeEventListener("keydown", esc)
    }
  }, [open])
  return (
    <span ref={ref} className="relative ml-auto">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`${DAYS[day].long} confirmed, ready to bill`}
        className="flex items-center gap-1 rounded-md bg-[var(--tg-success-bg)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--tg-success-fg)]"
      >
        <CircleCheck className="size-3.5" aria-hidden /> Confirmed
      </button>
      {open && (
        <span className="absolute top-full right-0 z-30 mt-1 block w-52 rounded-lg border bg-popover p-3 text-xs shadow-md">
          <span className="block font-semibold">Ready to bill</span>
          <span className="block text-muted-foreground">Web and phone show the same. Editing it reopens it.</span>
          <button
            onClick={() => {
              actions.unlockDay(day)
              setOpen(false)
            }}
            className="mt-2 min-h-8 w-full rounded-md border font-medium"
          >
            Reopen {DAYS[day].long}
          </button>
        </span>
      )}
    </span>
  )
}

function PaneToggle() {
  const ui = useUI()
  const count = useReviewCount()
  return (
    <button
      onClick={() => setUI({ paneOpen: !ui.paneOpen })}
      aria-label={`${ui.paneOpen ? "Close" : "Open"} side pane${count ? `, ${count} to review` : ""}`}
      className={cn("relative grid size-9 place-items-center rounded-lg", ui.paneOpen ? "bg-[var(--tg-accent-soft)] text-[var(--tg-accent-ink)]" : "text-muted-foreground hover:bg-muted")}
    >
      <PanelRight className="size-5" />
      {count > 0 && (
        <span className="absolute -top-1 -right-1 grid min-w-4 place-items-center rounded-full bg-[var(--tg-stop-ink)] px-1 text-[11px] font-semibold text-white">{count}</span>
      )}
    </button>
  )
}

export function WeekTotals({ logs, planned, now }: { logs: TimeLog[]; planned: TimeBlock[]; now: number }) {
  const logged = DAYS.reduce((s, _, d) => s + loggedOnDay(logs, d, now), 0)
  const plan = DAYS.reduce((s, _, d) => s + plannedOnDay(planned, d), 0)
  const max = Math.max(logged, plan, 1)
  const hasOverlap = logs.some((a) => logs.some((b) => overlaps(a, b, now)))
  return (
    <div className="flex items-center gap-3 border-y bg-sidebar px-6 py-2 text-xs">
      <span className="text-muted-foreground">Logged</span>
      <div className="h-1.5 flex-1 rounded-full bg-black/5">
        <div className="h-full rounded-full bg-[var(--tg-project)]" style={{ width: `${(logged / max) * 100}%` }} />
      </div>
      <span className="flex items-center gap-1 font-medium text-[var(--tg-accent)] tabular-nums">
        {hasOverlap && <Copy className="size-3" />} {fmtDuration(logged)}
      </span>
      <span className="ml-3 text-muted-foreground">Planned</span>
      <div className="h-1.5 w-40 rounded-full bg-black/5">
        <div className="h-full rounded-full bg-[var(--tg-project)]" style={{ width: `${(plan / max) * 100}%` }} />
      </div>
      <span className="font-medium tabular-nums">{fmtDuration(plan)}</span>
      <span className="ml-3 text-muted-foreground">View reports ›</span>
    </div>
  )
}

export function WeekCalendar({ range }: { range: Range }) {
  const { logs, planned } = useStore()
  const now = useNow()
  const ui = useUI()
  const reviewY = useReview(YESTERDAY)
  const reviewT = useReview(TODAY)
  const reviewOf = (d: number) => (d === YESTERDAY ? reviewY : d === TODAY ? reviewT : null)
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const visible = RANGES[range]
  // Zoomed in while the review points at a problem, unless the person zooms out
  const [override, setOverride] = React.useState<{ at: number; value: boolean } | null>(null)
  const focusAt = ui.focus?.at ?? 0
  const zoomed = override && override.at === focusAt ? override.value : !!ui.focus
  const setZoomed = (value: boolean) => setOverride({ at: focusAt, value })
  const HOUR_PX = zoomed ? ZOOM_PX : BASE_PX

  React.useEffect(() => {
    scrollRef.current?.scrollTo({ top: BASE_PX * 12 })
  }, [])

  // The review zooms the calendar to a problem, so short logs and ones near midnight are easy to see
  React.useEffect(() => {
    if (!ui.focus) return
    const top = (((ui.focus.start % DAY) / 60) * ZOOM_PX) - 60
    requestAnimationFrame(() => scrollRef.current?.scrollTo({ top: Math.max(0, top), behavior: "smooth" }))
  }, [ui.focus?.at]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <WeekTotals logs={logs} planned={planned} now={now} />

      <div className="flex border-b pr-3">
        <div className="flex w-16 shrink-0 items-center justify-center gap-0.5 text-muted-foreground">
          <button aria-label="Zoom out" onClick={() => setZoomed(false)} className={cn("grid size-6 place-items-center rounded hover:bg-muted", !zoomed && "opacity-40")}>
            <Minus className="size-3.5" />
          </button>
          <button aria-label="Zoom in" onClick={() => setZoomed(true)} className={cn("grid size-6 place-items-center rounded hover:bg-muted", zoomed && "opacity-40")}>
            <Plus className="size-3.5" />
          </button>
        </div>
        {visible.map((i) => {
          const d = DAYS[i]
          const lg = loggedOnDay(logs, i, now)
          const pl = plannedOnDay(planned, i)
          const dayLogs = logs.filter((l) => l.start < (i + 1) * DAY && endOf(l, now) > i * DAY)
          const hasOverlap = dayLogs.some((a) => dayLogs.some((b) => overlaps(a, b, now)))
          const earned = earnedOnDay(logs, i, now)
          const rv = reviewOf(i)
          const flagged = !!rv && rv.problems.length > 0
          const locked = !!rv && rv.locked
          return (
            <div key={d.short} className="flex flex-1 items-center gap-2 border-l px-3 py-2.5">
              <span
                className={cn(
                  "grid size-10 place-items-center rounded-full text-2xl",
                  i === TODAY && "bg-[var(--tg-accent-soft)] text-[var(--tg-accent-ink)]"
                )}
              >
                {d.date}
              </span>
              <div className="leading-tight">
                <p className={cn("text-sm font-medium", i === TODAY && "text-[var(--tg-accent)]")}>{d.short}</p>
                <p className="flex items-center gap-1 text-xs tabular-nums text-muted-foreground">
                  {hasOverlap && <Copy className="size-3 text-[var(--tg-accent)]" />}
                  <span className={lg ? "text-[var(--tg-accent)]" : ""}>{lg ? fmtDuration(lg) : "–"}</span> / {pl ? fmtDuration(pl) : "–"}
                  {earned > 0 && <span className="font-medium text-foreground"> · {fmtUSD(earned)}</span>}
                </p>
              </div>
              {lg > DAY && (
                <span className="flex items-center gap-1 rounded-md bg-[var(--tg-warn-bg)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--tg-warn-fg)]">
                  <AlertTriangle className="size-3" /> Over 24h
                </span>
              )}
              {flagged && (
                <button onClick={() => setUI({ paneOpen: true })} className="ml-auto flex items-center gap-1 rounded-md bg-[var(--tg-warn-bg)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--tg-warn-fg)]">
                  <AlertTriangle className="size-3" /> {rv?.problems.length} to review
                </button>
              )}
              {locked && <ConfirmedChip day={i} />}
            </div>
          )
        })}
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto pr-3">
        <div className="relative flex" style={{ height: HOUR_PX * 24 }}>
          <div className="w-16 shrink-0">
            {HOURS.map((h) => (
              <div key={h} className="relative text-right text-[11px] text-muted-foreground" style={{ height: HOUR_PX }}>
                {h > 0 && <span className="absolute -top-2 right-2">{fmtClock(h * 60).replace(":00", ":00")}</span>}
              </div>
            ))}
          </div>
          {visible.map((i) => (
            <DayColumn
              key={i}
              day={i}
              logs={logs}
              planned={planned}
              now={now}
              showLabels={visible.length <= 3}
              hourPx={HOUR_PX}
              problems={reviewOf(i)?.problems ?? []}
              focusId={ui.focus?.id ?? null}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function DayColumn({
  day,
  logs,
  planned,
  now,
  showLabels,
  hourPx: HOUR_PX,
  problems,
  focusId,
}: {
  day: number
  logs: TimeLog[]
  planned: TimeBlock[]
  now: number
  showLabels: boolean
  hourPx: number
  problems: Problem[]
  focusId: string | null
}) {
  const dayStart = day * DAY
  const dayEnd = dayStart + DAY
  const dayLogs = logs.filter((l) => l.start < dayEnd && endOf(l, now) > dayStart)
  const dayBlocks = planned.filter((b) => b.start < dayEnd && b.end > dayStart)

  const lanes: TimeLog[][] = []
  const laneOf = new Map<string, number>()
  ;[...dayLogs]
    .sort((a, b) => a.start - b.start)
    .forEach((l) => {
      let lane = lanes.findIndex((ls) => ls.every((x) => !overlaps(x, l, now)))
      if (lane === -1) {
        lanes.push([])
        lane = lanes.length - 1
      }
      lanes[lane].push(l)
      laneOf.set(l.id, lane)
    })
  const laneCount = Math.max(1, lanes.length)
  const showNow = now >= dayStart && now < dayEnd

  return (
    <div className={cn("relative flex flex-1 border-l", day === TODAY && "bg-[var(--tg-accent-soft)]/20")}>
      {HOURS.map((h) => (
        <div key={h} className="absolute inset-x-0 border-t border-border/70" style={{ top: h * HOUR_PX }} />
      ))}

      <div
        className="relative w-1/2"
        onClick={(e) => {
          if (e.target !== e.currentTarget) return
          const rect = e.currentTarget.getBoundingClientRect()
          const mins = Math.round((((e.clientY - rect.top) / HOUR_PX) * 60) / 15) * 15
          const start = dayStart + mins
          const id = actions.addLog({ description: "", projectId: null, start, end: start + 60, billable: false, device: "laptop" })
          setUI({ openLogId: id })
        }}
        title="Click to add a time log"
      >
        {showLabels && <ColLabel text="LOGGED" />}
        {dayLogs.map((l) => {
          const s = Math.max(l.start, dayStart) - dayStart
          const e = Math.min(endOf(l, now), dayEnd) - dayStart
          const lane = laneOf.get(l.id) ?? 0
          const hasOverlap = dayLogs.some((o) => overlaps(o, l, now))
          const isRunning = l.end === null
          const project = projectOf(l.projectId)
          const color = project?.color ?? "#757073"
          return (
            <LogPopover key={l.id} log={l}>
              <button
                className="absolute flex flex-col items-stretch justify-start overflow-hidden rounded-md px-1.5 py-1 text-left text-[11px] leading-tight text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)] hover:brightness-110"
                style={{
                  top: (s / 60) * HOUR_PX + 1,
                  height: Math.max(20, ((e - s) / 60) * HOUR_PX - 2),
                  left: `calc(${(lane / laneCount) * 100}% + 2px)`,
                  width: `calc(${100 / laneCount}% - 4px)`,
                  background: isRunning
                    ? `repeating-linear-gradient(135deg, ${color}, ${color} 7px, color-mix(in oklab, ${color} 80%, white) 7px, color-mix(in oklab, ${color} 80%, white) 14px)`
                    : color,
                }}
              >
                <p className="flex items-center gap-1 font-semibold">
                  {hasOverlap && <Copy className="size-3 shrink-0" aria-label="Overlaps another log" />}
                  <span className={cn("truncate", !l.description && "font-medium italic")}>{descOf(l)}</span>
                </p>
                <p className="truncate">{project?.name}</p>
                <p className="mt-0.5 flex items-center gap-1">
                  <span className="truncate">{isRunning ? "Running" : fmtDuration(e - s)}</span>
                  {l.device === "phone" && <Smartphone className="size-3 shrink-0" />}
                  {l.billable && <DollarSign className="ml-auto size-3 shrink-0" />}
                </p>
              </button>
            </LogPopover>
          )
        })}
      </div>

      <div className="relative w-1/2 border-l border-dashed border-border">
        {showLabels && <ColLabel text="PLANNED" />}
        {dayBlocks.map((b) => {
          const s = Math.max(b.start, dayStart) - dayStart
          const e = Math.min(b.end, dayEnd) - dayStart
          const project = projectOf(b.projectId)
          return (
            <div
              key={b.id}
              className="absolute inset-x-0.5 overflow-hidden rounded-md bg-[var(--tg-planned-bg)] px-1.5 py-1 text-[11px] leading-tight text-[var(--tg-planned-fg)]"
              style={{ top: (s / 60) * HOUR_PX + 1, height: ((e - s) / 60) * HOUR_PX - 2 }}
            >
              <p className="truncate font-semibold">{b.description || "Planned"}</p>
              <p className="truncate">
                {project?.name} · {clientOf(project)?.name}
              </p>
              <p className="absolute bottom-1 left-1.5 right-1.5 flex items-center justify-between">
                <span>{fmtDuration(e - s)}</span>
                <DollarSign className="size-3" />
              </p>
            </div>
          )
        })}
      </div>

      {problems.map((p) => (
        <Ghost key={p.id} p={p} dayStart={dayStart} hourPx={HOUR_PX} focused={focusId === p.id} />
      ))}

      {showNow && (
        <div className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-[var(--tg-accent)]" style={{ top: ((now - dayStart) / 60) * HOUR_PX }}>
          <span className="absolute -left-1.5 -top-[7px] size-3 rounded-full bg-[var(--tg-accent)]" />
        </div>
      )}
    </div>
  )
}

// Suggested fixes drawn on the calendar the way Toggl draws "Plan tomorrow?": dashed, with ✓ and ✕
function Ghost({ p, dayStart, hourPx, focused }: { p: Problem; dayStart: number; hourPx: number; focused: boolean }) {
  const range = p.kind === "overlap" ? [p.from, p.to] : p.kind === "gap" ? [p.start, p.end] : p.kind === "runaway" ? [p.start, p.planEnd ?? p.start + 60] : null
  if (!range) return null
  const top = ((range[0] - dayStart) / 60) * hourPx
  const height = Math.max(18, ((range[1] - range[0]) / 60) * hourPx)
  const fix = defaultFix(p)

  if (p.kind === "overlap") {
    return (
      <div
        aria-label="20 min counted twice"
        className={cn("pointer-events-none absolute left-0 z-[8] w-1/2 rounded-sm border-y-2 border-[var(--tg-error-stroke)]", focused && "ring-2 ring-[var(--tg-accent)]")}
        style={{ top, height, background: "repeating-linear-gradient(135deg, rgba(232,144,129,.55), rgba(232,144,129,.55) 4px, transparent 4px, transparent 8px)" }}
      >
        <span className="absolute top-1/2 left-1 -translate-y-1/2 rounded bg-[var(--tg-error-bg)] px-1 text-[11px] leading-4 font-semibold whitespace-nowrap text-[var(--tg-error-fg)] shadow-sm">Counted twice</span>
      </div>
    )
  }

  const label = p.kind === "runaway" ? (p.planEnd ? `End here? ${fmtClock(p.planEnd)}, from your plan` : "Still running") : "Suggested from your plan"
  return (
    <div
      className={cn(
        "absolute left-0.5 z-[6] flex w-[calc(50%-4px)] items-start justify-between gap-1 rounded-md border-2 border-dashed border-[var(--tg-accent)] bg-white/85 px-1.5 py-1 text-[11px] leading-tight text-[var(--tg-accent-120)]",
        focused && "ring-4 ring-[var(--tg-accent-soft)]"
      )}
      style={{ top, height }}
    >
      <span className="min-w-0">
        <span className="block truncate font-semibold">{titleOf(p)}</span>
        {height > 30 && <span className="block truncate">{label}</span>}
      </span>
      {fix && (
        <span className="flex shrink-0 gap-1">
          <button
            aria-label="Accept fix"
            onClick={() => {
              const text = fixedText(p, fix, effectOf(getState().logs, p, fix, nowValue()))
              const before = actions.fix(p, fix)
              toast(text, { action: { label: "Undo", onClick: () => actions.restore(before) } })
            }}
            className="grid size-5 place-items-center rounded border border-[var(--tg-success-stroke)] bg-[var(--tg-success-bg)] text-[var(--tg-success-fg)]"
          >
            <Check className="size-3" />
          </button>
          <button
            aria-label="Leave it"
            onClick={() => {
              const before = actions.dismiss(p.id)
              toast(leftText(p), { action: { label: "Undo", onClick: () => actions.restore(before) } })
            }}
            className="grid size-5 place-items-center rounded border bg-white text-foreground"
          >
            <X className="size-3" />
          </button>
        </span>
      )}
    </div>
  )
}

function ColLabel({ text }: { text: string }) {
  return <p className="sticky top-0 z-10 bg-background/90 py-1 text-center text-[11px] font-medium tracking-wide text-muted-foreground">{text}</p>
}

import * as React from "react"
import { CalendarDays, CalendarRange, ChevronDown, ChevronLeft, ChevronRight, Copy, DollarSign, LayoutGrid, List, Settings, Smartphone } from "lucide-react"

import { LogPopover } from "@/components/log-popover"
import {
  DAY,
  DAYS,
  TODAY,
  endOf,
  fmtClock,
  fmtDuration,
  loggedOnDay,
  overlaps,
  plannedOnDay,
  projectOf,
  clientOf,
  type TimeBlock,
  type TimeLog,
} from "@/data"
import { useNow, useStore } from "@/store"
import { cn } from "@/lib/utils"

const HOUR_PX = 60
const HOURS = Array.from({ length: 24 }, (_, i) => i)
const RANGES = { Day: [1], "3 Days": [0, 1, 2], Week: [0, 1, 2, 3, 4, 5, 6] } as const
type Range = keyof typeof RANGES

export type ViewMode = "calendar" | "list"

export function Toolbar({ mode, setMode, range, setRange }: { mode: ViewMode; setMode: (m: ViewMode) => void; range?: Range; setRange?: (r: Range) => void }) {
  const [open, setOpen] = React.useState(false)
  return (
    <div className="flex items-center gap-2 px-6 pb-3">
      <div className="flex items-center rounded-lg border">
        <button className="grid size-9 place-items-center" aria-label="Previous">
          <ChevronLeft className="size-4" />
        </button>
        <span className="flex items-center gap-2 px-3 text-sm">
          <CalendarDays className="size-4" /> This week <span className="text-muted-foreground">• W51</span>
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
          <button className="grid h-full w-10 place-items-center text-muted-foreground" aria-label="Calendar">
            <CalendarRange className="size-4" />
          </button>
          <button
            onClick={() => setMode("calendar")}
            className={cn("flex h-full items-center gap-1.5 px-3", mode === "calendar" ? "bg-[var(--tg-accent-soft)] text-[var(--tg-accent)]" : "text-muted-foreground")}
          >
            <CalendarDays className="size-4" /> Split
          </button>
          <button
            aria-label="List"
            onClick={() => setMode("list")}
            className={cn("flex h-full items-center gap-1.5 px-3", mode === "list" ? "bg-[var(--tg-accent-soft)] text-[var(--tg-accent)]" : "text-muted-foreground")}
          >
            <List className="size-4" /> {mode === "list" && "List"}
          </button>
          <span className="grid h-full w-10 place-items-center text-muted-foreground">
            <LayoutGrid className="size-4" />
          </span>
        </div>
        <Settings className="size-5 text-muted-foreground" />
      </div>
    </div>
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
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const visible = RANGES[range]

  React.useEffect(() => {
    scrollRef.current?.scrollTo({ top: HOUR_PX * 12 })
  }, [])

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <WeekTotals logs={logs} planned={planned} now={now} />

      <div className="flex border-b pr-3">
        <div className="w-16 shrink-0" />
        {visible.map((i) => {
          const d = DAYS[i]
          const lg = loggedOnDay(logs, i, now)
          const pl = plannedOnDay(planned, i)
          const dayLogs = logs.filter((l) => l.start < (i + 1) * DAY && endOf(l, now) > i * DAY)
          const hasOverlap = dayLogs.some((a) => dayLogs.some((b) => overlaps(a, b, now)))
          return (
            <div key={d.short} className="flex flex-1 items-center gap-2 border-l px-3 py-2.5">
              <span
                className={cn(
                  "grid size-10 place-items-center rounded-full text-2xl",
                  i === TODAY && "bg-[var(--tg-accent-soft)] text-[var(--tg-accent)]"
                )}
              >
                {d.date}
              </span>
              <div className="leading-tight">
                <p className={cn("text-sm font-medium", i === TODAY && "text-[var(--tg-accent)]")}>{d.short}</p>
                <p className="flex items-center gap-1 text-xs tabular-nums text-muted-foreground">
                  {hasOverlap && <Copy className="size-3 text-[var(--tg-accent)]" />}
                  <span className={lg ? "text-[var(--tg-accent)]" : ""}>{lg ? fmtDuration(lg) : "–"}</span> / {pl ? fmtDuration(pl) : "–"}
                </p>
              </div>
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
            <DayColumn key={i} day={i} logs={logs} planned={planned} now={now} showLabels={visible.length <= 3} />
          ))}
        </div>
      </div>
    </div>
  )
}

function DayColumn({ day, logs, planned, now, showLabels }: { day: number; logs: TimeLog[]; planned: TimeBlock[]; now: number; showLabels: boolean }) {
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

      <div className="relative w-1/2">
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
                  <span className="truncate">{l.description}</span>
                </p>
                <p className="truncate opacity-85">{project?.name}</p>
                <p className="mt-0.5 flex items-center gap-1 opacity-85">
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
              <p className="truncate font-semibold">{b.description}</p>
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

      {showNow && (
        <div className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-[var(--tg-accent)]" style={{ top: ((now - dayStart) / 60) * HOUR_PX }}>
          <span className="absolute -left-1.5 -top-[7px] size-3 rounded-full bg-[var(--tg-accent)]" />
        </div>
      )}
    </div>
  )
}

function ColLabel({ text }: { text: string }) {
  return <p className="sticky top-0 z-10 bg-background/90 py-1 text-center text-[10px] font-medium tracking-wide text-muted-foreground">{text}</p>
}

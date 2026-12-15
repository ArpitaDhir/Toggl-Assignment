import * as React from "react"
import { CalendarDays, ChevronLeft, ChevronRight, Copy, DollarSign, List, Smartphone } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DAY,
  DAYS,
  NOW,
  PROJECT,
  TODAY,
  endOf,
  fmtClock,
  fmtDuration,
  loggedOnDay,
  overlaps,
  plannedOnDay,
  type TimeBlock,
  type TimeLog,
} from "@/data"
import { cn } from "@/lib/utils"

const HOUR_PX = 52
const HOURS = Array.from({ length: 24 }, (_, i) => i)
const VISIBLE = [0, 1, 2] // Mon, Tue (yesterday), Wed (today)

export function WeekCalendar({ logs, planned }: { logs: TimeLog[]; planned: TimeBlock[] }) {
  const scrollRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    scrollRef.current?.scrollTo({ top: HOUR_PX * 12 - 8 })
  }, [])

  const weekLogged = DAYS.reduce((s, _, d) => s + loggedOnDay(logs, d), 0)
  const weekPlanned = DAYS.reduce((s, _, d) => s + plannedOnDay(planned, d), 0)

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Toolbar */}
      <div className="flex items-center gap-2 border-b px-5 py-2.5">
        <div className="flex items-center rounded-md border">
          <Button variant="ghost" size="icon" className="size-8" aria-label="Previous week">
            <ChevronLeft className="size-4" />
          </Button>
          <span className="flex items-center gap-1.5 px-2 text-sm">
            <CalendarDays className="size-4" /> Mon 14 – Wed 16 · W51
          </span>
          <Button variant="ghost" size="icon" className="size-8" aria-label="Next week">
            <ChevronRight className="size-4" />
          </Button>
        </div>
        <div className="ml-auto flex items-center rounded-md border p-0.5 text-sm">
          <span className="rounded px-2.5 py-1 text-muted-foreground">3 days</span>
          <span className="rounded bg-violet-100 px-2.5 py-1 font-medium text-violet-900">Split</span>
          <span className="flex items-center gap-1 rounded px-2.5 py-1 text-muted-foreground">
            <List className="size-3.5" /> List
          </span>
        </div>
      </div>

      {/* Week totals */}
      <div className="flex items-center gap-4 border-b px-5 py-2 text-xs">
        <Total label="Logged" value={weekLogged} max={Math.max(weekLogged, weekPlanned)} tone="logged" />
        <Total label="Planned" value={weekPlanned} max={Math.max(weekLogged, weekPlanned)} tone="planned" />
      </div>

      {/* Day headers */}
      <div className="flex border-b pr-3">
        <div className="w-14 shrink-0" />
        {VISIBLE.map((i) => {
          const d = DAYS[i]
          const lg = loggedOnDay(logs, i)
          const pl = plannedOnDay(planned, i)
          const off = lg > 0 && pl > 0 && Math.abs(lg - pl) > 30
          return (
            <div key={d.label} className="flex flex-1 items-center gap-2 border-l px-2 py-2">
              <span
                className={cn(
                  "grid size-8 place-items-center rounded-full text-lg",
                  i === TODAY && "bg-violet-600 text-white"
                )}
              >
                {d.date}
              </span>
              <div className="leading-tight">
                <p className="text-sm font-medium">{d.label}</p>
                <p className={cn("text-xs tabular-nums", off ? "text-amber-700" : "text-muted-foreground")}>
                  {lg ? fmtDuration(lg) : "–"} / {pl ? fmtDuration(pl) : "–"}
                </p>
              </div>
            </div>
          )
        })}
      </div>

      {/* Grid */}
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto pr-3">
        <div className="relative flex" style={{ height: HOUR_PX * 24 }}>
          <div className="w-14 shrink-0">
            {HOURS.map((h) => (
              <div key={h} className="relative text-right text-[11px] text-muted-foreground" style={{ height: HOUR_PX }}>
                <span className="absolute -top-2 right-2">{h === 0 ? "" : `${String(h).padStart(2, "0")}:00`}</span>
              </div>
            ))}
          </div>

          {VISIBLE.map((i) => (
            <DayColumn key={DAYS[i].label} day={i} logs={logs} planned={planned} />
          ))}
        </div>
      </div>
    </div>
  )
}

function Total({ label, value, max, tone }: { label: string; value: number; max: number; tone: "logged" | "planned" }) {
  return (
    <div className="flex flex-1 items-center gap-2">
      <span className="text-muted-foreground">{label}</span>
      <div className="h-1.5 flex-1 rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full", tone === "logged" ? "bg-violet-500" : "bg-slate-400")}
          style={{ width: `${max ? (value / max) * 100 : 0}%` }}
        />
      </div>
      <span className="font-medium tabular-nums">{fmtDuration(value)}</span>
    </div>
  )
}

function DayColumn({ day, logs, planned }: { day: number; logs: TimeLog[]; planned: TimeBlock[] }) {
  const dayStart = day * DAY
  const dayEnd = dayStart + DAY

  const dayLogs = logs.filter((l) => l.start < dayEnd && endOf(l) > dayStart)
  const dayBlocks = planned.filter((b) => b.start < dayEnd && b.end > dayStart)

  // Greedy lanes so overlapping logs sit side by side
  const lanes: TimeLog[][] = []
  const laneOf = new Map<string, number>()
  ;[...dayLogs]
    .sort((a, b) => a.start - b.start)
    .forEach((l) => {
      let lane = lanes.findIndex((ls) => ls.every((x) => !overlaps(x, l)))
      if (lane === -1) {
        lanes.push([])
        lane = lanes.length - 1
      }
      lanes[lane].push(l)
      laneOf.set(l.id, lane)
    })
  const laneCount = Math.max(1, lanes.length)

  const showNow = NOW >= dayStart && NOW < dayEnd

  return (
    <div className="relative flex flex-1 border-l">
      {HOURS.map((h) => (
        <div key={h} className="absolute inset-x-0 border-t border-border/60" style={{ top: h * HOUR_PX }} />
      ))}

      {/* Logged half */}
      <div className="relative w-1/2">
        {dayLogs.map((l) => {
          const s = Math.max(l.start, dayStart) - dayStart
          const e = Math.min(endOf(l), dayEnd) - dayStart
          const lane = laneOf.get(l.id) ?? 0
          const hasOverlap = dayLogs.some((o) => overlaps(o, l))
          const isRunning = l.end === null
          return (
            <div
              key={l.id}
              className={cn(
                "absolute overflow-hidden rounded-md border px-1.5 py-1 text-[11px] leading-tight",
                isRunning ? "border-violet-300 text-violet-950" : "border-emerald-300 bg-emerald-100 text-emerald-950"
              )}
              style={{
                top: (s / 60) * HOUR_PX + 1,
                height: Math.max(18, ((e - s) / 60) * HOUR_PX - 2),
                left: `calc(${(lane / laneCount) * 100}% + 2px)`,
                width: `calc(${100 / laneCount}% - 4px)`,
                background: isRunning
                  ? "repeating-linear-gradient(135deg, oklch(0.93 0.05 300), oklch(0.93 0.05 300) 6px, oklch(0.89 0.07 300) 6px, oklch(0.89 0.07 300) 12px)"
                  : undefined,
              }}
            >
              <p className="flex items-center gap-1 font-medium">
                {hasOverlap && <Copy className="size-3 shrink-0" aria-label="Overlaps another log" />}
                <span className="truncate">{l.description}</span>
              </p>
              <p className="truncate opacity-75">{PROJECT.name}</p>
              <p className="mt-0.5 flex items-center gap-1 opacity-75">
                {fmtClock(l.start % DAY)}–{isRunning ? "now" : fmtClock(endOf(l) % DAY)}
                {l.billable && <DollarSign className="size-3" />}
                {l.device === "phone" && <Smartphone className="size-3" />}
              </p>
            </div>
          )
        })}
      </div>

      {/* Planned half */}
      <div className="relative w-1/2 border-l border-dashed">
        {dayBlocks.map((b) => {
          const s = Math.max(b.start, dayStart) - dayStart
          const e = Math.min(b.end, dayEnd) - dayStart
          return (
            <div
              key={b.id}
              className="absolute inset-x-0.5 overflow-hidden rounded-md border border-slate-300 bg-slate-100 px-1.5 py-1 text-[11px] leading-tight text-slate-700"
              style={{ top: (s / 60) * HOUR_PX + 1, height: ((e - s) / 60) * HOUR_PX - 2 }}
            >
              <p className="truncate font-medium">{b.description}</p>
              <p className="truncate">{PROJECT.client}</p>
              <p className="mt-0.5">{fmtDuration(e - s)} planned</p>
            </div>
          )
        })}
      </div>

      {showNow && (
        <div
          className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-violet-600"
          style={{ top: (((NOW - dayStart) / 60) * HOUR_PX) }}
        >
          <span className="absolute -left-1 -top-1.5 size-2.5 rounded-full bg-violet-600" />
        </div>
      )}
    </div>
  )
}

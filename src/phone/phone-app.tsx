import * as React from "react"
import { AlertTriangle, BarChart3, Briefcase, Calendar, Check, ChevronDown, ChevronRight, Clock, DollarSign, EyeOff, Folder, ListChecks, Lock, Play, Plus, Settings, Sparkles, Square, X } from "lucide-react"
import { toast } from "sonner"

import { useReview } from "@/components/review-pane"

import { DAY, DAYS, TODAY, YESTERDAY, clientOf, dayOf, endOf, fmtClock, fmtDuration, fmtTimer, fmtUSD, loggedOnDay, projectOf, type TimeLog } from "@/data"
import { actions, nowValue, useNow, useStore } from "@/store"
import { cn } from "@/lib/utils"

// The phone app: a phone-sized screen of the same account. Opens full screen on a real phone.
export function PhoneFrame({ children }: { children: React.ReactNode }) {
  const now = useNow()
  return (
    <div className="grid h-full place-items-center overflow-hidden bg-neutral-100 sm:py-4">
      <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#f7f6f6] sm:h-[min(844px,calc(100svh-90px))] sm:w-[390px] sm:rounded-[3rem] sm:border-[12px] sm:border-neutral-900 sm:shadow-2xl">
        <div className="hidden items-center justify-between px-8 pt-3 text-sm font-semibold sm:flex">
          <span>{fmtClock(now).replace(/ (AM|PM)$/, "")}</span>
          <span className="h-7 w-28 rounded-full bg-neutral-900" />
          <span>100%</span>
        </div>
        {children}
      </div>
    </div>
  )
}

// Notices from the other device. The server pushes them, so they arrive with the app closed too.
function useDeviceEvents(onEvent: (text: string, kind: string | undefined, id: string) => void) {
  const { events } = useStore()
  const seen = React.useRef<Set<string> | null>(null)
  React.useEffect(() => {
    if (!seen.current) {
      seen.current = new Set(events.map((e) => e.id))
      return
    }
    for (const e of events) {
      if (seen.current.has(e.id)) continue
      seen.current.add(e.id)
      if (e.to === "phone" || e.to === "both") onEvent(e.text, e.kind, e.id)
    }
  }, [events]) // eslint-disable-line react-hooks/exhaustive-deps
}

export function PhoneApp() {
  const { logs, events } = useStore()
  const now = useNow()
  const review = useReview()
  const [editing, setEditing] = React.useState<string | null>(null)
  const [push, setPush] = React.useState<string | null>(null)
  useDeviceEvents((text, kind, id) => {
    if (kind === "nudge") setPush(id)
    else toast(text)
  })
  const fixedNote = [...events].reverse().find((e) => e.kind === "fixed")
  // A reset clears every notice, so an alert whose notice is gone closes too
  const pushEvent = push ? events.find((e) => e.id === push) : undefined
  const running = logs.find((l) => l.end === null)
  const groups = [
    { label: "Today", day: TODAY },
    { label: "Yesterday", day: YESTERDAY },
  ]
  const editLog = logs.find((l) => l.id === editing)

  return (
    <>
      <div className="px-5 pt-3">
        <p className="text-xs text-muted-foreground">Arpitadesigns10's organization</p>
        <div className="flex items-center">
          <p className="flex items-center gap-1 text-2xl font-bold">
            Workspace <ChevronDown className="size-5" />
          </p>
          <Plus className="ml-auto size-6" />
          <Settings className="ml-4 size-6" />
        </div>
        <div className="mt-3 grid grid-cols-2 rounded-full bg-black/[0.06] p-1 text-sm font-medium">
          <span className="rounded-full bg-white py-1.5 text-center shadow-sm">List</span>
          <span className="py-1.5 text-center text-muted-foreground">Pomodoro</span>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        <div className="mt-4 flex items-center px-2 text-sm font-bold">
          GOALS (0/4) <ChevronRight className="size-4" />
          <span className="ml-auto flex items-center gap-1 text-xs font-medium text-muted-foreground underline">
            <EyeOff className="size-3.5" /> Hide
          </span>
        </div>
        <div className="mt-2 rounded-2xl bg-white px-4 py-3 text-sm">
          <p className="flex items-center gap-2 font-medium">
            <Briefcase className="size-4" /> Work 5 hours every day
            <span className="rounded bg-black/5 px-1.5 text-[10px] tracking-wide text-muted-foreground">EXAMPLE</span>
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            at least 5h · every day, <span className="text-[var(--tg-accent)]">tap to use ›</span>
          </p>
        </div>

        {review.locked && fixedNote && (
          <div className="mt-4 flex items-start gap-3 rounded-2xl bg-[#d8f0d8] px-4 py-3 text-sm text-[#1e702a]">
            <Lock className="mt-0.5 size-4 shrink-0" />
            <div>
              <p className="font-semibold">Yesterday fixed on web</p>
              <p className="tabular-nums">
                {fmtDuration(review.logged)} for KK · {fmtUSD(review.earned)}. Locked, so this phone can't undo it.
              </p>
            </div>
          </div>
        )}

        <p className="mt-5 px-2 text-sm font-bold">YOUR ACTIVITY</p>
        {groups.map((g) => {
          const items = logs.filter((l) => l.start < (g.day + 1) * DAY && endOf(l, now) > g.day * DAY && dayOf(l.start) === g.day).sort((a, b) => b.start - a.start)
          return (
            <div key={g.label} className="mt-3">
              <div className="flex items-center gap-2 px-2 pb-2 text-base font-bold">
                <span>{g.label}</span>
                {g.day === review.day && review.problems.length > 0 && (
                  <span className="flex items-center gap-1 rounded-full bg-[#fde8c6] px-2 py-0.5 text-[11px] font-semibold text-[#694500]">
                    <AlertTriangle className="size-3" /> {review.problems.length} to review
                  </span>
                )}
                {g.day === review.day && review.locked && (
                  <span className="flex items-center gap-1 rounded-full bg-[#d8f0d8] px-2 py-0.5 text-[11px] font-semibold text-[#1e702a]">
                    <Lock className="size-3" /> Locked
                  </span>
                )}
                <span className="ml-auto tabular-nums">{fmtDuration(loggedOnDay(logs, g.day, now))}</span>
              </div>
              <div className="space-y-2">
                {items.map((l) => (
                  <PhoneRow key={l.id} log={l} now={now} onOpen={() => setEditing(l.id)} />
                ))}
                {!items.length && <p className="px-2 text-sm text-muted-foreground">Nothing logged yet</p>}
              </div>
            </div>
          )
        })}
      </div>

      {running && (
        <div className="flex items-center gap-3 rounded-t-2xl border-t bg-white px-5 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.04)]">
          <button className="min-w-0 flex-1 text-left" onClick={() => setEditing(running.id)}>
            <p className={cn("font-mono text-2xl font-bold tabular-nums", running.limit != null && now > running.limit && "text-[#a1281c]")}>
              {running.limit != null ? (running.limit - now < 0 ? `-${fmtTimer(now - running.limit)}` : fmtTimer(running.limit - now)) : fmtTimer(now - running.start)}
            </p>
            <p className="flex items-center gap-1 truncate text-sm text-muted-foreground">
              {running.description || "No description"} · <Folder className="size-3.5" style={{ color: projectOf(running.projectId)?.color }} />
              {projectOf(running.projectId)?.name}
            </p>
          </button>
          <button
            aria-label="Stop timer"
            onClick={() => actions.stopTimer(running.id, nowValue(), "phone")}
            className="grid size-14 place-items-center rounded-full bg-[var(--tg-stop)] text-white"
          >
            <Square className="size-5 fill-current" />
          </button>
        </div>
      )}

      {!running && <PhoneStartBar />}

      <nav className="grid grid-cols-5 border-t bg-white pt-2 pb-5 text-[11px] text-muted-foreground">
        {[
          [Clock, running ? fmtDuration(now - running.start) : "Timer", true],
          [Calendar, "Calendar", false],
          [ListChecks, "Tasks", false],
          [BarChart3, "Reports", false],
          [Sparkles, "Toggl AI", false],
        ].map(([Icon, label, active]) => {
          const I = Icon as React.ComponentType<{ className?: string }>
          return (
            <span key={label as string} className={cn("flex flex-col items-center gap-1", active && "text-[var(--tg-accent)]")}>
              <I className="size-6" />
              {label as string}
            </span>
          )
        })}
      </nav>

      {editLog && <EditSheet log={editLog} onClose={() => setEditing(null)} />}
      {pushEvent && <PushNotice text={pushEvent.text} onClose={() => setPush(null)} />}
    </>
  )
}

function PhoneStartBar() {
  const [desc, setDesc] = React.useState("")
  return (
    <div className="flex items-center gap-3 rounded-t-2xl border-t bg-white px-5 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.04)]">
      <input
        value={desc}
        onChange={(e) => setDesc(e.target.value)}
        placeholder="What are you working on?"
        aria-label="What are you working on?"
        className="min-w-0 flex-1 rounded-xl border px-3 py-2.5 text-base outline-none placeholder:text-muted-foreground"
      />
      <button
        aria-label="Start timer"
        onClick={() => {
          actions.startTimer({ description: desc, projectId: "kka", billable: true }, nowValue(), "phone")
          setDesc("")
        }}
        className="grid size-14 place-items-center rounded-full bg-[var(--tg-accent)] text-white"
      >
        <Play className="size-5 fill-current" />
      </button>
    </div>
  )
}

// What the 17:00 nudge looks like on the lock screen. Sent by the server, so it arrives with the app closed.
function PushNotice({ text, onClose }: { text: string; onClose: () => void }) {
  const { logs } = useStore()
  const now = useNow()
  const running = logs.find((l) => l.end === null)
  const countdown = running?.limit != null ? running : null
  const stopAt = countdown?.limit ?? null
  const title = text.split("?")[0] + "?"
  const body = text.slice(title.length).trim()
  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-gradient-to-b from-[#2a1f2c] to-[#5b3b57] px-3 pt-12 text-white">
      <p className="mt-2 text-center text-sm opacity-80">
        {DAYS[dayOf(now)].long}, {DAYS[dayOf(now)].monthLong} {DAYS[dayOf(now)].date}
      </p>
      <p className="text-center text-7xl font-semibold tracking-tight tabular-nums">{fmtClock(now).replace(/ [AP]M/, "")}</p>
      <div role="alert" className="mt-8 rounded-3xl bg-white/85 p-4 text-[#131213] shadow-xl backdrop-blur">
        <div className="flex items-center gap-2 text-xs text-[#575456]">
          <span className="grid size-5 place-items-center rounded-md bg-[#a84c9d] text-[10px] font-bold text-white">T</span>
          TOGGL TRACK <span className="ml-auto">now</span>
        </div>
        <p className="mt-2 font-semibold">{title}</p>
        <p className="text-sm">{body}</p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-sm font-semibold">
          <button
            onClick={() => {
              if (countdown && stopAt !== null) actions.stopTimer(countdown.id, stopAt, "phone")
              onClose()
              if (stopAt !== null) toast(`Stopped at ${fmtClock(stopAt)} from the lock screen`)
            }}
            className="rounded-xl bg-[#c65b4c] py-2.5 text-white"
          >
            {stopAt !== null ? `Stop at ${fmtClock(stopAt)}` : "OK"}
          </button>
          <button onClick={onClose} className="rounded-xl bg-black/[0.06] py-2.5">
            Keep going
          </button>
        </div>
      </div>
      <p className="mt-auto pb-8 text-center text-xs opacity-70">Sent by Toggl's server, so it arrives with the app closed</p>
    </div>
  )
}

function PhoneRow({ log, now, onOpen }: { log: TimeLog; now: number; onOpen: () => void }) {
  const p = projectOf(log.projectId)
  const running = log.end === null
  return (
    <button onClick={onOpen} className="flex w-full items-center gap-3 rounded-2xl bg-white px-4 py-3 text-left">
      <div className="min-w-0 flex-1">
        <p className="truncate text-base font-medium">{log.description || "No description"}</p>
        <p className="flex items-center gap-1 truncate text-sm" style={{ color: p?.color }}>
          <Folder className="size-3.5 fill-current" /> {p?.name ?? "No project"}
          {p && <span className="text-muted-foreground"> · {clientOf(p)?.name}</span>}
        </p>
      </div>
      <div className="flex flex-col items-end gap-1.5 text-sm">
        <span className="flex items-center gap-1 font-semibold tabular-nums">
          {log.billable && <DollarSign className="size-4 text-[var(--tg-accent)]" />}
          {running ? fmtTimer(now - log.start) : fmtDuration(endOf(log, now) - log.start)}
        </span>
        <Play className="size-4 fill-current" />
      </div>
    </button>
  )
}

function EditSheet({ log, onClose }: { log: TimeLog; onClose: () => void }) {
  const { logs } = useStore()
  const now = useNow()
  const running = log.end === null
  const [start, setStart] = React.useState(log.start)
  const [end, setEnd] = React.useState<number | null>(log.end)
  const p = projectOf(log.projectId)
  const effectiveEnd = end ?? now
  const invalid = end !== null && end <= start
  const lastStop = Math.max(...logs.filter((l) => l.end !== null && l.end <= log.start).map((l) => l.end as number), -Infinity)

  const label = (m: number) => {
    const d = dayOf(m)
    const dn = d === TODAY ? "Today" : d === YESTERDAY ? "Yesterday" : DAYS[d].label
    return `${dn}  ${fmtClock(m)}`
  }
  const nudge = (delta: number) => setEnd((e) => (e ?? Math.floor(now)) + delta)

  return (
    <div className="absolute inset-0 z-20 flex flex-col bg-black/30">
      <div className="mt-10 flex flex-1 flex-col rounded-t-3xl bg-[#f7f6f6]">
        <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-black/15" />
        <div className="flex items-center px-4 py-3">
          <button onClick={onClose} aria-label="Close" className="grid size-11 place-items-center rounded-full border bg-white">
            <X className="size-5" />
          </button>
          <p className="flex-1 text-center text-sm font-semibold tracking-wide">EDIT TIME LOG</p>
          <button
            aria-label="Save"
            disabled={invalid}
            onClick={() => {
              actions.updateLog(log.id, { start, end })
              onClose()
            }}
            className="grid size-11 place-items-center rounded-full bg-[var(--tg-accent)] text-white disabled:opacity-40"
          >
            <Check className="size-5" />
          </button>
        </div>

        {invalid && (
          <p className="mx-4 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">Can't save. The stop time is before the start time.</p>
        )}

        <div className="px-5 pt-2">
          <p className="text-3xl font-bold tabular-nums">{fmtDuration(effectiveEnd - start)}</p>
          <p className="text-lg">{log.description || "No description"}</p>
        </div>

        <div className="flex flex-wrap gap-2 px-5 pt-4 text-sm">
          {p && (
            <span className="flex items-center gap-1.5 rounded-xl bg-[var(--tg-planned-bg)] px-3 py-2 font-medium text-[var(--tg-planned-fg)]">
              <Folder className="size-4" style={{ color: p.color }} /> {p.name} · {clientOf(p)?.name}
            </span>
          )}
          <span className="rounded-xl border px-3 py-2"># Add tags</span>
          {log.billable && <span className="rounded-xl bg-[var(--tg-accent-soft)] px-3 py-2 text-[var(--tg-accent)]">✓ Billable</span>}
        </div>

        <div className="mx-4 mt-5 rounded-2xl bg-white p-4">
          <p className="mb-3 flex items-center gap-1.5 text-sm font-medium">
            <Clock className="size-4" /> Edit duration
          </p>
          <div className="flex items-center gap-2 text-sm">
            <span className="flex-1 rounded-xl border px-3 py-2.5 tabular-nums">{label(start)}</span>→
            <span className={cn("flex-1 rounded-xl border px-3 py-2.5 tabular-nums", running && end === null && "text-muted-foreground")}>
              {end === null ? "Running" : label(end)}
            </span>
          </div>
          <div className="mt-1.5 flex justify-between text-[11px] font-semibold tracking-wide text-[var(--tg-accent)]">
            <button disabled={!isFinite(lastStop)} onClick={() => isFinite(lastStop) && setStart(lastStop)} className="disabled:opacity-40">
              SET TO LAST STOP TIME
            </button>
            <button onClick={() => setEnd((e) => Math.round((e ?? now) / 15) * 15)}>ROUND STOP TIME</button>
          </div>
          <div className="mt-4 grid grid-cols-4 gap-2 text-sm">
            {[-15, -5, 5, 15].map((d) => (
              <button key={d} onClick={() => nudge(d)} className="rounded-xl bg-black/[0.06] py-2.5">
                {d > 0 ? `+${d}` : d} min
              </button>
            ))}
          </div>
          <p className="mt-5 text-center font-mono text-4xl font-bold tabular-nums">{fmtTimer(effectiveEnd - start)}</p>
          {running && end === null && (
            <button onClick={() => setEnd(Math.floor(nowValue()))} className="mx-auto mt-3 flex items-center gap-2 rounded-full bg-[var(--tg-stop)] px-4 py-2 text-sm font-medium text-white">
              <Square className="size-3.5 fill-current" /> Stop now
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

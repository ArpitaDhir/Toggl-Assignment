import * as React from "react"
import { AlertTriangle, ArrowDown, ArrowUp, Check, DollarSign, Folder, MoreVertical, Play, Square, Tag, Timer, X } from "lucide-react"
import { toast } from "sonner"

import { DAY, DAYS, PROJECTS, clientOf, dayOf, fmtClock, fmtDuration, fmtTimer, projectOf } from "@/data"
import { actions, nowValue, useNow, useStore } from "@/store"
import { useUI } from "@/ui"
import { RunAlert } from "@/components/run-alert"
import { stopWithToast } from "@/lib/stop"
import { cn } from "@/lib/utils"

const toHHMM = (min: number) => {
  const m = Math.round(((min % DAY) + DAY) % DAY)
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`
}
const fromHHMM = (v: string) => {
  if (!v) return null
  const [h, m] = v.split(":").map(Number)
  return Number.isNaN(h) ? null : h * 60 + (m || 0)
}
const signedTimer = (min: number) => (min < 0 ? `-${fmtTimer(-min)}` : fmtTimer(min))

// Toggl's top bar: type, pick a project, billable, count up or down, start and stop,
// and edit start and stop from the time display.
const AUTO_MS = 4500

export function TimerBar() {
  const ui = useUI()
  const { logs, planned } = useStore()
  const now = useNow()
  const running = logs.find((l) => l.end === null)
  const [draft, setDraft] = React.useState({ description: "", projectId: null as string | null, billable: false })
  const [picking, setPicking] = React.useState(false)
  const [modeOpen, setModeOpen] = React.useState(false)
  const [timesOpen, setTimesOpen] = React.useState(false)
  const [mode, setMode] = React.useState<"up" | "down">("up")
  const [limitMin, setLimitMin] = React.useState(30)
  const projectId = running ? running.projectId : draft.projectId
  const project = projectOf(projectId)
  const billable = running ? running.billable : draft.billable

  const countdown = running?.limit != null
  const remaining = countdown ? running!.limit! - now : 0
  const elapsed = running ? now - running.start : 0
  const overdue = countdown && remaining < 0

  const setProject = (id: string | null) => {
    const p = projectOf(id)
    if (running) actions.updateLog(running.id, { projectId: id, billable: p?.rate ? true : running.billable })
    else setDraft((d) => ({ ...d, projectId: id, billable: p?.rate ? true : d.billable }))
    setPicking(false)
  }
  const toggleBillable = () => {
    const next = !billable
    if (next && !project?.rate) toast("No rate yet, so this bills $0. Pick a project with a rate.")
    if (running) actions.updateLog(running.id, { billable: next })
    else setDraft((d) => ({ ...d, billable: next }))
  }
  const start = (at?: number) => {
    const startAt = at ?? nowValue()
    // Count down to the plan end when the timer starts inside a plan, else to the set limit
    const plan = planned.find((b) => startAt >= b.start && startAt < b.end)
    const limit = mode === "down" ? (plan ? plan.end : startAt + limitMin) : null
    actions.startTimer({ ...draft, limit, start: startAt }, nowValue())
    setDraft({ description: "", projectId: null, billable: false })
    // Starting now is visible on its own. Say so only when something else changed too.
    if (running) toast(`Stopped the last timer, ${fmtDuration(startAt - running.start)} logged. New timer started.`)
    else if (at !== undefined) toast(`Timer started from ${fmtClock(startAt)}.`)
  }

  // After Enter, the timer starts by itself in a few seconds. The ring on the play button shows it; Esc or Cancel stops it.
  const [pending, setPending] = React.useState<number | null>(null)
  const [left, setLeft] = React.useState(0)
  React.useEffect(() => {
    if (pending === null) return
    const tick = () => setLeft(Math.max(0, Math.ceil((pending + AUTO_MS - Date.now()) / 1000)))
    tick()
    const iv = setInterval(tick, 200)
    const go = setTimeout(() => {
      setPending(null)
      start()
    }, pending + AUTO_MS - Date.now())
    return () => {
      clearInterval(iv)
      clearTimeout(go)
    }
  }, [pending]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      <div className="flex h-16 items-center gap-3 px-6">
        <input
          aria-label="What are you working on?"
          placeholder="What are you working on?"
          value={running ? running.description : draft.description}
          onChange={(e) => {
            if (running) actions.updateLog(running.id, { description: e.target.value })
            else {
              setDraft((d) => ({ ...d, description: e.target.value }))
              if (pending !== null) setPending(Date.now())
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !running) setPending(Date.now())
            if (e.key === "Escape" && pending !== null) setPending(null)
          }}
          className="min-w-0 flex-1 truncate rounded-md bg-transparent px-1 text-xl font-semibold tracking-tight outline-none placeholder:text-[var(--tg-text-2)] focus-visible:ring-2 focus-visible:ring-[var(--tg-accent)]"
        />
        <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
          <div className="relative">
            {project ? (
              <button onClick={() => setPicking((o) => !o)} className="flex items-center gap-1.5 rounded-lg bg-[var(--tg-planned-bg)] px-2.5 py-1.5 text-sm font-medium text-[var(--tg-planned-fg)]">
                <Folder className="size-4" style={{ color: project.color }} />
                {project.name}
                <X
                  className="size-3.5 opacity-60"
                  onClick={(e) => {
                    e.stopPropagation()
                    setProject(null)
                  }}
                />
              </button>
            ) : (
              <button onClick={() => setPicking((o) => !o)} className="flex items-center gap-1.5 rounded-lg border border-dashed border-[var(--tg-stroke-2)] px-2.5 py-1.5 text-sm text-muted-foreground">
                <Folder className="size-4" /> Project or task
              </button>
            )}
            {picking && (
              <div className="absolute right-0 z-50 mt-1 w-64 rounded-lg border bg-popover p-1 shadow-md">
                {PROJECTS.map((p) => (
                  <button key={p.id} onClick={() => setProject(p.id)} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted">
                    <Folder className="size-3.5" style={{ color: p.color }} />
                    <span className="flex-1">{p.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {clientOf(p)?.name}
                      {p.rate ? ` · $${p.rate}/h` : ", no rate"}
                    </span>
                    {p.id === projectId && <Check className="size-3.5" />}
                  </button>
                ))}
              </div>
            )}
          </div>
          <span className="hidden items-center gap-1.5 rounded-lg border border-dashed px-2.5 py-1.5 text-sm text-muted-foreground 2xl:flex">
            <Tag className="size-3.5" /> Tags
          </span>
          <button
            aria-label={billable ? "Billable" : "Not billable"}
            aria-pressed={billable}
            onClick={toggleBillable}
            className={cn("grid size-9 place-items-center rounded-lg", billable ? "bg-[var(--tg-accent-soft)] text-[var(--tg-accent-ink)]" : "text-muted-foreground hover:bg-muted")}
          >
            <DollarSign className="size-5" />
          </button>

          {/* Count up or down, like Toggl's arrow menu */}
          <div className="relative">
            <button
              aria-label={`Timer mode: ${mode === "down" || countdown ? "count down" : "count up"}`}
              onClick={() => setModeOpen((o) => !o)}
              className={cn("grid size-9 place-items-center rounded-lg", mode === "down" || countdown ? "bg-[var(--tg-accent-soft)] text-[var(--tg-accent-ink)]" : "text-muted-foreground hover:bg-muted")}
            >
              {mode === "down" || countdown ? <ArrowDown className="size-5" /> : <ArrowUp className="size-5" />}
            </button>
            {modeOpen && (
              <div className="absolute right-0 z-50 mt-1 w-80 rounded-xl border bg-popover p-3 text-sm whitespace-normal shadow-lg">
                <div className="grid grid-cols-3 overflow-hidden rounded-lg border">
                  <button onClick={() => setMode("up")} className={cn("grid h-9 place-items-center", mode === "up" && "bg-[var(--tg-accent-soft)] text-[var(--tg-accent-ink)]")} aria-label="Count up">
                    <ArrowUp className="size-4" />
                  </button>
                  <button onClick={() => setMode("down")} className={cn("grid h-9 place-items-center border-x", mode === "down" && "bg-[var(--tg-accent-soft)] text-[var(--tg-accent-ink)]")} aria-label="Count down">
                    <ArrowDown className="size-4" />
                  </button>
                  <span className="grid h-9 place-items-center text-muted-foreground/50" title="Pomodoro is not in this prototype">
                    <Timer className="size-4" />
                  </span>
                </div>
                {mode === "up" ? (
                  <p className="mt-3 font-medium">Count up from zero</p>
                ) : (
                  <>
                    <p className="mt-3 font-medium">Count down from set time</p>
                    <p className="text-xs text-muted-foreground">Inside a plan, it counts down to the plan's end. When it runs out, web and phone ask if you're still working.</p>
                    <label className="mt-3 flex items-center justify-between">
                      Time limit
                      <span className="flex items-center gap-1">
                        <input
                          type="number"
                          min={1}
                          value={limitMin}
                          onChange={(e) => setLimitMin(Math.max(1, Number(e.target.value) || 1))}
                          className="w-16 rounded-lg border px-2 py-1 text-right tabular-nums"
                          aria-label="Time limit in minutes"
                        />
                        min
                      </span>
                    </label>
                  </>
                )}
                {running && <p className="mt-2 text-xs text-muted-foreground">Applies to the next timer you start.</p>}
                <button onClick={() => setModeOpen(false)} className="mt-3 w-full rounded-lg bg-[var(--tg-accent)] py-1.5 text-xs font-semibold text-white">
                  Done
                </button>
              </div>
            )}
          </div>

          {/* Time display. Click it to edit start and stop, like Toggl's top bar */}
          <div className="relative">
            <button
              onClick={() => setTimesOpen((o) => !o)}
              aria-label="Edit start and stop"
              className={cn("ml-1 rounded-lg border px-4 py-1.5 font-mono text-xl tabular-nums hover:bg-muted", overdue && "border-[var(--tg-error-stroke)] text-[var(--tg-error-text)]")}
            >
              {running ? (countdown ? signedTimer(remaining) : fmtTimer(elapsed)) : mode === "down" ? fmtTimer(limitMin) : "0:00:00"}
            </button>
            {timesOpen && <TimesPopover onClose={() => setTimesOpen(false)} onStartAt={(at) => start(at)} />}
          </div>

          {running ? (
            <button
              aria-label="Stop timer"
              onClick={() => {
                stopWithToast(running.id, nowValue())
              }}
              className="grid size-11 place-items-center rounded-full bg-[var(--tg-stop)] text-white hover:brightness-95"
            >
              <Square className="size-4 fill-current" />
            </button>
          ) : (
            <span className="flex items-center gap-2">
              {pending !== null && (
                <span role="status" className="flex items-center gap-1.5 text-xs whitespace-nowrap text-[var(--tg-text-2)]">
                  Starts in {left}s
                  <button onClick={() => setPending(null)} className="min-h-7 rounded-md px-1.5 font-medium text-[var(--tg-accent-ink)] underline underline-offset-2">
                    Cancel
                  </button>
                </span>
              )}
              <button
                aria-label={pending !== null ? `Start timer now, or wait ${left} seconds` : "Start timer"}
                onClick={() => {
                  setPending(null)
                  start()
                }}
                className="relative grid size-11 place-items-center rounded-full bg-[var(--tg-accent)] text-white hover:bg-[var(--tg-accent-120)]"
              >
                {pending !== null && (
                  <svg key={pending} className="absolute -inset-1 size-[52px] -rotate-90" viewBox="0 0 52 52" aria-hidden>
                    <circle cx="26" cy="26" r="24" fill="none" stroke="var(--tg-accent-soft)" strokeWidth="3" />
                    <circle cx="26" cy="26" r="24" fill="none" stroke="var(--tg-accent)" strokeWidth="3" strokeLinecap="round" strokeDasharray="150.8" className="animate-[ring_4.5s_linear_forwards]" />
                  </svg>
                )}
                <Play className="size-4 fill-current" />
              </button>
            </span>
          )}
          <MoreVertical className="size-5 text-muted-foreground" />
        </div>
      </div>

      {/* Alerts Toggl doesn't have today */}
      {running && overdue && (
        <div role="alert" className="mx-6 mb-3 flex items-center gap-3 rounded-lg bg-[var(--tg-error-bg)] px-4 py-2.5 text-sm text-[var(--tg-error-fg)]">
          <AlertTriangle className="size-4 shrink-0" />
          <span className="font-semibold">Time's up.</span>
          <span>
            Your countdown ended at {fmtClock(running.limit!)}, {-remaining < 1 ? "just now" : `${fmtDuration(-remaining)} ago`}. Still working?
          </span>
          <span className="ml-auto flex gap-2">
            <button
              onClick={() => {
                stopWithToast(running.id, running.limit!)
              }}
              className="rounded-lg bg-[var(--tg-stop-ink)] px-3 py-1.5 text-xs font-semibold text-white"
            >
              Stop at {fmtClock(running.limit!)}
            </button>
            <button onClick={() => actions.updateLog(running.id, { limit: null })} className="rounded-lg border border-[var(--tg-error-stroke)] bg-white px-3 py-1.5 text-xs font-medium">
              Keep going
            </button>
          </span>
        </div>
      )}
      {!ui.paneOpen && <RunAlert />}
    </div>
  )
}

// START and STOP, with dates. Unlike Toggl today, STOP can be on an earlier day.
function TimesPopover({ onClose, onStartAt }: { onClose: () => void; onStartAt: (at: number) => void }) {
  const { logs } = useStore()
  const now = Math.floor(useNow())
  const running = logs.find((l) => l.end === null)
  const [startDay, setStartDay] = React.useState(dayOf(running?.start ?? now))
  const [startT, setStartT] = React.useState(toHHMM(running?.start ?? now))
  const [stopDay, setStopDay] = React.useState(dayOf(now))
  const [stopT, setStopT] = React.useState("")
  const s = fromHHMM(startT)
  const e = fromHHMM(stopT)
  const startAt = s === null ? null : startDay * DAY + s
  const stopAt = e === null ? null : stopDay * DAY + e
  const error =
    startAt === null ? "Enter a start time" : startAt > now ? "Start can't be in the future" : stopAt !== null && stopAt <= startAt ? "Stop is before start" : stopAt !== null && stopAt > now ? "Stop can't be in the future" : null
  const days = DAYS.slice(0, dayOf(now) + 1)

  const Row = ({ label, day, setDay, t, setT }: { label: string; day: number; setDay: (d: number) => void; t: string; setT: (v: string) => void }) => (
    <div>
      <p className="text-xs font-semibold tracking-[0.32px] text-[var(--tg-text-2)] uppercase">{label}</p>
      <div className="mt-1 flex gap-2">
        <select aria-label={`${label} date`} value={day} onChange={(ev) => setDay(Number(ev.target.value))} className="flex-1 rounded-lg border px-2 py-2">
          {days.map((d, i) => (
            <option key={d.short} value={i}>
              {d.label}
            </option>
          ))}
        </select>
        <input type="time" aria-label={`${label} time`} value={t} onChange={(ev) => setT(ev.target.value)} className="rounded-lg border px-2 py-2" />
      </div>
    </div>
  )

  return (
    <div className="absolute right-0 z-50 mt-1 w-80 space-y-3 rounded-xl border bg-popover p-4 text-sm whitespace-normal shadow-lg">
      {Row({ label: "Start", day: startDay, setDay: setStartDay, t: startT, setT: setStartT })}
      {running && Row({ label: "Stop", day: stopDay, setDay: setStopDay, t: stopT, setT: setStopT })}
      {running && <p className="text-xs text-muted-foreground">Leave Stop empty to keep it running. A stop on an earlier day works, like yesterday at 5:00 PM.</p>}
      {error && <p className="text-xs text-[var(--tg-error-fg)]">{error}</p>}
      <div className="flex justify-end gap-2">
        <button onClick={onClose} className="rounded-lg border px-3 py-1.5 text-xs font-medium">
          Cancel
        </button>
        <button
          disabled={!!error}
          onClick={() => {
            if (startAt === null) return
            if (!running) onStartAt(startAt)
            else {
              const before = logs
              actions.updateLog(running.id, { start: startAt })
              if (stopAt !== null) actions.stopTimer(running.id, stopAt, "web")
              toast(stopAt !== null ? `Stopped at ${fmtClock(stopAt)}, ${DAYS[stopDay].short}` : "Start time changed", {
                action: { label: "Undo", onClick: () => actions.replaceLogs(before) },
              })
            }
            onClose()
          }}
          className="rounded-lg bg-[var(--tg-accent)] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
        >
          {running ? "Save" : "Start from here"}
        </button>
      </div>
    </div>
  )
}

import * as React from "react"
import { AlertTriangle, CircleCheck, BarChart3, Briefcase, Calendar, Check, ChevronDown, ChevronRight, Clock, DollarSign, EyeOff, Folder, ListChecks, Play, Plus, Settings, Sparkles, Square, X } from "lucide-react"
import { toast } from "sonner"

import { fixedText, useReview } from "@/components/review-pane"
import { SyncConflictCard } from "@/components/sync-conflict"
import { defaultFix, effectOf, isShortBlank, signed, titleOf, type Problem } from "@/review"

import { DAYS, PROJECTS, TODAY, YESTERDAY, clientOf, dayOf, endOf, fmtClock, fmtDuration, fmtTimer, fmtUSD, loggedOnDay, projectOf, type TimeLog } from "@/data"
import { actions, coveredMinutes, nowValue, useNow, useStore, type DeviceEvent } from "@/store"
import { openScenariosSoon } from "@/ui"
import { useDialogFocus } from "@/lib/use-dialog-focus"
import { cn } from "@/lib/utils"

// The phone app: a phone-sized screen of the same account. Opens full screen on a real phone.
// Inside side by side, the phone always shows in its frame, even though its window is narrow
const forceFrame = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("frame")

export function PhoneFrame({ children }: { children: React.ReactNode }) {
  const now = useNow()
  const { phoneLocked } = useStore()
  const f = forceFrame
  return (
    <div className={cn("grid h-full place-items-center overflow-hidden", f ? "bg-[#e7e5e6] py-3" : "bg-neutral-100 sm:py-4")}>
      <div className={cn("relative", f ? "" : "h-full w-full sm:h-auto sm:w-auto")}>
        <button
          aria-label={phoneLocked ? "Wake the phone" : "Lock the phone"}
          title={phoneLocked ? "Side button: wake" : "Side button: lock"}
          onClick={() => actions.lockPhone(!phoneLocked)}
          className={cn("absolute top-44 -right-[5px] z-10 h-20 w-[6px] rounded-r-md bg-neutral-700 hover:bg-[var(--tg-accent)]", f ? "block" : "hidden sm:block")}
        />
        <div
          className={cn(
            "relative flex flex-col overflow-hidden bg-[var(--tg-phone-bg)]",
            f
              ? "h-[min(844px,calc(100svh-24px))] w-[390px] rounded-[3rem] border-[12px] border-neutral-900 shadow-2xl"
              : "h-full w-full sm:h-[min(844px,calc(100svh-90px))] sm:w-[390px] sm:rounded-[3rem] sm:border-[12px] sm:border-neutral-900 sm:shadow-2xl"
          )}
        >
          <div className={cn("items-center justify-between px-8 pt-3 text-sm font-semibold", f ? "flex" : "hidden sm:flex")}>
            <span>{fmtClock(now).replace(/ (AM|PM)$/, "")}</span>
            <span className="h-7 w-28 rounded-full bg-neutral-900" />
            <span>100%</span>
          </div>
          <main className="relative flex min-h-0 flex-1 flex-col">
            <h1 className="sr-only">Toggl Track, mobile prototype</h1>
            {children}
          </main>
        </div>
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
      // Anything from the last few seconds still counts as new, so a push sent while this screen was loading isn't lost
      seen.current = new Set(events.filter((e) => Date.now() - e.at > 6000).map((e) => e.id))
    }
    for (const e of events) {
      if (seen.current.has(e.id)) continue
      seen.current.add(e.id)
      if (e.to === "phone" || e.to === "both") onEvent(e.text, e.kind, e.id)
    }
  }, [events]) // eslint-disable-line react-hooks/exhaustive-deps
}

export function PhoneApp() {
  const { logs, events, phoneLocked } = useStore()
  const now = useNow()
  const review = useReview()
  const todayReview = useReview(TODAY)
  const [editing, setEditing] = React.useState<string | null>(null)
  const [sheet, setSheet] = React.useState<string[] | null>(null)
  const [starting, setStarting] = React.useState<string | null>(null)
  // Notices from web and the server arrive as push notifications, never as toasts
  const [inbox, setInbox] = React.useState<string[]>([])
  const [banner, setBanner] = React.useState<string | null>(null)
  useDeviceEvents((_text, _kind, id) => {
    setInbox((x) => [id, ...x])
    if (!phoneLocked) setBanner(id)
  })
  React.useEffect(() => {
    if (!banner) return
    const t = setTimeout(() => setBanner(null), 8000)
    return () => clearTimeout(t)
  }, [banner])
  // A reset clears every notice, so notifications whose notice is gone go too
  const notes = inbox.map((id) => events.find((e) => e.id === id)).filter((e): e is DeviceEvent => !!e)
  const bannerEvent = banner ? events.find((e) => e.id === banner) : undefined
  const done = (id: string) => {
    setInbox((x) => x.filter((i) => i !== id))
    if (banner === id) setBanner(null)
  }
  const open = (e: DeviceEvent) => {
    actions.lockPhone(false)
    setInbox([])
    setBanner(null)
    if (e.kind === "long" && e.logId) setSheet([e.logId])
  }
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
          <button aria-disabled aria-label="Add, not in this prototype" onClick={() => toast("Only the Timer screen is in this prototype")} className="ml-auto grid size-11 place-items-center">
            <Plus className="size-6" />
          </button>
          <button aria-disabled aria-label="Settings, not in this prototype" onClick={() => toast("Only the Timer screen is in this prototype")} className="grid size-11 place-items-center">
            <Settings className="size-6" />
          </button>
        </div>
        <div className="mt-3 grid grid-cols-2 rounded-full bg-black/[0.06] p-1 text-sm font-medium">
          <span className="rounded-full bg-white py-1.5 text-center shadow-sm">List</span>
          <button aria-disabled onClick={() => toast("Only the Timer screen is in this prototype")} className="min-h-9 text-center text-muted-foreground">
            Pomodoro
          </button>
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
            <span className="rounded bg-black/5 px-1.5 text-[11px] tracking-wide text-muted-foreground">EXAMPLE</span>
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            at least 5h · every day, <span className="text-[var(--tg-accent)]">tap to use ›</span>
          </p>
        </div>

        {logs.length > 0 && (
          <div className="mt-4">
            <SyncConflictCard compact />
          </div>
        )}

        <p className="mt-5 px-2 text-sm font-bold">YOUR ACTIVITY</p>
        {groups.map((g) => {
          const r = g.day === TODAY ? todayReview : review
          const items = logs.filter((l) => dayOf(l.start) === g.day)
          const rows = groupLogs(items)
          const gaps = r.problems.filter((p) => p.kind === "gap")
          return (
            <div key={g.label} className="mt-3">
              <div className="flex items-center gap-2 px-2 pb-2 text-base font-bold">
                <span>{g.label}</span>
                {r.locked && (
                  <span className="flex items-center gap-1 rounded-full bg-[var(--tg-success-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--tg-success-fg)]">
                    <CircleCheck className="size-3.5" aria-hidden /> Confirmed
                  </span>
                )}
                <span className="ml-auto tabular-nums">{fmtDuration(loggedOnDay(logs, g.day, now))}</span>
              </div>
              {r.problems.length > 0 && (
                <div role="status" className="mb-2 flex min-h-12 items-center gap-2 rounded-2xl bg-[var(--tg-warn-bg)] py-1.5 pr-1.5 pl-4 text-sm text-[var(--tg-warn-fg)]">
                  <AlertTriangle className="size-4 shrink-0" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="font-semibold">{r.problems.length} to review</span>
                    {r.afterLogged !== r.logged && (
                      <span className="tabular-nums">
                        {" "}
                        · {fmtDuration(r.logged)} becomes {fmtDuration(r.afterLogged)}
                      </span>
                    )}
                  </span>
                  {r.problems.filter((p) => defaultFix(p)).length > 0 && (
                    <button
                      onClick={() => {
                        const before = actions.acceptAll(g.day, r.now)
                        toast(`Fixes accepted. ${g.label} is now ${fmtDuration(r.afterLogged)}, ${fmtUSD(r.afterEarned)}.`, { action: { label: "Undo", onClick: () => actions.restore(before) } })
                      }}
                      className="min-h-9 shrink-0 rounded-xl bg-white px-3.5 font-semibold text-[var(--tg-ink)]"
                    >
                      Accept all
                    </button>
                  )}
                </div>
              )}
              <div className="space-y-2">
                {rows.map((row) => {
                  const flags = r.problems.filter((p) => row.some((l) => touches(p, l.id)))
                  return (
                    <PhoneRow
                      key={row[0].id}
                      logs={row}
                      flags={flags}
                      now={now}
                      onOpen={() => (row.length > 1 || flags.length ? setSheet(row.map((l) => l.id)) : setEditing(row[0].id))}
                    />
                  )
                })}
                {gaps.map((p) => p.kind === "gap" && (
                  <div key={p.id} className="flex items-center gap-3 rounded-2xl border border-dashed border-[var(--tg-accent)] bg-white/60 px-4 py-3 text-sm">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">Planned, nothing logged</p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {fmtClock(p.start)} – {fmtClock(p.end)} · {fmtDuration(p.end - p.start)}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        const before = actions.fix(p, { kind: "gap" })
                        toast(`Added ${fmtDuration(p.end - p.start)} from your plan.`, { action: { label: "Undo", onClick: () => actions.restore(before) } })
                      }}
                      className="min-h-11 rounded-full bg-[var(--tg-accent)] px-4 text-sm font-semibold text-white"
                    >
                      Add from plan
                    </button>
                  </div>
                ))}
                {!rows.length && !gaps.length && <p className="px-2 text-sm text-muted-foreground">Nothing logged yet</p>}
              </div>
              {g.day === YESTERDAY && !r.locked && r.problems.length === 0 && items.length > 0 && (
                <button
                  onClick={() => {
                    actions.lockDay(g.day, `Yesterday fixed on phone. ${fmtDuration(r.logged)} for KK, ${fmtUSD(r.earned)}.`)
                    toast(`Yesterday confirmed. ${fmtDuration(r.logged)}, ${fmtUSD(r.earned)}, ready to bill.`, { action: { label: "Undo", onClick: () => actions.unlockDay(g.day) } })
                    openScenariosSoon()
                  }}
                  className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[var(--tg-accent)] text-sm font-semibold text-white"
                >
                  <Check className="size-4" aria-hidden /> {DAYS[g.day].long} looks right
                </button>
              )}
            </div>
          )
        })}
      </div>

      {running && (
        <div className="flex items-center gap-3 rounded-t-2xl border-t bg-white px-5 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.04)]">
          <button className="min-w-0 flex-1 text-left" onClick={() => setStarting(running.id)}>
            <p className={cn("font-mono text-2xl font-bold tabular-nums", running.limit != null && now > running.limit && "text-[var(--tg-error-text)]")}>
              {running.limit != null ? (running.limit - now < 0 ? `-${fmtTimer(now - running.limit)}` : fmtTimer(running.limit - now)) : fmtTimer(now - running.start)}
            </p>
            <p className="flex items-center gap-1 truncate text-sm text-muted-foreground">
              {running.description || "+ Add description"} · <Folder className="size-3.5" style={{ color: projectOf(running.projectId)?.color }} />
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

      {!running && <PhoneStartBar onStart={setStarting} />}

      <nav aria-label="Tabs" className="grid grid-cols-5 border-t bg-white pt-1 pb-4 text-[11px] text-muted-foreground">
        {[
          [Clock, running ? fmtDuration(now - running.start) : "Timer", true],
          [Calendar, "Calendar", false],
          [ListChecks, "Tasks", false],
          [BarChart3, "Reports", false],
          [Sparkles, "Toggl AI", false],
        ].map(([Icon, label, active]) => {
          const I = Icon as React.ComponentType<{ className?: string }>
          return (
            <button
              key={label as string}
              aria-current={active ? "page" : undefined}
              aria-disabled={!active || undefined}
              onClick={active ? undefined : () => toast("Only the Timer screen is in this prototype")}
              className={cn("flex min-h-12 flex-col items-center justify-center gap-1", active && "text-[var(--tg-accent-ink)]")}
            >
              <I className="size-6" />
              {label as string}
            </button>
          )
        })}
      </nav>

      {sheet && <LogsSheet ids={sheet} onEdit={setEditing} onClose={() => setSheet(null)} />}
      {editLog && <EditSheet log={editLog} onClose={() => setEditing(null)} />}
      {starting && <StartSheet id={starting} onClose={() => setStarting(null)} />}
      {bannerEvent && !phoneLocked && (
        <div className="absolute inset-x-2 top-1 z-40 animate-in duration-300 fade-in slide-in-from-top-4">
          <Banner e={bannerEvent} onOpen={() => open(bannerEvent)} />
        </div>
      )}
      {phoneLocked && <LockScreen notes={notes} onDone={done} onOpen={open} />}
    </>
  )
}

// Like Toggl: tapping "What are you working on?" starts the timer at once and opens the start sheet
function PhoneStartBar({ onStart }: { onStart: (id: string) => void }) {
  const start = () => onStart(actions.startTimer({ description: "", projectId: null, billable: false }, nowValue(), "phone"))
  return (
    <div className="flex items-center gap-3 rounded-t-2xl border-t bg-white px-5 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.04)]">
      <button onClick={start} className="min-h-12 min-w-0 flex-1 rounded-xl border px-4 text-left text-base text-[var(--tg-text-2)]">
        What are you working on?
      </button>
      <button aria-label="Start timer" onClick={start} className="grid size-14 place-items-center rounded-full bg-[var(--tg-accent)] text-white">
        <Play className="size-5 fill-current" />
      </button>
    </div>
  )
}

const fmtShort = (min: number) => (min < 1 ? `${Math.max(0, Math.floor(min * 60))}s` : fmtDuration(min))

// The start sheet from Toggl's iPhone app, in light mode: describe it, pick a project, edit the start, stop
function StartSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const ref = useDialogFocus<HTMLDivElement>(true, onClose)
  const { logs } = useStore()
  const now = useNow()
  const log = logs.find((l) => l.id === id)
  const [picking, setPicking] = React.useState(false)
  React.useEffect(() => {
    if (!log || log.end !== null) onClose()
  }, [log?.end, !!log]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!log) return null
  const p = projectOf(log.projectId)
  const ran = now - log.start
  const secs = Math.floor(ran * 60)
  const angle = ((secs % 60) / 60) * 2 * Math.PI - Math.PI / 2
  const lastStop = Math.max(...logs.filter((l) => l.end !== null && l.end <= log.start).map((l) => l.end as number), -Infinity)
  const toHHMM = (m: number) => {
    const d = Math.round(((m % 1440) + 1440) % 1440)
    return `${String(Math.floor(d / 60)).padStart(2, "0")}:${String(d % 60).padStart(2, "0")}`
  }

  return (
    <div className="absolute inset-0 z-20 flex flex-col bg-black/30">
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Start timer" className="mt-6 flex flex-1 flex-col overflow-y-auto rounded-t-3xl bg-[var(--tg-phone-bg)] outline-none">
        <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-black/15" />
        <div className="flex items-center px-4 py-2">
          <button
            onClick={() => {
              actions.deleteLog(log.id)
              onClose()
              toast("Timer discarded.")
            }}
            aria-label="Discard this timer"
            className="grid size-11 place-items-center rounded-full border bg-white"
          >
            <X className="size-5" />
          </button>
          <p className="flex-1 text-center text-sm font-semibold tracking-wide">START TIMER</p>
          <button onClick={onClose} aria-label="Done" className="grid size-11 place-items-center rounded-full bg-[var(--tg-accent)] text-white">
            <Check className="size-5" />
          </button>
        </div>

        <div className="px-5">
          <p className="text-3xl font-bold tabular-nums">{fmtShort(ran)}</p>
          <input
            autoFocus
            value={log.description}
            onChange={(e) => actions.updateLog(log.id, { description: e.target.value })}
            placeholder="What are you working on?"
            aria-label="What are you working on?"
            className="mt-1 w-full bg-transparent text-lg outline-none placeholder:text-[var(--tg-text-2)]"
          />
        </div>

        <div className="flex flex-wrap gap-2 px-5 pt-4 text-sm">
          <button onClick={() => setPicking((o) => !o)} aria-expanded={picking} className={cn("min-h-10 rounded-xl border px-3", p && "border-transparent bg-[var(--tg-planned-bg)] text-[var(--tg-planned-fg)]")}>
            {p ? (
              <span className="flex items-center gap-1.5">
                <Folder className="size-4" style={{ color: p.color }} aria-hidden /> {p.name} · {clientOf(p)?.name}
              </span>
            ) : (
              "+ Project or task"
            )}
          </button>
          <button aria-disabled onClick={() => toast("Tags aren't in this prototype")} className="min-h-10 rounded-xl border px-3 text-[var(--tg-text-2)]">
            # Add tags
          </button>
          <button
            onClick={() => {
              const next = !log.billable
              if (next && !p?.rate) toast("No rate yet, so this bills $0. Pick a project with a rate.")
              actions.updateLog(log.id, { billable: next })
            }}
            aria-pressed={log.billable}
            className={cn("min-h-10 rounded-xl border px-3", log.billable && "border-transparent bg-[var(--tg-accent-soft)] text-[var(--tg-accent-ink)]")}
          >
            {log.billable ? "✓ Billable" : "$ Make billable"}
          </button>
        </div>
        {picking && (
          <div className="mx-5 mt-2 overflow-hidden rounded-xl border bg-white">
            {[null, ...PROJECTS.map((x) => x.id)].map((pid) => {
              const proj = projectOf(pid)
              return (
                <button
                  key={pid ?? "none"}
                  onClick={() => {
                    actions.updateLog(log.id, { projectId: pid, billable: proj?.rate ? true : log.billable })
                    setPicking(false)
                  }}
                  className="flex min-h-11 w-full items-center gap-2 border-b px-3 text-left text-sm last:border-b-0"
                >
                  <Folder className="size-4" style={{ color: proj?.color }} aria-hidden /> {proj ? `${proj.name} · ${clientOf(proj)?.name}` : "No project"}
                </button>
              )
            })}
          </div>
        )}

        <div className="mx-4 mt-5 rounded-2xl bg-white p-4">
          <p className="mb-3 flex items-center gap-1.5 text-sm font-medium">
            <Clock className="size-4" aria-hidden /> Edit start time
          </p>
          <div className="flex items-center gap-2 text-sm">
            <label className="flex min-h-11 flex-1 items-center justify-between rounded-xl border px-3">
              <span>{dayOf(log.start) === TODAY ? "Today" : dayOf(log.start) === YESTERDAY ? "Yesterday" : DAYS[dayOf(log.start)].label}</span>
              <input
                type="time"
                aria-label="Start time"
                value={toHHMM(log.start)}
                onChange={(e) => {
                  const [h, m] = e.target.value.split(":").map(Number)
                  const next = dayOf(log.start) * 1440 + h * 60 + m
                  if (next <= now) actions.updateLog(log.id, { start: next })
                }}
                className="bg-transparent text-right tabular-nums outline-none"
              />
            </label>
            <span aria-hidden>→</span>
            <span className="flex-1 text-center tabular-nums">{fmtClock(now)}</span>
          </div>
          <button
            disabled={!isFinite(lastStop)}
            onClick={() => isFinite(lastStop) && actions.updateLog(log.id, { start: lastStop })}
            className="mt-1.5 min-h-8 text-[11px] font-semibold tracking-wide text-[var(--tg-accent-ink)] disabled:opacity-40"
          >
            SET TO LAST STOP TIME
          </button>

          <div className="relative mx-auto mt-2 size-[240px]" aria-hidden>
            <svg viewBox="0 0 240 240" className="size-full">
              <circle cx="120" cy="120" r="104" fill="none" stroke="var(--tg-accent-soft)" strokeWidth="16" />
              {Array.from({ length: 60 }, (_, i) => {
                const a = (i / 60) * 2 * Math.PI
                const r1 = i % 5 === 0 ? 80 : 84
                return <line key={i} x1={120 + Math.cos(a) * r1} y1={120 + Math.sin(a) * r1} x2={120 + Math.cos(a) * 89} y2={120 + Math.sin(a) * 89} stroke="var(--tg-stroke-2)" strokeWidth={i % 5 === 0 ? 2 : 1} />
              })}
              <circle cx={120 + Math.cos(angle) * 104} cy={120 + Math.sin(angle) * 104} r="13" fill="var(--tg-accent)" />
              <path d={`M ${120 + Math.cos(angle) * 104 - 3} ${120 + Math.sin(angle) * 104 - 5} l 8 5 l -8 5 z`} fill="white" />
            </svg>
            <div className="absolute inset-0 grid place-items-center">
              <span className="rounded-xl border bg-white px-4 py-2 font-mono text-3xl font-bold tabular-nums">{fmtTimer(ran)}</span>
            </div>
          </div>
        </div>

        <div className="mt-auto flex justify-center py-6">
          <button
            onClick={() => {
              actions.stopTimer(log.id, nowValue(), "phone")
              onClose()
            }}
            aria-label="Stop timer"
            className="grid size-16 place-items-center rounded-full bg-[var(--tg-stop)] text-white ring-8 ring-[var(--tg-error-bg)]"
          >
            <Square className="size-5 fill-current" />
          </button>
        </div>
      </div>
    </div>
  )
}

// What a push says, by kind
function noteOf(e: DeviceEvent) {
  switch (e.kind) {
    case "nudge":
      return { title: "Time's up", body: e.text }
    case "long":
      return { title: "Running over 24 hours", body: e.text.replace(/^Running over 24 hours\? /, "") }
    case "fixed":
      return { title: "Yesterday fixed on web", body: e.text.replace(/^Yesterday fixed on web\. /, "") }
    case "held":
      return { title: "Phone and web disagree", body: "Tap to pick which one is right." }
    default:
      return { title: e.text, body: "" }
  }
}

// A banner over the open app, sized like iOS: app icon, title, two lines at most. Tap to open.
function Banner({ e, onOpen }: { e: DeviceEvent; onOpen: () => void }) {
  const n = noteOf(e)
  return (
    <button role="status" onClick={onOpen} className="flex w-full items-start gap-2.5 rounded-[22px] bg-white/85 px-3 py-2.5 text-left text-[var(--tg-ink)] shadow-[0_8px_24px_rgba(0,0,0,0.14)] ring-1 ring-black/5 backdrop-blur-xl">
      <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-[9px] bg-[var(--tg-accent)] text-sm font-bold text-white" aria-hidden>
        T
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className="min-w-0 flex-1 truncate text-[15px] leading-5 font-semibold">{n.title}</span>
          <span className="shrink-0 text-[13px] text-[var(--tg-text-2)]">{fmtAgo(e.at)}</span>
        </span>
        {n.body && <span className="line-clamp-2 block text-[14px] leading-[18px]">{n.body}</span>}
      </span>
    </button>
  )
}

// A notification on the lock screen: the same layout, with its actions shown
function Notification({ e, onDone, onOpen }: { e: DeviceEvent; onDone: () => void; onOpen: () => void }) {
  const { logs } = useStore()
  const log = e.logId ? logs.find((l) => l.id === e.logId) : undefined
  const n = noteOf(e)
  const stillRunning = log?.end === null
  const stopAt = e.kind === "nudge" && stillRunning && log?.limit != null ? log.limit : null
  return (
    <div role="alert" className="rounded-[22px] bg-white/85 px-3 py-2.5 text-[var(--tg-ink)] shadow-xl backdrop-blur-xl">
      <button onClick={onOpen} className="flex w-full items-start gap-2.5 text-left">
        <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-[9px] bg-[var(--tg-accent)] text-sm font-bold text-white" aria-hidden>
          T
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-2">
            <span className="min-w-0 flex-1 truncate text-[15px] leading-5 font-semibold">{n.title}</span>
            <span className="shrink-0 text-[13px] text-[var(--tg-text-2)]">{fmtAgo(e.at)}</span>
          </span>
          {n.body && <span className="line-clamp-2 block text-[14px] leading-[18px]">{n.body}</span>}
        </span>
      </button>
      {(stopAt !== null || (e.kind === "long" && stillRunning)) && (
        <div className="mt-2.5 grid grid-cols-2 gap-2 text-sm font-semibold">
          {stopAt !== null ? (
            <button
              onClick={() => {
                actions.stopTimer(log!.id, stopAt, "phone")
                onDone()
              }}
              className="min-h-10 rounded-xl bg-[var(--tg-stop-ink)] text-white"
            >
              Stop at {fmtClock(stopAt)}
            </button>
          ) : (
            <button onClick={onOpen} className="min-h-10 rounded-xl bg-[var(--tg-accent)] text-white">
              Review it
            </button>
          )}
          <button onClick={onDone} className="min-h-10 rounded-xl bg-black/[0.06]">
            Keep going
          </button>
        </div>
      )}
    </div>
  )
}

const fmtAgo = (at: number) => {
  const m = Math.floor((Date.now() - at) / 60000)
  return m < 1 ? "now" : `${m}m ago`
}

// The running timer on the lock screen, as Toggl's iPhone app shows it today: time, description, project, stop
function LiveActivity() {
  const { logs } = useStore()
  const now = useNow()
  const running = logs.find((l) => l.end === null)
  if (!running) return null
  const p = projectOf(running.projectId)
  const left = running.limit != null ? running.limit - now : null
  const over = left !== null && left < 0
  const time = left !== null ? (over ? `-${fmtTimer(-left)}` : fmtTimer(left)) : fmtTimer(now - running.start)
  return (
    <div aria-label="Running timer" role="group" className="flex items-start gap-3 rounded-3xl bg-[#1c1b1d]/90 p-4 text-white shadow-xl backdrop-blur">
      <div className="min-w-0 flex-1">
        <p className={cn("text-4xl font-semibold tracking-tight tabular-nums", over ? "text-[#ff8a7a]" : "text-[#d28fc8]")}>{time.replace(/^0:/, "")}</p>
        <p className="mt-1 truncate text-lg font-semibold">{running.description || "No description"}</p>
        <p className="flex items-center gap-1.5 truncate text-sm text-white/75">
          <Folder className="size-4 shrink-0 fill-current" aria-hidden /> {p ? `${p.name} · ${clientOf(p)?.name}` : "No project"}
        </p>
      </div>
      <div className="flex flex-col items-end justify-between self-stretch">
        <button aria-label="Stop timer" onClick={() => actions.stopTimer(running.id, nowValue(), "phone")} className="grid size-14 place-items-center rounded-full bg-[var(--tg-stop)] text-white">
          <Square className="size-5 fill-current" />
        </button>
        <span className="text-xs font-semibold tracking-tight text-white/85">Toggl Track</span>
      </div>
    </div>
  )
}

// The lock screen. Pushes come from Toggl's server, so they arrive with the app closed.
function LockScreen({ notes, onDone, onOpen }: { notes: DeviceEvent[]; onDone: (id: string) => void; onOpen: (e: DeviceEvent) => void }) {
  const now = useNow()
  const d = DAYS[dayOf(now)]
  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-gradient-to-b from-[var(--tg-lock-top)] to-[var(--tg-lock-bottom)] px-3 pt-12 text-white">
      <p className="mt-2 text-center text-sm opacity-80">
        {d.long}, {d.monthLong} {d.date}
      </p>
      <p className="text-center text-7xl font-semibold tracking-tight tabular-nums">{fmtClock(now).replace(/ [AP]M/, "")}</p>
      <div className="mt-6 min-h-0 flex-1 space-y-2 overflow-y-auto">
        <LiveActivity />
        {notes.map((e) => (
          <Notification key={e.id} e={e} onDone={() => onDone(e.id)} onOpen={() => onOpen(e)} />
        ))}
        {!notes.length && <p className="pt-4 text-center text-sm opacity-75">No notifications. Alerts from Toggl show up here.</p>}
      </div>
      <button onClick={() => actions.lockPhone(false)} className="mx-auto mt-3 mb-6 rounded-full bg-white/15 px-5 py-2 text-sm font-medium">
        Open Toggl
      </button>
    </div>
  )
}

// Toggl groups logs with the same description and project into one row. The running timer stays on its own.
function groupLogs(items: TimeLog[]) {
  const map = new Map<string, TimeLog[]>()
  for (const l of [...items].sort((a, b) => b.start - a.start)) {
    const key = l.end === null ? `run:${l.id}` : `${l.description}|${l.projectId}`
    map.set(key, [...(map.get(key) ?? []), l])
  }
  return [...map.values()]
}

function touches(p: Problem, id: string) {
  if (p.kind === "runaway" || p.kind === "noProject") return p.logId === id
  if (p.kind === "overlap") return p.a === id || p.b === id
  return false
}

const flagWord = (p: Problem) => ({ runaway: "Still running", overlap: "Overlap", gap: "Gap", noProject: "No project", over24: "Over 24h" })[p.kind]

function PhoneRow({ logs, flags, now, onOpen }: { logs: TimeLog[]; flags: Problem[]; now: number; onOpen: () => void }) {
  const log = logs[0]
  const p = projectOf(log.projectId)
  const running = log.end === null
  const total = logs.reduce((t, l) => t + endOf(l, now) - l.start, 0)
  const words = [...new Set(flags.map(flagWord))]
  const tidy = !flags.length && logs.every((l) => isShortBlank(l, now))
  return (
    <button onClick={onOpen} className="flex w-full items-center gap-3 rounded-2xl bg-white px-4 py-3 text-left">
      {logs.length > 1 && (
        <span className="grid size-8 shrink-0 place-items-center rounded-lg border-[1.5px] border-[var(--tg-ink)] text-sm font-medium tabular-nums" aria-label={`${logs.length} logs grouped`}>
          {logs.length}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className={cn("truncate text-base font-medium", !log.description && "text-[var(--tg-text-2)]")}>{log.description || "+ Add description"}</p>
        <p className="flex items-center gap-1 truncate text-sm" style={{ color: p?.color }}>
          <Folder className="size-3.5 fill-current" /> {p?.name ?? <span className="text-muted-foreground">No project</span>}
          {p && <span className="text-muted-foreground"> · {clientOf(p)?.name}</span>}
        </p>
        {tidy && <p className="mt-1 text-xs text-[var(--tg-text-2)]">Short, probably accidental · tap to tidy</p>}
        {words.length > 0 && (
          <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-[var(--tg-warn-fg)]">
            <AlertTriangle className="size-3" aria-hidden /> {words.join(" · ")}
          </p>
        )}
      </div>
      <div className="flex flex-col items-end gap-1.5 text-sm">
        <span className="flex items-center gap-1 font-semibold tabular-nums">
          {log.billable && <DollarSign className="size-4 text-[var(--tg-accent)]" />}
          {running ? fmtTimer(now - log.start) : fmtDuration(total)}
        </span>
        {logs.length > 1 ? <ChevronRight className="size-4 text-muted-foreground" /> : <Play className="size-4 fill-current" />}
      </div>
    </button>
  )
}

// The drawer behind a row: what's wrong with it, and every log in it, each editable on its own.
function LogsSheet({ ids, onEdit, onClose }: { ids: string[]; onEdit: (id: string) => void; onClose: () => void }) {
  const ref = useDialogFocus<HTMLDivElement>(true, onClose)
  const s = useStore()
  const now = Math.floor(useNow())
  const items = s.logs.filter((l) => ids.includes(l.id)).sort((a, b) => a.start - b.start)
  const yR = useReview(YESTERDAY)
  const tR = useReview(TODAY)
  React.useEffect(() => {
    if (!items.length) onClose()
  }, [items.length]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!items.length) return null
  const problems = [...yR.problems, ...tR.problems].filter((p) => items.some((l) => touches(p, l.id)))
  const noProject = problems.filter((p) => p.kind === "noProject")
  const total = items.reduce((t, l) => t + endOf(l, now) - l.start, 0)
  const head = items[0]
  const canCombine = items.length > 1 && items.every((l) => l.end !== null)
  const combined = canCombine ? coveredMinutes(items) : 0

  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-end bg-black/30" onClick={onClose}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Logs in this row" onClick={(e) => e.stopPropagation()} className="max-h-[85%] overflow-y-auto rounded-t-3xl outline-none bg-[var(--tg-phone-bg)] pb-6">
        <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-black/15" />
        <div className="flex items-start px-5 pt-3">
          <div className="min-w-0 flex-1">
            <p className="text-2xl font-bold tabular-nums">{fmtDuration(total)}</p>
            <p className="text-sm text-muted-foreground">
              {items.length > 1 ? `${items.length} logs · ` : ""}
              {head.description || "No description"} · {projectOf(head.projectId)?.name ?? "No project"}
            </p>
          </div>
          <button onClick={onClose} aria-label="Close" className="grid size-10 place-items-center rounded-full border bg-white">
            <X className="size-5" />
          </button>
        </div>

        {items.every((l) => isShortBlank(l, now)) && (
          <div className="mx-4 mt-3 rounded-2xl bg-white px-4 py-3 text-sm">
            <p className="font-semibold">Probably accidental taps</p>
            <p className="text-xs text-[var(--tg-text-2)]">Short, with no description or project. They don't change your bill.</p>
            <div className="mt-2 flex gap-2">
              <button
                onClick={() => {
                  const before = actions.tidyShort(items.map((l) => l.id), false)
                  toast(`Deleted ${items.length} short ${items.length === 1 ? "log" : "logs"}.`, { action: { label: "Undo", onClick: () => actions.restore(before) } })
                  onClose()
                }}
                className="min-h-11 rounded-full bg-[var(--tg-accent)] px-4 text-sm font-semibold text-white"
              >
                Delete {items.length === 1 ? "it" : `all ${items.length}`}
              </button>
              <button
                onClick={() => {
                  actions.tidyShort(items.map((l) => l.id), true)
                  onClose()
                }}
                className="min-h-11 rounded-full px-4 text-sm font-medium text-[var(--tg-text-2)]"
              >
                {items.length === 1 ? "Keep it" : "Keep them"}
              </button>
            </div>
          </div>
        )}
        {problems.length > 0 && (
          <div className="mt-3 space-y-2 px-4">
            <p className="px-1 text-[11px] font-semibold tracking-[0.32px] text-[var(--tg-warn-fg)] uppercase">To review</p>
            {problems.filter((p) => p.kind !== "noProject" || noProject.length === 1).map((p) => (
              <SheetProblem key={p.id} p={p} now={now} />
            ))}
            {noProject.length > 1 && (
              <div className="rounded-2xl border border-[var(--tg-warn-stroke)] bg-[var(--tg-warn-soft)] px-4 py-3 text-sm">
                <p className="font-semibold">{noProject.length} logs have no project</p>
                <p className="text-xs text-[var(--tg-text-2)]">So they can't reach a client or a rate. Give each its own project below, or put them all on one.</p>
                <button
                  onClick={() => {
                    const before = s.logs
                    for (const p of noProject) if (p.kind === "noProject") actions.updateLog(p.logId, { projectId: "kka", billable: true })
                    toast(`${noProject.length} logs added to Kold Karobar A.`, { action: { label: "Undo", onClick: () => actions.replaceLogs(before) } })
                  }}
                  className="mt-2 min-h-11 rounded-full bg-[var(--tg-accent)] px-4 text-sm font-semibold text-white"
                >
                  Add all to Kold Karobar A
                </button>
              </div>
            )}
          </div>
        )}

        <p className="mt-4 px-5 text-[11px] font-semibold tracking-[0.32px] text-muted-foreground uppercase">{items.length > 1 ? "Each log" : "The log"}</p>
        <div className="mt-2 space-y-2 px-4">
          {items.map((l) => {
            const flagged = problems.filter((p) => touches(p, l.id))
            return (
              <div key={l.id} className={cn("rounded-2xl bg-white px-4 py-3", flagged.length > 0 && "ring-1 ring-[var(--tg-warn-stroke)]")}>
                <div className="flex items-center gap-2 text-sm">
                  <span className="flex-1 tabular-nums">
                    {fmtClock(l.start)} – {l.end === null ? "running" : fmtClock(l.end)}
                  </span>
                  <span className="font-semibold tabular-nums">{fmtDuration(endOf(l, now) - l.start)}</span>
                </div>
                {flagged.length > 0 && (
                  <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-[var(--tg-warn-fg)]">
                    <AlertTriangle className="size-3" /> {[...new Set(flagged.map(flagWord))].join(" · ")}
                  </p>
                )}
                <div className="mt-2 flex items-center gap-2">
                  <label className="sr-only" htmlFor={`proj-${l.id}`}>
                    Project for {fmtClock(l.start)} log
                  </label>
                  <select
                    id={`proj-${l.id}`}
                    value={l.projectId ?? ""}
                    onChange={(e) => {
                      const projectId = e.target.value || null
                      const proj = projectOf(projectId)
                      actions.updateLog(l.id, { projectId, billable: proj?.rate ? true : l.billable })
                    }}
                    className="min-h-11 min-w-0 flex-1 rounded-xl border bg-white px-3 text-sm"
                  >
                    <option value="">No project</option>
                    {PROJECTS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} · {clientOf(p)?.name}
                      </option>
                    ))}
                  </select>
                  <button onClick={() => onEdit(l.id)} className="min-h-11 rounded-xl border bg-white px-4 text-sm font-medium">
                    Edit
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        {canCombine && (
          <div className="mt-4 px-4">
            <button
              onClick={() => {
                const before = actions.combineLogs(items.map((l) => l.id))
                toast(`Combined into one log, ${fmtDuration(combined)}.`, { action: { label: "Undo", onClick: () => actions.replaceLogs(before) } })
                onClose()
              }}
              className="w-full rounded-2xl border bg-white py-3 text-sm font-semibold"
            >
              Combine into one log, {fmtDuration(combined)}
            </button>
            <p className="mt-1.5 text-center text-xs text-muted-foreground">
              Starts at {fmtClock(items[0].start)}.{combined < total ? ` Time logged twice counts once, so ${fmtDuration(total)} becomes ${fmtDuration(combined)}.` : " Keeps the total."}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

function SheetProblem({ p, now }: { p: Problem; now: number }) {
  const s = useStore()
  const fix = defaultFix(p)
  const effect = fix ? effectOf(s.logs, p, fix, now) : null
  const detail =
    p.kind === "runaway"
      ? `Started ${fmtClock(p.start)} ${DAYS[dayOf(p.start)].long}.${p.planEnd ? ` Your plan ended at ${fmtClock(p.planEnd)}.` : ""}`
      : p.kind === "overlap"
        ? `${fmtClock(p.from)} – ${fmtClock(p.to)} is logged twice.`
        : p.kind === "noProject"
          ? "No project, so it can't reach a client or a rate. Pick one below, or:"
          : ""
  const cta = fix?.kind === "runaway" ? `Stop at ${fmtClock(fix.end)}` : fix?.kind === "overlap" ? "Count it once" : fix?.kind === "noProject" ? `Add to ${projectOf(fix.projectId)?.name}` : null
  return (
    <div className="rounded-2xl border border-[var(--tg-warn-stroke)] bg-[var(--tg-warn-soft)] px-4 py-3 text-sm">
      <p className="font-semibold">{titleOf(p)}</p>
      {detail && <p className="text-xs text-[var(--tg-text-2)]">{detail}</p>}
      {fix && cta && (
        <div className="mt-2 flex items-center gap-2">
          <button
            onClick={() => {
              const text = fixedText(p, fix, effect)
              const before = actions.fix(p, fix)
              toast(text, { action: { label: "Undo", onClick: () => actions.restore(before) } })
            }}
            className="min-h-11 rounded-full bg-[var(--tg-accent)] px-4 text-sm font-semibold text-white"
          >
            {cta}
          </button>
          {effect && (effect.minutes !== 0 || effect.money !== 0) && <span className="text-xs text-[var(--tg-text-2)] tabular-nums">{signed(effect.minutes, effect.money)}</span>}
          <button onClick={() => actions.dismiss(p.id)} className="ml-auto min-h-11 px-2 text-sm text-[var(--tg-text-2)] underline">
            Leave it
          </button>
        </div>
      )}
    </div>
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
      <div className="mt-10 flex flex-1 flex-col rounded-t-3xl bg-[var(--tg-phone-bg)]">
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
          {log.billable && <span className="rounded-xl bg-[var(--tg-accent-soft)] px-3 py-2 text-[var(--tg-accent-ink)]">✓ Billable</span>}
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
            <button onClick={() => setEnd(Math.floor(nowValue()))} className="mx-auto mt-3 flex items-center gap-2 rounded-full bg-[var(--tg-stop-ink)] px-4 py-2 text-sm font-medium text-white">
              <Square className="size-3.5 fill-current" /> Stop now
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

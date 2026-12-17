import * as React from "react"
import { AlertTriangle, Briefcase, Check, ChevronDown, CircleCheck, Clock, Copy, MoreHorizontal, Plus, Sparkles, Undo2, UserRound, X } from "lucide-react"
import { toast } from "sonner"

import { DAYS, TODAY, YESTERDAY, at, dayOf, earnedOnDay, endOf, fmtClock, fmtDuration, fmtUSD, loggedOnDay, plannedOnDay, projectOf, type TimeLog } from "@/data"
import { applyAll, defaultFix, effectOf, findProblems, shortBlanks, signed, titleOf, whyOf, type Fix, type Problem } from "@/review"
import { actions, lockOf, useNow, useStore } from "@/store"
import { SyncConflictCard } from "@/components/sync-conflict"
import { RunAlert } from "@/components/run-alert"
import { focusOn, openScenariosSoon, paneWidth, setUI, useUI } from "@/ui"
import { cn } from "@/lib/utils"

export const dayName = (d: number) => DAYS[d].long

export function useReview(day: number = YESTERDAY) {
  const s = useStore()
  const now = Math.floor(useNow()) // whole minutes, so money reads $330, not $330.01
  const problems = findProblems(s.logs, s.planned, day, now, s.dismissed)
  const lk = lockOf(s, day)
  const locked = lk.locked
  const after = applyAll(s.logs, s.planned, day, now, s.dismissed)
  return {
    s,
    now,
    day,
    problems: locked ? [] : problems,
    locked,
    changedAfterLock: lk.changed,
    logged: loggedOnDay(s.logs, day, now),
    planned: plannedOnDay(s.planned, day),
    earned: earnedOnDay(s.logs, day, now),
    afterLogged: loggedOnDay(after, day, now),
    afterEarned: earnedOnDay(after, day, now),
  }
}

// Total problems across the days the review covers, for the side pane toggle
export function useReviewCount() {
  const y = useReview(YESTERDAY)
  const t = useReview(TODAY)
  return y.problems.length + t.problems.length
}

// What a fix did, in the words of the fix. Used by the card, the calendar and the phone.
export function fixedText(p: Problem, f: Fix, effect: { minutes: number; money: number } | null) {
  const delta = effect && (effect.minutes || effect.money) ? ` ${signed(effect.minutes, effect.money)}.` : ""
  if (f.kind === "runaway") return `Timer ended at ${fmtClock(f.end)} ${dayName(dayOf(f.end))}.${delta}`
  if (f.kind === "overlap") return `Overlap counted once.${delta}`
  if (f.kind === "gap" && p.kind === "gap") return `Added ${fmtDuration(p.end - p.start)} from your plan.${delta}`
  if (f.kind === "noProject") return `Added to ${projectOf(f.projectId)?.name ?? "the project"}.${delta}`
  return `${titleOf(p)} fixed.`
}
export const leftText = (p: Problem) => (p.kind === "gap" ? "Left empty. Toggl won't flag it again." : "Left as it is. Toggl won't flag it again.")

function undoToast(message: string, before: ReturnType<typeof actions.fix>) {
  toast(message, { action: { label: "Undo", onClick: () => actions.restore(before) } })
}

// The banner above the calendar. Replaces "Back at it?", which only restarts the last timer.
export function DayBanner() {
  const r = useReview(YESTERDAY)
  const ui = useUI()
  if (r.locked) return null
  if (!r.problems.length) return null
  return (
    <div role="status" className="mx-6 mb-3 flex items-center gap-3 rounded-lg bg-[var(--tg-warn-bg)] px-4 py-2.5 text-sm text-[var(--tg-warn-fg)]">
      <AlertTriangle className="size-4 shrink-0" />
      <span className="font-semibold whitespace-nowrap">Yesterday needs a look.</span>
      <span className="min-w-0 truncate tabular-nums">
        {fmtDuration(r.logged)} logged, about {fmtDuration(r.planned)} planned · {fmtUSD(r.earned)} earned at $20/h
      </span>
      {!ui.paneOpen && (
        <button onClick={() => setUI({ paneOpen: true })} className="ml-auto shrink-0 rounded-lg bg-[var(--tg-accent)] px-3 py-1.5 font-semibold text-white">
          Review {r.problems.length}
        </button>
      )}
    </div>
  )
}

// Toggl's right side pane. The review sits on top when a day needs a look; Goals and Tasks stay below.
export function SidePane() {
  const ui = useUI()
  const today = useReview(TODAY)
  const yesterday = useReview(YESTERDAY)
  const s = useStore()
  if (!ui.paneOpen) return null
  return (
    <aside aria-label="Side pane" style={{ width: paneWidth(ui.webWidth) }} className="flex shrink-0 flex-col border-l bg-background">
      <div className="flex h-11 shrink-0 items-center justify-end px-3">
        <button aria-label="Close side pane" onClick={() => setUI({ paneOpen: false })} className="grid size-8 place-items-center rounded-lg text-[var(--tg-text-2)] hover:bg-muted">
          <X className="size-4" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="px-5 pb-4 empty:hidden">
          <RunAlert inPane />
        </div>
        {s.held.length > 0 && (
          <div className="px-5 pt-4">
            <SyncConflictCard />
          </div>
        )}
        {(!yesterday.locked || yesterday.changedAfterLock) && <DayReview day={YESTERDAY} />}
        {today.problems.length > 0 && <DayReview day={TODAY} />}
        <TidyUp />
        <GoalsAndTasks />
      </div>
    </aside>
  )
}

function DayReview({ day }: { day: number }) {
  const r = useReview(day)
  const [open, setOpen] = React.useState(true)
  return (
    <section aria-label={`Review ${dayName(day)}`} className="border-b">
      <div className="px-5 pt-4 pb-3 text-sm">
        <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-2 text-left">
          <Sparkles className="size-4 shrink-0 text-[var(--tg-accent)]" aria-hidden />
          <h3 className="font-semibold">{day === TODAY ? "Today's review" : "Yesterday's review"}</h3>
          <ChevronDown className={cn("ml-auto size-4 text-muted-foreground transition-transform", !open && "-rotate-90")} aria-hidden />
        </button>
        <p className="mt-0.5 pl-6 text-xs text-muted-foreground tabular-nums">
          {dayName(day)}, {DAYS[day].month} {DAYS[day].date} · {fmtDuration(r.logged)} logged · {fmtDuration(r.planned)} planned · {fmtUSD(r.earned)} earned
        </p>
      </div>

      {open && (
        <div className="space-y-3 px-5 pb-4">
          {r.changedAfterLock && (
            <p role="status" className="flex items-start gap-2 rounded-lg border border-[var(--tg-warn-stroke)] bg-[var(--tg-warn-soft)] px-3 py-2.5 text-xs text-[var(--tg-warn-fg)]">
              <Undo2 className="mt-0.5 size-3.5 shrink-0" />
              <span>
                <span className="font-semibold">{dayName(day)} changed after you confirmed it.</span> It's open again, so Toggl checked it again.
              </span>
            </p>
          )}
          {r.locked ? (
            <Locked day={day} />
          ) : r.problems.length ? (
            <>
              <AcceptAll day={day} />
              {r.problems.map((p) => (
                <ProblemCard key={p.id} p={p} day={day} />
              ))}
              <p className="px-1 text-xs text-[var(--tg-text-4)]">Nothing changes until you tap. Every fix can be undone.</p>
            </>
          ) : (
            <AllClear day={day} />
          )}
        </div>
      )}
    </section>
  )
}

function AcceptAll({ day }: { day: number }) {
  const r = useReview(day)
  return (
    <button
      onClick={() => {
        const before = actions.acceptAll(day, r.now)
        undoToast(`${r.problems.length} fixes accepted. ${dayName(day)} is now ${fmtDuration(r.afterLogged)}, ${fmtUSD(r.afterEarned)}.`, before)
      }}
      className="flex w-full items-center gap-3 rounded-full bg-[var(--tg-proto-bar)] py-2 pr-4 pl-4 text-left text-sm text-white hover:bg-[var(--tg-proto-bar-2)]"
    >
      <span className="font-semibold">Accept all ({r.problems.length})</span>
      <span className="ml-auto text-xs text-white/70 tabular-nums">
        {fmtDuration(r.logged)} → {fmtDuration(r.afterLogged)} · {fmtUSD(r.afterEarned)}
      </span>
    </button>
  )
}

function issueOf(p: Problem, logs: TimeLog[], now: number) {
  const rate = (mins: number) => fmtUSD((mins / 60) * 20)
  switch (p.kind) {
    case "runaway": {
      const l = logs.find((x) => x.id === p.logId)
      const mins = l ? endOf(l, now) - l.start : 0
      return `${l?.end === null ? "Running" : "Ran"} ${fmtDuration(mins)} · ${rate(mins)} so far`
    }
    case "overlap":
      return `${fmtDuration(p.to - p.from)} counted twice · ${rate(p.to - p.from)}`
    case "gap":
      return `${fmtDuration(p.end - p.start)} planned, ${rate(p.end - p.start)} not logged`
    case "noProject":
      return "Bills $0. No client or rate"
    case "over24":
      return `${fmtDuration(p.minutes)} in one day`
  }
}

const ICONS = { runaway: Clock, overlap: Copy, gap: Clock, noProject: AlertTriangle, over24: AlertTriangle }

const toHHMM = (min: number) => {
  const m = ((min % 1440) + 1440) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`
}

function ProblemCard({ p, day }: { p: Problem; day: number }) {
  const r = useReview(day)
  const ui = useUI()
  const [why, setWhy] = React.useState(false)
  const [chosen, setChosen] = React.useState<Fix | null>(defaultFix(p))
  const planEnd = p.kind === "runaway" ? p.planEnd : null
  const [endMode, setEndMode] = React.useState<"plan" | "last" | "type">(planEnd ? "plan" : "type")
  const [typed, setTyped] = React.useState(() => toHHMM(p.kind === "runaway" ? (p.planEnd ? p.planEnd + 30 : p.start + 60) : 0))
  const focused = ui.focus?.id === p.id
  const cardRef = React.useRef<HTMLElement>(null)
  React.useEffect(() => {
    if (focused) cardRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" })
  }, [focused, ui.focus?.at])
  const Icon = ICONS[p.kind]
  const typedEnd = (() => {
    const [h, m] = typed.split(":").map(Number)
    return Number.isNaN(h) ? at(day, 17) : at(day, h, m || 0)
  })()
  const fix: Fix | null =
    p.kind === "runaway" ? { kind: "runaway", end: endMode === "plan" && p.planEnd ? p.planEnd : endMode === "last" ? p.lastActivity : typedEnd } : chosen
  const effect = fix ? effectOf(r.s.logs, p, fix, r.now) : null
  const logA = p.kind === "overlap" ? r.s.logs.find((l) => l.id === p.a) : null

  const focus = () => {
    const s = p.kind === "overlap" ? p.from : p.kind === "over24" ? at(p.day, 0) : p.start
    const e = p.kind === "overlap" ? p.to : p.kind === "gap" || p.kind === "noProject" ? p.end : p.kind === "runaway" ? (p.planEnd ?? s + 60) : s + 60
    focusOn(p.id, s, e)
  }

  const accept = () => {
    if (!fix) return
    undoToast(fixedText(p, fix, effect), actions.fix(p, fix))
  }
  const dismiss = () => {
    undoToast(leftText(p), actions.dismiss(p.id))
  }

  const [changing, setChanging] = React.useState(false)
  const short = `${DAYS[day].short} ${fmtClock(fix?.kind === "runaway" ? fix.end : 0)}`
  const suggestion =
    p.kind === "runaway" && fix?.kind === "runaway"
      ? `End ${short}${endMode === "plan" ? ", from your plan" : endMode === "last" ? ", last activity" : ""}`
      : p.kind === "overlap" && chosen?.kind === "overlap"
        ? chosen.trim === "later"
          ? `Start the ${fmtClock(p.from)} log at ${fmtClock(p.to)}`
          : `End the ${logA ? fmtClock(logA.start) : ""} log at ${fmtClock(p.from)}`
        : p.kind === "gap"
          ? `Add ${fmtClock(p.start)} to ${fmtClock(p.end)}, from your plan`
          : p.kind === "noProject"
            ? `Add to Kold Karobar A · KK`
            : "Clears once the others are fixed"

  return (
    <article
      ref={cardRef}
      onClick={(e) => {
        // Clicking the card shows it on the calendar. Hover and Tab leave the calendar alone.
        if (!(e.target as HTMLElement).closest("input, label, button:not([data-card-head])")) focus()
      }}
      className={cn("rounded-lg border bg-background transition-shadow", focused && "border-[var(--tg-accent)] shadow-[0_0_0_3px_#f6e5f3]")}
    >
      <div className="flex items-start gap-2.5 px-3.5 pt-3">
        <Icon className="mt-0.5 size-4 shrink-0 text-[var(--tg-error-fg)]" aria-hidden />
        <button data-card-head onClick={focus} aria-label={`${titleOf(p)}. Show it on the calendar`} className="min-w-0 flex-1 text-left">
          <span className="block text-sm font-semibold">{titleOf(p)}</span>
          <span className="block text-xs text-[var(--tg-error-fg)] tabular-nums">{issueOf(p, r.s.logs, r.now)}</span>
        </button>
        <div className="-mt-0.5 -mr-1 flex shrink-0 items-center gap-1">
          <IconButton label={why ? "Hide why" : "Why? Toggl AI explains"} onClick={() => setWhy((w) => !w)} pressed={why} className="text-[var(--tg-accent)] hover:bg-[var(--tg-accent-soft)]">
            <Sparkles className="size-4" />
          </IconButton>
          <IconButton label={p.kind === "gap" ? "Not work, leave it empty" : "Leave it"} onClick={dismiss} className="border text-[var(--tg-text-2)] hover:bg-muted">
            <X className="size-4" />
          </IconButton>
          {fix && (
            <IconButton label={`Accept: ${suggestion}`} onClick={accept} className="border border-[var(--tg-success-stroke)] bg-[var(--tg-success-bg)] text-[var(--tg-success-fg)] hover:bg-[var(--tg-success-hover)]">
              <Check className="size-4" />
            </IconButton>
          )}
        </div>
      </div>

      <div className="mt-2.5 border-t border-dashed border-[var(--tg-stroke-2)] px-3.5 py-2.5 pl-[38px]">
        {p.kind === "runaway" && fix?.kind === "runaway" ? (
          <p className="text-sm text-[var(--tg-text-2)]">
            End {DAYS[day].short}{" "}
            <button
              onClick={() => setChanging((c) => !c)}
              aria-expanded={changing}
              aria-label={`End time ${fmtClock(fix.end)}. Pick another`}
              className="inline-flex items-center gap-0.5 rounded-md border border-[var(--tg-stroke-2)] bg-white px-1.5 font-medium text-[var(--tg-ink)] tabular-nums hover:border-[var(--tg-accent)]"
            >
              {fmtClock(fix.end)} <ChevronDown className={cn("size-3.5 transition-transform", changing && "rotate-180")} aria-hidden />
            </button>
            {endMode === "plan" ? ", from your plan" : endMode === "last" ? ", last activity" : ""}
          </p>
        ) : (
          <p className="text-sm text-[var(--tg-text-2)]">{suggestion}</p>
        )}
        <div className="mt-0.5 flex items-center gap-2 text-xs text-[var(--tg-text-4)] tabular-nums">
          {effect && (effect.minutes !== 0 || effect.money !== 0) && <span>{signed(effect.minutes, effect.money).replace(", ", " · ")}</span>}
          {p.kind === "runaway" && (
            <button onClick={() => setChanging((c) => !c)} aria-expanded={changing} className="ml-auto flex min-h-7 items-center gap-0.5 font-medium text-[var(--tg-accent-ink)] hover:underline">
              Other end times
            </button>
          )}
          {p.kind === "overlap" && chosen?.kind === "overlap" && (
            <button
              onClick={() => setChosen({ kind: "overlap", trim: chosen.trim === "later" ? "earlier" : "later" })}
              className="ml-auto flex min-h-7 items-center font-medium text-[var(--tg-accent-ink)] hover:underline"
            >
              Trim the {chosen.trim === "later" ? (logA ? fmtClock(logA.start) : "other") : fmtClock(p.from)} log instead
            </button>
          )}
        </div>
          {changing && p.kind === "runaway" && (
            <div className="mt-1 space-y-0.5 text-sm">
              {p.planEnd && (
                <Choice on={endMode === "plan"} onClick={() => setEndMode("plan")}>
                  {fmtClock(p.planEnd)} <span className="text-[var(--tg-text-2)]">· plan end</span>
                </Choice>
              )}
              <Choice on={endMode === "last"} onClick={() => setEndMode("last")}>
                {fmtClock(p.lastActivity)} <span className="text-[var(--tg-text-2)]">· last activity</span>
              </Choice>
              <label className={cn("flex cursor-pointer items-center gap-2 rounded-md px-2 py-1", endMode === "type" && "bg-[var(--tg-accent-soft)]")}>
                <input type="radio" checked={endMode === "type"} onChange={() => setEndMode("type")} className="accent-[var(--tg-accent)]" />
                <span className="sr-only">Type a time</span>
                <input
                  type="time"
                  aria-label={`End time on ${dayName(day)}`}
                  value={typed}
                  onFocus={() => setEndMode("type")}
                  onChange={(e) => {
                    setTyped(e.target.value)
                    setEndMode("type")
                  }}
                  className="rounded-md border bg-background px-1.5 py-0.5 text-sm"
                />
              </label>
            </div>
          )}
        </div>
      {why && <p className="mx-3.5 mb-3 rounded-lg bg-[var(--tg-accent-soft)] px-3 py-2 text-xs leading-relaxed text-[var(--tg-accent-120)]">{whyOf(p, r.s.logs, r.s.planned, r.now)}</p>}
    </article>
  )
}

// A square icon button with a tooltip, for Why, Leave it and Accept
function IconButton({ label, onClick, className, pressed, children }: { label: string; onClick: () => void; className?: string; pressed?: boolean; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} aria-pressed={pressed} className={cn("grid size-8 place-items-center rounded-lg", className)}>
      {children}
    </button>
  )
}

function Choice({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <label className={cn("flex cursor-pointer items-center gap-2 rounded-md px-2 py-1", on && "bg-[var(--tg-accent-soft)]")}>
      <input type="radio" checked={on} onChange={onClick} className="accent-[var(--tg-accent)]" />
      <span>{children}</span>
    </label>
  )
}

function AllClear({ day }: { day: number }) {
  const r = useReview(day)
  const [locking, setLocking] = React.useState(false)
  const lock = () => {
    setLocking(true)
    // Show it lock, then let the card fold into the header line
    setTimeout(() => {
      actions.lockDay(day, `Yesterday fixed on web. ${fmtDuration(r.logged)} for KK, ${fmtUSD(r.earned)}.`)
      toast(`${dayName(day)} confirmed. ${fmtDuration(r.logged)}, ${fmtUSD(r.earned)}, ready to bill.`, { action: { label: "Undo", onClick: () => actions.unlockDay(day) } })
      if (day === YESTERDAY) openScenariosSoon()
    }, 900)
  }
  return (
    <div className={cn("rounded-lg border p-4 transition-opacity delay-300 duration-500", locking && "opacity-0")}>
      <p className="text-sm font-semibold">{dayName(day)} adds up</p>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
        {[
          ["Logged", fmtDuration(r.logged)],
          ["Planned", fmtDuration(r.planned)],
          ["Earned", fmtUSD(r.earned)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-lg bg-muted py-2">
            <dt className="text-[11px] font-semibold tracking-[0.32px] text-[var(--tg-text-2)] uppercase">{k}</dt>
            <dd className="text-lg font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-muted-foreground">Confirming keeps the fix. If your phone syncs older data later, Toggl asks first.</p>
      <button
        onClick={lock}
        disabled={locking}
        className={cn(
          "mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-colors",
          locking ? "bg-[var(--tg-success-bg)] text-[var(--tg-success-fg)]" : "bg-[var(--tg-accent)] text-white hover:bg-[var(--tg-accent-120)]"
        )}
      >
        {locking ? <CircleCheck className="size-4" aria-hidden /> : <Check className="size-4" aria-hidden />}
        {locking ? "Confirmed" : `${dayName(day)} looks right`}
      </button>
    </div>
  )
}

// Once locked, the day folds into the header line. All that's left is a quiet way back.
function Locked({ day }: { day: number }) {
  return (
    <p className="flex flex-wrap items-center gap-x-1.5 px-1 text-xs text-muted-foreground">
      <span>Ready to bill. Your phone shows the same.</span>
      <button onClick={() => actions.unlockDay(day)} className="inline-flex min-h-8 items-center gap-1 font-medium text-[var(--tg-text-2)] underline underline-offset-2 hover:text-foreground">
        <Undo2 className="size-3" aria-hidden /> Reopen
      </button>
    </p>
  )
}

// Short blank logs: housekeeping, in grey. Never counted as a problem.
function TidyUp() {
  const s = useStore()
  const now = Math.floor(useNow())
  const items = [TODAY, YESTERDAY].flatMap((d) => shortBlanks(s.logs, d, now, s.dismissed))
  if (!items.length) return null
  const ids = items.map((l) => l.id)
  const total = items.reduce((t, l) => t + (l.end as number) - l.start, 0)
  const act = (keep: boolean) => {
    const before = actions.tidyShort(ids, keep)
    toast(keep ? `Kept ${items.length} short logs.` : `Deleted ${items.length} short logs, ${fmtDuration(total)}.`, { action: { label: "Undo", onClick: () => actions.restore(before) } })
  }
  return (
    <section aria-label="Tidy up" className="border-b px-5 py-4 text-sm">
      <h3 className="font-semibold">Tidy up</h3>
      <p className="mt-0.5 text-xs text-muted-foreground">
        {items.length} short {items.length === 1 ? "log" : "logs"}, {fmtDuration(total)}, with no description or project. Probably accidental taps.
      </p>
      <div className="mt-2 flex gap-2">
        <button
          onClick={() => {
            const l = items[0]
            focusOn(`short:${l.id}`, l.start, items[items.length - 1].end as number)
          }}
          className="min-h-8 rounded-lg border px-3 text-xs font-medium"
        >
          Show on calendar
        </button>
        <button onClick={() => act(false)} className="min-h-8 rounded-lg border px-3 text-xs font-medium">
          Delete {items.length}
        </button>
        <button onClick={() => act(true)} className="min-h-8 rounded-lg px-3 text-xs font-medium text-[var(--tg-text-2)] hover:bg-muted">
          {items.length === 1 ? "Keep it" : "Keep them"}
        </button>
      </div>
    </section>
  )
}

// Goals and Tasks, as Toggl's side pane shows them today
function GoalsAndTasks() {
  return (
    <div className="space-y-5 px-5 py-4 text-sm">
      <section>
        <div className="flex items-center gap-2">
          <h3 className="font-semibold">Goals</h3>
          <button aria-label="Add goal" className="grid size-6 place-items-center rounded-md border">
            <Plus className="size-3.5" />
          </button>
          <ChevronDown className="ml-auto size-4 text-muted-foreground" />
        </div>
        <div className="mt-2 flex items-center gap-3 rounded-lg border border-dashed px-3 py-2.5">
          <span className="grid size-8 place-items-center rounded-full border border-dashed">
            <Briefcase className="size-4 text-muted-foreground" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">Work 5 hours every day</span>
            <span className="block truncate text-xs text-muted-foreground">at least 5h · every day · tap to use</span>
          </span>
          <span className="rounded bg-muted px-1.5 text-[11px] font-semibold text-muted-foreground">Example</span>
        </div>
        <button className="mt-2 flex items-center gap-1.5 rounded-lg bg-[var(--tg-accent)] px-3 py-1.5 text-xs font-semibold text-white">
          <Plus className="size-3.5" /> New goal
        </button>
      </section>
      <section>
        <div className="flex items-center gap-2">
          <h3 className="font-semibold">Tasks</h3>
          <button aria-label="Add task" className="grid size-6 place-items-center rounded-md border">
            <Plus className="size-3.5" />
          </button>
        </div>
        <div className="mt-2 rounded-lg border px-3 py-2.5">
          <p className="flex items-center gap-2 font-medium">
            <span className="truncate">Kold Karobar Experience Design</span>
            <MoreHorizontal className="ml-auto size-4 shrink-0 text-muted-foreground" />
          </p>
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <UserRound className="size-3.5" /> Unassigned
          </p>
        </div>
        <button className="mt-2 w-full rounded-lg border px-3 py-1.5 text-left text-xs text-muted-foreground">Add task</button>
      </section>
    </div>
  )
}

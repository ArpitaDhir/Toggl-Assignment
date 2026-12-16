import * as React from "react"
import { AlertTriangle, Bell, Check, Clock, Copy, Lock, Smartphone, Sparkles, Undo2, X } from "lucide-react"
import { toast } from "sonner"

import { DAYS, YESTERDAY, at, earnedOnDay, endOf, fmtClock, fmtDuration, fmtUSD, loggedOnDay, plannedOnDay, projectOf, type TimeLog } from "@/data"
import { LAST_ACTIVITY_NOTE, applyAll, defaultFix, effectOf, findProblems, signed, titleOf, whyOf, type Fix, type Problem } from "@/review"
import { actions, useNow, useStore } from "@/store"
import { focusOn, setUI, useUI } from "@/ui"
import { cn } from "@/lib/utils"

const DAY_NAME = "Tuesday"

export function useReview() {
  const s = useStore()
  const now = Math.floor(useNow()) // whole minutes, so money reads $330, not $330.01
  const day = YESTERDAY
  const problems = findProblems(s.logs, s.planned, day, now, s.dismissed)
  const locked = s.locked.some((x) => x.day === day)
  const logged = loggedOnDay(s.logs, day, now)
  const planned = plannedOnDay(s.planned, day)
  const earned = earnedOnDay(s.logs, day, now)
  const after = applyAll(s.logs, s.planned, day, now, s.dismissed)
  return {
    s,
    now,
    day,
    problems: locked ? [] : problems,
    locked,
    logged,
    planned,
    earned,
    afterLogged: loggedOnDay(after, day, now),
    afterEarned: earnedOnDay(after, day, now),
  }
}

function undoToast(message: string, before: ReturnType<typeof actions.fix>) {
  toast(message, { action: { label: "Undo", onClick: () => actions.restore(before) } })
}

// The banner above the calendar. Replaces "Back at it?", which only restarts the last timer.
export function DayBanner() {
  const r = useReview()
  const ui = useUI()
  if (r.locked) {
    return (
      <div className="mx-6 mb-3 flex items-center gap-3 rounded-lg bg-[#d8f0d8] px-4 py-2.5 text-sm text-[#1e702a]">
        <Lock className="size-4 shrink-0" />
        <span className="font-semibold">{DAY_NAME} looks right.</span>
        <span className="tabular-nums">
          {fmtDuration(r.logged)} logged · {fmtUSD(r.earned)} for KK · locked
        </span>
      </div>
    )
  }
  if (!r.problems.length) return null
  return (
    <div role="status" className="mx-6 mb-3 flex items-center gap-3 rounded-lg bg-[#fde8c6] px-4 py-2.5 text-sm text-[#694500]">
      <AlertTriangle className="size-4 shrink-0" />
      <span className="font-semibold">Yesterday needs a look.</span>
      <span className="tabular-nums">
        {fmtDuration(r.logged)} logged, about {fmtDuration(r.planned)} planned · {fmtUSD(r.earned)} earned at $20/h
      </span>
      {!ui.paneOpen && (
        <button onClick={() => setUI({ paneOpen: true })} className="ml-auto rounded-lg bg-[var(--tg-accent)] px-3 py-1.5 font-semibold text-white">
          Review {r.problems.length}
        </button>
      )}
    </div>
  )
}

export function ReviewPane() {
  const r = useReview()
  const ui = useUI()
  if (!ui.paneOpen) return null

  return (
    <aside aria-label="Review yesterday" className="flex w-[380px] shrink-0 flex-col border-l bg-background">
      <div className="flex items-start gap-2 border-b px-5 py-4">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.32px] text-[var(--tg-text-2)] uppercase">
            <Sparkles className="size-3.5 text-[var(--tg-accent)]" /> Toggl AI checked yesterday
          </p>
          <h2 className="mt-1 text-lg font-semibold">
            {DAY_NAME}, Dec {DAYS[r.day].date}
          </h2>
          <p className="text-xs text-muted-foreground tabular-nums">
            {fmtDuration(r.logged)} logged · {fmtDuration(r.planned)} planned · {fmtUSD(r.earned)} earned
          </p>
        </div>
        <button aria-label="Close review" onClick={() => setUI({ paneOpen: false })} className="grid size-8 place-items-center rounded-lg hover:bg-muted">
          <X className="size-4" />
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4">
        {r.s.held.length > 0 && <HeldCard log={r.s.held[0]} now={r.now} />}
        {r.locked ? (
          <Locked />
        ) : r.problems.length ? (
          <>
            <AcceptAll />
            {r.problems.map((p) => (
              <ProblemCard key={p.id} p={p} />
            ))}
            <p className="px-1 text-xs text-muted-foreground">Nothing changes until you tap. Every fix can be undone.</p>
          </>
        ) : (
          <AllClear />
        )}
      </div>
    </aside>
  )
}

function AcceptAll() {
  const r = useReview()
  return (
    <button
      onClick={() => {
        const before = actions.acceptAll(r.day, r.now)
        undoToast(`Accepted ${r.problems.length} fixes`, before)
      }}
      className="flex w-full items-center gap-3 rounded-full bg-[#1c1a1c] py-2 pr-4 pl-4 text-left text-sm text-white hover:bg-[#3c393b]"
    >
      <span className="font-semibold">Accept all ({r.problems.length})</span>
      <span className="ml-auto text-xs text-white/70 tabular-nums">
        {fmtDuration(r.logged)} → {fmtDuration(r.afterLogged)} · {fmtUSD(r.afterEarned)}
      </span>
    </button>
  )
}

function issueOf(p: Problem, logs: TimeLog[], now: number) {
  switch (p.kind) {
    case "runaway": {
      const l = logs.find((x) => x.id === p.logId)
      const mins = l ? endOf(l, now) - l.start : 0
      return `Running ${fmtDuration(mins)} · ${fmtUSD((mins / 60) * 20)} so far`
    }
    case "overlap":
      return `${fmtDuration(p.to - p.from)} counted twice · ${fmtUSD(((p.to - p.from) / 60) * 20)}`
    case "gap":
      return `${fmtDuration(p.end - p.start)} planned, ${fmtUSD(((p.end - p.start) / 60) * 20)} not logged`
    case "noProject":
      return "Bills $0. No client or rate"
    case "over24":
      return `${fmtDuration(p.minutes)} in one day`
  }
}

const ICONS = { runaway: Clock, overlap: Copy, gap: Clock, noProject: AlertTriangle, over24: AlertTriangle }

function ProblemCard({ p }: { p: Problem }) {
  const r = useReview()
  const ui = useUI()
  const [why, setWhy] = React.useState(false)
  const [chosen, setFix] = React.useState<Fix | null>(defaultFix(p))
  const [endMode, setEndMode] = React.useState<"plan" | "last" | "type">("plan")
  const [typed, setTyped] = React.useState("17:30")
  const focused = ui.focus?.id === p.id
  const Icon = ICONS[p.kind]
  const typedEnd = (() => {
    const [h, m] = typed.split(":").map(Number)
    return Number.isNaN(h) ? at(1, 17) : at(1, h, m || 0)
  })()
  const fix: Fix | null =
    p.kind === "runaway" ? { kind: "runaway", end: endMode === "plan" ? (p.planEnd ?? p.start + 60) : endMode === "last" ? p.lastActivity : typedEnd } : chosen
  const effect = fix ? effectOf(r.s.logs, p, fix, r.now) : null

  const focus = () => {
    const s = p.kind === "overlap" ? p.from : p.kind === "over24" ? at(p.day, 0) : p.start
    const e = p.kind === "overlap" ? p.to : p.kind === "gap" || p.kind === "noProject" ? p.end : p.kind === "runaway" ? (p.planEnd ?? s + 60) : s + 60
    focusOn(p.id, s, e)
  }

  const accept = () => {
    if (!fix) return
    const before = actions.fix(p, fix)
    undoToast(`${titleOf(p)} fixed`, before)
  }
  const dismiss = () => {
    const before = actions.dismiss(p.id)
    undoToast(p.kind === "gap" ? "Left empty" : "Left as it is", before)
  }

  return (
    <article
      onMouseEnter={focus}
      onFocus={focus}
      className={cn("rounded-lg border bg-background transition-shadow", focused && "border-[var(--tg-accent)] shadow-[0_0_0_3px_#f6e5f3]")}
    >
      <button onClick={focus} className="flex w-full items-start gap-2.5 px-4 pt-3 text-left">
        <Icon className="mt-0.5 size-4 shrink-0 text-[#8a0701]" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">{titleOf(p)}</span>
          <span className="block text-xs text-[#8a0701] tabular-nums">{issueOf(p, r.s.logs, r.now)}</span>
        </span>
      </button>

      <div className="mx-4 mt-3 rounded-lg border border-dashed border-[#cfcdcf] bg-[#fafafa] p-3 text-sm">
        {p.kind === "runaway" && fix?.kind === "runaway" && (
          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-[0.32px] text-[var(--tg-text-2)] uppercase">Stop</p>
            <div className="flex items-center gap-2 text-sm tabular-nums">
              <span className="rounded-md bg-muted px-2 py-1">Tue, Dec 15</span>
              <span className="rounded-md bg-muted px-2 py-1 font-medium">{fmtClock(fix.end)}</span>
              <span className="text-xs text-muted-foreground">date shown, so it ends on Tuesday</span>
            </div>
            <Choice on={endMode === "plan"} onClick={() => setEndMode("plan")}>
              5:00 PM · from your plan
            </Choice>
            <Choice on={endMode === "last"} onClick={() => setEndMode("last")}>
              4:30 PM · last activity, {LAST_ACTIVITY_NOTE}
            </Choice>
            <label className={cn("flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5", endMode === "type" && "bg-[var(--tg-accent-soft)]")}>
              <input type="radio" checked={endMode === "type"} onChange={() => setEndMode("type")} className="accent-[var(--tg-accent)]" />
              Type a time
              <input
                type="time"
                aria-label="Stop time on Tuesday"
                value={typed}
                onFocus={() => setEndMode("type")}
                onChange={(e) => {
                  setTyped(e.target.value)
                  setEndMode("type")
                }}
                className="ml-auto rounded-md border bg-background px-1.5 py-0.5 text-sm"
              />
            </label>
          </div>
        )}

        {p.kind === "overlap" && fix?.kind === "overlap" && (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">The 20 min counts once, whichever you trim.</p>
            <Choice on={fix.trim === "later"} onClick={() => setFix({ kind: "overlap", trim: "later" })}>
              Start the {fmtClock(p.from)} log at {fmtClock(p.to)}
            </Choice>
            <Choice on={fix.trim === "earlier"} onClick={() => setFix({ kind: "overlap", trim: "earlier" })}>
              End the 1:00 PM log at {fmtClock(p.from)}
            </Choice>
          </div>
        )}

        {p.kind === "gap" && (
          <p>
            Add a log, {fmtClock(p.start)} to {fmtClock(p.end)}, for {projectOf(p.projectId)?.name ?? "KK"}.{" "}
            <span className="text-muted-foreground">From your 3:00 PM plan.</span>
          </p>
        )}

        {p.kind === "noProject" && <p>Add it to Kold Karobar A · KK, from your plan. Its client and $20/h come with it.</p>}
        {p.kind === "over24" && <p>Fix the problems above and this goes away.</p>}

        {effect && (
          <p className="mt-2 text-xs font-medium text-[var(--tg-text-2)] tabular-nums">
            Changes Tuesday by {signed(effect.minutes, effect.money)}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2 px-4 py-3">
        <button onClick={() => setWhy((w) => !w)} aria-expanded={why} className="flex items-center gap-1 text-xs font-medium text-[var(--tg-accent)]">
          <Sparkles className="size-3.5" /> Why?
        </button>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={dismiss} aria-label={p.kind === "gap" ? "Not work, leave it empty" : "Leave it"} className="flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium hover:bg-muted">
            <X className="size-3.5" /> {p.kind === "gap" ? "Not work" : "Leave it"}
          </button>
          {fix && (
            <button onClick={accept} aria-label="Accept fix" className="flex h-8 items-center gap-1 rounded-lg border border-[#9dcc9f] bg-[#d8f0d8] px-2.5 text-xs font-semibold text-[#1e702a] hover:bg-[#c3e6c3]">
              <Check className="size-3.5" /> Accept
            </button>
          )}
        </div>
      </div>
      {why && <p className="mx-4 mb-3 rounded-lg bg-[var(--tg-accent-soft)] px-3 py-2 text-xs leading-relaxed text-[#632e5c]">{whyOf(p, r.s.logs, r.s.planned, r.now)}</p>}
    </article>
  )
}

function Choice({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <label className={cn("flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5", on && "bg-[var(--tg-accent-soft)]")}>
      <input type="radio" checked={on} onChange={onClick} className="accent-[var(--tg-accent)]" />
      <span>{children}</span>
    </label>
  )
}

function AllClear() {
  const r = useReview()
  return (
    <div className="rounded-lg border p-4">
      <p className="text-sm font-semibold">{DAY_NAME} adds up</p>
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
      <p className="mt-3 text-xs text-muted-foreground">Locking it keeps the fix. If your phone syncs older data later, Toggl asks first.</p>
      <button
        onClick={() => {
          actions.lockDay(r.day, `Yesterday fixed on web. ${fmtDuration(r.logged)} for KK, ${fmtUSD(r.earned)}.`)
          toast(`${DAY_NAME} locked`, { action: { label: "Undo", onClick: () => actions.unlockDay(r.day) } })
        }}
        className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[var(--tg-accent)] text-sm font-semibold text-white hover:bg-[#632e5c]"
      >
        <Lock className="size-4" /> {DAY_NAME} looks right
      </button>
    </div>
  )
}

function Locked() {
  const r = useReview()
  return (
    <>
      <div className="rounded-lg bg-[#d8f0d8] p-4 text-[#1e702a]">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Lock className="size-4" /> {DAY_NAME} is locked
        </p>
        <p className="mt-1 text-2xl font-semibold tabular-nums">
          {fmtDuration(r.logged)} · {fmtUSD(r.earned)}
        </p>
        <p className="text-sm">for KK. Ready to bill.</p>
        <p className="mt-2 flex items-center gap-1.5 text-xs">
          <Smartphone className="size-3.5" /> Your phone shows the same.
        </p>
      </div>

      <div className="rounded-lg border p-4">
        <p className="text-[11px] font-semibold tracking-[0.32px] text-[var(--tg-text-2)] uppercase">Next time</p>
        <label className="mt-2 flex items-start gap-3">
          <span className="min-w-0 flex-1 text-sm">
            <span className="block font-semibold">Count down to the plan end</span>
            <span className="block text-xs text-muted-foreground">
              A timer started in a plan counts down to its end. At zero your phone asks "Still on KK?" with Stop, even with the app closed.
            </span>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={r.s.countdown}
            onChange={(e) => actions.setCountdown(e.target.checked)}
            className="mt-1 size-4 accent-[var(--tg-accent)]"
            aria-label="Count down to the plan end"
          />
        </label>
        <button
          onClick={() => {
            actions.nudge()
            toast("Sent to your phone")
          }}
          disabled={!r.s.countdown}
          className="mt-3 flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium hover:bg-muted disabled:opacity-40"
        >
          <Bell className="size-3.5" /> Show me on the phone
        </button>
      </div>

      <button onClick={() => actions.unlockDay(r.day)} className="flex items-center gap-1.5 px-1 text-xs text-muted-foreground hover:text-foreground">
        <Undo2 className="size-3.5" /> Reopen {DAY_NAME}
      </button>
    </>
  )
}

function HeldCard({ log, now }: { log: TimeLog; now: number }) {
  return (
    <div className="rounded-lg border border-[#f3c26a] bg-[#fde8c6] p-4 text-sm text-[#694500]">
      <p className="flex items-center gap-2 font-semibold">
        <Smartphone className="size-4" /> Your phone had older data
      </p>
      <p className="mt-1 text-xs leading-relaxed">
        It was offline, and still had the timer running from 4:30 PM Tuesday, {fmtDuration(endOf(log, now) - log.start)}. Tuesday is locked, so we kept your fix.
      </p>
      <div className="mt-3 flex gap-2">
        <button onClick={() => actions.resolveHeld(false)} className="rounded-lg bg-[var(--tg-accent)] px-3 py-1.5 text-xs font-semibold text-white">
          Keep my fix
        </button>
        <button onClick={() => actions.resolveHeld(true)} className="rounded-lg border border-[#d19a22] px-3 py-1.5 text-xs font-medium">
          Add it anyway
        </button>
      </div>
    </div>
  )
}

export function usePaneCount() {
  const r = useReview()
  return r.problems.length
}

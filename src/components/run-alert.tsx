// How Toggl checks on a running timer. It gets firmer the longer it runs.
// With a plan behind it:
//   1 past the plan end, light orange, "Still on it?"
//   2 after 11 PM, orange, "It's late. Still working?"
//   3 past 12 hours, red, "Did you forget it?"
// With no plan:
//   1 after 2 hours, light orange, "Still working?", like Netflix's "Are you still watching?"
//   2 after 4 hours: before midnight, "Add this to your plan?". After midnight, orange, "It's late. Still working?"
//   3 after 8 hours, red, the same 8-hour rule the review flags
// Both: 4 past 24 hours, red, and a push to the phone
// The check, "Still working", quiets it until the next level. "Leave it" in the review quiets this timer for good.
import { AlertTriangle, CalendarPlus, Check, Clock, Moon } from "lucide-react"

import { DAY, DAYS, dayOf, fmtClock, fmtDuration, projectOf, type TimeBlock, type TimeLog } from "@/data"
import { toast } from "sonner"

import { stopWithToast } from "@/lib/stop"
import { actions, useNow, useStore, type State } from "@/store"
import { focusOn, setUI } from "@/ui"
import { cn } from "@/lib/utils"

export type RunLevel = 0 | 1 | 2 | 3 | 4

export function runLevel(log: TimeLog, planned: TimeBlock[], now: number): { level: RunLevel; plan?: TimeBlock; late: boolean } {
  const plan = planned.find((b) => log.start >= b.start && log.start < b.end)
  const ran = now - log.start
  const pastMidnight = dayOf(now) > dayOf(log.start)
  if (ran >= DAY) return { level: 4, plan, late: pastMidnight }
  if (plan) {
    if (ran >= 12 * 60) return { level: 3, plan, late: pastMidnight }
    const late = (now % DAY >= 23 * 60 || pastMidnight) && ran >= 60
    if (late) return { level: 2, plan, late: true }
    if (now > plan.end) return { level: 1, plan, late: false }
    return { level: 0, plan, late: false }
  }
  if (ran >= 8 * 60) return { level: 3, late: pastMidnight }
  if (ran >= 4 * 60) return { level: 2, late: pastMidnight }
  if (ran >= 2 * 60) return { level: 1, late: false }
  return { level: 0, late: false }
}

// The level to show right now for the running timer, after checks and "Leave it"
export function runAlertOf(s: State, now: number) {
  const log = s.logs.find((l) => l.end === null && l.limit == null)
  if (!log) return null
  if (s.dismissed.includes(`runaway:${log.id}`)) return null
  const { level, plan, late } = runLevel(log, s.planned, now)
  if (level === 0 || level <= (log.ackLevel ?? 0)) return null
  return { log, level, plan, late }
}

const STYLE: Record<Exclude<RunLevel, 0>, string> = {
  1: "border border-[var(--tg-warn-stroke)] bg-[var(--tg-warn-soft)] text-[var(--tg-warn-fg)]",
  2: "bg-[var(--tg-warn-bg)] text-[var(--tg-warn-fg)]",
  3: "bg-[var(--tg-error-bg)] text-[var(--tg-error-fg)]",
  4: "bg-[var(--tg-error-bg)] text-[var(--tg-error-fg)]",
}

export function RunAlert({ inPane = false }: { inPane?: boolean }) {
  const s = useStore()
  const now = Math.floor(useNow())
  const a = runAlertOf(s, now)
  if (!a) return null
  const { log, level, plan, late } = a
  const p = projectOf(log.projectId)
  const ran = now - log.start
  const started = `Started ${DAYS[dayOf(log.start)].long} at ${fmtClock(log.start)} on your ${log.device === "phone" ? "phone" : "laptop"}.`
  // No plan and not late yet: offer to plan it instead of nagging
  const offerPlan = !plan && level === 2 && !late
  const title =
    level === 1
      ? plan
        ? `Still on ${p?.name ?? "it"}?`
        : "Still working?"
      : level === 2
        ? offerPlan
          ? `Add this ${fmtDuration(ran)} to your plan?`
          : "It's late. Still working?"
        : level === 3
          ? `Running ${fmtDuration(ran)}. Did you forget it?`
          : "Running over 24 hours."
  const line =
    level === 1 && plan
      ? `Your plan ended at ${fmtClock(plan.end)}.`
      : level === 1
        ? `This timer has run ${fmtDuration(ran)}.`
        : offerPlan
          ? "Planned time shows up in your day and your reports."
          : started
  const Icon = level === 1 ? Clock : level === 2 && !offerPlan ? Moon : level === 2 ? CalendarPlus : AlertTriangle
  const tint = level === 2 && offerPlan ? 1 : level
  const stillWorking = () => actions.updateLog(log.id, { ackLevel: level })
  const review = () => {
    setUI({ paneOpen: true })
    focusOn(`runaway:${log.id}`, log.start, plan?.end ?? log.start + 60)
  }

  return (
    <div role={level >= 3 ? "alert" : "status"} className={cn("flex gap-3 rounded-lg px-4 py-2.5 text-sm", STYLE[tint as Exclude<RunLevel, 0>], inPane ? "flex-col" : "mx-6 mb-3 items-center")}>
      <div className={cn("flex min-w-0 gap-3", inPane ? "items-start" : "flex-1 items-center")}>
        <Icon className={cn("size-4 shrink-0", inPane && "mt-0.5")} aria-hidden />
        <p className={cn("min-w-0", !inPane && "truncate")}>
          <span className="font-semibold">{title}</span> <span className={cn(inPane && "block")}>{line}</span>
        </p>
      </div>
      <div className={cn("flex shrink-0 gap-2", inPane ? "pl-7" : "ml-auto")}>
        {level <= 2 && plan ? (
          <button onClick={() => stopWithToast(log.id, plan.end)} className="min-h-8 rounded-lg bg-[var(--tg-accent)] px-3 text-xs font-semibold text-white">
            Stop at {fmtClock(plan.end)}
          </button>
        ) : offerPlan ? (
          <button
            onClick={() => {
              actions.planRunning(log.id, now)
              toast(`Added to your plan, from ${fmtClock(log.start)} to ${fmtClock(Math.ceil((now + 1) / 30) * 30)}.`)
            }} className="min-h-8 rounded-lg bg-[var(--tg-accent)] px-3 text-xs font-semibold text-white">
            Add to plan
          </button>
        ) : level <= 2 ? (
          <button onClick={() => stopWithToast(log.id, now)} className="min-h-8 rounded-lg bg-[var(--tg-accent)] px-3 text-xs font-semibold text-white">
            Stop now
          </button>
        ) : level >= 3 ? (
          <button onClick={review} className="min-h-8 rounded-lg bg-[var(--tg-accent)] px-3 text-xs font-semibold text-white">
            Review it
          </button>
        ) : null}
        <button onClick={stillWorking} className="flex min-h-8 items-center gap-1.5 rounded-lg border border-current/25 bg-white/70 px-3 text-xs font-medium">
          <Check className="size-3.5" aria-hidden /> Still working
        </button>
      </div>
    </div>
  )
}

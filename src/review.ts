// The rules Toggl AI checks a day against, and the fixes it suggests.
// Rules decide what counts as wrong. Nothing changes until the person taps.
import { DAY, DAYS, amountOf, at, dayOf, endOf, fmtClock, fmtDuration, fmtUSD, loggedOnDay, overlaps, projectOf, type TimeBlock, type TimeLog } from "@/data"

export type Problem =
  | { kind: "runaway"; id: string; logId: string; start: number; planEnd: number | null; lastActivity: number }
  | { kind: "overlap"; id: string; a: string; b: string; from: number; to: number }
  | { kind: "gap"; id: string; start: number; end: number; projectId: string | null }
  | { kind: "noProject"; id: string; logId: string; start: number; end: number }
  | { kind: "over24"; id: string; day: number; minutes: number }

export type Fix =
  | { kind: "runaway"; end: number }
  | { kind: "overlap"; trim: "later" | "earlier" }
  | { kind: "gap" }
  | { kind: "noProject"; projectId: string }

const EIGHT_HOURS = 8 * 60

export function findProblems(logs: TimeLog[], planned: TimeBlock[], day: number, now: number, dismissed: string[]): Problem[] {
  const out: Problem[] = []
  const dayLogs = logs.filter((l) => dayOf(l.start) === day)
  const dayPlans = planned.filter((b) => dayOf(b.start) === day)

  // 1. A timer still running past its plan end, or any log over 8 hours
  for (const l of dayLogs) {
    const plan = dayPlans.find((b) => l.start >= b.start && l.start < b.end)
    const pastPlan = l.end === null && plan && now > plan.end
    if (pastPlan || endOf(l, now) - l.start > EIGHT_HOURS) {
      out.push({ kind: "runaway", id: `runaway:${l.id}`, logId: l.id, start: l.start, planEnd: plan?.end ?? null, lastActivity: l.start })
    }
  }

  // 2. Two logs that overlap. Leave the runaway out: fixing its end decides that one.
  const runawayIds = new Set(out.map((p) => (p.kind === "runaway" ? p.logId : "")))
  const sorted = [...dayLogs].filter((l) => !runawayIds.has(l.id)).sort((x, y) => x.start - y.start)
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      const a = sorted[i]
      const b = sorted[j]
      if (overlaps(a, b, now)) {
        out.push({ kind: "overlap", id: `overlap:${a.id}:${b.id}`, a: a.id, b: b.id, from: b.start, to: Math.min(endOf(a, now), endOf(b, now)) })
      }
    }
  }

  // 3. A planned block with nothing logged (15 min or more)
  for (const block of mergeBlocks(dayPlans)) {
    let cursor = block.start
    const covering = dayLogs
      .filter((l) => l.start < block.end && endOf(l, now) > block.start)
      .sort((x, y) => x.start - y.start)
    for (const l of covering) {
      if (l.start > cursor + 14) out.push(gapOf(cursor, l.start, block.projectId))
      cursor = Math.max(cursor, endOf(l, now))
    }
    if (block.end > cursor + 14) out.push(gapOf(cursor, block.end, block.projectId))
  }

  // 4. A log with no project, or billable with no rate. A short, blank, unbilled log is housekeeping, not a problem.
  for (const l of dayLogs) {
    const p = projectOf(l.projectId)
    if (isShortBlank(l, now)) continue
    if (!p || (l.billable && !p.rate)) out.push({ kind: "noProject", id: `noProject:${l.id}`, logId: l.id, start: l.start, end: endOf(l, now) })
  }

  // 5. A day that adds up to more than 24 hours
  const total = loggedOnDay(logs, day, now)
  if (total > DAY) out.push({ kind: "over24", id: `over24:${day}`, day, minutes: total })

  return out.filter((p) => !dismissed.includes(p.id))
}

// A likely accidental tap: under 5 minutes, no description, no project, not billable, already stopped.
// It costs nothing on a bill, so it's never amber. It shows grey with Delete or Keep.
export const SHORT_BLANK_MIN = 5
export function isShortBlank(l: TimeLog, now: number) {
  return l.end !== null && endOf(l, now) - l.start < SHORT_BLANK_MIN && !l.description && !l.projectId && !l.billable
}
export function shortBlanks(logs: TimeLog[], day: number, now: number, dismissed: string[]) {
  return logs.filter((l) => dayOf(l.start) === day && isShortBlank(l, now) && !dismissed.includes(`short:${l.id}`))
}

function gapOf(start: number, end: number, projectId: string | null): Problem {
  return { kind: "gap", id: `gap:${start}:${end}`, start, end, projectId }
}

function mergeBlocks(blocks: TimeBlock[]) {
  const s = [...blocks].sort((a, b) => a.start - b.start)
  const out: TimeBlock[] = []
  for (const b of s) {
    const last = out[out.length - 1]
    if (last && b.start <= last.end && b.projectId === last.projectId) last.end = Math.max(last.end, b.end)
    else out.push({ ...b })
  }
  return out
}

export function defaultFix(p: Problem): Fix | null {
  switch (p.kind) {
    case "runaway":
      return { kind: "runaway", end: p.planEnd ?? p.start + 60 }
    case "overlap":
      return { kind: "overlap", trim: "later" }
    case "gap":
      return { kind: "gap" }
    case "noProject":
      return { kind: "noProject", projectId: "kka" }
    default:
      return null
  }
}

let seq = 0
export function applyFix(logs: TimeLog[], p: Problem, f: Fix): TimeLog[] {
  if (p.kind === "runaway" && f.kind === "runaway") return logs.map((l) => (l.id === p.logId ? { ...l, end: f.end } : l))
  if (p.kind === "overlap" && f.kind === "overlap") {
    const a = logs.find((l) => l.id === p.a)!
    const b = logs.find((l) => l.id === p.b)!
    if (f.trim === "later") return logs.map((l) => (l.id === b.id ? { ...l, start: a.end ?? l.start } : l))
    return logs.map((l) => (l.id === a.id ? { ...l, end: b.start } : l))
  }
  if (p.kind === "gap" && f.kind === "gap") {
    seq += 1
    return [...logs, { id: `plan-${p.start}-${seq}`, description: "", projectId: p.projectId, start: p.start, end: p.end, billable: true, device: "laptop", fromPlan: true }]
  }
  if (p.kind === "noProject" && f.kind === "noProject") return logs.map((l) => (l.id === p.logId ? { ...l, projectId: f.projectId, billable: projectOf(f.projectId)?.rate ? true : l.billable } : l))
  return logs
}

export function applyAll(logs: TimeLog[], planned: TimeBlock[], day: number, now: number, dismissed: string[]) {
  let next = logs
  // Fix in a stable order so each fix sees the last one's result
  for (let guard = 0; guard < 10; guard++) {
    const p = findProblems(next, planned, day, now, dismissed).find((x) => defaultFix(x))
    if (!p) break
    next = applyFix(next, p, defaultFix(p)!)
  }
  return next
}

// What a fix does to the day, in time and money
export function effectOf(logs: TimeLog[], p: Problem, f: Fix, now: number) {
  const before = logs.filter((l) => dayOf(l.start) === dayOfProblem(p))
  const after = applyFix(logs, p, f).filter((l) => dayOf(l.start) === dayOfProblem(p))
  const sum = (ls: TimeLog[]) => ls.reduce((s, l) => s + endOf(l, now) - l.start, 0)
  const money = (ls: TimeLog[]) => ls.reduce((s, l) => s + amountOf(l, now), 0)
  return { minutes: sum(after) - sum(before), money: money(after) - money(before) }
}

export function dayOfProblem(p: Problem) {
  if (p.kind === "over24") return p.day
  if (p.kind === "overlap") return dayOf(p.from)
  return dayOf(p.start)
}

export const signed = (minutes: number, money: number) => {
  const sign = minutes < 0 ? "−" : "+"
  return `${sign}${fmtDuration(Math.abs(minutes))}, ${sign}${fmtUSD(Math.abs(money))}`
}

// "Why?" answers. Toggl AI explains the rule that found the problem, in plain words.
export function whyOf(p: Problem, logs: TimeLog[], planned: TimeBlock[], now: number): string {
  switch (p.kind) {
    case "runaway": {
      const l = logs.find((x) => x.id === p.logId)
      const ran = l ? fmtDuration(endOf(l, now) - l.start) : ""
      const on = DAYS[dayOf(p.start)].long
      const running = l?.end === null
      const plan = p.planEnd ? ` Your plan for ${projectOf(l?.projectId ?? null)?.name ?? "this client"} ended at ${fmtClock(p.planEnd)}.` : ""
      return `This timer started on your ${l?.device === "phone" ? "phone" : "laptop"} at ${fmtClock(p.start)} on ${on} and ${running ? "is still running" : "ran"}, ${ran}.${plan} Rule: ${p.planEnd ? "a timer still running past its plan end" : "a log over 8 hours"}. Toggl can't know when you stopped, so the end is a suggestion, not a fact.`
    }
    case "overlap":
      return `Two logs for KK both cover ${fmtClock(p.from)} to ${fmtClock(p.to)}. Toggl counts both, so these ${fmtDuration(p.to - p.from)} are billed twice. Rule: two logs that overlap. One person can't bill the same client twice for the same minutes.`
    case "gap": {
      const block = planned.find((b) => b.start <= p.start && b.end >= p.end)
      return `You planned KK from ${block ? fmtClock(block.start) : fmtClock(p.start)} to ${block ? fmtClock(block.end) : fmtClock(p.end)}, but nothing is logged from ${fmtClock(p.start)} to ${fmtClock(p.end)}. Rule: a planned block with nothing logged. It may have been a break, so Toggl only suggests it.`
    }
    case "noProject":
      return "This log has no project, so it can't reach a client or a rate. Rule: a log with no project, or billable with no rate."
    case "over24":
      return `This day adds up to ${fmtDuration(p.minutes)}, more than a day has. Overlaps are counted twice. Rule: a day over 24 hours.`
  }
}

export const titleOf = (p: Problem) =>
  ({ runaway: "Timer still running", overlap: "Two logs overlap", gap: "Planned, nothing logged", noProject: "No project", over24: "Day over 24 hours" })[p.kind]

export const LAST_ACTIVITY_NOTE = "the last thing Toggl saw, when the timer started"
export const TUESDAY_17 = at(1, 17)

// A tiny shared store. State lives in localStorage so the web view and the phone view,
// open in two tabs or side by side, stay in sync live.
import * as React from "react"

import { DAY, DAYS, SEED_LOGS, SEED_PLANNED, DAY0_MS, DAY_KEY, at, earnedOnDay, fmtDuration, fmtUSD, loggedOnDay, dayOf, fmtClock, type TimeBlock, type TimeLog } from "@/data"
import { applyAll, applyFix, type Fix, type Problem } from "@/review"

export type DeviceEvent = { id: string; text: string; at: number; to: "web" | "phone" | "both"; kind?: "fixed" | "stopped" | "held" | "nudge" | "long"; logId?: string }

export type State = {
  phoneLocked?: boolean // shared, so web, phone and side by side all see the phone locked
  logs: TimeLog[]
  planned: TimeBlock[]
  anchor: number // minutes the test scenarios moved the clock ahead of real time
  dayKey?: string // the real day this state was made on
  events: DeviceEvent[] // cross-device notices, e.g. "Timer stopped on web"
  dismissed: string[] // problems the person said no to
  locked: { day: number; at: number; sig?: string }[] // "Tuesday looks right", with what the day looked like then
  held: TimeLog[] // older data from an offline phone, held because the day is locked
  countdown: boolean // count down to the plan end, on by default after the fix
}

const KEY = "fix-yesterday-v3"

function seed(): State {
  return { logs: SEED_LOGS, planned: SEED_PLANNED, anchor: 0, dayKey: DAY_KEY, events: [], dismissed: [], locked: [], held: [], countdown: true, phoneLocked: false }
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const saved = JSON.parse(raw) as State
      if (saved.dayKey === DAY_KEY) return { ...seed(), ...saved }
    }
  } catch {
    /* storage unavailable */
  }
  return seed()
}

let state: State = load()
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((l) => l())
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* storage unavailable, keep in memory */
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return
    state = e.newValue ? (JSON.parse(e.newValue) as State) : seed()
    emit()
  })
}

export function setState(fn: (s: State) => State) {
  state = fn(state)
  save()
  emit()
}

export function useStore() {
  return React.useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => state
  )
}

// Prototype clock in minutes: real time, plus any jump a test scenario made.
export function useNow() {
  const s = useStore()
  const [t, setT] = React.useState(() => Date.now())
  React.useEffect(() => {
    const id = setInterval(() => setT(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  return (t - DAY0_MS) / 60000 + s.anchor
}

export function nowValue() {
  return (Date.now() - DAY0_MS) / 60000 + state.anchor
}

const ev = (text: string, to: DeviceEvent["to"], kind?: DeviceEvent["kind"], logId?: string): DeviceEvent => ({ id: crypto.randomUUID(), text, at: Date.now(), to, kind, logId })

export function getState() {
  return state
}

// What a day's logs look like, so a lock can tell when the day changed after it
export function daySig(logs: TimeLog[], day: number) {
  return JSON.stringify(
    logs
      .filter((l) => dayOf(l.start) === day)
      .map((l) => [l.id, Math.round(l.start), l.end === null ? null : Math.round(l.end), l.projectId, l.billable, l.description])
      .sort()
  )
}

// A locked day stays locked only while it's the day that was locked. Any change reopens it for review.
export function lockOf(s: State, day: number) {
  const lock = s.locked.find((x) => x.day === day)
  if (!lock) return { locked: false, changed: false }
  const changed = !!lock.sig && lock.sig !== daySig(s.logs, day)
  return { locked: !changed, changed }
}
export const isLocked = (s: State, day: number) => lockOf(s, day).locked

// Minutes covered by these logs, counting overlaps once
export function coveredMinutes(logs: TimeLog[]) {
  let total = 0
  let reach = -Infinity
  for (const l of [...logs].sort((a, b) => a.start - b.start)) {
    const end = l.end as number
    if (end <= reach) continue
    total += end - Math.max(l.start, reach)
    reach = end
  }
  return total
}

export const actions = {
  fix(p: Problem, f: Fix) {
    const before = { logs: state.logs, dismissed: state.dismissed }
    setState((s) => {
      const logs = applyFix(s.logs, p, f)
      const stoppedRunning = p.kind === "runaway" && f.kind === "runaway" && s.logs.find((l) => l.id === p.logId)?.end === null
      const text = f.kind === "runaway" ? `Timer stopped on web at ${fmtClock(f.end)} ${DAYS[dayOf(f.end)].long}` : ""
      return { ...s, logs, events: stoppedRunning ? [...s.events, ev(text, "phone", "stopped")] : s.events }
    })
    return before
  },
  dismiss(id: string) {
    const before = { logs: state.logs, dismissed: state.dismissed }
    setState((s) => ({ ...s, dismissed: [...s.dismissed, id] }))
    return before
  },
  acceptAll(day: number, now: number) {
    const before = { logs: state.logs, dismissed: state.dismissed }
    setState((s) => {
      const wasRunning = s.logs.some((l) => l.end === null)
      const logs = applyAll(s.logs, s.planned, day, now, s.dismissed)
      const nowRunning = logs.some((l) => l.end === null)
      const stopped = logs.find((l) => s.logs.some((o) => o.id === l.id && o.end === null) && l.end !== null)
      const text = stopped?.end != null ? `Timer stopped on web at ${fmtClock(stopped.end)} ${DAYS[dayOf(stopped.end)].long}` : "Timer stopped on web"
      return { ...s, logs, events: wasRunning && !nowRunning ? [...s.events, ev(text, "phone", "stopped")] : s.events }
    })
    return before
  },
  // Like Toggl: starting a timer stops the one that's running, at now
  startTimer(draft: { description: string; projectId: string | null; billable: boolean; limit?: number | null; start?: number }, now: number, device: "laptop" | "phone" = "laptop") {
    const id = `${device}-${Date.now()}`
    setState((s) => ({
      ...s,
      logs: [
        ...s.logs.map((l) => (l.end === null ? { ...l, end: now } : l)),
        { id, description: draft.description, projectId: draft.projectId, billable: draft.billable, limit: draft.limit ?? null, start: draft.start ?? now, end: null, device },
      ],
      events: [...s.events, ev(`Timer started on ${device === "phone" ? "phone" : "web"}`, device === "phone" ? "web" : "phone", "stopped")],
    }))
    return id
  },
  addLog(log: Omit<TimeLog, "id">) {
    const id = `add-${Date.now()}`
    setState((s) => ({ ...s, logs: [...s.logs, { id, ...log }] }))
    return id
  },
  restore(before: { logs: TimeLog[]; dismissed: string[] }) {
    setState((s) => ({ ...s, ...before }))
  },
  lockDay(day: number, summary: string) {
    setState((s) => ({ ...s, locked: [...s.locked.filter((x) => x.day !== day), { day, at: Date.now(), sig: daySig(s.logs, day) }], events: [...s.events, ev(summary, "phone", "fixed")] }))
  },
  unlockDay(day: number) {
    setState((s) => ({ ...s, locked: s.locked.filter((x) => x.day !== day) }))
  },
  // The phone lost signal with yesterday's timer running. Web has since stopped it.
  // The phone reconnects still thinking it runs. Web and phone now disagree: hold the phone's copy and ask.
  phoneReconnects() {
    const web = state.logs.find((l) => l.id === "l3")
    if (!web || web.end === null) return false
    setState((s) => ({ ...s, held: [{ ...web, end: null }], events: [...s.events, ev("Your phone and web disagree about yesterday's timer", "both", "held")] }))
    return true
  },
  // usePhone: the phone was right, the timer is still running. Otherwise web's stop stands.
  resolveHeld(usePhone: boolean) {
    setState((s) => {
      const phone = s.held[0]
      if (!usePhone || !phone) return { ...s, held: [] }
      return {
        ...s,
        held: [],
        logs: s.logs.map((l) => (l.id === phone.id ? { ...l, end: null } : l.end === null ? { ...l, end: Math.floor(nowValue()) } : l)),
        locked: s.locked.filter((x) => x.day !== dayOf(phone.start)),
      }
    })
  },
  // Quick taps with no project: what a phone timer started by accident looks like
  addBlankLogs(now: number) {
    const end = Math.floor(now)
    const dayStart = dayOf(end) * 1440
    const sizes = [1, 3, 2]
    let cursor = Math.max(dayStart, end - 12)
    const made: TimeLog[] = sizes.map((m, i) => {
      const l: TimeLog = { id: `blank-${Date.now()}-${i}`, description: "", projectId: null, start: cursor, end: cursor + m, billable: false, device: "phone" }
      cursor += m + 2
      return l
    })
    setState((s) => ({ ...s, logs: [...s.logs, ...made] }))
    return made
  },
  // Tidy up short blank logs: delete them, or keep them and stop showing them as tidy-up
  tidyShort(ids: string[], keep: boolean) {
    const before = { logs: state.logs, dismissed: state.dismissed }
    setState((s) => (keep ? { ...s, dismissed: [...s.dismissed, ...ids.map((id) => `short:${id}`)] } : { ...s, logs: s.logs.filter((l) => !ids.includes(l.id)) }))
    return before
  },
  // Merge logs into one. Time covered twice counts once.
  combineLogs(ids: string[]) {
    const before = state.logs
    setState((s) => {
      const group = s.logs.filter((l) => ids.includes(l.id) && l.end !== null).sort((a, b) => a.start - b.start)
      if (group.length < 2) return s
      const total = coveredMinutes(group)
      const merged: TimeLog = { ...group[0], id: `merged-${Date.now()}`, end: group[0].start + total }
      return { ...s, logs: [...s.logs.filter((l) => !ids.includes(l.id)), merged] }
    })
    return before
  },
  setCountdown(on: boolean) {
    setState((s) => ({ ...s, countdown: on }))
  },
  nudge(text = "Still on KK? Your plan ended at 5:00 PM.") {
    setState((s) => ({ ...s, events: [...s.events, ev(text, "phone", "nudge")] }))
  },
  // The countdown ran out: tell web and phone once. Sent by the server, so the phone gets it with the app closed.
  timeUp(id: string, text: string) {
    if (state.logs.find((l) => l.id === id)?.alerted) return
    setState((s) => ({ ...s, logs: s.logs.map((l) => (l.id === id ? { ...l, alerted: true } : l)), events: [...s.events, ev(text, "phone", "nudge", id)] }))
  },
  // A timer passed 24 hours: tell the phone once, from the server
  longRun(id: string, text: string) {
    if (state.logs.find((l) => l.id === id)?.alerted24) return
    setState((s) => ({ ...s, logs: s.logs.map((l) => (l.id === id ? { ...l, alerted24: true } : l)), events: [...s.events, ev(text, "phone", "long", id)] }))
  },
  // Move the prototype clock forward, to see what happens later
  travel(minutes: number) {
    setState((s) => ({ ...s, anchor: s.anchor + minutes }))
  },
  updateLog(id: string, patch: Partial<TimeLog>) {
    setState((s) => ({ ...s, logs: s.logs.map((l) => (l.id === id ? { ...l, ...patch } : l)) }))
  },
  replaceLogs(logs: TimeLog[]) {
    setState((s) => ({ ...s, logs }))
  },
  stopTimer(id: string, end: number, from: "web" | "phone") {
    setState((s) => ({
      ...s,
      logs: s.logs.map((l) => (l.id === id ? { ...l, end } : l)),
      events: [...s.events, ev(`Timer stopped on ${from}`, from === "web" ? "phone" : "web", "stopped")],
    }))
  },
  deleteLog(id: string) {
    setState((s) => ({ ...s, logs: s.logs.filter((l) => l.id !== id) }))
  },
  // "Add to plan" on a long timer with no plan: plan it from its start to the next half hour after now
  planRunning(id: string, now: number) {
    const log = state.logs.find((l) => l.id === id)
    if (!log) return
    const end = Math.ceil((now + 1) / 30) * 30
    setState((s) => ({ ...s, planned: [...s.planned, { id: `plan-${Date.now()}`, description: log.description, projectId: log.projectId, start: log.start, end }] }))
  },
  lockPhone(on: boolean) {
    setState((s) => ({ ...s, phoneLocked: on }))
  },
  // Test setups. Each one starts from the brief, so the test shows the same thing every time.
  // Yesterday is fixed and confirmed on web, then the offline phone comes back still running the old timer
  testOffline() {
    actions.reset()
    const n = Math.floor(nowValue())
    actions.acceptAll(1, n)
    actions.lockDay(1, `Yesterday fixed on web. ${fmtDuration(loggedOnDay(state.logs, 1, n))} for KK, ${fmtUSD(earnedOnDay(state.logs, 1, n))}.`)
    actions.phoneReconnects()
  },
  testLockedEdit() {
    actions.reset()
    const n = Math.floor(nowValue())
    actions.acceptAll(1, n)
    actions.lockDay(1, `Yesterday fixed on web. ${fmtDuration(loggedOnDay(state.logs, 1, n))} for KK, ${fmtUSD(earnedOnDay(state.logs, 1, n))}.`)
    actions.addLog({ description: "", projectId: "kka", start: at(1, 13, 30), end: at(1, 14, 30), billable: true, device: "laptop" })
  },
  testLongRun() {
    actions.reset()
    const l3 = state.logs.find((l) => l.id === "l3")!
    actions.travel(Math.max(0, l3.start + 24 * 60 + 5 - nowValue()))
  },
  testWebFix() {
    actions.reset()
    actions.lockPhone(true)
    setTimeout(() => {
      const n = Math.floor(nowValue())
      actions.acceptAll(1, n)
      actions.lockDay(1, `Yesterday fixed on web. ${fmtDuration(loggedOnDay(state.logs, 1, n))} for KK, ${fmtUSD(earnedOnDay(state.logs, 1, n))}.`)
    }, 1500)
  },
  // A timer left running inside today's plan, already past the plan end. The prototype bar steps it up the ladder.
  testCheckIns() {
    actions.reset()
    actions.updateLog("l3", { end: at(1, 17) })
    // Set it in the afternoon, so 11 PM comes before the 12-hour mark and every step shows
    const today = Math.floor(nowValue() / DAY) * DAY
    if (nowValue() < today + 16 * 60) actions.travel(today + 16 * 60 - nowValue())
    const n = Math.floor(nowValue())
    setState((s) => ({ ...s, planned: [...s.planned, { id: "p-check", description: "", projectId: "kka", start: n - 120, end: n - 1 }] }))
    actions.startTimer({ description: "Design review for KK", projectId: "kka", billable: true, start: n - 120 }, n, "laptop")
  },
  testCountdown(device: "laptop" | "phone") {
    actions.reset()
    const n = nowValue()
    actions.startTimer({ description: "Call with KK", projectId: "kka", billable: true, limit: n + 0.5 }, n, device)
    if (device === "phone") actions.lockPhone(true)
  },
  reset() {
    state = seed()
    save()
    emit()
  },
}

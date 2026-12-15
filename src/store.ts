// A tiny shared store. State lives in localStorage so the web view and the phone view,
// open in two tabs or side by side, stay in sync live.
import * as React from "react"

import { SEED_LOGS, SEED_PLANNED, START_NOW, type TimeBlock, type TimeLog } from "@/data"

type State = {
  logs: TimeLog[]
  planned: TimeBlock[]
  anchor: number // real Date.now() when the prototype clock read START_NOW
  events: { id: string; text: string; at: number }[] // cross-device notices, e.g. "Stopped on web"
}

const KEY = "fix-yesterday-v1"

function seed(): State {
  return { logs: SEED_LOGS, planned: SEED_PLANNED, anchor: Date.now(), events: [] }
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as State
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

// Prototype clock in minutes: starts at Wed 09:00 and ticks in real time.
export function useNow() {
  const s = useStore()
  const [, tick] = React.useReducer((x: number) => x + 1, 0)
  React.useEffect(() => {
    const t = setInterval(tick, 1000)
    return () => clearInterval(t)
  }, [])
  return START_NOW + (Date.now() - s.anchor) / 60000
}

export function nowValue() {
  return START_NOW + (Date.now() - state.anchor) / 60000
}

export const actions = {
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
      events: [...s.events, { id: crypto.randomUUID(), text: `Timer stopped on ${from}`, at: Date.now() }],
    }))
  },
  deleteLog(id: string) {
    setState((s) => ({ ...s, logs: s.logs.filter((l) => l.id !== id) }))
  },
  reset() {
    state = seed()
    save()
    emit()
  },
}

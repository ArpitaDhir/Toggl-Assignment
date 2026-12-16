// UI-only state for this tab: the side pane and what the calendar is zoomed to.
import * as React from "react"

type UI = {
  paneOpen: boolean
  focus: { id: string; start: number; end: number; at: number } | null
  openLogId: string | null // a log whose edit popover should open, e.g. one just added
}

let ui: UI = { paneOpen: true, focus: null, openLogId: null }
const listeners = new Set<() => void>()

export function setUI(patch: Partial<UI>) {
  ui = { ...ui, ...patch }
  listeners.forEach((l) => l())
}

export function useUI() {
  return React.useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => ui
  )
}

// Zoom the calendar to a problem. Works for tiny logs and ones near midnight.
export function focusOn(id: string, start: number, end: number) {
  setUI({ focus: { id, start, end, at: Date.now() } })
}

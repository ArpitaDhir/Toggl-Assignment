// UI-only state for this tab: the side pane and what the calendar is zoomed to.
import * as React from "react"

type UI = {
  paneOpen: boolean
  focus: { id: string; start: number; end: number; at: number } | null
  openLogId: string | null // a log whose edit popover should open, e.g. one just added
  scenarios: boolean // the test scenarios modal, outside the product
  phoneLocked: boolean // the phone prototype's lock screen
  webWidth: number // width of the web app area, for layout
  sidebarManual: boolean | null // the person folded or unfolded the sidebar themselves
  hint: string | null // after a test: where to look
}

let ui: UI = { paneOpen: true, focus: null, openLogId: null, scenarios: false, phoneLocked: false, webWidth: typeof window === "undefined" ? 1440 : window.innerWidth, sidebarManual: null, hint: null }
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

// After the main flow: open the test scenarios a moment later, in this tab only
export function openScenariosSoon() {
  setTimeout(() => setUI({ scenarios: true }), 1200)
}

// The left sidebar folds to icons when the web area is narrow, unless the person chose
export function useRail() {
  const u = useUI()
  return u.sidebarManual ?? u.webWidth < 1240
}
// The side pane gets narrower too
export const paneWidth = (webWidth: number) => (webWidth < 1180 ? 340 : 380)

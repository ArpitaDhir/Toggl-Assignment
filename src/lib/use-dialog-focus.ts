// Focus for a dialog: move in on open, keep Tab inside, Escape closes, focus returns on close.
import * as React from "react"

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function useDialogFocus<T extends HTMLElement>(open: boolean, onClose: () => void) {
  const ref = React.useRef<T>(null)
  const close = React.useRef(onClose)
  React.useEffect(() => {
    close.current = onClose
  })
  React.useEffect(() => {
    if (!open) return
    const before = document.activeElement as HTMLElement | null
    const el = ref.current
    const items = () => (el ? [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((n) => n.offsetParent !== null) : [])
    // Start on the dialog itself, so a screen reader reads its title first
    el?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation()
        close.current()
        return
      }
      if (e.key !== "Tab" || !el) return
      const list = items()
      if (!list.length) return
      const first = list[0]
      const last = list[list.length - 1]
      const active = document.activeElement
      if (e.shiftKey && (active === first || active === el)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && (active === last || !el.contains(active))) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener("keydown", onKey, true)
    return () => {
      document.removeEventListener("keydown", onKey, true)
      if (before && document.contains(before)) before.focus()
    }
  }, [open])
  return ref
}

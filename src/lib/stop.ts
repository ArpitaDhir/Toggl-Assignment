// Stopping a timer from web says what was logged, with Undo. Same words everywhere.
import { toast } from "sonner"

import { fmtDuration, projectOf } from "@/data"
import { actions, getState } from "@/store"

export function stopWithToast(id: string, end: number, from: "web" | "phone" = "web") {
  const before = getState().logs
  const log = before.find((l) => l.id === id)
  actions.stopTimer(id, end, from)
  if (!log) return
  const p = projectOf(log.projectId)
  toast(`Stopped. ${fmtDuration(end - log.start)} logged${p ? ` to ${p.name}` : ", no project yet"}.`, {
    action: { label: "Undo", onClick: () => actions.replaceLogs(before) },
  })
}

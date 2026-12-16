// Stands in for Toggl's server: it watches the running timer and pushes alerts to the phone,
// so they arrive with the app closed. Runs in whichever window is open, web or phone.
import * as React from "react"

import { DAY, DAYS, dayOf, fmtClock, fmtDuration, projectOf } from "@/data"
import { actions, useNow, useStore } from "@/store"

export function useServerAlerts() {
  const { logs } = useStore()
  const now = useNow()
  const running = logs.find((l) => l.end === null)
  const timeUp = !!running && running.limit != null && now >= running.limit && !running.alerted
  const { dismissed } = useStore()
  const quiet = !!running && (dismissed.includes(`runaway:${running.id}`) || (running.ackLevel ?? 0) >= 4)
  const over24 = !!running && now - running.start > DAY && !running.alerted24 && !quiet

  React.useEffect(() => {
    if (!timeUp || !running || running.limit == null) return
    const p = projectOf(running.projectId)
    actions.timeUp(running.id, `Still on ${p?.name ?? "this"}? Your ${running.limit - running.start < 1 ? `${Math.round((running.limit - running.start) * 60)} sec` : fmtDuration(running.limit - running.start)} countdown ended at ${fmtClock(running.limit)}.`)
  }, [timeUp]) // eslint-disable-line react-hooks/exhaustive-deps

  React.useEffect(() => {
    if (!over24 || !running) return
    actions.longRun(
      running.id,
      `Running over 24 hours? Started ${DAYS[dayOf(running.start)].long} at ${fmtClock(running.start)} on your ${running.device === "phone" ? "phone" : "laptop"}. Did you forget it?`
    )
  }, [over24]) // eslint-disable-line react-hooks/exhaustive-deps
}

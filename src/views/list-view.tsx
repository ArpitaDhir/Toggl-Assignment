import { DollarSign, Folder, Plus, Square } from "lucide-react"
import { toast } from "sonner"

import { LogPopover } from "@/components/log-popover"
import { WeekTotals } from "@/components/week-calendar"
import { DAY, DAYS, TODAY, YESTERDAY, clientOf, endOf, fmtClock, fmtDuration, fmtTimer, loggedOnDay, projectOf } from "@/data"
import { actions, nowValue, useNow, useStore } from "@/store"
import { setUI } from "@/ui"

export function ListView() {
  const { logs, planned } = useStore()
  const now = useNow()
  const days = [TODAY, YESTERDAY, 0]

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <WeekTotals logs={logs} planned={planned} now={now} />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {days.map((d) => {
          const items = logs.filter((l) => Math.floor(l.start / DAY) === d).sort((a, b) => b.start - a.start)
          if (!items.length && d === 0) return null
          const label = d === TODAY ? "Today" : d === YESTERDAY ? "Yesterday" : DAYS[d].long.slice(0, 3)
          return (
            <section key={d} className="border-b">
              <div className="flex items-center gap-3 px-6 py-2.5 text-sm">
                <span className="size-4 rounded border" />
                <span className="font-semibold">{label}</span>
                <span className="text-xs text-muted-foreground">
                  {DAYS[d].short}, Dec {DAYS[d].date}
                </span>
                <button
                  aria-label={`Add a time log to ${label}`}
                  onClick={() => {
                    const start = d === TODAY ? Math.floor(now) - 60 : d * DAY + 9 * 60
                    const id = actions.addLog({ description: "", projectId: null, start, end: start + 60, billable: false, device: "laptop" })
                    setUI({ openLogId: id })
                  }}
                  className="grid size-6 place-items-center rounded hover:bg-muted"
                >
                  <Plus className="size-4 text-muted-foreground" />
                </button>
                <span className="ml-auto font-semibold tabular-nums">{fmtDuration(loggedOnDay(items, d, now))}</span>
              </div>
              {items.map((l) => {
                const p = projectOf(l.projectId)
                const c = clientOf(p)
                const running = l.end === null
                return (
                  <LogPopover key={l.id} log={l}>
                    <div className="flex cursor-pointer items-center gap-3 px-6 py-2 pl-16 text-sm hover:bg-muted/50">
                      <span className={l.description ? "font-medium" : "italic text-muted-foreground"}>{l.description || "No description"}</span>
                      {p && (
                        <span className="flex items-center gap-1 text-xs font-medium" style={{ color: p.color }}>
                          <Folder className="size-3.5 fill-current" /> {p.name}
                          <span className="text-muted-foreground"> · {c?.name}</span>
                        </span>
                      )}
                      <span className="ml-auto flex items-center gap-4">
                        {l.billable && <DollarSign className="size-4 text-[var(--tg-accent)]" />}
                        {running && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              actions.stopTimer(l.id, nowValue(), "web")
                              toast("Timer stopped")
                            }}
                            className="grid size-6 place-items-center rounded-full bg-[var(--tg-stop)] text-white"
                            aria-label="Stop timer"
                          >
                            <Square className="size-2.5 fill-current" />
                          </button>
                        )}
                        <span className="w-44 text-right text-xs text-muted-foreground tabular-nums">
                          {fmtClock(l.start)} – {running ? "" : fmtClock(endOf(l, now))}
                        </span>
                        <span className="w-20 text-right font-medium tabular-nums">
                          {running ? fmtTimer(endOf(l, now) - l.start) : fmtDuration(endOf(l, now) - l.start)}
                        </span>
                      </span>
                    </div>
                  </LogPopover>
                )
              })}
            </section>
          )
        })}
      </div>
    </div>
  )
}

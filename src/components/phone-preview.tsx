import { DollarSign, Folder, Play, Square } from "lucide-react"

import { NOW, PROJECT, TODAY, YESTERDAY, endOf, fmtDuration, fmtTimer, loggedOnDay, type TimeLog, DAY } from "@/data"

export function PhonePreview({ logs }: { logs: TimeLog[] }) {
  const running = logs.find((l) => l.end === null)
  const groups = [
    { label: "Today", day: TODAY },
    { label: "Yesterday", day: YESTERDAY },
  ]

  return (
    <aside className="flex w-[340px] shrink-0 flex-col items-center gap-3 border-l bg-muted/30 py-5">
      <p className="text-xs font-medium tracking-wide text-muted-foreground">SAME ACCOUNT, ON THE PHONE</p>
      <div className="relative flex h-[640px] w-[300px] flex-col overflow-hidden rounded-[2.5rem] border-[10px] border-neutral-900 bg-background shadow-xl">
        <div className="flex items-center justify-between px-6 pt-3 pb-1 text-xs font-medium">
          <span>09:00</span>
          <span className="h-5 w-20 rounded-full bg-neutral-900" />
          <span>100%</span>
        </div>
        <p className="px-4 pt-2 text-xl font-semibold">Timer</p>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
          {groups.map((g) => {
            const items = logs
              .filter((l) => l.start < (g.day + 1) * DAY && endOf(l) > g.day * DAY)
              .sort((a, b) => b.start - a.start)
            return (
              <div key={g.label} className="mt-3">
                <div className="flex justify-between px-1 pb-1.5 text-sm font-semibold">
                  <span>{g.label}</span>
                  <span className="tabular-nums">{fmtDuration(loggedOnDay(logs, g.day))}</span>
                </div>
                <div className="space-y-1.5">
                  {items.map((l) => (
                    <div key={l.id + g.label} className="flex items-center gap-2 rounded-xl bg-muted/70 px-3 py-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{l.description}</p>
                        <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                          <Folder className="size-3" style={{ color: PROJECT.color }} />
                          {PROJECT.name} · {PROJECT.client}
                        </p>
                      </div>
                      <div className="flex flex-col items-end text-xs">
                        <span className="flex items-center gap-0.5 tabular-nums">
                          {l.billable && <DollarSign className="size-3 text-violet-600" />}
                          {l.end === null ? "running" : fmtDuration(endOf(l) - l.start)}
                        </span>
                        <Play className="mt-1 size-3.5" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        {running && (
          <div className="flex items-center gap-3 border-t bg-background px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="font-mono text-lg font-semibold tabular-nums">{fmtTimer(NOW - running.start)}</p>
              <p className="truncate text-xs text-muted-foreground">
                {running.description} · {PROJECT.name}
              </p>
            </div>
            <span className="grid size-11 place-items-center rounded-full bg-red-500 text-white">
              <Square className="size-4 fill-current" />
            </span>
          </div>
        )}
      </div>
    </aside>
  )
}

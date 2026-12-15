import * as React from "react"
import { Clock, Copy, DollarSign, Folder, List, MoreVertical, Play, Sparkles, Square, Tag, Trash2, X } from "lucide-react"
import { toast } from "sonner"

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { DAY, DAYS, dayOf, endOf, fmtClock, fmtDuration, overlaps, projectOf, type TimeLog } from "@/data"
import { actions, nowValue, useNow, useStore } from "@/store"
import { cn } from "@/lib/utils"

const toHHMM = (min: number) => {
  const m = Math.round(((min % DAY) + DAY) % DAY)
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`
}
const fromHHMM = (v: string) => {
  const [h, m] = v.split(":").map(Number)
  return h * 60 + m
}

export function LogPopover({ log, children }: { log: TimeLog; children: React.ReactNode }) {
  const { logs } = useStore()
  const now = useNow()
  const [open, setOpen] = React.useState(false)
  const project = projectOf(log.projectId)
  const running = log.end === null
  const day = dayOf(log.start)
  const end = endOf(log, now)
  const crossesMidnight = dayOf(end) > day
  const overlapCount = logs.filter((o) => overlaps(o, log, now)).length

  function commit(patch: Partial<TimeLog>, message: string) {
    const before = logs
    actions.updateLog(log.id, patch)
    toast(message, { action: { label: "Undo", onClick: () => actions.replaceLogs(before) } })
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent side="right" align="start" className="w-[380px] rounded-xl p-0 shadow-lg">
        <div className="flex items-center gap-1 px-4 pt-3 text-xs font-medium tracking-wide text-muted-foreground">
          {running ? (
            <span className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-[var(--tg-stop)]" /> RUNNING
            </span>
          ) : (
            "LOGGED"
          )}
          <div className="ml-auto flex items-center gap-2 text-foreground/70">
            {running ? (
              <button
                aria-label="Stop timer"
                onClick={() => {
                  actions.stopTimer(log.id, nowValue(), "web")
                  toast("Timer stopped")
                }}
                className="grid size-7 place-items-center rounded-full bg-[var(--tg-stop)] text-white"
              >
                <Square className="size-3 fill-current" />
              </button>
            ) : (
              <span className="grid size-7 place-items-center rounded-full bg-[var(--tg-accent)] text-white">
                <Play className="size-3 fill-current" />
              </span>
            )}
            <Sparkles className="size-4 text-[var(--tg-accent)]" />
            <List className="size-4" />
            <MoreVertical className="size-4" />
            <button aria-label="Close" onClick={() => setOpen(false)}>
              <X className="size-4" />
            </button>
          </div>
        </div>

        <div className="space-y-3 px-4 pt-3 pb-4">
          <input
            defaultValue={log.description}
            onBlur={(e) => e.target.value !== log.description && commit({ description: e.target.value }, "Time log updated")}
            className="w-full rounded-md px-1 py-1 text-lg font-medium outline-none focus:bg-muted"
          />

          <div className="flex flex-wrap items-center gap-2 text-sm">
            {project && (
              <span className="flex items-center gap-1.5 rounded-lg bg-[var(--tg-planned-bg)] px-2 py-1 text-[var(--tg-planned-fg)]">
                <Folder className="size-3.5" style={{ color: project.color }} /> {project.name}
              </span>
            )}
            <span className="flex items-center gap-1 rounded-lg border border-dashed px-2 py-1 text-muted-foreground">
              <Tag className="size-3.5" /> Tags
            </span>
            <button
              aria-pressed={log.billable}
              aria-label="Billable"
              onClick={() => commit({ billable: !log.billable }, log.billable ? "Marked non-billable" : "Marked billable")}
              className={cn(
                "grid size-7 place-items-center rounded-lg border",
                log.billable ? "border-transparent bg-[var(--tg-accent-soft)] text-[var(--tg-accent)]" : "border-dashed text-muted-foreground"
              )}
            >
              <DollarSign className="size-3.5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="rounded-lg bg-muted px-2.5 py-1.5">
              {DAYS[day]?.short}, Dec {DAYS[day]?.date}
            </span>
            <span className="flex items-center gap-1 rounded-lg bg-muted px-2 py-1">
              <input
                type="time"
                aria-label="Start time"
                defaultValue={toHHMM(log.start)}
                onBlur={(e) => {
                  const v = day * DAY + fromHHMM(e.target.value)
                  if (v !== log.start) commit({ start: v }, "Time log updated")
                }}
                className="bg-transparent outline-none"
              />
              →
              {running ? (
                <span className="px-1 text-muted-foreground">{fmtClock(now)}</span>
              ) : (
                <input
                  type="time"
                  aria-label="End time"
                  defaultValue={toHHMM(end)}
                  onBlur={(e) => {
                    let v = day * DAY + fromHHMM(e.target.value)
                    if (v <= log.start) v += DAY
                    if (v !== log.end) commit({ end: v }, "Time log updated")
                  }}
                  className="bg-transparent outline-none"
                />
              )}
              {crossesMidnight && <span className="text-xs text-[var(--tg-accent)]">+1</span>}
            </span>
            <span className={cn("flex items-center gap-1 rounded-lg bg-muted px-2.5 py-1.5 tabular-nums", running && "text-[var(--tg-stop)]")}>
              <Clock className="size-3.5" /> {fmtDuration(end - log.start)}
            </span>
          </div>

          {overlapCount > 0 && (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Copy className="size-3.5" /> Overlaps {overlapCount} other log{overlapCount > 1 ? "s" : ""}
            </p>
          )}

          <button
            onClick={() => {
              const before = logs
              actions.deleteLog(log.id)
              setOpen(false)
              toast("Time log deleted", { action: { label: "Undo", onClick: () => actions.replaceLogs(before) } })
            }}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-[var(--tg-stop)]"
          >
            <Trash2 className="size-3.5" /> Delete
          </button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

import * as React from "react"
import { AlertTriangle, Check, Clock, Copy, DollarSign, Folder, List, MoreVertical, Play, Sparkles, Square, Tag, Trash2, X } from "lucide-react"
import { toast } from "sonner"

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { DAY, DAYS, PROJECTS, clientOf, dayOf, endOf, fmtDuration, overlaps, projectOf, type TimeLog } from "@/data"
import { actions, nowValue, useNow, useStore } from "@/store"
import { setUI, useUI } from "@/ui"
import { cn } from "@/lib/utils"

const toHHMM = (min: number) => {
  const m = Math.round(((min % DAY) + DAY) % DAY)
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`
}
const fromHHMM = (v: string) => {
  if (!v) return null
  const [h, m] = v.split(":").map(Number)
  return Number.isNaN(h) ? null : h * 60 + (m || 0)
}

// Edit a time log the way Toggl's popover does: description, project, billable, start, stop and their dates.
// Unlike today, a running timer can be given a stop time on an earlier day.
export function LogPopover({ log, children }: { log: TimeLog; children: React.ReactNode }) {
  const ui = useUI()
  const [localOpen, setLocalOpen] = React.useState(false)
  const open = localOpen || ui.openLogId === log.id
  const setOpen = (o: boolean) => {
    setLocalOpen(o)
    if (!o && ui.openLogId === log.id) setUI({ openLogId: null })
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent side="right" align="start" className="w-[400px] rounded-xl p-0 shadow-lg" onClick={(e) => e.stopPropagation()}>
        {open && <Editor log={log} onClose={() => setOpen(false)} />}
      </PopoverContent>
    </Popover>
  )
}

function Editor({ log, onClose }: { log: TimeLog; onClose: () => void }) {
  const { logs } = useStore()
  const now = useNow()
  const project = projectOf(log.projectId)
  const running = log.end === null
  const end = endOf(log, now)
  const overlapCount = logs.filter((o) => overlaps(o, log, now)).length
  const noRate = log.billable && !project?.rate

  const [desc, setDesc] = React.useState(log.description)
  const [startDay, setStartDay] = React.useState(dayOf(log.start))
  const [startT, setStartT] = React.useState(toHHMM(log.start))
  const [endDay, setEndDay] = React.useState(dayOf(running ? Math.floor(now) : end))
  const [endT, setEndT] = React.useState(running ? "" : toHHMM(end))
  const [pickProject, setPickProject] = React.useState(false)

  function commit(patch: Partial<TimeLog>, message: string) {
    const before = logs
    actions.updateLog(log.id, patch)
    toast(message, { action: { label: "Undo", onClick: () => actions.replaceLogs(before) } })
  }

  const newStart = (() => {
    const t = fromHHMM(startT)
    return t === null ? null : startDay * DAY + t
  })()
  const newEnd = (() => {
    const t = fromHHMM(endT)
    return t === null ? null : endDay * DAY + t
  })()
  const error =
    newStart === null
      ? "Enter a start time"
      : newEnd !== null && newEnd <= newStart
        ? "Stop is before start"
        : newEnd !== null && newEnd > now
          ? "Stop time can't be in the future"
          : null
  const changed = newStart !== log.start || (newEnd ?? null) !== (running ? null : log.end)

  const saveTimes = () => {
    if (error || !changed || newStart === null) return
    if (running && newEnd !== null) {
      const before = logs
      actions.updateLog(log.id, { start: newStart })
      actions.stopTimer(log.id, newEnd, "web")
      toast(`Timer stopped at ${endT}, ${DAYS[endDay].short}`, { action: { label: "Undo", onClick: () => actions.replaceLogs(before) } })
      return
    }
    commit({ start: newStart, ...(newEnd !== null ? { end: newEnd } : {}) }, "Time log updated")
  }

  const dayOptions = DAYS.slice(0, 3)

  return (
    <>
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
              aria-label="Stop timer now"
              onClick={() => {
                actions.stopTimer(log.id, Math.floor(nowValue()), "web")
                toast("Timer stopped")
              }}
              className="grid size-7 place-items-center rounded-full bg-[var(--tg-stop)] text-white"
            >
              <Square className="size-3 fill-current" />
            </button>
          ) : (
            <button
              aria-label="Continue this time log"
              onClick={() => {
                actions.startTimer({ description: log.description, projectId: log.projectId, billable: log.billable }, nowValue())
                onClose()
                toast("Continuing it as a new timer.")
              }}
              className="grid size-7 place-items-center rounded-full bg-[var(--tg-accent)] text-white"
            >
              <Play className="size-3 fill-current" />
            </button>
          )}
          <Sparkles className="size-4 text-[var(--tg-accent)]" />
          <List className="size-4" />
          <MoreVertical className="size-4" />
          <button aria-label="Close" onClick={onClose}>
            <X className="size-4" />
          </button>
        </div>
      </div>

      <div className="space-y-3 px-4 pt-3 pb-4">
        <input
          value={desc}
          placeholder="Add description"
          onChange={(e) => setDesc(e.target.value)}
          onBlur={() => desc !== log.description && commit({ description: desc }, "Time log updated")}
          onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
          className="w-full rounded-md px-1 py-1 text-lg font-medium outline-none placeholder:text-muted-foreground focus:bg-muted focus-visible:ring-2 focus-visible:ring-[var(--tg-accent)]"
        />

        <div className="flex flex-wrap items-center gap-2 text-sm">
          <div className="relative">
            <button
              onClick={() => setPickProject((o) => !o)}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-2 py-1",
                project ? "bg-[var(--tg-planned-bg)] text-[var(--tg-planned-fg)]" : "border border-dashed border-[var(--tg-stroke-2)] text-muted-foreground"
              )}
            >
              <Folder className="size-3.5" style={{ color: project?.color }} /> {project ? `${project.name} · ${clientOf(project)?.name}` : "Project or task"}
            </button>
            {pickProject && (
              <div className="absolute z-50 mt-1 w-64 rounded-lg border bg-popover p-1 shadow-md">
                {[...PROJECTS, null].map((p) => (
                  <button
                    key={p?.id ?? "none"}
                    onClick={() => {
                      commit({ projectId: p?.id ?? null, billable: p?.rate ? true : log.billable }, p ? `Moved to ${p.name}` : "Project removed")
                      setPickProject(false)
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-muted"
                  >
                    <Folder className="size-3.5" style={{ color: p?.color }} />
                    <span className="flex-1">{p ? p.name : "No project"}</span>
                    <span className="text-xs text-muted-foreground">{p ? `${clientOf(p)?.name}${p.rate ? ` · $${p.rate}/h` : ", no rate"}` : ""}</span>
                    {p?.id === log.projectId && <Check className="size-3.5" />}
                  </button>
                ))}
              </div>
            )}
          </div>
          <span className="flex items-center gap-1 rounded-lg border border-dashed border-[var(--tg-stroke-2)] px-2 py-1 text-muted-foreground">
            <Tag className="size-3.5" /> Tags
          </span>
          <button
            aria-pressed={log.billable}
            onClick={() => commit({ billable: !log.billable }, log.billable ? "Marked non-billable" : "Marked billable")}
            className={cn(
              "flex h-7 items-center gap-1 rounded-lg border px-2 text-xs font-medium",
              log.billable ? "border-transparent bg-[var(--tg-accent-soft)] text-[var(--tg-accent-ink)]" : "border-dashed text-muted-foreground"
            )}
          >
            <DollarSign className="size-3.5" /> {log.billable ? "Billable" : "Not billable"}
          </button>
        </div>

        {noRate && (
          <p className="flex items-center gap-1.5 rounded-lg bg-[var(--tg-warn-bg)] px-2.5 py-1.5 text-xs text-[var(--tg-warn-fg)]">
            <AlertTriangle className="size-3.5 shrink-0" /> No rate yet, so this bills $0. Pick a project with a rate.
          </p>
        )}

        <div className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 text-sm">
          <span className="text-xs font-semibold tracking-[0.32px] text-[var(--tg-text-2)] uppercase">Start</span>
          <span className="flex items-center gap-2">
            <select aria-label="Start date" value={startDay} onChange={(e) => setStartDay(Number(e.target.value))} onBlur={saveTimes} className="rounded-lg bg-muted px-2 py-1.5">
              {dayOptions.map((d, i) => (
                <option key={d.short} value={i}>
                  {d.label}
                </option>
              ))}
            </select>
            <input
              type="time"
              aria-label="Start time"
              value={startT}
              onChange={(e) => setStartT(e.target.value)}
              onBlur={saveTimes}
              onKeyDown={(e) => e.key === "Enter" && saveTimes()}
              className="rounded-lg bg-muted px-2 py-1.5"
            />
          </span>
          <span className="text-xs font-semibold tracking-[0.32px] text-[var(--tg-text-2)] uppercase">Stop</span>
          <span className="flex items-center gap-2">
            <select aria-label="Stop date" value={endDay} onChange={(e) => setEndDay(Number(e.target.value))} onBlur={saveTimes} className="rounded-lg bg-muted px-2 py-1.5">
              {dayOptions.map((d, i) => (
                <option key={d.short} value={i}>
                  {d.label}
                </option>
              ))}
            </select>
            <input
              type="time"
              aria-label="Stop time"
              value={endT}
              placeholder="Running"
              onChange={(e) => setEndT(e.target.value)}
              onBlur={saveTimes}
              onKeyDown={(e) => e.key === "Enter" && saveTimes()}
              className="rounded-lg bg-muted px-2 py-1.5"
            />
            {running && !endT && <span className="text-xs text-muted-foreground">running</span>}
          </span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className={cn("flex items-center gap-1 rounded-lg bg-muted px-2.5 py-1.5 tabular-nums", running && "text-[var(--tg-stop)]")}>
            <Clock className="size-3.5" /> {fmtDuration((newEnd ?? end) - (newStart ?? log.start))}
          </span>
          {running && (
            <span className="text-xs text-muted-foreground">A stop on an earlier day works, like yesterday at 5:00 PM.</span>
          )}
        </div>
        {error && changed && <p className="text-xs text-[var(--tg-error-fg)]">{error}</p>}

        {overlapCount > 0 && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Copy className="size-3.5" /> Overlaps {overlapCount} other log{overlapCount > 1 ? "s" : ""}
          </p>
        )}

        <button
          onClick={() => {
            const before = logs
            actions.deleteLog(log.id)
            onClose()
            toast("Time log deleted.", { action: { label: "Undo", onClick: () => actions.replaceLogs(before) } })
          }}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-[var(--tg-stop)]"
        >
          <Trash2 className="size-3.5" /> Delete
        </button>
      </div>
    </>
  )
}

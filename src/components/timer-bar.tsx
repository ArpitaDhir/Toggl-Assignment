import * as React from "react"
import { ArrowUp, Check, DollarSign, Folder, MoreVertical, Play, Square, Tag, X } from "lucide-react"
import { toast } from "sonner"

import { PROJECTS, clientOf, fmtTimer, projectOf } from "@/data"
import { actions, nowValue, useNow, useStore } from "@/store"
import { cn } from "@/lib/utils"

// Toggl's top bar: type what you're working on, pick a project, mark billable, start and stop.
export function TimerBar() {
  const { logs } = useStore()
  const now = useNow()
  const running = logs.find((l) => l.end === null)
  const [draft, setDraft] = React.useState({ description: "", projectId: null as string | null, billable: false })
  const [picking, setPicking] = React.useState(false)
  const projectId = running ? running.projectId : draft.projectId
  const project = projectOf(projectId)
  const billable = running ? running.billable : draft.billable

  const setProject = (id: string | null) => {
    const p = projectOf(id)
    if (running) actions.updateLog(running.id, { projectId: id, billable: p?.rate ? true : running.billable })
    else setDraft((d) => ({ ...d, projectId: id, billable: p?.rate ? true : d.billable }))
    setPicking(false)
  }
  const toggleBillable = () => {
    const next = !billable
    if (next && !project?.rate) toast("No rate yet, so this bills $0. Pick a project with a rate.")
    if (running) actions.updateLog(running.id, { billable: next })
    else setDraft((d) => ({ ...d, billable: next }))
  }
  const start = () => {
    actions.startTimer(draft, nowValue())
    setDraft({ description: "", projectId: null, billable: false })
    toast(running ? "Previous timer stopped. New timer started" : "Timer started")
  }

  return (
    <div className="flex h-16 items-center gap-3 px-6">
      <input
        aria-label="What are you working on?"
        placeholder="What are you working on?"
        value={running ? running.description : draft.description}
        onChange={(e) => (running ? actions.updateLog(running.id, { description: e.target.value }) : setDraft((d) => ({ ...d, description: e.target.value })))}
        onKeyDown={(e) => e.key === "Enter" && !running && start()}
        className="min-w-0 flex-1 truncate bg-transparent text-xl font-semibold tracking-tight outline-none placeholder:text-muted-foreground/70"
      />
      <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
        <div className="relative">
          {project ? (
            <button onClick={() => setPicking((o) => !o)} className="flex items-center gap-1.5 rounded-lg bg-[var(--tg-planned-bg)] px-2.5 py-1.5 text-sm font-medium text-[var(--tg-planned-fg)]">
              <Folder className="size-4" style={{ color: project.color }} />
              {project.name}
              <X
                className="size-3.5 opacity-60"
                onClick={(e) => {
                  e.stopPropagation()
                  setProject(null)
                }}
              />
            </button>
          ) : (
            <button onClick={() => setPicking((o) => !o)} className="flex items-center gap-1.5 rounded-lg border border-dashed border-[#cfcdcf] px-2.5 py-1.5 text-sm text-muted-foreground">
              <Folder className="size-4" /> Project or task
            </button>
          )}
          {picking && (
            <div className="absolute right-0 z-50 mt-1 w-64 rounded-lg border bg-popover p-1 shadow-md">
              {PROJECTS.map((p) => (
                <button key={p.id} onClick={() => setProject(p.id)} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted">
                  <Folder className="size-3.5" style={{ color: p.color }} />
                  <span className="flex-1">{p.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {clientOf(p)?.name}
                    {p.rate ? ` · $${p.rate}/h` : ", no rate"}
                  </span>
                  {p.id === projectId && <Check className="size-3.5" />}
                </button>
              ))}
            </div>
          )}
        </div>
        <span className="hidden items-center gap-1.5 rounded-lg border border-dashed px-2.5 py-1.5 text-sm text-muted-foreground 2xl:flex">
          <Tag className="size-3.5" /> Tags
        </span>
        <button aria-label="Billable" aria-pressed={billable} onClick={toggleBillable} className={cn("grid size-9 place-items-center rounded-lg", billable ? "bg-[var(--tg-accent-soft)] text-[var(--tg-accent)]" : "text-muted-foreground hover:bg-muted")}>
          <DollarSign className="size-5" />
        </button>
        <ArrowUp className="size-5 text-muted-foreground" aria-label="Count up" />
        <span className="ml-1 rounded-lg border px-4 py-1.5 font-mono text-xl tabular-nums">{running ? fmtTimer(now - running.start) : "0:00:00"}</span>
        {running ? (
          <button
            aria-label="Stop timer"
            onClick={() => {
              actions.stopTimer(running.id, Math.floor(nowValue()), "web")
              toast("Timer stopped")
            }}
            className="grid size-11 place-items-center rounded-full bg-[var(--tg-stop)] text-white hover:brightness-95"
          >
            <Square className="size-4 fill-current" />
          </button>
        ) : (
          <button aria-label="Start timer" onClick={start} className="grid size-11 place-items-center rounded-full bg-[var(--tg-accent)] text-white hover:bg-[#632e5c]">
            <Play className="size-4 fill-current" />
          </button>
        )}
        <MoreVertical className="size-5 text-muted-foreground" />
      </div>
    </div>
  )
}

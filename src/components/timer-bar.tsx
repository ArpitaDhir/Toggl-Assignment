import { ArrowUp, DollarSign, Folder, MoreVertical, Play, Square, Tag, X } from "lucide-react"
import { toast } from "sonner"

import { fmtTimer, projectOf } from "@/data"
import { actions, nowValue, useNow, useStore } from "@/store"
import { cn } from "@/lib/utils"

export function TimerBar() {
  const { logs } = useStore()
  const now = useNow()
  const running = logs.find((l) => l.end === null)
  const project = running ? projectOf(running.projectId) : null

  return (
    <div className="flex h-16 items-center gap-3 px-6">
      <span className={cn("min-w-0 truncate text-xl font-semibold tracking-tight", !running && "text-muted-foreground/70", running && !running.description && "text-muted-foreground")}>
        {running ? running.description || "No description" : "What are you working on?"}
      </span>
      <div className="ml-auto flex shrink-0 items-center gap-2 whitespace-nowrap">
        {project ? (
          <span className="flex items-center gap-1.5 rounded-lg bg-[var(--tg-planned-bg)] px-2.5 py-1.5 text-sm font-medium text-[var(--tg-planned-fg)]">
            <Folder className="size-4" style={{ color: project.color }} />
            {project.name}
            <X className="size-3.5 opacity-60" />
          </span>
        ) : (
          <span className="flex items-center gap-1.5 rounded-lg border border-dashed px-2.5 py-1.5 text-sm text-muted-foreground">
            <Folder className="size-4" /> Project or task
          </span>
        )}
        <span className="hidden items-center gap-1.5 rounded-lg border border-dashed px-2.5 py-1.5 text-sm text-muted-foreground 2xl:flex">
          <Tag className="size-3.5" /> Tags
        </span>
        <DollarSign className={cn("size-5", running?.billable ? "text-[var(--tg-accent)]" : "text-muted-foreground")} />
        <ArrowUp className="size-5 text-muted-foreground" />
        <span className="ml-2 rounded-lg border px-4 py-1.5 font-mono text-xl tabular-nums">
          {running ? fmtTimer(now - running.start) : "0:00:00"}
        </span>
        {running ? (
          <button
            aria-label="Stop timer"
            onClick={() => {
              actions.stopTimer(running.id, nowValue(), "web")
              toast("Timer stopped")
            }}
            className="grid size-11 place-items-center rounded-full bg-[var(--tg-stop)] text-white hover:brightness-95"
          >
            <Square className="size-4 fill-current" />
          </button>
        ) : (
          <button aria-label="Start timer" className="grid size-11 place-items-center rounded-full bg-[var(--tg-accent)] text-white">
            <Play className="size-4 fill-current" />
          </button>
        )}
        <MoreVertical className="size-5 text-muted-foreground" />
      </div>
    </div>
  )
}

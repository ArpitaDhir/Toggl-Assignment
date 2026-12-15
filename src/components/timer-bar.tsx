import { DollarSign, Folder, Smartphone, Square } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { NOW, PROJECT, fmtTimer, type TimeLog } from "@/data"

export function TimerBar({ running }: { running?: TimeLog }) {
  if (!running) {
    return (
      <div className="flex h-14 items-center gap-3 border-b px-5">
        <span className="text-muted-foreground">What are you working on?</span>
        <span className="ml-auto font-mono tabular-nums text-muted-foreground">0:00:00</span>
      </div>
    )
  }

  return (
    <div className="flex h-14 items-center gap-3 border-b px-5">
      <span className="font-medium">{running.description}</span>
      <span className="flex items-center gap-1.5 rounded-md bg-muted px-2 py-1 text-sm">
        <Folder className="size-3.5" style={{ color: PROJECT.color }} />
        {PROJECT.name}
        <span className="text-muted-foreground">· {PROJECT.client}</span>
      </span>
      {running.billable && <DollarSign className="size-4 text-muted-foreground" />}
      {running.device === "phone" && (
        <Badge variant="outline" className="gap-1 font-normal">
          <Smartphone className="size-3" /> Started on phone
        </Badge>
      )}
      <span className="ml-auto font-mono text-lg tabular-nums">{fmtTimer(NOW - running.start)}</span>
      <Button size="icon" className="rounded-full bg-red-500 hover:bg-red-600" aria-label="Stop timer">
        <Square className="size-3.5 fill-current" />
      </Button>
    </div>
  )
}

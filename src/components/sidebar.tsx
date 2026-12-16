import {
  BarChart3,
  CalendarRange,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  FileText,
  Folder,
  GanttChart,
  ListChecks,
  PanelLeft,
  Receipt,
  Settings,
  Sparkles,
  Play,
  Square,
  Star,
  Umbrella,
  UserRound,
  Users,
} from "lucide-react"

import { fmtTimer } from "@/data"
import { navigate, usePath } from "@/router"
import { actions, nowValue, useNow, useStore } from "@/store"
import { stopWithToast } from "@/lib/stop"
import { setUI, useRail } from "@/ui"
import { cn } from "@/lib/utils"

type Item = { icon: React.ComponentType<{ className?: string }>; label: string; to?: string; star?: boolean }

const groups: { label: string; items: Item[] }[] = [
  { label: "Analyze", items: [{ icon: BarChart3, label: "Reports", to: "/reports" }] },
  {
    label: "Plan",
    items: [
      { icon: Folder, label: "Projects", to: "/projects" },
      { icon: ListChecks, label: "Tasks" },
      { icon: GanttChart, label: "Timeline", star: true },
    ],
  },
  {
    label: "Manage",
    items: [
      { icon: UserRound, label: "Members" },
      { icon: CheckCircle2, label: "Approvals", star: true },
      { icon: Umbrella, label: "Time off", star: true },
      { icon: CalendarRange, label: "Capacity", star: true },
    ],
  },
  {
    label: "Bill",
    items: [
      { icon: Users, label: "Clients", to: "/clients" },
      { icon: FileText, label: "Invoices" },
      { icon: Receipt, label: "Expenses" },
    ],
  },
]

export function Sidebar() {
  const path = usePath()
  const { logs } = useStore()
  const now = useNow()
  const rail = useRail()
  const running = logs.find((l) => l.end === null)
  const onTimer = path === "/" || path === "/timer"
  const label = (text: React.ReactNode) => <span className={cn(rail && "sr-only")}>{text}</span>

  return (
    <nav aria-label="Main" className={cn("flex shrink-0 flex-col border-r bg-sidebar py-3 text-sm text-[var(--tg-text-2)]", rail ? "w-16 items-center px-2" : "w-60 px-3")}>
      <div className={cn("mb-3 flex items-center px-1", rail ? "justify-center" : "justify-between")}>
        {!rail && (
          <span className="flex items-center gap-1 truncate font-semibold text-foreground">
            Arpitadesigns10's … <ChevronDown className="size-4" />
          </span>
        )}
        <button
          onClick={() => setUI({ sidebarManual: !rail })}
          aria-label={rail ? "Unfold the sidebar" : "Fold the sidebar"}
          title={rail ? "Unfold the sidebar" : "Fold the sidebar"}
          className="grid size-8 place-items-center rounded-md hover:bg-black/[0.05]"
        >
          <PanelLeft className="size-4" />
        </button>
      </div>

      <button aria-disabled title="Ask Toggl AI is not in this prototype" className={cn("mb-3 flex items-center gap-2 rounded-lg bg-black/[0.05] py-2 text-foreground", rail ? "size-10 justify-center px-0" : "px-2.5")}>
        <Sparkles className="size-4 shrink-0 text-[var(--tg-accent)]" />
        {label("Ask Toggl AI…")}
        {!rail && <kbd className="ml-auto rounded bg-black/5 px-1.5 text-[11px] text-[var(--tg-text-2)]">⌘K</kbd>}
      </button>

      {/* The timer row: the label goes to the timer page, the round button starts or stops, like Toggl */}
      <div className={cn("mb-2 flex items-center rounded-lg", rail ? "w-12 flex-col gap-1 py-1" : "w-full gap-1 pr-1.5", onTimer && "bg-[var(--tg-accent-soft)] text-[var(--tg-accent-ink)]")}>
        <button
          onClick={() => navigate("/timer")}
          aria-current={onTimer ? "page" : undefined}
          title={rail ? "Timer" : undefined}
          className={cn("flex min-w-0 items-center gap-2 rounded-lg py-2", rail ? "flex-col justify-center px-0 text-[11px]" : "flex-1 px-2.5")}
        >
          <Clock className="size-4 shrink-0" aria-hidden />
          <span className="font-medium tabular-nums">{running ? fmtTimer(now - running.start) : rail ? "" : "Timer"}</span>
        </button>
        <button
          onClick={() => (running ? stopWithToast(running.id, nowValue()) : actions.startTimer({ description: "", projectId: null, billable: false }, nowValue()))}
          aria-label={running ? "Stop timer" : "Start timer"}
          className={cn("grid size-7 shrink-0 place-items-center rounded-full text-white", running ? "bg-[var(--tg-stop)]" : "bg-[var(--tg-accent)]")}
        >
          {running ? <Square className="size-2.5 fill-current" aria-hidden /> : <Play className="size-3 fill-current" aria-hidden />}
        </button>
      </div>

      <div className={cn("min-h-0 flex-1 overflow-y-auto", rail && "w-full")}>
        {groups.map((g) => (
          <div key={g.label} className={cn("mt-3", rail && "mt-2 border-t pt-2 first:border-t-0")}>
            {!rail && (
              <p className="mb-1 flex items-center gap-1 px-2.5 text-xs font-medium">
                {g.label} <ChevronDown className="size-3" />
              </p>
            )}
            {g.items.map((i) => (
              <button
                key={i.label}
                onClick={() => i.to && navigate(i.to)}
                aria-disabled={!i.to || undefined}
                aria-current={path === i.to ? "page" : undefined}
                title={rail ? i.label : !i.to ? `${i.label} is not in this prototype` : undefined}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg py-1.5 text-left",
                  rail ? "justify-center px-0 py-2" : "px-2.5",
                  i.to ? "hover:bg-black/[0.04]" : "cursor-default",
                  path === i.to && "bg-[var(--tg-accent-soft)] font-medium text-[var(--tg-accent-ink)]"
                )}
              >
                <i.icon className="size-4 shrink-0" />
                {label(i.label)}
                {i.star && !rail && <Star className="ml-auto size-3 fill-current opacity-50" aria-label="Paid plan" />}
              </button>
            ))}
          </div>
        ))}
      </div>

      <div className={cn("space-y-0.5 pt-2", rail && "w-full")}>
        <button title={rail ? "Upgrade" : undefined} className={cn("flex w-full items-center gap-2.5 rounded-lg py-1.5 font-medium text-[var(--tg-accent)]", rail ? "justify-center" : "px-2.5")}>
          <Download className="size-4 shrink-0 rotate-180" /> {label("Upgrade")}
          {!rail && <span className="ml-auto rounded bg-[var(--tg-accent-soft)] px-1.5 text-[11px] text-[var(--tg-accent-ink)]">31 DAYS</span>}
        </button>
        <button aria-disabled title="Admin settings is not in this prototype" className={cn("flex w-full cursor-default items-center gap-2.5 rounded-lg py-1.5", rail ? "justify-center" : "px-2.5")}>
          <Settings className="size-4 shrink-0" /> {label("Admin settings")}
        </button>
        <div className={cn("mt-2 flex items-center gap-2 border-t pt-3 text-foreground", rail ? "justify-center" : "px-1.5")}>
          <span className="grid size-7 place-items-center rounded-full bg-black/10 text-[11px] font-semibold" aria-hidden>AR</span>
          {label("Arpitadesigns10")}
        </div>
      </div>
    </nav>
  )
}

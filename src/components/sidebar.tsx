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
  RotateCcw,
  Settings,
  Smartphone,
  Sparkles,
  Square,
  Star,
  Bell,
  WifiOff,
  Umbrella,
  UserRound,
  Users,
} from "lucide-react"

import { fmtTimer } from "@/data"
import { navigate, usePath } from "@/router"
import { actions, nowValue, useNow, useStore } from "@/store"
import { toast } from "sonner"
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
  const running = logs.find((l) => l.end === null)
  const onTimer = path === "/" || path === "/timer"

  return (
    <aside className="flex w-60 shrink-0 flex-col border-r bg-sidebar px-3 py-3 text-sm text-[var(--tg-text-2)]">
      <div className="mb-3 flex items-center justify-between px-1">
        <button className="flex items-center gap-1 truncate font-semibold text-foreground">
          Arpitadesigns10's … <ChevronDown className="size-4" />
        </button>
        <PanelLeft className="size-4" />
      </div>

      <button className="mb-3 flex items-center gap-2 rounded-lg bg-black/[0.05] px-2.5 py-2 text-foreground">
        <Sparkles className="size-4 text-[var(--tg-accent)]" />
        Ask Toggl AI…
        <kbd className="ml-auto rounded bg-black/5 px-1.5 text-[11px] text-muted-foreground">⌘K</kbd>
      </button>

      <div
        onClick={() => navigate("/timer")}
        className={cn(
          "mb-2 flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2",
          onTimer && "bg-[var(--tg-accent-soft)] text-[var(--tg-accent)]"
        )}
      >
        <Clock className="size-4" />
        <span className="font-medium tabular-nums">{running ? fmtTimer(now - running.start) : "Timer"}</span>
        {running && (
          <span className="ml-auto grid size-6 place-items-center rounded-full bg-[var(--tg-stop)] text-white">
            <Square className="size-2.5 fill-current" />
          </span>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {groups.map((g) => (
          <div key={g.label} className="mt-3">
            <p className="mb-1 flex items-center gap-1 px-2.5 text-xs font-medium">
              {g.label} <ChevronDown className="size-3" />
            </p>
            {g.items.map((i) => (
              <button
                key={i.label}
                onClick={() => i.to && navigate(i.to)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left",
                  i.to ? "hover:bg-black/[0.04]" : "cursor-default opacity-70",
                  path === i.to && "bg-[var(--tg-accent-soft)] font-medium text-[var(--tg-accent)]"
                )}
              >
                <i.icon className="size-4" />
                {i.label}
                {i.star && <Star className="ml-auto size-3 fill-current opacity-50" />}
              </button>
            ))}
          </div>
        ))}
      </div>

      <div className="space-y-0.5 pt-2">
        <button className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 font-medium text-[var(--tg-accent)]">
          <Download className="size-4 rotate-180" /> Upgrade
          <span className="ml-auto rounded bg-[var(--tg-accent-soft)] px-1.5 text-[11px]">31 DAYS</span>
        </button>
        <div className="my-2 rounded-lg border border-dashed border-[#cfcdcf] p-1.5">
          <p className="px-1.5 pb-1 text-[11px] font-semibold tracking-[0.32px] uppercase">Prototype</p>
          <button
            onClick={() => window.open("/phone", "_blank")}
            className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-black/[0.04]"
          >
            <Smartphone className="size-4" /> Open phone view
          </button>
          <button
            onClick={() => {
              actions.phoneWasOffline(nowValue())
              toast("The phone came back online and synced")
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-black/[0.04]"
          >
            <WifiOff className="size-4" /> Phone was offline
          </button>
          <button
            onClick={() => {
              actions.nudge()
              toast("17:00 nudge sent to the phone")
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-black/[0.04]"
          >
            <Bell className="size-4" /> Next time at 17:00
          </button>
          <button onClick={() => actions.reset()} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-black/[0.04]">
            <RotateCcw className="size-4" /> Reset scenario
          </button>
        </div>
        <button className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 opacity-70">
          <Settings className="size-4" /> Admin settings
        </button>
        <div className="mt-2 flex items-center gap-2 border-t px-1.5 pt-3 text-foreground">
          <span className="grid size-6 place-items-center rounded-full bg-black/10 text-[10px] font-semibold">AR</span>
          Arpitadesigns10
        </div>
      </div>
    </aside>
  )
}

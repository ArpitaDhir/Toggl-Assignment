import {
  BarChart3,
  CalendarClock,
  ChevronDown,
  Clock,
  FileText,
  Folder,
  ListChecks,
  Sparkles,
  Users,
} from "lucide-react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

const groups = [
  { label: "Analyze", items: [{ icon: BarChart3, label: "Reports" }] },
  {
    label: "Plan",
    items: [
      { icon: Folder, label: "Projects" },
      { icon: ListChecks, label: "Tasks" },
    ],
  },
  {
    label: "Bill",
    items: [
      { icon: Users, label: "Clients" },
      { icon: FileText, label: "Invoices" },
    ],
  },
]

export function Sidebar() {
  return (
    <aside className="flex w-56 shrink-0 flex-col border-r bg-muted/40 px-3 py-4 text-sm">
      <button className="mb-4 flex items-center justify-between rounded-md px-2 py-1.5 font-medium hover:bg-muted">
        Arpitadesigns10's workspace
        <ChevronDown className="size-4 text-muted-foreground" />
      </button>

      <button className="mb-4 flex items-center gap-2 rounded-md border bg-background px-2.5 py-2 text-muted-foreground">
        <Sparkles className="size-4" />
        Ask AI…
        <kbd className="ml-auto rounded bg-muted px-1.5 text-[11px]">⌘K</kbd>
      </button>

      <NavItem icon={Clock} label="Timer" active />
      <NavItem icon={CalendarClock} label="Calendar" />

      {groups.map((g) => (
        <div key={g.label} className="mt-5">
          <p className="mb-1 px-2 text-xs font-medium text-muted-foreground">{g.label}</p>
          {g.items.map((i) => (
            <NavItem key={i.label} icon={i.icon} label={i.label} />
          ))}
        </div>
      ))}

      <div className="mt-auto space-y-3">
        <Badge variant="secondary" className="w-full justify-between">
          Trial <span>31 days</span>
        </Badge>
        <div className="flex items-center gap-2 px-1">
          <Avatar className="size-7">
            <AvatarFallback className="text-xs">AR</AvatarFallback>
          </Avatar>
          <div className="leading-tight">
            <p className="font-medium">Arpitadesigns10</p>
            <p className="text-xs text-muted-foreground">Freelancer</p>
          </div>
        </div>
      </div>
    </aside>
  )
}

function NavItem({
  icon: Icon,
  label,
  active,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  active?: boolean
}) {
  return (
    <button
      className={cn(
        "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left",
        active ? "bg-violet-100 font-medium text-violet-900" : "text-foreground/80 hover:bg-muted"
      )}
    >
      <Icon className="size-4" />
      {label}
    </button>
  )
}

import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Download, FileText, Filter, Layers, Share2, Sparkles } from "lucide-react"

import { DAYS, WEEK_NO, amountOf, clientOf, endOf, fmtDuration, fmtMoney, loggedOnDay, PROJECTS } from "@/data"
import { useNow, useStore } from "@/store"
import { cn } from "@/lib/utils"

export function Reports() {
  const { logs } = useStore()
  const now = useNow()
  const logged = logs.reduce((s, l) => s + endOf(l, now) - l.start, 0)
  const billable = logs.filter((l) => l.billable).reduce((s, l) => s + endOf(l, now) - l.start, 0)
  const amount = logs.reduce((s, l) => s + amountOf(l, now), 0)
  const perDay = DAYS.slice(0, 5).map((d, i) => ({ d, v: loggedOnDay(logs, i, now) }))
  const max = Math.max(...perDay.map((x) => x.v), 60)
  const daysWithTime = perDay.filter((x) => x.v > 0).length || 1

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="flex items-center gap-6 px-6 pt-4 text-sm">
        <h1 className="text-2xl font-semibold">Reports</h1>
        {["Summary", "Utilization", "Workload", "Profitability", "Detailed"].map((t, i) => (
          <span key={t} className={cn(i === 0 ? "border-b-2 border-[var(--tg-accent)] pb-1 text-[var(--tg-accent)]" : "text-muted-foreground")}>
            {t}
          </span>
        ))}
        <span className="ml-auto flex items-center gap-1.5 font-medium">
          <FileText className="size-4" /> Invoice this report
        </span>
        <span className="flex items-center gap-1.5 font-medium">
          <Download className="size-4" /> Export <ChevronDown className="size-4" />
        </span>
        <span className="flex items-center gap-1.5 rounded-lg bg-[var(--tg-accent)] px-3 py-1.5 font-medium text-white">
          <Share2 className="size-4" /> Share
        </span>
      </div>

      <div className="flex items-center gap-2 px-6 py-3 text-sm">
        <span className="flex h-9 items-center gap-2 rounded-lg border px-3">
          <Layers className="size-4" /> Saved views <ChevronDown className="size-4" />
        </span>
        <span className="flex h-9 items-center rounded-lg border">
          <ChevronLeft className="mx-2 size-4" />
          <span className="flex items-center gap-2 px-2">
            <CalendarDays className="size-4" /> This week • W{WEEK_NO}
          </span>
          <ChevronRight className="mx-2 size-4" />
        </span>
        <span className="flex h-9 items-center gap-2 rounded-lg border px-3">
          <Filter className="size-4" /> Filters
        </span>
        <span className="ml-auto flex h-9 items-center gap-2 rounded-lg border px-3">Shown in USD</span>
      </div>

      <div className="mx-6 grid grid-cols-4 rounded-xl border">
        {[
          ["Logged time", fmtDuration(logged)],
          ["Billable time", `${fmtDuration(billable)} (${Math.round((billable / Math.max(logged, 1)) * 100)}%)`],
          ["Amount", fmtMoney(amount)],
          ["Average daily hours", fmtDuration(logged / daysWithTime)],
        ].map(([k, v], i) => (
          <div key={k} className={cn("px-5 py-4", i > 0 && "border-l")}>
            <p className="text-sm font-medium">{k}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{v}</p>
          </div>
        ))}
      </div>

      <div className="mx-6 mt-3 flex items-center gap-2 rounded-xl bg-muted px-4 py-2.5 text-sm text-muted-foreground">
        <Sparkles className="size-4 text-[var(--tg-accent)]" /> Ask Toggl AI about this report…
      </div>

      <div className="mx-6 mt-3 rounded-xl border p-5">
        <p className="mb-4 text-sm font-semibold">Logged time by project</p>
        <div className="flex h-56 items-end gap-6 border-b pb-0 pl-8">
          {perDay.map(({ d, v }) => (
            <div key={d.short} className="flex flex-1 flex-col items-center justify-end gap-1">
              <span className="text-xs text-muted-foreground">{fmtDuration(v)}</span>
              <div className="w-full max-w-28 rounded-t bg-[var(--tg-project)]/80" style={{ height: `${(v / max) * 180}px` }} />
            </div>
          ))}
        </div>
        <div className="flex gap-6 pl-8 pt-2">
          {perDay.map(({ d }) => (
            <div key={d.short} className="flex-1 text-center text-xs">
              <p className="font-medium">{d.short}</p>
              <p className="text-muted-foreground">12/{d.date}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mx-6 mt-3 mb-6 rounded-xl border">
        <p className="border-b px-5 py-3 text-sm font-semibold">Project and task breakdown</p>
        <table className="w-full text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr className="border-b">
              <th className="px-5 py-2 text-left font-medium">PROJECT | TASK</th>
              <th className="px-3 py-2 text-right font-medium">LOGGED TIME</th>
              <th className="px-3 py-2 text-right font-medium">AMOUNT</th>
              <th className="px-5 py-2 text-right font-medium">FIXED FEE</th>
            </tr>
          </thead>
          <tbody>
            {PROJECTS.map((p) => {
              const pl = logs.filter((l) => l.projectId === p.id)
              if (!pl.length) return null
              return (
                <tr key={p.id} className="border-b last:border-0">
                  <td className="px-5 py-3">
                    <span className="font-medium" style={{ color: p.color }}>
                      ● {p.name}
                    </span>
                    <span className="text-muted-foreground"> · {clientOf(p)?.name}</span>
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">{fmtDuration(pl.reduce((s, l) => s + endOf(l, now) - l.start, 0))}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{fmtMoney(pl.reduce((s, l) => s + amountOf(l, now), 0))}</td>
                  <td className="px-5 py-3 text-right tabular-nums">{p.fixedFee ? fmtMoney(p.fixedFee) : "–"}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

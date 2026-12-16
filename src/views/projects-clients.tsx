import { ChevronDown, DollarSign, Filter, Folder, Layers, Plus, Search } from "lucide-react"

import { CLIENTS, PROJECTS, endOf, fmtDuration } from "@/data"
import { useNow, useStore } from "@/store"

export function Projects() {
  const { logs } = useStore()
  const now = useNow()
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="flex items-center px-6 pt-4">
        <h1 className="text-2xl font-semibold">Projects</h1>
        <span className="ml-auto flex items-center gap-1.5 rounded-lg bg-[var(--tg-accent)] px-3 py-1.5 text-sm font-medium text-white">
          <Plus className="size-4" /> New
        </span>
      </div>
      <div className="flex items-center gap-2 px-6 py-3 text-sm">
        <span className="flex h-9 items-center gap-2 rounded-lg border px-3">
          Active <ChevronDown className="size-4" />
        </span>
        <span className="flex h-9 items-center gap-2 rounded-lg border px-3">
          <Filter className="size-4" /> Filters
        </span>
        <span className="flex h-9 items-center gap-2 rounded-lg border px-3">
          <Layers className="size-4" /> Group by: <span className="text-[var(--tg-accent)]">Client</span>
        </span>
        <Search className="ml-auto size-4 text-muted-foreground" />
      </div>
      <table className="w-full text-sm">
        <thead className="border-y text-xs text-muted-foreground">
          <tr>
            <th className="px-6 py-2.5 text-left font-medium">CLIENT | PROJECT</th>
            <th className="px-3 py-2.5 text-left font-medium">CLIENT</th>
            <th className="px-3 py-2.5 text-left font-medium">BILLABLE</th>
            <th className="px-3 py-2.5 text-right font-medium">RATE</th>
            <th className="px-6 py-2.5 text-left font-medium">TIME STATUS</th>
          </tr>
        </thead>
        <tbody>
          {CLIENTS.map((c) => {
            const ps = PROJECTS.filter((p) => p.clientId === c.id)
            return [
              <tr key={c.id} className="border-b">
                <td colSpan={5} className="px-6 py-2.5 font-medium">
                  <ChevronDown className="mr-2 inline size-4" />
                  {c.name} <span className="text-muted-foreground">({ps.length})</span>
                </td>
              </tr>,
              ...ps.map((p) => (
                <tr key={p.id} className="border-b">
                  <td className="px-6 py-3 pl-14">
                    <span className="flex items-center gap-2 font-medium" style={{ color: p.color }}>
                      <Folder className="size-4 fill-current" /> {p.name}
                    </span>
                  </td>
                  <td className="px-3 py-3">{c.name}</td>
                  <td className="px-3 py-3">
                    {p.rate && (
                      <span className="grid size-7 place-items-center rounded-md bg-[var(--tg-accent-soft)] text-[var(--tg-accent-ink)]">
                        <DollarSign className="size-4" />
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">{p.rate ? `${p.rate} USD` : "–"}</td>
                  <td className="px-6 py-3 tabular-nums">
                    {fmtDuration(logs.filter((l) => l.projectId === p.id).reduce((s, l) => s + endOf(l, now) - l.start, 0))}
                  </td>
                </tr>
              )),
            ]
          })}
        </tbody>
      </table>
    </div>
  )
}

export function Clients() {
  const { logs } = useStore()
  const now = useNow()
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="flex items-center px-6 pt-4">
        <h1 className="text-2xl font-semibold">Clients</h1>
        <span className="ml-auto flex items-center gap-1.5 rounded-lg bg-[var(--tg-accent)] px-3 py-1.5 text-sm font-medium text-white">
          <Plus className="size-4" /> New client
        </span>
      </div>
      <table className="mt-4 w-full text-sm">
        <thead className="border-y text-xs text-muted-foreground">
          <tr>
            <th className="px-6 py-2.5 text-left font-medium">CLIENT</th>
            <th className="px-3 py-2.5 text-right font-medium">PROJECTS</th>
            <th className="px-3 py-2.5 text-right font-medium">UNINVOICED</th>
            <th className="px-3 py-2.5 text-right font-medium">FEE REMAINING</th>
            <th className="px-6 py-2.5 text-right font-medium">NEXT DRAFT</th>
          </tr>
        </thead>
        <tbody>
          {CLIENTS.map((c) => {
            const ps = PROJECTS.filter((p) => p.clientId === c.id)
            const uninvoiced = logs
              .filter((l) => l.billable && ps.some((p) => p.id === l.projectId && p.rate))
              .reduce((s, l) => s + ((endOf(l, now) - l.start) / 60) * (ps.find((p) => p.id === l.projectId)?.rate ?? 0), 0)
            const fee = ps.reduce((s, p) => s + (p.fixedFee ?? 0), 0)
            return (
              <tr key={c.id} className="border-b">
                <td className="px-6 py-3 font-medium">{c.name}</td>
                <td className="px-3 py-3 text-right">{ps.length}</td>
                <td className="px-3 py-3 text-right font-medium tabular-nums">${uninvoiced.toFixed(2)}</td>
                <td className="px-3 py-3 text-right tabular-nums">{fee ? `$${fee.toFixed(2)}` : "—"}</td>
                <td className="px-6 py-3 text-right text-muted-foreground">Not scheduled</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

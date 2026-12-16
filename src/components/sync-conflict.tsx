// Web and phone disagree about one log. Shown on both devices, so either one can settle it.
import { Laptop, Smartphone } from "lucide-react"
import { toast } from "sonner"

import { DAYS, amountOf, dayOf, endOf, fmtClock, fmtDuration, fmtUSD, type TimeLog } from "@/data"
import { actions, isLocked, useNow, useStore } from "@/store"
import { cn } from "@/lib/utils"

export function SyncConflictCard({ compact = false }: { compact?: boolean }) {
  const s = useStore()
  const now = Math.floor(useNow())
  const phone = s.held[0]
  const web = phone ? s.logs.find((l) => l.id === phone.id) : undefined
  if (!phone || !web) return null
  const day = dayOf(phone.start)
  const dayWord = DAYS[day].long
  const locked = isLocked(s, day)
  const side = (l: TimeLog) => ({ time: fmtDuration(endOf(l, now) - l.start), money: fmtUSD(amountOf(l, now)) })
  const w = side(web)
  const p = side(phone)

  return (
    <div role="alert" className={cn("rounded-lg border border-[var(--tg-warn-stroke)] bg-[var(--tg-warn-soft)] p-4 text-sm text-[var(--tg-ink)]", compact && "rounded-2xl")}>
      <p className="font-semibold">Phone and web disagree</p>
      <p className="text-xs text-[var(--tg-text-2)]">
        {dayWord}'s {fmtClock(phone.start)} timer
      </p>

      <dl className="mt-3 divide-y divide-[var(--tg-stroke)] overflow-hidden rounded-lg border border-[var(--tg-stroke)] bg-white text-sm">
        <div className="flex items-center gap-2 px-3 py-2">
          <Laptop className="size-4 shrink-0 text-[var(--tg-text-2)]" aria-hidden />
          <dt className="flex-1">
            <span className="font-semibold">Web</span> <span className="text-[var(--tg-text-2)]">stopped {fmtClock(web.end as number)}</span>
          </dt>
          <dd className="tabular-nums">{w.time}</dd>
        </div>
        <div className="flex items-center gap-2 px-3 py-2">
          <Smartphone className="size-4 shrink-0 text-[var(--tg-text-2)]" aria-hidden />
          <dt className="flex-1">
            <span className="font-semibold">Phone</span> <span className="text-[var(--tg-text-2)]">still running</span>
          </dt>
          <dd className="tabular-nums">{p.time}</dd>
        </div>
      </dl>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          onClick={() => {
            actions.resolveHeld(false)
            toast(`Kept web. ${w.time}, ${w.money}.`)
          }}
          className={cn("rounded-lg bg-[var(--tg-accent)] font-semibold text-white", compact ? "min-h-11" : "min-h-9")}
        >
          Keep web
        </button>
        <button
          onClick={() => {
            actions.resolveHeld(true)
            toast(`Kept phone. The timer is running again${locked ? `, and ${dayWord} is open again` : ""}.`)
          }}
          className={cn("rounded-lg border border-[var(--tg-stroke-2)] bg-white font-medium", compact ? "min-h-11" : "min-h-9")}
        >
          Keep phone
        </button>
      </div>
    </div>
  )
}

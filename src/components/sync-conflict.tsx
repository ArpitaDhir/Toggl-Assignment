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
    <div role="alert" className={cn("rounded-lg border border-[var(--tg-warn-stroke)] bg-[var(--tg-warn-soft)] text-sm text-[var(--tg-ink)]", compact ? "rounded-2xl p-4" : "p-4")}>
      <p className="font-semibold">Your phone and web disagree</p>
      <p className="mt-1 text-xs leading-relaxed text-[var(--tg-text-2)]">
        Your phone lost signal while {dayWord}'s {fmtClock(phone.start)} timer was running. You stopped that timer on web. The phone just came back online, and it still thinks the timer is running.
      </p>

      <div className="mt-3 overflow-hidden rounded-lg border border-[var(--tg-stroke)] bg-white text-xs">
        <div className="flex items-center gap-2 px-3 py-2">
          <Laptop className="size-3.5 shrink-0 text-[var(--tg-text-2)]" />
          <span className="flex-1">
            <span className="font-semibold">Web</span> · stopped at {fmtClock(web.end as number)}
          </span>
          <span className="tabular-nums">
            {w.time} · {w.money}
          </span>
        </div>
        <div className="flex items-center gap-2 border-t border-[var(--tg-stroke)] px-3 py-2">
          <Smartphone className="size-3.5 shrink-0 text-[var(--tg-text-2)]" />
          <span className="flex-1">
            <span className="font-semibold">Phone</span> · still running
          </span>
          <span className="tabular-nums">
            {p.time} · {p.money}
          </span>
        </div>
      </div>

      <p className="mt-2 text-xs text-[var(--tg-text-2)]">
        {locked ? `${dayWord} is locked, so web stays until you say otherwise.` : "Nothing changes until you pick."}
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          onClick={() => {
            actions.resolveHeld(false)
            toast(`Kept web. ${dayWord}'s timer stopped at ${fmtClock(web.end as number)}.`)
          }}
          className="rounded-lg bg-[var(--tg-accent)] px-3 py-1.5 text-xs font-semibold text-white"
        >
          Keep web, {w.time}
        </button>
        <button
          onClick={() => {
            actions.resolveHeld(true)
            toast(`Used the phone. The timer is running again${locked ? ` and ${dayWord} is reopened` : ""}.`)
          }}
          className="rounded-lg border border-[var(--tg-stroke-2)] bg-white px-3 py-1.5 text-xs font-medium"
        >
          Phone was right, still running
        </button>
      </div>
    </div>
  )
}

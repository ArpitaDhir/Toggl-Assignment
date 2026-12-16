import * as React from "react"
import { ArrowUpRight, ChevronUp, Clock, FlaskConical, RotateCcw } from "lucide-react"
import { toast } from "sonner"

import { DAYS, dayOf, fmtClock } from "@/data"
import { navigate } from "@/router"
import { actions, nowValue, useNow, useStore } from "@/store"
import { cn } from "@/lib/utils"

type Scenario = { title: string; what: string; how: string; cta: string; run: () => void }

function useScenarios(): Scenario[] {
  const { logs, locked } = useStore()
  const runaway = logs.find((l) => l.end === null && dayOf(l.start) === 1)
  const tuesdayLocked = locked.some((x) => x.day === 1)
  const Y = DAYS[1].long
  const now = Math.floor(useNow())
  const over24 = runaway ? Math.max(0, runaway.start + 24 * 60 + 5 - now) : 0
  const jump = over24 >= 60 ? `${Math.floor(over24 / 60)}h${over24 % 60 ? ` ${over24 % 60}m` : ""}` : `${over24}m`
  return [
    {
      title: "The brief, as it is",
      what: `Yesterday, ${Y}, as the brief describes it. Today runs on your real time.`,
      how: "Starts over. Your changes are cleared.",
      cta: "Reset",
      run: () => {
        actions.reset()
        toast("Back to the brief")
      },
    },
    {
      title: "The phone missed the fix",
      what: `The phone was offline all night and still has ${Y}'s timer running. It comes back online now and syncs.`,
      how: tuesdayLocked
        ? `${Y} is locked, so the review should keep your fix and ask.`
        : `${Y} isn't locked, so watch it create an all-night overlap. Try again after "${Y} looks right".`,
      cta: "Bring the phone online",
      run: () => {
        actions.phoneWasOffline(nowValue())
        toast("The phone came back online and synced")
      },
    },
    {
      title: "A countdown runs out",
      what: "Starts a 30 min countdown for KK, then moves the clock 30 min ahead.",
      how: "Web shows \"Time's up\" with Stop, and the phone gets a lock-screen alert. Toggl today goes into minus time with no alert.",
      cta: "Run it",
      run: () => {
        const now = Math.floor(nowValue())
        actions.startTimer({ description: "Call with KK", projectId: "kka", billable: true, limit: now + 30 }, now)
        actions.travel(31)
        toast("Countdown started, clock moved 30 min ahead")
      },
    },
    {
      title: "A timer runs past 24 hours",
      what: over24 > 0 ? `Moves the clock ${jump} ahead, so ${Y}'s forgotten timer passes 24 hours.` : `${Y}'s forgotten timer has already passed 24 hours in real time.`,
      how: runaway ? "Watch the alert under the timer and the day header." : `Needs ${Y}'s timer still running. Reset first.`,
      cta: over24 > 0 ? `Move ${jump} ahead` : "Show it",
      run: () => {
        if (over24 > 0) actions.travel(over24)
        toast(over24 > 0 ? `Clock moved ${jump} ahead` : "It's already over 24 hours")
      },
    },
  ]
}

// A bar under the prototype, outside the product: switch between web and mobile, and run test scenarios.
export function ProtoBar({ where }: { where: "web" | "mobile" | "both" }) {
  const now = useNow()
  const moved = useStore().anchor > 0
  const [open, setOpen] = React.useState(false)
  const scenarios = useScenarios()
  const other = where === "mobile" ? { to: "/", label: "Open the web prototype" } : where === "web" ? { to: "/phone", label: "Open the mobile prototype" } : null

  return (
    <div className="relative z-40 shrink-0 bg-[#1c1a1c] text-white">
      {open && (
        <div className="absolute right-3 bottom-full mb-2 w-[min(440px,calc(100vw-24px))] rounded-xl bg-white p-2 text-[#131213] shadow-2xl">
          <p className="px-2 pt-1 pb-2 text-[11px] font-semibold tracking-[0.32px] text-[#575456] uppercase">Test scenarios</p>
          {scenarios.map((s, i) => (
            <div key={s.title} className="flex items-start gap-3 rounded-lg px-2 py-2.5 hover:bg-[#f5f5f5]">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[#f6e5f3] text-[11px] font-semibold text-[#a84c9d]">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{s.title}</p>
                <p className="text-xs text-[#575456]">{s.what}</p>
                <p className="mt-0.5 text-xs text-[#575456]">{s.how}</p>
              </div>
              <button
                onClick={() => {
                  s.run()
                  setOpen(false)
                }}
                className="shrink-0 rounded-lg bg-[#a84c9d] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#632e5c]"
              >
                {s.cta}
              </button>
            </div>
          ))}
        </div>
      )}
      <div className={cn("flex items-center gap-3 px-4 py-2 text-xs", where === "mobile" && "flex-wrap justify-center")}>
        <span className="font-semibold">
          Toggl assignment · {where === "web" ? "Web" : where === "mobile" ? "Mobile" : "Web and mobile"} prototype
        </span>
        <span className="flex items-center gap-1.5 text-white/70">
          <Clock className="size-3.5" /> {moved ? "Prototype time" : "Now"} {DAYS[dayOf(now)].label}, {fmtClock(now)}{moved ? " (moved ahead)" : ""}
        </span>
        <div className={cn("flex items-center gap-2", where !== "mobile" && "ml-auto")}>
          <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1.5 font-medium hover:bg-white/20">
            <FlaskConical className="size-3.5" /> Test scenarios <ChevronUp className={cn("size-3.5 transition-transform", !open && "rotate-180")} />
          </button>
          <button onClick={() => actions.reset()} className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-white/80 hover:bg-white/10" aria-label="Reset to the brief">
            <RotateCcw className="size-3.5" /> Reset
          </button>
          {other && (
            <button onClick={() => navigate(other.to)} className="flex items-center gap-1.5 rounded-md bg-[#a84c9d] px-2.5 py-1.5 font-semibold hover:bg-[#632e5c]">
              {other.label} <ArrowUpRight className="size-3.5" />
            </button>
          )}
          {where === "both" && <span className="text-white/60">Mobile on the right</span>}
        </div>
      </div>
    </div>
  )
}

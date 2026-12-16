import * as React from "react"
import { ArrowUpRight, Clock, FlaskConical, RotateCcw, X } from "lucide-react"
import { toast } from "sonner"

import { DAYS, dayOf, fmtClock } from "@/data"
import { navigate } from "@/router"
import { actions, nowValue, useNow, useStore } from "@/store"
import { setUI, useUI } from "@/ui"
import { cn } from "@/lib/utils"

type Scenario = { title: string; what: string; how: string; cta: string; ready: boolean; run: () => void }

function useScenarios(): Scenario[] {
  const { logs, locked } = useStore()
  const Y = DAYS[1].long
  const now = Math.floor(useNow())
  const seedTimer = logs.find((l) => l.id === "l3")
  const runaway = seedTimer?.end === null ? seedTimer : undefined
  const yLocked = locked.some((x) => x.day === 1)
  const over24 = runaway ? Math.max(0, runaway.start + 24 * 60 + 5 - now) : 0
  const jump = over24 >= 60 ? `${Math.floor(over24 / 60)}h${over24 % 60 ? ` ${over24 % 60}m` : ""}` : `${over24}m`
  return [
    {
      title: "Quick taps with no project",
      what: "Adds three blank logs to today, 1m, 3m and 2m, like timers started by accident on the phone.",
      how: "Web flags them in the review. The phone groups them into one row of 6m, flagged. Open it to give each one a project, or combine them.",
      cta: "Add blank logs",
      ready: true,
      run: () => {
        actions.addBlankLogs(nowValue())
        toast("Three blank logs added to today")
      },
    },
    {
      title: "The phone was offline",
      what: `The phone lost signal at 4:30 PM ${Y} with the timer running. You fixed the timer on web. Now the phone reconnects, still thinking it runs.`,
      how: seedTimer?.end === null
        ? "Fix the forgotten timer on web first, so there's something to disagree about."
        : `Both devices show what each one has, and ask which is right.${yLocked ? ` ${Y} is locked, so web stays until you pick.` : ""}`,
      cta: "Reconnect the phone",
      ready: seedTimer?.end != null,
      run: () => {
        if (actions.phoneReconnects()) toast("The phone came back online")
      },
    },
    {
      title: "A countdown runs out",
      what: "Starts a 30 min countdown for KK, then moves the clock 30 min ahead.",
      how: "Web shows \"Time's up\" with Stop, and the phone gets a lock-screen alert. Toggl today goes into minus time with no alert.",
      cta: "Run it",
      ready: true,
      run: () => {
        const n = Math.floor(nowValue())
        actions.startTimer({ description: "Call with KK", projectId: "kka", billable: true, limit: n + 30 }, n)
        actions.travel(31)
        toast("Countdown started, clock moved 30 min ahead")
      },
    },
    {
      title: "A timer runs past 24 hours",
      what: !runaway ? `Moves the clock ahead until ${Y}'s forgotten timer passes 24 hours.` : over24 > 0 ? `Moves the clock ${jump} ahead, so ${Y}'s forgotten timer passes 24 hours.` : `${Y}'s forgotten timer has already passed 24 hours.`,
      how: runaway ? "Watch the alert under the timer and the day header." : `Needs ${Y}'s timer still running. Reset first.`,
      cta: !runaway ? "Move ahead" : over24 > 0 ? `Move ${jump} ahead` : "Show it",
      ready: !!runaway,
      run: () => {
        if (over24 > 0) actions.travel(over24)
        toast(over24 > 0 ? `Clock moved ${jump} ahead` : "It's already over 24 hours")
      },
    },
    {
      title: "Start over",
      what: `Back to the brief: ${Y} as it was, on your real clock.`,
      how: "Your changes are cleared on web and phone.",
      cta: "Reset",
      ready: true,
      run: () => {
        actions.reset()
        toast("Back to the brief")
      },
    },
  ]
}

// Outside the product: opens once the main flow is done, and from the bar any time.
function ScenariosModal() {
  const ui = useUI()
  const { locked } = useStore()
  const scenarios = useScenarios()
  const close = () => setUI({ scenarios: false })
  const done = locked.some((x) => x.day === 1)
  React.useEffect(() => {
    if (!ui.scenarios) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [ui.scenarios])
  if (!ui.scenarios) return null
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={close}>
      <div role="dialog" aria-modal="true" aria-labelledby="scenarios-title" onClick={(e) => e.stopPropagation()} className="w-[min(560px,100%)] rounded-2xl bg-white p-6 text-[#131213] shadow-2xl">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#f6e5f3] text-[#a84c9d]">
            <FlaskConical className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p id="scenarios-title" className="text-lg font-semibold">
              {done ? "Main flow done. Now try to break it." : "Test scenarios"}
            </p>
            <p className="text-sm text-[#575456]">
              {done ? "Yesterday is fixed and locked. These are the cases that usually undo a fix." : "The cases that usually undo a fix. Best tried after fixing yesterday."}
            </p>
          </div>
          <button onClick={close} aria-label="Close" className="grid size-8 place-items-center rounded-md text-[#575456] hover:bg-[#f5f5f5]">
            <X className="size-4" />
          </button>
        </div>
        <div className="mt-4 divide-y divide-[#e9e8e8]">
          {scenarios.map((s) => (
            <div key={s.title} className="flex items-start gap-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{s.title}</p>
                <p className="text-xs text-[#575456]">{s.what}</p>
                <p className="mt-1 text-xs text-[#575456]">{s.how}</p>
              </div>
              <button
                disabled={!s.ready}
                onClick={() => {
                  s.run()
                  close()
                }}
                className="shrink-0 rounded-lg bg-[#a84c9d] px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-white hover:bg-[#632e5c] disabled:bg-[#e9e8e8] disabled:text-[#b3b0b2]"
              >
                {s.cta}
              </button>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-[#575456]">Open these again from Test scenarios in the bar at the bottom.</p>
      </div>
    </div>
  )
}

// A bar under the prototype, outside the product: switch between web and mobile, and open the test scenarios.
export function ProtoBar({ where }: { where: "web" | "mobile" | "both" }) {
  const now = useNow()
  const moved = useStore().anchor > 0
  const other = where === "mobile" ? { to: "/", label: "Open the web prototype" } : where === "web" ? { to: "/phone", label: "Open the mobile prototype" } : null

  return (
    <div className="relative z-40 shrink-0 bg-[#1c1a1c] text-white">
      <ScenariosModal />
      <div className={cn("flex items-center gap-3 px-4 py-2 text-xs", where === "mobile" && "flex-wrap justify-center")}>
        <span className="font-semibold">
          Toggl assignment · {where === "web" ? "Web" : where === "mobile" ? "Mobile" : "Web and mobile"} prototype
        </span>
        <span className="flex items-center gap-1.5 text-white/70">
          <Clock className="size-3.5" /> {moved ? "Prototype time" : "Now"} {DAYS[dayOf(now)].label}, {fmtClock(now)}
          {moved ? " (moved ahead)" : ""}
        </span>
        <div className={cn("flex items-center gap-2", where !== "mobile" && "ml-auto")}>
          <button onClick={() => setUI({ scenarios: true })} className="flex items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1.5 font-medium hover:bg-white/20">
            <FlaskConical className="size-3.5" /> Test scenarios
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

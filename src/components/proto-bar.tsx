import * as React from "react"
import { ArrowUpRight, Clock, FlaskConical, Lock, RotateCcw, X } from "lucide-react"
import { toast } from "sonner"

import { DAYS, dayOf, earnedOnDay, fmtClock, fmtDuration, fmtUSD, loggedOnDay } from "@/data"
import { navigate } from "@/router"
import { actions, getState, nowValue, useNow, useStore } from "@/store"
import { setUI, useUI } from "@/ui"
import { cn } from "@/lib/utils"

type Scenario = { title: string; what: string; how: string; cta: string; ready: boolean; run: () => void }

function useScenarios(where: "web" | "mobile" | "both"): Scenario[] {
  const { logs, locked } = useStore()
  const Y = DAYS[1].long
  const now = Math.floor(useNow())
  const seedTimer = logs.find((l) => l.id === "l3")
  const runaway = seedTimer?.end === null ? seedTimer : undefined
  const yLocked = locked.some((x) => x.day === 1)
  const over24 = runaway ? Math.max(0, runaway.start + 24 * 60 + 5 - now) : 0
  const lockPhone = () => setUI({ phoneLocked: true })
  const jump = over24 >= 60 ? `${Math.floor(over24 / 60)}h${over24 % 60 ? ` ${over24 % 60}m` : ""}` : `${over24}m`
  const COUNTDOWN: Scenario = where === "mobile" ? {
      title: "A countdown runs out",
      what: "Starts a 30 second countdown on the phone, then locks it. The clock doesn't move.",
      how: "At zero the lock screen shows \"Time's up\" with Stop. Toggl today keeps counting into minus time, silently.",
      cta: "Start and lock",
      ready: true,
      run: () => {
        const n = nowValue()
        actions.startTimer({ description: "Call with KK", projectId: "kka", billable: true, limit: n + 0.5 }, n, "phone")
        lockPhone()
      },
    } : {
      title: "A countdown runs out",
      what: "Starts a countdown for KK that ends in 30 seconds. The clock doesn't move, you just wait.",
      how: "At zero, web shows \"Time's up\" with Stop, and the phone gets a push. Toggl today goes into minus time with no alert.",
      cta: "Start it",
      ready: true,
      run: () => {
        const n = nowValue()
        actions.startTimer({ description: "Call with KK", projectId: "kka", billable: true, limit: n + 0.5 }, n)
        toast("Countdown started. 30 seconds.")
      },
    }
  const mobileFirst: Scenario[] = [
    {
      title: "Lock the phone",
      what: "Locks the screen, like putting the phone in your pocket. Alerts from Toggl arrive as push notifications.",
      how: "Tap Open Toggl, or the side button, to unlock.",
      cta: "Lock",
      ready: true,
      run: lockPhone,
    },
    {
      title: "Web fixes yesterday while you're away",
      what: `Accepts every fix on web and locks ${Y}, then locks the phone.`,
      how: "The phone gets a push saying what changed. Open it and the day matches web.",
      cta: "Fix on web",
      ready: !yLocked,
      run: () => {
        const n = Math.floor(nowValue())
        actions.acceptAll(1, n)
        lockPhone()
        setTimeout(() => {
          const st = getState()
          const r = { logged: loggedOnDay(st.logs, 1, n), earned: earnedOnDay(st.logs, 1, n) }
          actions.lockDay(1, `Yesterday fixed on web. ${fmtDuration(r.logged)} for KK, ${fmtUSD(r.earned)}.`)
        }, 600)
      },
    },
  ]
  const list: Scenario[] = [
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
    COUNTDOWN,
    {
      title: "A timer runs past 24 hours",
      what: !runaway ? `Moves the clock ahead until ${Y}'s forgotten timer passes 24 hours.` : over24 > 0 ? `Moves the clock ${jump} ahead, so ${Y}'s forgotten timer passes 24 hours.` : `${Y}'s forgotten timer has already passed 24 hours.`,
      how: !runaway ? `Needs ${Y}'s timer still running. Reset first.` : where === "mobile" ? "Locks the phone. The lock screen gets a push with Review it." : "Watch the alert under the timer, the day header, and the phone's push.",
      cta: !runaway ? "Move ahead" : over24 > 0 ? `Move ${jump} ahead` : "Show it",
      ready: !!runaway,
      run: () => {
        if (where === "mobile") lockPhone()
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
        setUI({ phoneLocked: false })
        toast("Back to the brief")
      },
    },
  ]
  return where === "mobile" ? [...mobileFirst, ...list] : list
}

// Outside the product: opens once the main flow is done, and from the bar any time.
function ScenariosModal({ where }: { where: "web" | "mobile" | "both" }) {
  const ui = useUI()
  const { locked } = useStore()
  const scenarios = useScenarios(where)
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
      <ScenariosModal where={where} />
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
          {where === "mobile" && (
            <button onClick={() => setUI({ phoneLocked: true })} className="flex items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1.5 font-medium hover:bg-white/20">
              <Lock className="size-3.5" /> Lock phone
            </button>
          )}
          <button
            onClick={() => {
              actions.reset()
              setUI({ phoneLocked: false })
            }}
            className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-white/80 hover:bg-white/10" aria-label="Reset to the brief">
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

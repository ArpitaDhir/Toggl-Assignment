import { ArrowUpRight, Clock, Eye, FlaskConical, Lock, RotateCcw, X } from "lucide-react"

import { DAYS, at, dayOf, earnedOnDay, fmtClock, fmtDuration, fmtUSD, loggedOnDay } from "@/data"
import { useDialogFocus } from "@/lib/use-dialog-focus"
import { navigate } from "@/router"
import { actions, getState, isLocked, nowValue, useNow, useStore } from "@/store"
import { setUI, useUI } from "@/ui"
import { cn } from "@/lib/utils"

type Where = "web" | "mobile" | "both"

// Each test recreates something that happens in real life. It says what it does, and where to look after.
type Test = {
  title: string // the real-life situation
  does: string // what pressing the button changes
  look: string // where to look, and what you should see
  cta: string
  needs?: string // why it can't run yet, and what to do first
  run: () => void
}

function useTests(where: Where): Test[] {
  const s = useStore()
  const Y = DAYS[1].long
  const now = Math.floor(useNow())
  const seedTimer = s.logs.find((l) => l.id === "l3")
  const runaway = seedTimer?.end === null ? seedTimer : undefined
  const yLocked = isLocked(s, 1)
  const looksRight = `"${Y} looks right"`
  const over24 = runaway ? Math.max(0, runaway.start + 24 * 60 + 5 - now) : 0
  const jump = over24 >= 60 ? `${Math.floor(over24 / 60)}h${over24 % 60 ? ` ${over24 % 60}m` : ""}` : `${over24}m`
  const lock = () => setUI({ phoneLocked: true })
  const phone = where === "mobile"

  const quickTaps: Test = {
    title: "You tap the timer by accident",
    does: "Adds three quick logs to today, 1, 3 and 2 minutes long, with no project.",
    look: phone
      ? "Today has one row of 6m, flagged \"No project\". Tap it to give each log its own project, or combine them."
      : "The side pane flags them under Today. On the phone they share one flagged row of 6m.",
    cta: "Add 3 quick logs",
    run: () => actions.addBlankLogs(nowValue()),
  }
  const editLocked: Test = {
    title: "You add time to a day you locked",
    does: `Adds a 1h log to ${Y} at 1:30 PM, on top of time that's already logged.`,
    look: `${Y} opens again by itself, and the side pane flags the overlap. A lock never hides a new problem.`,
    cta: "Add the log",
    needs: yLocked ? undefined : `Lock ${Y} first, with ${looksRight} in the side pane.`,
    run: () => {
      actions.addLog({ description: "", projectId: "kka", start: at(1, 13, 30), end: at(1, 14, 30), billable: true, device: "laptop" })
    },
  }
  const offline: Test = {
    title: "Your phone was offline overnight",
    does: `Brings the phone back online. It lost signal at 4:30 PM ${Y} and still thinks that timer is running.`,
    look: "A card on web and on the phone shows both versions side by side. Nothing changes until you pick Keep web or Phone was right.",
    cta: "Bring the phone online",
    needs: seedTimer?.end === null ? `Stop ${Y}'s forgotten timer first, so web and phone have something to disagree about.` : undefined,
    run: () => {
      actions.phoneReconnects()
    },
  }
  const countdown: Test = phone
    ? {
        title: "A countdown runs out while the phone is locked",
        does: "Starts a 30 second countdown on the phone, then locks it. The clock doesn't jump, just wait.",
        look: "At zero the lock screen shows \"Time's up\" with Stop. Toggl today keeps counting into minus time, silently.",
        cta: "Start and lock",
        run: () => {
          const n = nowValue()
          actions.startTimer({ description: "Call with KK", projectId: "kka", billable: true, limit: n + 0.5 }, n, "phone")
          lock()
        },
      }
    : {
        title: "A countdown runs out",
        does: "Starts a 30 second countdown for KK. The clock doesn't jump, just wait.",
        look: "At zero, \"Time's up\" appears under the timer with Stop. The phone gets a push. Toggl today goes into minus time with no alert.",
        cta: "Start a 30s countdown",
        run: () => {
          const n = nowValue()
          actions.startTimer({ description: "Call with KK", projectId: "kka", billable: true, limit: n + 0.5 }, n)
        },
      }
  const longRun: Test = {
    title: "A timer runs for more than a day",
    does: over24 > 0 ? `Moves the clock ${jump} ahead, so ${Y}'s forgotten timer passes 24 hours.` : `${Y}'s forgotten timer is already past 24 hours.`,
    look: phone ? "The phone locks. A push says the timer passed 24 hours, with Review it." : "A red alert under the timer, a warning in the day header, and a push on the phone.",
    cta: phone ? "Lock and move ahead" : over24 > 0 ? `Move ${jump} ahead` : "Show me",
    needs: runaway ? undefined : `Needs ${Y}'s forgotten timer still running. Start over first.`,
    run: () => {
      if (phone) lock()
      if (over24 > 0) actions.travel(over24)
    },
  }
  const pocket: Test = {
    title: "You put the phone in your pocket",
    does: "Locks the phone.",
    look: "The lock screen. Every alert from Toggl lands here as a push. Tap Open Toggl, or the side button, to unlock.",
    cta: "Lock the phone",
    run: lock,
  }
  const webFix: Test = {
    title: "You fix yesterday on your laptop",
    does: `Accepts every fix on web and locks ${Y}, while the phone is locked.`,
    look: "A push says what changed on web. Open Toggl, and the day matches web to the minute.",
    cta: "Fix it on web",
    needs: yLocked ? `${Y} is already fixed. Start over to try this.` : undefined,
    run: () => {
      const n = Math.floor(nowValue())
      actions.acceptAll(1, n)
      lock()
      setTimeout(() => {
        const st = getState()
        actions.lockDay(1, `Yesterday fixed on web. ${fmtDuration(loggedOnDay(st.logs, 1, n))} for KK, ${fmtUSD(earnedOnDay(st.logs, 1, n))}.`)
      }, 600)
    },
  }
  const startOver: Test = {
    title: "Start over",
    does: `Puts everything back as the brief describes it. ${Y} is messy again, on your real clock.`,
    look: phone ? "Yesterday shows 3 to review again." : "The banner \"Yesterday needs a look\" and 3 problems in the side pane.",
    cta: "Start over",
    run: () => {
      actions.reset()
      setUI({ phoneLocked: false })
    },
  }

  return phone ? [pocket, webFix, countdown, longRun, quickTaps, offline, startOver] : [quickTaps, editLocked, offline, countdown, longRun, startOver]
}

// Outside the product: opens once the main flow is done, and from the bar any time.
function TestsModal({ where }: { where: Where }) {
  const ui = useUI()
  const s = useStore()
  const tests = useTests(where)
  const close = () => setUI({ scenarios: false })
  const ref = useDialogFocus<HTMLDivElement>(ui.scenarios, close)
  if (!ui.scenarios) return null
  const done = isLocked(s, 1)
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={close}>
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tests-title"
        aria-describedby="tests-intro"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[calc(100svh-2rem)] w-[min(600px,100%)] flex-col rounded-2xl bg-white text-[var(--tg-ink)] shadow-2xl outline-none"
      >
        <div className="flex items-start gap-3 border-b border-[var(--tg-stroke)] p-6 pb-4">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--tg-accent-soft)] text-[var(--tg-accent-ink)]">
            <FlaskConical className="size-4" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="tests-title" className="text-lg font-semibold">
              {done ? "Yesterday is fixed. Now try to break it." : "Try what can go wrong"}
            </h2>
            <p id="tests-intro" className="text-sm text-[var(--tg-text-2)]">
              Each test recreates a real moment that usually undoes a fix. Run one, then look where it says. These tests are part of the prototype, not of Toggl.
            </p>
          </div>
          <button onClick={close} aria-label="Close tests" className="grid size-9 place-items-center rounded-md text-[var(--tg-text-2)] hover:bg-[var(--tg-bg-2)]">
            <X className="size-4" />
          </button>
        </div>

        <ol className="min-h-0 flex-1 divide-y divide-[var(--tg-stroke)] overflow-y-auto px-6">
          {tests.map((t, i) => (
            <li key={t.title} className="grid grid-cols-[1.5rem_1fr_auto] items-start gap-x-3 py-4">
              <span className="mt-0.5 grid size-6 place-items-center rounded-full bg-[var(--tg-bg-2)] text-xs font-semibold text-[var(--tg-text-2)] tabular-nums" aria-hidden>
                {i + 1}
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold">{t.title}</h3>
                <p className="mt-0.5 text-sm text-[var(--tg-text-2)]">{t.does}</p>
                <p className="mt-2 flex gap-1.5 text-sm">
                  <Eye className="mt-0.5 size-4 shrink-0 text-[var(--tg-accent)]" aria-hidden />
                  <span>
                    <span className="sr-only">What to look for. </span>
                    {t.look}
                  </span>
                </p>
                {t.needs && <p className="mt-2 rounded-md bg-[var(--tg-warn-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--tg-warn-fg)]">{t.needs}</p>}
              </div>
              <button
                disabled={!!t.needs}
                onClick={() => {
                  t.run()
                  setUI({ scenarios: false, hint: t.look })
                }}
                className="min-h-10 rounded-lg bg-[var(--tg-accent)] px-3.5 text-sm font-semibold whitespace-nowrap text-white hover:bg-[var(--tg-accent-120)] disabled:bg-[var(--tg-bg-2)] disabled:text-[var(--tg-text-2)]"
              >
                {t.cta}
              </button>
            </li>
          ))}
        </ol>
        <p className="border-t border-[var(--tg-stroke)] px-6 py-3 text-xs text-[var(--tg-text-2)]">
          After a test, the bar at the bottom says where to look. Open the tests again from Test scenarios.
        </p>
      </div>
    </div>
  )
}

// A bar under the prototype, outside the product: switch between web and mobile, and open the tests.
export function ProtoBar({ where }: { where: Where }) {
  const now = useNow()
  const ui = useUI()
  const moved = useStore().anchor > 0
  const other = where === "mobile" ? { to: "/", label: "Open the web prototype" } : where === "web" ? { to: "/phone", label: "Open the mobile prototype" } : null

  return (
    <section aria-label="Prototype controls" className="relative z-40 shrink-0 bg-[var(--tg-proto-bar)] text-white">
      <TestsModal where={where} />
      {ui.hint && (
        <div role="status" className="flex items-start gap-2 border-b border-white/10 bg-[var(--tg-accent-120)] px-4 py-2 text-sm">
          <Eye className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p className="min-w-0 flex-1">
            <span className="mr-2 rounded bg-white/15 px-1.5 py-0.5 text-xs font-semibold tracking-[0.32px] uppercase">Look for</span>
            {ui.hint}
          </p>
          <button onClick={() => setUI({ hint: null })} aria-label="Dismiss the hint" className="grid size-7 shrink-0 place-items-center rounded-md hover:bg-white/15">
            <X className="size-4" />
          </button>
        </div>
      )}
      <div className={cn("flex items-center gap-3 px-4 py-2 text-xs", where === "mobile" && "flex-wrap justify-center")}>
        <span className="font-semibold">
          Toggl assignment · {where === "web" ? "Web" : where === "mobile" ? "Mobile" : "Web and mobile"} prototype
        </span>
        <span className="flex items-center gap-1.5 text-white/75">
          <Clock className="size-3.5" aria-hidden /> {moved ? "Prototype time" : "Now"} {DAYS[dayOf(now)].label}, {fmtClock(now)}
          {moved ? " (moved ahead)" : ""}
        </span>
        <div className={cn("flex items-center gap-2", where !== "mobile" && "ml-auto")}>
          <button onClick={() => setUI({ scenarios: true })} className="flex min-h-8 items-center gap-1.5 rounded-md bg-white/10 px-2.5 font-medium hover:bg-white/20">
            <FlaskConical className="size-3.5" aria-hidden /> Test scenarios
          </button>
          {where === "mobile" && (
            <button onClick={() => setUI({ phoneLocked: true })} className="flex min-h-8 items-center gap-1.5 rounded-md bg-white/10 px-2.5 font-medium hover:bg-white/20">
              <Lock className="size-3.5" aria-hidden /> Lock phone
            </button>
          )}
          <button
            onClick={() => {
              actions.reset()
              setUI({ phoneLocked: false, hint: null })
            }}
            className="flex min-h-8 items-center gap-1.5 rounded-md px-2 text-white/85 hover:bg-white/10"
          >
            <RotateCcw className="size-3.5" aria-hidden /> Start over
          </button>
          {other && (
            <button onClick={() => navigate(other.to)} className="flex min-h-8 items-center gap-1.5 rounded-md bg-[var(--tg-accent)] px-2.5 font-semibold hover:bg-[var(--tg-accent-120)]">
              {other.label} <ArrowUpRight className="size-3.5" aria-hidden />
            </button>
          )}
          {where === "both" && <span className="text-white/75">Mobile on the right</span>}
        </div>
      </div>
    </section>
  )
}

import { ChevronsRight, Clock, FlaskConical, Laptop, Lock, Play, RotateCcw, Smartphone, X } from "lucide-react"

import { DAY, DAYS, dayOf, fmtClock } from "@/data"
import { runLevel } from "@/components/run-alert"
import { useDialogFocus } from "@/lib/use-dialog-focus"
import { navigate } from "@/router"
import { actions, nowValue, useNow, useStore } from "@/store"
import { focusOn, setUI, useUI } from "@/ui"
import { cn } from "@/lib/utils"

type Where = "web" | "mobile" | "both"

// One list for web, mobile and side by side. Each test sets up its own data, so it shows the same thing every time.
type Test = { title: string; line: string; on: ("web" | "phone")[]; run: (where: Where) => void }

const TESTS: Test[] = [
  {
    title: "Accidental taps",
    line: "3 tiny logs, no project",
    on: ["web", "phone"],
    run: () => {
      const made = actions.addBlankLogs(nowValue())
      // Put them where you're looking: open the pane and scroll the calendar to them
      setUI({ paneOpen: true })
      if (made.length) focusOn(`short:${made[0].id}`, made[0].start, made[made.length - 1].end as number)
    },
  },
  {
    title: "Phone was offline",
    line: "Yesterday is confirmed, then the phone comes back with an old timer",
    on: ["web", "phone"],
    run: () => {
      actions.testOffline()
      setUI({ paneOpen: true })
    },
  },
  { title: "Countdown runs out", line: "30 seconds, then an alert", on: ["web", "phone"], run: (w) => actions.testCountdown(w === "mobile" ? "phone" : "laptop") },
  {
    title: "Timer check-ins",
    line: "Step a forgotten timer from gentle to red",
    on: ["web"],
    run: () => {
      actions.testCheckIns()
      setUI({ paneOpen: false, ladder: true })
    },
  },
  {
    title: "Timer passes 24 hours",
    line: "Jumps the clock ahead",
    on: ["web", "phone"],
    run: (w) => {
      actions.testLongRun()
      if (w === "mobile") actions.lockPhone(true)
    },
  },
  { title: "Push to a locked phone", line: "Locks the phone, then web fixes yesterday", on: ["phone"], run: () => actions.testWebFix() },
]

// A test that shows on one device only, opened from the other, switches to side by side
const viewFor = (t: Test, where: Where): string | null => {
  const phoneOnly = t.on.includes("phone") && !t.on.includes("web")
  const webOnly = t.on.includes("web") && !t.on.includes("phone")
  if (phoneOnly && where === "web") return "/both"
  if (webOnly && where === "mobile") return "/both"
  return null
}

function TestsModal({ where }: { where: Where }) {
  const ui = useUI()
  const close = () => setUI({ scenarios: false })
  const ref = useDialogFocus<HTMLDivElement>(ui.scenarios, close)
  if (!ui.scenarios) return null
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={close}>
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tests-title"
        onClick={(e) => e.stopPropagation()}
        className="w-[min(440px,100%)] rounded-2xl bg-white p-2 text-[var(--tg-ink)] shadow-2xl outline-none"
      >
        <div className="flex items-center gap-2 px-3 pt-2">
          <FlaskConical className="size-4 text-[var(--tg-accent)]" aria-hidden />
          <h2 id="tests-title" className="flex-1 font-semibold">
            Test scenarios
          </h2>
          <button onClick={close} aria-label="Close" className="grid size-9 place-items-center rounded-md text-[var(--tg-text-2)] hover:bg-[var(--tg-bg-2)]">
            <X className="size-4" />
          </button>
        </div>
        <p className="px-3 pb-2 text-xs text-[var(--tg-text-2)]">Each one sets up its own data.</p>

        <ul>
          {TESTS.map((t) => (
            <li key={t.title}>
              <button
                onClick={() => {
                  const go = viewFor(t, where)
                  if (go) navigate(go)
                  setUI({ ladder: false })
                  t.run(where)
                  close()
                }}
                className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-[var(--tg-bg-2)]"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{t.title}</span>
                  <span className="block text-sm text-[var(--tg-text-2)]">{t.line}</span>
                </span>
                <span className="flex gap-1 text-[var(--tg-text-2)]" aria-label={`Shows on ${t.on.join(" and ")}`}>
                  {t.on.includes("web") && <Laptop className="size-4" aria-hidden />}
                  {t.on.includes("phone") && <Smartphone className="size-4" aria-hidden />}
                </span>
                <span className="grid size-9 place-items-center rounded-full bg-[var(--tg-accent-soft)] text-[var(--tg-accent-ink)] group-hover:bg-[var(--tg-accent)] group-hover:text-white">
                  <Play className="size-4 fill-current" aria-hidden />
                </span>
              </button>
            </li>
          ))}
        </ul>

        <div className="mt-1 border-t border-[var(--tg-stroke)] p-1 pt-2">
          <button
            onClick={() => {
              actions.reset()
              setUI({ scenarios: false, paneOpen: false })
            }}
            className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg text-sm font-medium text-[var(--tg-text-2)] hover:bg-[var(--tg-bg-2)]"
          >
            <RotateCcw className="size-4" aria-hidden /> Start over from the brief
          </button>
        </div>
      </div>
    </div>
  )
}

// Timer check-ins test: where the next level starts for the running timer, or null at the top
function nextCheckIn(s: ReturnType<typeof useStore>, now: number) {
  const log = s.logs.find((l) => l.end === null && l.limit == null)
  if (!log) return null
  const { level } = runLevel(log, s.planned, now)
  const lateAt = Math.floor(now / DAY) * DAY + 23 * 60 + 1
  if (level < 2 && lateAt < log.start + 12 * 60) return { to: lateAt, label: "11 PM" }
  if (level < 3) return { to: log.start + 12 * 60 + 1, label: "12 hours" }
  if (level < 4) return { to: log.start + 24 * 60 + 1, label: "24 hours" }
  return null
}

const VIEWS: { to: string; label: string; where: Where }[] = [
  { to: "/", label: "Web", where: "web" },
  { to: "/phone", label: "Mobile", where: "mobile" },
  { to: "/both", label: "Side by side", where: "both" },
]

// A bar under the prototype, outside the product: switch views, run tests, start over.
export function ProtoBar({ where }: { where: Where }) {
  const now = useNow()
  const s = useStore()
  const moved = s.anchor > 0
  const ui = useUI()
  const next = nextCheckIn(s, Math.floor(now))

  return (
    <section aria-label="Prototype controls" className="relative z-40 shrink-0 bg-[var(--tg-proto-bar)] text-white">
      <TestsModal where={where} />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2 text-xs">
        <span className="font-semibold">Toggl assignment</span>
        <div role="tablist" aria-label="View" className="flex rounded-lg bg-white/10 p-0.5">
          {VIEWS.map((v) => (
            <button
              key={v.to}
              role="tab"
              aria-selected={where === v.where}
              onClick={() => where !== v.where && navigate(v.to)}
              className={cn("min-h-7 rounded-md px-2.5 font-medium", where === v.where ? "bg-white text-[var(--tg-ink)]" : "text-white/85 hover:bg-white/10")}
            >
              {v.label}
            </button>
          ))}
        </div>
        <span className="flex items-center gap-1.5 text-white/75">
          <Clock className="size-3.5" aria-hidden /> {DAYS[dayOf(now)].label}, {fmtClock(now)}
          {moved ? " (moved ahead)" : ""}
        </span>
        <div className="ml-auto flex items-center gap-2">
          {where !== "web" && (
            <button onClick={() => actions.lockPhone(!s.phoneLocked)} className="flex min-h-8 items-center gap-1.5 rounded-md bg-white/10 px-2.5 font-medium hover:bg-white/20">
              <Lock className="size-3.5" aria-hidden /> {s.phoneLocked ? "Unlock phone" : "Lock phone"}
            </button>
          )}
          {ui.ladder && next && (
            <button
              onClick={() => actions.travel(Math.max(0, next.to - nowValue()))}
              className="flex min-h-8 items-center gap-1.5 rounded-md bg-white px-2.5 font-semibold text-[var(--tg-ink)] hover:bg-white/90"
            >
              <ChevronsRight className="size-3.5" aria-hidden /> Next check-in, {next.label}
            </button>
          )}
          <button onClick={() => setUI({ scenarios: true })} className="flex min-h-8 items-center gap-1.5 rounded-md bg-[var(--tg-accent)] px-2.5 font-semibold hover:bg-[var(--tg-accent-120)]">
            <FlaskConical className="size-3.5" aria-hidden /> Test scenarios
          </button>
          <button
            onClick={() => {
              actions.reset()
              setUI({ paneOpen: false, ladder: false })
            }}
            className="flex min-h-8 items-center gap-1.5 rounded-md px-2 text-white/85 hover:bg-white/10"
          >
            <RotateCcw className="size-3.5" aria-hidden /> Start over
          </button>
        </div>
      </div>
    </section>
  )
}

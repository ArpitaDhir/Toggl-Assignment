import * as React from "react"
import { Toaster } from "sonner"

import { ProtoBar } from "@/components/proto-bar"
import { DayBanner, SidePane } from "@/components/review-pane"
import { Sidebar } from "@/components/sidebar"
import { TimerBar } from "@/components/timer-bar"
import { Toolbar, WeekCalendar, type ViewMode } from "@/components/week-calendar"
import { PhoneApp, PhoneFrame } from "@/phone/phone-app"
import { navigate, usePath } from "@/router"
import { setUI, useUI } from "@/ui"
import { useServerAlerts } from "@/server-alerts"
import { ListView } from "@/views/list-view"
import { Clients, Projects } from "@/views/projects-clients"
import { Reports } from "@/views/reports"

function TimerPage() {
  const [mode, setMode] = React.useState<ViewMode>("calendar")
  const [range, setRange] = React.useState<"Day" | "3 Days" | "Week">("3 Days")
  return (
    <div className="flex min-h-0 flex-1">
      <div className="@container flex min-w-0 flex-1 flex-col">
        <TimerBar />
        <Toolbar mode={mode} setMode={setMode} range={range} setRange={setRange} />
        <DayBanner />
        {mode === "calendar" ? <WeekCalendar range={range} /> : <ListView />}
      </div>
      <SidePane />
    </div>
  )
}

function Web() {
  const path = usePath()
  const ref = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setUI({ webWidth: Math.round(e.contentRect.width) }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={ref} className="relative flex min-h-0 min-w-0 flex-1 bg-background text-foreground">
      <NarrowNotice />
      <Sidebar />
      <main className="flex min-w-0 flex-1 flex-col">
        <h1 className="sr-only">Toggl Track, web prototype</h1>
        {path === "/reports" ? <Reports /> : path === "/projects" ? <Projects /> : path === "/clients" ? <Clients /> : <TimerPage />}
      </main>
    </div>
  )
}

const embedded = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("embed")

// Toggl web is built for a laptop. On a phone-sized screen, point to the mobile prototype.
function NarrowNotice() {
  const ui = useUI()
  const [dismissed, setDismissed] = React.useState(false)
  if (dismissed || ui.webWidth >= 760) return null
  return (
    <div className="absolute inset-0 z-50 grid place-items-center bg-white/95 p-6 text-center">
      <div className="max-w-xs">
        <p className="text-lg font-semibold">This is the web prototype</p>
        <p className="mt-1 text-sm text-[var(--tg-text-2)]">It's made for a laptop screen. On a phone, the mobile prototype shows the same day.</p>
        <button onClick={() => navigate("/phone")} className="mt-4 min-h-11 w-full rounded-lg bg-[var(--tg-accent)] px-4 font-semibold text-white">
          Open the mobile prototype
        </button>
        <button onClick={() => setDismissed(true)} className="mt-2 min-h-11 w-full rounded-lg text-sm text-[var(--tg-text-2)]">
          Show web anyway
        </button>
      </div>
    </div>
  )
}

// One window plays the server. Inside /both, the parent does, so the phone frame doesn't double up.
function ServerAlerts() {
  useServerAlerts()
  return null
}

export function App() {
  const path = usePath()

  React.useEffect(() => {
    document.title = path === "/phone" ? "Toggl assignment (Mobile)" : path === "/both" ? "Toggl assignment (Web and Mobile)" : "Toggl assignment (Web)"
  }, [path])

  if (path === "/phone") {
    return (
      <div className="flex h-svh flex-col">
        <div className="min-h-0 flex-1 overflow-hidden">
          <PhoneFrame>
            <PhoneApp />
          </PhoneFrame>
        </div>
        {!embedded && <ProtoBar where="mobile" />}
        {!embedded && <ServerAlerts />}
        <Toaster theme="light" position="bottom-center" offset={128} />
      </div>
    )
  }

  if (path === "/both") {
    // Each view sits in its own device, so it's clear which screen you're looking at
    return (
      <div className="flex h-svh flex-col bg-[#e7e5e6]">
        <div className="flex min-h-0 flex-1 gap-4 p-4 pr-2">
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-xl bg-background shadow-xl ring-1 ring-black/10">
            <div className="flex h-9 shrink-0 items-center gap-3 border-b bg-[var(--tg-bg-2)] px-3" aria-hidden>
              <span className="flex gap-1.5">
                <span className="size-3 rounded-full bg-[#e0605a]" />
                <span className="size-3 rounded-full bg-[#e3b341]" />
                <span className="size-3 rounded-full bg-[#5fbf55]" />
              </span>
              <span className="mx-auto rounded-md bg-white px-12 py-0.5 text-xs text-[var(--tg-text-2)]">Toggl Track on the web</span>
            </div>
            <div className="flex min-h-0 flex-1 [zoom:0.86]">
              <Web />
            </div>
          </div>
          <iframe src="/phone?embed=1&frame=1" title="Mobile prototype" className="h-full w-[420px] shrink-0 bg-transparent" />
        </div>
        <ProtoBar where="both" />
        <ServerAlerts />
        <Toaster theme="light" position="bottom-center" />
      </div>
    )
  }

  return (
    <div className="flex h-svh flex-col">
      <Web />
      <ProtoBar where="web" />
      <ServerAlerts />
      <Toaster theme="light" position="bottom-center" />
    </div>
  )
}

export default App

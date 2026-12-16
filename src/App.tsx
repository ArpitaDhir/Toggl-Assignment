import * as React from "react"
import { Toaster } from "sonner"

import { ProtoBar } from "@/components/proto-bar"
import { DayBanner, SidePane } from "@/components/review-pane"
import { Sidebar } from "@/components/sidebar"
import { TimerBar } from "@/components/timer-bar"
import { Toolbar, WeekCalendar, type ViewMode } from "@/components/week-calendar"
import { PhoneApp, PhoneFrame } from "@/phone/phone-app"
import { usePath } from "@/router"
import { useServerAlerts } from "@/server-alerts"
import { ListView } from "@/views/list-view"
import { Clients, Projects } from "@/views/projects-clients"
import { Reports } from "@/views/reports"

function TimerPage() {
  const [mode, setMode] = React.useState<ViewMode>("calendar")
  const [range, setRange] = React.useState<"Day" | "3 Days" | "Week">("3 Days")
  return (
    <div className="flex min-h-0 flex-1">
      <div className="flex min-w-0 flex-1 flex-col">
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
  return (
    <div className="flex min-h-0 min-w-0 flex-1 bg-background text-foreground">
      <Sidebar />
      <main className="flex min-w-0 flex-1 flex-col">
        {path === "/reports" ? <Reports /> : path === "/projects" ? <Projects /> : path === "/clients" ? <Clients /> : <TimerPage />}
      </main>
    </div>
  )
}

const embedded = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("embed")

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
        <Toaster theme="light" position="top-center" />
      </div>
    )
  }

  if (path === "/both") {
    return (
      <div className="flex h-svh flex-col">
        <div className="flex min-h-0 flex-1">
          <Web />
          <iframe src="/phone?embed=1" title="Mobile prototype" className="h-full w-[430px] shrink-0 border-l bg-neutral-100" />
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

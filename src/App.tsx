import * as React from "react"
import { Toaster } from "sonner"

import { DayBanner, ReviewPane } from "@/components/review-pane"
import { Sidebar } from "@/components/sidebar"
import { TimerBar } from "@/components/timer-bar"
import { Toolbar, WeekCalendar, type ViewMode } from "@/components/week-calendar"
import { PhoneApp, PhoneFrame } from "@/phone/phone-app"
import { usePath } from "@/router"
import { ListView } from "@/views/list-view"
import { Clients, Projects } from "@/views/projects-clients"
import { Reports } from "@/views/reports"

function TimerPage() {
  const [mode, setMode] = React.useState<ViewMode>("calendar")
  const [range, setRange] = React.useState<"Day" | "3 Days" | "Week">("Day")
  return (
    <div className="flex min-h-0 flex-1">
      <div className="flex min-w-0 flex-1 flex-col">
        <TimerBar />
        <Toolbar mode={mode} setMode={setMode} range={range} setRange={setRange} />
        <DayBanner />
        {mode === "calendar" ? <WeekCalendar range={range} /> : <ListView />}
      </div>
      <ReviewPane />
    </div>
  )
}

function Web() {
  const path = usePath()
  return (
    <div className="flex h-svh min-w-0 flex-1 bg-background text-foreground">
      <Sidebar />
      <main className="flex min-w-0 flex-1 flex-col">
        {path === "/reports" ? <Reports /> : path === "/projects" ? <Projects /> : path === "/clients" ? <Clients /> : <TimerPage />}
      </main>
    </div>
  )
}

export function App() {
  const path = usePath()

  if (path === "/phone") {
    return (
      <>
        <PhoneFrame>
          <PhoneApp />
        </PhoneFrame>
        <Toaster theme="light" position="top-center" />
      </>
    )
  }

  if (path === "/both") {
    return (
      <div className="flex h-svh">
        <Web />
        <iframe src="/phone?embed=1" title="Phone" className="h-svh w-[430px] shrink-0 border-l bg-neutral-100" />
        <Toaster theme="light" position="bottom-center" />
      </div>
    )
  }

  return (
    <>
      <Web />
      <Toaster theme="light" position="bottom-center" />
    </>
  )
}

export default App

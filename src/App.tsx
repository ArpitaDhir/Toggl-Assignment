import { PhonePreview } from "@/components/phone-preview"
import { Sidebar } from "@/components/sidebar"
import { TimerBar } from "@/components/timer-bar"
import { WeekCalendar } from "@/components/week-calendar"
import { LOGS, PLANNED } from "@/data"

export function App() {
  const logs = LOGS
  const running = logs.find((l) => l.end === null)

  return (
    <div className="flex h-svh bg-background text-foreground">
      <Sidebar />
      <main className="flex min-w-0 flex-1 flex-col">
        <TimerBar running={running} />
        {/* The review and fix experience goes here, once the design calls are made */}
        <WeekCalendar logs={logs} planned={PLANNED} />
      </main>
      <PhonePreview logs={logs} />
    </div>
  )
}

export default App

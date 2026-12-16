// Seed data: exactly the afternoon in the brief, with the names from the test account.
// The prototype runs on real time. "Yesterday" is always the real yesterday:
// day 0 is the day before yesterday, day 1 yesterday, day 2 today.
// Times are minutes from local midnight of day 0.

export const DAY = 24 * 60
export const at = (day: number, h: number, m = 0) => day * DAY + h * 60 + m

const today0 = new Date()
today0.setHours(0, 0, 0, 0)
const day0 = new Date(today0)
day0.setDate(day0.getDate() - 2)
export const DAY0_MS = day0.getTime()
export const DAY_KEY = today0.toDateString() // a new day starts the brief again

export const DAYS = Array.from({ length: 7 }, (_, i) => {
  const d = new Date(day0)
  d.setDate(d.getDate() + i)
  const short = d.toLocaleDateString("en-US", { weekday: "short" })
  const long = d.toLocaleDateString("en-US", { weekday: "long" })
  const month = d.toLocaleDateString("en-US", { month: "short" })
  const monthLong = d.toLocaleDateString("en-US", { month: "long" })
  return { short, long, date: d.getDate(), month, monthLong, label: `${short}, ${month} ${d.getDate()}` }
})

// ISO week number of today, as Toggl shows it (W51)
export const WEEK_NO = (() => {
  const d = new Date(today0)
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7))
  const jan4 = new Date(d.getFullYear(), 0, 4)
  return 1 + Math.round(((d.getTime() - jan4.getTime()) / 86400000 - 3 + ((jan4.getDay() + 6) % 7)) / 7)
})()
export const TODAY = 2
export const YESTERDAY = 1

export type Client = { id: string; name: string }
export type Project = { id: string; name: string; clientId: string | null; color: string; rate: number | null; fixedFee?: number }

export const CLIENTS: Client[] = [
  { id: "kk", name: "KK" },
  { id: "c2", name: "Client 2" },
]

export const PROJECTS: Project[] = [
  { id: "kka", name: "Kold Karobar A", clientId: "kk", color: "#4f681d", rate: 20 },
  { id: "internal", name: "Internal", clientId: "c2", color: "#c0392b", rate: null },
]

export type TimeLog = {
  id: string
  description: string
  projectId: string | null
  start: number
  end: number | null // null = running
  billable: boolean
  device: "laptop" | "phone"
  fromPlan?: boolean // added by the review from a planned block
  limit?: number | null // countdown mode: when the time limit runs out, in prototype minutes
  alerted?: boolean // the "time's up" alert has been sent for this countdown
  alerted24?: boolean // the "over 24 hours" alert has been sent
  ackLevel?: number // the person said "Still working" at this level of the run alert
}

export type TimeBlock = { id: string; description: string; projectId: string | null; start: number; end: number }

// The brief names no tasks, so nothing carries a description. Toggl shows these as "No description".
export const SEED_PLANNED: TimeBlock[] = [
  { id: "p1", description: "", projectId: "kka", start: at(1, 13), end: at(1, 15) },
  { id: "p2", description: "", projectId: "kka", start: at(1, 15), end: at(1, 17) },
]

export const SEED_LOGS: TimeLog[] = [
  { id: "l1", description: "", projectId: "kka", start: at(1, 13), end: at(1, 14, 10), billable: true, device: "laptop" },
  { id: "l2", description: "", projectId: "kka", start: at(1, 13, 50), end: at(1, 14, 30), billable: true, device: "laptop" },
  { id: "l3", description: "", projectId: "kka", start: at(1, 16, 30), end: null, billable: true, device: "phone" },
]

export const projectOf = (id: string | null) => PROJECTS.find((p) => p.id === id) ?? null
export const clientOf = (p: Project | null) => (p ? CLIENTS.find((c) => c.id === p.clientId) ?? null : null)

export const endOf = (l: TimeLog, now: number) => l.end ?? now

export function fmtDuration(min: number) {
  const total = Math.round(min)
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h && m) return `${h}h ${m}m`
  if (h) return `${h}h`
  return `${m}m`
}

// 12-hour clock, as Toggl shows it: 1:00 PM
export function fmtClock(min: number) {
  const m = Math.round(((min % DAY) + DAY) % DAY)
  const h24 = Math.floor(m / 60)
  const mm = m % 60
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  return `${h12}:${String(mm).padStart(2, "0")} ${h24 < 12 ? "AM" : "PM"}`
}

export function fmtTimer(min: number) {
  const secs = Math.max(0, Math.floor(min * 60))
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  const s = secs % 60
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
}

export const dayOf = (min: number) => Math.floor(min / DAY)

// Logged minutes for a day, the way Toggl totals them: each log counts in full on the
// day it started, even if it ran past midnight. Overlaps are counted twice, as billed today.
export function loggedOnDay(logs: TimeLog[], day: number, now: number) {
  return logs.filter((l) => dayOf(l.start) === day).reduce((sum, l) => sum + (endOf(l, now) - l.start), 0)
}

export function plannedOnDay(blocks: TimeBlock[], day: number) {
  const s = day * DAY
  const e = s + DAY
  return blocks.reduce((sum, b) => sum + Math.max(0, Math.min(b.end, e) - Math.max(b.start, s)), 0)
}

export function overlaps(a: TimeLog, b: TimeLog, now: number) {
  return a.id !== b.id && a.start < endOf(b, now) && b.start < endOf(a, now)
}

export function amountOf(l: TimeLog, now: number) {
  const p = projectOf(l.projectId)
  if (!l.billable || !p?.rate) return 0
  return ((endOf(l, now) - l.start) / 60) * p.rate
}

export const fmtMoney = (n: number) => `${n.toFixed(2)} USD`

// $80 or $366.67, the way the review talks about money
export const fmtUSD = (n: number) => {
  const r = Math.round(n * 100) / 100
  return `$${Number.isInteger(r) ? r : r.toFixed(2)}`
}

export const earnedOnDay = (logs: TimeLog[], day: number, now: number) =>
  logs.filter((l) => dayOf(l.start) === day).reduce((s, l) => s + amountOf(l, now), 0)

export const descOf = (l: { description: string }) => l.description || "No description"

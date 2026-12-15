// Seed data: exactly the afternoon in the brief.
// Times are minutes from Monday 00:00 of the week (Mon 14 Dec 2026).
// "Now" is Wednesday 09:00, the morning the freelancer opens the laptop.

export const DAY = 24 * 60
export const at = (day: number, h: number, m = 0) => day * DAY + h * 60 + m

export const NOW = at(2, 9, 0)

export const DAYS = [
  { label: "Mon", date: 14 },
  { label: "Tue", date: 15 },
  { label: "Wed", date: 16 },
  { label: "Thu", date: 17 },
  { label: "Fri", date: 18 },
  { label: "Sat", date: 19 },
  { label: "Sun", date: 20 },
]
export const TODAY = 2
export const YESTERDAY = 1

export type Project = { id: string; name: string; client: string; color: string; rate: number }

export const PROJECT: Project = {
  id: "web",
  name: "Website redesign",
  client: "Acme Studio",
  color: "oklch(0.62 0.15 160)",
  rate: 20,
}

export type TimeLog = {
  id: string
  description: string
  start: number
  end: number | null // null = running
  billable: boolean
  device: "laptop" | "phone"
}

export type TimeBlock = { id: string; description: string; start: number; end: number }

export const PLANNED: TimeBlock[] = [
  { id: "p1", description: "Homepage wireframes", start: at(1, 13), end: at(1, 15) },
  { id: "p2", description: "Homepage wireframes", start: at(1, 15), end: at(1, 17) },
]

export const LOGS: TimeLog[] = [
  { id: "l1", description: "Homepage wireframes", start: at(1, 13), end: at(1, 14, 10), billable: true, device: "laptop" },
  { id: "l2", description: "Homepage wireframes", start: at(1, 13, 50), end: at(1, 14, 30), billable: true, device: "phone" },
  { id: "l3", description: "Client call", start: at(1, 16, 30), end: null, billable: true, device: "phone" },
]

export const endOf = (l: TimeLog) => l.end ?? NOW

export function fmtDuration(min: number) {
  const h = Math.floor(min / 60)
  const m = Math.round(min % 60)
  if (h && m) return `${h}h ${m}m`
  if (h) return `${h}h`
  return `${m}m`
}

export function fmtClock(minOfDay: number) {
  const h = Math.floor(minOfDay / 60) % 24
  const m = minOfDay % 60
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`
}

export function fmtTimer(min: number) {
  const h = Math.floor(min / 60)
  const m = min % 60
  return `${h}:${String(m).padStart(2, "0")}:00`
}

// Minutes of a set of logs that fall inside one day, overlaps counted twice (as billed today).
export function loggedOnDay(logs: TimeLog[], day: number) {
  const s = day * DAY
  const e = s + DAY
  return logs.reduce((sum, l) => sum + Math.max(0, Math.min(endOf(l), e) - Math.max(l.start, s)), 0)
}

export function plannedOnDay(blocks: TimeBlock[], day: number) {
  const s = day * DAY
  const e = s + DAY
  return blocks.reduce((sum, b) => sum + Math.max(0, Math.min(b.end, e) - Math.max(b.start, s)), 0)
}

export function overlaps(a: TimeLog, b: TimeLog) {
  return a.id !== b.id && a.start < endOf(b) && b.start < endOf(a)
}

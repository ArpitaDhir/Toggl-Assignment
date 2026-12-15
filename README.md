# Fix yesterday, prototype

Toggl Senior Product Designer assignment. Frontend only, fake data.

## Run it
npm install
npm run dev

## Routes
- `/` web app: Timer (Split calendar with Day, 3 Days and Week, or List), Reports, Projects, Clients
- `/phone` phone app: timer list and the Edit time log sheet. Full screen on a real phone
- `/both` web and phone side by side

The web and phone views share state through localStorage, so changes in one show up in the other live, even in separate tabs. "Reset scenario" in the sidebar restores the brief's afternoon. The clock starts at Wednesday 09:00 and ticks in real time.

## Stack
Vite, React, TypeScript, Tailwind, shadcn/ui on Radix (Nova preset), sonner for toasts. Light theme colours and Inter font taken from the current Toggl web app.

## Seed data
`src/data.ts` holds exactly the afternoon from the brief, with "now" set to Wednesday 09:00.
- Planned blocks 13:00 to 15:00 and 15:00 to 17:00
- Time logs 13:00 to 14:10 (laptop) and 13:50 to 14:30 (phone), overlapping
- Nothing logged 14:30 to 16:30
- Timer started on the phone at 16:30, still running
- Client KK, project Kold Karobar A, $20 an hour, billable. Logs named Task A, Task B and Forgotten Timer, matching the real Toggl account used for testing

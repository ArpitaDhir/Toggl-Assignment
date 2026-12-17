# Toggl Assignment

A working prototype for the Toggl Senior Product Designer (AI-Native) assignment. A freelancer opens Toggl the morning after a messy day and fixes it in under a minute, on web, and sees the same result on the phone.

**Live prototype** https://toggl-assignment-pi.vercel.app

![Web and phone side by side](public/preview.png)

## Contents

- [The brief](#the-brief)
- [What the prototype shows](#what-the-prototype-shows)
- [Try it](#try-it)
- [How it's built](#how-its-built)
- [Project structure](#project-structure)
- [Docs](#docs)
- [Limits](#limits)

## The brief

A freelancer signed up to Toggl yesterday to bill clients by the hour. Yesterday afternoon looks like this.

- 13:00 to 15:00 and 15:00 to 17:00, two planned blocks for the client
- 13:00 to 14:10 and 13:50 to 14:30, two time logs that overlap
- Nothing logged between 14:30 and 16:30
- 16:30, a timer started on the phone, still running

The outcome. They fix yesterday on the web, fast, and trust the result. It's right on the phone too. Day two is when they decide whether Toggl is worth keeping, so the fix should leave them wanting to come back.

## What the prototype shows

1. **The day tells the truth.** The day header reads "18h 20m logged · 4h planned · $366 earned", and a banner says "Yesterday needs a look".
2. **The review finds the problems.** It opens in the side pane with one card per problem. Each card has its reason, its money effect, and ✓ and ✕. Each card zooms the calendar to the problem.
3. **Fixes are suggestions.** Dashed blocks, Toggl's own "Plan tomorrow?" pattern. The forgotten timer gets an end at 5:00 PM yesterday, from the plan. The overlap counts once. The empty plan gets a log from the plan.
4. **Accept all is informed.** The pill shows the day before and after, like "12h 34m becomes 4h, $80", before the tap.
5. **"Why?"** Toggl AI explains a flag using the rule that found it.
6. **"[Yesterday] looks right"** locks the day, so a late phone sync can't undo it.
7. **The phone agrees.** The timer stops and the phone shows what changed on web.
8. **Reasons to come back.** The day is ready to bill, and next time the phone nudges at the plan end.
9. **It works like Toggl.** Start and stop a timer, count up or down, click the time to edit start and stop with their dates, click the calendar to add a log, pick a project, mark billable, and see it all in Reports. Anything you break gets caught by the review too.
10. **Alerts Toggl doesn't have.** A countdown that runs out says "Time's up" on web and on the phone's lock screen, instead of going into minus time. A running timer checks in more firmly the longer it runs: past the plan end, after 11 PM, then red at 12 hours, or at 2, 4 and 8 hours when there's no plan. Past 24 hours the phone gets a push. Lock the mobile prototype to see the pushes arrive like on a real phone.
11. **One answer when devices disagree.** An offline phone that comes back with an old timer never changes the day. Both devices show both versions and ask.

## Try it

1. Open the [web prototype](https://toggl-assignment-pi.vercel.app). Switch to Mobile or Side by side from the bar at the bottom.
2. Look at yesterday. Read the banner and the day header.
3. Open the review. Tap each card to see the problem on the calendar.
4. Fix each one with ✓, or tap "Accept all".
5. Tap "[Yesterday] looks right". Watch the phone.
6. Lock yesterday and **Test scenarios** open. Six short tests, each setting up its own data: accidental taps, a phone that was offline, a countdown running out, timer check-ins, a timer passing 24 hours, and a fix made while the phone is locked. Timer check-ins starts a forgotten timer just past its plan, and **Next check-in** in the bottom bar steps it to 11 PM, 12 hours and 24 hours, from a gentle check to red.
7. On the phone, logs with the same description and project group into one row, like Toggl. A row with a problem is flagged. Tap it to fix it, give each log its own project, or combine them.
8. The bar at the bottom switches between Web, Mobile and Side by side, locks the phone, and starts over. It also shows the time. The prototype runs on your real clock: yesterday is always the brief's day, and the forgotten timer started at 4:30 PM yesterday.

Routes. `/` is the web app. `/phone` is the phone app, full screen on a real phone. `/both` shows both side by side, each in its own device frame. Web and phone share state, so a change in one shows in the other, even in two tabs.

## How it's built

- Vite, React 19, TypeScript, Tailwind CSS 4
- [shadcn/ui](https://ui.shadcn.com) on Radix, the public component library, with sonner for toasts and lucide icons
- Colours, type and spacing taken from the live Toggl web app. See [DESIGN.md](DESIGN.md)
- No backend. State lives in `localStorage`, so web and phone stay in step across tabs. This stands in for the server-held day state the PRD describes
- The clock starts at Wednesday 09:00 and ticks in real time
- Built with an AI coding agent, directed by a written design spec. See [DESIGN.md](DESIGN.md) and [docs/PRD.md](docs/PRD.md)

## Project structure

```
src/
  data.ts            Seed data for the brief, money and time helpers
  review.ts          The rules that find problems, and the fixes
  store.ts           Shared state for web and phone
  components/        Web parts: sidebar, timer bar, calendar, review pane
  phone/             The phone app
  views/             List, Reports, Projects and Clients
docs/PRD.md          Product requirements
DESIGN.md            Design tokens and patterns
```

## Docs

- [FigJam board](https://www.figma.com/board/PztI3vsKUPAIXGWYG8wn6e). Day one in Toggl, the problems, scoring, ideas, how the fix evolved, and the final flow
- [PRD](docs/PRD.md). Problem, scope, stories, acceptance criteria, metrics
- [DESIGN.md](DESIGN.md). Tokens from Toggl's UI, components, writing, accessibility

## Limits

- Fake data for one account, one client and one rate, $20 an hour
- The server, push notifications and offline sync are simulated in the browser
- Invoicing, Reports and onboarding are out of scope. Reports shows the fixed totals
- Built for a laptop browser and a phone browser. Not tested on tablets

# PRD: Fix yesterday

Owner Arpita Dhir · Status draft for review · 17 Dec 2026

## Summary

A solo freelancer opens Toggl on day two and finds yesterday wrong. The examples call yesterday Tuesday. A forgotten phone timer, an overlap and an empty planned block turn about 4 planned hours into 18h 20m, or $366 at $20 an hour. Toggl barely flags any of it. This PRD adds a review that finds the problems, suggests fixes with their money effect, and keeps web and phone in step. The goal is a day they trust enough to bill from, fixed in under a minute, and a reason to come back.

## Problem

**Who.** A solo freelancer who bills clients by the hour, opening Toggl on day two.

**What.** They can't turn yesterday into a bill they'd send. Three things break it.

| Problem | What Toggl shows today | Effect |
| --- | --- | --- |
| Phone timer started 16:30 on the way to a call, still running | A tall striped block. A celebration of hours logged | About 16h, $320, of time that never happened |
| Logs 13:00 to 14:10 and 13:50 to 14:30 overlap | A tiny overlap icon | 20 min counted twice, $6.67 |
| Plan 14:30 to 16:30 with nothing logged | Nothing | 2h, $40, missing if it was work |

**Where.** Toggl web, the next morning, before they invoice. Time comes in from web, phone, the plan and offline sync, but nothing checks the day adds up.

**Why it matters.** Day two is when they decide whether Toggl is worth keeping. A wrong bill costs them a client. A day they can't fix costs Toggl a user who would have paid.

**How might we** help a solo freelancer turn yesterday into a record they trust enough to invoice from, in under a minute and the same on every device, without hunting for the discrepancies themselves?

## Key bet

They want to bill from this record. The brief never says "invoice", so this is a bet. If they only track for themselves, a wrong day is untidy, not untrustworthy, and the money framing goes. Test it first with 5 hourly freelancers in their first two weeks.

## What we found in testing

From hands-on testing of Toggl web and the iPhone app, 15 to 17 Dec 2026.

- A running timer can only be ended today, and only in the top bar. The next morning, 17:00 means today, so Toggl says "Stop time can't be in the future" and keeps running.
- The phone only updates when opened. An offline phone kept running after a web stop, then synced an overlap.
- A countdown exists, but it's off by default, behind an unlabelled arrow, and does nothing at zero. Web runs into minus time, the phone counts up.
- Blank logs are grouped. A 23h and a 13h log hid in one "36h 1m" row. A group edits as one.
- A day can add up to 43h with no warning.
- Billable can be switched on with no project or rate, and bills $0 with no warning.
- Short logs near midnight hide under the Logged and Planned header. The zoom is easy to miss.

## Goals

1. All problems in yesterday fixed in under 60 seconds.
2. The day total matches what the freelancer confirms happened.
3. Web and phone match within seconds of a fix.
4. More new hourly freelancers come back in week one, and more of them pay.

## Non-goals

- Redesigning invoicing, Reports or onboarding. Onboarding changes are listed as ship next.
- Auto-fixing time. Toggl suggests, the person confirms.
- Teams and approvals. This is for one person billing their own time.

## What counts as a problem

The rules Toggl AI checks a day against. The same rules feed the banner, the review, the group flag and the phone.

1. A timer still running past its plan end, or any log over 8 hours.
2. Two logs that overlap.
3. A planned block with nothing logged.
4. A log with no project, or marked billable with no rate.
5. A day that adds up to more than 24 hours.

## Solution

Four changes, each tied to the brief.

| Change | What it does | Brief |
| --- | --- | --- |
| 1. Same answer everywhere | The server holds the day's state. Web, phone, Reports, Invoices and Toggl AI read it | "Right on the phone too" |
| 2. The fix stays fixed | "Tuesday looks right" locks the day. When an offline phone comes back with older data, both devices show web and phone side by side and ask. Nothing changes until you pick | "Can trust the result" |
| 3. Toggl finds it, you approve it | Rules find problems. Each fix is a dashed suggestion with its reason and money effect. ✓ ✕ and "Accept all" | "Fast" and "trust" |
| 4. Stop it happening again | A timer started in a plan counts down to the plan end. At zero, and when any timer passes 24 hours, the server pushes to the lock screen | "Want to come back" |

### Ship first

1. **Day header.** Logged, planned and earned. "18h 20m logged · 4h planned · $366 earned". Warns past 24h.
2. **Banner.** "Yesterday needs a look" replaces "Back at it?".
3. **Review in the side pane.** Opens by itself, with a count on its toggle. One card per problem. Clicking a card scrolls and zooms the calendar to the problem. Hovering never moves the calendar. "Review it" on the long-timer alert jumps to that card.
4. **Runaway timer.** STOP takes a date. Pre-filled 17:00 Tuesday, from the plan. Last activity is the other option. Any time can be typed.
5. **Overlap.** "20 min counted twice, $6.67". The 20 min counts once, whichever log is trimmed.
6. **Empty plan.** A dashed log from the plan. Drag its edges. ✕ leaves it empty.
7. **No project.** Suggest the project from the plan, its client and rate come with it. Or create one in the pane.
8. **Accept all.** Uses 17:00 for the timer. Shows "18h 20m becomes 4h, $80" before the tap.
9. **Why?** Toggl AI explains a flag, using the rule that found it.
10. **"Tuesday looks right".** Confirms the day. The review leaves the side pane, and a green Confirmed chip stays on the calendar day. Clicking it shows "Ready to bill" and Reopen. Editing the day reopens it too.
11. **Phone.** The timer stops within 5 seconds and the phone says what changed on web.
12. **Groups.** Groups stay, blank ones too. A group with a problem is flagged and says what's wrong. Its drawer lists each log with its own times, project picker and Edit. "Combine into one log" merges them, and time logged twice counts once.
13. **Billable with no rate.** Turning $ on says "No rate yet. Pick a project".
14. **Review on the phone.** The same problems, flagged on the rows. The phone can fix them, "Accept all", add a gap from the plan, and lock the day.

### Ship next

1. **Phone sync conflict.** An offline phone that comes back with older data never changes the day on its own. Web and phone both show "Your phone and web disagree", each version with its time and money, and "Keep web" or "Phone was right". On a locked day, web stays until you pick.
2. **Countdown to the plan end by default.** At zero the server pushes "Time's up" with "Stop at" the plan end and "Keep going". Web shows the same, instead of minus time.
3. **A timer that checks in, firmer over time.** Past the plan end, a light orange "Still on KK?" with "Stop at 5:00 PM". After 11 PM, orange, "It's late. Still working?". Past 12 hours, red, "Did you forget it?" with "Review it". Past 24 hours, red, and a push to the phone. With no plan behind it, it checks in after 2 hours, "Still working?", like Netflix's "Are you still watching?". After 4 hours it offers "Add to plan" before midnight, or asks "It's late. Still working?" after. After 8 hours it's red, the same rule the review flags. "Still working" quiets it until the next level. It sits in the side pane, or under the timer when the pane is closed.
4. Onboarding asks "Do you bill clients by the hour?" and the rate, sets up the client before tasks, and the phone skips onboarding when web did it.

## User stories and acceptance criteria

As a freelancer who bills by the hour, the morning after a messy day:

**I can see yesterday needs a look**
- [ ] A banner shows when any of the 5 problems is found
- [ ] A group with a problem shows a flag, and I can edit each log in it
- [ ] In a group, I can give each log its own project, or combine them, with overlaps counted once
- [ ] The header shows logged, planned and earned, and warns past 24h
- [ ] No banner on a good day

**I can end the forgotten timer**
- [ ] STOP takes a date, so I can end it on Tuesday the next morning
- [ ] It's pre-filled with 17:00 Tuesday
- [ ] The review zooms to it, even if it's short or near midnight
- [ ] I see the money before I accept

**I can fix the overlap**
- [ ] It says "20 min counted twice, $6.67"
- [ ] Same client, the 20 min counts once
- [ ] Two clients, it's only flagged

**I can fill the gap**
- [ ] A dashed log is suggested from the plan
- [ ] I can drag its edges
- [ ] ✕ leaves it empty
- [ ] Nothing is filled unless I tap

**I can trust every fix**
- [ ] Each fix says why
- [ ] "Why?" gets an answer that matches the rule
- [ ] Every fix can be undone
- [ ] "Accept all" shows the new total first

**I can lock the day**
- [ ] "Tuesday looks right" saves it
- [ ] Reports and Invoices match
- [ ] Undo reopens it
- [ ] Any change to a locked day reopens it and flags what's new

**I see the same on my phone**
- [ ] The phone timer stops within 5 seconds (2 to 3 today)
- [ ] Web and phone show the same day total
- [ ] It shows what changed on web
- [ ] An offline phone never changes a day on its own. Both devices show what each has and ask
- [ ] I can finish the review on the phone

**I hear about a timer with the app closed**
- [ ] At countdown zero, the lock screen shows "Time's up" with Stop at the plan end
- [ ] Past 24 hours, the lock screen shows the timer with "Review it"
- [ ] Alerts are push notifications from the server, not in-app toasts
- [ ] Each alert is sent once

**I can give a log its project**
- [ ] Logs with no project, or billable with no rate, show in the review
- [ ] Turning $ on with no rate says so right away
- [ ] A project is suggested from the plan, with its client
- [ ] I can create a project and add its client and rate

## Edge cases

| Case | Behaviour |
| --- | --- |
| They start a new timer first | The review waits. The banner stays |
| They close the review | Problems stay, and come back before invoicing |
| The long timer was real | "Leave it" in the review quiets every alert for that timer, the 24-hour push included |
| The gap was partly work | Drag the dashed block to fit |
| Travel to the call | A Billable switch on the suggestion |
| Timer ran past midnight | Counts on Tuesday. The review zooms to its Wednesday part |
| No rate set | Show hours. Ask for a rate once |
| No plan for that time | Nothing to suggest from. Ask |
| Overlap across two clients | Billing both is fine. Flag only |
| They open the phone first | Same problems there |
| Edited on two devices at once | Show both versions on both devices and ask. A locked day keeps web until they pick |
| Accidental quick taps | A log under 5 minutes with no description, project or billable is housekeeping, not a problem. It shows grey under Tidy up, with Delete or Keep. It never adds to the review count |
| Combining logs that overlap | The overlap counts once, and the drawer says so |
| They change a day after locking it | The day reopens by itself and Toggl checks it again. A lock never hides a new problem |
| Notifications are off | The alert still shows on web. Email is the fallback |
| The day is already invoiced | Don't change it quietly. Show the problem and the invoice |
| More than one bad day | Newest first |
| Rounding is on | Use the same rounding as Reports |

## Decisions

| Decision | Choice |
| --- | --- |
| What AI does | Checks the day against the rules, flags what's off, explains if asked |
| Review each or accept all | Review each ideally. ✓ ✕ per block. "Accept all" too, like Toggl |
| Confirm the day | Yes. "Tuesday looks right" locks it |
| Same-client overlap | Flagged. The 20 min counts once |
| Forgotten timer end | 17:00 drawn by default. Last activity as the other option. Type any time |
| No project | Suggest the project from the plan. Create one in the pane if none |
| Grouping | Groups stay, blank ones too. Flag problems. Edit, split by project or combine in the drawer |
| Phone sync conflict | Hold the phone's version and ask on both devices. Never merge silently |
| Alerts on the phone | Push notifications from the server, not toasts. Countdown end and 24 hours |
| Countdown | Build Change 4 on it. The server sends the alert at zero |
| Onboarding | Ship next |

## Measuring it

**Before shipping.** PM, Eng and QA sign off the criteria above. Eng confirms the two hard parts: a past end on a running timer, and the lock against a late sync. 5 hourly freelancers try the prototype on the brief's day. Data sets baselines and test size.

**After shipping.** A/B test on new sign-ups. Half get the review, half get today's Toggl.

| Group | Metric |
| --- | --- |
| Is it worth it | Trial to paid. Day 7 retention |
| Does the fix work | Flagged days fixed within 24h. Time to fix under 60 seconds |
| What must not get worse | ✕ and undo rate. False flags. Web and phone mismatches. Invoices with open problems |

## Risks and open questions

- The key bet may be wrong. Test it first.
- The call may have run past 17:00. The plan end can underbill. That's why last activity and typing are always there.
- Push needs notification permission on the phone. Without it, the email fallback is the only nudge.
- A server-held day state is platform work. The prototype simulates it in the browser.

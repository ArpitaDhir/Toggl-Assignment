# DESIGN.md

How this prototype looks and why. Tokens were read from the live Toggl Track web app (app.toggl.com, light theme) on 17 Dec 2026, using computed styles and CSS variables. Use these values, not guesses. Where Toggl has no pattern for something new (the review), the new pattern is built from Toggl's existing parts.

## Principles

1. **Look like Toggl.** A reviewer should not be able to tell where Toggl ends and the fix begins.
2. **Reuse before inventing.** The dashed suggestion block, ✓ and ✕, and "Accept all" already exist in Toggl's "Plan tomorrow?" feature. The review uses them.
3. **Money next to time.** Every fix shows what it changes in hours and in dollars.
4. **Suggest, never decide.** Nothing changes until the person taps. Every fix can be undone.
5. **Same everywhere.** Web and phone show the same day, the same totals and the same status.

## Colour

Toggl stores colours as RGB triplets in CSS variables, such as `--foreground-primary: 19 18 19`.

### Surfaces

| Token | Value | Use |
| --- | --- | --- |
| `--background-primary` | `#FFFFFF` | Page, calendar, cards |
| `--background-secondary` | `#F5F5F5` | Left sidebar, week totals bar |
| `--background-tertiary` | `#E9E8E8` | Pressed and selected neutral |
| `--background-muted` | `#F6E5F3` | Selected nav item, selected toggle (accent tint) |
| `--background-inverted` | `#1C1A1C` | Tooltips, dark chips |

### Text

| Token | Value | Use |
| --- | --- | --- |
| `--foreground-primary` | `#131213` | Body and headings |
| `--foreground-secondary` | `#575456` | Labels, nav items, meta text |
| `--foreground-tertiary` | `#B3B0B2` | Placeholders, disabled |
| `--foreground-accent` | `#A84C9D` | Links, selected tab text, the running "Timer" label |

### Lines

| Token | Value | Use |
| --- | --- | --- |
| `--stroke-primary` | `#E9E8E8` | Default borders, grid lines |
| `--stroke-secondary` | `#CFCDCF` | Dashed "Project or task" and "Tags" fields |
| `--stroke-tertiary` | `#B3B0B2` | Strong dividers |
| `--stroke-accent` | `#ECCCE6` | Accent outlines |

### Brand and status

| Token | Value | Use |
| --- | --- | --- |
| `--color-accent-100` | `#A84C9D` | Play button, primary buttons, focus ring |
| `--color-accent-120` | `#632E5C` | Accent hover and pressed |
| `--color-accent-020` | `#F6E5F3` | Accent tint backgrounds |
| `--background-stop-timer` | `#C65B4C` | Stop button on a running timer |
| `--background-success` / `--foreground-success` | `#D8F0D8` / `#1E702A` | Fixed, confirmed |
| `--background-warning` / `--foreground-warning` | `#FDE8C6` / `#694500` | Needs a look |
| `--background-error` / `--foreground-error` | `#F8D5CF` / `#8A0701` | Overlap, counted twice |
| Project colour, Kold Karobar A | `#4F681D` | Log blocks for KK |
| Planned block fill and text | `#F3F8E7` / `#314012` | Planned blocks in Split view |

## Type

- **Family** Inter, then `ui-sans-serif, system-ui, sans-serif`. Toggl also loads Aeonik Soft for marketing moments. The prototype uses Inter only.
- **Base** 14px, weight 500 for controls.

| Role | Size and weight | Example |
| --- | --- | --- |
| Timer page prompt | 24px, 600 | "What are you working on?" |
| Running timer | 20px, 500, tabular numbers | `0:00:00` |
| Day number | 24px, 400 | `16` |
| Day name | 14px, 600 | `Thu` |
| Nav item, button | 14px, 500 to 600 | `Split`, `Upgrade` |
| Section label | 11px, 600, letter spacing 0.32px, uppercase | `ANALYZE`, `LOGGED`, `PLANNED` |
| Meta | 12px, 500, secondary colour | `View reports`, `Logged` |
| Block text in the calendar | 11px, 600 title and 400 meta | Log and plan blocks |

## Shape and spacing

- **Spacing unit** 4px (`--spacing: .25rem`).
- **Radius** 8px for buttons, fields and blocks. Full round for the play, stop and avatar. 16px for large cards and the phone sheet.
- **Control height** 32px for toolbar buttons and fields, 24px for small links.
- **Elevation** shadows are black at low alpha. Raised 5 `#0000000A`, raised 10 `#00000014`, raised 20 `#00000029`. Popovers use raised 20.
- **Motion** default 150ms, `cubic-bezier(.4, 0, .2, 1)`.

## Layout, web

- **Starting a timer.** Press Enter in "What are you working on?" and the timer starts by itself after 4.5 seconds. A ring fills around the play button with "Starts in 4s" and Cancel next to it. Esc cancels, play starts it now, typing restarts the wait.
- **Narrow laptops.** Below 1240px of web width the left sidebar folds to a 64px icon rail, and the side pane narrows from 380px to 340px below 1180px. The toolbar drops its labels inside the calendar column before anything overlaps. Below 760px, web points to the mobile prototype.

- **Left sidebar** about 240px, `--background-secondary`. Groups Analyze, Plan, Manage and Bill with 11px uppercase labels. The selected item uses the accent tint and accent text.
- **Timer bar** at the top: prompt on the left, then the dashed "Project or task" and "Tags" fields, `$` billable, the mode arrow, the running time and the round play or stop button.
- **Toolbar** under it: week picker, range (Day, 3 Days, Week), view switch (Calendar, Split, List, Grid), settings, side pane toggle.
- **Week totals bar** "Logged" and "Planned" with thin progress lines, on `--background-secondary`.
- **Split calendar** each day has two columns, LOGGED and PLANNED. Logs are solid blocks in the project colour. A running timer is striped. Planned blocks are the pale green tint.
- **Right side pane** Goals and Tasks today. The review lives here, because it can open by itself without covering the calendar.

## Layout, phone

- Header with the workspace name, List and Pomodoro switch.
- "YOUR ACTIVITY" grouped by Today and Yesterday, each with its total.
- Rows are white cards with a 16px radius: description, project in its colour, client, `$`, duration, play.
- Rows with the same description and project group into one card, with the count in a square badge, like Toggl. A row with no description says "+ Add description". The running timer stays on its own.
- Tapping "What are you working on?" starts the timer at once and opens the Start Timer sheet, as Toggl's app does: elapsed time, description, Project or task, Add tags, Make billable, Edit start time with Set to last stop time, the dial, and Stop. Light mode only.
- One amber line sums up the day's review, "3 to review · 13h 51m becomes 4h", with Accept all on the right. It replaces a separate count chip and a separate button.
- A row with a problem gets a short amber line saying what's wrong, "Overlap". No extra outline.
- Tapping a flagged row opens a bottom drawer. The fix is at the top. Below, each log with its times, a project picker and Edit, then "Combine into one log".
- Running timer sits in a bottom bar with a round stop button.
- Alerts arrive as push notifications, on the lock screen or as a banner at the top. The banner is sized like iOS: a 36px app icon, a 15px title, two lines of body at most, 22px corners, just under the status bar. Tap to open. Actions show only on the lock screen. In-app actions use toasts with Undo, at the bottom.
- The lock screen shows the running timer as Toggl's live activity does today: the time in light purple, the description, the project, and a round stop button. A countdown shows the time left, and turns red past zero.
- Tab bar: Timer, Calendar, Tasks, Reports, Toggl AI.

## Components

### Existing Toggl parts the fix reuses

| Part | Where it comes from | How the fix uses it |
| --- | --- | --- |
| Dashed suggestion block with ✓ and ✕ | "Plan tomorrow?" on the calendar | Every suggested fix is drawn this way |
| "Accept all (n)" dark pill | "Plan tomorrow?" | Accepts every fix at once, and shows the new total first |
| Dashed field | "Project or task", "Tags" | Fields with nothing in them yet |
| START and STOP popover | Top bar | The suggested end is pre-filled, with the date |
| Side pane | Goals and Tasks | Hosts the review |
| Toast | Bottom of the page | "Timer stopped on web", undo |

### New parts

| Part | What it is | Built from |
| --- | --- | --- |
| "Yesterday needs a look" banner | Shows logged vs planned and the money, with a Review button | Warning tint, 14px text, accent button |
| Problem card | Two parts. Top: icon, title, the cost in red, and three 32px icon buttons with tooltips, ✨ Why, ✕ Leave it, ✓ Accept. Under a dashed line: the suggested fix in one sentence, then its effect in grey. The editable part looks editable: the timer's end time is a small dropdown pill, with "Other end times" next to the effect. The overlap offers "Trim the 1:00 PM log instead". No vague "Change" links | White card, 8px radius, stroke primary |
| "Why?" answer | Toggl AI explains the rule that found the problem | Accent sparkle icon, secondary text |
| "Tuesday looks right" | Confirms the day so a late sync can't undo it. The button shows a check and turns into "Confirmed". Then the review leaves the side pane, and a green Confirmed chip stays on the calendar day, with Reopen behind it | Accent button, then success tint |
| Side pane sections | Review, Tidy up, Goals and Tasks share one header pattern: an icon or nothing, a 14px semibold title, a chevron on the right, one muted line under it. Close sits at the top of the pane, not inside a section | Toggl's Goals header |
| Tidy up | Short blank logs, in grey, with Show, Delete and Keep. Housekeeping never uses amber | Neutral text and borders |
| Phone fixed banner | "Yesterday fixed on web. 4h for KK" | Success tint card |
| Sync conflict card | "Your phone and web disagree". Web and phone rows with time and money, "Keep web" and "Phone was right". Same card on both devices | Warning stroke `#F3C26A` on `#FFFAF0`, white comparison table |
| Flagged row and drawer | Amber ring on a phone row, and a bottom sheet with the fix and each log | 16px radius cards, warning stroke, 44px controls |
| Run alert | Four levels for a running timer. With a plan: past the plan end, light orange with a check. After 11 PM, orange. Past 12 hours, red. With no plan: 2 hours, "Still working?". 4 hours, "Add to plan" before midnight or "It's late" after. 8 hours, red. Both: 24 hours, red, with a push. "Still working" quiets it to the next level | Warning soft, warning, then error tint. In the side pane when open, under the timer when closed |
| Push notification | "Time's up" with "Stop at 5:00 PM" and "Keep going". "Running over 24 hours" with "Review it" | iOS notification, white at 90%, 24px radius. Stop uses `#C65B4C` |
| Lock screen | Date, time, the notifications, "Open Toggl" | Dark aubergine gradient from the accent family |

## Writing

- **Toasts** say what changed, with the number, and offer Undo when it can be undone. "Stopped. 32m logged to Kold Karobar A." "Timer ended at 5:00 PM Wednesday. −11h 30m, −$230." No toast for something already on screen, like starting a timer now.

- Short sentences. Plain words. Numbers, not adjectives.
- Say what changed and what it costs. "20 min counted twice, $6.67".
- Say where a suggestion came from. "From your 15:00 plan".
- Name the day. "Tuesday looks right", not "Confirm".
- A push leads with what happened, then the one action. "Time's up", then "Stop at 5:00 PM".
- In a conflict, show both versions with numbers and let them pick. Never "Something went wrong".
- No exclamation marks, no celebration of a broken day.

## Accessibility

- **Text weight in a card.** Four steps. Title in ink `#131213`. The cost in error red. The suggested fix in `--tg-text-2 #575456`. The effect and footnotes in `--tg-text-4 #757073` (4.75:1). Anything you can edit, like the end-time pill, stays in ink.
- **Colour tokens.** Every colour lives in `src/index.css` as a `--tg-*` token. Two are darker than Toggl's own, for text only. `--tg-accent-ink #94408A` for accent text on the pink tint (5.2:1, Toggl's pair is 4.2:1), and `--tg-stop-ink #AD4536` for white text on a stop button (5.7:1). Icon-only stop buttons keep Toggl's `#C65B4C`.
- **Focus.** A 2px accent ring on every focused control. Dialogs move focus in, keep Tab inside, close on Escape, and hand focus back.
- **Motion.** With reduced motion on, things fade but don't move.

- Text meets WCAG AA contrast on its background. Secondary `#575456` on white passes. Tertiary `#B3B0B2` is only for placeholders.
- State never relies on colour alone. Billable shows a label, an overlap shows words and an icon, a locked day shows a lock and "Locked".
- Every icon button has a visible label or an `aria-label`.
- Targets are at least 32px on web and 44px on phone. Phone controls that aren't in the prototype are still real buttons, and say so when tapped.
- The review can be used with the keyboard. Focus uses the accent ring `#A84C9D`.

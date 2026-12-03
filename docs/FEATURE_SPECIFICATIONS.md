# Vitalyn feature specifications and build plan

Vitalyn helps adults 65+ who live alone keep to their medication schedule and keeps chosen family members informed. This document is the single source of truth for what is being built now, how it fits together and what is done.

## Progress at a glance

As of December 2, 2026. "Merged" means on `main`; "In review" means in an open pull request and not on `main`.

| Work | Status | Where |
|---|---|---|
| Website foundation | Merged | [#14](https://github.com/Raghavsk24/Vitalyn/pull/14) |
| Medication schedule | Merged | [#16](https://github.com/Raghavsk24/Vitalyn/pull/16) |
| Family dashboard | Merged | [#15](https://github.com/Raghavsk24/Vitalyn/pull/15) |
| Alerts and mocked calls | Merged | [#23](https://github.com/Raghavsk24/Vitalyn/pull/23) |
| Patient check-in and dose guide | In review | [#22](https://github.com/Raghavsk24/Vitalyn/pull/22) |
| Supabase store, sign-in and server-side alerts | In review | [#26](https://github.com/Raghavsk24/Vitalyn/pull/26) |
| Dose corrections, call safeguards, server dose rules | In review, has merge conflicts | [#28](https://github.com/Raghavsk24/Vitalyn/pull/28) |
| 3D-printable pill organizer | In review | [#29](https://github.com/Raghavsk24/Vitalyn/pull/29) |
| Live phone calls | Not started | [issue #20](https://github.com/Raghavsk24/Vitalyn/issues/20) |
| Voice agent, health data, family documents, Vercel hosting | Not started | Section 6 |

On `main` the patient view at `/patient` is still a stub until #22 merges. With `main` plus the organizer branch, `npm test` passed (383 tests in 21 files) and `npm run build` succeeded.

## 1. Scope of the current phase

**Building now: the website.** A patient view (used on a phone browser) and a family view (used on a laptop), in one web app.

**Outside the website.** Each appears in the website only as a labelled placeholder or mock:

| Area | In the website now | Later |
|---|---|---|
| Voice check-in agent and weekly memory tests | Tap-only check-in plus a "coming soon" placeholder | Browser speech plus Gemma 4 (section 6) |
| Health data (Apple Health, charts, anomaly detection) | Placeholder card | Section 6 |
| 3D-printed pill organizer | Placeholder card; the on-screen slot diagram is in review | CAD model designed (section 4.9) |

**Safety limits that apply to everything.** This is a prototype. It is not a medical device, gives no medical advice, cannot contact emergency services, cannot lock medication or confirm that pills were swallowed, and does not offer end-to-end encryption. Use made-up data only.

## 2. Architecture

| Part | Choice |
|---|---|
| Web app | React, TypeScript, Vite, React Router |
| Tests | Vitest and Testing Library |
| Data (this phase) | `DataStore` interface with a browser `localStorage` implementation, seeded with made-up users; syncs across tabs of the same browser |
| Data (database mode) | Supabase (Postgres with row-level security); the schema is on `main` in `supabase/migrations/` and tested locally, the website's Supabase store is in review (section 4.8) |
| Phone alerts | AgentPhone outbound calls from a server function; mocked in the website until an account is connected |
| Hosting (later) | Vercel |

Code layout:

```text
src/
  app/         shell, routes, mock login
  data/        types, DataStore, seed data, React hooks
  ui/          shared components and styles
  features/
    medications/
    patient/
    family/
    alerts/
supabase/      migrations, server functions
cad/           pill organizer model and STLs (in review)
docs/          this document and the labelled 3D organizer model
```

Each feature owns its folder. Shared folders (`app`, `data`, `ui`) are set up by the foundation and change only when a feature cannot work without it.

Accessibility targets for every screen: base text 18px or larger, touch targets at least 48px, one main action per patient screen, visible keyboard focus, and WCAG AA contrast.

## 3. Branches and workflow

| Branch | Feature | Pull request |
|---|---|---|
| `feat/web-foundation` | Website foundation | #14, merged |
| `feat/medications` | Medication schedule | #16, merged |
| `feat/family-dashboard` | Family dashboard | #15, merged |
| `feat/alerts-calls` | Alerts and phone calls | #23, merged |
| `feat/patient-checkin` | Patient check-in and dose guide | #22, open |
| `feat/supabase-store` | Supabase store and server-side alerts | #26, open |
| `feat/issue-resolution` | Fixes for open issues | #28, open |
| `feat/pill-organizer-cad` | Pill organizer CAD | #29, open |

- One branch and one pull request per feature. Fixes go into the branch of the feature they belong to, with a target of fewer than 8 branches. The repository is currently over it; deleting merged branches would restore it.
- Commits follow Conventional Commits.
- Problems that need follow-up are filed as GitHub issues and closed by the pull request that fixes them.
- Each feature updates only its own part of section 4, which keeps parallel edits from colliding.
- Merge #22 and #26 before #28, which includes their commits.

## 4. Features

### 4.1 Website foundation

**Status:** merged ([pull request #14](https://github.com/Raghavsk24/Vitalyn/pull/14))

- App shell with routes for patient and family, and a mock login that picks one of the seeded users.
- Shared data types and `DataStore` (read, subscribe, update), persisted in the browser, with a "reset demo data" control.
- Route and widget stubs for every feature, so features can be built in parallel without editing shared files.
- Database schema with row-level security so a family member can read only their linked patient, tested against an embedded Postgres.

**Done when:** the app builds, tests pass, and both seeded users can sign in and see their placeholder screens.

**What was built**

| Area | Where | Notes |
|---|---|---|
| App shell | `src/app` | Routes `/`, `/patient`, `/family`, `/family/medications`, `/family/alerts`, with a role guard |
| Data layer | `src/data` | Types, `DataStore`, React hooks, date and dose helpers, demo seed; test helpers in `src/data/testing.tsx` |
| Components | `src/ui` | `Button`, `ButtonLink`, `Card`, `Page`, `Placeholder`, `StatusBadge`, global styles |
| Feature entry points | `src/features/*/index.tsx` | Pages, the alerts banner, and two background components (`MedicationsRuntime`, `AlertsRuntime`) that run while anyone is signed in |
| Database | `supabase/migrations/0001_init.sql` | Adds profiles, family links and a `patient_id` on every record; family cannot record doses or check-ins |

**How to try it** (Node 22.12 or newer)

1. Run `npm install`, then `npm run dev`, and open `http://localhost:5173`.
2. Sign in as the made-up patient in one tab and the family member in a second tab. The sign-in is kept per tab; the data is shared.
3. "Reset demo data" at the bottom of any screen lays the sample doses out around the current time.
4. Run `npm test` and `npm run build` to check a change.

**Known limits**

- Data lives in one browser and covers one patient. A Supabase store is in review (4.8, [issue #13](https://github.com/Raghavsk24/Vitalyn/issues/13)).
- The sign-in is a mock with no passwords or protection.
- Seeded doses run six days ahead; the foundation does not add later ones.
- Two tabs writing at exactly the same moment are not locked against each other.
- The database rules are tested against an embedded Postgres with a stand-in for Supabase sign-in, not against a Supabase project.

### 4.2 Medication schedule

**Status:** merged ([pull request #16](https://github.com/Raghavsk24/Vitalyn/pull/16))

- Family adds, edits and removes medications: name, instructions, days of the week, morning and/or evening.
- Doses are generated for the next 7 days. Editing a medication changes only future doses that have not been acted on.
- A weekly grid shows the schedule.

**Done when:** a new medication appears as correct doses on the right days, and past or taken doses are never rewritten.

**What was built** (in `src/features/medications`)

| Area | File | Notes |
|---|---|---|
| Schedule rules | `schedule.ts` | A change may only alter or delete a dose that is `scheduled`, has no `actedAt` or `checkInId`, and is due in the future. New doses are created only for future times, from today through the next 6 days |
| Top-up | `MedicationsRuntime.tsx` | Adds missing doses on load, when medications change and every 30 seconds, so a new day appears after midnight. Safe to run in several tabs |
| Management page | `MedicationsPage.tsx` | Add, edit, stop, start again and remove, with validation and a confirmation before removal. Removing a medication keeps its dose history |
| Weekly grid | `WeekGrid.tsx` | Today and the next 6 days by morning and evening, with each dose's status |

**How to try it**

1. Sign in as the family member and open "Medications" (`/family/medications`).
2. Add a medication, choosing days and morning or evening. It appears in "Next 7 days"; times that have already passed today are not added.
3. Edit, stop or remove it and compare the grid: upcoming doses change, while past, due and acted-on doses stay.

**Known limits**

- Doses are created only while the website is open in a browser. If it stays closed for longer than the 7-day window, the uncovered days get no doses and are not filled in later. Server-side dose creation is in review (4.7, [issue #17](https://github.com/Raghavsk24/Vitalyn/issues/17)).
- A dose that is already due, or already linked to a check-in, is left alone when its medication changes: it keeps the old name, and after a stop or removal it can still be taken or become missed.
- Morning and evening times cannot be changed in the website.
- If two tabs edit the same medication, the last save wins.
- Adding a medication was also checked in a desktop browser, and the page did not scroll sideways at 375px. Editing, stopping and removing are covered by automated tests only.

### 4.3 Patient check-in and dose guide

**Status:** in review, not on `main` ([pull request #22](https://github.com/Raghavsk24/Vitalyn/pull/22))

- Today's doses, with the next one first.
- Tap check-in before a dose: how do you feel (1 to 5), have you eaten, any fall, dizziness or chest pain, any struggles.
- "Skip and show my medicine" is always available. The check-in never blocks medication.
- Dose guide highlights the organizer slot (day, morning or evening), then "I took it" or "I am skipping it".
- A worrying answer is saved as a red flag and the patient is told to call 911 or someone nearby.
- Placeholder for the voice agent and weekly memory test.

**Done when:** a due dose can go from check-in to taken on a phone-sized screen.

**What was built** (in `src/features/patient`)

| Area | Notes |
|---|---|
| Today | The due compartment comes first with all its due medicines; then the rest of the day. Covers upcoming, all done, nothing scheduled and missed |
| When a dose can be opened | From 60 minutes before it is due until the grace period ends. After that it shows as "Time passed" or "Missed", is not offered, and the patient is told not to take two doses at once |
| Check-in | One question per step. Skipping is recorded as a skipped check-in; skipping only the optional last question keeps the three answers |
| Red flag | Saved as soon as "Yes" is tapped and kept even if the answer is changed. Advice with `tel:` links to 911 and the family member stays on screen for the rest of that day; the medicine is still shown |
| Dose guide | A 7-day by morning and evening diagram with the compartment marked in words and color. Skipping asks for a second tap. A dose already recorded elsewhere is not recorded again |
| Voice check-in and memory test | Labelled placeholder only |

**How to try it**

1. Run `npm run dev`, sign in as Rose Sample and narrow the window to phone width.
2. "Reset demo data" makes one compartment due now. Choose "Start check-in", answer, then "I took it".
3. Reset again to try "Skip and show my medicine", "I am skipping it", or answering "Yes" to the fall, dizziness or chest pain question.

**Known limits**

- A recorded dose cannot be undone, and a missed dose cannot be recorded as taken late ([issue #25](https://github.com/Raghavsk24/Vitalyn/issues/25)).
- A compartment is recorded as a whole; one medicine in it cannot be taken while another is skipped.
- The patient view never marks a dose missed or places a call; that belongs to the alerts feature (4.5).
- "I took it" is the patient's own report. The website cannot confirm it, and the 911 link only works on a device that can place calls.
- Leaving a check-in before the third question keeps nothing, apart from a red flag, which only that question can raise.
- Tested with Vitest. The today, check-in, dose guide, saved and missed-dose screens were also viewed in a desktop browser at 375px width. The emergency advice screen has not been viewed, and nothing has been tried on a real phone.

### 4.4 Family dashboard

**Status:** merged ([pull request #15](https://github.com/Raghavsk24/Vitalyn/pull/15))

- Today's doses and their status, updating live.
- Seven-day adherence: taken, skipped, missed.
- Recent check-in answers, with red flags highlighted.
- Placeholder cards for health data and the pill organizer.

**Done when:** a patient action in one tab appears on the dashboard in another without a reload.

**What was built** (all in `src/features/family`, read-only: the dashboard writes nothing)

| Part | Notes |
|---|---|
| Today's doses | Each dose reads Marked taken, Skipped, Missed, Not due yet, Due now or Overdue (past the grace period with nothing recorded) |
| Last 7 days | Today and the 6 days before: totals, a percentage, and a table of taken, skipped and missed counts per day |
| Percentage | Doses marked taken divided by doses marked taken, skipped or missed. Doses with nothing recorded, including those not due yet, are left out. With nothing recorded there is no percentage |
| Check-ins | The last 7 days, newest first: the 5 newest plus every red flag, with "Show all" for the rest. Skipped questions are labelled as such |
| Placeholders | Health data and the 3D-printed pill organizer, with no health readings or design files |

**How to try it**

1. Run `npm run dev`, open `http://localhost:5173` and sign in as the made-up family member.
2. "Reset demo data" lays out sample doses and check-ins around the current time.
3. For live updates, keep the dashboard open and sign in as the patient in a second tab. Recording a dose there needs the patient check-in feature (4.3), which is in review.

**Known limits**

- "Marked taken" means the patient tapped it. Nothing confirms that medicine was swallowed.
- The dashboard never marks a dose missed. An untouched dose reads Overdue, outside the percentage, until the alerts feature (4.5) records it as missed.
- Check-ins older than 7 days are not shown.
- Updates reach other tabs of the same browser only ([issue #13](https://github.com/Raghavsk24/Vitalyn/issues/13)).
- Cross-tab updates are tested with a simulated browser storage event. In a desktop browser, a dose marked taken in a patient tab appeared on the dashboard without a reload, and the dashboard did not scroll sideways at 375px. It has not been tried on a real phone.

### 4.5 Alerts and phone calls

**Status:** merged ([pull request #23](https://github.com/Raghavsk24/Vitalyn/pull/23))

- A missed dose (not acted on within the grace period) and a red-flag check-in each create exactly one alert.
- Family sees unacknowledged alerts on the dashboard and can acknowledge them.
- Each new alert places at most one call, with a cooldown between calls.
- The call message carries no health details; it asks the family member to open the dashboard.
- In the website the call is mocked. The AgentPhone server function is written and unit-tested but not connected to an account.

**Done when:** letting a dose lapse produces one alert and one mocked call, and reloading does not duplicate either.

**What was built**

| Area | Where | Notes |
|---|---|---|
| Alert rules | `src/features/alerts/evaluate.ts` | Marks an untouched dose `missed` once `dueAt` plus the grace period has passed; one alert per missed dose and per red-flag check-in |
| Call policy | `src/features/alerts/callPolicy.ts` | At most one call per alert and 30 minutes between calls, except that a red flag waits only for earlier red-flag calls. The alert is claimed in the store before calling. A failed call is recorded and not retried. An alert raised during the cooldown is marked as held back and never called later |
| Background check | `src/features/alerts/AlertsRuntime.tsx` | Runs on sign-in, every 10 seconds and after data changes; uses a browser lock between tabs where available |
| Family screens | `AlertsBanner.tsx`, `AlertsPage.tsx` | Unacknowledged alerts on the dashboard (three shown, red flags first), history with call status, and a demo control for a 2 or 60 minute grace period |
| Server function | `supabase/functions/place-alert-call` | AgentPhone call for one alert. Not deployed or connected |

The call says only: "This is an automated call from Vitalyn. Please open your Vitalyn family dashboard. This is not an emergency service."

The server function accepts a signed-in user's token and an alert id, nothing else. It looks the alert up under that user's database permissions, picks the linked family member's number itself and sends the fixed message. It is a dry run (no call, nothing written) unless `AGENTPHONE_LIVE_CALLS` is `true`; secrets come from `AGENTPHONE_API_KEY` and `AGENTPHONE_AGENT_ID`. It applies the same cooldown rule as the website, and keeps at least 5 minutes between those calls whatever the settings say.

**How to try it**

1. Run `npm run dev`, sign in as the family member and use "Reset demo data".
2. Open the Alerts tab and choose "2 minutes (quick demo)". Doses that were due at the reset lapse about two minutes after it.
3. Each lapsed dose appears once on the dashboard and the Alerts tab. One shows a mocked call; any others raised with it show that the cooldown held them back.
4. Reload, or open a second tab: no alert or call is added.

**Known limits**

- Every call in the website is mocked. No real call has been placed, and the server function has only been tested against fake responses; its database requests have not been run against a Supabase project. Connecting an account is tracked in [issue #20](https://github.com/Raghavsk24/Vitalyn/issues/20).
- Missed doses are noticed only while the website is open and signed in somewhere. Server-side alerts are in review (4.8, [issue #18](https://github.com/Raghavsk24/Vitalyn/issues/18)).
- Call limits cannot be guaranteed yet: the browser store does not lock simultaneous writes on every browser, and the database lets the patient's session change call records. A fix is in review (4.7); [issue #19](https://github.com/Raghavsk24/Vitalyn/issues/19) is closed but `main` still has this limit.
- The database rules do not let family change the grace period. A fix is in review (4.7); [issue #21](https://github.com/Raghavsk24/Vitalyn/issues/21) is closed but `main` still has this limit.
- A held-back alert is never called later. This includes a second red flag raised within the cooldown after a red-flag call; it still appears on the dashboard.
- Calls go to the first linked family member with a phone number; there is no fallback to a second one.
- Vitalyn cannot contact emergency services.

### 4.6 Correcting a dose record

**Status:** in review, not on `main` ([pull request #28](https://github.com/Raghavsk24/Vitalyn/pull/28))

- The patient can undo "I took it" or a skip for 10 minutes. The dose goes back to waiting, with a warning not to take it again if it was already swallowed. If its time has run out, the alert rules mark it missed.
- A missed dose, or one past its time, can be recorded as already taken for 24 hours after it was due, with a second tap to confirm. The screen says not to take any medicine now.
- The dose keeps what it said before and when it was corrected. Family see this on the dashboard (today's doses) and on the dose's alert.
- Alerts and calls already made are kept, so family still acknowledge them. No second alert is raised for the same dose, and the server places no call for an alert whose dose is no longer missed.
- Only the patient can correct a record.
- Checked in a desktop browser at 375px: undo, recording a missed dose as taken late, and the family dashboard showing both corrections. Not tried on a real phone.

### 4.7 Server rules (Supabase)

**Status:** in review, not on `main` ([pull request #28](https://github.com/Raghavsk24/Vitalyn/pull/28))

Apply every file in `supabase/migrations/` in order before running the website against a project.

| Migration | What it does |
|---|---|
| `0004_server_calls.sql` | Users can only read and acknowledge alerts; call consent; `claim_alert_call` |
| `0005_family_grace_period.sql` | Family can change the grace period and no other setting |
| `0006_server_doses.sql`, `0007_schedule_doses.sql` | The database creates the next 7 days of doses every hour on the patient's time zone, which their browser reports on sign-in |

**Call safeguards.** The database function `claim_alert_call` decides and records each call in one transaction: the website's cooldown rule (at least 5 minutes), at most 6 missed-dose calls and 10 calls in all per patient in 24 hours, a dose or check-in that still supports the alert, and a family number with recorded, verified consent.

**Known limits**

- Tested against an embedded Postgres only. Migrations `0004` to `0007` have not been applied to a real project, and concurrent claims have not been tried with parallel connections.
- There is no consent screen, number verification is a manual server-side step, and nothing in database mode invokes the call function ([issue #20](https://github.com/Raghavsk24/Vitalyn/issues/20)).

### 4.8 Supabase store and server-side alerts

**Status:** in review, not on `main` ([pull request #26](https://github.com/Raghavsk24/Vitalyn/pull/26))

| Area | Notes |
|---|---|
| Store (`src/data/supabase`) | Same `DataStore` interface backed by the database; live updates through Realtime with a reload every minute as a fallback. A refused write reloads the server's data and shows a warning |
| Sign-in | Email and password, used when `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are set; otherwise the offline demo is unchanged |
| Server alerts (`0002`, `0003`) | A scheduled job marks lapsed doses missed and raises alerts each minute; a trigger raises red-flag alerts |

**Known limits**

- Two devices staying in sync has not been checked by hand, and the sign-in page has only a render test.
- In database mode no calls are placed or mocked.
- The store loads 14 days of dose history and the latest 200 check-ins and alerts.

### 4.9 3D-printable pill organizer

**Status:** in review ([pull request #29](https://github.com/Raghavsk24/Vitalyn/pull/29))

A one-piece, four-color tray of 14 compartments (7 days by morning and evening) with a phone stand, about 180 × 144 × 79 mm. It has no electronics, sensors or locking: "smart" refers to its use with the website on the phone it holds.

![Front view of the organizer with labelled parts](organizer-3d/pill-organizer-front.png)

![Back view showing the backrest and charging cable opening](organizer-3d/pill-organizer-back.png)

**Interactive 3D model:** download [`organizer-3d/pill-organizer.html`](organizer-3d/pill-organizer.html) and open it in a browser to rotate, zoom and toggle labels. It works offline. GitHub shows the file's source, not the model.

| # | Part | Details |
|---|---|---|
| 1 | Pill compartments (14) | 22 × 25 × 18 mm inside, curved floors at front and back |
| 2 | Day labels | MON to SUN behind the compartments |
| 3 | AM / PM row labels | AM is the back row, PM the front row |
| 4 | Logo nameplate | Raised Vitalyn logo on a white inlay |
| 5 | Tray body | Sky blue, 1.6 mm walls |
| 6 | Phone slot | 18 mm wide, sized for an iPhone 12 in a thick case |
| 7 | Phone backrest | Leans back 20°, 100 mm wide |
| 8 | Charging cable opening | Through the slot floor and out the back |

| Files | Contents |
|---|---|
| `cad/src/pill_organizer.scad` | Parametric OpenSCAD model |
| `cad/assets/` | Logo outlines |
| `cad/stl/smart_pill_organizer_full_print/` | One STL per color (blue, green, white, navy); import together as parts of one object. Needs a multi-material printer |
| `cad/stl/tests/` | One-day fit test and phone slot test |
| `docs/organizer-3d/` | Labelled viewer and images; after re-exporting the STLs run `python docs/organizer-3d/build.py` and retake the images |

The images are screenshots of the viewer opened with `?view=front&still` and `?view=back&still` at 1200 × 800.

**Known limits**

- Prototype only: not food-safe or medical grade.
- The compartments are open; there is no lid.
- STLs are committed and must be re-exported by hand when the model changes.

## 5. Build order

1. Done: foundation, then medication schedule, family dashboard and alerts merged into `main`.
2. Next: review and merge #22 (patient check-in).
3. Then #26 (Supabase store), then #28 (fixes) after resolving its conflicts. Pull requests #22, #28 and #29 all touch this document, so expect conflicts here too.
4. Merge #29 (organizer) at any point.
5. After #26 and #28: apply the migrations to the Supabase project and run the two-device checks.

Demo script: family adds a medication, the patient checks in and takes the dose, the dashboard updates, a second dose lapses, and the family sees one alert and one mocked call.

## 6. Later phases

| Order | Work | Notes |
|---|---|---|
| 1 | Connect Supabase and deploy to Vercel | Store and server rules in review (4.7, 4.8); applying them to a project and deploying remain ([issue #13](https://github.com/Raghavsk24/Vitalyn/issues/13)) |
| 2 | Live AgentPhone calls | Safeguards in review (4.7). Needs an account, a number and a consent screen; test with your own number; AgentPhone cannot call 911 ([issue #20](https://github.com/Raghavsk24/Vitalyn/issues/20)) |
| 3 | Health data | Sample data first, then Apple Health export upload; simple anomaly rule |
| 4 | Pill organizer | Designed, in review (4.9) |
| 5 | Voice agent | Browser speech in and out, Gemma 4 through a server function, tap fallback; daily questions and a weekly 3-word recall. Google's free tier bars personal information and medical advice, so it is for made-up data only |
| 6 | Documents the agent can refer to | Family uploads documents; short ones go straight into the prompt, search is added when they grow |

# Vitalyn feature specifications

The only planning document for Vitalyn. Each feature owns one subsection of section 5 and keeps it current.

## 1. Where the project is

As of December 17, 2026.

Vitalyn helps adults aged 65 and older keep up with their medicines and lets their family, mainly their adult children, see how they are doing. It has two parts: the Vitalyn smart pill organizer (a 3D-printed tray with a phone stand) and this website, which the patient uses on the phone in that stand and family members use on any device.

The first phase built a prototype on made-up demo accounts: medication scheduling, tap check-ins and a dose guide, a family dashboard, missed-dose and red-flag alerts with mocked calls, dose corrections, an optional Supabase backend and the organizer CAD model. All of it is on `main`.

The current phase turns the prototype into a public-facing website. Its main work is merged: the landing page, public accounts, the family and patient dashboards, the health experts and the Health data screen. What is left is in section 5.12 and the last row below.

| Work | Branch | Status |
|---|---|---|
| Specification, Tailwind and shadcn/ui foundation | `feat/ui-foundation` | Merged |
| Landing page | `feat/landing-page`, then `feat/landing-redesign`, `feat/landing-walkthrough` and `feat/landing-simplify` | Merged |
| Public accounts; demo data removed | `feat/public-accounts`, `feat/auth-pages` | Merged |
| Family health dashboard and synthetic data | `feat/health-dashboard` | Merged |
| Patient companion screen | `feat/patient-companion` | Merged |
| Patient dashboard and health experts | `feat/patient-dashboard` | Merged |
| Finishing the website | `feat/finish-website` | Merged |
| Signed-in redesign around the voice agent, My medicines and dispenser setup | `feat/dashboard-redesign`, `feat/dashboard-polish` | Merged |
| Health data screen with ten topics and a rule checklist | `feat/health-data`, `feat/health-rule-checklist` | Merged |
| Experts that reply with Gemma | `feat/gemma-experts` | Merged |
| Talk to Vitalyn | `feat/talk-to-vitalyn` | Merged |
| Apply the backend to the live Supabase project and Vercel | none (configuration) | Migrations and Vercel variables done; settings and live testing remain ([issue #32](https://github.com/Raghavsk24/Vitalyn/issues/32)) |

## 2. Requirements for this phase

1. Remove all demo data, sample accounts and the demo sign-in from the website.
2. Make the website ready for real users: sign up, sign in, and linking family members to a patient.
3. A landing page that shows what Vitalyn is, with clean, cartoon-style illustrations of people aged 65 or older using it.
4. Present the two core features: the smart pill organizer and the AI voice agent. The voice agent is partly built in this phase: the patient can talk or type to Vitalyn and to health experts (sections 5.6 and 5.9).
5. A family dashboard with the data a wearable (Apple Watch) collects and insights from voice agent conversations. Both are synthetic in this phase.
6. Two roles after sign-in: the patient gets the companion screen on the organizer's phone; family members get the dashboard.
7. Build every screen with React, Tailwind CSS and shadcn/ui. No hand-written CSS files per feature.

### Honesty and safety limits

Every public page must respect these.

- Vitalyn is an early product, not a medical device. It gives no diagnosis or medical advice and cannot contact emergency services.
- The organizer is a plain printed tray: no sensors, electronics or lock. The website cannot confirm that pills were swallowed.
- The voice agent gives guidance only; it does not diagnose. Its replies come from Google's Gemma only when the website is built with `VITE_EXPERT_AI=true` and the patient agrees; otherwise they are fixed text. Voice check-ins that record what the patient says are not built.
- No wearable is connected. All health readings and conversation insights shown are synthetic and every view of them is labelled "Sample data".
- Do not claim end-to-end encryption, HIPAA compliance, certifications, testimonials, user counts or clinical results.
- No automated phone calls are placed.

## 3. Design

The colors are those of the organizer (`cad/src/pill_organizer.scad`).

| Token | Value | Use |
|---|---|---|
| Navy | `#282938` | Text, primary buttons (white text) |
| Sky blue | `#A7CDEF` | Surfaces, highlights, charts |
| Green | `#6EC293` | Positive states, accents (navy text, never white) |
| White | `#FFFFFF` | Cards and page background |

- Modern and minimal: thin borders, small radius, little or no shadow, no glow, compact padding.
- Subtle background animation on the landing page; all motion stops under `prefers-reduced-motion`.
- Light theme only.
- WCAG AA contrast, visible keyboard focus, base text at least 16px (18px on patient screens), touch targets at least 48px on patient screens (on wider screens see section 5.6), usable at 360px wide with no sideways scrolling.

## 4. Architecture and layout

| Part | Choice |
|---|---|
| Web app | React 19, TypeScript, Vite, React Router |
| UI | Tailwind CSS, shadcn/ui, lucide icons, Motion for animation, Recharts for charts |
| Tests | Vitest and Testing Library; database rules against an embedded Postgres |
| Data | `DataStore` interface. Production uses Supabase (Postgres with row-level security). Without Supabase settings, the development server keeps accounts in the browser, starting empty |
| Hosting | Vercel |

```text
src/
  app/              routing, shell, role guard
  components/ui/    shadcn/ui components
  components/       other shared components
  lib/              small shared helpers
  data/             types, DataStore, Supabase store, React hooks
  features/
    landing/        public landing page and illustrations
    auth/           sign up, sign in, family linking, privacy page
    family/         family dashboard shell
    health/         wearable data and conversation insights
    alerts/         alerts and call rules
    medications/    schedule management and the pill dispenser view
    patient/        My medicines: today's doses, check-ins, dispenser setup
    experts/        twelve cartoon health experts, Gemma replies, speech
    voice/          Talk to Vitalyn, the patient's dashboard
    profile/        welcome questions, settings, documents (browser only)
data/               generator and generated sample health data
supabase/           migrations, server functions (alert calls, expert replies), database tests
cad/                pill organizer model and STLs
docs/               this document and the organizer 3D viewer
```

### Routes

| Route | Who | Page |
|---|---|---|
| `/` | Everyone | Landing |
| `/login`, `/signup` | Signed out | Accounts |
| `/forgot-password`, `/reset-password` | Everyone | Password reset |
| `/patient/welcome` | Patient | First-time questions, without the app frame |
| `/patient` | Patient | Dashboard: Talk to Vitalyn (sends a patient who has not finished the welcome questions to `/patient/welcome`) |
| `/patient/medicines` | Patient | My medicines |
| `/patient/health`, `/patient/health/:topicId` | Patient | Health data and one topic |
| `/patient/experts`, `/patient/experts/:expertId` | Patient | Health experts |
| `/patient/settings` | Patient | About you, medical history, documents, My family |
| `/family` | Family | Dashboard |
| `/family/*` (any other address) | Family | Redirects to `/family` |

Unknown addresses go to `/`. The development server also answers `/api/expert-reply` (see section 5.6).

## 5. Features

### 5.1 UI foundation (`feat/ui-foundation`)

**Status:** merged

- Tailwind CSS and shadcn/ui with the theme from section 3, and every package the other branches need.
- Folder layout and routes from section 4, with a placeholder for each page still to be built.
- Shared components of the first phase rebuilt on shadcn/ui so existing screens keep working.
- Check-ins can hold an optional note from the patient of up to 1000 characters (migration `0008_checkin_notes.sql`), saved with `addCheckInNote` from `@/data` and shown to family. A note on its own does not count as skipped questions. The patient screen for writing one belongs to section 5.5.

Conventions for the other branches:

- Theme tokens and global styles live in `src/index.css`. Its first-phase class names and `--color-*` variables exist only for screens not yet moved to Tailwind.
- shadcn/ui is in `@/components/ui`; the app-level `Page`, `Card`, `Button`, `ButtonLink`, `StatusBadge` and `Placeholder` are in `@/components`.
- Screens inside the app shell get default heading, paragraph and plain list styles, which utility classes override. The landing page is outside the shell.
- Patient routes get 18px text and 48px shadcn/ui controls automatically.
- The landing, sign-up and privacy pages also run on Supabase before anyone signs in, when there is no data store, so they must not use the data hooks unless the routing changes.

**Done when:** tests and the build pass, existing screens still work, and the other four branches can be built without editing shared files.

### 5.2 Landing page (`feat/landing-page`)

**Status:** merged (redesigned by `feat/landing-redesign`, `feat/landing-walkthrough` and `feat/landing-simplify`)

- Full-width header with Home, Problem and How it Works tabs (the one for the section in view is highlighted), "Sign in" and a green "Get started". On scroll it becomes a pill floating just below the top.
- Hero with the name, one sentence about the device, a quiet row naming four features (Healthcare IoT, Pill Tracking, AI Diagnosis, Emergency Alerts), sign in and get started, and an animated scene of the finished device on its stand (`src/features/landing/demo`).
- Problem: three figures about family caregivers, older adults living alone and drug-related hospital stays, each with supporting facts. How it Works: four parts (Smart Pill Organizer, AI-Assisted Healthcare, Remote Health Monitoring, Emergency Alerts). The footer is the logo only. The separate Demo section was removed.
- The page shows the finished product, so it departs from the honesty limits in section 2. The readings on the pictured screen are invented and not labelled as sample data.
- Under `prefers-reduced-motion` the device scene stays still.
- Everything lives in `src/features/landing`. The level-one heading stays "Vitalyn", which the routing tests expect.

**Done when:** the page reads correctly at 360px and desktop widths, all links work, and motion respects the reduced-motion setting.

### 5.3 Public accounts (`feat/public-accounts`)

**Status:** merged

- Sign up with name, email, password, role (patient or family); sign in and sign out. When Supabase asks for email confirmation, the website says so and can send the link again.
- A patient makes an invite code under "My family" on the Settings screen (`/patient/settings`): single use, valid 30 minutes, replacing any earlier one. A family member without a patient is asked for a code on every family screen. One family account follows one patient; a patient can have several, sees their names and email addresses and can remove them.
- Migration `0009_public_accounts.sql`: the database creates profiles from the sign-up details and users cannot insert them or change their id or role; codes have 50 random bits and are stored hashed; wrong codes are limited to 5 an hour and 20 a day per account; links are made only by redeeming a code; removing one ends access at once, cancels any open code and withdraws that person's call consent.
- Migration `0010_realtime_without_deletes.sql`: Realtime publishes inserts and updates only, because row-level security is not applied to delete events. Another device therefore shows a deletion, such as a removed medicine or family link, at its next reload: within about a minute while the page is open, or when it is next brought into view or back online. Row-level security cuts a removed person's access immediately; only what their open page already shows lingers. The device that deletes reloads right after its own change.
- The privacy page that once stated what is stored and who sees it was removed in the signed-in redesign; the account menu now holds sign out and account deletion.
- `/login` and `/signup` are a single centered card with a Back link, a switch between signing in and signing up, and email as the only way in. They are outside the app shell and show no limits list, safety notice or privacy link, and the development server shows no warning banner. Sign-up still sends the limits acknowledgement that the database requires.
- The demo sign-in, seeding, reset control and demo notices are gone. The made-up records in `src/data/seed.ts` are used by tests only and are not part of builds.
- Without Supabase settings the development server keeps accounts in the browser (`src/data/local`), and a production build says accounts are "not set up yet" and stores nothing.
- `vercel.json` serves the website for direct links.
- Password reset and account deletion came with section 5.7.

**Done when:** on the development server a new patient and family member can sign up, link and reach their own screens with no pre-existing data, and the database tests show an unlinked family member sees nothing.

### 5.4 Family health dashboard (`feat/health-dashboard`)

**Status:** merged

`data/` holds a deterministic generator, its JSON output (35 days) and a README saying the data is invented. The website imports only the JSON.

| Group | Apple Watch data |
|---|---|
| Heart | Heart rate (BPM), resting and walking averages, heart rate variability, ECG result, irregular rhythm and high or low heart rate notifications, cardio fitness (VO2 max) |
| Breathing and body | Blood oxygen, respiratory rate, wrist temperature overnight, sleep apnea notifications |
| Sleep | Duration and stages (REM, core, deep, awake) |
| Mobility and safety | Falls, walking steadiness, walking speed, step length, double support time, walking asymmetry |
| Activity | Steps, distance, active energy, exercise minutes, stand hours, flights climbed |
| Environment and mind | Noise exposure, time in daylight, mindful minutes |
| Blood pressure | **The watch does not measure blood pressure.** It can notify of possible hypertension. Systolic and diastolic readings come from a separate cuff recorded in Apple Health, and the dashboard says so |

- `/family` shows the family's own records first (today's doses, seven-day adherence, check-ins with patient notes, alerts), marked "Your records", then the sample health data in tabs, one for each group above plus an overview and conversations.
- Overview: summary cards and notable changes. The rules compare the last 7 days with the days before, are stated on screen and are not medical limits; notifications and falls of the last 7 days are listed too.
- Each trend chart has a sentence and a table of daily values for screen readers. Chart code loads on demand.
- Sample data is stored as days before today, so it always ends yesterday. It describes an invented person and is shown to every family account, linked or not. The patient's Health data screen (section 5.8) uses the same data.
- Conversation insights (mood, sleep, appetite, pain, concerns, follow-ups) from synthetic transcripts, labelled as a preview of a voice agent that does not exist yet.
- A family member sees the health dashboard only: `/family` is their single screen and its navigation has one entry. `/family/medications`, `/family/alerts` and any other `/family/...` address redirect to `/family`. Open alerts are listed in full in the banner above the records, and the "Alert settings" section at the foot holds the family phone number, what a call would say and the grace period. This restriction is in the interface only; database access rules are unchanged. The medication schedule screen is no longer reachable by the family.
- The medications and alerts pages use Tailwind and shadcn/ui; the three feature CSS files are gone. The organizer card now matches the design in `cad/` ([issue #35](https://github.com/Raghavsk24/Vitalyn/issues/35)).
- Everything synthetic is meant to be labelled "Sample data"; the signed-in redesign dropped that label from the screens, so it is not shown now (section 5.12).

**Done when:** a linked family member sees every group above, labelled, at 360px and desktop widths.

### 5.5 Patient companion (`feat/patient-companion`)

**Status:** merged (now "My medicines" at `/patient/medicines`, section 5.11)

- Phone-first screen for the organizer's phone stand: the dose due now, with the rest of today listed below and the existing corrections.
- For a due dose the tap check-in comes first, so the fall, dizziness or chest pain question is on the main path. "Skip and show my medicine" is there at every step: the check-in never blocks medication. Once answered or skipped, it is not asked again for those doses.
- The medicine screen shows a diagram of the organizer with the compartment marked (laid out as the printed tray: AM row next to the phone, Monday to Sunday), "I took it" and skip (skipping a dose takes a second tap).
- The "Write a note" screen and the voice placeholder were removed in the signed-in redesign. Family still see check-in notes, but the website has no screen where a patient writes one (`addCheckInNote` in `@/data` remains). Talking to Vitalyn is section 5.9.
- Emergency advice for red flags stays.
- With no medicines yet, the screen says so and who can add them.

**Done when:** a due dose goes from check-in to taken at 360px, and a note written by the patient appears for family.

### 5.6 Patient dashboard and health experts (`feat/patient-dashboard`, `feat/dashboard-redesign`, `feat/dashboard-polish`, `feat/gemma-experts`)

**Status:** merged

- The signed-in app has its own full-width frame (`src/app/AppFrame.tsx`): a collapsible side panel (a row above the screen on a phone) and an account menu with sign out and account deletion. The patient's panel lists Dashboard, My medicines, Health Experts, Health data and, at the foot, Settings. The family panel lists only Dashboard (section 5.4).
- The patient's Dashboard is Talk to Vitalyn (section 5.9).
- Compact, clean styling in the brand colors. The 18px text and 48px targets of section 3 apply to patient screens on phones; wider screens use 16px text and 40px controls.
- Health Experts: twelve cartoon doctors (Memory and Alzheimer's, Blood Pressure, Back Pain, Depression, Diabetes, Heart Health, Arthritis, Sleep, Vision, Hearing, Balance, Breathing). Choosing one opens a page where the patient speaks or types a problem.
- Every expert has fixed guidance written in `src/features/experts/experts.ts`: steps, who to talk to, and urgent-help advice that is always on screen, with 988 for depression.
- Gemma replies are off unless the website is built with `VITE_EXPERT_AI=true`. Then, once the patient agrees on the consent card (kept in this browser), the last turns of the talk go to Google's Gemma through `supabase/functions/expert-reply`, which holds `GEMINI_API_KEY` as a function secret. The development server answers `/api/expert-reply` itself with the key from `.env.local`. When Gemma is off or cannot be reached, the fixed guidance is shown. The [Gemini API terms](https://ai.google.dev/gemini-api/terms) bar personal information on the free tier and use for medical advice, so check them before real patients use it.
- Speech recognition and reading aloud use the browser's own speech service (`useVoice`), which may send audio to its maker.
- Nothing from an expert talk is saved to the database or sent to family.
- Not included: dashboard updates and family texts from an expert talk.

**Done when:** a patient can open each expert, ask by voice or text and see a reply at 360px and desktop widths, and stored data is unchanged.

### 5.7 Finishing the website (`feat/finish-website`)

**Status:** merged

- Landing page: Problem and How it Works, later redesigned (section 5.2).
- Password reset: "Forgot password?" on sign-in, the same answer for any address, and `/reset-password` for the emailed link, which explains an expired or used link. The development server says reset is not available.
- Account deletion: a confirmed "Delete account" item in the account menu for anyone signed in (`delete_my_account`). A patient's records go with the account; a family member's deletion leaves them.
- Family phone number: added and removed on the `/family` dashboard with agreement, in international form (`set_my_phone`, which records or withdraws call consent). Without any number, alerts say no call was placed instead of recording a failure. Numbers are not verified and live calls remain out of scope. The form now sits in the "Alert settings" section at the foot of the `/family` dashboard.
- A note is shown as saved only once the server has accepted it; otherwise the typed text stays for another try.
- Grace period choices are 30, 60 and 120 minutes.
- Signed-in screens and the Supabase client load separately from the landing page.
- The first-phase class names, variables and form and table defaults are gone.
- Migration `0011_phone_and_account_deletion.sql` must be applied to the live project (tracked in [issue #32](https://github.com/Raghavsk24/Vitalyn/issues/32)).

**Done when:** tests and the build pass without a size warning, and the new screens read correctly at 360px and desktop widths.

### 5.8 Patient Health data (`feat/health-data`, `feat/health-rule-checklist`)

**Status:** merged

- `/patient/health` shows ten topic tiles, each in its own color with its latest value and a small trend line: heart rate, heart rhythm and fitness, blood pressure, sleep, breathing and body, walking, falls and balance, activity, environment and mind, and conversations. A tile opens `/patient/health/:topicId`.
- Below the tiles, a checklist lists every notable-change rule from section 5.4, ticked when the sample data meets it, with a count such as "3 of 9 met" (there are nine rules). A rule without enough readings is marked as such.
- The data is the sample data of section 5.4. The screen replaced the earlier "My family" screen; the invite code moved to Settings.

**Done when:** every tile opens its topic and the checklist matches the rules shown on the family overview.

### 5.9 Talk to Vitalyn (`feat/talk-to-vitalyn`)

**Status:** merged

- The patient's Dashboard (`/patient`) is a large circle to press and speak to, with a box to type instead. The circle moves with the microphone's loudness; nothing is recorded or sent for that.
- What the patient says goes to Vitalyn through the same Gemma setting and consent as the experts (section 5.6). When Gemma names a matching expert, the patient is taken to that expert's page with what they said, which is asked there at once. Otherwise Vitalyn's reply is read aloud, and the microphone comes back for someone who spoke.
- Without `VITE_EXPERT_AI=true`, or when Gemma cannot be reached, the screen says so and links to the list of experts.
- What the patient says aloud can be saved as a note family can see (section 5.13). Not included: structured voice check-ins and insights for family from them.

**Done when:** a patient can talk or type, be handed to an expert, and still reach the experts by hand when Gemma is off.

### 5.10 Profile, welcome questions and documents

**Status:** merged

- A patient who has not finished the welcome questions is sent from the Dashboard to `/patient/welcome`: name, where they live, age, medical history (tap-to-pick conditions plus free text) and documents. Every step can be skipped.
- Settings (`/patient/settings`) changes those details, adds medical documents (up to 10 MB each) and holds "My family" with the invite code and linked family.
- Details and the list of documents are stored in this browser only (`localStorage`, key `vitalyn.profile.<user id>`), because the database has no tables for them. File contents go to IndexedDB, or last until the page closes without it. They do not follow the patient to another device and family cannot see them.

**Done when:** the details survive a reload, and a patient can add and remove a document.

### 5.11 My medicines and dispenser setup (`feat/dashboard-polish`)

**Status:** merged

- `/patient/medicines` is the companion screen of section 5.5. With no medicines it says so and offers setup.
- Setup has two steps: add medicines by searching a built-in list (`catalog.ts`) with an amount, then fill the 14 compartments of the weekly organizer (Monday to Sunday, morning and evening) with them. The week is shown as 14 tiles; saving writes medication records through the same schedule rules as the family's Medications page (`dispenser.ts`).
- The family can no longer add or stop medicines: `/family/medications` redirects to `/family` (section 5.4).

**Done when:** a patient with no medicines can add some, place them in compartments and see them in today's list.

### 5.12 Not in this phase

- A voice agent that runs structured check-ins, and one that is cleared for personal or medical information: Gemma on Google's free tier does not allow it ([issue #34](https://github.com/Raghavsk24/Vitalyn/issues/34)).
- Reading real Apple Watch data. A website cannot read Apple Health; it needs an iPhone app ([issue #33](https://github.com/Raghavsk24/Vitalyn/issues/33)).
- Live phone calls ([issue #20](https://github.com/Raghavsk24/Vitalyn/issues/20)): the website side is built (section 5.13), but no AgentPhone account is connected and `place-alert-call` is not deployed. Shipping any Gemma or AgentPhone key is out of scope: both are bring-your-own-key.
- Putting the patient's profile and documents in the database.
- A screen for the patient to write a note for family, and the "Sample data" labels of section 2.
- Settings and live testing of the live Supabase project ([issue #32](https://github.com/Raghavsk24/Vitalyn/issues/32)).

### 5.13 Phone calls and voice agent with your own keys (`feat/bring-your-own-keys`)

**Status:** in review ([issue #20](https://github.com/Raghavsk24/Vitalyn/issues/20), [issue #34](https://github.com/Raghavsk24/Vitalyn/issues/34))

No Gemma or AgentPhone key is part of this repository. Anyone who clones it sets their own in `.env.local` and as Supabase function secrets (`.env.example`, README).

Alert phone call:

- With Supabase and `VITE_ALERT_CALLS=true`, the website sends `place-alert-call` only `{ alertId }` with the user's access token for each unacknowledged alert that has no call record. It never writes `alert.call` in this mode, because the function claims the alert itself (a website write would make every request `already_claimed`). Asking again is safe: the function never claims twice. A request that could not reach a decision is repeated after 5 minutes.
- Without Supabase, or without the flag, the mock caller records a mocked call as before.
- The alerts screen shows the recorded call status, and for an alert with no record, what the function said in this session (for example a dry run).
- Unchanged safeguards: one call per alert, cooldown and daily limits, verified recorded consent, fixed message with no health details, dry run unless `AGENTPHONE_LIVE_CALLS` is exactly `true`.
- Numbers are still not verified by the website; a cloner marks their own number verified in SQL (README).

Voice agent:

- Talk to Vitalyn and the experts use browser speech and Gemma, through the local development route or the `expert-reply` function. `VITE_EXPERT_AI_LOCAL=true` keeps the local route on the development server when Supabase is on.
- With no key on the server the screen says Gemma has no API key and shows the fixed guidance. Typing and the topic buttons work with or without a microphone or a key.
- The patient agrees once before the microphone is first used, and separately before anything goes to Gemma.
- What the patient says aloud is saved with `addCheckInNote` ("Told Vitalyn: ..."), shown to family, never a red flag. Typed text is not saved. A hand-over from Vitalyn to an expert does not save the words twice.
- The model never diagnoses or advises on medicines, and urgent-help advice stays. Keys are never stored or logged.
- Not tested with a live key or a real phone call.

**Done when:** tests with mocked services pass for the call request flow, the missing-key state, the microphone agreement and the saved note.

### 5.14 Live backend runbook ([issue #32](https://github.com/Raghavsk24/Vitalyn/issues/32))

Everything below is done by the owner on the live services; the repository cannot do it. Tick each item only after checking it.

1. **Migrations.** In the Supabase dashboard (Database, Migrations) or with the Supabase MCP `list_migrations`, find which of `supabase/migrations/0001`-`0011` are recorded. As of issue #32, `0001`-`0010` are applied and `0011_phone_and_account_deletion.sql` is not. Apply only the missing files, in file-name order, in the SQL editor. Do not run `supabase db push` against the live project: its history uses timestamp versions (for example `20261203225100`), so the CLI would treat every file as new and fail with "already exists". Afterwards check that `set_my_phone` and `delete_my_account` exist and that Database, Cron Jobs lists `raise-missed-dose-alerts` (every minute) and `create-upcoming-doses` (minute 5 of every hour), both active.
2. **Vercel variables.** Project settings, Environment Variables: `VITE_SUPABASE_URL` (the project address, `https://<ref>.supabase.co`, no path) and `VITE_SUPABASE_PUBLISHABLE_KEY` (the publishable key, never `service_role` or a secret key), for Production and Preview. Leave `VITE_EXPERT_AI` empty unless the `expert-reply` function is deployed. The website ignores a malformed address or a secret key, logs why in the browser console and shows "Accounts are not set up yet".
3. **Redeploy.** `VITE_` values are fixed at build time, so redeploy Production after any change to them. Open `/login`: it must show the sign-in card, not a 404 (`vercel.json` serves the website for direct links).
4. **Auth settings.** Authentication, Providers: Email on, Confirm email on, minimum password length 8, CAPTCHA off. Authentication, URL Configuration: Site URL is the production address; Redirect URLs contain `https://<production address>/login` and `/reset-password`, `http://localhost:5173/login` and `/reset-password`, and, to test Preview deployments, `https://*-<team>.vercel.app/**`. A link to an address that is not listed falls back to the Site URL.
5. **SMTP.** Authentication, Emails, SMTP Settings: your own sender. Supabase's built-in sender is limited to a few emails an hour and only delivers to team members. Keep `{{ .ConfirmationURL }}` in the confirmation and reset templates.
6. **Prototype users.** Authentication, Users: delete the two made-up prototype users.
7. **Two-device check** (a patient on one device, a family member on another, both on the production address):
   - [ ] Sign up each; open the confirmation email on the same device and sign in.
   - [ ] Patient: My family, create an invite code. Family: enter it. The patient sees the family member's name and email.
   - [ ] Patient adds a medicine; the family device shows it without a reload within about a minute, usually at once.
   - [ ] Family changes the grace period; the patient's device shows it.
   - [ ] Patient removes the family member; the family device loses access at its next load.
   - [ ] The patient's device reported its time zone: `select time_zone from public.settings` is not null, and within an hour `public.doses` holds doses for the next 7 days.
   - [ ] Leave one dose untouched past the grace period with all tabs closed: it becomes `missed` and exactly one alert exists.

Not verifiable from the repository: whether Realtime delivers on the live project, the migrations' state on the live database, Auth and SMTP settings, and the `expert-reply` and `place-alert-call` functions, which are not deployed (live calls are issue #20).

## 6. Working rules

- Branches: start each piece of work from `main` on a new branch and target `main`. The branches in section 1 are merged. Keep the repository under 8 branches.
- **Nobody but the owner merges or pushes to `main`.** Merging to `main` deploys the website.
- Conventional Commits. One pull request per branch, with its automated and manual test results.
- Problems that need follow-up are filed as GitHub issues and closed by the pull request that fixes them.
- Each branch edits only its own folders and its own subsection of section 5 (and its row in section 1).
- Changes to the live Supabase project or Vercel are made only after review, each confirmed by the owner.

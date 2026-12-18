# Vitalyn feature specifications

The only planning document for Vitalyn. Each feature owns one subsection of section 5 and keeps it current.

## 1. Where the project is

As of December 3, 2026.

Vitalyn helps adults aged 65 and older keep up with their medicines and lets their family, mainly their adult children, see how they are doing. It has two parts: the Vitalyn smart pill organizer (a 3D-printed tray with a phone stand) and this website, which the patient uses on the phone in that stand and family members use on any device.

The first phase built a prototype on made-up demo accounts: medication scheduling, tap check-ins and a dose guide, a family dashboard, missed-dose and red-flag alerts with mocked calls, dose corrections, an optional Supabase backend and the organizer CAD model. All of it is on `main`.

The current phase turns the prototype into a public-facing website.

| Work | Branch | Status |
|---|---|---|
| Specification, Tailwind and shadcn/ui foundation | `feat/ui-foundation` | Merged |
| Landing page | `feat/landing-page` | In review |
| Public accounts; demo data removed | `feat/public-accounts` | Merged |
| Family health dashboard and synthetic data | `feat/health-dashboard` | In review |
| Patient companion screen and voice agent placeholder | `feat/patient-companion` | Merged |
| Patient dashboard and health experts | `feat/patient-dashboard` | Merged |
| Finishing the website | `feat/finish-website` | In review |
| Apply the backend to the live Supabase project and Vercel | none (configuration) | Migrations and Vercel variables done; settings and live testing remain ([issue #32](https://github.com/Raghavsk24/Vitalyn/issues/32)) |

## 2. Requirements for this phase

1. Remove all demo data, sample accounts and the demo sign-in from the website.
2. Make the website ready for real users: sign up, sign in, and linking family members to a patient.
3. A landing page that shows what Vitalyn is, with clean, cartoon-style illustrations of people aged 65 or older using it.
4. Present the two core features: the smart pill organizer and the AI voice agent. The voice agent is a **placeholder** in this phase.
5. A family dashboard with the data a wearable (Apple Watch) collects and insights from voice agent conversations. Both are synthetic in this phase.
6. Two roles after sign-in: the patient gets the companion screen on the organizer's phone; family members get the dashboard.
7. Build every screen with React, Tailwind CSS and shadcn/ui. No hand-written CSS files per feature.

### Honesty and safety limits

Every public page must respect these.

- Vitalyn is an early product, not a medical device. It gives no diagnosis or medical advice and cannot contact emergency services.
- The organizer is a plain printed tray: no sensors, electronics or lock. The website cannot confirm that pills were swallowed.
- The voice agent does not work yet. Say "coming soon". When built, it runs check-ins and records what the patient says; it does not diagnose.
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
    medications/    schedule management
    alerts/         alerts and call rules
    patient/        dashboard, medicine screens and voice agent placeholder
    experts/        health expert cards and placeholder replies
data/               generator and generated sample health data
supabase/           migrations, server functions, database tests
cad/                pill organizer model and STLs
docs/               this document and the organizer 3D viewer
```

### Routes

| Route | Who | Page |
|---|---|---|
| `/` | Everyone | Landing |
| `/login`, `/signup` | Signed out | Accounts |
| `/forgot-password`, `/reset-password` | Everyone | Password reset |
| `/privacy` | Everyone | What is stored and who sees it |
| `/patient` | Patient | Dashboard |
| `/patient/experts`, `/patient/experts/:expertId` | Patient | Health experts |
| `/family` | Family | Dashboard |
| `/family/medications`, `/family/alerts` | Family | Medications, alerts |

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

**Status:** in review

- Full-width header with Home, Problem, How it Works and Demo tabs and a green "Get started". On scroll it becomes a pill floating 30px below the top.
- Hero with the name, one sentence about the device, a quiet row naming four features (Healthcare IoT, Pill Tracking, AI Diagnosis, Emergency Alerts), sign in and get started, and a picture that plays by itself: an older woman takes her pills beside the finished device, whose screen shows an AI companion with heart, sleep, fitness and oxygen readings.
- Problem, How it Works and Demo are written within the honesty limits (section 5.7). The footer is the logo only.
- The page shows the finished product, so it departs from the honesty limits in section 2. The readings on the pictured screen are invented and not labelled as sample data.
- Under `prefers-reduced-motion` the picture stays still.
- Everything lives in `src/features/landing`. The level-one heading stays "Vitalyn", which the routing tests expect.

**Done when:** the page reads correctly at 360px and desktop widths, all links work, and motion respects the reduced-motion setting.

### 5.3 Public accounts (`feat/public-accounts`)

**Status:** merged

- Sign up with name, email, password, role (patient or family); sign in and sign out. When Supabase asks for email confirmation, the website says so and can send the link again.
- A patient makes an invite code under "My family" (`/patient/family`): single use, valid 30 minutes, replacing any earlier one. A family member without a patient is asked for a code on every family screen. One family account follows one patient; a patient can have several, sees their names and email addresses and can remove them.
- Migration `0009_public_accounts.sql`: the database creates profiles from the sign-up details and users cannot insert them or change their id or role; codes have 50 random bits and are stored hashed; wrong codes are limited to 5 an hour and 20 a day per account; links are made only by redeeming a code; removing one ends access at once, cancels any open code and withdraws that person's call consent.
- Migration `0010_realtime_without_deletes.sql`: Realtime publishes inserts and updates only, because row-level security is not applied to delete events. Another device therefore shows a deletion, such as a removed medicine or family link, at its next reload: within about a minute while the page is open, or when it is next brought into view or back online. Row-level security cuts a removed person's access immediately; only what their open page already shows lingers. The device that deletes reloads right after its own change.
- The privacy page states what is stored and who sees it.
- `/login` and `/signup` are a single centered card with a Back link, a switch between signing in and signing up, and email as the only way in. They are outside the app shell and show no limits list, safety notice or privacy link, and the development server shows no warning banner. Sign-up still sends the limits acknowledgement that the database requires.
- The demo sign-in, seeding, reset control and demo notices are gone. The made-up records in `src/data/seed.ts` are used by tests only and are not part of builds.
- Without Supabase settings the development server keeps accounts in the browser (`src/data/local`), and a production build says accounts are "not set up yet" and stores nothing.
- `vercel.json` serves the website for direct links.
- Not included: password reset and deleting an account from the website.

**Done when:** on the development server a new patient and family member can sign up, link and reach their own screens with no pre-existing data, and the database tests show an unlinked family member sees nothing.

### 5.4 Family health dashboard (`feat/health-dashboard`)

**Status:** in review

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
- Sample data is stored as days before today, so it always ends yesterday. It describes an invented person and is shown to every family account, linked or not.
- Conversation insights (mood, sleep, appetite, pain, concerns, follow-ups) from synthetic transcripts, labelled as a preview of a voice agent that does not exist yet.
- The medications and alerts pages use Tailwind and shadcn/ui; the three feature CSS files are gone. The organizer card now matches the design in `cad/` ([issue #35](https://github.com/Raghavsk24/Vitalyn/issues/35)).
- Everything synthetic is labelled "Sample data".

**Done when:** a linked family member sees every group above, labelled, at 360px and desktop widths.

### 5.5 Patient companion (`feat/patient-companion`)

**Status:** merged

- Phone-first screen for the organizer's phone stand: the dose due now, with the rest of today listed below and the existing corrections.
- For a due dose the tap check-in comes first, so the fall, dizziness or chest pain question is on the main path. "Skip and show my medicine" is there at every step: the check-in never blocks medication. Once answered or skipped, it is not asked again for those doses.
- The medicine screen shows a diagram of the organizer with the compartment marked (laid out as the printed tray: AM row next to the phone, Monday to Sunday), "I took it" and skip (skipping a dose takes a second tap).
- "Write a note" saves a problem or something about the day, without a dose, as a check-in note that family can see. The screen says notes are not watched in real time and shows who to call in an emergency. A note never counts as a tap check-in.
- Voice agent placeholder: clearly "coming soon", as text only, with no microphone or speech use. It shows where voice check-ins and "tell us about a problem" will happen.
- Emergency advice for red flags stays.
- With no medicines yet, the screen says so and who can add them.

**Done when:** a due dose goes from check-in to taken at 360px, and a note written by the patient appears for family.

### 5.6 Patient dashboard and health experts (`feat/patient-dashboard`)

**Status:** merged

- The patient view has its own full-width frame: a top bar with the logo and name, and a side panel (a row above the screen on a phone) with "Dashboard", "Health Experts" and "My family", then "Privacy" and "Sign out".
- Dashboard: a row of key readings labelled "Sample data", then the medicine screen of section 5.5 beside a large voice agent placeholder (below it on a phone). The one placeholder replaces the two smaller ones.
- Compact, clean styling in the brand colors. The 18px text and 48px targets of section 3 apply to patient screens on phones; wider screens use 16px text and 40px controls.
- Health Experts: cards for Memory and Alzheimer's, Blood Pressure, Back Pain and Depression.
- Placeholder only: choosing or typing a problem shows fixed sample guidance, who to talk to, and previews of a dashboard note and a family text. Nothing is read by an AI, saved or sent. Urgent-help advice is always on screen, with 988 for depression.
- `askExpert` in `src/features/experts/experts.ts` is where the real agent goes.
- Not included: a working agent, real dashboard updates and family texts.

**Done when:** a patient can open each expert and see a labelled sample reply at 360px and desktop widths, and stored data is unchanged.

### 5.7 Finishing the website (`feat/finish-website`)

**Status:** in review

- Landing page: Problem (three plain statements, no statistics), How it Works (four steps) and Demo (two still example screens with made-up details, and what Vitalyn cannot do).
- Password reset: "Forgot password?" on sign-in, the same answer for any address, and `/reset-password` for the emailed link, which explains an expired or used link. The development server says reset is not available.
- Account deletion: a confirmed button on `/privacy` for anyone signed in (`delete_my_account`). A patient's records go with the account; a family member's deletion leaves them.
- Family phone number: added and removed on `/family/alerts` with agreement, in international form (`set_my_phone`, which records or withdraws call consent). Without any number, alerts say no call was placed instead of recording a failure. Numbers are not verified and live calls remain out of scope.
- A note is shown as saved only once the server has accepted it; otherwise the typed text stays for another try.
- Grace period choices are 30, 60 and 120 minutes.
- On a phone the patient's medicine comes before the health readings.
- Signed-in screens and the Supabase client load separately from the landing page.
- The first-phase class names, variables and form and table defaults are gone.
- Migration `0011_phone_and_account_deletion.sql` must be applied to the live project.

**Done when:** tests and the build pass without a size warning, and the new screens read correctly at 360px and desktop widths.

### 5.8 Not in this phase

- A working voice agent (no model is chosen to run; Claude is ruled out, and Google's free Gemma tier does not allow personal or medical information; [issue #34](https://github.com/Raghavsk24/Vitalyn/issues/34)).
- Reading real Apple Watch data. A website cannot read Apple Health; it needs an iPhone app ([issue #33](https://github.com/Raghavsk24/Vitalyn/issues/33)).
- Live phone calls ([issue #20](https://github.com/Raghavsk24/Vitalyn/issues/20)).

### 5.9 Live backend runbook ([issue #32](https://github.com/Raghavsk24/Vitalyn/issues/32))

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

- Branches: the five in section 1. `feat/ui-foundation` targets `main`; the other four start from it and target it until it is merged. Keep the repository under 8 branches.
- **Nobody but the owner merges or pushes to `main`.** Merging to `main` deploys the website.
- Merge `feat/ui-foundation` first. Retarget the other four pull requests to `main` **before** deleting that branch, or GitHub closes them.
- Conventional Commits. One pull request per branch, with its automated and manual test results.
- Problems that need follow-up are filed as GitHub issues and closed by the pull request that fixes them.
- Each branch edits only its own folders and its own subsection of section 5 (and its row in section 1).
- Changes to the live Supabase project or Vercel are made only after review, each confirmed by the owner.

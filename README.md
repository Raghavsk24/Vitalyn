# Vitalyn

Vitalyn helps adults aged 65 and older keep up with their medicines, and lets their family, mainly their adult children, see how they are doing. It pairs a 3D-printed weekly pill organizer that holds a phone with a website that the patient uses on that phone and family members use on any device. The patient sees what to take and records how it went, so a missed dose or a reported fall reaches family as an alert. Vitalyn is an early product, not a medical device.

- **Live App:** https://vitalyn-gamma.vercel.app

<div align="center">

<img src="docs/organizer-3d/pill-organizer-front.png" alt="Front view of the Vitalyn pill organizer with labelled parts" width="49%">
<img src="docs/organizer-3d/pill-organizer-back.png" alt="Back view of the Vitalyn pill organizer showing the phone backrest and charging cable opening" width="49%">

</div>

## Tech Stack

<div align="center">

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white) ![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white) ![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)

![React Router](https://img.shields.io/badge/React_Router-CA4245?style=for-the-badge&logo=react-router&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-B73BFE?style=for-the-badge&logo=vite&logoColor=FFD62E) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white) ![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-000000?style=for-the-badge&logo=shadcnui&logoColor=white) ![Node.js](https://img.shields.io/badge/Node%20js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)

![Supabase](https://img.shields.io/badge/Supabase-181818?style=for-the-badge&logo=supabase&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white) ![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white) ![Python](https://img.shields.io/badge/Python-FFD43B?style=for-the-badge&logo=python&logoColor=blue) ![OpenSCAD](https://img.shields.io/badge/openscad-%23F9D72C.svg?style=for-the-badge&logo=openscad&logoColor=black&logoSize=auto)

![npm](https://img.shields.io/badge/npm-CB3837?style=for-the-badge&logo=npm&logoColor=white) ![Vitest](https://img.shields.io/badge/Vitest-%236E9F18?style=for-the-badge&logo=Vitest&logoColor=%23fcd703) ![Git](https://img.shields.io/badge/GIT-E44C30?style=for-the-badge&logo=git&logoColor=white) ![GitHub](https://img.shields.io/badge/GitHub-100000?style=for-the-badge&logo=github&logoColor=white)

</div>

## System Overview

```
 Family member (any device)                    Patient (phone on the printed organizer)
 medications · alerts · dashboard              due dose · check-in · notes · invite code
              │                                                   │
              └──────────────► React + Vite website ◄─────────────┘
                               (hosted on Vercel)
                                       │ Supabase client: sign in, read and write rows
                                       ▼ Realtime: inserts and updates back to open pages
          ┌─────────────────────────────────────────────────────────────────┐
          │  Supabase                                                       │
          │    Auth                  ──► patient and family accounts        │
          │    Postgres + RLS        ──► records visible only to linked users│
          │    pg_cron               ──► upcoming doses, missed-dose alerts │
          │    place-alert-call      ──► phone alerts (you deploy it)       │
          └─────────────────────────────────────────────────────────────────┘
                                       ┆ POST /v1/calls (only if live calls are turned on)
                                       ▼
                                   AgentPhone

 data/generate.ts ──► health-sample.json ──► health charts in the website
```

## How it Works

### Accounts and Family Linking

People sign up as either a patient or a family member, because each role gets its own screens. A patient makes an invite code under "Settings" ("My family"), and a family member enters it to see that patient. The code works once and expires after 30 minutes, so an old message with a code in it can't be used later.

The database enforces the rules, so the website is not the only thing protecting records:

- **Linking:** a link can only be made by redeeming a code, and codes are stored hashed.
- **Guessing:** each account is limited to 5 wrong codes an hour and 20 a day.
- **Access:** row-level security hides a patient's records from anyone who is not linked to them.
- **Removal:** the patient can remove a family member, which ends their access at once. What is already on that person's open page clears at its next reload.

Anyone signed in can also delete their own account from the account menu, and a patient's records are deleted with it.

### Medications and Check-ins

Family members add each medicine with its instructions, days of the week, and a morning or evening slot. Vitalyn keeps the next 7 days filled with doses, and editing the schedule only changes doses that are still untouched and in the future, so history stays as it happened.

On the patient's phone, a dose opens an hour before it is due. A short check-in asks how they feel, whether they ate, whether they had a fall, dizziness, or chest pain, and what they are struggling with. It can be skipped at every step, because a question should never stand between someone and their medicine.

Next, a diagram of the organizer marks the compartment to open, and the patient records the dose as taken or skipped. A wrong tap can be corrected, and family can see that it was. On My medicines, the patient searches for and adds their medicines, then places each in the morning or evening compartment of a weekday; the week is then shown as 14 tiles.

### Alerts and Calls

An alert is raised when a dose is still untouched after its grace period, which family can set to 30, 60, or 120 minutes, or when a check-in reports a fall, dizziness, or chest pain. With Supabase, the database raises these alerts itself, so they don't depend on anyone having the website open.

Each alert gets at most one call, and calls are spaced by a cooldown so that several missed doses don't ring a phone over and over. A red flag only waits for earlier red-flag calls, which keeps a missed dose from delaying it.

This repository has no AgentPhone key and places no real call by itself. Without Supabase, the website records a mocked call. On Supabase, the website asks the `place-alert-call` function to handle each alert the database raised (only when `VITE_ALERT_CALLS=true`), sending nothing but the alert id with the signed-in user's token. The function checks the user may see the alert, claims the alert's one call, picks a family number that has recorded and verified consent, applies the call limits, and records the result, which the alerts screen then shows (`queued`, `failed`, or `cooldown` with the reason). It stays a dry run, placing nothing and writing nothing, unless `AGENTPHONE_LIVE_CALLS` is exactly `true`. Its message is fixed and carries no names or health details, because anyone may answer the phone.

The calling path is unit-tested against fakes. It has not been run against a real AgentPhone account or a deployed Supabase project.

**Set up calls (your own keys)**

1. Create an AgentPhone account and a voice agent, and note the API key and agent id.
2. Deploy the function and set its secrets (the CLI is logged in and linked to your project):

   ```bash
   supabase functions deploy place-alert-call
   supabase secrets set AGENTPHONE_API_KEY=... AGENTPHONE_AGENT_ID=... VITALYN_ALLOWED_ORIGIN=https://your-site.example
   ```

   Supabase supplies `SUPABASE_URL` and `SUPABASE_ANON_KEY`; if your project does not, set them and `SUPABASE_SERVICE_ROLE_KEY` as secrets too. The service role key stays in the function and never gets a `VITE_` prefix. Add `--no-verify-jwt` if your project uses publishable keys; the function checks the session itself.
3. Set `VITE_ALERT_CALLS=true` in `.env.local` (and in Vercel), and restart the website.
4. A family member adds a phone number on the alerts screen and agrees. The function only dials a number whose consent is verified, and the website has no verification step yet, so once you have confirmed the number is yours, mark it in the SQL editor: `update public.call_consents set verified_at = now() where phone = '+12175550100' and withdrawn_at is null;`.
5. Try a dry run first: the alerts screen says no call was placed. For real calls, run `supabase secrets set AGENTPHONE_LIVE_CALLS=true`.

### Family Dashboard

The family dashboard shows the family's own records first: today's doses, adherence over seven days, check-ins with the patient's notes, and alerts. Below them are heart, sleep, mobility, activity, and other readings of the kind an Apple Watch collects, plus insights from voice conversations.

All of that health data is invented by a seeded generator for one made-up person, and no wearable is connected. The overview compares the last 7 days with the days before using thresholds stated on screen, which are not medical limits.

On the patient side, the dashboard is the voice agent. A first-time setup asks for a name, home, age, medical history and documents, which can be changed under "Settings" and are kept only in that browser, so they do not follow the patient to another device. "Health data" shows the same invented readings as the family dashboard, as ten topics, each in its own color, with a checklist of which change rules are met.

One feature needs your own key:

- **Talk to Vitalyn and the health experts:** the dashboard holds a spoken or typed conversation and hands a health problem to the matching expert. Replies are fixed guidance unless the website is built with `VITE_EXPERT_AI=true` and a Gemma key is set; with no key the screen says so and shows the fixed guidance. Typing and the buttons always work. Before the microphone is first used the patient is asked to agree, and before anything goes to Gemma they are asked again. What the patient says aloud is saved as a check-in note that family can see (never a red flag); typed text is not saved. The model is told never to diagnose or advise on medicines, and urgent-help advice (911, 988) stays on screen.

  **Set up replies (your own key):** get a free key from [Google AI Studio](https://aistudio.google.com/). For the development server, put `VITE_EXPERT_AI=true` and `GEMINI_API_KEY=...` in `.env.local` (optionally `GEMMA_MODEL`); the key stays in the Vite server, which only answers your own computer. On Supabase, run `supabase functions deploy expert-reply` and `supabase secrets set GEMINI_API_KEY=... VITALYN_ALLOWED_ORIGIN=https://your-site.example`, then build with `VITE_EXPERT_AI=true`. With Supabase on during development the website calls the deployed function; set `VITE_EXPERT_AI_LOCAL=true` to use the local route and key instead. The [Gemini API terms](https://ai.google.dev/gemini-api/terms) bar personal information on the free tier and use for medical advice, so use made-up details and check them before real patients use it. Speech recognition is the browser's own, which may send audio to its maker. This path is tested with mocked replies, not with a live key.

```ts
const recent = average(recentList, rule.metric)!;
const earlier = average(earlierList, rule.metric)!;
const difference = Math.abs(recent - earlier);
const limit =
  'by' in rule.threshold ? rule.threshold.by : (Math.abs(earlier) * rule.threshold.percent) / 100;
```

### Pill Organizer

The organizer is a single printed tray with 14 compartments, one for each morning and evening of the week, and a stand behind them that holds the phone. The compartments have curved floors so that pills slide up the side and are easier to pick out. It is modelled in OpenSCAD and prints in four colors, which are also the colors of the website.

The tray has no sensors, electronics, or lock, so Vitalyn relies on the patient's tap and cannot confirm that pills were swallowed. The phone slot is 18 mm wide to fit an iPhone 12 in a thick case, and the source includes small test pieces so the fit can be checked before the full print.

The model lives in `cad/src/pill_organizer.scad`, and `docs/organizer-3d/pill-organizer.html` is a labelled 3D view that opens in a browser.

## Getting Started

**1. Install the tools**

You need Git and Node.js 22.12 or later. That is enough to run the website locally. A shared setup also needs a Supabase project, an email (SMTP) server, and a Vercel account, and printing the organizer needs OpenSCAD and a 3D printer.

**2. Clone the repository**

```bash
git clone https://github.com/Raghavsk24/Vitalyn.git
cd Vitalyn
```

**3. Install dependencies**

```bash
npm ci
```

**4. Add your environment variables**

This step is optional for local development. Without these values, `npm run dev` keeps accounts unprotected in your browser's storage, so use made-up details and open two tabs to act as the patient and a family member. A production build without them stores nothing and says accounts are not set up.

*macOS / Linux:*

```bash
cp .env.example .env.local
```

*Windows:*

```powershell
copy .env.example .env.local
```

Fill in the project URL and the publishable key, never a secret or `service_role` key:

```
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

Gemma replies for Talk to Vitalyn and the experts are optional. To try them locally, set `VITE_EXPERT_AI=true` and a `GEMINI_API_KEY` from Google AI Studio in `.env.local`; the development server uses the key, so never give it a `VITE_` prefix.

**5. Set up Supabase**

Skip this step if you left the variables empty. Otherwise, in your Supabase project:

- Apply the files in `supabase/migrations/` in file-name order, with the SQL editor or, on a new empty project, `supabase db push`. Two of them schedule jobs with `pg_cron`. On a project that already has some of them, apply only the missing ones in the SQL editor: `supabase db push` would try to apply them all again.
- Under Authentication, allow new sign-ups with the Email provider only, turn **Confirm email** on, set the minimum password length to 8, and leave CAPTCHA protection off.
- Under URL Configuration, set the Site URL to the website's address and add its `/login` and `/reset-password` pages to the Redirect URLs, including `http://localhost:5173` for development. Keep the `.ConfirmationURL` link in the confirmation and password reset emails.
- Set up your own SMTP server, because Supabase's built-in sender is rate limited and does not deliver to the public.

**6. Run the website**

*Local:*

```bash
npm run dev
```

*Production:*

Set the two variables in Vercel (the project address without any path, and the publishable key) and deploy the project there. Redeploy after changing them, because they are fixed at build time. The steps for a live project are in section 5.14 of `docs/FEATURE_SPECIFICATIONS.md`. To turn on Gemma replies, also set `VITE_EXPERT_AI=true` and add `GEMINI_API_KEY` as a secret of the `expert-reply` function. To check the build first:

```bash
npm run build
```

**7. Run the tests**

The database rules are tested against an embedded Postgres, so no Supabase project is needed.

```bash
npm test
```

## License

MIT

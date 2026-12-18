# Vitalyn

Vitalyn helps adults aged 65 and older keep up with their medicines, and lets their family, mainly their adult children, see how they are doing. It pairs a 3D-printed weekly pill organizer that holds a phone with a website that the patient uses on that phone and family members use on any device. The patient sees what to take and records how it went, so a missed dose or a reported fall reaches family as an alert. Vitalyn is an early product, not a medical device.

- **Live App:** https://vitalyn-gamma.vercel.app

<div align="center">

<img src="docs/organizer-3d/pill-organizer-front.png" alt="Front view of the Vitalyn pill organizer with labelled parts" width="49%">
<img src="docs/organizer-3d/pill-organizer-back.png" alt="Back view of the Vitalyn pill organizer showing the phone backrest and charging cable opening" width="49%">

</div>

## Tech Stack

<div align="center">

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white) ![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white) ![Python](https://img.shields.io/badge/Python-FFD43B?style=for-the-badge&logo=python&logoColor=blue)

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB) ![React Router](https://img.shields.io/badge/React_Router-CA4245?style=for-the-badge&logo=react-router&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-B73BFE?style=for-the-badge&logo=vite&logoColor=FFD62E) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white) ![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-000000?style=for-the-badge&logo=shadcnui&logoColor=white) ![Node.js](https://img.shields.io/badge/Node%20js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)

![Supabase](https://img.shields.io/badge/Supabase-181818?style=for-the-badge&logo=supabase&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white) ![Deno](https://img.shields.io/badge/Deno-464647?style=for-the-badge&logo=deno&logoColor=white) ![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white) ![Google Gemini](https://img.shields.io/badge/Google%20Gemini-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white) ![OpenSCAD](https://img.shields.io/badge/openscad-%23F9D72C.svg?style=for-the-badge&logo=openscad&logoColor=black&logoSize=auto)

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

People sign up as a patient or a family member, and each role gets its own screens. A patient makes an invite code under "Settings", and a family member enters it to see that patient. The code works once and expires after 30 minutes.

The database enforces the rules, not just the website:

- **Linking:** a link can only be made by redeeming a code, and codes are stored hashed.
- **Guessing:** each account is limited to 5 wrong codes an hour and 20 a day.
- **Access:** row-level security hides a patient's records from anyone who is not linked to them.
- **Removal:** the patient can remove a family member, which ends their access at once.

Anyone signed in can delete their own account, and a patient's records go with it.

### Medications and Check-ins

The patient adds their medicines on My medicines by searching a list, then places each in a morning or evening compartment; the week shows as 14 tiles. Vitalyn keeps the next 7 days filled with doses, and editing only changes doses that are untouched and in the future, so history stays as it happened.

On the patient's phone, a dose opens an hour before it is due. A short check-in asks how they feel, whether they ate, whether they had a fall, dizziness, or chest pain, and what they struggle with. Every step can be skipped, because a question should never stand between someone and their medicine.

A diagram of the organizer then marks the compartment to open, and the patient records the dose as taken or skipped. A wrong tap can be corrected, and family can see that it was.

### Alerts and Calls

An alert is raised when a dose is untouched after its grace period (30, 60, or 120 minutes, set by family) or when a check-in reports a fall, dizziness, or chest pain. With Supabase, the database raises alerts itself, so they don't depend on an open website.

Each alert gets at most one call, spaced by a cooldown so several missed doses don't ring a phone over and over. A red flag only waits for earlier red-flag calls.

This repository has no AgentPhone key and places no real call by itself. Without Supabase, the website records a mocked call. On Supabase, with `VITE_ALERT_CALLS=true`, it sends only the alert id and the user's token to the `place-alert-call` function.

The function checks access, claims the alert's one call, picks a family number with verified consent, applies the call limits and records the result, which the dashboard shows. It is a dry run unless `AGENTPHONE_LIVE_CALLS` is exactly `true`.

The message is fixed and carries no names or health details, because anyone may answer the phone.

The calling path is unit-tested against fakes only.

**Set up calls (your own keys)**

1. Create an AgentPhone account and a voice agent, and note the API key and agent id.
2. Deploy the function and set its secrets (the CLI is logged in and linked to your project):

   ```bash
   supabase functions deploy place-alert-call
   supabase secrets set AGENTPHONE_API_KEY=... AGENTPHONE_AGENT_ID=... VITALYN_ALLOWED_ORIGIN=https://your-site.example
   ```

   Supabase supplies `SUPABASE_URL` and `SUPABASE_ANON_KEY`; if yours does not, set them and `SUPABASE_SERVICE_ROLE_KEY` as secrets too. Add `--no-verify-jwt` if your project uses publishable keys; the function checks the session itself.
3. Set `VITE_ALERT_CALLS=true` in `.env.local` (and in Vercel), and restart the website.
4. A family member adds a phone number under "Alert settings" on the dashboard and agrees. The function dials only verified numbers and the website has no verification step, so mark yours in the SQL editor: `update public.call_consents set verified_at = now() where phone = '+12175550100' and withdrawn_at is null;`.
5. Try a dry run first. For real calls, run `supabase secrets set AGENTPHONE_LIVE_CALLS=true`.

### Family Dashboard

The family dashboard shows the family's own records first: today's doses, seven-day adherence, check-ins with the patient's notes, and alerts. Below them are readings of the kind an Apple Watch collects, plus insights from voice conversations.

That health data is invented by a seeded generator, and no wearable is connected.

The overview compares the last 7 days with the days before, using thresholds stated on screen that are not medical limits.

On the patient side, the dashboard is the voice agent. A first-time setup asks for a name, home, age, medical history and documents, which stay in that browser.

"Health data" shows the same invented readings in ten colored topics, with a checklist of which change rules are met.

One feature needs your own key:

- **Talk to Vitalyn and the health experts:** the dashboard holds a spoken or typed conversation and hands a health problem to the matching expert. Replies are fixed guidance unless the website is built with `VITE_EXPERT_AI=true` and a Gemma key is set. The patient agrees before the microphone is first used and again before anything goes to Gemma. What they say aloud is saved as a check-in note family can see (never a red flag); typed text is not saved. The model never diagnoses, and urgent-help advice (911, 988) stays on screen.

  **Set up replies (your own key):** get a free key from [Google AI Studio](https://aistudio.google.com/). For the development server, put `VITE_EXPERT_AI=true` and `GEMINI_API_KEY=...` in `.env.local` (optionally `GEMMA_MODEL`); the key stays in the Vite server. On Supabase, run `supabase functions deploy expert-reply` and `supabase secrets set GEMINI_API_KEY=... VITALYN_ALLOWED_ORIGIN=https://your-site.example`, then build with `VITE_EXPERT_AI=true`. Set `VITE_EXPERT_AI_LOCAL=true` to use the local route while Supabase is on. The [Gemini API terms](https://ai.google.dev/gemini-api/terms) bar personal information on the free tier, so use made-up details. Speech recognition is the browser's own, which may send audio to its maker. This path is tested with mocked replies only.

```ts
const recent = average(recentList, rule.metric)!;
const earlier = average(earlierList, rule.metric)!;
const difference = Math.abs(recent - earlier);
const limit =
  'by' in rule.threshold ? rule.threshold.by : (Math.abs(earlier) * rule.threshold.percent) / 100;
```

### Pill Organizer

The organizer is a single printed tray with 14 compartments, one for each morning and evening of the week, and a stand behind them that holds the phone. The compartments have curved floors so pills are easier to pick out. It is modelled in OpenSCAD and prints in four colors, which are also the website's colors.

The tray has no sensors, electronics, or lock, so Vitalyn relies on the patient's tap and cannot confirm that pills were swallowed. The phone slot is 18 mm wide to fit an iPhone 12 in a thick case, and small test pieces check the fit before the full print.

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

# Vitalyn

Vitalyn helps adults aged 65 and older keep up with their medicines, and lets their family see how they are doing. It pairs a 3D-printed weekly pill organizer that holds a phone with a website: the patient uses it on that phone, and family members use it on any device. The patient sees what to take and records how it went. A missed dose or a reported fall reaches family as an alert. Vitalyn is an early product, not a medical device.

- **Live App:** https://vitalyn-gamma.vercel.app

<br>

<table>
  <tr>
    <td><img src="docs/organizer-3d/pill-organizer-front.png" alt="Front view of the Vitalyn pill organizer with labelled parts" width="100%"></td>
    <td><img src="docs/organizer-3d/pill-organizer-back.png" alt="Back view of the Vitalyn pill organizer showing the phone backrest and charging cable opening" width="100%"></td>
  </tr>
</table>

## Tech Stack

<div align="center">

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white) ![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB) ![React Router](https://img.shields.io/badge/React_Router-CA4245?style=for-the-badge&logo=react-router&logoColor=white)

![Vite](https://img.shields.io/badge/Vite-B73BFE?style=for-the-badge&logo=vite&logoColor=FFD62E) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white) ![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-000000?style=for-the-badge&logo=shadcnui&logoColor=white) ![Node.js](https://img.shields.io/badge/Node%20js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white) ![Vitest](https://img.shields.io/badge/Vitest-%236E9F18?style=for-the-badge&logo=Vitest&logoColor=%23fcd703)

![Supabase](https://img.shields.io/badge/Supabase-181818?style=for-the-badge&logo=supabase&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white) ![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white) ![Python](https://img.shields.io/badge/Python-FFD43B?style=for-the-badge&logo=python&logoColor=blue) ![OpenSCAD](https://img.shields.io/badge/openscad-%23F9D72C.svg?style=for-the-badge&logo=openscad&logoColor=black&logoSize=auto)

![npm](https://img.shields.io/badge/npm-CB3837?style=for-the-badge&logo=npm&logoColor=white) ![Git](https://img.shields.io/badge/GIT-E44C30?style=for-the-badge&logo=git&logoColor=white) ![GitHub](https://img.shields.io/badge/GitHub-100000?style=for-the-badge&logo=github&logoColor=white) ![Google Gemini](https://img.shields.io/badge/Google%20Gemini-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)

</div>

## System Overview

```
 Family member (any device)                 Patient (phone on the printed organizer)
 health dashboard · alert settings          due dose · check-in · Talk to Vitalyn
              │                                                │
              └─────────────► React + Vite website ◄───────────┘
                              (hosted on Vercel)
                                      │ Supabase client: sign in, read and write rows
                                      ▼ Realtime: inserts and updates back to open pages
       ┌──────────────────────────────────────────────────────────────────────┐
       │  Supabase                                                            │
       │    Auth               ──► patient and family accounts                │
       │    Postgres + RLS     ──► records visible only to linked users       │
       │    pg_cron            ──► upcoming doses, missed-dose alerts         │
       │    place-alert-call   ──► phone alerts (you deploy it)               │
       │    expert-reply       ──► Gemma answers (you deploy it)              │
       └──────────────────────────────────────────────────────────────────────┘
                 ┆ POST /v1/calls                       ┆ Gemini API
                 ▼ (only if live calls are on)         ▼ (only if a key is set)
             AgentPhone                           Google Gemma

 data/generate.ts ──► health-sample.json ──► health charts in the website
```

## How it Works

### Accounts and Family Linking

People sign up as a patient or a family member, and each role gets its own screens. A patient makes an invite code in Settings, and a family member enters it to see that patient. The code works once and expires after 30 minutes, so an old message can't be reused.

Codes are stored hashed and a link is only ever made by redeeming one, which means a family member can't guess their way into a stranger's records. One family account follows one patient, and a patient can have several family members.

```
Patient               Database                       Family member
   │ make code           │                                 │
   ├────────────────────►│ store hash, expires in 30 min   │
   │◄────────── code ────┤                                 │
   ┆ tell the code aloud ┆ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─►┆
   │                     │◄────────────── redeem code ─────┤
   │                     │ check hash, 5 wrong tries/hour  │
   │                     │ link made, code used up         │
```

The database enforces the rules, so the website is not the only thing protecting records:

- **Guessing:** each account gets 5 wrong codes an hour and 20 a day.
- **Access:** row-level security hides a patient's records from anyone who is not linked.
- **Removal:** a patient can remove a family member, which ends access at once. What is already on that person's open page clears at its next reload.
- **Deletion:** anyone signed in can delete their own account, and a patient's records go with it.

### Doses and Check-ins

Family members add each medicine with its days of the week and a morning or evening slot, and Vitalyn keeps the next 7 days filled with doses. Editing the schedule only changes doses that are untouched and in the future, so history stays as it happened.

On the patient's phone, a dose opens an hour before it is due. A short check-in asks about feelings, eating, a fall, dizziness or chest pain, and struggles. Every step can be skipped, because a question should never stand between someone and their medicine. A diagram of the organizer then marks the compartment to open.

```
scheduled ──1 h before due──► due ──► check-in ──► "I took it" ──► taken
    │                          │         │
    │                          │         └─ "Skip and show my medicine" ─┐
    │                          └─ "I am skipping it" ──────────────────► skipped
    └── untouched past the grace period ──► missed ──► alert
```

A wrong tap can be undone for 10 minutes, and a missed dose can be recorded as already taken for 24 hours after it was due. The dose keeps what it said before, so family can see that it was corrected. Vitalyn cannot confirm that pills were swallowed: "I took it" is the patient's own report.

### Alerts and Calls

An alert is raised when a dose is untouched after its grace period (family choose 30, 60 or 120 minutes), or when a check-in reports a fall, dizziness or chest pain. On Supabase the database raises alerts itself, so they don't need an open browser. Each alert gets at most one call, spaced by a cooldown so several missed doses don't ring a phone repeatedly.

```
 pg_cron, every minute                     place-alert-call (you deploy it)
 raise_missed_dose_alerts()                1. the signed-in user may see the alert
   dose untouched past grace ──► alert ──► 2. claim_alert_call(): one call per alert
 red-flag check-in ──trigger ──► alert     3. cooldown, 6 missed / 10 total per 24 h
                                           4. family number with verified consent
 dry run unless AGENTPHONE_LIVE_CALLS=true 5. POST /v1/calls ──► AgentPhone
```

The repository holds no AgentPhone key and places no call by itself. Without Supabase the website records a mocked call. The message is fixed and carries no names or health details, because anyone may answer the phone. The calling path is unit-tested against fakes only, so treat it as untested against a real phone line.

A held-back alert still appears on the dashboard, but it is never called later, which keeps one bad morning from ringing a family member all day.

### Health Data and Talk to Vitalyn

Below the family's own records (doses, adherence, check-ins, alerts), the family dashboard shows heart, sleep, mobility and activity readings of the kind an Apple Watch collects. All of it is invented by a seeded generator, and no wearable is connected. Notable changes compare the last 7 days with the days before, using thresholds that are stated on screen and are not medical limits.

| Rule | Counts as a change |
|---|---|
| Time asleep | 45 minutes |
| Step count, HRV, time in daylight | 20%, 20%, 30% |
| Resting heart rate | 5 BPM |
| Blood oxygen, respiratory rate | 2 points, 2 breaths a minute |

On the patient side, the dashboard is Talk to Vitalyn. The patient speaks or types, and Vitalyn hands a health problem to the matching expert, one of twelve cartoon doctors. Replies are fixed guidance unless you add your own Gemma key.

Before the microphone is used the patient agrees once, and agrees again before anything goes to Gemma. What the patient says aloud is saved as a note that family can see, but typed text is not. The model is told never to diagnose or advise on medicines.

```
 patient speaks or types ──► consent card ──► expert-reply function ──► Gemma
        │                      (mic, then Gemma)        │
        │                                               ▼
        └─ no key or no network ──► fixed guidance   expert page, 911 / 988 advice always shown
```

### Pill Organizer

The organizer is one printed tray with 14 compartments, a morning and an evening for each day of the week, and a stand behind them that holds the phone. It has no sensors, electronics or lock, so Vitalyn relies on the patient's tap and cannot confirm that pills were swallowed. The model is written in OpenSCAD and prints in four colors, which are also the colors of the website.

Because the tray is plain plastic, "smart" here means how it works with the phone it holds. The phone slot is sized for one phone, and the test pieces let you check the fit before committing to the full print.

| Part | Size or detail |
|---|---|
| Compartments (14) | 22 × 25 × 18 mm inside, curved floors |
| Phone slot | 18 mm wide, fits an iPhone 12 in a thick case |
| Backrest | leans back 20° |
| Whole tray | about 180 × 144 × 79 mm |

The source is `cad/src/pill_organizer.scad`, with small fit-test pieces to print first. Download `docs/organizer-3d/pill-organizer.html` and open it in a browser for a labelled 3D view.

## Getting Started

**1. Install the tools**

You need Git and Node.js 22.12 or later, which is enough to run the website locally. A shared setup also needs a Supabase project, an email (SMTP) server and a Vercel account. Printing the organizer needs OpenSCAD and a 3D printer.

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

This step is optional for local development. Without these values, `npm run dev` keeps accounts unprotected in your browser's storage, so use made-up details and open two tabs to act as the patient and a family member.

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

**5. Set up Supabase**

Skip this step if you left the variables empty. Otherwise, in your Supabase project:

- Apply the files in `supabase/migrations/` in file-name order, in the SQL editor or, on a new empty project, with `supabase db push`. Two of them schedule jobs with `pg_cron`.
- Under Authentication, allow sign-ups with the Email provider only, turn **Confirm email** on, set the minimum password length to 8, and leave CAPTCHA off.
- Under URL Configuration, set the Site URL to the website's address and add its `/login` and `/reset-password` pages as Redirect URLs, plus `http://localhost:5173` for development.
- Set up your own SMTP server, because Supabase's built-in sender is rate limited.

**6. Turn on Gemma replies (optional)**

Get a free key from [Google AI Studio](https://aistudio.google.com/). The [Gemini API terms](https://ai.google.dev/gemini-api/terms) bar personal information on the free tier, so use made-up details only. Put these in `.env.local`, never with a `VITE_` prefix on the key:

```
VITE_EXPERT_AI=true
GEMINI_API_KEY=
```

On Supabase, deploy the function and set its secrets, then build with `VITE_EXPERT_AI=true`:

```bash
supabase functions deploy expert-reply
supabase secrets set GEMINI_API_KEY=... VITALYN_ALLOWED_ORIGIN=https://your-site.example
```

**7. Turn on phone calls (optional)**

Create an AgentPhone account and voice agent, then deploy the function with your key and agent id:

```bash
supabase functions deploy place-alert-call
supabase secrets set AGENTPHONE_API_KEY=... AGENTPHONE_AGENT_ID=... VITALYN_ALLOWED_ORIGIN=https://your-site.example
```

Set `VITE_ALERT_CALLS=true` in `.env.local` and restart the website. A family member adds a phone number and agrees on the dashboard. The website has no number check yet, so mark your own number verified in the SQL editor:

```sql
update public.call_consents set verified_at = now()
where phone = '+12175550100' and withdrawn_at is null;
```

The function is a dry run until you run `supabase secrets set AGENTPHONE_LIVE_CALLS=true`.

**8. Run the website**

*Local:*

```bash
npm run dev
```

*Production:*

Set the two Supabase variables in Vercel (the project address with no path, and the publishable key), deploy, and redeploy after any change to them. The steps for a live project are in section 5.14 of `docs/FEATURE_SPECIFICATIONS.md`. To check the build first:

```bash
npm run build
```

**9. Run the tests**

The database rules are tested against an embedded Postgres, so no Supabase project is needed.

```bash
npm test
```

## License

MIT

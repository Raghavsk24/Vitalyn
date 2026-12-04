# Vitalyn

Vitalyn helps adults aged 65 and older keep up with their medicines, and lets their family, mainly their adult children, see how they are doing. It pairs a 3D-printed weekly pill organizer that holds a phone with a website that the patient uses on that phone and family members use on any device. The patient sees what to take and records how it went, so a missed dose or a reported fall reaches family as an alert. Vitalyn is an early product, not a medical device.

- **Live App:** https://vitalyn-gamma.vercel.app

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
          │    place-alert-call      ──► phone alerts (not deployed)        │
          └─────────────────────────────────────────────────────────────────┘
                                       ┆ POST /v1/calls (only if live calls are turned on)
                                       ▼
                                   AgentPhone

 synthetic-data/generate.ts ──► health-sample.json ──► health charts in the website
```

## Repository Layout

```
Vitalyn/
├── cad/                                      <- Printable pill organizer with phone stand
│   ├── assets/                               <- Logo artwork imported by the model
│   ├── src/                                  <- OpenSCAD source for the organizer
│   └── stl/                                  <- Exported meshes ready for slicing
│       ├── smart_pill_organizer_full_print/  <- One STL file per print color
│       └── tests/                            <- Small test prints before full print
├── docs/                                     <- Feature specifications and 3D viewer
│   └── organizer-3d/                         <- Labelled 3D viewer and organizer renders
├── src/                                      <- React and TypeScript website code
│   ├── app/                                  <- Routing, layouts, and role guards
│   │   └── database/                         <- Wiring for the Supabase backed app
│   ├── components/                           <- Shared page, card, and button components
│   │   └── ui/                               <- shadcn/ui components used across screens
│   ├── data/                                 <- Data types, stores, and React hooks
│   │   ├── local/                            <- Browser storage backend for development only
│   │   └── supabase/                         <- Supabase accounts, store, and live updates
│   ├── features/                             <- One folder for each product feature
│   │   ├── alerts/                           <- Alert rules, call policy, mock caller
│   │   ├── auth/                             <- Sign up and family linking
│   │   ├── experts/                          <- Health expert cards with fixed replies
│   │   ├── family/                           <- Today, adherence, and check-in cards
│   │   ├── health/                           <- Sample health data charts and rules
│   │   ├── landing/                          <- Public landing page for visitors
│   │   │   ├── demo/                         <- Animated picture of the device in use
│   │   │   ├── illustrations/                <- Drawn people, logo, and color palette
│   │   │   └── sections/                     <- Header, hero, story, and footer sections
│   │   ├── medications/                      <- Weekly schedule and medication management screens
│   │   ├── patient/                          <- Dose guide, check-in, and notes screens
│   │   ├── profile/                          <- First-time setup, settings, and documents
│   │   └── voice/                            <- Voice agent dashboard
│   └── lib/                                  <- Small shared helper functions
├── supabase/                                 <- Database schema, server function, and tests
│   ├── functions/                            <- Server functions that run on Supabase
│   │   └── place-alert-call/                 <- Alert phone call function, not deployed
│   ├── migrations/                           <- SQL schema, security rules, scheduled jobs
│   └── tests/                                <- Database rule tests on embedded Postgres
├── synthetic-data/                           <- Seeded generator for invented health data
├── .env.example                              <- Template for the two Supabase settings
├── package.json                              <- Dependencies and npm scripts for website
├── vercel.json                               <- Rewrites so direct links load correctly
└── vite.config.ts                            <- Build, dev server, and test settings
```

## How it Works

### Accounts and Family Linking

People sign up as either a patient or a family member, because each role gets its own screens. A patient makes an invite code under "My family", and a family member enters it to see that patient. The code works once and expires after 30 minutes, so an old message with a code in it can't be used later.

The database enforces the rules, so the website is not the only thing protecting records:

- **Linking:** a link can only be made by redeeming a code, and codes are stored hashed.
- **Guessing:** each account is limited to 5 wrong codes an hour and 20 a day.
- **Access:** row-level security hides a patient's records from anyone who is not linked to them.
- **Removal:** the patient can remove a family member, which ends their access at once. What is already on that person's open page clears at its next reload.

Anyone signed in can also delete their own account from the account menu, and a patient's records are deleted with it.

### Medications and Check-ins

Family members add each medicine with its instructions, days of the week, and a morning or evening slot. Vitalyn keeps the next 7 days filled with doses, and editing the schedule only changes doses that are still untouched and in the future, so history stays as it happened.

On the patient's phone, a dose opens an hour before it is due. A short check-in asks how they feel, whether they ate, whether they had a fall, dizziness, or chest pain, and what they are struggling with. It can be skipped at every step, because a question should never stand between someone and their medicine.

Next, a diagram of the organizer marks the compartment to open, and the patient records the dose as taken or skipped. A wrong tap can be corrected, and family can see that it was. The patient can also write a note about a problem or their day at any time.

### Alerts and Calls

An alert is raised when a dose is still untouched after its grace period, which family can set to 30, 60, or 120 minutes, or when a check-in reports a fall, dizziness, or chest pain. With Supabase, the database raises these alerts itself, so they don't depend on anyone having the website open.

Each alert gets at most one call, and calls are spaced by a cooldown so that several missed doses don't ring a phone over and over. A red flag only waits for earlier red-flag calls, which keeps a missed dose from delaying it.

No phone rings today. In local development without Supabase the website records a mocked call, and on Supabase it places no call at all. A server function for real calls through AgentPhone is written and tested, but it is not deployed and stays a dry run unless live calls are switched on. Its message is fixed and carries no names or health details, because anyone may answer the phone.

### Family Dashboard

The family dashboard shows the family's own records first: today's doses, adherence over seven days, check-ins with the patient's notes, and alerts. Below them are heart, sleep, mobility, activity, and other readings of the kind an Apple Watch collects, plus insights from voice conversations.

All of that health data is invented by a seeded generator for one made-up person, and no wearable is connected. The overview compares the last 7 days with the days before using thresholds stated on screen, which are not medical limits.

On the patient side, the dashboard is the voice agent. A first-time setup asks for a name, home, age, medical history and documents, which can be changed under "Settings" and are kept only in that browser.

Two features are not connected yet:

- **Voice agent:** pressing it animates it to the microphone's volume. Nothing is recorded, sent or answered.
- **Health experts:** four topics that answer with fixed guidance. No AI reads what is typed, and nothing is saved or sent.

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

**5. Set up Supabase**

Skip this step if you left the variables empty. Otherwise, in your Supabase project:

- Apply the files in `supabase/migrations/` in file-name order, with the SQL editor or `supabase db push`. Two of them schedule jobs with `pg_cron`.
- Under Authentication, allow new sign-ups with the Email provider only, turn **Confirm email** on, set the minimum password length to 8, and leave CAPTCHA protection off.
- Under URL Configuration, set the Site URL to the website's address and add its `/login` and `/reset-password` pages to the Redirect URLs, including `http://localhost:5173` for development. Keep the `.ConfirmationURL` link in the confirmation and password reset emails.
- Set up your own SMTP server, because Supabase's built-in sender is rate limited and does not deliver to the public.

**6. Run the website**

*Local:*

```bash
npm run dev
```

*Production:*

Set the two variables in Vercel and deploy the project there. To check the build first:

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

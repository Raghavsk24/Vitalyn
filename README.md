# Vitalyn

Vitalyn helps adults aged 65 and older keep up with their medicines and lets their family see how they are doing. It is an early product, not a medical device.

- **Smart pill organizer:** a 3D-printed weekly tray with a phone stand. It has no electronics or lock. See `cad/`.
- **Patient companion:** the phone on the stand shows what to take and records check-ins. A voice agent is planned and not built yet.
- **Family dashboard:** medicines, alerts and health data. Health data is synthetic until a wearable can be connected.

The plan and current status are in [`docs/FEATURE_SPECIFICATIONS.md`](docs/FEATURE_SPECIFICATIONS.md).

## Running on Supabase

1. Apply the files in `supabase/migrations/` to a Supabase project, in order.
2. Create users, then add their `profiles` and `care_links` rows server side.
3. Copy `.env.example` to `.env.local`, fill in the project URL and publishable key, and run `npm run dev`.

Without `.env.local` the website runs as an offline demo in the browser.

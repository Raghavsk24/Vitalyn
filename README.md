# Vitalyn

Vitalyn helps adults aged 65 and older keep up with their medicines and lets their family see how they are doing. It is an early product, not a medical device.

- **Smart pill organizer:** a 3D-printed weekly tray with a phone stand. It has no electronics or lock. See `cad/`.
- **Patient companion:** the phone on the stand shows what to take and records check-ins. A voice agent is planned and not built yet.
- **Family dashboard:** medicines, alerts and health data. Health data is synthetic until a wearable can be connected.

The plan and current status are in [`docs/FEATURE_SPECIFICATIONS.md`](docs/FEATURE_SPECIFICATIONS.md).

## Accounts

People sign up as a patient or a family member. A patient makes an invite code under "My family", a family member enters it to see that patient, and the patient can remove them again. The website's `/privacy` page says what is stored and who sees it.

How accounts are kept depends on how the website runs:

| Run | Accounts and records |
|---|---|
| With Supabase settings | Supabase Auth and Postgres, protected by row-level security |
| `npm run dev` without settings | **Development only:** unprotected in your browser's storage, starting empty. Use made-up details. Open two tabs to be the patient and a family member |
| Production build without settings | None. The account pages say "not set up yet" and nothing is stored |

## Development

Needs Node.js 22.12 or later.

```sh
npm ci
npm run dev
npm test
npm run build
```

## Setting up Supabase and Vercel (owner)

1. **Database.** In the Supabase project, apply the files in `supabase/migrations/` that it does not have yet, in file-name order (SQL editor, or `supabase db push`). `0003` and `0007` schedule jobs with `pg_cron`. A project that already has `0001` to `0009` still needs `0010_realtime_without_deletes.sql`, which stops live updates from announcing deleted rows to other users, and `0011_phone_and_account_deletion.sql`, without which phone numbers and account deletion fail.
2. **Old prototype users.** Under Authentication > Users, delete any made-up accounts. Deleting a user also deletes their records.
3. **Sign-up.** Under Authentication > Sign In / Providers: allow new users to sign up, enable the Email provider, turn **Confirm email** on and set the minimum password length to **8**. Leave other providers off. Do not turn on CAPTCHA protection: the website does not send a CAPTCHA token.
4. **Links in emails.** Under Authentication > URL Configuration: set the Site URL to the website's address and add `https://<your-domain>/login` and `https://<your-domain>/reset-password` to the Redirect URLs (add the same two for `http://localhost:5173` if you develop against this project). Keep the link (`{{ .ConfirmationURL }}`) in the "Confirm signup" and "Reset password" emails. Password reset also needs the email delivery of step 5.
5. **Email delivery.** Under Authentication > Emails, set up your own SMTP server. Supabase's built-in sender only suits testing: it is tightly rate limited and does not deliver to the public.
6. **Website.** In Vercel, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (the project URL and the publishable key, never a secret or `service_role` key) and redeploy. `vercel.json` serves the website for direct links such as `/login`. For local use, copy `.env.example` to `.env.local` and fill in the same two values.
7. **Check.** On the deployed site, sign up a patient and a family member with two email addresses you control, confirm both, link them, then remove the family member and confirm their open page shows nothing within about a minute. Reload `/privacy` and `/login` directly.

Signed-in users can delete their own account on `/privacy`. To delete one on request, delete the user under Authentication > Users.

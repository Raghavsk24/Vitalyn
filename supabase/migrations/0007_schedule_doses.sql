-- Tops up the 7-day window every hour. Kept apart from 0006 because pg_cron is
-- not available in the embedded Postgres used by the tests.
create extension if not exists pg_cron;

select cron.schedule(
  'create-upcoming-doses',
  '5 * * * *',
  'select public.create_upcoming_doses()'
);

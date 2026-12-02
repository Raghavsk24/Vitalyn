-- Runs the missed-dose rules every minute. Kept apart from 0002 because pg_cron
-- is not available in the embedded Postgres used by the tests.
create extension if not exists pg_cron;

select cron.schedule(
  'raise-missed-dose-alerts',
  '* * * * *',
  'select public.raise_missed_dose_alerts()'
);

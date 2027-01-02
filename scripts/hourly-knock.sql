-- The hourly knock on the `commands` function (D-572), which sends the day's summary when its hour comes and does nothing
-- at any other. Run by the Staging workflow after the function is deployed, with the function's address as `url`. A job of
-- the project and not a migration: the address is the project's own, and a plain Postgres has no scheduler.
--
-- Running it again replaces the job in its place.
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

SELECT cron.schedule(
  'sagol-hourly-knock',
  '0 * * * *',
  format(
    $job$SELECT net.http_post(url := %L, headers := '{"content-type": "application/json"}'::jsonb, body := '{"kind": "knock"}'::jsonb, timeout_milliseconds := 20000)$job$,
    :'url'
  )
);

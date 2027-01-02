-- The knock for the sync to the company's sheet (D-600), every five minutes (`COMPANY_SHEET.knockMinutes`): it finds what someone
-- changed there by hand, and makes up for a run that failed. Where the function holds no key of the sheet it does nothing. Run by
-- the Staging workflow after the function is deployed, with the function's address as `url`, as `hourly-knock.sql` is.
--
-- Running it again replaces the job in its place.
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

SELECT cron.schedule(
  'sagol-sheet-knock',
  '*/5 * * * *',
  format(
    $job$SELECT net.http_post(url := %L, headers := '{"content-type": "application/json"}'::jsonb, body := '{"kind": "sheet_knock"}'::jsonb, timeout_milliseconds := 20000)$job$,
    :'url'
  )
);

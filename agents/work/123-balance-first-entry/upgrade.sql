-- Apply once to an existing Monitor database after deploying balance-only code.
-- This intentionally deletes all recorded top-up amounts and times.
-- Do not run against a live stack that still uses top-up routes.
BEGIN;
DROP TABLE monitor.top_up_entries;
COMMIT;

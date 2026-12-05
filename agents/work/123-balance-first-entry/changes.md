# Task 123 results

Approved revised balance-only scope on 5 December 2026. Task 124 remains a separate UI ticket.

## Changes and reuse
- The shared guest/account ledger has one prominent Record balance action. Time defaults to the moment of saving; Change time reveals the editable local datetime field. History shows balance readings only, with existing edit/delete controls.
- Removed top-up CRUD routes, frontend API calls, dashboard history/top-up payloads, purchase seeds and the fresh-schema table. Guest version 1 data is read into version 2 balance-only data, retaining valid balance rows and removing top-ups locally; unreadable raw data remains protected.
- Prepared `upgrade.sql` for existing databases. It drops `monitor.top_up_entries` and all its rows without CASCADE. It was **not** applied to the current or deployed database. The live DB must be upgraded deliberately during a later rollout; restarting containers or replaying seeds will not do it.
- Updated current-state READMEs, context and the next-iteration plan. Retained the calculated monthly kWh recommendation and Task 122's Show more disclosure.

## Retired paths and recovery
- Deleted `software/backend/app/modules/top_up_entries.py` after removing every runtime import and endpoint dependency. Its prior source remains in Git history.
- Deleted `software/backend/tests/test_top_up_entry_repository.py` after retiring the table. Prior test source remains in Git history. Existing relevant checks were updated for the new API.
- Removed the `monitor.top_up_entries` definition from `software/database/schema.sql` and fictional inserts from `software/database/seeds/020-demo-meters.sql`; their previous text remains in Git history. No current database rows were touched.
- The approved future SQL upgrade intentionally deletes stored purchase history; after it is applied, only an independently retained database backup could recover those rows.

## Checks
- Frontend production build passed. Existing frontend checks plus focused guest migration/rising-reading checks passed (46 total).
- Isolated backend checks: 216 passed across the original full run and the two mail-dependent reruns with disposable Mailpit. The first full run's two failures were solely missing Mailpit; both passed when it was provided.
- Rehearsed `upgrade.sql` against a disposable PostgreSQL database with one synthetic top-up: table removed; all four seeded balance rows and two meters remained. Removed the disposable database, Mailpit and network afterward.
- Docker's normal development stack was left running and its database was not upgraded. No deployment, commit or push.

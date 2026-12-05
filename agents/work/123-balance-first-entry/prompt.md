# Task 123: Balance-only entry

## Outcome
Record balance is the sole data-entry action. Users enter one kWh reading and receive usage, run-out and monthly kWh estimates without entering a top-up amount.

## Questions and answers
- The owner withdrew the optional top-up question and amount. Keep dated `balance_entries`; remove top-up records, UI and backend API. Existing top-up history is to be deleted through an explicit schema upgrade, not through an app restart or seed replay.
- Observation time defaults to now and can be changed. Reuse the existing inline form. The primary button stays Record balance.
- A higher reading begins a fresh projection. The interval from the previous reading does not train the usage rate; no purchase amount is inferred. Keep the monthly kWh recommendation as a calculated estimate.

## Scope and reuse
- Keep the shared guest/account `LedgerPanel.tsx` and its balance create/edit/delete history. Remove top-up actions, history tab, API calls and guest top-up storage. Migrate old guest browser data by keeping balances and dropping top-ups without overwriting unreadable data.
- Make balance the only input to the dashboard and update supporting text. Reuse Task 112's backend and guest balance-only forecast. Keep Task 122's Show more disclosure for secondary monthly figures.
- Prepare fresh-schema and additive upgrade SQL to drop `monitor.top_up_entries` and its data after removing every runtime dependency. Do not run this against the current or deployed database during this code task.
- Update concise current-state documentation and keep Task 124 as a separate UI polish ticket.

## Verification
- Check guest/account entry, default and edited time, balance history edit/delete, forecast after one/decreasing/rising readings, guest migration, and no top-up UI/API calls. Run the frontend build and relevant existing backend/frontend checks. Rehearse database upgrade on an isolated copy only if Docker access is available.

## Exclusions
No top-up amount, threshold column, optional question, OCR, mobile app, deployment, live database change, service restart, commit or push. Historical work records are retained. The changed scope requires renewed approval under `AGENTS.md`.

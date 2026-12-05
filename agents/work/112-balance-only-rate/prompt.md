# Task 112: Balance-only forecast

## Outcome
Estimate daily use and run-out from dated balance readings alone, beginning with the existing 10 kWh/day starting rate.

## Questions and answers
- The owner removed the top-up amount requirement. Keep `balance_entries`; remove `top_up_entries` and its history in the later database cleanup.
- A rise from one reading to the next may mean a purchase. Skip that interval when learning usage, then project from the newest reading. A purchase that ends below the previous balance cannot be detected reliably; label results as estimates.

## Scope and reuse
- Reuse the backend `run_forecast_model` boundary and guest `forecastLocally` with balances only. For each pair of chronologically ordered readings, use a decrease divided by elapsed days as observed use; skip a rise. Use the 10 kWh/day starting rate if no usable interval remains. Always anchor the estimate to the newest actual balance.
- Keep existing run-out and calendar-month formulas using the resulting daily rate; the owner wants the monthly kWh estimate retained. Make zero use and inconsistent times explicit. Do not add a threshold or Yes/No/Skip state.
- Remove top-up inputs from the forecast contract and all reminder call sites. Preserve the existing balance readings.

## Verification
- Check one reading, two decreasing readings, rising readings, mixed intervals, hidden-purchase limitation, zero use, backdated edits/deletes, and backend/guest parity. Run existing relevant checks.

## Exclusions
No live database change, new table, threshold field, purchase event, OCR, mobile app, deployment, service restart, commit or push. Task 123 owns the visible balance-only flow; the separate schema cleanup removes the obsolete table.

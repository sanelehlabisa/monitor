# Task 112 results

Approved with the revised balance-only Task 123 scope on 5 December 2026.

## Changes and reuse
- Reused `run_forecast_model` and the guest `forecastLocally` calculation. Both now derive a time-weighted daily rate from decreasing or equal adjacent balance readings, skip rising intervals, fall back to the labelled 10 kWh/day rate when none are usable, and anchor the estimate at the latest actual balance.
- Removed purchase inputs from both forecast signatures and from the dashboard and monthly-reminder call sites. Kept the existing calendar-month requirement and additional-purchase calculations.
- Existing balance rows and reminder state are untouched. A top-up ending below the previous reading can still distort the derived rate; the UI calls these estimates.

## Checks
- Network-isolated backend container: 27 focused forecasting/calendar checks passed.
- Fresh disposable PostgreSQL plus Mailpit: 214 backend checks passed; the two mail-dependent checks initially lacked Mailpit and passed after adding disposable Mailpit. Total 216 existing checks passed. None used the current Monitor database or sent real mail.
- Backend source and tests compile with Python 3.14. No live database upgrade or deployment.

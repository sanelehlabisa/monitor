# Task 125 results

Approved revised inline scope on 5 December 2026.

## Changes and reuse
- Reused the shared guest/account `LedgerPanel.tsx`. Record balance is compact and aligned to the start instead of spanning the page.
- The inline form shows a visible local observation datetime prefilled when opened, focuses the kWh field, and keeps Save and Cancel together below the two fields. The entered time is converted to UTC on save; the form stays open if saving fails.
- Existing balance history editing, guest storage, account API, forecast and database were not changed. Task 124 retains broader UI polish.

## Checks
- Frontend production build and all 46 existing checks passed.
- Browser visual inspection could not run because the browser access host was unavailable. Narrow-screen fit is inferred from the form's 440px maximum width, 100% small-screen width and compact buttons; it has not been visually confirmed.
- No deployment, service restart, commit or push.

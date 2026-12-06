# Monitor

Record dated kWh balances to estimate current balance, days remaining and run-out.
Monthly calculations remain in the backend for reminders; the web screen focuses
on the two estimates.

Home offers Log In or Open without email directly, with a meter visual
and one local guest meter that keeps balance history and forecasts.
Signed-in users keep using the backend.
Local saving cannot guarantee recovery after browser data is cleared. This change
exists in source; the exact revision running on the owner's deployed web app has
not been rechecked.

## Development

React, Material UI, FastAPI, PostgreSQL and direct SQL.
[Software setup](software/README.md): two Compose files, one `.env`.
[Deployment](software/nginx/README.md): production operations.

## Next: balance-first mobile pilot

| Order | Tickets | Result |
| --- | --- | --- |
| 1 | 112, 123–129 | Balance-only forecast, simple web flow and direct landing entry; purchase-option UI is deferred |
| 2 | 115–117, 130 | `software/web` and a mobile app with local readings |
| 3 | 131, 132, 133 | Shared web/mobile Gemini photo scan proposes a balance for review |
| 4 | 118 | Weekly phone reminders and 10 kWh warning |
| 5 | 119 | Small mobile beta and feedback review |
| Later | 120–121 | Optional backend OCR research, if still useful |

[Agreed product rules and ticket scope](software/next-iteration.md). The revised
balance-only Tasks 112 and 123 and web UI Tasks 124–129 were implemented in
source. Task 115 moved the web source to `software/web`; Task 130 makes the
bundled mobile app local-only for records. Task 133 replaces local photo OCR
with optional Gemini scanning through the backend. Account login and storage
stay as they are. Phone
reminders are opt-in and local to the phone.

## Earlier open tickets

Guest account saving (68.4), remembered login (68.6), usability (65), deployment
(57.3) and beta recruitment/review (67) retain their IDs. Reconcile them with
the new plan before implementation; preserve current accounts, sharing and admin
access. Details: [web](software/web/README.md#ticket-68-guest-web-onboarding)
and [release plan](software/README.md#planned-validation-and-release).

## Parallel and later

- **56 — Personal validation:** compare real entries with saved estimates.
- **70 — Reminder emails:** login HTML is complete; reminder HTML remains.
- **71.1–71.12 — Market research:** contact cleanup applied; configured SMTP sender verified with local mocks.
  Research .env selects SMTP and Android SMSGate; local mocks remain available. [Guide](software/research/market-research/README.md).
- **66.1–66.5 — Forecast research:** datasets, plots, simulator, evaluation,
  then integration only if justified. [Research](software/backend/research/forecasting/README.md).
- **68.5 — Earlier mobile idea:** replaced by the focused Android/iOS tickets above.
- Hardware, Rand/tariff forecasts and payment execution remain deferred.

## Current behavior

One actual balance uses a 10 kWh/day starting assumption. Valid later readings
supply that meter's measured use when the balance falls or stays level. Rising
intervals are skipped; the latest actual balance remains the forecast anchor.
Planning targets the next UTC 1st and the actual month's length. No meter
serial number is needed.

## Repository

- [Backend](software/backend/README.md), [web](software/web/README.md)
  and [database](software/database/README.md).
- [Deferred hardware](hardware/README.md) and [OCR](software/ocr/README.md).
- [Agent instructions](AGENTS.md) and
  [historical ticket register](agents/work/090-independent-guidance/prior-guidance.md).

Existing ticket IDs/work records are retained. Open tickets do not authorize
implementation. Proprietary — Roventics Pty Ltd.

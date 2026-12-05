# Task 122: Forecast Show more

## Outcome
One collapsed Show more control keeps secondary forecast figures and calculation details off the initial screen on both guest and signed-in meter views.

## Questions and answers
The owner specified one control, closed by default. Expanding it shows Additional top-up, Monthly requirement, explanatory text, latest actual balance/observation time, calculated time and existing calculation detail text. No unresolved questions.

## Scope and reuse
- Change the shared `software/frontend/src/routes/meters/components/ForecastPanel.tsx`; guest and account views already reuse it.
- Keep Estimated balance, Estimated remaining and predicted run-out visible. Use one simple accessible disclosure that can be closed again.
- Preserve forecast data and unavailable-state messages. Update the future UI ticket/context so this completed part is not planned twice.

## Verification
- Run the frontend build and relevant existing checks.
- Confirm the initial closed state and expanded content in a focused browser or semantic markup walkthrough at phone and desktop width.

## Exclusions
No forecast math, backend, database, ledger, authentication, mobile implementation, deployment, real data, commit or push.

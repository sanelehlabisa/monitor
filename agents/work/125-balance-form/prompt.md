# Task 125: Compact balance form

## Outcome
Record a balance in a small inline form with two visible fields: remaining kWh and observation date/time.

## Questions and answers
- The owner wants the observation time shown in the input and prefilled automatically, with the option to edit it.
- The Record balance button should be compact rather than spanning the screen. Clicking it expands the form below and moves focus to the kWh input; Save sits at the bottom. The owner chose this instead of a popup.
- Reuse the balance-only flow. No top-up field or question.

## Scope and reuse
- Reuse the existing inline create form in the shared `LedgerPanel.tsx` for guest and signed-in meters. Keep the existing balance callbacks, validation and history editing.
- On each open, clear the kWh draft, focus its input and prefill a visible `datetime-local` field with the current local date/time. Convert its value to UTC on save. Keep the form open on save failure, and close it only after a successful save or Cancel.
- Make the contained Record balance button fit its text with comfortable touch spacing and align it to the start at phone, tablet and desktop widths. Keep Save and Cancel below the two fields, with Save clearly primary.

## Verification
- Check expand/focus, prefilled time, edit time, save, failure and Cancel in guest and account views. Confirm the button and form fit narrow screens. Run the frontend build and relevant existing checks.

## Exclusions
No broader UI polish from Task 124, history-edit redesign, forecast/SQL/API changes, deployment, service restart, commit or push.

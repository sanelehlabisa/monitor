# Task 128: Simple meter workspace

## Outcome
Make the estimate the clear focus of the meter page and simplify meter-list actions.

## Questions and answers
- Remove Advanced and its secondary estimates/calculation text. Keep the underlying forecast calculations unchanged. The visible Estimate card shows balance, days remaining and the predicted run-out date, with a short `Add balance` action inside.
- Keep History and Sharing available as collapsed sections below the card. Keep guest recovery controls available with History.
- Show the `by Roventics` credit only on public landing/login pages, at the bottom when content is short. Hide the signed-in email on meter details but keep Sign out; retain email on the meter list.
- Use fewer horizontal dividers. Keep one separation under the top navigation. Make Back blue, Edit neutral gray, Add green/teal, View blue and Delete red. Buttons should have visible text and icons.
- On meter-list rows, show the name as plain text, with separate View, Edit and Delete buttons. Keep the existing numbering and owner label in admin All.

## Scope and reuse
- Reuse `ForecastPanel` for a compact `Estimate` card with two responsive figures. Move the existing balance-entry action/form into that card and keep its save flow. Extract the existing History block from `LedgerPanel` into a sibling component in the same file so it remains below the card; keep editing/deletion behavior.
- Reuse `MeterDetailsPage`, `GuestPage`, `App`, `Navigation`, `MetersPage`, and `SharingPanel`. Remove the Advanced toggle and secondary UI only; do not delete records or API fields.
- Remove internal divider borders on meter detail/card/sections and meter-list rows where spacing or a light surface is enough. Keep usable focus states and narrow-screen wrapping.
- Update the existing frontend checks and concise context/ticket plan.

## Verification
- Build and run existing frontend checks. Check guest/account empty and populated estimates, balance entry, History/Sharing access, list actions and public footer conditions. Review mobile-width layout visually if available, and report any limit.

## Exclusions
No forecast math, backend, database, authentication policy, deployment, commit or push changes.

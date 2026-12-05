# Task 127: Meter header controls

## Outcome
Make the meter heading and its actions clearer without changing the planning flow.

## Questions and answers
- Show `Meter Name: <name>` instead of `Meter · <name>`.
- Label the rename action `Edit`, with its icon. Place it at the far right beside Advanced.
- Use solid blue for Edit and solid teal for Advanced, including when Advanced is closed. Keep Advanced closed by default and preserve its existing behavior.

## Scope and reuse
- Refine the shared `MeterDetailsPage` used by guest and signed-in meters. Keep the name on the left and the two compact actions on the right, wrapping cleanly on narrow screens.
- While editing, keep the existing focused name input, Save and Cancel behavior. Use a concise `Save` label.
- Update the existing frontend assertion and concise context/work records.

## Verification
- Run the frontend build and existing checks. Review default/edit markup and button labels. Report any visual check limit.

## Exclusions
No forecast, history, sharing, API, database, deployment, commit or push changes.

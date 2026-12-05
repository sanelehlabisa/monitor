# Task 124: Interface clarity

## Outcome
Make meter names and existing actions clear across phone, tablet and desktop widths.

## Questions and answers
- The owner reports hard-to-see white or transparent buttons and inconsistent width/alignment.
- Meter details should show a plain label and value by default, with an Edit icon. Clicking Edit replaces the value with an input and Save action; an input should not look permanently editable.

## Scope and reuse
- In the shared meter detail screen, show Name as plain text with its Edit icon. Replace the value with a focused input and Save icon only while editing; keep Escape to cancel and preserve the existing rename callback.
- Make the existing meter-list row actions, balance-history actions and sharing actions visibly clickable using the current MUI blue/teal theme. Keep destructive actions red and icon labels accessible.
- Fix only clear width or spacing problems on the home, meter list and detail screens at narrow widths. Reuse their current components; do not add navigation or actions.

## Verification
- Check guest and account screens at phone, tablet and desktop widths where a browser is available. Verify rename, save, Escape, keyboard focus and no horizontal overflow. Run the frontend build and existing checks; report any visual check that cannot run.

## Exclusions
No redesign, new product features, backend changes, deployment, commit or push.

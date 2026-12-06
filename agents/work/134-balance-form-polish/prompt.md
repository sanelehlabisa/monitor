# Task 134: Balance form polish

## Outcome

The shared web/mobile Add Balance form stays compact and clear while a photo is read.

## Questions and answers

- The owner asked to remove the Google/manual-entry explanation from the form, hide photo actions while scanning, show one centered loading indicator, and keep review/edit before saving.
- The owner confirmed one existing backend Gemini request with a centered loading state; no job queue or polling.
- Use the existing theme: a solid green Save button with a disk icon and a solid red Discard button with a trash icon. Discard only closes the unsaved draft; it never deletes saved readings.

## Scope and reuse

- Reuse `LedgerPanel`, `ForecastPanel`, `GuestPage` and their account/guest callers. Hide Add Balance when its form is open. During scanning, replace Take/Choose Photo buttons with a centered spinner; keep the inputs disabled and show a concise failure message when needed.
- Place Save/Discard on one responsive row aligned with the form inputs, with consistent full-width controls on narrow screens. Move Show more below the open balance form; keep its normal position when the form is closed.
- In the guest History area, rename Clear local data to **Delete All** and make it a solid red button; retain the existing confirmation and data-protection behavior.
- Update current web/mobile documentation and context. No new UI commentary about the provider.

## Verification

Run the existing web checks/build. Walk through manual entry, photo loading/success/failure, Discard, Show more positions, Delete All confirmation, and narrow-screen layout in guest and account views. Sync the shared UI to Capacitor; report any phone-only checks that remain.

## Exclusions

No OCR API change, queue, forecast change, live data deletion, service restart, deployment, commit or push.

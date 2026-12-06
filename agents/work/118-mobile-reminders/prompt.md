# Task 118: Mobile reminders

## Outcome

The phone reminds an opted-in guest of estimated kWh and days remaining each week, plus once when projected balance reaches 10 kWh.

## Questions and answers

- The owner confirmed local notifications after the first saved balance: Monday around 09:00 phone-local time, plus a 10 kWh projected-balance alert. New readings replace pending reminders. This replaces the earlier planned 30 kWh threshold.
- A closed app cannot recalculate a notification without a background runner. Pre-schedule the next 12 Mondays from the current straight-line forecast; refresh them when a reading changes or the app reopens. Label values as estimates. After 12 weeks without opening the app, reminders stop. Schedule inexactly on Android to avoid an extra exact-alarm permission.

## Scope and reuse

- Reuse `forecastLocally` and the one guest meter. Add Capacitor Local Notifications for Android/iOS; ask OS permission only after the user taps one native-only Enable Reminders control. Keep the web app unchanged.
- Schedule 12 weekly estimated kWh/days messages and one low-balance message for the first future 10 kWh crossing, or soon after opt-in if already below it. Replace pending messages after add/edit/delete; allow disabling reminders and cancel their pending messages. Keep state on the phone.
- Update mobile docs and current context; no backend or DB change.

## Verification

Check fictional forecast dates, permission denial, changed/deleted readings, idempotent rescheduling and cancellation. Run web build/checks, Capacitor sync and Android debug build. Report that notification appearance/timing and iOS signing need device testing.

## Exclusions

No server push, email, daemon, background runner, exact alarm, live record change, service restart, deployment, commit or push.

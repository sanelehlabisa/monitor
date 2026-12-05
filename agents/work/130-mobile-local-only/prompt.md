# Task 130: Local-only mobile app

## Outcome

The Android/iOS app opens its one local meter immediately. People record dated kWh balances and see history and estimates without login, a server or a live database.

## Questions and answers

- The owner wants to simplify the APK after trying the bundled guest app: data stays on the phone and the app no longer needs account login or a live database.
- Pending clarification was asked about the website. Given the APK context, this prompt limits changes to native app behavior; the deployed website, accounts and database remain intact. Approval of this prompt confirms that boundary.
- Clearing app data or uninstalling can remove local readings; there is no account recovery in this slice.

## Scope and reuse

- Reuse the current `software/web` GuestPage, forecast, balance form and browser-local storage in the Capacitor bundle. Native startup goes straight to GuestPage, with no landing/login/browser-account button or Back action that returns to them. Keep website routing and cookie login unchanged.
- Keep native API requests blocked. Remove the now-unused Capacitor Browser plugin and account URL. Remove Android's Internet permission if the local bundle builds and works without it.
- Preserve the current Task 117 APK in ignored local builds before replacing it. Update mobile instructions, context and ticket status to describe local-only mobile use and its data-loss limit.

## Verification

- Run the existing web checks, rebuild/sync Android and iOS, and inspect native config and assets for local launch, no Browser plugin or external URL.
- Build a new Android debug APK with the persistent debug signing volume and inspect its signature/package. Report that a physical offline phone walkthrough and iOS build/signing remain unverified.

## Exclusions

No backend/database migration or deletion, no change to the deployed website or its users, no OCR/notifications, app-store release, service restart, commit or push.

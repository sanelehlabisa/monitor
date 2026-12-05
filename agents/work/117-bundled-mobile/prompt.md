# Task 117: Bundled mobile guest app

## Outcome

Replace the online-only Capacitor debug wrapper with an Android/iOS app that loads bundled `software/web` assets. Guest balance entry, history and forecasts run locally. The account choice opens the existing HTTPS Monitor site in a phone browser, where email login and saved-meter features remain available.

## Questions and answers

- The owner asked to remove Capacitor's external `server.url` before treating the app as a release path. Capacitor documents that setting for live reload, not production.
- The owner chose the fast bundled-guest path: account login may open the deployed site in the phone browser. Do not add mobile token authentication or alter the backend now.
- Expo Go does not run this Capacitor app. The current Android debug APK is available for immediate online testing; rebuild a new APK for the bundled flow.
- No unresolved questions.

## Scope and reuse

- Remove `server.url` from `software/mobile/capacitor.config.json`. Sync the existing `software/web` build into Android/iOS; do not copy React components or forecasting source into `software/mobile`.
- Use Capacitor's native-platform check so the bundled app does not make a local `/api/me` request. Keep the web's normal cookie API behavior unchanged.
- On native, make the existing email-login action open `https://monitor.roventics.com/login` with Capacitor Browser. The browser retains the existing site's OTP/session/account flow. Keep guest data in the app's local storage; do not silently copy it to the account or imply that browser and app storage are shared.
- Keep one clearly named public account URL; do not embed credentials. Preserve the current Task 116 debug APK as an ignored local artifact before rebuilding.
- Update the mobile guide, current context and ticket register to explain offline guest use, online account use and install steps.

## Verification

- Run the existing web build/checks and Capacitor Android/iOS sync. Inspect generated configs and bundled assets to confirm no external `server.url` and no duplicate UI source.
- Build a Docker Android debug APK and inspect its packaged config/assets. Check the guest and account entry behavior in an available browser; report that Android/iOS native behavior requires a phone walkthrough and iOS signing requires Mac/Xcode.

## Exclusions

No backend/database changes, mobile bearer tokens, guest-to-account import, notifications, OCR, app-store publication, VPS deployment, service restart, commit or push. This removes the unsupported production `server.url` configuration; it is not a claim of app-store readiness without device testing and release signing.

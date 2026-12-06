# Task 131 changes

## Reuse and result

- Reused the bundled web GuestPage, the existing Add Balance form and `recordGuestBalance`; confirmed values still follow the same local save/forecast path. Manual entry and authenticated web pages remain unchanged.
- Added native camera/gallery actions, on-device OCR, a temporary photo preview and a draft kWh/time suggestion. Only one clear numeric reading is proposed; unreadable or ambiguous text asks for manual entry. Recognition never saves a reading by itself.
- Pinned `@capacitor/camera@8.2.7` and MIT-licensed `capacitor-native-ocr@0.2.0` in web and mobile. The OCR plugin supports Capacitor 8 and Swift Package Manager; Android includes its Latin model, iOS uses Vision. Added iOS photo permission descriptions. The OCR dependency's telemetry library merged Internet/network-state permissions; the app manifest now explicitly removes both. No backend, DB, image upload or persistent job was added.
- Updated the mobile, web and OCR guides, iteration plan and current context. Older backend OCR Tickets 120–121 remain deferred with their IDs.

## Verification

- Package metadata checked against npm. Existing web checks passed: 4 files/45 tests, including clear, conflicting, unreadable and unrelated-number OCR text. Web TypeScript/Vite build passed with its existing bundle-size warning.
- Capacitor sync passed for Android/iOS and detected both native plugins. The first sandboxed sync hit a Windows user-info error; the retry with normal access succeeded.
- Android Docker `:app:assembleDebug` passed (117 tasks). Final ignored APK: `software/mobile/builds/monitor-photo-ocr-2026-12-05.apk`, 52,529,398 bytes, SHA-256 `3A7AA533BCA1CE7C8AE2D908FBD18F4C4F31A5A4B58D95B27A05179937F4D4D6`. Its packaged JavaScript hash matches the final `software/web/dist` build. It contains OCR model/native libraries and both Capacitor plugin registrations, and no external `server.url`.
- `aapt dump permissions` found no Internet/network-state permission. `apksigner` found the existing debug certificate SHA-256 `0DEE5A5AEB472C5C3B4C7472874F55C2B7A39B8A41A52E35640E621C1267B6AB`, matching the prior local-only APK. `git diff --check` passed.
- OCR text-selection was checked with representative labelled, sole, ambiguous and unreadable text. Actual camera/gallery recognition, speed and accuracy on a physical phone are unverified here; no device or consented meter photos were available. iOS sync passed, but iOS compilation/signing requires a Mac/Xcode.
- The initial Task 131 build changed no services, live database, deployment, Git publication or user photos.

## Development web recovery (6 December 2026)

- The running dev frontend still used an older `frontend-node-modules` volume after Tasks 115/130/131 changed `web/package-lock.json`. Vite returned 500 for `@capacitor/core` and `@capacitor/camera` imports although the host build passed. This was a stale dependency volume, not a Capacitor process running in Docker.
- Refreshed only that development volume with `docker exec monitor-dev-frontend-1 npm ci`, then restarted only the dev frontend to clear Vite's stale module cache. The backend, database and Mailpit were not restarted or changed.
- Verified the container has `@capacitor/core@8.6.3`, `@capacitor/camera@8.2.7` and `capacitor-native-ocr@0.2.0`; frontend is healthy; home, `LedgerPanel.tsx` and `mobile.ts` return HTTP 200. Added the dependency-refresh commands to `software/README.md` for future lockfile changes.

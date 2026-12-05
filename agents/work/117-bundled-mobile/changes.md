# Task 117 changes

## Reuse and changes

- Reused the Task 115 React/Material UI app and Task 116 Capacitor native projects. No UI copy, backend API, database, Compose service or live record was changed.
- Archived the task-owned online debug APK at ignored `software/mobile/builds/task116-online-debug.apk` with matching hash before rebuilding.
- Removed the external `server.url` from `software/mobile/capacitor.config.json`. Added Capacitor's platform check and Browser plugin to the shared web app: native guest startup skips account lookup; email login opens the existing deployed HTTPS account site. Web cookie login stays unchanged. Native guest data remains local and is not imported into an account.

## Verification

- Existing web checks: 4 files/43 tests passed.
- `npm.cmd run sync`: web TypeScript/Vite build and Android/iOS Capacitor sync passed; Browser plugin found on both platforms. Existing Vite large-chunk warning remains.
- Docker Android rebuild with persistent `monitor-capacitor-debug-keys` volume passed (91 Gradle tasks). The final ignored `software/mobile/android/app/build/outputs/apk/debug/app-debug.apk` is 4,971,027 bytes; SHA-256 `7B553687E2B1592C4F63CF958E92AEF56BA43B38DCD9FEBD0BD78F89FD028153`. APK inspection found bundled `index.html`, three JavaScript assets, Browser plugin and no `server.url`. The APK signer fingerprint matches the key in that Docker volume (`0DEE5A5A...1267B6AB`).
- The archived Task 116 APK has a different debug signature. It cannot update an installed copy while preserving guest data; the mobile README warns against uninstalling it if it holds records. Future Task 117 debug builds using the documented Docker volumes retain the new key. Store release signing remains separate.
- Physical Android guest/offline and browser-account checks, and signed iOS build, require devices/Mac; not claimed here.
- Follow-up on the reported old UI: read-only APK inspection found its `index-D2s8hiUg.js` is byte-for-byte the current `software/web/dist` bundle and contains Add Balance, Add Meter and Show more (no Advanced). Copied the same APK to ignored `software/mobile/builds/monitor-bundled-latest-2026-12-05.apk` under a distinct filename; both files have SHA-256 `7B553687E2B1592C4F63CF958E92AEF56BA43B38DCD9FEBD0BD78F89FD028153`. The owner will check this build before further changes.

# Task 130 changes

## Reuse and cleanup

- Reused the existing bundled `software/web` GuestPage, local balance store and forecast. Native routing now opens that meter immediately and does not show landing/login or navigate back to them. Native API requests remain blocked; website login/API behavior is unchanged.
- Removed the unused `@capacitor/browser` dependency from `software/web/package.json`, `software/mobile/package.json` and their lockfiles, plus the account URL/function from `software/web/src/lib/mobile.ts`. Android's `software/mobile/android/app/src/main/AndroidManifest.xml` no longer requests Internet. Capacitor sync regenerates native plugin listings. These paths were task-owned changes; no user files or live records were retired.
- Verified the Task 117 APK was preserved with matching hash at ignored `software/mobile/builds/monitor-bundled-latest-2026-12-05.apk` before rebuilding.

## Verification

- Existing web checks passed: 4 files/43 tests. Web TypeScript/Vite build and Android/iOS Capacitor sync passed; no Browser plugin was found. Vite's existing large-chunk warning remains.
- Docker `:app:assembleDebug` passed (72 Gradle tasks). Final APK SHA-256: `9A0D0A41C95AF38302570241C979A56964E01668B8552853549F9D28E34E6F30` (4,970,452 bytes). Copied it to ignored `software/mobile/builds/monitor-local-only-2026-12-05.apk` with matching hash.
- Inspected APK: packaged JavaScript matches the current web build byte-for-byte, includes Add Balance, has no `server.url` and no Browser plugin. `aapt dump permissions` found no Internet permission. Debug signing certificate matches Task 117's persistent key (`0DEE5A5A...1267B6AB`), so this can update that bundled debug APK without changing app data. The older Task 116 online APK uses a different key.
- The owner confirmed the Android app works on their phone. Offline restart/local-storage persistence and updates across APK versions were not separately reported; iOS still needs a Mac/Xcode build. No live services or data changed.

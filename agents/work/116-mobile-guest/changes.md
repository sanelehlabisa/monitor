# Task 116 changes

## Reuse and cleanup

The initial Expo prototype in `software/mobile` was untracked and created for this task; `git status` showed no prior mobile project. The revised approved scope replaces it with Capacitor. Retired Expo source paths: `software/mobile/{App.tsx,index.ts,app.json,tsconfig.json,LICENSE,package.json,package-lock.json,README.md,.gitignore}`, `software/mobile/src/meter.ts`, and `software/mobile/assets/{android-icon-background.png,android-icon-foreground.png,android-icon-monochrome.png,favicon.png,icon.png,monitor-logo.png,splash-icon.png}`. Generated ignored `software/mobile/{node_modules,dist}` are also retired. The web app in `software/web` is the only UI and forecast source; no user data was in the Expo scaffold.
The Capacitor template's unused `software/mobile/android/app/src/{androidTest/java/com/getcapacitor/myapp/ExampleInstrumentedTest.java,test/java/com/getcapacitor/myapp/ExampleUnitTest.java}` were removed; no project behavior depended on them.

## Verification

- Reused `software/web` as the only UI/forecast source. Replaced Expo with Capacitor 8.6.3 under `software/mobile`; `server.url` uses the owner's deployed HTTPS domain for same-origin cookie login. Generated Android and iOS native projects; Android disables OS automatic app backup for local guest data. No backend, database, Compose, live records or services changed.
- `npm.cmd run build` in `software/web`: passed; Vite reported an existing large-chunk warning.
- `npm.cmd test` in `software/web`: 4 files/43 tests passed.
- `npm.cmd run sync` in `software/mobile`: passed for Android and iOS; both generated configs contain the HTTPS URL and copied the current web build. No Mac/Xcode iOS compilation or physical-device walkthrough was available.
- Read-only `curl.exe --head https://monitor.roventics.com`: HTTP 200 with valid TLS. This verifies reachability, not account login or guest storage on a phone. The deployed page's last-modified date is 28 Nov 2026, so the wrapper reflects that deployed revision until the owner deploys later web changes.
- First Docker build used an `android/`-only mount, so Gradle could not see sibling `node_modules/@capacitor/android`; it failed with `No matching variant of project :capacitor-android`. The command now mounts all of `software/mobile`. A subsequent build was stopped while Gradle unpacked its cache through slow OneDrive storage; the final attempt uses Docker volume `monitor-capacitor-gradle` for that cache. The unused partial OneDrive cache was removed.
- Docker `:app:assembleDebug`: passed, 72 Gradle tasks. `software/mobile/android/app/build/outputs/apk/debug/app-debug.apk` is 4,865,732 bytes; SHA-256 `0864E2F64C190C21D1D551E5DBE3BA7896D933A297192DFC2C572F866A3AE1C4`. APK inspection found `com.roventics.monitor` and `https://monitor.roventics.com` in the packaged Capacitor config. The APK was not installed on a physical phone, so OTP login and guest persistence there still need a device walkthrough.

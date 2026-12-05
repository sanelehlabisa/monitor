# Monitor mobile

Capacitor bundles the existing `software/web` UI into Android and iOS. The app opens one local meter directly. Record dated kWh balances, review history and see estimates without login, internet or a live database. Records stay in this app's local storage; they are not shared with the website or other devices.

The app has no external `server.url`, account login or Android Internet permission. The APK below is still a debug build for testing, not a signed store release. No Android Studio install is needed for this Docker build. iOS compilation requires macOS and Xcode. Clearing app data or uninstalling erases local readings.

Earlier online/account APKs remain in ignored `builds/`; the APK built below contains the current local-only mobile flow.

## Android debug APK

From `software/web`, run `npm ci` if its dependencies are not installed. Then from `software/mobile`:

```sh
npm ci
npm run sync
```

Build from `software/mobile` in PowerShell:

```powershell
$mobile = (Resolve-Path .).Path
docker run --rm -v "${mobile}:/project" -v monitor-capacitor-gradle:/root/.gradle -v monitor-capacitor-debug-keys:/root/.android -w /project/android -e GRADLE_USER_HOME=/root/.gradle ghcr.io/cirruslabs/android-sdk:36 sh ./gradlew :app:assembleDebug --no-daemon
```

The APK is `software/mobile/android/app/build/outputs/apk/debug/app-debug.apk`; a distinct copy is `software/mobile/builds/monitor-local-only-2026-12-05.apk`. Install it on a phone after enabling installation from that source. Because this is a debug APK, Android may display a warning. Test adding a reading, closing/reopening the app and seeing the same history and forecast while offline. Do not use real data for the first test.

Keep the two named Docker volumes when rebuilding: the debug signing key in `monitor-capacitor-debug-keys` allows later debug APKs to update this build. The archived Task 116 APK used a different temporary key. If it is already installed, do not uninstall it while it holds guest records. Release distribution still needs a separately managed signing key.

The iOS project is prepared in `ios/`. On a Mac, run `npm run sync`, then build/sign with Xcode. Expo Go does not run Capacitor apps.

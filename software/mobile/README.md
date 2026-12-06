# Monitor mobile

Capacitor bundles the existing `software/web` UI into Android and iOS. The app opens one local meter directly. Record dated kWh balances, review history and see estimates without login, Internet or a live database. Records stay in this app's local storage; they are not shared with the website or other devices.

**Add Balance** accepts manual entry or a meter photo. Taking or choosing a photo sends a compressed copy through Monitor's HTTPS backend to Google Gemini; scanning needs Internet. Photo actions become a loading indicator while scanning. Check or edit the suggested kWh and observation time before Save. Discard closes only the draft. If the reading is unclear or scanning fails, enter it manually. Monitor does not save photos; local balance history stays on the phone.

After the first saved balance, **Enable Reminders** asks the phone for notification permission. It schedules the next 12 Mondays around 09:00 phone time with estimated kWh and days remaining, plus one alert when the estimate reaches 10 kWh. Changed readings and returning to the app refresh the schedule; **Disable Reminders** and **Delete All** cancel it. The app sends no server push and requests no exact-alarm permission. Delivery time is approximate, and estimates can become stale if no new reading is recorded. The website has no reminder control.

The app has no external `server.url` or account login. It uses Capacitor's built-in native HTTP method for the photo request, separate from web account cookies/CORS. `npm run sync` reads `MOBILE_API_BASE_URL` from the one ignored `software/.env` (or `APP_BASE_URL` if already public HTTPS). Use the deployed Monitor origin, never phone-local `127.0.0.1`. The APK below is a debug build; iOS compilation needs macOS/Xcode. Clearing app data or uninstalling erases local readings.

Earlier APKs remain in ignored `builds/`. Run the sync and build commands below to include the latest shared UI in a new APK.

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

The last completed APK is `software/mobile/builds/monitor-gemini-photo-2026-12-06.apk`; it predates Tasks 134 and 118. After a successful build, copy `android/app/build/outputs/apk/debug/app-debug.apk` to `builds/` before installing. Try a fictional or non-identifying meter photo first, confirm the draft, and check the forecast after saving. Also try an unreadable photo and manual entry. A real Gemini key and provider quota are required for live photo recognition.

Keep the two named Docker volumes when rebuilding: the debug signing key in `monitor-capacitor-debug-keys` allows later debug APKs to update this build. The archived Task 116 APK used a different temporary key. If it is already installed, do not uninstall it while it holds guest records. Release distribution still needs a separately managed signing key.

The iOS project is prepared in `ios/`. On a Mac, run `npm run sync`, then build/sign with Xcode. Expo Go does not run Capacitor apps.

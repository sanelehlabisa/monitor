# Task 116: Online mobile wrapper

## Outcome

Build a small Capacitor Android/iOS wrapper under `software/mobile` that opens the deployed HTTPS Monitor app. It shows the full web app, including guest use, email login, meters, history and sharing, without duplicating UI code.

## Questions and answers

- The owner chose Capacitor to reuse the exact web UI instead of rewriting it in React Native. Task 115's `software/web` move stays; `software/mobile` becomes a small native wrapper, not a second UI implementation.
- The owner extended the approved guest scope to full web-app parity. The existing cookie login needs a same-origin page, so the owner chose an online debug wrapper that loads `https://monitor.roventics.com` in the WebView. It requires internet and the deployed site; it is a testing path, not a production app-store release. Local guest data belongs to this app's WebView and may differ from phone-browser storage.
- The owner does not want Android Studio installed. Build a debug Android APK through Docker with an Android SDK image and Gradle if this machine can pull/build it. iOS compilation still needs Mac/Xcode or a cloud build.
- For fast UI checks while developing, open the web UI on a phone browser. The wrapper reflects the deployed web revision; local web changes need deployment to appear inside it. Expo Go cannot run Capacitor; an installed APK is needed to test native behaviour.
- No unresolved questions.

## Scope and reuse

- Add a small Capacitor project in `software/mobile` with an HTTPS server URL and Android native project; prepare iOS configuration where the tooling permits on Windows. Keep the wrapper thin: no second UI or forecast implementation.
- Preserve the production web build, backend, authentication and Docker behavior. No parallel server.
- Replace the uncommitted Expo scaffold generated during this task after checking its files and recording retired paths in `changes.md`.
- Update `software/mobile/README.md` with a Docker debug-APK command, install/testing steps, online limits and the Mac/Xcode requirement for iOS builds. Update current context and ticket status.

## Verification

- Build the normal web app and run existing web checks. Check the deployed URL without logging in or changing live data.
- Run Capacitor configuration/sync checks for available platforms, then try the Docker Android debug-APK build. Keep generated APKs and build caches out of Git. Report any device-testing limit in `changes.md`.

## Exclusions

No backend or database changes, camera/notification plugins, app-store release, deployment, commit or push. Do not start or restart the existing Docker services. A bundled offline release and native account authentication need separate design and approval.

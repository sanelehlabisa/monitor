# Task 131: Mobile balance photo OCR

## Outcome

In the local-only Android/iOS app, a user can take or choose a meter photo when adding a balance. On-device OCR reads it asynchronously and proposes a kWh value in the existing form. The user checks or edits the value and observation time, then saves; the existing forecast updates.

## Questions and answers

The owner requested a small, fast existing model and separate work that updates the balance flow when done, then approved this prompt. OCR runs on the phone, off the UI thread, while the app is open. If the app closes mid-scan, the user retries; there is no persistent job queue. Camera and gallery are both available. OCR never saves a reading without user confirmation.

## Scope and reuse

- Reuse `software/web`'s `LedgerPanel`, GuestPage, local balance store and forecast. Manual entry remains available. Show photo actions only in the native app; account/web flows remain unchanged.
- Use Capacitor Camera for a new photo or gallery image and an existing on-device native OCR plugin: Android's bundled Latin ML Kit model (about 4 MB per ABI); iOS Apple Vision. The plugin supports this app's Capacitor 8 and iOS Swift Package Manager. Check package compatibility/license before installation. No server, Python/PyTorch service, network permission or second database.
- Run one scan at a time, show a short progress state, and never block the form's main UI thread. Prefer a clear number beside `kWh`/`balance`; accept a sole plausible number. Ambiguous or unreadable output leaves the field for manual entry. Do not silently guess from unrelated numbers or automatically save.
- Suggest observation time from valid photo metadata when available, otherwise current local time. Keep it editable. Do not put photos or OCR text in balance history or upload them. Keep the preview in memory only for the current entry.
- Update the mobile README, current context and iteration plan to reflect the changed OCR direction; retain Tasks 120–121 as deferred backend research, with stable IDs.

## Verification

- Run the existing web checks, web build, Capacitor sync and Android Docker debug APK build with the persistent signing key. Inspect the APK for bundled OCR assets and unchanged Internet permission. Exercise clear, ambiguous and unreadable sample images without saving any unconfirmed reading. Report that physical Android camera/OCR and signed iOS behavior need device checks if unavailable here.

## Exclusions

No backend endpoint, image upload, long-running background service, automatic save, new database table, OCR training, weekly notification, commit, push or deployment.

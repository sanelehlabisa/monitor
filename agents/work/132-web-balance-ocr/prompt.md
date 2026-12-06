# Task 132: Shared web and mobile photo OCR

## Outcome

The Docker-served website lets guest and signed-in users choose a meter photo from Add Balance. The same browser code in the bundled mobile app handles photo selection and OCR. It proposes kWh in the existing form; the user checks or edits the value and observation time before saving.

## Questions and answers

The owner reported that the working Docker web app has no image/OCR option. Task 131 limited photo actions to the native app. The owner approved Task 132 and clarified the direction: implement in the web source first, then bundle that exact UI and OCR code in mobile rather than maintain separate native recognition. Capacitor already bundles the web UI in a native WebView. Browser file metadata is not a reliable observation time, so start with the current local time and leave it editable.

## Scope and reuse

- Reuse `software/web/src/routes/meters/components/LedgerPanel.tsx` and `routes/guest/photoBalance.ts` for both guest and account meters. Add a clear Choose Photo action to the expanded Add Balance form on web and mobile; on phones, a Take Photo action may use the browser's camera file input. Do not maintain two recognition implementations.
- Run a single, on-demand browser OCR worker for selected images. Serve all required OCR code/model assets with the web build and mobile bundle rather than sending photos to a backend or third party. Keep the main page responsive and release the worker after the scan. Load OCR code only on request.
- Limit selection to images, show a small preview/progress/failure message, and never auto-save. If OCR is ambiguous or fails, leave manual entry available. Do not persist photos or OCR text. Keep the current number parser conservative.
- Remove the superseded native OCR/Camera dependencies and permissions only after the shared browser path is verified. Use `software/mobile`'s existing build/sync script to bundle the web build, then produce a new debug APK with the existing signing-key volume. Preserve the app identity and local guest data upgrade path.
- Update concise web/mobile/OCR documentation and current context.

## Verification

Run the web build and existing checks. Exercise a clear, ambiguous and unreadable image through the web form, including the editable observation time, failed-scan recovery and manual entry. Confirm OCR assets use local URLs, images stay in the browser, and guest/account save paths remain unchanged. Sync/build the Android debug APK and inspect its bundled assets and permissions; report physical Android/iOS camera or OCR checks that cannot be done here. Check the normal dev Docker web page if the running service is available, without restarting services or changing live data.

## Exclusions

No backend upload, Python/PyTorch OCR service, new database fields, automatic save, OCR training, unrelated mobile redesign, commit, push or deployment.

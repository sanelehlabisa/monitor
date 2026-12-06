# Task 133: Gemini photo balance

## Outcome

Replace the inaccurate bundled OCR with an optional Gemini photo scan in the shared web/mobile Add Balance form. A scan suggests one remaining kWh value; the user edits and confirms it before saving. Manual entry and local balance history still work without Internet.

## Questions and answers

- The owner asked to use the Job Talk Gemini approach temporarily to ship the photo feature faster. This means the chosen photo is sent from Monitor's backend to Google only when Scan is chosen. Say this plainly beside the photo action.
- Google's data-use terms differ by API tier; document the chosen tier before using real meter photos.
- Use a separate `GEMINI_API_KEY` in Monitor's existing ignored `software/.env`. Reuse Job Talk's request pattern, never its credentials or code files. If no key is configured, the app still starts and manual entry works.
- The bundled Capacitor app keeps its local records and UI. Photo scanning alone needs Internet and calls Monitor's public HTTPS backend. The app embeds only that public base URL, never the Gemini key.

## Scope and reuse

- Reuse the shared `LedgerPanel` photo form, its editable observation time and existing kWh validation. Replace Tesseract with one image-to-JSON backend call; never auto-save or store the photo. Keep a manual-entry fallback for unclear/failed scans.
- Add a small unauthenticated photo-suggestion endpoint for web guests, signed-in users and the local-only mobile app. Accept only a bounded JPEG image; resize/compress in the client and reject oversized or malformed input on the server. Ask Gemini for the **remaining balance**, not a meter serial, token or purchased amount; return no suggestion if uncertain. Validate the model output before returning it.
- Use Job Talk's REST/structured-JSON pattern with a short timeout and no automatic paid retries. Keep the key and photo out of logs. Add a small global request cap plus documented provider quota as safeguards for the public, billable endpoint; no new database table or service.
- Web calls its same-origin API. Mobile uses Capacitor's built-in native HTTP method and the public HTTPS origin from `APP_BASE_URL` at APK build time, avoiding changes to account CORS/cookie rules. Restore Android Internet permission. Keep one shared UI and local history; do not introduce mobile login.
- Add `GEMINI_API_KEY` and `GEMINI_MODEL` to the one Monitor env example and both Compose backend mappings. Remove Tesseract dependencies, copied OCR assets and obsolete docs after verifying the replacement. Update concise web/mobile/backend/context docs and record exact retired paths.

## Verification

Use a synthetic meter photo and a mocked Gemini response to check a clear reading, ambiguous/no reading, malformed response, provider error, upload limit and manual fallback. Run the existing web build/checks and backend checks relevant to the new endpoint. Sync and build a fresh Android debug APK; inspect its embedded URL and permissions without exposing secrets. Report that real phone accuracy, live Gemini billing/quotas and VPS deployment remain unverified until configured and tested separately. Do not restart current services or touch live data.

## Exclusions

No commit/push, production deployment, live database change, image retention, new OCR training, camera plugin or account-flow redesign.

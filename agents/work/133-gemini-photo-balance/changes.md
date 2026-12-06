# Task 133 results

## Reuse and changes

- Reused Job Talk's Gemini REST pattern (backend key header, inline image, structured JSON, no automatic retry), without copying its credentials. The single shared `LedgerPanel` still requires review/edit of kWh and time before saving for guest/account web and local mobile records.
- Added bounded `POST /api/photo-balance`. It accepts compressed JPEG only, does not store photos, validates Gemini output as a non-negative three-decimal kWh value or null, and returns generic provider errors. A process-wide 100-scan UTC-day pilot cap guards the unauthenticated endpoint; it resets on restart, so provider quota remains necessary.
- Web uses same-origin `/api`; mobile uses Capacitor's built-in native HTTP method. Android Internet permission is restored only for the optional photo scan. Manual entry and local phone history remain offline. No account cookie/CORS change, database migration or new service.
- One ignored `software/.env` now has blank `GEMINI_API_KEY`, a model name and `MOBILE_API_BASE_URL=https://monitor.roventics.com`. The mobile URL is separate because this machine's `APP_BASE_URL` is phone-local `https://127.0.0.1`; only the public URL enters the APK. No key entered the web or native bundle.
- Added `httpx` for the Gemini request. Kept the existing `httpx2` requirement because Starlette's TestClient reports it as the supported transport; removing it produced a deprecation warning in an isolated check.

## Retired path and recovery

- Removed untracked Task 132 `software/web/scripts/copy-ocr-assets.mjs` from the active build; recovery copy is ignored `.tmp/task133/retired-copy-ocr-assets.mjs`. Removed its `predev`/`prebuild` hooks, Tesseract packages from web package/lock, the text parser from `software/web/src/routes/guest/photoBalance.ts`, and its now-irrelevant existing assertions in `software/web/src/App.test.tsx`.
- Moved generated `software/web/public/ocr/` assets to ignored `.tmp/task133/retired-ocr-assets/` after checking the resolved paths stayed in the workspace. `software/web/dist` and the synced native bundle no longer contain OCR assets. Earlier Task 131/132 work records and APKs remain. `.dockerignore`/`.gitignore` retain the old generated-path exclusion to prevent accidental packaging if recovered.

## Verification

- Final web TypeScript/Vite build passed; 43 existing web checks passed.
- Backend image built from final source. A disposable isolated check at `.tmp/task133/check_photo.py` passed clear reading, null/ambiguous, malformed response, provider error, bad JPEG, oversized request, daily cap, no-key behavior, no-store header and key-in-header/request-body contract. It used fictional settings, mocked Gemini, no database and no external API call.
- Both Compose files passed `config --quiet`. Capacitor sync and Android Gradle debug build passed. APK: `software/mobile/builds/monitor-gemini-photo-2026-12-06.apk`, SHA-256 `9DBCF98D583217EA5ED83F322CF6037CAC7AC9AF897898AF0FD827A6191ED3D4`.
- Inspected synced Android bundle and APK archive: public Monitor URL present; `127.0.0.1/api/photo-balance`, Gemini key name and Tesseract absent; no OCR assets in the APK. Merged Android manifest includes Internet, no Camera or Network State permission.

## Limits and next use

- `GEMINI_API_KEY` remains blank in Monitor's ignored `.env`; real scans return unavailable until the owner adds a key and rebuilds/restarts the backend. Set a provider quota and review the chosen API tier's photo data terms before public scanning. No live Gemini or physical Android/iOS image-accuracy test was performed; iOS requires Mac/Xcode. The already-deployed app and running local services were not restarted or changed.
- No commit, push, deployment, live record, real account, real image or external Gemini call was made.

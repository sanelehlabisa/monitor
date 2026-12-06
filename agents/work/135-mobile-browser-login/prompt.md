# Task 135: Mobile login and local import

## Outcome

The bundled app remains a local guest meter. Its Log in with email action opens Monitor in the phone browser, then copies the current local meter/readings into that account after OTP login. The phone keeps its originals.

## Questions and answers

- The owner wants mobile login in the browser, but also wants local readings copied to the account. Browser storage cannot read installed-app storage.
- The owner approved a one-time transfer after login: tapping Log in with email uploads a bounded copy to Monitor's backend, receives an unpredictable short-lived code, and opens website login with only that code in the URL fragment. The site clears the fragment and imports only after OTP login. Failed/expired transfers leave phone data intact and can be retried.
- This is a one-time copy, not ongoing sync. Future native guest readings stay local; account meters remain in the browser. No mobile account token or cookie is added to the app.

## Scope and reuse

- Reuse Task 117's Capacitor Browser handoff, Task 133's public HTTPS URL, the shared React UI and existing guest/balance schemas. Keep no remote `server.url`.
- Add one bounded anonymous transfer-create endpoint and one authenticated claim endpoint. Keep transfers in a small time-limited in-process store for this single-worker pilot; cap size/count, use an unpredictable one-time code, never log code/readings, and create account data only after claim. No new DB table. A backend restart before claim expires the transfer; the phone copy remains.
- On claim, reuse direct-SQL meter/balance helpers in one transaction, handle duplicate meter names and replay safely, and clear the transfer after import. The browser route holds only the code until login, then shows the imported meter or a clear retry message.
- Add one native Log in with email action. If the meter is empty, open login directly; otherwise prepare a transfer first. Re-add only the Browser plugin and minimal API helpers. Update docs/context.

## Verification

Use fictional histories to check authenticated import, missing/expired/replayed code, oversized data, unauthenticated claim denial, account isolation and failed-import retry. Run web build/checks, Capacitor sync and Android debug build. Inspect APK for the public login URL, Browser plugin, no `server.url` and no Gemini key. Report native login/return behavior that needs a phone check.

## Exclusions

No silent deletion of local history, continuous phone/account sync, mobile token auth, new DB table, unrelated OTP change, live data import, service restart, deployment, commit or push.

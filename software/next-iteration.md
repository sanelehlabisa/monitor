# Balance-first mobile iteration

Plan revised on 5 December 2026. Tasks 112, 123, 129 and 115 were approved and implemented in source; other planned tickets do not approve building or deployment. The existing database remains unchanged until its one-time upgrade is deliberately applied. Keep accounts and balance history working. Before implementing another ticket, create its `agents/work/<id>-<title>/prompt.md` and obtain approval as required by `AGENTS.md`.

## Product rule

One balance in kWh is enough to start. Default the reading time to now and allow correction. Use the labelled 10 kWh/day starting rate until valid history supplies a personal rate. Keep a single straight-line projection from the latest balance; no ML or complex segmented fit.

Use only dated balance readings. A lower later reading gives observed use over that interval; skip an interval when the balance rises, and start projecting from the new actual reading. If no usable interval remains, use the labelled 10 kWh/day starting rate. Do not ask for or store top-up amounts. A purchase can still be hidden when the later balance is lower; estimates cannot detect that reliably.

Earlier planning ideas, now deferred from the visible app, were:

- **Reserve option:** buy by the estimated date balance reaches **30 kWh**; recommend enough kWh to cover about 30 days from that date after accounting for remaining units. If already below 30 kWh, the date is now.
- **Monthly option:** retain the next 1st-of-month plan, using the actual number of days in that month and the balance projected for that date. If the meter would run out sooner, make the reserve option prominent.

All dates and amounts are estimates. Keep the separate 30 kWh low-balance reserve hardcoded for this iteration; a per-meter reserve setting is later work.

Task 128 keeps the web screen to one Estimate card: estimated balance, remaining days and predicted run-out. The current UI puts Show more on the left and Add Balance on the right inside that card; Show more reveals History and Sharing. Meters and Add Meter share a row; the form expands on request. Admins see all meters without My/All tabs. Navigation omits account email. Additional top-up, Monthly requirement and calculation details are not shown. Backend monthly calculations remain for reminders; a later purchase-options ticket needs fresh product approval.

Task 128 supersedes Task 122's calculation Show more and Tasks 126/127's Advanced layout. The current Show more reveals only History and Sharing. Tasks 112/123 use balance readings only and remove top-up entry/history from source. The earlier optional top-up question and 10 kWh comparison threshold are withdrawn. Existing database top-up rows remain until the separate approved SQL upgrade is applied.

## Ordered tickets

| ID | Ticket | Small result |
| --- | --- | --- |
| 112 | Balance-only rate | Derive usage from decreasing balance intervals, skip rising intervals, and keep backend/guest forecasts aligned. |
| 113 | Purchase dates | Deferred: revisit whether reserve/monthly options help users before adding new visible dates or amounts. |
| 114 | Web planning options | Deferred with 113; do not restore secondary estimates or Advanced without a revised approved prompt. |
| 115 | Web folder | Implemented in source: moved the existing web app to `software/web` and updated Compose/build/docs paths. Deployed behavior is unchanged. |
| 116 | Mobile debug wrapper | Implemented in source: Capacitor loads the deployed HTTPS web app for full guest/account parity, with no copied UI. Android debug APK uses Docker; iOS project needs a Mac/Xcode build. Online testing only. |
| 117 | Bundled mobile guest | Implemented, then superseded by 130: bundled web UI with account login through the phone browser. |
| 130 | Local-history mobile | Implemented in source: open the local meter directly, remove mobile login/browser access; Task 133 later restored Internet access for photo scanning. |
| 118 | Phone reminders | Ask permission after a forecast exists. Schedule a weekly local reminder showing estimated run-out and a separate warning when projected balance reaches 30 kWh. Reschedule on changed readings; no server push or new DB column. |
| 119 | Mobile beta | Share a small test build, observe first balance entry and repeat use with consented feedback, and compare friction with the web experience. Do not infer the web format caused the earlier lack of users. |
| 120 | OCR trial | Deferred in-house OCR research, only if usage justifies replacing Gemini. |
| 121 | OCR entry | Deferred in-house OCR integration; Task 133 covers the current provider scan. |
| 131 | Mobile photo OCR | Use native on-device recognition to propose kWh and observation time in Add Balance; confirm before saving. |
| 132 | Shared photo OCR | Replace the native-only path with browser OCR in the web source, then bundle the same code for mobile. |
| 133 | Gemini photo balance | Replace inaccurate browser OCR with an optional backend Gemini suggestion shared by web/mobile; confirm before saving. |
| 124 | Interface clarity | Implemented in source: display-first meter name, clearer existing actions and narrow-row wrapping. Browser visual review remains. |
| 125 | Balance form | Implemented in source: compact Record balance button and inline form with visible, prefilled observation time; broader polish stays in Task 124. |
| 126 | Meter planning layout | Implemented, then superseded by 128: Advanced toggle and secondary figures removed from the current UI. |
| 127 | Meter header controls | Implemented, then simplified by 128: `Meter Name: <name>` remains; Advanced removed. |
| 128 | Simple meter workspace | Implemented in source: two-figure Estimate card with Add balance, collapsed History/Sharing, labelled list actions and public-only credit. |
| 129 | Landing entry layout | Implemented in source: equal outer widths, code-drawn meter visual, compact benefits in the hero, and email/guest choices with an email form in the same panel. |

Task 130 keeps the bundled Material UI app's single local meter, with no external `server.url` or login. Task 133 replaces Task 132's browser OCR: the shared photo picker sends a selected image through Monitor's backend to Gemini and fills a draft, never an automatic save. Manual readings and local history still work offline. The deployed website and cookie login remain separate. The APK is a debug build; phone accuracy, provider quota and release signing remain to check. Phone reminders remain Ticket 118.

Existing open guest account-save, remembered-login and deployment tickets retain their IDs. Reconcile them when preparing Tickets 117 and 119; do not duplicate or silently mark them complete. Hardware, payment execution and unrelated research remain outside this iteration.

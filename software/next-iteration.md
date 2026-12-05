# Balance-first mobile iteration

Plan revised on 5 December 2026. Tasks 112 and 123 were approved and implemented in source; the other tickets do not approve building or deployment. The existing database remains unchanged until its one-time upgrade is deliberately applied. Keep accounts and balance history working. Before implementing another ticket, create its `agents/work/<id>-<title>/prompt.md` and obtain approval as required by `AGENTS.md`.

## Product rule

One balance in kWh is enough to start. Default the reading time to now and allow correction. Use the labelled 10 kWh/day starting rate until valid history supplies a personal rate. Keep a single straight-line projection from the latest balance; no ML or complex segmented fit.

Use only dated balance readings. A lower later reading gives observed use over that interval; skip an interval when the balance rises, and start projecting from the new actual reading. If no usable interval remains, use the labelled 10 kWh/day starting rate. Do not ask for or store top-up amounts. A purchase can still be hidden when the later balance is lower; estimates cannot detect that reliably.

Show estimated run-out and two separate planning options:

- **Reserve option:** buy by the estimated date balance reaches **30 kWh**; recommend enough kWh to cover about 30 days from that date after accounting for remaining units. If already below 30 kWh, the date is now.
- **Monthly option:** retain the next 1st-of-month plan, using the actual number of days in that month and the balance projected for that date. If the meter would run out sooner, make the reserve option prominent.

All dates and amounts are estimates. Keep the separate 30 kWh low-balance reserve hardcoded for this iteration; a per-meter reserve setting is later work.

Keep the first screen focused on estimated balance, remaining days, run-out and the primary buy-by recommendation. Put **Additional top-up** and **Monthly requirement**, with their explanatory text, behind a collapsed **Show more** control by default. The monthly planning option remains available there. Use the same disclosure on web and mobile; opening it does not change any calculation.

Task 122 moved the web forecast's two secondary figures and calculation timestamps under Show more. Tasks 112/123 use balance readings only and remove top-up entry/history from source. Ticket 114 should reuse that flow. The earlier optional top-up question and 10 kWh comparison threshold are withdrawn. Existing database top-up rows remain until the separate approved SQL upgrade is applied.

## Ordered tickets

| ID | Ticket | Small result |
| --- | --- | --- |
| 112 | Balance-only rate | Derive usage from decreasing balance intervals, skip rising intervals, and keep backend/guest forecasts aligned. |
| 113 | Purchase dates | Calculate reserve and monthly options with clear examples, including one reading, zero use, exhausted balance and month rollover. Keep backend/guest results aligned. |
| 114 | Web planning options | After Task 123, show the reserve and monthly options with Task 122's Show more control; no second balance-entry implementation. |
| 115 | Web folder | Move the existing frontend to `software/web`; update Compose/build/docs paths without changing deployed behavior. Keep `software/backend` as is. |
| 116 | Mobile guest | Add `software/mobile` with Expo/React Native for Android and iOS. Mirror the web theme, balance-first guest flow and collapsed Show more details using local storage and the same forecast contract. |
| 117 | Mobile account | Reuse email login and existing scoped API for saved meters/history. Preserve guest data and use the separately planned explicit account-save flow; no silent sync. |
| 118 | Phone reminders | Ask permission after a forecast exists. Schedule a weekly local reminder showing estimated run-out and a separate warning when projected balance reaches 30 kWh. Reschedule on changed readings; no server push or new DB column. |
| 119 | Mobile beta | Share a small test build, observe first balance entry and repeat use with consented feedback, and compare friction with the web experience. Do not infer the web format caused the earlier lack of users. |
| 120 | OCR trial | In isolated backend research, try a prebuilt PyTorch-based OCR reader on consented meter photos. Check digit/unit accuracy, unreadable cases, image metadata dates, CPU cost and privacy before app integration. |
| 121 | OCR entry | If the trial is useful, add an optional backend upload that returns a proposed kWh reading and photo time. The user edits/confirms both before saving; missing metadata defaults to now. Do not retain raw photos by default. |
| 124 | Interface clarity | Improve button visibility, display-first editing and responsive widths; details are in `agents/work/124-interface-clarity/prompt.md`. Do after the balance-entry flow. |
| 125 | Balance form | Implemented in source: compact Record balance button and inline form with visible, prefilled observation time; broader polish stays in Task 124. |

Mobile uses native components; Material UI remains the web UI. Local guest records on the phone and in the browser are separate; account storage uses the existing backend. [Expo supports Android/iOS builds](https://docs.expo.dev/build/introduction/) and [local scheduled notifications](https://docs.expo.dev/versions/latest/sdk/notifications/). A [prebuilt PyTorch-based OCR option](https://github.com/JaidedAI/EasyOCR) can be evaluated in Ticket 120; no OCR dependency is added now. Backend image upload is an explicit choice for guest users because it sends their photo to the server.

Existing open guest account-save, remembered-login and deployment tickets retain their IDs. Reconcile them when preparing Tickets 117 and 119; do not duplicate or silently mark them complete. Hardware, payment execution and unrelated research remain outside this iteration.

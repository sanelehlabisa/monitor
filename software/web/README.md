# Web

React, Vite and Material UI application with passwordless email login, meter
management and manual kWh history. It restores cookie sessions through
`/api/me`, supports email/code/resend/logout, and lets a signed-in user add,
list, select, rename and delete nickname-only software meters.

Task 136 keeps Log In and Open (without email) on the landing page;
`/login` renders the same entry layout. Task 092 adds `/guest`: one local meter with
the same record/forecast panels, add/edit/delete, rename, reload/resume and clear.
Guest history is stored under `monitor.guest.v1` as version 2 balance-only data;
valid version 1 data is migrated locally. No ledger API requests are made.
Account import/login-and-save and three-day remembered login remain future slices.
The same UI is bundled by Capacitor for local-only mobile use. Native startup
opens GuestPage directly and skips the account API; login stays available on the
website only. On web and mobile, Add Balance can choose a photo. A bounded JPEG
goes through Monitor's backend to Gemini, which proposes kWh for confirmation.
Monitor does not store the photo. Manual entry and the website's cookie/API flow
remain available. Scanning needs Internet and a configured Gemini key/model;
local guest history does not.
While scanning, photo buttons give way to one centered spinner. The open form
hides Add Balance, uses solid Save/Discard actions, and puts Show more below it.
Guest History has a confirmed Delete All action for local records.
Only the bundled phone app offers opt-in local notifications after a saved
balance; the website and backend do not schedule them.
Tasks 112/123 supersede top-up entry described in older ticket history below.
Task 124 displays meter names as text until Edit is chosen and makes existing
meter/history/sharing actions clearer at narrow widths.
The detail page shows `Meter: <name>`. Rename a meter from its row in Meters.
The Estimate card shows balance and days/run-out, with Show more on the left and
Add Balance on the right. Show more reveals History and Sharing below it. Meter rows have plain names
and labelled View/Edit/Delete actions; View uses an eye icon. Add Meter expands
the name form beside the Meters title. Admins see all meters without a My/All
toggle. The signed-in email is absent from navigation on every page. The red
navigation action is labelled Log out.
The Roventics credit appears at the bottom of public entry pages only. Every
route uses the same `lg` outer width. The landing page has no navigation header;
sign-out and signed-out `/meters` or `/login` visits use `/` as the home URL.
The landing hero uses a code-drawn meter and clock illustration with its three
benefit points inside the hero. The narrow, borderless entry panel sits on the
right at wide widths and below the hero on phones. Log In reveals email entry
in that panel; Next requests a code, then the same panel shows code entry.
Back returns to email, then the Log In/Open choices. Resend remains available.

Task 095 added a concise product introduction and three uses on home; current
copy covers balance, run-out and dated reading history. HomePage uses
existing blue/teal tokens and light surfaces.

The following describes the current UI. Task 059 makes stored DB roles active;
Task 063 implements the shared backend; Task 064 applied its safe DB transition.
After the initial health timeout/diagnostic, the user started the full stack.
Read-only checks passed for served UI/deep links, transformed main/App modules,
branding assets and signed-out API denial through the frontend proxy. Those checks
left services running then; Task 071 later found all four stopped and preserved
that state. Its isolated real-browser functional groups passed, while framing/
UI sign-out checks were incomplete; this is not live household/VPS acceptance.
Task 065 added minimal sharing; Task 066 added calendar-month planning.

Regular users receive their accessible meter memberships from the backend.
Users whose stored type is `admin` can see every meter's creator email and the same
select/rename/confirmed-delete controls for all meters. Task 039 hides the nav
role badge without changing administrator access. New
meter creation remains intentionally name-only and always belongs to the signed-
in user.

Administrators see all system meters with Created by labels. Regular users see
only their current memberships. The backend enforces access for both.

Task 047 shows Search/Clear only when the list has more than 10
unfiltered meters, or a query/filter is active. It sits below the Meters/Add Meter
row and never on details.
Erasing a draft does not discard the applied filter or disable its Clear action.
Zero/one-result searches keep the field visible; a successful full reload clears
filtering. Each account requests its authorized server scope; create/delete keep the
unfiltered count current. Account changes reset counts/query and ignore old replies.

Search calls `GET /api/meters?q=...&mine=true` for regular users; admin requests omit `mine`.
Regular users remain limited to current memberships regardless of that flag.
The backend matches names/current member emails. There is no duplicate
client-side keyword matching or pagination. Visible meter rows are numbered
1, 2, 3... in their current order, restarting for each search/view; these are
display ordinals, not persisted meter identifiers. Create remains unnumbered.

Development uses polling to watch bind-mounted sources because Docker Desktop
can miss native file-change events. When dependencies change, refresh the named
frontend dependency volume and restart the frontend as described in the software
README; rebuilding an image alone does not update an existing dependency volume.

Run checks from this directory with:

```powershell
npm test
npm run build
```

## Source layout (Task 062)

`App.tsx` keeps session state, manual URL/history handling and coordinated
meter/ledger requests, including the existing stale-response guards. Screens
and their existing components are grouped without a new routing dependency:

```text
src/
  App.tsx, main.tsx
  routes/home/HomePage.tsx
  routes/login/LoginPage.tsx
  routes/meters/MetersPage.tsx, MeterDetailsPage.tsx, meterRoute.ts
  routes/meters/components/MeterSection.tsx, MeterSearch.tsx
  routes/meters/components/ForecastPanel.tsx, LedgerPanel.tsx
  routes/meters/components/SharingPanel.tsx
  components/Navigation.tsx
  lib/api.ts, dateTime.ts, theme.ts
```

API/date/route-helper tests live beside those helpers; `App.test.tsx` retains the
existing screen assertions. Task 093 added the public `/login` choice route;
Task 129 keeps that URL as an alias of the landing page;
protected meter links retain their requested URL and offer the login choices.
Restored sessions still use account routes. The old mixed screen files have no re-export
shims; their committed originals remain recoverable from Git history.

## Docker targets

`development` retains Vite on port 5173 and bind-mount reload. The default
`production` target builds with the existing npm lockfile and copies only `dist/`
into `nginx:1.30.6-alpine3.24`; Node/npm and application source are not copied into
the serving stage. Local `.env*` files are excluded from the build context.

Production Nginx serves the built app on internal HTTP80. Task 083 follows Job
Talk's shared-proxy pattern: Roventics Nginx owns public HTTP redirects and HTTPS,
then forwards to `monitor-frontend:80` over `roventics_proxy`. The standard Nginx entrypoint
substitutes only `APP_URL`, supplied by Compose from `.env`'s `APP_BASE_URL`.
An Nginx map extracts its host/port authority; no custom startup script or extra
authority setting is needed. The backend still validates the HTTPS origin after
Task 078 replaces its settings object with direct environment reads.
Other Nginx variables remain intact. It forwards
`/api` and `/api/...` to `backend:8000` using runtime Docker DNS, preserving path,
query, methods and API errors. Other application routes fall back to `index.html`;
missing `/assets/...` files return 404 rather than SPA HTML.
The frontend health check uses internal HTTP.
Run production directly with `docker compose -f prod.docker-compose.yaml up --build`
from `software/` after the shared-network/proxy setup in the
[operator guide](../nginx/README.md). The frontend's `127.0.0.1:8082:80` binding
is for private diagnostics; the production backend has no host binding.
`.env` uses `APP_BASE_URL=https://monitor.roventics.com`, with no binding variables.
Development Vite remains localhost:5173 and ignores production settings.
Public certificates stay at the shared edge and are not mounted into Monitor.

Production requires the external `roventics_proxy` network. The internal gateway
fixes canonical Host/scheme and removes client forwarding headers. There are
exactly two Compose files, three production services and no profiles, extra proxy
service or extra environment files. Standalone local HTTPS is superseded by this
shared-edge setup; development still works independently. Certificate coverage,
DNS and production SMTP/secrets must be configured before public acceptance.

Task 072 patches the production Nginx pin and adds a small gateway write boundary:
unsafe API methods reject a supplied foreign/null Origin or same-site/cross-site
Fetch Metadata. Exact configured HTTPS-origin and headerless non-browser requests
retain backend cookie/authorization checks; GET/HEAD/OPTIONS stay unchanged.
Responses prohibit framing through `X-Frame-Options: DENY` and CSP `frame-ancestors
'none'`, not a broad CSP. OTP client/aggregate budgets belong to the public edge
before IP stripping, as documented in the operator guide. No UI/auth API changes.

## Navigation and meter links

Task 048 keeps Back on the left when a meter is open and replaces the former
account icon/dropdown with a direct red Sign out button on the far right.
The signed-in email sits beside it with a 4px gap on phones, tablets and desktop;
it truncates rather than displacing the button or branding, with the full email
retained as text/title. Sign out reuses the existing handler and pending guard.
Task 049 adds the MUI Logout icon beside Sign out on every screen, distinct from
the Back arrow. A compact icon gap and narrower phone padding preserve space
for the email; longer emails may truncate further. The red button and label stay.
Task 044's combined branding stays: a 48px logo above the Monitor name in the
centre, with both navigation controls vertically centred against that block.
Equal flexible side columns keep branding centred even without Back.
Login/session loading retain centred stacked branding without navigation controls.
Task 097 restores the original linked Roventics logo and credit below the app.

Selecting a meter uses `/meters/<uuid>`. Direct links and reload restore the
authorised meter, including after email login; browser Back/Forward and the Back
button update the workspace without a routing dependency. Malformed, missing
or inaccessible meter links show recovery guidance without exposing another
user's records. Task 041 uses `/meters` for the list; `/` and `/meters/` remain
compatible entry links and canonicalise after sign-in. Back and logout return to
`/meters`. Failed opens
can be retried, and leaving a meter invalidates older dashboard responses.

The signed-in container is wider. The selected meter heading shows its name;
name editing stays on its list row. Creator email stays available in admin list
rows, not in details.

Every accessible meter-list row shows the name as text with View, Edit and Delete
buttons. Edit opens an inline name editor; Save/Enter persists, Escape or Cancel
closes it. Delete confirms the named meter and warns that its balance records
will also be deleted. Actions do not nest buttons.
Rename failures retain the draft for retry; conflicting controls are disabled
while saving, without hiding the row. A rename under search refreshes the server
query rather than introducing client-side keyword matching. Administrators have
the same actions for every meter in their full list. Task 063 updates backend access
to memberships without adding sharing controls to this UI.

Task 039 centralises typography in the existing MUI theme: one Arial/sans-serif
font stack, 16px body/labels/buttons and 20–22px headings/forecast values at the
default browser text size. Task 041 reduces the scale to 14px body/labels/buttons,
18px headings and 20px forecast values, with smaller fields/button padding.
Button/tab labels no longer force uppercase; stored name casing is untouched.
Rem units retain text scaling. Task 040 replaces the
earlier name/owner heading with aligned keys and values, including on phones.

Task 041 introduced the signed-in section header, which Task 043 changes from
black to the shared brand blue, with white text and rounded
top corners: `Meters` for the list and `Meter <UUID>` for details. Admin-only
My/All tabs sit at the list header's far right; the active tab is white with
blue text and joins the content below. Filters are not shown for one meter.
The full detail ID can wrap on narrow phones rather than overflow.
Task 046 supersedes the filled header/card styling with open sections and
underlined admin tabs, retaining those titles and permissions.

Search has magnifying-glass and clear-cross actions inside the input's right
edge, with accessible labels/tooltips. Enter also submits; clear reloads the
server list. The first list row contains only a name input plus an Add icon,
including empty/search states. Creation still belongs to the signed-in user;
search matching remains backend-driven, with no new API or client-side filter.

### Small visual polish (Task 045)

The shared MUI theme now uses Segoe UI/system sans-serif fallbacks without font
downloads. The compact scale stays 14px body/buttons, 18px headings and 20px
forecast values, with consistent heading/button weights and tabular estimate
digits. Existing wording, controls and content order are unchanged.

Primary blue #005aae, teal #007782 and light-blue #e2f0ff hover/focus remain.
Task 045 initially added tinted cards and a forecast gradient; Task 046 replaces
those choices with the open layout below while retaining its compact typography,
10px input corners and explicit button/icon-button keyboard-focus outlines.
Stacked branding, routes, forms, calculations and factual/estimated labels remain.
This visual pass does not complete the wider Ticket 65 usability review.

### Open phone/tablet layout (Task 046)

Login and the workspace are plain sections on a white page, not enclosing cards.
Slim blue headings and divider lines replace filled title bars. Admin-only My/All
tabs retain their existing ARIA relationships and use the standard blue underline.
The Estimate card shows balance and remaining days side by side, with predicted
run-out below the days. Add Balance inside the card opens its inline form.
Show more reveals History and Sharing below it. Secondary monthly figures and
calculation text are not shown; backend calculations and record order remain.

## Mobile flow

1. Choose email login or local guest use on the landing page. Email and code
   entry remain in the same panel.
2. For an account, select Add Meter to reveal the name field, then create or
   select a meter. Guest use starts with one local meter.
3. Review the Estimate card's balance, remaining days and run-out.
4. Select Add Balance in Estimate to show its inline form. The visible
   observation time starts at now and can be changed. Save stores the reading;
   Discard closes the draft without writing. Photo choices give way to a
   spinner while scanning. Show more moves below the open form.
   Select Show more to correct/delete readings or manage sharing. Use Edit on
   the meter's list row to rename it.
5. Estimates update after a reading and when the planning cycle changes. A
   failed forecast read offers Retry.

The primary entry actions must take only a few seconds on a phone. Do not require
a municipal meter number, tariff, Rand amount, image or device setup. Show the
last actual reading time beside estimated balance, daily usage, remaining days,
predicted run-out, next monthly top-up date and actual-month recommended kWh.

Task 080 shows starting estimates from one balance, visibly labelled with the
backend's assumed 10 kWh/day rate. Two or more valid readings replace the assumption
with that meter's measured usage. No balance shows "Not enough data"; inconsistent
history stays unavailable. Existing add/edit/delete refreshes update all estimates.

Keep compact layouts, clear primary actions and mobile sizing in the native
React/Material UI implementation. Task 014 uses those principles and a local copy of the
approved circular Roventics robot logo. Development browser requests use relative
`/api` URLs through Vite's proxy to the backend; cookies never enter browser
storage or page text.

The signed-in home loads real nickname-only software meter profiles from the
cookie-authenticated API. Creation asks only for a name. Selecting a meter loads
its actual balances, shows the latest factual balance, and provides compact
create/edit/confirmed-delete controls. Show more reveals newest-first factual
readings and sharing; the entry form opens only on request.

Task 128 now shows only estimated balance, days remaining and predicted run-out
in the Estimate card. Add Balance inside the card opens the form. History retains
actual readings and corrections; Sharing appears beside it after Show more. The earlier
monthly recommendation/date layout from Tasks 037/066 is no longer displayed,
though backend monthly calculations remain for reminders.

The dashboard reloads after every ledger change. The routine Refresh control is
removed; a failed estimate read offers Retry. It uses the same dashboard loader as
meter opening and successful ledger changes;
there is no automatic API polling. Task 066 checks the calendar locally with
bounded timers and focus/visibility events, fetching once when the UTC planning
cycle expires. It defers conflicting work and preserves manual error recovery.
Retry is disabled while loading or saving.
Failed reads hide estimates and show `Estimates unavailable` with retry guidance,
not a permanent spinner. Already-loaded records remain available after failure.
If a write succeeded, its form clears/closes and the message confirms it was saved:
Retry repeats only the read, never the balance write. Responses
from a meter left, reopened or signed out of cannot overwrite the newer view.

Empty or inconsistent history shows an explicit state without invented
numbers; valid zero use has no fake run-out date. The signed-in forecast runs
on the backend; the guest forecast uses matching local math. Backend persistence
stays explicit raw SQL through Psycopg, with no
SQLAlchemy, and the replaceable first forecast model is simple math rather than
ML.

History contains balance readings only. Datetime
inputs are interpreted in the calling browser's timezone, converted to UTC for
the API/database and rendered locally when returned.

Task 033 removes reminder settings from the frontend to keep the PoC focused.
The backend API and finite runner remain available for existing opt-ins. New
settings still default off, with the existing hardcoded monthly day 1 and
predicted-low-balance lead time of 3 days; the browser makes no reminder calls.

Hardware status, OCR, anomaly, tariff and payment screens are not V1.

## Repeatable local demo

### Retained sample meters (Task 038)

The local development database contains a separate `monitor-demo@example.test`
user with **Demo Home** and **Demo Shop**. These are synthetic demonstration
records, not household readings. They were added once through the existing
OTP/Mailpit and meter/ledger APIs; the application never automatically seeds data.
Setup reuses existing named demo meters without overwriting their histories.

Sign in with your configured administrator account; its meter list includes all meters.
Find owner `monitor-demo@example.test` in the labelled rows, or use header search
when the view has more than 10 meters. Both profiles can be opened and managed with
the normal admin controls; another regular user cannot read or modify them.
The demo email can also sign in through Mailpit in local development.

At setup on 2026-10-11, Home used 4 kWh/day and displayed approximately 76 kWh,
19 days remaining and an additional 44 kWh for the next 30 days. Shop used
8 kWh/day and displayed approximately 112 kWh, 14 days and an additional
128 kWh. Values change as time passes and Refresh requests a new calculation.
These numbers come from the real backend model, not hardcoded UI values. Real
empty meters still show Not enough data. Both sample profiles are retained for
testing; cleanup below applies only to a new disposable walkthrough meter.

### Disposable manual walkthrough

Use a separate test email and a new meter named `Demo Home`. Get the sign-in code
from local Mailpit at `http://localhost:8025`. Dates below are relative to now;
use the same local clock time for all three records.

| Tab | Record time | kWh |
| --- | --- | --- |
| Balance records | Eleven days ago | 100 |
| Top-up records | Six days ago | 20 |
| Balance records | Yesterday | 80 |

The interval used 40 kWh over ten days: `(100 + 20 - 80) / 10 = 4 kWh/day`.
The summary should show approximately 76 kWh now, 19 days remaining and a
predicted run-out 19 days from now, separate from the next monthly UTC 1st.
Additional purchase is max(0, 4 * target_month_days - 76): 44 kWh for a 30-day
target month, or 48 kWh for 31 days (36/40 kWh for February's 28/29 days).
The latest actual reading stays 80 kWh at yesterday's observation time. Small
differences are expected as time passes; the recommendation subtracts the
estimated kWh currently available, without depleting it to the future 1st.

1. Edit yesterday's balance to 70 kWh. The usage rate should refresh to 5 kWh/day
   without reopening the meter. Restore it to 80 afterward.
2. Edit the top-up to 30 kWh; the rate should become 5 kWh/day. Restore 20 kWh.
3. Delete yesterday's balance and confirm the prompt. One remaining reading
   should show starting estimates at 10 kWh/day. Add yesterday's 80 kWh reading
   again and confirm measured usage returns. Deleting all balances instead shows
   `Not enough data`.
4. Select Refresh to update the calculation time without creating records.
   Reopen the meter or reload the page; records and the session should persist.
5. In another browser profile, sign in with a second test email. The first
   user's meter must be absent. A configured admin can instead select the `All`
   tab, locate the owner-labelled row (or search by email when available) and
   manage that meter.
6. Delete only the demo meter when finished and sign out.

Input times use the browser's local timezone; the API and database retain the
equivalent UTC instants. This walkthrough verifies the technical flow. A real
household trial is still needed to establish whether manual entry is convenient.

## Usability, identity and future installation

Task 042 created planning requirements only. Task 043 implements identity Ticket
58 below; full usability 65, the Ticket 69 refocus and future installation/local
use under 68 need separately approved implementation. The [root roadmap](../../README.md)
owns execution order.

### Ticket 65: Monitor Usability Review

Review the first-user flow: email login -> name-only meter -> manual balance/
top-up records -> understandable forecast. Keep forms on demand and remove
unnecessary fields/screens, not required ownership or factual timestamps.
Review dashboard wording, mobile layout, keyboard/icon accessibility and empty,
loading, save/error/retry states. A new meter must explain the need for two
valid actual readings without displaying invented numbers.

Make actual reading/time clearly distinct from the estimated current balance,
days/run-out and additional energy to buy. Explain that monthly usage is not the
same as additional purchase: 15 kWh/day means 450 kWh for a 30-day target month; with 300 kWh
already available, the current recommendation is 150 kWh extra.

Acceptance: a concise issue/fix review and first-time desktop/phone walkthrough
covering login, meter creation, records, forecast/unavailable states and recovery.
Reuse the compact MUI workspace and the identity delivered through 58 rather
than redesigning the product.

### Ticket 58: Monitor App Identity

Completed in Task 043 using the user's supplied transparent
public/monitor-logo.png (1254 x 1254), retained unchanged. A 48px logo with the
Monitor name appears above both login and the signed-in workspace, including
session loading. Task 044 stacks the logo above its name and shares one row with
signed-in navigation rather than using separate brand/navigation rows.
Browser title is Monitor; the same PNG is the favicon and
theme-colour metadata matches the primary blue. No PWA or logo regeneration.

The existing MUI theme in lib/theme.ts owns the palette: primary blue #005aae,
accessible teal #007782, a white page and light-blue interaction accents.
Task 046 replaces the earlier cards/filled headers with open blue headings and
blue/teal forecast values; active admin tabs have a blue underline. Top-up and
Refresh use teal; Task 048 makes the company credit black and Sign out red.
Typography stays 14px body/buttons, 18px headings and 20px forecasts; Task 048
removes the former 42px account icon. Task 045 refines the system font, shades,
corners and focus styling as described above. Task 046 changes layout only; the stacked header,
manual forms, history and behaviour remain.

Task 082 removes the manual-kWh/hardware note. Task 097 restores the original
company footer logo, credit and link at the owner's request. Monitor branding remains.

Verification includes 31 frontend checks, the TypeScript/Vite production build
and four grouped browser checks across 18 desktop/390px/320px views. Those
browser checks use a disposable built-assets preview with mocked API responses,
not real household data or backend authentication. No real API/DB writes occur.
Task 044's header refinement passes 32 frontend checks, the same asset build and
four focused mocked-browser groups across 16 desktop/600px/390px/320px views:
stacked branding and control alignment, long-email truncation, Back, Sign out,
and Escape/focus restoration. No real backend or database requests are made.

Task 048 passed all 33 frontend checks, the TypeScript/Vite build and two
focused mocked-browser groups with 15 captures at 320/390/600/768/1200px.
These cover direct red Sign out/email alignment, long-email truncation, Back,
keyboard focus, pending controls, logout failure/retry and success, and the
black company credit. The red button's white text measures 4.98:1 contrast.
These are UI checks, not a new backend authentication or household validation.

### Ticket 69.5: Minimal shared-meter UI/API integration (Task 065)

Depends on the database/setup, DB-role and membership/authorization work in
69.1–69.4; see the [database plan](../database/README.md) and
[backend contracts](../backend/README.md). Reuse email-OTP login, secure cookie
sessions, existing meter/ledger APIs and the compact MUI workspace.

Every meter member may manage its balance/top-up records and membership;
global admins retain full access even without membership. Represent membership,
not ownership, in the list/details UI: My means meters the signed-in user
belongs to, and admin All includes every meter. Server-side keyword search must
support meter names and member emails within authorized scope, not only the old
owner email; Task 063 implements this query. The frontend consumes its results.

Surface backend membership/save failures and last-member-removal rejection
without losing drafts or bypassing authorization. Any member/admin may permanently
delete a meter/history. Sharing accepts email, creates missing regular accounts
and links IDs; no invitation or OTP bypass. Keep creator metadata clearly labelled
as Created by rather than treating it as ownership authority.

Sharing starts collapsed below History. Expansion loads members on demand;
email Add provisions/links through the existing backend. Remove and Leave require
confirmation and remove membership only. Permanent meter Delete remains separate.
Failed writes retain the email draft; after a saved change, failed member/list
refresh disables further writes and offers a read-only Retry. Self-leave immediately
clears the workspace and returns to the scoped list, including for admins (who
retain All access). A failed return-list read has its own GET-only Retry.
Meter/account/view generations ignore late sharing replies; successful changes
refresh active server search and its unfiltered scope count.

Acceptance: desktop/phone flows for two members, a non-member and a global admin;
membership/list changes, scoped email search, last-member rejection and recovery.
Keep existing ledger, navigation and stale-response guards. Task 065 verification
uses isolated/mocked data only; it is not live-user or household validation.
All 36 frontend checks and the TypeScript/Vite build pass. Twelve mocked-browser
groups cover sharing, scoped search/counts, last-member/failed-read recovery,
conflicting controls and delayed replies after meter/account changes; six
1200/390/320px captures have no overflow. No real API writes or mail were used.

### Ticket 69.6: Calendar-month planning (Task 066)

The latest user clarification supersedes the former unchanged-30-day plan.
Task 066 uses the strictly-next UTC 1st: once that day starts, target the next
month's 1st. Show this calendar date separately from Predicted run-out, never as
a promise the meter will last until then. Preserve the existing open layout.

Use backend rate × actual target-month days minus CURRENT estimated balance,
floored at zero. Compute duration from the target 1st to the following 1st using
UTC datetimes, not a fixed 30. Example: 15 kWh/day, 300 kWh available and a 28-day
February gives 120 kWh extra. Do not project/deplete balance to February 1 or
introduce another learned model. Preserve honest unavailable and zero-use states.

The API uses recommended_monthly_top_up_kwh, planning_at and planning_days,
with no old 30_days field. Display its date in UTC so a browser cannot shift the 1st to
the previous day; factual ledger/run-out display keeps its existing local format.
Task 067 removes only the visible " (UTC)" suffix from this date label; the UTC
calendar formatter and all calculation/rollover rules stay unchanged.
Its 43 frontend checks and TypeScript/Vite build pass, including the UTC-versus-
western-date helper checks and the suffix-absence assertion.
Recalculate after existing Refresh/ledger actions; an open view performs a
guarded read-only refresh at month rollover or after resuming an outdated view.

The [backend plan](../backend/README.md) owns 69.7 automatic monthly mail to each
meter's members at 09:00 UTC on month-end, persisted per-recipient status and
backend-startup catch-up. No user selectors/settings are added. Task 066 changes
existing message wording only; it does not activate or implement the scheduler.

Task 069 adds only a small monthly-schedule policy note inside collapsed Sharing.
No reminder controls, handlers or dashboard layout change. The user confirmed
monthly-only automation; shared low-balance warnings remain deferred. All 43
frontend checks and TypeScript/Vite build pass. Local emails go to Mailpit only;
production/external delivery remains separately approved deployment work.

Acceptance: desktop/phone target-date/amount wording, first-day advancement,
28/29/30/31-day and year/UTC boundaries, unavailable/zero-use states, unchanged
rate/run-out, API/email agreement and stale-response-safe read-only rollover.
Failed automatic reads use existing manual Refresh recovery; no ledger write is
replayed. The clock check cancels on navigation/account changes and suppresses
duplicate timer/focus/visibility requests for an expired workspace/cycle.
All 43 frontend checks, TypeScript/Vite build and 11 mocked-browser groups pass.
Four desktop/390/320px captures cover calendar/unavailable layouts; western
timezone, month rollover/resume, read-only recovery and stale responses are
verified without real API requests. Task-owned verification resources are cleaned.

### Ticket 68: Guest web onboarding

Task 092 implements 68.1–68.3. `routes/guest/GuestPage.tsx` reuses existing meter,
forecast and ledger panels; `localMeter.ts` validates/loads/writes a versioned
browser document; `forecast.ts` mirrors the Python model with integer units and
UTC milliseconds. It matches 215 reference vectors, including rounding and calendar
boundaries; run-out timestamps agree within one millisecond. No new dependencies.
All account meter/ledger endpoints remain authenticated. Guest operations use
local storage; signed-in operations call existing APIs. Login is optional for account storage; there is
no separate post-login copy screen. The user confirmed that the account-saving
flow saves existing local meter/history after successful email verification.

| Existing code | Reuse or constraint |
| --- | --- |
| `src/App.tsx` | Currently restores `/api/me`, then shows LoginPage or account screens. Add a small guest entry branch; preserve returning sessions and meter deep links. |
| `src/routes/meters/components/ForecastPanel.tsx` | Accepts a forecast object; reuse for guest results. |
| `src/routes/meters/components/LedgerPanel.tsx` | Callback-driven balance form/history; reuse with local callbacks. |
| `src/lib/api.ts`, `src/lib/dateTime.ts` | Reuse output shapes and UTC/local display rules; keep credentials in existing HTTP-only sessions. |
| `../backend/app/modules/forecasting.py` | Python Decimal/UTC reference; validate a narrow browser equivalent against the existing results. |
| `../backend/app/endpoints/ledger.py` | Authenticated dashboard reads scoped stored history. Keep it authenticated. |

**68.1 design adopted.** Guest data and calculations stay in-browser.
A public stateless forecast endpoint would reuse Python but transmit the inputs
and add a public validation/abuse surface; do not label that design local-only.
Do not add anonymous server meters, authentication bypasses or a new backend.
Home has one Log in button; `/login` offers email or guest use. Do not add an
inline login-to-save promotion in the guest workspace. Reuse meter/ledger operation
names/shapes with local or API implementations, not a generic storage framework.
Start with one guest meter. Fresh/returning
guest use must not depend on a successful session lookup. Preserve protected
account deep links and ensure account data is never copied into the guest store.

**68.2 calculation acceptance (passed).** Match the existing backend using fixed reference
cases: no balance -> Not enough data; one balance -> labelled 10 kWh/day starting
assumption; valid intervals -> measured meter use; inconsistent/future/duplicate
history -> unavailable, never hidden by default. Include top-up interval boundaries,
zero consumption, depleted balance, fractional days and rounding (0.001 kWh,
0.000001 kWh/day, 0.01 days). Keep strictly-next UTC 1st, actual 28/29/30/31-day
planning month, monthly requirement versus additional top-up and local run-out
display. Choose the smallest arithmetic approach that passes parity in 68.1;
do not silently accept materially different JavaScript rounding or add a model.

**68.3 storage and UI acceptance (passed).** A small versioned/namespaced local document
and helper validate input on save/load. Other-tab changes are detected by storage
events and compare-before-write; a stale tab keeps edits in memory and asks for
reload. This is not a concurrent synchronization engine.
Do not introduce a storage framework or sync engine. Recalculate after add/edit/
delete, refresh and resuming an old tab. Keep Clear local data with confirmation;
Task 093 removes routine storage status/row and promotional copy. Handle unavailable,
full or corrupt storage without saying an unsaved record is saved or deleting it
silently; keep a usable in-memory estimate when persistence is unavailable.
Keep the simple conflict rule for multiple tabs in the same browser. No guest
history in API calls, query strings, logs or analytics. Local storage is not
encrypted account protection: another person using this browser profile may see it.

Browser storage can persist across ordinary sessions but can be blocked or cleared,
and private-mode data is temporary; see [MDN localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)
and [storage limits](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria).
No claim of permanent storage or full offline app support. Account storage remains
optional; do not force login just because a local history becomes older.

**68.4 storage/account acceptance.** Use local operations while logged out;
switch new operations to the backend only for a verified session. Reuse email
OTP through the login choice route, with no extra Copy screen or routine save promotion.
That explicit flow saves the existing local meter/history after successful OTP,
without another copy action. Retain local originals; show online success only
after server confirmation and offer recovery on failure. Current API operations
are not an atomic import: define duplicate/retry/partial-success reconciliation
in 68.1 before implementation. Use a new account meter, with no overwrite of
existing/shared meters, silent import on ordinary login or continuous sync.
A failed/expired account session must not cause account records/drafts to be
silently saved as guest data. Keep the draft and require recovery or deliberate
guest entry. Logout/account switching never copies account data into local storage.
Preserve current shared/admin routes, cookies and authorization.

**68.6 remembered login.** One unchecked-by-default "Keep me signed in" checkbox
in the existing email flow; confirmed checked duration is 3 days. Do not
add a wizard, expose the token to JavaScript or put it in browser storage.
Retain guest access after session expiry/failure. Check remembered return,
logout, expiry and account switching, including shared/admin views. Server
expiration remains authoritative; unchecked login does not promise browser-close logout.

**65 acceptance before 57.3 deployment.** Check desktop/phone guest first result,
local reload and clear, private/blocked/full/corrupt-storage recovery, add/edit/delete,
rollover/resume, login failure/retry/logout, returning account users, admin/shared
meters and protected direct links. Inspect requests to prove guest ledger stays
local until the chosen login-and-save flow verifies the session. Check complete
history save, failure/retry and no repeated import. Keep the small layout;
no onboarding wizard or mandatory tour.

**Next iteration.** [Tickets 112–121](../next-iteration.md) supersede the earlier
68.5 mobile idea. Balance-first web entry comes before the Android/iOS app;
the folder move to `software/web` is a separate ticket. No native or OCR code
is part of the current web release.
Task 128 replaces Advanced with the two-figure Estimate card; the later UI pass
adds one Show more control for History/Sharing. Tasks 112/123 use
balance-only entry. Ticket 116 should mirror this layout; purchase-option
Tickets 113/114 are deferred.

Task 093 verification: build and all 44 existing checks pass. Four isolated browser
groups cover home/choice routing, Back, guest persistence and clean copy, OTP login
while session restore is pending, stale-restore protection, private meter links,
storage failure warnings and 1280/390/320px layouts. Session duration is unchanged.

## Search discovery

The public entry has a descriptive title, summary and sharing metadata. Vite
copies `public/robots.txt` and `public/sitemap.xml` into the production build.
The sitemap lists only `https://monitor.roventics.com/`; submit its sitemap URL
in the verified Search Console property after deployment. Production Nginx adds
a canonical Link header only to the public homepage, redirects /index.html to /,
and sends X-Robots-Tag: noindex for workspace, login and other nonpublic routes.
The meter shell is crawlable so search engines can read noindex; all private data
still requires authentication. The API remains disallowed in robots.txt.
No private records or meter URLs belong in the sitemap. Indexing is not guaranteed.

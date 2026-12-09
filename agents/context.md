# Monitor context

## Current system

Prepaid-electricity planner. Source has a local-only `/guest` workspace for one
meter, with the existing forecast/ledger UI. The owner reports a deployed web
app; its exact current source revision has not been rechecked. Account access uses email OTP.
Users record dated balance kWh only. Top-up entry is retired in source; the
existing database table remains until the approved upgrade is applied.
Named meters can be shared; members and DB `users.type=admin` have full access
within their scope. Open signup creates regular users; roles never come from
email/environment. Fresh seeds create the approved admin in both modes and
fictional meters only in development. Existing volumes never replay seeds.

React/Vite/Material UI; FastAPI, Psycopg and PostgreSQL with pure SQL.
Backend: `software/backend/app/{endpoints,modules,schemas}`.
Web: `software/web/src/{routes,components,lib}`.
Task 115 moved the web app path. Compose service names, proxy alias and ports
remain unchanged. No service restart or deployment was part of the move.
Store UTC; input/display uses local time. One actual balance uses a
10 kWh/day starting rate; valid intervals supply per-meter measured use.
No balance/inconsistent history stays unavailable. The web UI shows estimated
balance, remaining days and run-out; monthly amounts remain backend calculations.
Plan for strictly-next UTC 1st using the actual target month's length.

Opaque cookie sessions store only digests; current new-session lifetime is
30 days. Preserve OTP limits, server expiry/logout revocation, origin checks
and live role/member authorization. Monthly email has durable recipient state;
only monthly planning is automated. Production activation remains explicit.

## Next work

On 5 December 2026 the owner chose a balance-first Android/iOS direction after
about two weeks of web promotion without observed uptake. [Tickets 112–121](../software/next-iteration.md)
plan balance-only readings, straight-line forecasts, a web flow, a local-history
Capacitor app, photo scanning, weekly reminders and a small beta. Reserve and
monthly-1st purchase options and in-house OCR remain deferred. Tasks 112/123 implement balance-only
entry in source: rising intervals are skipped for rate learning; no top-up
input or comparison threshold. The deferred purchase reserve is 30 kWh;
Task 118's phone alert is 10 kWh.
OCR proposes a balance/time for user confirmation. No live database change or
deployment is part of this code change. Older open guest
account-save, remembered-login and release tickets keep their IDs.
Task 125 keeps the shared balance form inline, with a compact Record balance
button and visible, prefilled observation time. Broader UI polish is Task 124.
Task 124 shows meter names as text until Edit, outlines secondary actions and
wraps narrow history/sharing rows. Browser visual checks remain pending.
Task 128 supersedes Tasks 126/127's Advanced layout. Both guest/account meter
pages show an Estimate card with balance and remaining days/run-out. The current
UI pass puts Add Balance back inside the Estimate card, beside Show more; that
single control reveals History and Sharing below. The Meters title and Add Meter share
one row; creation expands a name form. Meter renaming stays on list rows rather
than the detail page. Admins see all meters by default, without My/All tabs.
Account emails are
absent from navigation; actions use consistent colours/icons. Roventics
credit appears only on public entry pages. Purchase-option UI Tasks 113/114
are deferred; Task 116's online WebView was superseded by Task 130.
Task 116 created the Android/iOS Capacitor project under `software/mobile`;
Task 117 bundled `software/web`. Task 130 makes native startup open GuestPage
directly, removes mobile login/browser access, and keeps readings only in app
storage. No `server.url`, second UI, token flow or mobile DB dependency. The
deployed website/accounts remain intact. Tasks 131/132 tried native and browser
OCR. Task 133 replaces those recognition paths with one backend Gemini image
request, shared by the website and Capacitor UI. Photos are sent to Google only
when chosen for scanning; they are not saved by Monitor. The suggested kWh/time
remains editable and requires confirmation. Manual entry and local history work
offline. Android Internet permission is back for photo requests; mobile uses
Capacitor's native HTTP method and a public build-time URL from the one `.env`.
Gemini key/model are backend-only. A process-wide 100/day guard is reset by a
backend restart; provider quota is still needed. The owner confirmed the
earlier local-only APK works; physical Gemini photo accuracy and iOS build are
unverified. No service restart or deployment was part of Task 133.
Task 134 keeps the shared balance form compact: photo choices yield to a
spinner while scanning; solid Save/Discard controls sit below the inputs;
Show more moves below an open form. Guest history calls its confirmed clear
action Delete All. The mobile UI still uses the shared web source.
Task 118 adds phone-only opt-in local reminders: 12 inexact Monday 09:00
estimates and one 10 kWh alert. Changed readings or app return replace pending
messages; disabling or Delete All cancels them. No website, backend or DB
notification path was added. Android/iOS native sync passed; device timing and
APK build still need verification.

68.1–68.3 implemented: `routes/guest/{GuestPage,localMeter,forecast}`,
versioned `monitor.guest.v1` browser data and integer-unit forecast parity. Guest
records never enter API requests. Blocked/full storage keeps in-memory records;
corrupt data and detected tab conflicts are preserved until explicit recovery.
Account sessions never enter the guest store. Browser saving is not permanent.
Entry: home uses a code-drawn meter visual and a right-side entry panel on wide
screens, centered below the hero on phones. The three benefit points sit inside
the hero. Task 136 narrows the borderless panel: Log In reveals email entry;
Next requests a code in the same panel. Back returns to email, then the two
choices. Open enters the guest workspace without email.
`/login` shows the
same entry layout, then uses `/` as the signed-out home URL. The landing page
has no navigation header; guest and account pages retain theirs. All routes
share an `lg` outer width. Guest pages
omit routine storage/login-to-save copy; genuine failure warnings remain.
Next 68.4: the chosen account-saving flow, saving existing local history
after successful OTP without a separate copy screen. Retain originals, handle
retry/partial saves and hide the prompt after login. Ordinary login does not import.
68.6: unchecked-by-default Keep me signed in; checked lifetime is confirmed 3 days.
Existing runtime still uses 30-day sessions until this planned change is implemented.
Then 65 usability, 57.3 deploy and 67 recruitment/approximately 30-day feedback.
The earlier 68.5 mobile idea is superseded by Tickets 115–118. OCR is planned
later in Tickets 120–121; forecast research 66, hardware, tariffs and payments
remain separate.

## Operations

On 6 December 2026 the dev web frontend's old `frontend-node-modules` volume
hid new packages; `npm ci` inside that container and a frontend-only restart
restored Vite. The normal Compose frontend serves the web app, not Capacitor.

The Monitor app uses one ignored `software/.env`, one safe example and exactly
dev/prod Compose files. Research has its own independent .env, described below.
Development uses localhost/Mailpit overrides. Production serves internal HTTP80
as `monitor-frontend` on external `roventics_proxy`; public HTTPS is upstream.
Backend/database are private; no production Mailpit. See `software/nginx/README.md`.
Preserve working routing, live data, backups, `refocus.md` and unique research.
Task 092 verified: build, 44 existing checks, 215 Python/browser forecast cases and
9 isolated browser groups. No source services, live data or deployment changed.
Entry refinements are recorded in Tasks 093–095. Task 095's build, 44 existing
checks and 1280/390/320px walkthrough pass. Root README owns priorities;
component READMEs own detail. Task 096 removes the company footer and prepares
the beta handoff. The user approved Git publication on 3 November 2026;
VPS rollout is the next operator step.
Task 097 restores the original company logo credit and improves homepage canonical
and nonpublic noindex headers, without changing account flows or landing copy.

## Research collection and sending

Research is isolated in software/research/market-research/. Exactly two Python
sources remain: pipeline.py collects/imports; send_due_messages.py sends/reports
and serves the SMS mock. React/FastAPI application code/dependencies are separate.

Canonical private data/contacts.csv: 1,560 unique methods, 643 emails/917 phones,
30 columns and stable remaining IDs. Task 107 fixed three leading email slashes
and merged 582 complete-line phone associations into existing emails, retaining
numbers/context in notes and full recovery/audit in data/task107/apply/. No guessed
excerpt fragments or academic .ac.za emails were added. Preserve IDs, source,
manual/contact/reply/suppression fields and all delivery history.

Task 108 approved/implemented: normal sender invocation reads only this folder's
.env and sends then exits. CONTACTS_CSV defaults to an unsent fictional 10-email/
10-phone fixture at data/local-test/task108/contacts.csv. Loopback SMTP always
requires fictional data and refuses canonical history. Owner switches the same
command to real email by changing research .env SMTP/account values and
CONTACTS_CSV=data/contacts.csv. Never read app .env or inherit SMTP credentials.

Current cap seven attempted contacts/channel/local day across reruns, including
failures/reservations. No weekday/hour gate. Saved UTC timestamps use their
Africa/Johannesburg date for eligibility. Task 110 randomly selects due contacts;
when no emails are due, it selects eligible blank-date emails up to the remaining
daily cap and saves the attempt date. Future dates wait; blank SMS dates hold.
No daemon. At the 28 Nov read-only check: 25 emails sent, five more reserved for
30 Nov, 613 blank email dates and five SMS sent that day. Preserve live history.

Opaque contact groups are owner-confirmed only. Any group email takes priority;
the owner explicitly confirmed all 917 phone rows for trial and requested sending
readiness. Stable per-phone groups and SMS due dates are now populated. Existing
mobile-type validation permits 839; 78 non-mobile/unsupported numbers stay held.
No inferred names/organisations or automatic SMS follow-up/channel switching.
Task 109 is approved/implemented: owner-installed SMSGate Local
Server, private Wi-Fi IPv4 URL and Basic username/password in existing .env. No
API key/Device ID. Base URLs use /messages (installed schema HTTP 202); explicit
legacy /message stays literal. --channel sms needs no SMTP and sends no email;
Task 139 adds optional `--bias` AND matching of case-insensitive terms in each
contact's `details` before random due/fallback selection. Omit it for the original
pool; `--preview` uses the same filter. No contact CSV or delivery history changed.
Task 140 (untested live): rows with `call=` in `details`, and their group peers,
are never messaged; real runs alternate email/SMS with 60-240 s pauses; temporary failures
leave contacts unsent, only refused recipients become `failed`. Owner tests it on the next run.
normal all mode can use both live channels. Mock and real histories stay isolated.
Stable gateway IDs and unknown/conflict holds prevent automatic resubmission.
Accepted/queued receipts are not handset delivery proof. The agent has not sent
real messages; the owner runs the daily sender. Preserve working credentials and
all contact history. Newly imported phones still need owner confirmation/dates;
current trial confirmation is not an
automatic inference feature. The endpoint was normalized to /messages.

Configured remote SMTP requires credentials and verified STARTTLS/implicit TLS;
no plaintext downgrade or debug/secret-bearing logs. Persist sending before
submission and outcomes immediately under the shared CSV lock. Unknown acceptance
stays held; known acceptance survives failed QUIT. File PermissionError retries
are bounded to three with input rechecks; never retry delivery on unknown result.
Templates stay editable in templates/email.txt and sms.txt; no LLM wording.

Mocks: separate monitor-research-mocks Compose project, loopback 8026 web/1026 SMTP
and 8086 SMS. Captures persist under ignored data/local-test/compose/. No relay or
real credentials in images/mounts. Docker 29 suppresses internal-only port mapping;
its separate bridge does not block outbound traffic. Do not alter app Compose,
working proxies, services, volumes or app .env for this research work.

Collection remains bounded/resumable HTML/plain-text/PDF and local import, with
public-network/TLS/robots/terms/delay restrictions. Eleven failed-source deferrals
and 479 queued URLs remain; no new batch is authorized. Seven manual PDFs/111 pages
were imported and removed only after verified saving; preserve retained evidence,
local_imports.json and unique sources. Optional loopback LM Studio uses grounded
context only; real inference remains unverified. No model/server changes authorized.
Research-only pinned dependencies/venv stay here; all inputs, CSVs, evidence, logs,
credentials, capture tools, generated reports and recovery snapshots stay ignored.

Task 108 verification: 60 checks; actual normal-command Mailpit/SMS capture 5+5, repeated
process 0, next local day remainder 2+2; TLS/auth paths use controlled doubles,
not real provider authentication. Failure/cap/held acceptance and file-retry checks
pass. Canonical CSV, app configuration and templates are hash-protected; own mock
fixture remains unsent. Provider permission/DKIM/DMARC remain unverified; no real
mail/SMS was submitted. Source/status details are in the work records and README.
The earlier owner reset normalized 30 pending email statuses to new before their
first live send. Its historical hash/recovery is in data/task108/unsent-reset.json;
current live email history supersedes that baseline. Never reset it for mocks.
Task 105/106 are on master f6c6917/9065e32. The owner authorized committing and
pushing Tasks 107/108; live execution is the owner's later configuration step.
Tasks 107/108 are on master d899ba3. Task 109 has owner publication approval; 74 controlled
contract/state tests pass and a read-only phone documentation/auth check succeeds.
Research .env/canonical were unchanged during adapter verification. The owner's
later explicit activation updated only phone groups/blank SMS dates and the
gateway URL path. Five email sent records and all credential/SMTP values remain
unchanged during activation. The owner then ran the real sender: five SMS
attempts/accepted rows, zero failed/uncertain, alongside five sent emails.
Preserve this live history. Recovery/hashes: data/task109/activation/.

# Task 140: Simpler sender with call exclusion, paced sending and gentler failures

## Outcome
`send_due_messages.py` stops messaging anyone already phoned, alternates email/SMS
with random pauses, treats only bad addresses as failed, and keeps `--bias`.
Working-tree change only; the owner tests it tomorrow before any commit.

## Questions and answers
- Call marker: any `call=` in `details` (case-insensitive, spaces around `=` allowed;
  `success`, `fail`, `redirect`, `no-answer`, `at14h00` all count) excludes the row
  from email and SMS. Calls are still retried by hand. Confirmed by owner.
- Contacts sharing a `contact_group` with a called row are also held, matching the
  existing group rule. Assumed; owner may correct.
- Failure meaning (my reading of the owner's description, please confirm):
  network/timeout/server-busy -> status unchanged, tried again on a later run;
  bad address/number or permanent provider rejection -> `failed`.
- Open: keep the Mailpit/SMS mock, `--local-test`, DNS/TLS `--check-setup` tooling
  (recommended; they are separate from the daily path and have 60+ checks), or delete?

## Scope and reuse
Only `software/research/market-research/send_due_messages.py` plus a short README note.
No CSV schema or data change; the owner's columns stay. Reuse `due`, `held_reason`,
`parse_bias`/`matches_bias`, `send_email`, `send_sms`, the CSV lock and `guarded_write`.
1. `held_reason`: new `called` reason from `details` for the row or any group peer.
2. Selection: still random, `--bias` still ANDed on `details`, cap stays 7 per channel
   per local day, counted from messages actually sent (or left unresolved) today.
3. Pacing: build the email and SMS picks, interleave email, SMS, email, SMS...; wait a
   random 60-240 s between messages (constants at the top; none after the last; no wait
   for mocks/`--now`). `Ctrl+C` stays safe.
4. Failures: temporary -> restore the earlier status, store `last_error`, stop that
   channel for this run (no hammering a dead connection) and let a rerun try again.
   Permanent -> `failed`. Remove `MAX_ATTEMPTS` and the one-attempt-per-day rule.
   Uncertain (connection lost after submission) keeps today's `sending` hold and is
   printed in the summary, because resending would double-message someone.
5. Run summary: sent, failed, left for retry, held for calls.

## Verification
Existing fictional-fixture checks only: `--preview` on the real CSV (read-only), and a
mock run against the local-test fixture with a forced temporary and permanent failure,
a `call=` row and a bias term. Report real results. No real email/SMS is sent by me.
Real SMTP/SMSGate behaviour is verified only by the owner's run tomorrow.

## Exclusions
Commit/push, deployment, live CSV edits, column removal, template wording, crawler
(`pipeline.py`), the app, and any change to .env or credentials.

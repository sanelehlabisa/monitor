# Task 140 changes

Approved by the owner on 9 December 2026; committed to master the same day at the owner's request.

## Changed
- `software/research/market-research/send_due_messages.py`
  - `held_reason`: `already_called` when the row or a group peer has `call=` in `details`.
  - Run loop: random picks per channel are interleaved (email, SMS, ...); `pause_between()`
    waits 60-240 s (`PAUSE_SECONDS`) on the real canonical CSV only.
  - Failures: temporary/setup restore the row to its previous unsent values; two temporary
    failures in a row, or any setup failure, stop that channel. Permanent (refused recipient
    or number) marks `failed`. Uncertain stays `sending` and stops the channel.
  - New `reject_kind`: only an RCPT 5xx counts as the contact's fault; login, MAIL FROM, DATA,
    TLS and SMSGate auth/path errors are `setup`, so a bad password cannot mark contacts failed.
  - Removed `MAX_ATTEMPTS` and the one-attempt-per-day rule; the daily cap counts sent, failed
    and sending rows only. Summary adds "Skipped: call noted" and per-channel retry/stop lines.
- `software/research/market-research/README.md`: cap/pacing/call/failure rules and ticket row.
- Unchanged: CSV schema and data, templates, `.env`, `pipeline.py`, mock/readiness tooling.

## Verification
- Throwaway script (kept outside the repo) on a fictional fixture,
  `data/local-test/task140/contacts.csv` (ignored), with the senders monkeypatched:
  21 checks, 0 failures over six runs (the first run's one failure was test flakiness).
  Covers called/no-answer/group-peer holds, bias, 7+7 alternation, 13 pauses, same-day cap,
  temporary restore and channel stop, permanent failure, setup stop, uncertain hold, `reject_kind`.
- Real CSV, read-only `--preview`, with and without `--bias "UKZN,Howard"` (also with `--now`
  tomorrow): 20 rows skipped for calls; 7 email/7 SMS due unbiased; 0 email/7 SMS biased.
  `data/contacts.csv` hash was identical before and after.

## Not verified
Real SMTP and SMSGate behaviour, actual pauses, and real error classification: the owner's
next real run. No real message was sent by this task.

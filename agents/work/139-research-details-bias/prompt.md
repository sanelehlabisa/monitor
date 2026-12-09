# Task 139: Research details bias

## Outcome
The existing sender can narrow random due-contact selection with `--bias "UKZN,Howard"`; every term must appear in each selected row's `details`, case insensitively.

## Questions and answers
- The owner explicitly approved this small change. Terms use AND, not OR; no bias keeps current random selection. Match only `details`, without changing contact rows or schedules.
- Accept one quoted comma-separated value or a space-separated list after `--bias`; repeated `--bias` is also allowed. Ignore empty separator pieces but reject an all-empty bias so it cannot select everyone.

## Scope and reuse
- Add parsing and one details-match check to `send_due_messages.py`. Apply it before due selection and before the blank-date email fallback so preview and real execution use the same pool. Keep existing random order, caps, group holds, retries and history.
- Document one read-only preview and one later send example in the research README; update context briefly.

## Verification
Use fictional in-memory contacts to check AND, case-insensitive matching, no bias, due priority, blank-date fallback, both channels and empty-input rejection. Run syntax/help checks. No real contact CSV, SMTP or SMS gateway use.

## Exclusions
No live sending, CSV edits, new dependencies, changes to templates, daily limits, ESP32-CAM work, commit or push.

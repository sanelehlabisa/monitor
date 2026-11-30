# Task 110 changes

## Result

- The sender randomly orders eligible due email and SMS contacts. If no emails are due, it selects up to the remaining five-attempt daily allowance from eligible, blank-dated emails. Explicit future dates remain reserved.
- Each fallback email receives today's UTC schedule timestamp as its attempt begins, preserving the existing next-day retry path for a temporary failure. The existing group, suppression, attempt, lock and delivery-state checks still apply.
- Updated the research guide and agent context. No files were retired.

## Checks

- Read-only canonical preview before/after: 0 emails due before the change; 5 eligible afterward. Both showed 0 emails and 5 SMS sent on 28 November, 0 failures and 0 unresolved sending states. No real contact values were printed.
- Fictional, isolated rows with mocked transport: due contacts took priority, future dates stayed held, random order was exercised for both channels, Saturday fallback sent five, same-day rerun sent zero, and the next-day run sent the remaining two.
- Fictional temporary email failure retained a schedule date and became eligible again the next day, but not the same day.
- Python compile and `git diff --check` passed. No real email/SMS was submitted and the canonical CSV was not edited during this task. Private `.env`, app services and database were untouched.

## Limits

The real SMTP/SMSGate transports were not exercised. Preview reports a count; the exact random recipients for a later run can differ from a prior preview. Changes remain local, uncommitted.

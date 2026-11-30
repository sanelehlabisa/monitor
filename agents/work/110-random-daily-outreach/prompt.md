# Task 110: Random daily outreach selection

## Outcome
The sender can fill an otherwise empty email day from unscheduled contacts and selects eligible contacts randomly, while keeping the five-attempt daily cap and delivery history.

## Questions and answers
- The owner confirmed: when no emails are due, choose up to five random unsent emails on any day, including weekends.
- Existing future email dates remain reserved. A fallback uses only blank-dated, eligible email rows.

## Scope and reuse
- Reuse `send_due_messages.py` and the existing CSV status, group, retry, cap and lock rules.
- Randomize eligible due selection for both email and SMS. When there are no due emails, randomly select eligible blank-dated emails up to the remaining email cap.
- Record today's schedule date for each fallback email as its attempt starts so a temporary failure remains eligible on a later day. Preserve explicit future dates and every existing sent/attempt record.
- Keep read-only preview consistent with normal selection; update the short research guide/context.

## Verification
- Use fictional, isolated CSV and mocked delivery to check due priority, random eligibility, blank-date fallback, future-date hold, weekend behavior, five/day, retries and same-day rerun.
- Read-only preview the real CSV before and after. Confirm no real messages are submitted and no live contact data changes during implementation.

## Exclusions
No changes to message templates, credentials, gateway, app services, production database or existing contact history. No real outreach run, commit or push.

# Task 136: Simple landing login

## Outcome

Make the public entry panel compact and clear, with a short account action and a separate guest action. Email and code entry stay in the same panel.

## Questions and answers

- The owner requested **Log In** and **Open** on the landing page, with Open at the bottom. The divider should make clear that Open works without email. Buttons should be shorter and similar in size to actions elsewhere in the app.
- The owner wants one-word **Next** when submitting the email, then a code field in the same panel, without an extra intermediate screen. Keep a Back path.
- No answer yet on whether the email field should be visible immediately. Assume **Log In** reveals it in the same panel; this preserves the owner's requested Log In button and current flow. Review this assumption before implementation.

## Scope and reuse

- Reuse `HomePage`, `LoginPage`, and the existing `App` login state/API. Keep the hero illustration, copy, colours, guest route and account authentication.
- Remove the entry panel border, narrow its maximum width, and use the existing button height/typography on wide and narrow screens. Do not add icons to the two landing choices.
- Landing choices: **Log In** first; a divider labelled **or without email**; **Open** below, with an accessible name that explains guest use.
- Clicking Log In reveals the email field in place. Its submit button says **Next**. After OTP request, replace the email field with the code field in that same panel; the final submit says **Log In**. Back returns from code to email, then from email to the two choices. Remove the redundant Change email action; retain Resend code and current error/rate-limit behavior.
- Update current web docs/context and existing affected assertions.

## Verification

Run the existing web checks and build. Review 320px, 390px and desktop entry layouts; walk through guest entry, email request, code entry, Back and Resend in a local or isolated browser if available. Record any checks that need a live OTP service.

## Exclusions

No account API/session changes, guest data migration, mobile login, deployment, service restart, live data, commit or push.

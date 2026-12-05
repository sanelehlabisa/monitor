# Task 129: Landing and entry layout

## Outcome

Give every route the same outer width and let visitors choose email login or local guest use directly from the landing page.

## Questions and answers

- The landing page keeps its short problem statement and benefits. Use a clean, code-drawn meter/usage visual in the hero instead of adding an image asset or dependency.
- On wide screens, place the entry panel to the right of the hero; on phones, stack it centrally below the hero.
- Show **Log in with email** and **Use without logging in** in that panel. Email and OTP forms replace the choices in place. Keep the existing OTP flow and guest data behavior.
- Treat `/login` as a compatible entry URL that shows the same landing/entry layout; returning from `/guest` goes to the landing page. No separate choice screen.
- No unresolved questions; these choices follow the requested layout and preserve existing auth behavior.

## Scope and reuse

- Reuse `HomePage`, `LoginPage`, `App` navigation/session state and Material UI theme. Give public, guest and signed-in routes one `lg` outer container; use inner widths for readable forms.
- Keep the visual illustrative and clearly distinct from a live forecast. Retain current branding and concise benefit text.
- Update current frontend context/README and existing checks for direct entry, `/login` compatibility and narrow layout structure.

## Verification

- Run the frontend build and existing checks. Review desktop/mobile layout visually if available; report any limit.

## Exclusions

No backend, database, email delivery, authentication policy, guest storage, deployment, commit or push changes.

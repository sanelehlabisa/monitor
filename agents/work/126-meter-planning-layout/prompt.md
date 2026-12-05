# Task 126: Meter planning layout

## Outcome
Make the meter page lead with its name, planning estimate and Record balance action, with less-used information behind one Advanced toggle.

## Questions and answers
- The owner wants the meter name in the heading instead of its ID, no Created by line in meter details, and an Edit name button with text and icon.
- Advanced starts closed. It reveals secondary estimates, calculation details, History and Sharing. The main estimate and Record balance remain visible.
- Remove the Next monthly top-up date line, but keep the predicted run-out date under days remaining.
- Keep the existing blue/teal/white theme and make buttons distinct from their backgrounds.

## Scope and reuse
- Reuse `MeterDetailsPage`, `ForecastPanel` and `LedgerPanel` for both guest and signed-in meters. Show `Meter · <name>` above a divider, with an icon-and-text Edit name/Save name action; keep rename, focus and Escape behavior.
- Put Planning estimate directly below the heading. Keep Record balance below the main estimate. Use a compact Advanced/Hide advanced button with an icon and `aria-expanded`; replace the nested Show more control with that one toggle.
- Put Additional top-up, Monthly requirement, calculation details, History, Sharing and secondary Refresh/Clear local data actions under Advanced where applicable. Keep account access and guest storage unchanged. Do not remove admin Created by labels from the meter list, where they distinguish records.
- Add icons to any remaining text-only actions changed on this page. Use existing MUI icons and clear outlined/contained button styles.
- Update the concise frontend context and the earlier Show more plan to match this revised layout.

## Verification
- Check guest and account meter markup with and without a forecast, edit/save/cancel behavior, Advanced default/expanded states and keyboard access. Run existing frontend checks and build. Check narrow widths visually if browser access is available; report the limit if not.

## Exclusions
No forecast calculation, API, database, authentication, meter list search, deployment, commit or push changes.

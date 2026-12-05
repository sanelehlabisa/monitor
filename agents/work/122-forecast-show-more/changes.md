# Task 122 changes

## Result

- Reused the shared `ForecastPanel` for guest and signed-in meters. Estimated balance, remaining days and predicted run-out remain visible.
- One native, initially closed **Show more** disclosure now contains Additional top-up, Monthly requirement, their notes, the calculation-rate explanation, latest actual balance/observation time and calculated time. The same control closes the section again.
- Updated the later web/mobile ticket plan to reuse this change. No files were retired.

## Checks

- `npm.cmd run build` passed (TypeScript and Vite). Vite reported its existing bundle-size warning.
- `npm.cmd test` passed: 4 files, 44 checks.
- Semantic markup/source walkthrough: one `<details>` without `open` surrounds a `<summary>Show more</summary>` and all requested secondary fields. The existing two-column metric grid and sub-360px single-column rule are retained for expanded content.
- `git diff --check` passed. No backend, forecast formula, API, private data or service was changed.

## Limit

No interactive browser walkthrough or deployment was performed. Changes are local and uncommitted.

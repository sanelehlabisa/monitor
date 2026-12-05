# Task 115 results

Approved on 5 December 2026.

## Changes and reuse

- Moved all 36 tracked web files from `software/frontend/` to `software/web/`, including source, assets, Dockerfile, lockfile and README. Existing ignored `node_modules/` and `dist/` moved with the directory; neither was deleted.
- Updated the development build context and bind mount, the production build context, active setup commands and README links. Kept the Compose service name, `monitor-frontend` proxy alias, ports and runtime configuration unchanged.
- Checked active references before retiring the old path. Remaining `software/frontend` references are in historical work records and this task prompt; those records remain intact.

## Verification

- `npm run build` passed in `software/web`; existing Vitest checks passed (43/43).
- Both `docker compose ... config --quiet` checks passed. Both frontend images built from the new path. No container was started, stopped or restarted.
- No backend, database, authentication, forecast or live-data change. No deployment, commit or push was requested.

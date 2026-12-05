# Task 115: Web folder

## Outcome

Move the existing React web app from `software/frontend` to `software/web` without changing how development or production runs.

## Questions and answers

- The approved mobile plan calls for `software/web` and, later, `software/mobile` under the same `software` directory.
- No unresolved questions. Preserve the current `frontend` Compose service, `monitor-frontend` proxy alias, ports, environment, API routing, and app behavior.

## Scope and reuse

- Move the web source, assets, Dockerfile, lockfile, and README together. Preserve ignored local files rather than deleting them.
- Change the frontend build context and development bind mount in `dev.docker-compose.yaml`; change the build context in `prod.docker-compose.yaml`.
- Fix active setup commands and links in the root/software/component READMEs and `agents/context.md`. Keep historical work records as history.
- Do not create `software/mobile` in this ticket; that is Task 116.

## Verification

- Confirm the tracked files moved without loss and old active path references are gone.
- Run the existing web build and checks from `software/web`.
- Validate both Compose files with `docker compose config --quiet`; build their frontend images if Docker is available. Do not start, stop, or restart services.
- Run `git diff --check` and record actual results and any limits in `changes.md`.

## Exclusions

No UI, API, database, authentication, forecasting, deployment, live-data, commit, or push change.

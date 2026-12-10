# Storage volume waste review

A one-screen app for a cloud cost analyst. You filter storage volumes by savings tier, open a volume to read its waste evidence, and save a review note. The server owns reads, filtering, totals, validation, and writes. Volumes live in memory.

The app uses TanStack Start, React, TanStack Query, shadcn/ui, and Tailwind. The technical choices and known gaps are in [docs/DECISIONS.md](docs/DECISIONS.md).

## Run the app

You need [Bun](https://bun.sh) 1.4 or later.

```bash
bun install
bun run dev
```

Open <http://localhost:3000>. If port 3000 is busy, Vite picks the next free port and prints it.

Reviews survive a browser refresh while the server runs. Restarting the server resets every volume to the fixture in `src/server/fixtures/volumes.json`.

## Simulate slow, failed, and empty requests

Set these environment variables when you start the server. They have no UI.

| Variable                   | Effect                                                              |
| -------------------------- | ------------------------------------------------------------------- |
| `SIMULATE_LATENCY_MS=3000` | Delays every API response by the given number of milliseconds.      |
| `SIMULATE_LOAD_ERROR=1`    | `GET /api/volumes` answers 503 `load_failed`.                       |
| `SIMULATE_SAVE_ERROR=1`    | A valid review request answers 503 `save_failed` and saves nothing. |
| `VOLUMES_FIXTURE=empty`    | Starts the store with no volumes.                                   |

For example, to see the saving state:

```bash
SIMULATE_LATENCY_MS=3000 bun run dev
```

## API

Every response is JSON. Every error has the shape `{ "error": { "code": string, "message": string } }`.

### `GET /api/volumes?tier=<tier>`

Lists volumes in fixture order. `tier` is optional. It is one of `Major`, `Significant`, `Moderate`, or `Minor`. A missing `tier`, or `tier=all`, returns every volume.

The response is `{ "volumes": Volume[], "totals": { "volumes": number, "needingReview": number } }`. `totals` always counts every volume, whatever the filter.

| Status | Code           | When                            |
| ------ | -------------- | ------------------------------- |
| 200    |                | The list loaded.                |
| 400    | `invalid_tier` | `tier` is not a known tier.     |
| 503    | `load_failed`  | `SIMULATE_LOAD_ERROR=1` is set. |

### `POST /api/volumes/<id>/review`

Reviews one volume. Send `{ "note": string }`. The server trims the note, which must then be 1 to 500 characters long. A review sets only `reviewed: true` and `reviewNote`. A volume can be reviewed once.

The response is `{ "volume": Volume }`.

| Status | Code               | When                                                                                    |
| ------ | ------------------ | --------------------------------------------------------------------------------------- |
| 200    |                    | The review was saved.                                                                   |
| 400    | `invalid_body`     | The body is not a JSON object.                                                          |
| 400    | `invalid_note`     | The note is missing, not a string, blank, or longer than 500 characters after trimming. |
| 404    | `volume_not_found` | No volume has this id.                                                                  |
| 409    | `already_reviewed` | The volume is already reviewed.                                                         |
| 503    | `save_failed`      | `SIMULATE_SAVE_ERROR=1` is set.                                                         |

Try it with curl while `bun run dev` runs:

```bash
curl "localhost:3000/api/volumes?tier=Major"
curl -X POST localhost:3000/api/volumes/vol-001/review \
	-H 'content-type: application/json' -d '{"note":"Safe to delete after snapshot."}'
```

## Tests

Unit tests cover the review rules and the formatters in `src/volumes`. They run with Vitest.

```bash
bun run test
```

The Playwright tests in `e2e/` build the app, serve it with `vite preview` on port 4173, and drive Chromium. They cover the main flow (filter, open, blank-note error, save, refresh), keyboard use of the drawer, and the API rejections. Playwright starts a fresh server for every run because the main flow writes to the in-memory store.

```bash
bunx playwright install chromium  # once
bun run test:e2e                  # every e2e test
bun run test:e2e:smoke            # the @smoke tests that CI runs
```

Reports go to `playwright-report/`. Traces and failure screenshots go to `test-results/`.

## Checks

```bash
bun run check      # Biome format, lint, and import order
bun run typecheck  # tsc
bun run build      # production build
```

A Husky pre-commit hook runs Biome on staged files, then `typecheck` and `test`. CI in `.github/workflows/ci.yml` runs the checks, the build, a check that the build left no generated-file changes, and the smoke tests.

## Code layout

| Path                      | Contents                                                                     |
| ------------------------- | ---------------------------------------------------------------------------- |
| `src/volumes/`            | The shared model, pure review rules, formatters, and the browser API client. |
| `src/server/`             | The in-memory store, the fixture, and response and simulation helpers.       |
| `src/routes/api/`         | The two API route handlers.                                                  |
| `src/routes/index.tsx`    | The page.                                                                    |
| `src/components/volumes/` | The table, the drawer, and the tier and status labels.                       |
| `src/components/ui/`      | shadcn components from the scaffold.                                         |

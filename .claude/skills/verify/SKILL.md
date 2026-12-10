---
name: verify
description: Launch and drive the Storage volume waste review app (TanStack Start web UI plus its REST API) to prove a change works the way an analyst uses it. Use after any change to the volume table, tier filter, details drawer, review saving, request states, or the /api/volumes routes, and whenever you need screenshots or API evidence of app behavior.
---

# Verify the volume waste review app

The app is one page at `/`. An analyst filters volumes by savings tier, opens a volume in a right-side drawer, and saves a review note. The server holds 12 fixture volumes in memory. Reviews persist until that server process stops. A restart resets every volume to `src/server/fixtures/volumes.json`.

Surfaces: the web UI (primary) and the JSON API (`GET /api/volumes`, `POST /api/volumes/<id>/review`). The contract is in `README.md` under "API".

Harness: `scripts/app.sh` manages server instances, `agent-browser` (installed CLI) drives Chromium, and `curl` drives the API. Paths below are relative to the repo root.

## Launch

Each instance is a separate Vite dev server with its own port and its own in-memory store, so instances never share state. Start a fresh one for every verification run. A server another run already wrote to is not at baseline.

```bash
.claude/skills/verify/scripts/app.sh start 3107
```

It prints `ready: http://127.0.0.1:3107 ...` only after `GET /api/volumes` answers 200 and `/` renders the page title. It refuses a port held by any process it did not start. The user often runs `bun run dev` on port 3000. Never drive, stop, or reuse that server.

Request states need server env vars, set at start time. Each needs its own instance on its own port:

```bash
.claude/skills/verify/scripts/app.sh start 3108 SIMULATE_LATENCY_MS=3000   # loading skeleton, saving state
.claude/skills/verify/scripts/app.sh start 3109 SIMULATE_SAVE_ERROR=1      # save error + retry
.claude/skills/verify/scripts/app.sh start 3110 SIMULATE_LOAD_ERROR=1      # load error + retry
.claude/skills/verify/scripts/app.sh start 3111 VOLUMES_FIXTURE=empty      # empty dataset
```

Only these four keys are accepted. Logs go to `.verify/run/<port>/log`.

The dev server serves the working tree. To verify the production build instead, run `bun run test:e2e`, which builds and serves with `vite preview` on port 4173.

## Doctor

Run before driving, and whenever anything looks off:

```bash
.claude/skills/verify/scripts/app.sh doctor 3107
.claude/skills/verify/scripts/app.sh list
```

The doctor checks that the process is alive, that our process group owns the port, the env the instance started with, the checkout path, commit, and branch, `GET /api/volumes` status and totals, and the page title. It is read-only. A baseline instance reports `"totals":{"volumes":12,"needingReview":10}`. Lower `needingReview` means an earlier step already saved reviews on this instance.

## Drive

Use one browser session per instance, named after its port, so parallel runs don't share tabs:

```bash
export AGENT_BROWSER_SESSION=verify-3107
agent-browser set viewport 1440 900          # the design's desktop frame; use 390 844 for phone
agent-browser open http://127.0.0.1:3107/
agent-browser wait 1500
agent-browser snapshot -i                    # interactive elements with @refs
```

Prefer roles and accessible names over refs or coordinates. These are the stable handles:

| Element | Handle |
| --- | --- |
| Tier filter | `agent-browser select 'select#tier-filter' Major` (combobox "Savings tier"; values `all`, `Major`, `Significant`, `Moderate`, `Minor`) |
| Global counts | text `12 volumes · 10 need review` (`— volumes · — need review` while unknown) |
| Filtered count | live text `12 volumes`, `Loading volumes…`, or `Volumes couldn't be loaded` beside the filter |
| Open by name | `agent-browser find role button click --name "analytics-scratch-01"` (unnamed: `"Unnamed volume vol-003"`) |
| Open by details | `agent-browser find role button click --name "Details for analytics-scratch-01 (vol-001)"` (unnamed: `"Details for Unnamed volume (vol-003)"`) |
| Drawer | role `dialog` named after the volume; close button `"Close"`; Escape also closes |
| Note input | `agent-browser find label "Review note" fill "..."` |
| Save | `agent-browser find role button click --name "Save review"` (reads `Saving review…` while pending) |
| Save retry | `agent-browser find role button click --name "Retry"` inside the drawer's alert |
| Load retry | `agent-browser find role button click --name "Retry"` in the table card |

If the drawer ignores Escape or the close button, or the page stops updating, run `agent-browser eval 'document.visibilityState'`. A long-lived session can drift to `hidden`, and then the drawer's exit animation never finishes, so it stays open. That is a harness fault, not an app bug. Run `agent-browser close` and open the page again. `agent-browser focus` works only with a snapshot ref (`@eN`). With a CSS selector it reports `Done` and does nothing.

Read state with `agent-browser get text body`, `agent-browser snapshot -s '[role=dialog]'`, `agent-browser get url`, and `agent-browser eval 'document.activeElement?.textContent'` for focus checks. Use `agent-browser press Tab`, `press Enter`, and `press Escape` for keyboard journeys.

Drive the API with curl against the same instance:

```bash
curl -s -w '\n%{http_code}\n' 'http://127.0.0.1:3107/api/volumes?tier=Major'
curl -s -w '\n%{http_code}\n' -X POST http://127.0.0.1:3107/api/volumes/vol-002/review \
  -H 'content-type: application/json' -d '{"note":"   "}'
```

The per-feature recipes are in [features/README.md](features/README.md). A proof covers every entry point the feature file lists, not just the convenient one.

## Evidence

Write every artifact to `.verify/evidence/<run-id>/`, where `<run-id>` is `$(date +%Y%m%d-%H%M%S)-<feature-id>`. The folder is git-ignored, and cleanup never deletes it. Always give agent-browser an absolute path. With a relative path, `agent-browser screenshot` saves to `~/.agent-browser/tmp/screenshots/` and still reports success.

```bash
RUN="$(git rev-parse --show-toplevel)/.verify/evidence/$(date +%Y%m%d-%H%M%S)-save-review"; mkdir -p "$RUN"
agent-browser screenshot "$RUN/01-before.png"
agent-browser snapshot > "$RUN/01-before.aria.txt"
curl -s http://127.0.0.1:3107/api/volumes > "$RUN/api-after.json"
```

Proof standards:

- Drive the real user path: the filter, buttons, keyboard, and note input. Never mutate the store through anything but the public API, and never add test endpoints.
- Capture the action and the resulting state: a screenshot and ARIA snapshot before and after each step that changes something.
- Confirm side effects from a second view. After a UI save, read `GET /api/volumes` and reload the page. After an API write, check the UI.
- The simulation env vars are the only allowed fakes. They sit at the server boundary and change nothing else.
- Name the instance's port, env, and commit (from the doctor) in your report.

## Cleanup

Stop only the instances you started. Never kill by process name, because the user's own `bun run dev` is also a Vite process.

```bash
agent-browser close                                   # with AGENT_BROWSER_SESSION still set
.claude/skills/verify/scripts/app.sh stop 3107        # repeat per port you started
.claude/skills/verify/scripts/app.sh list             # expect: none
```

`stop` kills the instance's process group and deletes `.verify/run/<port>/`. Evidence in `.verify/evidence/` stays. Run cleanup after failed attempts too.

## Helpers

- `.claude/skills/verify/scripts/app.sh start [PORT] [KEY=VALUE ...]` starts an instance. The default port is 3107.
- `.claude/skills/verify/scripts/app.sh doctor [PORT]` runs the read-only health check. It exits 1 on failure.
- `.claude/skills/verify/scripts/app.sh stop [PORT]` stops an instance this script started.
- `.claude/skills/verify/scripts/app.sh list` lists the running instances this script started.

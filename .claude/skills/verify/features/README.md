# Volume waste review verification map

This directory is the maintained source for verifying what an analyst can do in the volume waste review app. Read this index first, then use the matching feature file as the recipe.

## Baseline preconditions

- A fresh instance from `.claude/skills/verify/scripts/app.sh start <port>`, with no env vars unless the recipe names them.
- `app.sh doctor <port>` reports `doctor: OK` and `"totals":{"volumes":12,"needingReview":10}`.
- `AGENT_BROWSER_SESSION=verify-<port>` is exported, and the viewport is `1440 900`.
- Never drive an instance this run did not start, and never drive the user's server on port 3000.

## Baseline data

- There are 12 volumes in fixture order, vol-001 to vol-012. By tier: 3 Major, 4 Significant, 3 Moderate, 2 Minor.
- vol-006 (the long Finance Reconciliation name) and vol-009 (unnamed) are already reviewed. The other 10 need review.
- vol-003 and vol-009 have a null name. vol-003 has a null last-attached. vol-011 has a null owner and the only cost below $10 (`$0.64`).
- A save cannot be undone. To get back to baseline, stop the instance and start a new one.

## Driving conventions

- Prefer roles, labels, and accessible names from the table in `SKILL.md` over refs or coordinates.
- Each recipe that saves a review names the volume it writes. Recipes on one instance must not write the same volume, so pick another unreviewed volume or start a fresh instance.
- Request-state recipes need their own instance with the env var they name.

## Proof and skip reporting

- Capture the action and the resulting state as a screenshot plus `agent-browser snapshot` text in `.verify/evidence/<run-id>/`.
- Confirm a save from a second view: `GET /api/volumes` and a page reload.
- Record the feature ID, entry point, port, env, and commit with the evidence.
- Report an entry point you could not drive with the command you tried and the unmet precondition. Never count it as verified through a different entry point.

## Features

- [Tier filter and counts](./tier-filter.md) covers filtering, global versus filtered counts, fixture order, and the URL.
- [Volume details drawer](./volume-details.md) covers opening, the detail fields and their null fallbacks, closing, and focus return.
- [Save a review](./save-review.md) covers validation, saving, the reviewed state, persistence, and discarding unsaved notes.
- [Request states](./request-states.md) covers loading, empty, load error with retry, saving, and save error with retry.
- [Review API](./review-api.md) covers the HTTP contract and its rejections.

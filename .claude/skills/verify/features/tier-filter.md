# Tier filter and counts

The analyst narrows the table to one savings tier. The global counts above the card always describe every volume. The count beside the filter describes the rows shown.

## Sub-features

- `filter-all` shows all 12 volumes in fixture order on first load.
- `filter-tier` shows only one tier's volumes, in fixture order.
- `filter-counts` keeps the global counts at `12 volumes · 10 need review` under every filter.
- `filter-url` writes the tier to `?tier=`, and a reload or a direct visit restores it.
- `filter-bad-url` falls back to All tiers for an unknown `?tier=` value.

## How to get to it (user POV)

- Choose a tier in the `Savings tier` select above the table.
- Use the keyboard: Tab to the select and change it with the arrow keys.
- Open a URL with `?tier=Major` directly.

## Driving it with agent-browser

Preconditions:

- A baseline instance that passes the doctor.

- **Initial load.** Run `agent-browser open http://127.0.0.1:<port>/`, then `agent-browser get text body`. The body shows `12 volumes · 10 need review`, the filtered count `12 volumes`, and `analytics-scratch-01` as the first row.
- **Each tier.** Run `agent-browser select 'select#tier-filter' Major`. The filtered count reads `3 volumes`, and the rows are analytics-scratch-01, ml-training-cache, Unnamed volume vol-003. Repeat with `Significant`, `Moderate`, and `Minor`. The counts are 4, 3, and 2, and the rows stay in fixture order.
- **Global counts unchanged.** After each tier, `agent-browser get text body` still contains `12 volumes · 10 need review`.
- **URL.** After choosing Major, `agent-browser get url` ends in `?tier=Major`. Run `agent-browser reload`. The select still shows Major, and the table shows 3 rows.
- **Bad URL.** Run `agent-browser open 'http://127.0.0.1:<port>/?tier=Bogus'`. The select shows All tiers, and the table shows 12 rows.
- **Keyboard reachability.** Press Tab from the top of the page until `agent-browser eval 'document.activeElement?.id'` prints `tier-filter`. Then take a screenshot, which shows a visible focus ring on the select.
- **Proof.** Save a screenshot and a snapshot for All and for one tier in `.verify/evidence/<run-id>/`.

## Gotchas

- Changing the tier keeps the old rows at lower opacity until the new response arrives. Wait for the filtered count to change before you read the rows.
- The select is disabled while the first load is pending and in the load-error state.
- On macOS Chromium, ArrowDown on a focused native select opens the option popup without changing the value. Change the value with `agent-browser select`.
- `agent-browser get value 'select#tier-filter'` reads the current value: `all`, `Major`, and so on.
- The filter runs on the server. `curl '.../api/volumes?tier=Major'` must agree with the UI.

# Request states

The page shows loading, empty, and load-error states for the volume list, and saving and save-error states for a review. Each state needs an instance started with one server env var.

## Sub-features

- `state-loading` shows skeleton rows, `Loading volumes…`, and unknown global counts `— volumes · — need review`.
- `state-empty` shows "No volumes to review" and global counts `0 volumes · 0 need review`.
- `state-empty-filter` shows a no-volumes-in-this-tier message while the global counts stay nonzero.
- `state-load-error` shows "Volumes couldn't be loaded" with a Retry button and unknown global counts.
- `state-saving` keeps the note, shows `Saving review…`, and disables the submit button.
- `state-save-error` keeps the note and `Needs review`, and shows "Review wasn't saved. Your note is kept." with Retry.

## How to get to it (user POV)

- Load the page on a slow or failing server.
- Save a review on a slow or failing server.

## Driving it with agent-browser

Preconditions:

- One instance per state, started with the env var named in each step. Each passes the doctor (the load-error instance reports `api: ... -> 503` and `doctor: FAIL`, which is expected there).

- **Loading.** Run `app.sh start 3108 SIMULATE_LATENCY_MS=3000`, `agent-browser open http://127.0.0.1:3108/`, `agent-browser wait 500`, and `agent-browser screenshot`. The screenshot shows skeleton rows, `Loading volumes…`, and `— volumes · — need review`. After 3 seconds the table fills.
- **Saving.** On the same instance, open ml-training-cache, fill `Review note` with `slow save`, and click `Save review`. Within 3 seconds, `agent-browser snapshot -s '[role=dialog]'` shows the note still in the textbox and a disabled button named `Saving review…`.
- **Save error.** Run `app.sh start 3109 SIMULATE_SAVE_ERROR=1`, open ml-training-cache, fill `test note`, and click `Save review`. An alert reads `Review wasn't saved. Your note is kept.` with a `Retry` button. The textbox still holds `test note`, the status reads `Needs review`, and the global count still reads `10 need review`. Click `Retry`, and the same alert returns.
- **Load error.** Run `app.sh start 3110 SIMULATE_LOAD_ERROR=1` and open the page. It shows `Volumes couldn't be loaded`, a `Retry` button, and `— volumes · — need review`. The tier select is disabled. Click `Retry`. `agent-browser network requests --filter /api/volumes` lists one more `GET /api/volumes` than before, and the error returns.
- **Empty.** Run `app.sh start 3111 VOLUMES_FIXTURE=empty` and open the page. It shows `No volumes to review` and `0 volumes · 0 need review`.
- **Empty filter.** The fixture has no tier with zero volumes, so this state cannot be reached from the UI with baseline data. Report it as not driven, with this reason.
- **Proof.** Save one screenshot per state to `.verify/evidence/<run-id>/`, with the instance env in the file name.

## Gotchas

- The server reads these env vars from its own environment, which is fixed when the instance starts. To change one, stop the instance and start a new one.
- `SIMULATE_SAVE_ERROR` fires after note validation and before the volume lookup. A blank note still gets 400, and an unknown ID gets 503, not 404.
- `SIMULATE_LATENCY_MS` delays every API call, including the refetch after a save. Allow twice the latency for a save to finish.
- The list query does not retry on its own, so the load error shows right away.

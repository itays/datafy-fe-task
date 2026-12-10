# Save a review

The analyst records a review note on an unreviewed volume. A blank note is rejected beside the input. A valid note is trimmed and saved once. The volume then shows `Reviewed` and its note in the table and the drawer, and the global needing-review count drops by one. The tier, finding, savings, and evidence do not change.

## Sub-features

- `review-blank` shows "Enter a review note before saving." beside the input and sends nothing.
- `review-save` saves a trimmed note and updates the drawer, the table row, and the global count.
- `review-persist` keeps the review after a page reload while the server runs.
- `review-once` removes the form after saving, leaving no edit or second-review action.
- `review-preserve` leaves the tier, finding, savings, and evidence unchanged.

## How to get to it (user POV)

- Open an unreviewed volume, type in `Review note`, and choose `Save review`.
- Press Enter on the focused `Save review` button.

## Driving it with agent-browser

Preconditions:

- A baseline instance that passes the doctor. This recipe writes vol-001 (analytics-scratch-01).
- vol-001 is unreviewed. `curl -s http://127.0.0.1:<port>/api/volumes | jq '.volumes[] | select(.id=="vol-001") | .reviewed'` prints `false`.

- **Open.** Run `agent-browser find role button click --name "analytics-scratch-01"`. The drawer shows `Needs review`, an empty `Review note`, and the counter `0/500`.
- **Blank note.** Run `agent-browser find label "Review note" fill "   "`, then `agent-browser find role button click --name "Save review"`. The text `Enter a review note before saving.` appears below the input, and the textbox has `aria-invalid="true"`. The global count still reads `10 need review`.
- **Save.** Run `agent-browser find label "Review note" fill "  Checked with Dana, safe to delete after snapshot.  "`, then `agent-browser find role button click --name "Save review"`. The drawer shows `Reviewed`, the note without its outer spaces, and `Review saved.`. The textbox and the button are gone.
- **Table and count.** Press Escape. The global count reads `12 volumes · 9 need review`. The analytics-scratch-01 row shows `Reviewed` and still shows `Major` and its finding.
- **Second view.** Run `curl -s http://127.0.0.1:<port>/api/volumes | jq '.volumes[] | select(.id=="vol-001")'`. It has `"reviewed":true` and `"reviewNote":"Checked with Dana, safe to delete after snapshot."`. The tier, finding, savings, and evidence match the fixture.
- **Persistence.** Run `agent-browser reload` and reopen analytics-scratch-01. The saved note shows, and no `Save review` button exists.
- **Proof.** Save before and after screenshots plus the API JSON to `.verify/evidence/<run-id>/`.

## Gotchas

- A save cannot be undone. Rerunning this recipe on the same instance fails at Preconditions. Start a fresh instance, or use another unreviewed volume such as vol-004, vol-005, vol-007, or vol-008.
- The `Save review` button stays disabled until the list refetch completes, so the table and drawer update together. Wait for `Review saved.` rather than a fixed delay.
- The textarea `maxLength` is 500, so the browser cannot type an overlong note. Prove the 501-character rejection through the API recipe.
- The browser rejects a blank note before any request is sent. The server's blank-note rejection is proven through the API recipe.

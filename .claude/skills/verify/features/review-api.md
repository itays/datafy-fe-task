# Review API

The server owns reads, filtering, totals, validation, and writes. Two JSON endpoints serve the UI, and each error has the shape `{ "error": { "code", "message" } }`.

## Sub-features

- `api-list` returns `GET /api/volumes` with the volumes in fixture order and global totals.
- `api-filter` handles `?tier=<Tier>`, and an unknown tier gets 400 `invalid_tier`.
- `api-review-ok` saves a trimmed note through `POST /api/volumes/<id>/review` and returns 200 `{ volume }`.
- `api-review-reject` returns 400 `invalid_body` and `invalid_note`, 404 `volume_not_found`, and 409 `already_reviewed`.

## How to get to it (user POV)

- The UI calls these endpoints for every list load and every save.
- A developer or reviewer calls them directly with curl.

## Driving it with curl

Preconditions:

- A baseline instance that passes the doctor. This recipe writes vol-004 (orders-db-data).

- **List.** Run `curl -s http://127.0.0.1:<port>/api/volumes`. The response has 12 volumes from vol-001 to vol-012 and `"totals":{"volumes":12,"needingReview":10}`.
- **Filter.** Run `curl -s 'http://127.0.0.1:<port>/api/volumes?tier=Minor'`. It returns vol-011 and vol-012 with the same global totals.
- **Bad tier.** Run `curl -s -w '\n%{http_code}\n' 'http://127.0.0.1:<port>/api/volumes?tier=Bogus'`. It answers 400 with `invalid_tier`.
- **Rejections.** POST to `/api/volumes/vol-004/review` with `-H 'content-type: application/json'` and each of these bodies:
  - `{"note":"   "}` answers 400 `invalid_note`.
  - `{"note":42}` answers 400 `invalid_note`.
  - `{}` answers 400 `invalid_note`.
  - A note of 501 non-space characters answers 400 `invalid_note`. Build it with `python3 -c 'import json;print(json.dumps({"note":"a"*501}))'`.
  - `not json` answers 400 `invalid_body`.
  - `[]` answers 400 `invalid_body`.
- **Unknown ID.** POST `{"note":"ok"}` to `/api/volumes/vol-999/review`. It answers 404 `volume_not_found`.
- **Already reviewed.** POST `{"note":"again"}` to `/api/volumes/vol-006/review`. It answers 409 `already_reviewed`.
- **Save.** POST `{"note":"  Resize to 200 GiB next sprint.  "}` to `/api/volumes/vol-004/review`. It answers 200 with `"reviewed":true` and `"reviewNote":"Resize to 200 GiB next sprint."`. POST the same body again. It answers 409.
- **Second view.** Reload the UI. The orders-db-data row shows `Reviewed`, and the global count reads `9 need review`.
- **Proof.** Save each command with its status line and body to `.verify/evidence/<run-id>/api.txt`.

## Gotchas

- Only `GET /api/volumes` and `POST .../review` have handlers. Other methods fall through to the HTML page with status 200, not 405.
- The note limit counts characters after trimming. Spaces around a 500-character note are allowed.
- With `SIMULATE_SAVE_ERROR=1`, a valid note gets 503 `save_failed`, even for an unknown ID.

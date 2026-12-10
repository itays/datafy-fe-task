# Volume details drawer

The analyst opens a volume to read its details and waste evidence in a 428 px modal drawer on the right. The drawer starts closed. It closes with its close button or Escape, and focus returns to the control that opened it.

## Sub-features

- `details-open-name` opens the drawer from the volume name button.
- `details-open-chevron` opens it from the Details chevron button.
- `details-fields` shows region, owner, last attached (UTC date), ID, type, size, state, monthly cost, estimated monthly savings, evidence, and review status.
- `details-nulls` shows "Unnamed volume", "Unknown owner", and "Not available" for null values.
- `details-close` closes with the Close button or Escape and returns focus to the opener.
- `details-switch` discards an unsaved note when the drawer closes or another volume opens.

## How to get to it (user POV)

- Click a volume name in the Volume column.
- Click the chevron in the Details column.
- Tab to a volume name and press Enter.

## Driving it with agent-browser

Preconditions:

- A baseline instance that passes the doctor.

- **Open by name.** Run `agent-browser find role button click --name "analytics-scratch-01"`, then `agent-browser snapshot -s '[role=dialog]'`. The dialog shows heading `analytics-scratch-01`, `Major`, `us-east-1`, Owner `Dana Levi`, Last attached `10 Nov 2025`, Volume ID `vol-001`, type `io2`, Size `2,048 GiB`, State `available`, Monthly cost `$1,480`, Est. monthly savings `$1,480`, the two evidence items, and `Needs review`.
- **Open by chevron.** Close the drawer, then run `agent-browser find role button click --name "Details for Unnamed volume (vol-003)"`. The heading reads `Unnamed volume`. Last attached reads `Not available`, and Monthly cost reads `$640`.
- **Null owner and small money.** Open `dev-sandbox-02`. Owner reads `Unknown owner`, and both money values read `$0.64`.
- **Reviewed volume.** Open the Finance Reconciliation volume by its full name. It shows `Reviewed`, its saved note, no `Review note` textbox, and no `Save review` button.
- **Keyboard and focus.** Get the button's ref with `REF=$(agent-browser snapshot -i | grep 'button "ml-training-cache"' | grep -o 'ref=e[0-9]*' | cut -d= -f2)`. Run `agent-browser focus @$REF` and `agent-browser press Enter`. The dialog opens with focus on `Close`. Run `agent-browser press Escape`. The dialog is gone, and `agent-browser eval 'document.activeElement?.textContent'` prints `ml-training-cache`.
- **Close button.** Open a volume and run `agent-browser find role button click --name "Close"`. The dialog is gone.
- **Discard unsaved note.** Open ml-training-cache, run `agent-browser find label "Review note" fill "draft"`, and press Escape. Reopen the volume. `agent-browser get value 'textarea'` is empty. Then fill a draft, close, open a different volume, and check that its note is empty too.
- **Proof.** Save a screenshot and the dialog snapshot of each opened volume to `.verify/evidence/<run-id>/`.

## Gotchas

- `agent-browser focus` with a CSS or text selector reports `Done` without moving focus. Focus by snapshot ref (`@eN`).
- Both unnamed volumes (vol-003 and vol-009) produce a dialog named `Unnamed volume`. Assert the Volume ID field, not the heading.
- The long Finance Reconciliation name wraps in both the table and the drawer. Check it for overflow at 390 px as well.
- Dates are UTC calendar dates. Don't compare them with a local-time rendering of the ISO string.
- At 390 px wide, the drawer fills the screen width. The table scrolls sideways inside its card.

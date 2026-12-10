# Lovable prompt: reference app for the Volume Waste Review packet

Paste everything below the line into a new Lovable project. After it generates, use the project's preview to capture the nine screenshots listed in `design-spec.md` (1440 x 900) into this folder as `screen-*.jpg`. The reference app is for interviewers and for the screenshots; candidates are not given it.

---

Build a single-screen, front-end-only React app called **Datafy** with a "Storage Volume Waste Review" page. Use mock data in the client; no backend. Dark theme, system sans-serif font.

**Shell (decorative):** 200 px sidebar (`#0e1726`) with the Datafy wordmark and nav items Dashboard, Volumes, Waste review (active, teal), Snapshots, Savings, Settings. 68 px top bar with breadcrumb "Volumes / Waste review" and a "Demo workspace" chip. Page background `#0b1220`.

**Content:** 34 px horizontal padding, 36 px top padding.

- Eyebrow "COST OPTIMIZATION", H1 "Storage volume waste review" (29 px, 600), description "Understand the waste. Inspect the evidence. Record your review."
- Global counts line: "**12** volumes · **10** need review" (unaffected by filter).
- Table card (`#111c2c`, 10 px radius, border `#263447`). Above the table: a labeled "Savings tier" select (All tiers, Major, Significant, Moderate, Minor, 40 px high) and a live-region result count ("12 volumes").
- Columns and widths: Volume 29% / Region 14% / Savings tier 12% / Finding 27% / Review status 12% / Details 6%. Sticky header, scrolling body, rows at least 58 px, text wraps. The volume name is a button that opens the drawer; a null name shows "Unnamed volume" in secondary text with the volume ID below it.
- Savings tier badges: Major text `#ff8e9f` on `#392230`; Significant `#ffbe83` on `#392c26`; Moderate `#e8d585` on `#343225`; Minor `#80d5c3` on `#203830`.
- Review status: "Needs review" in secondary text, or "Reviewed" in `#84c9b5` with a check icon.
- Footer text: "Reviewing a volume keeps its savings tier and changes nothing in AWS."
- Bottom note: "Assessment snapshot - 11 Feb 2026".

**Drawer:** 428 px, slides in from the right as a modal (`#111d2e`), closes on the X button and Escape, restores focus to the table. Shows title (22 px, 600), tier badge, region, owner ("Unknown owner" if null), last attached as UTC date like "11 Feb 2026" ("Not available" if null), volume ID, volume type, size ("2,048 GiB"), state, monthly cost, estimated monthly savings, an Evidence list (title + detail), review status, and the saved note if reviewed. For unreviewed volumes show a labeled textarea "Review note" (max 500 chars) and a footer-pinned primary button "Save review" (fill `#76dacf`, label `#082a31`, at least 44 px high). Reviewed volumes show the note with no form. Unsaved text is discarded on close or when opening another volume.

**States to support** (toggle with query params `?state=loading|empty|error`): loading skeleton rows with unknown global counts; empty dataset with both counts 0; load error with a Retry button. In the drawer, support a blank-note validation error beside the input, a saving state (note kept, button disabled with progress), and a save error with Retry (note kept, still unreviewed). Add `?save=error` to simulate a failed save and `?save=slow` to simulate a slow one.

Use this data (12 volumes, in this order). Fields: id, name, region, tier, findingSummary, owner, lastAttached, volumeType, sizeGiB, state, monthlyCostUsd, estimatedMonthlySavingsUsd, evidence[{title, detail}], reviewed, reviewNote. Copy it from `volumes.json` in this folder.

Keep it accessible: visible focus rings, labeled controls, severity shown as text as well as color.

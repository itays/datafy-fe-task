# Technical decisions

This file explains the main choices in the app, what each one costs, and what is still unfinished.

## Data and server

- **The wire shape is the fixture shape.** A `Volume` has the same fields as `volumes.json`, including `reviewed` and `reviewNote`. The type lives in `src/volumes/model.ts`, which both the server and the browser import. No mapping layer exists to keep in sync.
- **Zod parses at the two boundaries only.** The store parses the fixture once at startup, and the route handlers parse the `tier` parameter and the request body. Code inside trusts the types. The browser does not parse API responses, because the same repository owns both sides. A separately deployed API would need that check.
- **Review rules are pure functions.** `parseTierParam`, `filterByTier`, `totals`, `parseReviewNote`, and `applyReview` in `src/volumes/domain.ts` take data and return data. Unit tests cover them without a server. The route handlers only parse input, call these functions and the store, and map each result to a status code.
- **REST routes, not server functions.** TanStack Start server routes give plain URLs that curl and Playwright can call. A demo of a rejected request is then one curl command.
- **Totals are always global.** `GET /api/volumes` returns the filtered list and the counts for every volume in one response. The header counts cannot drift from the table, and the browser computes nothing.
- **The store is a module-level array kept on `globalThis`.** Vite reloads server modules during development. Without `globalThis`, every code edit would wipe saved reviews.
- **A review cannot be saved twice.** `reviewVolume` finds the volume, checks `reviewed`, and writes with no `await` between those steps. JavaScript runs one request handler at a time between awaits, so two concurrent requests for one volume give one 200 and one 409. A real database would need a conditional update, such as `UPDATE ... WHERE reviewed = false`, to keep this guarantee.
- **Failure and latency simulation is server-side only.** Four environment variables cover the slow, failed, and empty states. The brief asked for no extra product controls or test endpoints, and an environment variable cannot leak into production by a stray click.

## Browser

- **The URL owns the tier filter.** `?tier=Major` survives a refresh and can be shared. An unknown value falls back to all tiers.
- **TanStack Query owns server state.** The list query key includes the tier. A filter change keeps the previous rows on screen at reduced opacity until the new rows arrive, so the table does not flash to skeletons. Skeletons show only when no data exists yet.
- **The list query does not retry on its own.** TanStack Query retries three times by default, which kept skeletons on screen for about seven seconds before the error appeared. The error state has a Retry button instead.
- **The drawer derives its volume from the current list by id.** It holds no copy of a volume that could go stale. After a save, the drawer shows the volume from the save response at once, and the list refetches to update the table and the needing-review count.
- **Unsaved notes are discarded by unmounting.** The drawer body is keyed by volume id, and the dialog unmounts its content when it closes. The note state disappears with it, so no reset code is needed.
- **The save button stays disabled until the list refetch finishes.** The mutation's `onSettled` returns the invalidation promise. The table and the drawer therefore change at the same moment, and a second click cannot send a duplicate request.
- **The browser checks for a blank note before it sends one.** The check gives instant feedback. The server stays the authority, and the drawer shows the server's `invalid_note` message beside the input in the same place.
- **Save errors split into two kinds.** A network failure or a 5xx keeps the note and shows Retry. A 404 or 409 shows the server's message without Retry, because a retry cannot succeed, and the list refetches to show the current state.
- **Focus returns to the element that opened the drawer.** The page stores the opener and passes it to the dialog's `finalFocus`. After a save, focus moves to the "Review saved." message, because the save button no longer exists.

## Visual design

- **The app is dark only.** The scaffold's light theme, theme provider, and mode toggle are deleted. The spec palette lives in the shadcn tokens in `src/styles.css`, with extra tokens for the tier badges, the field background, and the reviewed color.
- **Scaffold components are reused and restyled.** The app uses `Sheet`, `Table`, `NativeSelect`, `Textarea`, `Button`, `Badge`, `Skeleton`, and `Label`. Two small edits were needed. `Table` accepts a container class so the wrapper can scroll under a sticky header. The `Sheet` overlay dims the page without a blur, to match the reference.
- **The TanStack devtools overlay is removed** from the root layout. It covered the bottom-right corner of the page in development.

## Deliberate differences from the reference app

- **Money follows the design spec, not the reference screenshots.** The spec says no decimals from $10 up and two decimals below, so the app shows `$1,480` and `$0.64`. The reference app shows `$1,480.00`.
- **The tier filter uses a lucide chevron** instead of the browser's native select arrow, so the control looks the same in every browser.
- **Text runs about 2% wider than in the reference.** Both use Inter, but the reference renders a narrower cut. One finding, "Provisioned IOPS are far above peak usage", wraps to two lines here and fits on one line in the reference.
- **An empty filtered result has its own message.** "No volumes in this tier" appears when the dataset has volumes but the tier has none. The reference shows only the empty-dataset message.

## Known unfinished work

- **The table scrolls sideways on narrow screens.** At 390 pixels wide, the table keeps its six columns and scrolls inside its card. A stacked card layout per volume would read better on a phone.
- **The e2e main flow cannot be retried against the same server.** It saves a review, so a CI retry starts from 9 volumes needing review and fails. A per-test reset endpoint would fix this, but the brief asked for no test endpoints.
- **Methods without a handler fall through to the page.** For example, `GET /api/volumes/vol-001/review` returns the HTML page with status 200 instead of 405.
- **The follow-up tasks are not built.** Compare volumes, record a planned action, and track changed evidence are out of scope for this pass.
- **No authentication, tenancy, or audit trail.** A production version would record who reviewed a volume and when, and would scope every query to a tenant.

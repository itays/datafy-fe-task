import { expect, type Page, test } from "@playwright/test"

// Every test shares one server and its in-memory store. Only the main flow
// writes, so the others must not assume or change review state.

const counts = (page: Page) => page.getByText(/volumes · .* review$/)
const rows = (page: Page) => page.locator("tbody tr")

test("filter, inspect, and review a volume", { tag: "@smoke" }, async ({
  page,
}) => {
  const pageErrors: Error[] = []
  page.on("pageerror", (error) => pageErrors.push(error))

  await page.goto("/")
  await expect(page).toHaveTitle("Storage volume waste review · Datafy")
  await expect(counts(page)).toHaveText("12 volumes · 10 need review")
  await expect(rows(page)).toHaveCount(12)

  await page.getByLabel("Savings tier").selectOption("Major")
  await expect(page).toHaveURL(/tier=Major/)
  await expect(page.getByText("3 volumes", { exact: true })).toBeVisible()
  await expect(rows(page)).toHaveCount(3)
  await expect(rows(page).first()).toContainText("analytics-scratch-01")
  await expect(counts(page)).toHaveText("12 volumes · 10 need review")

  await page
    .getByRole("button", { name: "analytics-scratch-01", exact: true })
    .click()
  const drawer = page.getByRole("dialog")
  await expect(drawer.getByRole("heading", { level: 2 })).toHaveText(
    "analytics-scratch-01"
  )
  await expect(drawer).toContainText("10 Nov 2025")
  await expect(drawer).toContainText("$1,480")

  const save = drawer.getByRole("button", { name: "Save review" })
  await save.click()
  await expect(drawer).toContainText("Enter a review note before saving.")
  await expect(drawer.getByLabel("Review note")).toHaveAttribute(
    "aria-invalid",
    "true"
  )

  await drawer
    .getByLabel("Review note")
    .fill("  Checked with Dana, safe to delete after snapshot.  ")
  await save.click()
  await expect(drawer.getByText("Review saved.")).toBeVisible()
  await expect(drawer).toContainText(
    "Checked with Dana, safe to delete after snapshot."
  )
  await expect(drawer.getByLabel("Review note")).toHaveCount(0)
  await expect(counts(page)).toHaveText("12 volumes · 9 need review")

  await page.keyboard.press("Escape")
  await expect(drawer).toBeHidden()
  await expect(rows(page).first()).toContainText("Reviewed")
  await expect(rows(page).first()).toContainText("Major")

  await page.reload()
  await expect(counts(page)).toHaveText("12 volumes · 9 need review")
  await expect(rows(page)).toHaveCount(3)
  await page
    .getByRole("button", { name: "analytics-scratch-01", exact: true })
    .click()
  await expect(drawer).toContainText(
    "Checked with Dana, safe to delete after snapshot."
  )
  await expect(drawer.getByRole("button", { name: "Save review" })).toHaveCount(
    0
  )

  expect(pageErrors).toEqual([])
})

test("the drawer works from the keyboard and drops unsaved notes", async ({
  page,
}) => {
  await page.goto("/")
  const name = page.getByRole("button", {
    name: "ml-training-cache",
    exact: true,
  })
  await name.focus()
  await page.keyboard.press("Enter")

  const drawer = page.getByRole("dialog")
  await expect(drawer).toBeVisible()
  await drawer.getByLabel("Review note").fill("unsaved draft")
  await page.keyboard.press("Escape")
  await expect(drawer).toBeHidden()
  await expect(name).toBeFocused()

  await page.keyboard.press("Enter")
  await expect(drawer.getByLabel("Review note")).toHaveValue("")
})

test("the API rejects invalid requests", { tag: "@smoke" }, async ({
  request,
}) => {
  const review = (id: string, data: unknown) =>
    request.post(`/api/volumes/${id}/review`, { data })

  expect((await request.get("/api/volumes?tier=Bogus")).status()).toBe(400)
  expect((await review("vol-002", { note: "   " })).status()).toBe(400)
  expect((await review("vol-002", { note: "a".repeat(501) })).status()).toBe(
    400
  )
  expect((await review("vol-002", { note: 42 })).status()).toBe(400)
  expect((await review("vol-002", {})).status()).toBe(400)
  expect((await review("vol-999", { note: "ok" })).status()).toBe(404)
  // vol-006 is reviewed in the fixture, so this repeat changes nothing.
  const repeat = await review("vol-006", { note: "again" })
  expect(repeat.status()).toBe(409)
  expect(await repeat.json()).toEqual({
    error: {
      code: "already_reviewed",
      message: "This volume has already been reviewed.",
    },
  })
})

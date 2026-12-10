import { expect, test } from "@playwright/test"

test("waste review page renders", { tag: "@smoke" }, async ({ page }) => {
  const pageErrors: Error[] = []
  page.on("pageerror", (error) => pageErrors.push(error))

  await page.goto("/")

  await expect(page).toHaveTitle("Storage volume waste review · Datafy")
  await expect(
    page.getByRole("heading", { name: "Storage volume waste review" })
  ).toBeVisible()

  expect(pageErrors).toEqual([])
})

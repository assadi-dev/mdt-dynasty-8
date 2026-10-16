import { expect, test } from "@playwright/test"

test("la page d'accueil se charge", async ({ page }) => {
  await page.goto("/")
  await expect(page).toHaveTitle("Dynasty 8")
  await expect(
    page.getByRole("heading", { level: 1, name: "Dynasty 8" })
  ).toBeVisible()
})

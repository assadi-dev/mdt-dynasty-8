import { expect, test } from "@playwright/test"

import { requireAdminAccount } from "@/tests/helpers/admin-state"

// `/connexion` n'est servie que si un compte Admin existe.
requireAdminAccount(true)

// Le layout public pose le thème V4 « lux » (maquette/design-tokens-v4.md).
test("les pages publiques utilisent le thème lux", async ({ page }) => {
  await page.goto("/connexion")
  const theme = page.locator(".theme-lux")
  await expect(theme).toHaveCount(1)

  // lux-ink #0B0908 en fond, lux-cream #F2ECE1 en texte
  await expect(theme).toHaveCSS("background-color", "rgb(11, 9, 8)")
  await expect(theme).toHaveCSS("color", "rgb(242, 236, 225)")

  // Variables shadcn redirigées vers la palette lux
  const primary = await theme.evaluate((element) =>
    getComputedStyle(element).getPropertyValue("--primary").trim()
  )
  expect(primary).toBe("#c9a24b")
})

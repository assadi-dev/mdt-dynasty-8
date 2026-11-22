import { expect, test } from "@playwright/test"

import { requireAdminAccount } from "@/tests/helpers/admin-state"

// `/connexion` n'est servie que si un compte Admin existe.
requireAdminAccount(true)

// Le site a deux modes, qui suivent l'appareil (`next-themes`, thème « système » par défaut) : Ivoire en clair
// (maquette/palette-ivoire.md) et lux en sombre (maquette/design-tokens-v4.md).
test.describe("mode clair : Ivoire", () => {
  test.use({ colorScheme: "light" })

  test("les pages publiques sont en ivoire", async ({ page }) => {
    await page.goto("/connexion")
    const html = page.locator("html")
    await expect(html).not.toHaveClass(/dark/)

    // fond #F1EDE4, texte #1F1A14
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(241, 237, 228)")
    await expect(page.locator("body")).toHaveCSS("color", "rgb(31, 26, 20)")

    // l'or ne change pas : c'est le fond du bouton principal
    const primary = await html.evaluate((element) =>
      getComputedStyle(element).getPropertyValue("--primary").trim()
    )
    expect(primary).toBe("#c9a24b")
  })
})

test.describe("mode sombre : lux", () => {
  test.use({ colorScheme: "dark" })

  test("les pages publiques sont en lux", async ({ page }) => {
    await page.goto("/connexion")
    const html = page.locator("html")
    await expect(html).toHaveClass(/dark/)

    // lux-ink #0B0908 en fond, lux-cream #F2ECE1 en texte
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(11, 9, 8)")
    await expect(page.locator("body")).toHaveCSS("color", "rgb(242, 236, 225)")

    // Variables shadcn redirigées vers la palette lux
    const primary = await html.evaluate((element) =>
      getComputedStyle(element).getPropertyValue("--primary").trim()
    )
    expect(primary).toBe("#c9a24b")
  })
})

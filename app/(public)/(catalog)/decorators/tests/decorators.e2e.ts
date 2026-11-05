import { expect, test } from "@playwright/test"

import { requireAdminAccount } from "@/tests/helpers/admin-state"

// `/decorators` est publique et, pour l'instant, vide : un titre et un texte, comme `/properties` (cf.
// maquette/decisions/accueil-catalogue.md §15).
requireAdminAccount(true)

test("la page des décorateurs se charge sans compte, avec la navbar et le pied de page", async ({
  page,
}) => {
  const response = await page.goto("/decorators")
  expect(response?.status()).toBe(200)
  expect(new URL(page.url()).pathname).toBe("/decorators")
  await expect(page).toHaveTitle("Dynasty 8 - Nos décorateurs")
  await expect(
    page.getByRole("heading", { level: 1, name: "Nos Décorateurs" })
  ).toBeVisible()
  await expect(page.getByText("Cette page est en préparation.")).toBeVisible()
  await expect(
    page.getByRole("navigation", { name: "Navigation principale" })
  ).toBeVisible()
  await expect(page.locator("footer#footer")).toBeVisible()
})

// Les liens de la navbar ne sont affichés qu'à partir de `lg` : on les clique sur le projet bureau.
test("« Décorateurs » de la navbar mène à /decorators et s'y allume", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Les liens de la navbar sont masqués sous lg.")

  await page.goto("/")
  const nav = page.getByRole("navigation", { name: "Navigation principale" })
  await expect(
    nav.getByRole("link", { name: "Décorateurs" })
  ).not.toHaveAttribute("aria-current")
  await nav.getByRole("link", { name: "Décorateurs" }).click()

  await expect(page).toHaveURL(/\/decorators$/)
  await expect(nav.getByRole("link", { name: "Décorateurs" })).toHaveAttribute(
    "aria-current",
    "page"
  )
  await expect(
    nav.getByRole("link", { name: "Accueil", exact: true })
  ).not.toHaveAttribute("aria-current")
})

import { expect, test } from "@playwright/test"

import { requireAdminAccount } from "@/tests/helpers/admin-state"

// `/properties` est publique et, pour l'instant, vide : un titre et un texte (cf.
// maquette/decisions/accueil-catalogue.md §14).
requireAdminAccount(true)

test("la page du catalogue des biens se charge sans compte, avec la navbar et le pied de page", async ({
  page,
}) => {
  const response = await page.goto("/properties")
  expect(response?.status()).toBe(200)
  expect(new URL(page.url()).pathname).toBe("/properties")
  await expect(page).toHaveTitle("Dynasty 8 - Catalogue des biens")
  await expect(
    page.getByRole("heading", { level: 1, name: "Tous nos Biens" })
  ).toBeVisible()
  await expect(page.getByText("Cette page est en préparation.")).toBeVisible()
  await expect(
    page.getByRole("navigation", { name: "Navigation principale" })
  ).toBeVisible()
  await expect(page.locator("footer#footer")).toBeVisible()
})

// Les liens de la navbar ne sont affichés qu'à partir de `lg` : on les clique sur le projet bureau.
test("« Biens » de la navbar mène à /properties et s'y allume", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Les liens de la navbar sont masqués sous lg.")

  await page.goto("/")
  const nav = page.getByRole("navigation", { name: "Navigation principale" })
  await expect(nav.getByRole("link", { name: "Biens" })).not.toHaveAttribute(
    "aria-current"
  )
  await nav.getByRole("link", { name: "Biens" }).click()

  await expect(page).toHaveURL(/\/properties$/)
  await expect(nav.getByRole("link", { name: "Biens" })).toHaveAttribute(
    "aria-current",
    "page"
  )
  await expect(
    nav.getByRole("link", { name: "Accueil", exact: true })
  ).not.toHaveAttribute("aria-current")
})

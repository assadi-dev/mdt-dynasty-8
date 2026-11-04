import { expect, test } from "@playwright/test"

import { requireAdminAccount } from "@/tests/helpers/admin-state"

// `/properties/[id]` est publique et, pour l'instant, vide : un titre et un texte, comme `/properties`. Elle ne lit pas
// le bien, un identifiant inconnu affiche la même page.
requireAdminAccount(true)

test("la fiche d'un bien se charge sans compte, avec la navbar et le pied de page", async ({
  page,
}) => {
  const response = await page.goto("/properties/gallery-villa-aurore")
  expect(response?.status()).toBe(200)
  expect(new URL(page.url()).pathname).toBe("/properties/gallery-villa-aurore")
  await expect(page).toHaveTitle("Dynasty 8 - Fiche du bien")
  await expect(
    page.getByRole("heading", { level: 1, name: "Fiche du Bien" })
  ).toBeVisible()
  await expect(page.getByText("Cette page est en préparation.")).toBeVisible()
  await expect(
    page.getByRole("navigation", { name: "Navigation principale" })
  ).toBeVisible()
  await expect(page.locator("footer#footer")).toBeVisible()
})

test("sur la fiche d'un bien, « Biens » reste allumé dans la navbar", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Les liens de la navbar sont masqués sous lg.")

  await page.goto("/properties/gallery-villa-aurore")
  await expect(
    page
      .getByRole("navigation", { name: "Navigation principale" })
      .getByRole("link", { name: "Biens" })
  ).toHaveAttribute("aria-current", "page")
})

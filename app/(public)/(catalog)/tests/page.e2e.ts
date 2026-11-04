import { expect, test } from "@playwright/test"

import { requireAdminAccount } from "@/tests/helpers/admin-state"

// `/creer-admin` n'est servie que si aucun compte Admin n'existe.
requireAdminAccount(true)

// `/` est l'accueil du catalogue public : elle ne redirige plus vers le tableau de bord
// (cf. maquette/decisions/accueil-catalogue.md §2).
test("l'accueil du catalogue se charge sans redirection", async ({ page }) => {
  const response = await page.goto("/")
  expect(response?.status()).toBe(200)
  expect(new URL(page.url()).pathname).toBe("/")
  await expect(page).toHaveTitle("Dynasty 8 - Catalogue")
})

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

// Le titre est découpé par mot pour son animation d'entrée (cf.
// maquette/decisions/accueil-catalogue.md §11) : il reste un seul titre, lu d'un trait.
test("le titre du hero garde son nom accessible malgré le découpage", async ({
  page,
}) => {
  await page.goto("/")
  const title = page.getByRole("heading", { level: 1 })
  await expect(title).toHaveCount(1)
  await expect(title).toHaveAccessibleName("Bienvenue dans l'Art de l'Adresse")
  await expect(title).toHaveText("Bienvenue dans l'Art de l'Adresse")
})

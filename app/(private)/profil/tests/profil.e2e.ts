import { expect, test } from "@playwright/test"

import { requireAdminAccount } from "@/tests/helpers/admin-state"

// Sans compte Admin en base, tout renvoie vers `/creer-admin` : rien à tester ici.
requireAdminAccount(true)

// La page elle-même (formulaires, onglets) est couverte par les tests de composants : elle
// demande une session, que ces tests ne fabriquent pas. On vérifie ici la garde d'accès.
test("sans session, /profil renvoie vers la connexion", async ({ page }) => {
  await page.goto("/profil")
  await expect(page).toHaveURL(/\/connexion$/)
  await expect(page.getByRole("heading", { name: "Connexion" })).toBeVisible()
})

test("un onglet demandé dans l'URL ne contourne pas la connexion", async ({
  page,
}) => {
  await page.goto("/profil?onglet=activites")
  await expect(page).toHaveURL(/\/connexion$/)
})

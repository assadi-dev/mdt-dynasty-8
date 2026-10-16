import { expect, test } from "@playwright/test"

import { requireAdminAccount } from "@/tests/helpers/admin-state"

const PASSWORD = " mot de passe libre 1 "

// Parcours réel : création du premier Admin, connexion immédiate, arrivée sur le tableau de
// bord, puis la page de connexion renvoie vers lui (session existante). DESTRUCTIF : l'Admin
// créé reste en base (et ferme `/creer-admin`). Il ne tourne que sur demande et sur une base
// sans Admin, de préférence une base jetable :
//
//   E2E_CREATE_FIRST_ADMIN=1 pnpm test:e2e creer-admin-flow
//
// Sans la variable, ou si un Admin existe déjà, le test est sauté.
test.describe("création du premier Admin, parcours réel", () => {
  test.skip(
    !process.env.E2E_CREATE_FIRST_ADMIN,
    "Destructif : définir E2E_CREATE_FIRST_ADMIN=1 sur une base jetable sans Admin."
  )
  requireAdminAccount(false)

  test("l'Admin créé est connecté et arrive sur le tableau de bord", async ({
    page,
    isMobile,
  }) => {
    // Un seul projet : deux créations en parallèle se disputeraient le premier Admin.
    test.skip(isMobile, "Création unique : desktop uniquement.")

    await page.goto("/creer-admin")
    expect(
      (await page.context().cookies()).some((c) =>
        c.name.endsWith("session_token")
      )
    ).toBe(false)

    await page.getByLabel("Nom complet").fill("Premier Admin")
    await page.getByLabel("Email").pressSequentially("Premier.Admin@Exemple.FR")
    await page.getByLabel("Mot de passe", { exact: true }).fill(PASSWORD)
    await page.getByLabel("Confirmer le mot de passe").fill(PASSWORD)
    await page.getByRole("button", { name: "Créer le compte Admin" }).click()

    // Directement le tableau de bord, sans repasser par la page de connexion.
    await expect(page).toHaveURL(/\/dashboard$/)
    await expect(page.getByText("Dashboard", { exact: true })).toBeVisible()

    // La session est ouverte : email en minuscules, aucun changement de mot de passe exigé.
    const response = await page.request.get("/api/auth/get-session")
    const session = await response.json()
    expect(session.user.email).toBe("premier.admin@exemple.fr")
    expect(session.user.mustChangePassword).toBe(false)

    // Déjà connecté : la page de connexion renvoie directement au tableau de bord.
    await page.goto("/connexion")
    await expect(page).toHaveURL(/\/dashboard$/)

    // La page de création est désormais fermée : elle renvoie vers la connexion.
    const closed = await page.request.get("/creer-admin", { maxRedirects: 0 })
    expect(closed.status()).toBe(307)
    expect(new URL(closed.headers().location, closed.url()).pathname).toBe(
      "/connexion"
    )
  })
})

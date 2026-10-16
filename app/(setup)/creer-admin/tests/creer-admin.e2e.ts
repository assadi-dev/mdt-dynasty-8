import { expect, test, type Page } from "@playwright/test"

import { requireAdminAccount } from "@/tests/helpers/admin-state"

// Ne soumet jamais le formulaire pour de vrai : créer un Admin changerait l'état de la base
// de dev et donc le résultat de tous les autres tests.
function watchServerActions(page: Page) {
  const calls: string[] = []
  page.on("request", (request) => {
    if (request.method() === "POST" && request.headers()["next-action"])
      calls.push(request.url())
  })
  return calls
}

test.describe("sans compte Admin", () => {
  requireAdminAccount(false)

  test("la page affiche le logo, les quatre champs et le bouton", async ({
    page,
  }) => {
    await page.goto("/creer-admin")

    await expect(
      page.getByRole("heading", { name: "Premier lancement" })
    ).toBeVisible()
    await expect(page.getByAltText("Dynasty 8")).toBeVisible()
    for (const label of ["Nom complet", "Email"]) {
      await expect(page.getByLabel(label, { exact: true })).toBeVisible()
    }
    await expect(page.getByLabel("Mot de passe", { exact: true })).toBeVisible()
    await expect(page.getByLabel("Confirmer le mot de passe")).toBeVisible()
    await expect(
      page.getByRole("button", { name: "Créer le compte Admin" })
    ).toBeVisible()
  })

  test("reprend l'entrée animée de la connexion", async ({ page }) => {
    await page.goto("/creer-admin")
    for (const target of [
      page.locator('[data-intro="logo"]'),
      page.locator('[data-intro="card"]'),
      page.locator('[data-intro="note"]'),
      page.getByLabel("Nom complet"),
      page.getByRole("button", { name: "Créer le compte Admin" }),
    ]) {
      await expect(target).toHaveCSS("opacity", "1")
    }
    await expect(page.locator(".theme-lux")).toHaveCount(1)
  })

  test("un envoi vide affiche les erreurs sans appeler le serveur", async ({
    page,
  }) => {
    const calls = watchServerActions(page)
    await page.goto("/creer-admin")
    await page.getByRole("button", { name: "Créer le compte Admin" }).click()

    await expect(page.getByText("Saisissez le nom de l'Admin.")).toBeVisible()
    await expect(page.getByText("Saisissez l'email de l'Admin.")).toBeVisible()
    await expect(page.getByText("8 caractères minimum.")).toBeVisible()
    expect(calls).toHaveLength(0)
  })

  test("refuse des mots de passe différents sans appeler le serveur", async ({
    page,
  }) => {
    const calls = watchServerActions(page)
    await page.goto("/creer-admin")
    await page.getByLabel("Nom complet").fill("Jean Dupont")
    await page.getByLabel("Email").fill("jean.dupont@dynasty8.us")
    await page
      .getByLabel("Mot de passe", { exact: true })
      .fill("un-mot-de-passe-long")
    await page
      .getByLabel("Confirmer le mot de passe")
      .fill("une-autre-valeur-longue")
    await page.getByRole("button", { name: "Créer le compte Admin" }).click()

    await expect(
      page.getByText("Les mots de passe ne correspondent pas.")
    ).toBeVisible()
    expect(calls).toHaveLength(0)
  })

  test("valide seulement le format de l'email, sans imposer de domaine", async ({
    page,
  }) => {
    await page.goto("/creer-admin")
    const email = page.getByLabel("Email")
    const submit = page.getByRole("button", { name: "Créer le compte Admin" })

    await email.fill("jean.dupont")
    await submit.click()
    await expect(page.getByText("Adresse email invalide.")).toBeVisible()

    await email.fill("jean@gmail.com")
    await expect(page.getByText("Adresse email invalide.")).toHaveCount(0)
  })

  test("force les minuscules à la saisie, sans déplacer le curseur", async ({
    page,
  }) => {
    await page.goto("/creer-admin")
    const email = page.getByLabel("Email")

    await email.pressSequentially("Jean.DUPONT@Gmail.COM")
    await expect(email).toHaveValue("jean.dupont@gmail.com")

    // Collage / remplissage automatique : même traitement.
    await email.fill("PASTE@Exemple.FR")
    await expect(email).toHaveValue("paste@exemple.fr")

    // Majuscule tapée au milieu du texte : le curseur reste après la lettre corrigée
    // (il filerait en fin de champ et donnerait « abcx »).
    await email.fill("ac")
    await email.press("ArrowLeft")
    await email.pressSequentially("B")
    await email.pressSequentially("X")
    await expect(email).toHaveValue("abxc")
  })

  test("la connexion renvoie ici tant qu'aucun Admin n'existe", async ({
    request,
  }) => {
    const response = await request.get("/connexion", { maxRedirects: 0 })
    expect(response.status()).toBe(307)
    expect(new URL(response.headers().location, response.url()).pathname).toBe(
      "/creer-admin"
    )
  })
})

test.describe("avec un compte Admin", () => {
  requireAdminAccount(true)

  test("la page n'est plus accessible : retour à la connexion", async ({
    request,
  }) => {
    const response = await request.get("/creer-admin", { maxRedirects: 0 })
    expect(response.status()).toBe(307)
    expect(new URL(response.headers().location, response.url()).pathname).toBe(
      "/connexion"
    )
  })

  test("un visiteur est amené jusqu'à la connexion", async ({ page }) => {
    await page.goto("/creer-admin")
    await expect(page).toHaveURL(/\/connexion$/)
    await expect(page.getByRole("heading", { name: "Connexion" })).toBeVisible()
  })
})

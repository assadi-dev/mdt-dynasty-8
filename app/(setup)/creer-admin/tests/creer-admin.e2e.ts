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

  const goToEmployeeStep = async (page: Page) => {
    await page.getByLabel("Email").fill("jean.dupont@dynasty8.us")
    await page
      .getByLabel("Mot de passe", { exact: true })
      .fill("un-mot-de-passe-long")
    await page
      .getByLabel("Confirmer le mot de passe")
      .fill("un-mot-de-passe-long")
    await page.getByRole("button", { name: "Continuer" }).click()
    await expect(page.getByLabel("Prénom")).toBeVisible()
  }

  test("la page affiche le logo, l'étape 1 (le compte) et « Continuer »", async ({
    page,
  }) => {
    await page.goto("/creer-admin")

    await expect(
      page.getByRole("heading", { name: "Premier lancement" })
    ).toBeVisible()
    await expect(page.getByAltText("Dynasty 8")).toBeVisible()
    await expect(page.getByLabel("Email", { exact: true })).toBeVisible()
    await expect(page.getByLabel("Mot de passe", { exact: true })).toBeVisible()
    await expect(page.getByLabel("Confirmer le mot de passe")).toBeVisible()
    await expect(page.getByText("1. Compte")).toBeVisible()
    await expect(page.getByRole("button", { name: "Continuer" })).toBeVisible()
    // La fiche employé vient à l'étape 2.
    await expect(page.getByLabel("Prénom")).toHaveCount(0)
    await expect(
      page.getByRole("button", { name: "Créer le compte Admin" })
    ).toHaveCount(0)
  })

  test("reprend l'entrée animée de la connexion", async ({ page }) => {
    await page.goto("/creer-admin")
    for (const target of [
      page.locator('[data-intro="logo"]'),
      page.locator('[data-intro="card"]'),
      page.locator('[data-intro="note"]'),
      page.getByLabel("Email"),
      page.getByRole("button", { name: "Continuer" }),
    ]) {
      await expect(target).toHaveCSS("opacity", "1")
    }
    await expect(page.locator(".theme-lux")).toHaveCount(1)
  })

  test("« Continuer » sans rien saisir affiche les erreurs du compte sans appeler le serveur", async ({
    page,
  }) => {
    const calls = watchServerActions(page)
    await page.goto("/creer-admin")
    await page.getByRole("button", { name: "Continuer" }).click()

    await expect(page.getByText("Saisissez l'email de l'Admin.")).toBeVisible()
    await expect(page.getByText("8 caractères minimum.")).toBeVisible()
    await expect(page.getByLabel("Prénom")).toHaveCount(0)
    expect(calls).toHaveLength(0)
  })

  test("refuse des mots de passe différents sans appeler le serveur", async ({
    page,
  }) => {
    const calls = watchServerActions(page)
    await page.goto("/creer-admin")
    await page.getByLabel("Email").fill("jean.dupont@dynasty8.us")
    await page
      .getByLabel("Mot de passe", { exact: true })
      .fill("un-mot-de-passe-long")
    await page
      .getByLabel("Confirmer le mot de passe")
      .fill("une-autre-valeur-longue")
    await page.getByRole("button", { name: "Continuer" }).click()

    await expect(
      page.getByText("Les mots de passe ne correspondent pas.")
    ).toBeVisible()
    await expect(page.getByLabel("Prénom")).toHaveCount(0)
    expect(calls).toHaveLength(0)
  })

  test("valide seulement le format de l'email, sans imposer de domaine", async ({
    page,
  }) => {
    await page.goto("/creer-admin")
    const email = page.getByLabel("Email")
    const next = page.getByRole("button", { name: "Continuer" })

    await email.fill("jean.dupont")
    await next.click()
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

  test("un compte valide ouvre l'étape 2 (fiche employé), avec le focus sur le prénom", async ({
    page,
  }) => {
    await page.goto("/creer-admin")
    await goToEmployeeStep(page)

    await expect(page.getByText("2. Fiche employé")).toBeVisible()
    await expect(page.getByLabel("Prénom")).toBeFocused()
    for (const label of [
      "Nom",
      "Téléphone",
      "Date de naissance (facultatif)",
      "IBAN (facultatif)",
    ]) {
      await expect(page.getByLabel(label, { exact: true })).toBeVisible()
    }
    await expect(page.getByRole("radiogroup", { name: "Genre" })).toBeVisible()
    await expect(
      page.getByRole("button", { name: "Créer le compte Admin" })
    ).toBeVisible()
    await expect(page.getByLabel("Email")).toHaveCount(0)
  })

  test("l'étape 2 exige prénom, nom, genre et téléphone, sans appeler le serveur", async ({
    page,
  }) => {
    const calls = watchServerActions(page)
    await page.goto("/creer-admin")
    await goToEmployeeStep(page)
    await page.getByRole("button", { name: "Créer le compte Admin" }).click()

    await expect(page.getByText("Saisissez votre prénom.")).toBeVisible()
    await expect(page.getByText("Saisissez votre nom.")).toBeVisible()
    await expect(page.getByText("Choisissez un genre.")).toBeVisible()
    await expect(
      page.getByText("Saisissez votre numéro de téléphone.")
    ).toBeVisible()
    expect(calls).toHaveLength(0)
  })

  test("« Retour » garde la saisie des deux étapes", async ({ page }) => {
    await page.goto("/creer-admin")
    await goToEmployeeStep(page)
    await page.getByLabel("Prénom").fill("Jean")

    await page.getByRole("button", { name: "Retour" }).click()
    await expect(page.getByLabel("Email")).toHaveValue(
      "jean.dupont@dynasty8.us"
    )
    await expect(page.getByLabel("Mot de passe", { exact: true })).toHaveValue(
      "un-mot-de-passe-long"
    )

    await page.getByRole("button", { name: "Continuer" }).click()
    await expect(page.getByLabel("Prénom")).toHaveValue("Jean")
  })

  test("le genre se choisit à la souris et au clavier (flèches)", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Navigation aux flèches : clavier physique.")
    await page.goto("/creer-admin")
    await goToEmployeeStep(page)

    const man = page.getByRole("radio", { name: "Homme" })
    const woman = page.getByRole("radio", { name: "Femme" })
    await man.click()
    await expect(man).toBeChecked()

    await man.press("ArrowRight")
    await expect(woman).toBeChecked()
    await expect(man).not.toBeChecked()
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

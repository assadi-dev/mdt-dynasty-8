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

// La Sélection est préchargée côté serveur (cf. maquette/decisions/accueil-catalogue.md §13) : ses biens sont dans le
// HTML reçu, avant tout JavaScript. Le lien « Biens » de la navbar y mène.
test("la sélection de biens d'exception est dans le HTML du serveur", async ({
  request,
}) => {
  const html = await (await request.get("/")).text()
  expect(html).toContain("Nos Biens")
  for (const name of [
    "Villa Aurore",
    "Penthouse Belvédère",
    "Duplex Horizon",
  ]) {
    expect(html).toContain(name)
  }
})

test("la section affiche cinq biens d'exception, dans l'ordre du back-office", async ({
  page,
}) => {
  await page.goto("/")
  await expect(
    page.getByRole("heading", { level: 2, name: "Nos Biens d'Exception" })
  ).toBeVisible()
  await expect(
    page.locator("#selection").getByRole("heading", { level: 3 })
  ).toHaveText([
    "Villa Aurore",
    "Penthouse Belvédère",
    "Maison Perrine",
    "Loft Atelier Sud",
    "Duplex Horizon",
  ])
})

// La Galerie est préchargée côté serveur comme la Sélection (cf. maquette/decisions/accueil-catalogue.md §14) : ses
// catégories et ses biens sont dans le HTML reçu, avant tout JavaScript.
test("la galerie est dans le HTML du serveur", async ({ request }) => {
  const html = await (await request.get("/")).text()
  expect(html).toContain("Explorer par")
  for (const name of [
    "Villas &amp; Domaines",
    "Villa Céleste",
    "Domaine des Cyprès",
    "Hôtel Vasseur",
  ]) {
    expect(html).toContain(name)
  }
})

test("la galerie affiche trois catégories de quatre biens, dont les biens pris en noir et blanc", async ({
  page,
}) => {
  await page.goto("/")
  const gallery = page.locator("#galerie")
  await expect(
    gallery.getByRole("heading", { level: 2, name: "Explorer par Catégorie" })
  ).toBeVisible()
  await expect(gallery.getByRole("heading", { level: 3 })).toHaveText([
    "Villas & Domaines",
    "Penthouses & Duplex",
    "Maisons de ville",
  ])
  await expect(gallery.getByRole("heading", { level: 4 })).toHaveCount(12)
  await expect(gallery.getByText("Réservé")).toHaveCount(2)
  await expect(gallery.getByText("Loué")).toHaveCount(1)
})

test("la barre de filtres de la galerie retrouve un bien, et dit quand aucun ne correspond", async ({
  page,
}) => {
  await page.goto("/")
  const gallery = page.locator("#galerie")
  await gallery.scrollIntoViewIfNeeded()

  await gallery
    .getByRole("textbox", { name: "Rechercher une adresse" })
    .fill("odeon")
  await gallery.getByRole("button", { name: "Valider" }).click()
  await expect(gallery.getByRole("heading", { level: 4 })).toHaveText([
    "Penthouse Odéon",
  ])

  await gallery
    .getByRole("textbox", { name: "Rechercher une adresse" })
    .fill("zzzz")
  await gallery.getByRole("button", { name: "Valider" }).click()
  await expect(gallery.getByRole("status")).toContainText(
    "Aucun bien ne correspond"
  )

  await gallery
    .getByRole("button", { name: "Réinitialiser les filtres" })
    .click()
  await expect(gallery.getByRole("heading", { level: 4 })).toHaveCount(12)
})

test("« Tout voir » mène au catalogue des biens", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("link", { name: "Tout voir : Maisons de ville" }).click()
  await expect(page).toHaveURL(/\/properties$/)
  await expect(page).toHaveTitle("Dynasty 8 - Catalogue des biens")
})

test("le bouton d'une carte mène à la fiche du bien", async ({ page }) => {
  await page.goto("/")
  await page
    .getByRole("link", { name: "Voir la fiche de Villa Aurore" })
    .click()
  await expect(page).toHaveURL(/\/properties\/gallery-villa-aurore$/)
  await expect(page).toHaveTitle("Dynasty 8 - Fiche du bien")
  await expect(
    page.getByRole("heading", { level: 1, name: "Fiche du Bien" })
  ).toBeVisible()
})

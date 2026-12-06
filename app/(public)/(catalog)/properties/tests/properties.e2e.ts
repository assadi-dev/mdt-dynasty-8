import { expect, test } from "@playwright/test"

import { requireAdminAccount } from "@/tests/helpers/admin-state"

// `/properties` : le catalogue complet, public (cf. maquette/decisions/catalogue-biens.md). Les tests tournent sur la base
// de dev, dont le contenu n'est pas le leur à fixer : ils lisent la route publique pour savoir ce que la page doit montrer.
requireAdminAccount(true)

type CatalogPage = {
  items: { id: string; name: string; status: string; coverUrl: string | null }[]
  total: number
  availableTotal: number
}

test("la page du catalogue des biens se charge sans compte, avec la navbar, le panneau de filtres et le pied de page", async ({
  page,
}) => {
  const response = await page.goto("/properties")
  expect(response?.status()).toBe(200)
  expect(new URL(page.url()).pathname).toBe("/properties")
  await expect(page).toHaveTitle(
    "Dynasty 8 - Biens à louer et à vendre · GTA RP Flashback WL"
  )
  await expect(
    page.getByRole("heading", { level: 1, name: "Tous nos Biens" })
  ).toBeVisible()
  await expect(
    page.getByRole("search", { name: "Filtrer le catalogue" })
  ).toBeVisible()
  await expect(
    page.getByRole("navigation", { name: "Navigation principale" })
  ).toBeVisible()
  await expect(page.locator("footer#footer")).toBeVisible()
})

test("la route publique ne rend que la projection publique des biens en ligne", async ({
  request,
}) => {
  const response = await request.get("/api/v1/properties/catalog?pageSize=50")
  expect(response.status()).toBe(200)
  const body: CatalogPage = await response.json()
  expect(body.availableTotal).toBeLessThanOrEqual(body.total)
  for (const item of body.items) {
    expect(Object.keys(item).sort()).toEqual([
      "coverUrl",
      "id",
      "name",
      "status",
    ])
  }
  // Un tri par prix n'existe pas : le catalogue n'en montre aucun.
  expect(
    (
      await request.get("/api/v1/properties/catalog?orderBy=rentalPrice")
    ).status()
  ).toBe(400)
})

test("les cartes du premier rendu sont dans le HTML du serveur, et leurs photos se lisent sans compte", async ({
  page,
  request,
}) => {
  const body: CatalogPage = await (
    await request.get("/api/v1/properties/catalog?pageSize=12")
  ).json()
  test.skip(body.items.length === 0, "Aucun bien catalogué en base.")

  const html = await (await request.get("/properties")).text()
  expect(html).toContain(`Voir la fiche de ${body.items[0].name}`)

  const cover = body.items[0].coverUrl
  if (cover) expect((await request.get(cover)).status()).toBe(200)

  await page.goto("/properties")
  await expect(
    page.getByRole("link", { name: `Voir la fiche de ${body.items[0].name}` })
  ).toBeVisible()
})

test("les filtres posés par la Galerie de l'accueil sont relus à l'ouverture", async ({
  page,
}) => {
  await page.goto("/properties?search=zzzz-introuvable&isAvailable=false")

  const panel = page.getByRole("search", { name: "Filtrer le catalogue" })
  await expect(
    panel.getByRole("searchbox", { name: "Rechercher une adresse" })
  ).toHaveValue("zzzz-introuvable")
  // Les listes sont dans le popover du bouton « Filtres », qui compte celle qui est posée.
  await expect(
    panel.getByRole("button", { name: "Filtres, 1 actif" })
  ).toBeVisible()
  await panel.getByRole("button", { name: /^Filtres/ }).click()
  await expect(
    page
      .getByRole("dialog", { name: "Filtres du catalogue" })
      .getByRole("combobox", { name: "Disponibilité" })
  ).toHaveText(/Indisponible/)
  await page.keyboard.press("Escape")
  await expect(page.getByText("Aucun bien ne correspond")).toBeVisible()

  // « Effacer les filtres » vide l'URL et le panneau.
  await page.getByRole("button", { name: "Effacer les filtres" }).click()
  await expect(page).toHaveURL(/\/properties$/)
  await expect(
    panel.getByRole("searchbox", { name: "Rechercher une adresse" })
  ).toHaveValue("")
})

test("Entrée applique la recherche dans l'URL, pas la frappe", async ({
  page,
}) => {
  await page.goto("/properties")
  const panel = page.getByRole("search", { name: "Filtrer le catalogue" })
  const search = panel.getByRole("searchbox", {
    name: "Rechercher une adresse",
  })
  await search.fill("zzzz-introuvable")
  await expect(page).toHaveURL(/\/properties$/)

  await search.press("Enter")
  await expect(page).toHaveURL(/\/properties\?search=zzzz-introuvable$/)
  await expect(page.getByText("Aucun bien ne correspond")).toBeVisible()
})

test("« Appliquer » pose les listes du popover dans l'URL et le referme ; « Réinitialiser » les remet à zéro", async ({
  page,
}) => {
  await page.goto("/properties")
  const panel = page.getByRole("search", { name: "Filtrer le catalogue" })
  await panel.getByRole("button", { name: "Filtres" }).click()
  const popover = page.getByRole("dialog", { name: "Filtres du catalogue" })

  await popover.getByRole("combobox", { name: "Disponibilité" }).click()
  await page.getByRole("option", { name: "Indisponible", exact: true }).click()
  // Rien n'est parti avant « Appliquer ».
  await expect(page).toHaveURL(/\/properties$/)

  await popover.getByRole("button", { name: "Appliquer" }).click()
  await expect(page).toHaveURL(/\/properties\?isAvailable=false$/)
  await expect(popover).toBeHidden()
  await expect(
    panel.getByRole("button", { name: "Filtres, 1 actif" })
  ).toBeVisible()

  await panel.getByRole("button", { name: /^Filtres/ }).click()
  await popover.getByRole("button", { name: "Réinitialiser" }).click()
  await popover.getByRole("button", { name: "Appliquer" }).click()
  await expect(page).toHaveURL(/\/properties$/)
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

import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test"

import { requireAdminAccount } from "@/tests/helpers/admin-state"

// `/creer-admin` n'est servie que si aucun compte Admin n'existe.
requireAdminAccount(true)

// `/` est l'accueil du catalogue public : elle ne redirige plus vers le tableau de bord
// (cf. maquette/decisions/accueil-catalogue.md §2).
test("l'accueil du catalogue se charge sans redirection", async ({ page }) => {
  const response = await page.goto("/")
  expect(response?.status()).toBe(200)
  expect(new URL(page.url()).pathname).toBe("/")
  await expect(page).toHaveTitle(
    "Dynasty 8 - Agence immobilière GTA RP Flashback WL"
  )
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
// HTML reçu, avant tout JavaScript.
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

// Les biens viennent du back-office : le test compare la page à la route publique au lieu d'écrire des noms en dur.
test("la section affiche les biens d'exception publiés, dans l'ordre du back-office", async ({
  page,
  request,
}) => {
  const response = await request.get("/api/v1/featured-properties")
  expect(response.ok()).toBe(true)
  const published = (await response.json()) as { name: string }[]

  await page.goto("/")
  const section = page.locator("#selection")
  if (published.length === 0) {
    await expect(section).toHaveCount(0)
    return
  }
  await expect(
    page.getByRole("heading", { level: 2, name: "Nos Biens d'Exception" })
  ).toBeVisible()
  await expect(section.getByRole("heading", { level: 3 })).toHaveText(
    published.map(({ name }) => name)
  )
})

// La Galerie est la galerie **publiée par le back-office, lue en base** (cf. maquette/decisions/accueil-catalogue.md §14 et
// decisions/galerie.md) : la base de dev n'est pas la nôtre à fixer, on ne compare donc pas à des noms écrits ici mais à ce
// que dit la route publique `GET /api/v1/gallery`.
type PublishedGalleryCategory = {
  id: string
  name: string
  availableCount: number
  properties: { id: string; name: string; status: string }[]
}

async function publishedGallery(request: APIRequestContext) {
  const response = await request.get("/api/v1/gallery")
  expect(response.status()).toBe(200)
  return (await response.json()) as PublishedGalleryCategory[]
}

// Le HTML d'un rendu serveur échappe ces cinq caractères.
const escapeHtml = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#x27;")

test("la route publique de la galerie rend cinq catégories au plus, de quatre biens au plus, chacun disponible ou non", async ({
  request,
}) => {
  const gallery = await publishedGallery(request)

  expect(gallery.length).toBeLessThanOrEqual(5)
  for (const category of gallery) {
    // Une catégorie sans bien en ligne ne se montre pas.
    expect(category.properties.length).toBeGreaterThan(0)
    expect(category.properties.length).toBeLessThanOrEqual(4)
    expect(category.availableCount).toBeGreaterThanOrEqual(0)
    for (const property of category.properties) {
      expect(["available", "unavailable"]).toContain(property.status)
    }
  }
})

// La Galerie est préchargée côté serveur comme la Sélection : ses catégories et ses biens sont dans le HTML reçu, avant
// tout JavaScript.
test("la galerie est dans le HTML du serveur", async ({ request }) => {
  const gallery = await publishedGallery(request)
  const html = await (await request.get("/")).text()

  expect(html).toContain("Explorer par")
  for (const category of gallery) {
    expect(html).toContain(escapeHtml(category.name))
    for (const property of category.properties) {
      expect(html).toContain(escapeHtml(property.name))
    }
  }
})

test("la galerie affiche les catégories de la route dans leur ordre, avec leurs biens et leur état", async ({
  page,
  request,
}) => {
  const published = await publishedGallery(request)
  await page.goto("/")
  const gallery = page.locator("#galerie")
  await expect(
    gallery.getByRole("heading", { level: 2, name: "Explorer par Catégorie" })
  ).toBeVisible()

  await expect(gallery.getByRole("heading", { level: 3 })).toHaveText(
    published.map(({ name }) => name)
  )
  await expect(gallery.getByRole("heading", { level: 4 })).toHaveText(
    published.flatMap(({ properties }) => properties.map(({ name }) => name))
  )
  await expect(gallery.getByText("Indisponible")).toHaveCount(
    published
      .flatMap(({ properties }) => properties)
      .filter(({ status }) => status === "unavailable").length
  )
  // Sans catégorie publiée, la section le dit au lieu de rester vide.
  if (published.length === 0) {
    await expect(gallery.getByRole("status")).toContainText(
      "La galerie se prépare"
    )
  }
})

// Les filtres de la galerie sont regroupés dans un menu : le bouton « Filtres » l'ouvre, et ses champs n'existent dans la
// page qu'ouvert. Rend la section, le menu ouvert.
async function openFilters(page: Page) {
  const gallery = page.locator("#galerie")
  await gallery.scrollIntoViewIfNeeded()
  await gallery.getByRole("button", { name: "Filtres" }).click()
  return page.getByRole("search", { name: "Filtrer la galerie" })
}

// Les choix des listes « Type de bien » et « Catégorie » sont ceux qui sont visibles, lus en base : la route publique et
// la liste affichée doivent dire la même chose (la base de dev n'est pas la nôtre à fixer, on ne compare pas à des noms
// écrits ici). Chaque liste est un composant shadcn (Base UI) : ses choix n'existent dans la page qu'ouverte.
test("la galerie regroupe ses filtres dans un menu « Filtres »", async ({
  page,
}) => {
  await page.goto("/")
  const gallery = page.locator("#galerie")
  await expect(gallery.getByRole("button", { name: "Filtres" })).toBeVisible()
  // Fermé : ni champ ni « Valider » dans la section.
  await expect(gallery.getByRole("searchbox")).toHaveCount(0)
  await expect(gallery.getByRole("button", { name: "Valider" })).toHaveCount(0)

  const form = await openFilters(page)
  await expect(form.getByRole("searchbox")).toBeVisible()
  await expect(form.getByRole("combobox")).toHaveCount(3)
  await expect(form.getByRole("button", { name: "Valider" })).toBeVisible()
})

test("la liste « Type de bien » de la galerie propose les types visibles de la base", async ({
  page,
  request,
}) => {
  const response = await request.get("/api/v1/property-types/visible")
  expect(response.status()).toBe(200)
  const visible: { id: string; name: string }[] = await response.json()

  await page.goto("/")
  const form = await openFilters(page)
  const list = form.getByRole("combobox", { name: "Type de bien" })
  await expect(list).toContainText("Tous les types")
  await list.click()
  await expect(page.getByRole("option")).toHaveText([
    "Tous les types",
    ...visible.map((type) => type.name),
  ])
})

test("la liste « Catégorie » de la galerie propose les catégories visibles de la base", async ({
  page,
  request,
}) => {
  const response = await request.get("/api/v1/property-categories/visible")
  expect(response.status()).toBe(200)
  const visible: { id: string; name: string }[] = await response.json()

  await page.goto("/")
  const form = await openFilters(page)
  const list = form.getByRole("combobox", { name: "Catégorie" })
  await expect(list).toContainText("Toutes les catégories")
  await list.click()
  await expect(page.getByRole("option")).toHaveText([
    "Toutes les catégories",
    ...visible.map((category) => category.name),
  ])
  // Choisir dans la liste ne referme pas le menu.
  await page.getByRole("option").last().click()
  await expect(form).toBeVisible()
})

// Les types et les catégories sont préchargés côté serveur et passent au navigateur par le cache : il ne les redemande pas
// aux routes.
test("le navigateur ne redemande pas les types ni les catégories visibles, la section les a préchargés", async ({
  page,
}) => {
  const requests: string[] = []
  page.on("request", (request) => {
    const url = request.url()
    if (
      url.includes("/api/v1/property-types/visible") ||
      url.includes("/api/v1/property-categories/visible")
    ) {
      requests.push(url)
    }
  })

  await page.goto("/")
  const form = await openFilters(page)
  await expect(form.getByRole("button", { name: "Valider" })).toBeVisible()
  // Une liste ouverte puis fermée ne relit rien non plus. Un premier Échap ne ferme que la liste (le menu reste) : on
  // attend qu'elle soit ouverte avant de l'appuyer, puis refermée avant de passer à la suivante.
  for (const name of ["Type de bien", "Catégorie"]) {
    await form.getByRole("combobox", { name }).click()
    await expect(page.getByRole("listbox")).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(page.getByRole("listbox")).toHaveCount(0)
    await expect(form).toBeVisible()
  }

  expect(requests).toEqual([])
})

// Le type et la catégorie ne se choisissent que s'il y en a de visibles en base (la base de dev n'est pas la nôtre à
// fixer) : la recherche et la disponibilité, elles, y sont toujours.
test("« Valider » mène à /properties avec les filtres en paramètres de l'URL", async ({
  page,
  request,
}) => {
  const types: { id: string; name: string }[] = await (
    await request.get("/api/v1/property-types/visible")
  ).json()
  const categories: { id: string; name: string }[] = await (
    await request.get("/api/v1/property-categories/visible")
  ).json()

  await page.goto("/")
  const form = await openFilters(page)
  await form
    .getByRole("searchbox", { name: "Rechercher une adresse" })
    .fill("villa")
  if (types.length > 0) {
    await form.getByRole("combobox", { name: "Type de bien" }).click()
    await page.getByRole("option", { name: types[0].name, exact: true }).click()
  }
  if (categories.length > 0) {
    await form.getByRole("combobox", { name: "Catégorie" }).click()
    await page
      .getByRole("option", { name: categories[0].name, exact: true })
      .click()
  }
  await form.getByRole("combobox", { name: "Disponibilité" }).click()
  await page.getByRole("option", { name: "Disponible", exact: true }).click()
  await form.getByRole("button", { name: "Valider" }).click()

  await expect(page).toHaveURL(/\/properties\?/)
  const url = new URL(page.url())
  expect(url.pathname).toBe("/properties")
  expect(Object.fromEntries(url.searchParams)).toEqual({
    search: "villa",
    ...(types.length > 0 && { typeId: types[0].id }),
    ...(categories.length > 0 && { categoryId: categories[0].id }),
    isAvailable: "true",
  })
})

test("« Valider » sans filtre mène à /properties sans paramètre", async ({
  page,
}) => {
  await page.goto("/")
  const form = await openFilters(page)
  await form.getByRole("button", { name: "Valider" }).click()

  await expect(page).toHaveURL(/\/properties$/)
  await expect(page).toHaveTitle(
    "Dynasty 8 - Biens à louer et à vendre · GTA RP Flashback WL"
  )
})

test("« Tout voir » mène au catalogue des biens", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("link", { name: "Tout voir : Maisons de ville" }).click()
  await expect(page).toHaveURL(/\/properties$/)
  await expect(page).toHaveTitle(
    "Dynasty 8 - Biens à louer et à vendre · GTA RP Flashback WL"
  )
})

// Les biens de la Galerie mockée ont des ids fictifs : leur fiche est la page « introuvable » (cf. decisions/fiche-du-bien.md).
test("le bouton d'une carte mène à la fiche du bien", async ({ page }) => {
  await page.goto("/")
  // Limité à la Galerie : la Sélection a elle aussi une « Villa Aurore » liée à sa fiche.
  await page
    .locator("#galerie")
    .getByRole("link", { name: "Voir la fiche de Villa Aurore" })
    .click()
  await expect(page).toHaveURL(/\/properties\/gallery-villa-aurore$/)
  await expect(page).toHaveTitle("Dynasty 8 - Fiche du bien")
  await expect(
    page.getByRole("heading", { level: 1, name: "Bien introuvable" })
  ).toBeVisible()
})

// « Les signatures » : les 8 derniers décorateurs inscrits, **lus en base** par le service public (cf.
// maquette/decisions/accueil-catalogue.md §15). La base de dev n'est pas la nôtre à fixer : on compare la section à ce que
// renvoie la route publique, jamais à des noms écrits ici.
type LatestDecorator = {
  id: string
  firstName: string
  lastName: string
  decorationType: string
  photoUrl: string | null
}

async function latestDecorators(request: APIRequestContext) {
  const response = await request.get("/api/v1/decorators/latest")
  expect(response.status()).toBe(200)
  return (await response.json()) as LatestDecorator[]
}

const fullName = (decorator: LatestDecorator) =>
  `${decorator.firstName} ${decorator.lastName}`

test("la route publique des derniers décorateurs rend huit décorateurs au plus, sans coordonnées", async ({
  request,
}) => {
  const latest = await latestDecorators(request)

  expect(latest.length).toBeLessThanOrEqual(8)
  for (const decorator of latest) {
    expect(Object.keys(decorator).sort()).toEqual([
      "decorationType",
      "firstName",
      "id",
      "lastName",
      "photoUrl",
    ])
  }
})

test("les décorateurs sont dans le HTML du serveur", async ({ request }) => {
  const latest = await latestDecorators(request)
  const html = await (await request.get("/")).text()

  expect(html).toContain("Les signatures")
  if (latest.length === 0) {
    expect(html).toContain("Nos décorateurs arrivent")
  }
  for (const decorator of latest) expect(html).toContain(fullName(decorator))
})

test("la section « Les signatures » affiche les derniers décorateurs de la base, un portrait ou des initiales", async ({
  page,
  request,
}) => {
  const latest = await latestDecorators(request)
  test.skip(latest.length === 0, "Aucun décorateur en base.")

  await page.goto("/")
  const section = page.locator("#decorateurs")
  await expect(
    section.getByRole("heading", {
      level: 2,
      name: "Ceux qui habillent nos murs",
    })
  ).toBeVisible()
  await expect(section.getByRole("heading", { level: 3 })).toHaveText(
    latest.map(fullName)
  )
  // Un portrait par décorateur qui a une photo.
  await expect(section.locator("article img")).toHaveCount(
    latest.filter((decorator) => decorator.photoUrl).length
  )
})

test("les flèches font défiler le carrousel : « précédent » est éteinte au départ, « suivant » à la fin", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Au doigt : le carrousel se fait glisser.")

  await page.goto("/")
  const section = page.locator("#decorateurs")
  await section.scrollIntoViewIfNeeded()
  const previous = section.getByRole("button", {
    name: "Décorateurs précédents",
  })
  const next = section.getByRole("button", { name: "Décorateurs suivants" })
  const firstCard = section.locator("article").first()

  await expect(previous).toBeDisabled()
  // Il faut de quoi défiler : avec la base de dev (deux décorateurs), la piste tient tout entière dans l'écran.
  test.skip(
    await next.isDisabled(),
    "Pas assez de décorateurs en base pour que la piste défile."
  )
  const startX = (await firstCard.boundingBox())!.x

  await next.click()
  await expect(previous).toBeEnabled()
  await expect
    .poll(async () => (await firstCard.boundingBox())!.x)
    .toBeLessThan(startX - 200)

  // Jusqu'au bout : « suivant » s'éteint sur la dernière carte.
  for (let i = 0; i < 12 && (await next.isEnabled()); i++) {
    await next.click()
    await page.waitForTimeout(500)
  }
  await expect(next).toBeDisabled()
  await expect(previous).toBeEnabled()
})

test("« Voir les décorateurs » mène à la page des décorateurs", async ({
  page,
}) => {
  await page.goto("/")
  await page
    .locator("#decorateurs")
    .getByRole("link", { name: "Voir les décorateurs" })
    .click()
  await expect(page).toHaveURL(/\/decorators$/)
  await expect(page).toHaveTitle(
    "Dynasty 8 - Décorateurs d'intérieur · GTA RP Flashback WL"
  )
})

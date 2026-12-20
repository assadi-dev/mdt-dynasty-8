import {
  expect,
  test,
  type APIRequestContext,
  type Page,
  type Route,
} from "@playwright/test"

import { requireAdminAccount } from "@/tests/helpers/admin-state"

// `/decorators` : tous les décorateurs, publique, avec recherche et tri, en défilement infini (cf. decisions/decorateurs.md). Les tests tournent sur la
// base de dev, dont le contenu n'est pas le leur à fixer : ils lisent la route publique pour savoir ce que la page doit montrer.
requireAdminAccount(true)

const CATALOG_ROUTE = "/api/v1/decorators/catalog"
const PUBLIC_KEYS = [
  "decorationType",
  "firstName",
  "id",
  "lastName",
  "photoUrl",
]

type PublicDecorator = {
  id: string
  firstName: string
  lastName: string
  decorationType: string
  photoUrl: string | null
}

type CatalogPage = { items: PublicDecorator[]; total: number }

// Une page de la route, inventée : 30 décorateurs par pages de 12. La base de dev en a trop peu pour faire défiler.
const TOTAL = 30
const PAGE_SIZE = 12

function fakePage(page: number) {
  const start = (page - 1) * PAGE_SIZE
  const count = Math.max(Math.min(PAGE_SIZE, TOTAL - start), 0)
  return {
    items: Array.from({ length: count }, (_, index) => ({
      id: `faux-${start + index}`,
      firstName: "Faux",
      lastName: `Décorateur ${start + index + 1}`,
      decorationType: "Style inventé",
      photoUrl: null,
    })),
    total: TOTAL,
    page,
    pageSize: PAGE_SIZE,
    pageCount: Math.ceil(TOTAL / PAGE_SIZE),
  }
}

// La route interceptée. Le serveur précharge la première page depuis la base, sans passer par le navigateur : pour que la
// page se croie sur un long catalogue, il faut que le navigateur la relise. On laisse donc la donnée préchargée devenir
// périmée (l'heure de la page avance au-delà du `staleTime`), puis on lui signale un retour sur l'onglet : TanStack Query relit
// la première page, par la route interceptée.
async function loadWithFakeCatalog(page: Page) {
  await page.clock.install()
  await page.route(`**${CATALOG_ROUTE}?*`, (route: Route) => {
    const url = new URL(route.request().url())
    return route.fulfill({
      json: fakePage(Number(url.searchParams.get("page") ?? 1)),
    })
  })
  await page.goto("/decorators")
  await expect(
    page.getByRole("heading", { level: 1, name: "Nos Décorateurs" })
  ).toBeVisible()
  await page.clock.setSystemTime(Date.now() + 5 * 60 * 1000)
  await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")))
}

const cards = (page: Page) => page.locator("[data-catalog-card]")
const status = (page: Page) => page.locator("[data-catalog-status]")

test("la page des décorateurs se charge sans compte, avec la navbar, ses cartes et le pied de page", async ({
  page,
  request,
}) => {
  const response = await page.goto("/decorators")
  expect(response?.status()).toBe(200)
  expect(new URL(page.url()).pathname).toBe("/decorators")
  await expect(page).toHaveTitle(
    "Dynasty 8 - Décorateurs d'intérieur · GTA RP Flashback WL"
  )
  await expect(
    page.getByRole("heading", { level: 1, name: "Nos Décorateurs" })
  ).toBeVisible()
  await expect(page.getByText("Cette page est en préparation.")).toHaveCount(0)
  await expect(
    page.getByRole("navigation", { name: "Navigation principale" })
  ).toBeVisible()
  await expect(page.locator("footer#footer")).toBeVisible()

  const body: CatalogPage = await (
    await request.get(`${CATALOG_ROUTE}?pageSize=12`)
  ).json()
  await expect(cards(page)).toHaveCount(body.items.length)
  if (body.items.length > 0) {
    await expect(cards(page).first()).toBeVisible()
  } else {
    await expect(
      page.getByText("Aucun décorateur pour l'instant")
    ).toBeVisible()
  }
})

test("la route publique ne rend que la projection publique, les plus récents d'abord par défaut", async ({
  request,
}) => {
  const response = await request.get(`${CATALOG_ROUTE}?pageSize=50`)
  expect(response.status()).toBe(200)
  const body: CatalogPage = await response.json()
  for (const item of body.items) {
    expect(Object.keys(item).sort()).toEqual(PUBLIC_KEYS)
  }

  // Le défaut est la date d'inscription, les plus récents d'abord : le même ordre que le tri demandé en clair ; `asc`
  // le renverse.
  const explicit: CatalogPage = await (
    await request.get(
      `${CATALOG_ROUTE}?pageSize=50&orderBy=createdAt&orderDirection=desc`
    )
  ).json()
  expect(explicit.items.map((item) => item.id)).toEqual(
    body.items.map((item) => item.id)
  )
  const reversed: CatalogPage = await (
    await request.get(`${CATALOG_ROUTE}?pageSize=50&orderDirection=asc`)
  ).json()
  expect(reversed.items.map((item) => item.id)).toEqual(
    body.items.map((item) => item.id).reverse()
  )

  // Une valeur invalide répond 400.
  expect((await request.get(`${CATALOG_ROUTE}?page=abc`)).status()).toBe(400)
  expect((await request.get(`${CATALOG_ROUTE}?orderBy=phone`)).status()).toBe(
    400
  )
  expect(
    (await request.get(`${CATALOG_ROUTE}?orderBy=updatedAt`)).status()
  ).toBe(400)
})

test("la recherche publique ne trouve personne par son téléphone, son email ou son expérience", async ({
  request,
}) => {
  // La liste du back-office, lisible sans compte, donne les coordonnées à essayer.
  const full: {
    items: (PublicDecorator & {
      phone: string
      email: string
      experience: string
    })[]
  } = await (await request.get("/api/v1/decorators?pageSize=100")).json()
  const probes = full.items.flatMap((item) =>
    [item.phone, item.email, item.experience]
      .filter(Boolean)
      .map((value) => ({ id: item.id, value }))
  )
  test.skip(probes.length === 0, "Aucune coordonnée en base.")

  for (const { id, value } of probes) {
    // Le back-office le trouve…
    const backOffice: CatalogPage = await (
      await request.get(
        `/api/v1/decorators?pageSize=100&search=${encodeURIComponent(value)}`
      )
    ).json()
    expect(backOffice.items.map((item) => item.id)).toContain(id)
    // … la page publique, jamais par ce champ.
    const found: CatalogPage = await (
      await request.get(
        `${CATALOG_ROUTE}?pageSize=50&search=${encodeURIComponent(value)}`
      )
    ).json()
    expect(found.items.map((item) => item.id)).not.toContain(id)
  }
})

test("le HTML reçu contient les cartes et aucune coordonnée", async ({
  request,
}) => {
  const html = await (await request.get("/decorators")).text()

  // Aucune clé de la fiche entière dans les données préchargées.
  expect(html).not.toMatch(/\\?"(phone|email|experience)\\?"\s*:/)

  // Aucune des valeurs : la liste du back-office, publique, les donne.
  const full: {
    items: (PublicDecorator & { phone: string; email: string })[]
  } = await (await request.get("/api/v1/decorators?pageSize=100")).json()
  for (const { phone, email } of full.items) {
    if (phone) expect(html).not.toContain(phone)
    if (email) expect(html).not.toContain(email)
  }

  const body: CatalogPage = await (
    await request.get(`${CATALOG_ROUTE}?pageSize=12`)
  ).json()
  test.skip(body.items.length === 0, "Aucun décorateur en base.")
  expect(html).toContain(body.items[0].lastName)
})

test("le défilement charge la page suivante, jusqu'à la dernière, sans jamais lire la route des coordonnées", async ({
  page,
}) => {
  const fullListCalls: string[] = []
  const catalogPages: string[] = []
  page.on("request", (request) => {
    const url = new URL(request.url())
    if (url.pathname === "/api/v1/decorators") fullListCalls.push(request.url())
    if (url.pathname === CATALOG_ROUTE) {
      catalogPages.push(url.searchParams.get("page") ?? "")
    }
  })

  await loadWithFakeCatalog(page)
  await expect(cards(page)).toHaveCount(12)
  await expect(status(page)).toHaveText("12 décorateurs affichés sur 30")

  await status(page).scrollIntoViewIfNeeded()
  await expect(cards(page).nth(12)).toBeAttached()
  await expect(page.getByText("Faux Décorateur 13")).toBeAttached()

  await status(page).scrollIntoViewIfNeeded()
  await expect(status(page)).toHaveText("Les 30 décorateurs sont affichés")
  await expect(cards(page)).toHaveCount(30)
  await expect(page.locator("[data-catalog-count]")).toHaveText("30")

  // Chaque page n'est demandée qu'une fois, dans l'ordre (la 1 : la relecture voulue par le test).
  expect(catalogPages).toEqual(["1", "2", "3"])
  expect(fullListCalls).toEqual([])
})

test("chaque rangée de la grille est pleine : aucune case vide avant la dernière page", async ({
  page,
}) => {
  await loadWithFakeCatalog(page)
  await expect(cards(page)).toHaveCount(12)

  // `offset*` et non `getBoundingClientRect` : les cartes entrent avec un `transform`, qui fausserait la mesure.
  const lefts = await cards(page).evaluateAll((nodes) =>
    nodes.map((node) => (node as HTMLElement).offsetLeft)
  )
  const columns = new Set(lefts).size
  expect(columns).toBeGreaterThanOrEqual(2)
  expect(12 % columns).toBe(0)
  // Le portrait garde son ratio, quelle que soit sa largeur.
  const { width, height } = await cards(page)
    .first()
    .locator("article > div")
    .first()
    .evaluate((node) => {
      const { offsetWidth, offsetHeight } = node as HTMLElement
      return { width: offsetWidth, height: offsetHeight }
    })
  expect(height / width).toBeCloseTo(340 / 250, 1)
})

const panel = (page: Page) =>
  page.getByRole("search", { name: "Rechercher et trier les décorateurs" })
const searchField = (page: Page) =>
  panel(page).getByRole("searchbox", { name: "Rechercher un décorateur" })
const sortSelect = (page: Page) =>
  panel(page).getByRole("combobox", { name: "Trier les décorateurs" })
const cardNames = (page: Page) => cards(page).locator("h3").allTextContents()

// Un décorateur de la base de dev, pour chercher par son nom.
async function firstDecorator(request: APIRequestContext) {
  const body: CatalogPage = await (
    await request.get(`${CATALOG_ROUTE}?pageSize=12`)
  ).json()
  return body.items[0]
}

test("la recherche : l'URL suit la frappe, la liste suit après la pause, et « Effacer la recherche » revient à tout", async ({
  page,
  request,
}) => {
  const target = await firstDecorator(request)
  test.skip(!target, "Aucun décorateur en base.")
  const all: CatalogPage = await (
    await request.get(`${CATALOG_ROUTE}?pageSize=12`)
  ).json()
  const expected: CatalogPage = await (
    await request.get(
      `${CATALOG_ROUTE}?pageSize=12&search=${encodeURIComponent(target.lastName)}`
    )
  ).json()

  const searches: string[] = []
  page.on("request", (sent) => {
    const url = new URL(sent.url())
    if (url.pathname === CATALOG_ROUTE) {
      searches.push(url.searchParams.get("search") ?? "")
    }
  })

  await page.goto("/decorators")
  await expect(panel(page)).toBeVisible()
  await expect(cards(page)).toHaveCount(all.items.length)

  await searchField(page).pressSequentially(target.lastName, { delay: 40 })
  // L'URL suit la frappe…
  await expect(page).toHaveURL(
    new RegExp(`\\?search=${encodeURIComponent(target.lastName)}$`)
  )
  // … une seule requête part, après la pause, pour le mot entier.
  await expect(cards(page)).toHaveCount(expected.items.length)
  await expect(page.locator("[data-catalog-count]")).toHaveText(
    String(expected.total)
  )
  expect(searches.filter(Boolean)).toEqual([target.lastName])

  // Entrée ne recharge pas la page.
  await searchField(page).press("Enter")
  await expect(searchField(page)).toHaveValue(target.lastName)

  // Une recherche sans résultat, puis « Effacer la recherche ».
  await searchField(page).fill("zzzz-introuvable")
  await expect(page.getByText("Aucun décorateur ne correspond")).toBeVisible()
  await page.getByRole("button", { name: "Effacer la recherche" }).click()
  await expect(page).toHaveURL(/\/decorators$/)
  await expect(searchField(page)).toHaveValue("")
  await expect(cards(page)).toHaveCount(all.items.length)
})

test("un numéro de téléphone saisi dans la page ne trouve personne", async ({
  page,
  request,
}) => {
  const full: { items: { phone: string }[] } = await (
    await request.get("/api/v1/decorators?pageSize=100")
  ).json()
  const phone = full.items.find((item) => item.phone)?.phone
  test.skip(!phone, "Aucun téléphone en base.")

  await page.goto("/decorators")
  await searchField(page).fill(phone ?? "")
  await expect(page.getByText("Aucun décorateur ne correspond")).toBeVisible()
  await expect(cards(page)).toHaveCount(0)
})

test("le tri change tout de suite la liste et s'écrit dans l'URL", async ({
  page,
  request,
}) => {
  const sorted: CatalogPage = await (
    await request.get(
      `${CATALOG_ROUTE}?pageSize=12&orderBy=lastName&orderDirection=asc`
    )
  ).json()
  test.skip(sorted.items.length < 2, "Trop peu de décorateurs pour trier.")

  await page.goto("/decorators")
  await expect(sortSelect(page)).toContainText("Plus récents")
  await sortSelect(page).click()
  await page.getByRole("option", { name: "Ordre alphabétique" }).click()

  await expect(page).toHaveURL(/\?orderBy=lastName&orderDirection=asc$/)
  await expect
    .poll(() => cardNames(page))
    .toEqual(sorted.items.map((item) => `${item.firstName} ${item.lastName}`))
})

test("un lien partagé rouvre la page avec sa recherche et son tri, dès le HTML du serveur", async ({
  page,
  request,
}) => {
  const target = await firstDecorator(request)
  test.skip(!target, "Aucun décorateur en base.")
  const query = `search=${encodeURIComponent(target.firstName)}&orderBy=lastName&orderDirection=asc`
  const expected: CatalogPage = await (
    await request.get(`${CATALOG_ROUTE}?pageSize=12&${query}`)
  ).json()

  // Le HTML du serveur porte déjà les résultats de la recherche.
  const html = await (await request.get(`/decorators?${query}`)).text()
  expect(html).toContain(target.lastName)

  await page.goto(`/decorators?${query}`)
  await expect(searchField(page)).toHaveValue(target.firstName)
  await expect(sortSelect(page)).toContainText("Ordre alphabétique")
  await expect
    .poll(() => cardNames(page))
    .toEqual(expected.items.map((item) => `${item.firstName} ${item.lastName}`))
})

test("sur mobile, le panneau tient en une colonne : le champ en pleine largeur, puis la liste", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Mise en page du mobile.")
  await page.goto("/decorators")
  const field = await searchField(page).boundingBox()
  const select = await sortSelect(page).boundingBox()
  expect(field && select).toBeTruthy()
  if (!field || !select) return
  expect(select.y).toBeGreaterThan(field.y + field.height - 1)
  expect(Math.abs(select.width - field.width)).toBeLessThan(2)
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  )
  expect(overflow).toBeLessThanOrEqual(0)
})

// Les liens de la navbar ne sont affichés qu'à partir de `lg` : on les clique sur le projet bureau.
test("« Décorateurs » de la navbar mène à /decorators et s'y allume", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Les liens de la navbar sont masqués sous lg.")

  await page.goto("/")
  const nav = page.getByRole("navigation", { name: "Navigation principale" })
  await expect(
    nav.getByRole("link", { name: "Décorateurs" })
  ).not.toHaveAttribute("aria-current")
  await nav.getByRole("link", { name: "Décorateurs" }).click()

  await expect(page).toHaveURL(/\/decorators$/)
  await expect(nav.getByRole("link", { name: "Décorateurs" })).toHaveAttribute(
    "aria-current",
    "page"
  )
  await expect(
    nav.getByRole("link", { name: "Accueil", exact: true })
  ).not.toHaveAttribute("aria-current")
})

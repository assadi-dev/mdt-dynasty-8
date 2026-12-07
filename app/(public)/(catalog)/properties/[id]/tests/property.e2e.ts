import { expect, test, type APIRequestContext } from "@playwright/test"

import { requireAdminAccount } from "@/tests/helpers/admin-state"

// `/properties/[id]` : la fiche publique d'un bien (cf. maquette/decisions/fiche-bien-catalogue.md, decisions/fiche-du-bien.md).
// Les tests tournent sur la base de dev, dont le contenu n'est pas le leur à fixer : ils prennent le premier bien du
// catalogue public et lisent sa fiche par la route publique pour savoir ce que la page doit montrer.
requireAdminAccount(true)

type CatalogDetail = {
  id: string
  name: string
  tagline: string
  address: string | null
  description: string | null
  photos: { id: string; url: string }[]
  mapView: unknown
}

// Un UUID bien formé qu'aucun bien ne porte, et un identifiant mal formé : tous deux mènent à « introuvable ».
const UNKNOWN_ID = "00000000-0000-4000-8000-000000000000"
const MALFORMED_ID = "pas-un-uuid"

// Le premier bien du catalogue public et sa fiche, ou `null` si le catalogue de la base de dev est vide.
async function firstCatalogProperty(
  request: APIRequestContext
): Promise<CatalogDetail | null> {
  const page = await (
    await request.get("/api/v1/properties/catalog?pageSize=1")
  ).json()
  const id: string | undefined = page.items[0]?.id
  if (!id) return null
  return (await request.get(`/api/v1/property/${id}/catalog`)).json()
}

test("la fiche d'un bien se charge sans compte : retour au catalogue, nom, adresse, galerie, résumé, navbar et pied de page", async ({
  page,
  request,
}) => {
  const property = await firstCatalogProperty(request)
  test.skip(!property, "Aucun bien au catalogue de la base de dev.")
  if (!property) return

  const response = await page.goto(`/properties/${property.id}`)
  expect(response?.status()).toBe(200)
  await expect(page).toHaveTitle(
    `Dynasty 8 - ${property.name} · GTA RP Flashback WL`
  )
  await expect(
    page.getByRole("heading", { level: 1, name: property.name })
  ).toBeVisible()
  await expect(
    page.getByRole("link", { name: "Retour au catalogue" })
  ).toHaveAttribute("href", "/properties")
  await expect(
    page.getByText(property.address ?? "Adresse non renseignée").first()
  ).toBeVisible()
  await expect(
    page.getByRole("region", { name: "Résumé du bien" })
  ).toBeVisible()
  await expect(
    page.getByRole("button", {
      name: `Agrandir la photo 1 sur ${property.photos.length}`,
    })
  ).toBeVisible()
  await expect(
    page.getByRole("navigation", { name: "Navigation principale" })
  ).toBeVisible()
  await expect(page.locator("footer#footer")).toBeVisible()

  // Les sections facultatives suivent la projection : présentes si le bien a une description, un repère.
  await expect(
    page.getByRole("heading", { level: 2, name: "À propos du bien" })
  ).toHaveCount(property.description ? 1 : 0)
  await expect(
    page.getByRole("heading", { level: 2, name: "Le quartier" })
  ).toHaveCount(property.mapView ? 1 : 0)
  // Les biens similaires (mockés) : une section de cartes.
  await expect(
    page.getByRole("region", { name: "Biens similaires" })
  ).toBeVisible()
})

test("la photo principale ouvre la visionneuse, Échap la ferme", async ({
  page,
  request,
}) => {
  const property = await firstCatalogProperty(request)
  test.skip(!property, "Aucun bien au catalogue de la base de dev.")
  if (!property) return

  await page.goto(`/properties/${property.id}`)
  await page
    .getByRole("button", {
      name: `Agrandir la photo 1 sur ${property.photos.length}`,
    })
    .click()
  const viewer = page.locator(".PhotoView-Portal")
  await expect(viewer).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(viewer).toBeHidden()
})

test("sur la fiche d'un bien, « Biens » reste allumé dans la navbar", async ({
  page,
  request,
  isMobile,
}) => {
  test.skip(isMobile, "Les liens de la navbar sont masqués sous lg.")
  const property = await firstCatalogProperty(request)
  test.skip(!property, "Aucun bien au catalogue de la base de dev.")
  if (!property) return

  await page.goto(`/properties/${property.id}`)
  await expect(
    page
      .getByRole("navigation", { name: "Navigation principale" })
      .getByRole("link", { name: "Biens" })
  ).toHaveAttribute("aria-current", "page")
})

test("la route publique ne rend que la projection publique, et 404 pour un bien introuvable", async ({
  request,
}) => {
  const property = await firstCatalogProperty(request)
  if (property) {
    expect(Object.keys(property).sort()).toEqual([
      "address",
      "categoryName",
      "description",
      "id",
      "isFurnished",
      "mapView",
      "name",
      "photos",
      "prices",
      "status",
      "storage",
      "tagline",
      "typeName",
    ])
  }
  for (const id of [UNKNOWN_ID, MALFORMED_ID]) {
    const response = await request.get(`/api/v1/property/${id}/catalog`)
    expect(response.status()).toBe(404)
    expect(await response.json()).toEqual({ message: "Bien introuvable." })
  }
})

for (const [label, id] of [
  ["inexistant", UNKNOWN_ID],
  ["à l'id mal formé", MALFORMED_ID],
] as const) {
  test(`un bien ${label} : 404, page « introuvable » non indexée, avec le lien de retour au catalogue`, async ({
    page,
  }) => {
    const response = await page.goto(`/properties/${id}`)
    expect(response?.status()).toBe(404)
    await expect(page).toHaveTitle("Dynasty 8 - Fiche du bien")
    await expect(
      page.getByRole("heading", { level: 1, name: "Bien introuvable" })
    ).toBeVisible()
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/
    )
    const back = page.getByRole("link", { name: "Retour au catalogue" })
    await expect(back).toHaveAttribute("href", "/properties")
    await back.click()
    await expect(page).toHaveURL(/\/properties$/)
  })
}

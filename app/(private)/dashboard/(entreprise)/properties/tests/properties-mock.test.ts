import { beforeEach, describe, expect, test } from "vitest"

import { BadRequest, NotFound } from "@/core/http/http-errors"
import type { CreatePropertyDto } from "@/features/properties/dto/schema"
import { ValidationError } from "@/lib/errors"

import { PropertiesMock } from "../mocks/properties.mock"
import {
  mockCategoryId,
  mockTypeId,
  PropertyOptionsMock,
} from "../mocks/property-options.mock"

const VILLA = "mock-property-001"
// Un bien à vendre seulement : pas de loyer (enregistré à 0).
const LOFT = "mock-property-002"

const NEW_PROPERTY: CreatePropertyDto = {
  name: "Studio Del Perro",
  typeId: mockTypeId(0),
  categoryId: mockCategoryId(0),
  tagline: "Studio avec vue sur la plage",
  address: "12 Del Perro Beach, Del Perro",
  commercialMode: "rental",
  rentalPrice: 180,
  photos: [{ id: "photo-1", name: "studio.jpg", url: "blob:studio" }],
}

beforeEach(() => {
  PropertiesMock.reset()
})

describe("PropertiesMock", () => {
  test("les biens de départ respectent tous le schéma (la modification les reprend)", async () => {
    for (const id of [1, 2, 3, 4, 5].map(
      (n) => `mock-property-${String(n).padStart(3, "0")}`
    )) {
      const property = await PropertiesMock.get(id)
      expect(property.photos.length).toBeGreaterThan(0)
    }
  })

  test("get renvoie une copie du bien : la modifier ne change pas le « serveur »", async () => {
    const first = await PropertiesMock.get(VILLA)
    first.name = "Modifié en local"
    first.photos.pop()

    const second = await PropertiesMock.get(VILLA)
    expect(second.name).toBe("Villa Vespucci Beach")
    expect(second.photos).toHaveLength(3)
  })

  test("get lève NotFound pour un bien inconnu", async () => {
    await expect(PropertiesMock.get("absent")).rejects.toBeInstanceOf(NotFound)
  })

  test("create valide, pose les défauts et enregistre à 0 le prix hors du mode", async () => {
    const created = await PropertiesMock.create({
      ...NEW_PROPERTY,
      salePrice: 5000,
    })

    expect(created).toMatchObject({
      name: "Studio Del Perro",
      categoryId: mockCategoryId(0),
      commercialMode: "rental",
      rentalPrice: 180,
      salePrice: 0,
      isFurnished: false,
      chestType: "none",
      isOnline: true,
      isAvailable: true,
    })
    expect(await PropertiesMock.get(created.id)).toEqual(created)
  })

  test("create refuse une saisie invalide (ValidationError, 400)", async () => {
    await expect(
      PropertiesMock.create({ ...NEW_PROPERTY, name: "  " })
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      PropertiesMock.create({ ...NEW_PROPERTY, photos: [] })
    ).rejects.toBeInstanceOf(ValidationError)
  })

  test("create exige les prix du mode : « location et vente » sans prix de vente est refusé", async () => {
    await expect(
      PropertiesMock.create({
        ...NEW_PROPERTY,
        commercialMode: "both",
        salePrice: null,
      })
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      PropertiesMock.create({ ...NEW_PROPERTY, rentalPrice: null })
    ).rejects.toBeInstanceOf(ValidationError)
  })

  test("les biens de départ enregistrent 0 pour le prix que leur mode ne demande pas", async () => {
    expect(await PropertiesMock.get(LOFT)).toMatchObject({
      commercialMode: "sale",
      rentalPrice: 0,
      salePrice: 450000,
    })
    expect(await PropertiesMock.get("mock-property-003")).toMatchObject({
      commercialMode: "rental",
      rentalPrice: 90,
      salePrice: 0,
    })
  })

  test("create refuse un type de propriété inconnu (BadRequest)", async () => {
    await expect(
      PropertiesMock.create({ ...NEW_PROPERTY, typeId: "inconnu" })
    ).rejects.toBeInstanceOf(BadRequest)
  })

  test("create : la catégorie est obligatoire, et une catégorie inconnue est refusée", async () => {
    await expect(
      PropertiesMock.create({ ...NEW_PROPERTY, categoryId: "inconnue" })
    ).rejects.toBeInstanceOf(BadRequest)

    // Vide, nulle ou absente : refusée, le bien n'est pas créé.
    for (const categoryId of ["", null, undefined]) {
      await expect(
        PropertiesMock.create({ ...NEW_PROPERTY, categoryId } as never)
      ).rejects.toBeInstanceOf(ValidationError)
    }

    const created = await PropertiesMock.create({
      ...NEW_PROPERTY,
      categoryId: mockCategoryId(1),
    })
    expect(created.categoryId).toBe(mockCategoryId(1))
  })

  test("create : le type et l'adresse sont facultatifs, un type inconnu est refusé", async () => {
    await expect(
      PropertiesMock.create({ ...NEW_PROPERTY, typeId: "inconnu" })
    ).rejects.toBeInstanceOf(BadRequest)

    // Vides, nuls ou absents : le bien n'a ni type ni adresse.
    for (const value of ["", null, undefined]) {
      const created = await PropertiesMock.create({
        ...NEW_PROPERTY,
        typeId: value,
        address: value,
      })
      expect(created.typeId).toBeNull()
      expect(created.address).toBeNull()
    }
  })

  test("update change la catégorie, refuse une catégorie inconnue, et ne la retire jamais", async () => {
    expect((await PropertiesMock.get(VILLA)).categoryId).toBe(mockCategoryId(2))

    expect(
      (await PropertiesMock.update(VILLA, { categoryId: mockCategoryId(0) }))
        .categoryId
    ).toBe(mockCategoryId(0))
    await expect(
      PropertiesMock.update(VILLA, { categoryId: "inconnue" })
    ).rejects.toBeInstanceOf(BadRequest)

    for (const categoryId of ["", null]) {
      await expect(
        PropertiesMock.update(VILLA, { categoryId } as never)
      ).rejects.toBeInstanceOf(ValidationError)
    }
    expect((await PropertiesMock.get(VILLA)).categoryId).toBe(mockCategoryId(0))
  })

  test('update retire le type et l\'adresse (`null` ou `""`), un type inconnu est refusé', async () => {
    await expect(
      PropertiesMock.update(VILLA, { typeId: "inconnu" })
    ).rejects.toBeInstanceOf(BadRequest)

    const removed = await PropertiesMock.update(VILLA, {
      typeId: null,
      address: "",
    })
    expect(removed.typeId).toBeNull()
    expect(removed.address).toBeNull()

    // Un bien sans type ni adresse reste modifiable et se remet un type.
    const restored = await PropertiesMock.update(VILLA, {
      typeId: mockTypeId(0),
    })
    expect(restored.typeId).toBe(mockTypeId(0))
    expect(restored.address).toBeNull()
  })

  test("update sans `categoryId` ne touche pas à la catégorie", async () => {
    const before = (await PropertiesMock.get(VILLA)).categoryId
    expect(
      (await PropertiesMock.update(VILLA, { isAvailable: false })).categoryId
    ).toBe(before)
  })

  test("update ne change que les champs envoyés et date la modification", async () => {
    const before = await PropertiesMock.get(VILLA)

    const updated = await PropertiesMock.update(VILLA, { isAvailable: false })

    expect(updated).toMatchObject({
      name: before.name,
      rentalPrice: before.rentalPrice,
      isOnline: before.isOnline,
      isAvailable: false,
    })
    expect(updated.updatedAt.getTime()).toBeGreaterThanOrEqual(
      before.updatedAt.getTime()
    )
  })

  test("update revérifie les règles qui lient plusieurs champs sur le bien entier", async () => {
    // Le loft ne se loue pas : passer en « location et vente » exige un loyer.
    await expect(
      PropertiesMock.update(LOFT, { commercialMode: "both" })
    ).rejects.toBeInstanceOf(ValidationError)

    const updated = await PropertiesMock.update(LOFT, {
      commercialMode: "both",
      rentalPrice: 120,
    })
    expect(updated).toMatchObject({ rentalPrice: 120, salePrice: 450000 })
  })

  test("update : passer en « vente » remet le loyer à 0", async () => {
    const updated = await PropertiesMock.update(VILLA, {
      commercialMode: "sale",
    })

    expect(updated).toMatchObject({
      commercialMode: "sale",
      rentalPrice: 0,
      salePrice: 30000,
    })
  })

  test("update met un bien hors ligne sans toucher à sa disponibilité", async () => {
    const updated = await PropertiesMock.update(VILLA, { isOnline: false })

    expect(updated).toMatchObject({ isOnline: false, isAvailable: true })
  })

  test("update lève NotFound pour un bien inconnu, ValidationError sans champ", async () => {
    await expect(
      PropertiesMock.update("absent", { isAvailable: true })
    ).rejects.toBeInstanceOf(NotFound)
    await expect(PropertiesMock.update(VILLA, {})).rejects.toBeInstanceOf(
      ValidationError
    )
  })

  test("update refuse un type de propriété inconnu", async () => {
    await expect(
      PropertiesMock.update(VILLA, { typeId: "inconnu" })
    ).rejects.toBeInstanceOf(BadRequest)
  })

  test("remove supprime le bien ; le supprimer deux fois lève NotFound", async () => {
    await PropertiesMock.remove(VILLA)

    await expect(PropertiesMock.get(VILLA)).rejects.toBeInstanceOf(NotFound)
    await expect(PropertiesMock.remove(VILLA)).rejects.toBeInstanceOf(NotFound)
  })
})

describe("PropertiesMock.options", () => {
  const idsOf = (groups: Awaited<ReturnType<typeof PropertiesMock.options>>) =>
    groups.flatMap((group) => group.properties.map((property) => property.id))

  test("seuls les biens en ligne, groupés par type de propriété, par nom de type", async () => {
    const online = await PropertiesMock.list({ isOnline: true, pageSize: 100 })
    const groups = await PropertiesMock.options()

    expect(idsOf(groups).sort()).toEqual(
      online.items.map((property) => property.id).sort()
    )
    // Les groupes sont rangés par nom de type, comme ceux de la route.
    const typeNames = groups.flatMap((group) =>
      group.type ? [group.type.name] : []
    )
    expect(typeNames).toEqual(
      [...typeNames].sort((a, b) => a.localeCompare(b, "fr"))
    )
    // Chaque bien est dans le groupe de son type.
    for (const group of groups) {
      expect(group.properties.length).toBeGreaterThan(0)
      for (const option of group.properties) {
        const property = await PropertiesMock.get(option.id)
        expect(property.typeId).toBe(group.type?.id ?? null)
      }
    }
  })

  test("les biens en ligne sans type forment un dernier groupe `type: null`", async () => {
    const created = await PropertiesMock.create({
      ...NEW_PROPERTY,
      typeId: null,
      isOnline: true,
    })

    const groups = await PropertiesMock.options()

    expect(groups.at(-1)?.type).toBeNull()
    expect(groups.at(-1)?.properties.map((option) => option.id)).toEqual([
      created.id,
    ])
    expect(groups.slice(0, -1).every((group) => group.type !== null)).toBe(true)
  })

  test("un bien retiré du catalogue n'est plus proposé", async () => {
    expect(idsOf(await PropertiesMock.options())).toContain(VILLA)

    await PropertiesMock.setOnlineMany({ ids: [VILLA], isOnline: false })

    expect(idsOf(await PropertiesMock.options())).not.toContain(VILLA)
  })

  test("chaque bien porte de quoi le choisir et le chiffrer, sans adresse de couverture", async () => {
    const [group] = await PropertiesMock.options()

    expect(group.properties[0]).toEqual({
      id: expect.any(String),
      name: expect.any(String),
      commercialMode: expect.stringMatching(/^(rental|sale|both)$/),
      rentalPrice: expect.any(Number),
      salePrice: expect.any(Number),
      isAvailable: expect.any(Boolean),
      coverUrl: null,
    })
  })
})

describe("PropertyOptionsMock", () => {
  test("les types viennent dans l'ordre demandé, avec le contrat paginé", async () => {
    const page = await PropertyOptionsMock.listTypes({
      orderBy: "name",
      orderDirection: "asc",
      pageSize: 100,
    })

    expect(page).toMatchObject({ total: 10, page: 1, pageCount: 1 })
    expect(page.items.map((type) => type.name).slice(0, 3)).toEqual([
      "Appartement",
      "Bureau",
      "Décorations Proposées",
    ])
  })

  test("les catégories se trient par nom, avec le contrat paginé", async () => {
    const page = await PropertyOptionsMock.listCategories({
      orderBy: "name",
      orderDirection: "asc",
    })

    expect(page).toMatchObject({ total: 3, page: 1, pageCount: 1 })
    expect(page.items.map((category) => category.name)).toEqual([
      "Commercial",
      "Prestige",
      "Résidentiel",
    ])
  })

  test("les types se trient par nom", async () => {
    const page = await PropertyOptionsMock.listTypes({
      orderBy: "name",
      orderDirection: "asc",
    })

    expect(page.items[0].name).toBe("Appartement")
    expect(page.items.at(-1)?.name).toBe("Sous sol")
  })
})

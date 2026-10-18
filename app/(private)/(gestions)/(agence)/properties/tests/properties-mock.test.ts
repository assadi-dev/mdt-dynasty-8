import { beforeEach, describe, expect, test } from "vitest"

import { BadRequest, NotFound } from "@/core/http/http-errors"
import { ValidationError } from "@/lib/errors"

import { PropertiesMock } from "../mocks/properties.mock"
import {
  mockCategoryId,
  mockTypeId,
  PropertyOptionsMock,
} from "../mocks/property-options.mock"

const NEW_PROPERTY = {
  name: "Studio Del Perro",
  typeId: mockTypeId(0),
  address: "12 Del Perro Beach",
  price: "180000",
}

beforeEach(() => {
  PropertiesMock.reset()
})

describe("PropertiesMock", () => {
  test("get renvoie une copie du bien : la modifier ne change pas le « serveur »", async () => {
    const first = await PropertiesMock.get("mock-property-001")
    first.name = "Modifié en local"

    expect((await PropertiesMock.get("mock-property-001")).name).toBe(
      "Loft Vinewood Hills"
    )
  })

  test("get lève NotFound pour un bien inconnu", async () => {
    await expect(PropertiesMock.get("absent")).rejects.toBeInstanceOf(NotFound)
  })

  test("create valide, pose les défauts et lit le prix en texte", async () => {
    const created = await PropertiesMock.create(NEW_PROPERTY)

    expect(created).toMatchObject({
      name: "Studio Del Perro",
      price: 180000,
      categoryId: "",
      description: "",
      isPublished: false,
    })
    expect(await PropertiesMock.get(created.id)).toEqual(created)
  })

  test("create refuse une saisie invalide (ValidationError, 400)", async () => {
    await expect(
      PropertiesMock.create({ ...NEW_PROPERTY, name: "  " })
    ).rejects.toBeInstanceOf(ValidationError)
  })

  test("create refuse un type ou une catégorie inconnus (BadRequest)", async () => {
    await expect(
      PropertiesMock.create({ ...NEW_PROPERTY, typeId: "inconnu" })
    ).rejects.toBeInstanceOf(BadRequest)
    await expect(
      PropertiesMock.create({ ...NEW_PROPERTY, categoryId: "inconnue" })
    ).rejects.toBeInstanceOf(BadRequest)
  })

  test("create accepte une catégorie connue", async () => {
    const created = await PropertiesMock.create({
      ...NEW_PROPERTY,
      categoryId: mockCategoryId(1),
    })

    expect(created.categoryId).toBe(mockCategoryId(1))
  })

  test("update ne change que les champs envoyés et date la modification", async () => {
    const before = await PropertiesMock.get("mock-property-001")

    const updated = await PropertiesMock.update("mock-property-001", {
      price: 500000,
    })

    expect(updated).toMatchObject({ name: before.name, price: 500000 })
    expect(updated.updatedAt.getTime()).toBeGreaterThanOrEqual(
      before.updatedAt.getTime()
    )
  })

  test("update lève NotFound pour un bien inconnu, ValidationError sans champ", async () => {
    await expect(
      PropertiesMock.update("absent", { price: 1 })
    ).rejects.toBeInstanceOf(NotFound)
    await expect(
      PropertiesMock.update("mock-property-001", {})
    ).rejects.toBeInstanceOf(ValidationError)
  })

  test("remove supprime le bien ; le supprimer deux fois lève NotFound", async () => {
    await PropertiesMock.remove("mock-property-001")

    await expect(
      PropertiesMock.get("mock-property-001")
    ).rejects.toBeInstanceOf(NotFound)
    await expect(
      PropertiesMock.remove("mock-property-001")
    ).rejects.toBeInstanceOf(NotFound)
  })
})

describe("PropertyOptionsMock", () => {
  test("les types viennent dans l'ordre d'affichage demandé, avec le contrat paginé", async () => {
    const page = await PropertyOptionsMock.listTypes({
      orderBy: "position",
      orderDirection: "asc",
      pageSize: 100,
    })

    expect(page).toMatchObject({ total: 10, page: 1, pageCount: 1 })
    expect(page.items.map((type) => type.name).slice(0, 3)).toEqual([
      "Appartement",
      "Garage",
      "Décorations Proposées",
    ])
  })

  test("les catégories se trient par nom", async () => {
    const page = await PropertyOptionsMock.listCategories({
      orderBy: "name",
      orderDirection: "asc",
    })

    expect(page.items.map((category) => category.name)).toEqual([
      "Commercial",
      "Prestige",
      "Résidentiel",
    ])
  })
})

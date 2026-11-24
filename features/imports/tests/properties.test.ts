// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { BadRequest } from "@/core/http/http-errors"
import type { PropertiesSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { PropertyPhotosServicesImpl } from "@/features/property-photos/services"
import { ForbiddenError, ValidationError } from "@/lib/errors"

import type { ImportPropertyDto } from "../dto/schema"
import { ImportsReadRepositoriesImpl } from "../repositories/read"
import { ImportsWriteRepositoriesImpl } from "../repositories/write"
import { ImportsServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requirePermission: vi.fn() },
}))
vi.mock("@/features/transaction-stats/services", () => ({
  TransactionStatsServicesImpl: { trackingRow: vi.fn() },
}))
vi.mock("@/features/property-photos/services", () => ({
  PropertyPhotosServicesImpl: {
    attach: vi.fn(),
    replace: vi.fn(),
    uncheckedList: vi.fn(),
  },
}))
// Le service importe le journal d'audit (reprise des transactions) : sa base est une doublure.
vi.mock("@/features/audit/repositories/read", () => ({
  AuditReadRepositoriesImpl: {},
}))
vi.mock("@/features/audit/repositories/write", () => ({
  AuditWriteRepositoriesImpl: { createMany: vi.fn() },
}))
vi.mock("../repositories/read", () => ({
  ImportsReadRepositoriesImpl: {
    findPropertyCategories: vi.fn(),
    findPropertyTypes: vi.fn(),
    findPropertiesByName: vi.fn(),
    findPropertyPhotos: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  ImportsWriteRepositoriesImpl: {
    createProperty: vi.fn(),
    updateProperty: vi.fn(),
    removeProperty: vi.fn(),
    upsertJournal: vi.fn(),
  },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const photosService = vi.mocked(PropertyPhotosServicesImpl)
const read = vi.mocked(ImportsReadRepositoriesImpl)
const write = vi.mocked(ImportsWriteRepositoriesImpl)

const doc = {
  type: "doc" as const,
  content: [
    { type: "paragraph", content: [{ type: "text", text: "Un appartement." }] },
  ],
}

const createdAt = "2024-11-09T09:17:54.000Z"

// Un bien tel que l'export de la V1 l'écrit (`property.json`).
function dto(
  property: Partial<ImportPropertyDto["property"]> = {},
  overrides: Partial<ImportPropertyDto> = {}
): ImportPropertyDto {
  return {
    property: {
      name: "Appart Franklin Vide",
      tagline: "Appartement · Appart Franklin Vide",
      description: doc,
      categoryName: "Appartement",
      typeName: null,
      isFurnished: false,
      chestType: "onRequest",
      chestCapacity: 0,
      address: null,
      mapView: null,
      commercialMode: "both",
      rentalPrice: 60,
      salePrice: 25000,
      isOnline: true,
      isAvailable: true,
      createdAt,
      updatedAt: createdAt,
      ...property,
    },
    photos: [
      {
        originalName: "screenshot_2.jpeg",
        size: 246948,
        mimetype: "image/jpeg",
        extension: "jpg",
      },
      {
        originalName: "screenshot_1.jpeg",
        size: 299564,
        mimetype: "image/jpeg",
        extension: "jpg",
      },
    ],
    ...overrides,
  }
}

// Le même bien, tel que la base le garde.
const existing: PropertiesSqlInfer = {
  id: "property-id",
  name: "Appart Franklin Vide",
  typeId: null,
  categoryId: "category-id",
  tagline: "Appartement · Appart Franklin Vide",
  description: doc as PropertiesSqlInfer["description"],
  isFurnished: false,
  chestType: "onRequest",
  chestCapacity: 0,
  address: null,
  mapView: null,
  commercialMode: "both",
  rentalPrice: 60,
  salePrice: 25000,
  isOnline: true,
  isAvailable: true,
  createdAt: new Date(createdAt),
  updatedAt: new Date(createdAt),
  deletedAt: null,
}

// Les photos du bien telles que le service des photos les rend (l'identifiant est celui du média).
const photoList = [
  { id: "media-1", name: "screenshot_2.jpeg", position: 1 },
  { id: "media-2", name: "screenshot_1.jpeg", position: 2 },
]

const SESSION_EMPLOYEE = "admin-employee-id"

const storedPhotos = [
  { originalName: "screenshot_2.jpeg", size: 246948 },
  { originalName: "screenshot_1.jpeg", size: 299564 },
]

beforeEach(() => {
  vi.resetAllMocks()
  accounts.requirePermission.mockResolvedValue({
    employeeId: SESSION_EMPLOYEE,
  } as never)
  read.findPropertyCategories.mockResolvedValue([
    { id: "category-id", name: "Appartement" },
    { id: "garage-id", name: "Garage" },
  ])
  read.findPropertyTypes.mockResolvedValue([
    { id: "type-id", name: "Prestige" },
  ])
  read.findPropertiesByName.mockResolvedValue([])
  read.findPropertyPhotos.mockResolvedValue(storedPhotos)
  write.createProperty.mockResolvedValue(existing)
  photosService.attach.mockResolvedValue(photoList)
  photosService.replace.mockResolvedValue(photoList)
  photosService.uncheckedList.mockResolvedValue(photoList)
  write.upsertJournal.mockResolvedValue("created")
})

describe("droit et validation", () => {
  test("exige `import:run` avant de lire ou d'écrire", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("import:run")
    )

    await expect(ImportsServicesImpl.property(dto())).rejects.toBeInstanceOf(
      ForbiddenError
    )

    expect(accounts.requirePermission).toHaveBeenCalledWith("import:run")
    expect(read.findPropertiesByName).not.toHaveBeenCalled()
    expect(write.createProperty).not.toHaveBeenCalled()
  })

  test.each([
    ["une accroche de plus de 50 caractères", { tagline: "a".repeat(51) }],
    [
      "une description qui n'est pas un document TipTap",
      { description: { type: "paragraph" } },
    ],
    [
      "un coffre sans capacité",
      { chestType: "chest" as const, chestCapacity: 0 },
    ],
    [
      "une capacité sans coffre",
      { chestType: "none" as const, chestCapacity: 50 },
    ],
    [
      "un mode location avec un prix de vente",
      { commercialMode: "rental" as const },
    ],
    [
      "un mode vente sans prix de vente",
      { commercialMode: "sale" as const, salePrice: 0, rentalPrice: 0 },
    ],
    ["un repère sur la carte", { mapView: { x: 1, y: 2 } as never }],
    ["une date dans le futur", { createdAt: "2999-01-01T00:00:00.000Z" }],
  ])("refuse %s", async (_label, property) => {
    await expect(
      ImportsServicesImpl.property(dto(property as never))
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.createProperty).not.toHaveBeenCalled()
  })

  test("refuse un bien sans photo et autant de médias que de photos", async () => {
    await expect(
      ImportsServicesImpl.property(dto({}, { photos: [] }))
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      ImportsServicesImpl.property(dto({}, { mediaIds: ["a"] }))
    ).rejects.toBeInstanceOf(ValidationError)
  })

  test("une catégorie ou un type introuvable est un refus (400) sans écriture", async () => {
    await expect(
      ImportsServicesImpl.property(dto({ categoryName: "Château" }))
    ).rejects.toThrow(/Catégorie « Château » introuvable/)
    await expect(
      ImportsServicesImpl.property(dto({ typeName: "Inconnu" }))
    ).rejects.toBeInstanceOf(BadRequest)
    expect(write.createProperty).not.toHaveBeenCalled()
  })
})

describe("un bien qui n'existe pas encore", () => {
  test("sans médias : rien n'est écrit, les photos sont à envoyer", async () => {
    const result = await ImportsServicesImpl.property(dto())

    expect(read.findPropertiesByName).toHaveBeenCalledWith(
      "Appart Franklin Vide"
    )
    expect(result).toMatchObject({
      status: "photos-required",
      action: "create",
      propertyId: null,
    })
    expect(write.createProperty).not.toHaveBeenCalled()
  })

  test("avec ses médias : écrit le bien (description TipTap telle quelle, dates de la V1) puis pose ses photos", async () => {
    const result = await ImportsServicesImpl.property(
      dto({}, { mediaIds: ["media-1", "media-2"] })
    )

    expect(write.createProperty).toHaveBeenCalledWith({
      name: "Appart Franklin Vide",
      tagline: "Appartement · Appart Franklin Vide",
      description: doc,
      categoryId: "category-id",
      typeId: null,
      isFurnished: false,
      chestType: "onRequest",
      chestCapacity: 0,
      address: null,
      mapView: null,
      commercialMode: "both",
      rentalPrice: 60,
      salePrice: 25000,
      isOnline: true,
      isAvailable: true,
      createdAt: new Date(createdAt),
      updatedAt: new Date(createdAt),
    })
    expect(photosService.attach).toHaveBeenCalledWith("property-id", {
      mediaIds: ["media-1", "media-2"],
    })
    expect(result).toMatchObject({
      status: "created",
      action: "create",
      propertyId: "property-id",
    })
  })

  test("un type de bien nommé est résolu", async () => {
    await ImportsServicesImpl.property(
      dto({ typeName: "prestige" }, { mediaIds: ["a", "b"] })
    )
    expect(write.createProperty).toHaveBeenCalledWith(
      expect.objectContaining({ typeId: "type-id" })
    )
  })

  test("des photos qui ne se posent pas : le bien écrit n'est pas gardé", async () => {
    photosService.attach.mockRejectedValue(
      new BadRequest("Fichier introuvable.")
    )

    await expect(
      ImportsServicesImpl.property(dto({}, { mediaIds: ["a", "b"] }))
    ).rejects.toThrow("Fichier introuvable.")

    expect(write.removeProperty).toHaveBeenCalledWith("property-id")
  })

  test("l'essai à blanc ne crée rien", async () => {
    const result = await ImportsServicesImpl.property(dto({}, { dryRun: true }))

    expect(result).toMatchObject({ status: "ready", action: "create" })
    expect(write.createProperty).not.toHaveBeenCalled()
  })
})

describe("un bien qui existe déjà (retrouvé par son nom)", () => {
  beforeEach(() => {
    read.findPropertiesByName.mockResolvedValue([existing])
  })

  test("identique à l'export : rien n'est écrit, même si l'ordre des clés du document change", async () => {
    const reordered = {
      content: [
        {
          content: [{ text: "Un appartement.", type: "text" }],
          type: "paragraph",
        },
      ],
      type: "doc" as const,
    }

    const result = await ImportsServicesImpl.property(
      dto({ description: reordered })
    )

    expect(result).toMatchObject({
      status: "unchanged",
      action: "none",
      propertyId: "property-id",
      changes: [],
      photosChanged: false,
    })
    expect(write.updateProperty).not.toHaveBeenCalled()
    expect(photosService.replace).not.toHaveBeenCalled()
    expect(write.createProperty).not.toHaveBeenCalled()
  })

  test("ne touche ni à `isOnline` ni à `isAvailable` ni aux dates : ce sont des états de gestion", async () => {
    const result = await ImportsServicesImpl.property(
      dto({
        isOnline: false,
        isAvailable: false,
        createdAt: "2020-01-01T00:00:00.000Z",
        updatedAt: "2020-01-01T00:00:00.000Z",
      })
    )

    expect(result.status).toBe("unchanged")
    expect(write.updateProperty).not.toHaveBeenCalled()
  })

  test("met à jour seulement les champs qui diffèrent", async () => {
    const result = await ImportsServicesImpl.property(
      dto({
        tagline: "Appartement meublé",
        rentalPrice: 80,
        isFurnished: true,
      })
    )

    expect(write.updateProperty).toHaveBeenCalledWith("property-id", {
      tagline: "Appartement meublé",
      isFurnished: true,
      rentalPrice: 80,
    })
    expect(result).toMatchObject({
      status: "updated",
      action: "update",
      propertyId: "property-id",
      photosChanged: false,
    })
    expect([...result.changes].sort()).toEqual(
      ["isFurnished", "rentalPrice", "tagline"].sort()
    )
    expect(photosService.replace).not.toHaveBeenCalled()
  })

  test("met à jour la description et la catégorie", async () => {
    const other = { type: "doc" as const, content: [{ type: "paragraph" }] }

    await ImportsServicesImpl.property(
      dto({ description: other, categoryName: "Garage" })
    )

    expect(write.updateProperty).toHaveBeenCalledWith("property-id", {
      description: other,
      categoryId: "garage-id",
    })
  })

  test("un type ou une adresse absents de l'export n'effacent rien", async () => {
    read.findPropertiesByName.mockResolvedValue([
      { ...existing, typeId: "type-id", address: "Vinewood Blvd" },
    ])

    const result = await ImportsServicesImpl.property(
      dto({ typeName: null, address: null })
    )

    expect(result.status).toBe("unchanged")
    expect(write.updateProperty).not.toHaveBeenCalled()
  })

  test("une adresse donnée par l'export remplace l'ancienne", async () => {
    await ImportsServicesImpl.property(dto({ address: "Vinewood Blvd" }))
    expect(write.updateProperty).toHaveBeenCalledWith("property-id", {
      address: "Vinewood Blvd",
    })
  })

  test("des photos différentes : à envoyer d'abord, rien n'est écrit", async () => {
    read.findPropertyPhotos.mockResolvedValue([
      { originalName: "screenshot_2.jpeg", size: 1 },
    ])

    const result = await ImportsServicesImpl.property(dto())

    expect(result).toMatchObject({
      status: "photos-required",
      action: "update",
      photosChanged: true,
    })
    expect(photosService.replace).not.toHaveBeenCalled()
    expect(write.updateProperty).not.toHaveBeenCalled()
  })

  test("un nom d'origine avec des espaces au bord ou un dossier se compare comme l'envoi le garde", async () => {
    read.findPropertyPhotos.mockResolvedValue([
      { originalName: "  screenshot_2.jpeg ", size: 246948 },
      { originalName: "C:\\fakepath\\screenshot_1.jpeg", size: 299564 },
    ])

    expect((await ImportsServicesImpl.property(dto())).status).toBe("unchanged")
  })

  test("un autre ordre de photos est une différence (la première est la couverture)", async () => {
    read.findPropertyPhotos.mockResolvedValue([...storedPhotos].reverse())
    expect((await ImportsServicesImpl.property(dto())).status).toBe(
      "photos-required"
    )
  })

  test("avec ses nouveaux médias : remplace les photos puis met à jour les champs", async () => {
    read.findPropertyPhotos.mockResolvedValue([])

    const result = await ImportsServicesImpl.property(
      dto({ tagline: "Nouvelle accroche" }, { mediaIds: ["m1", "m2"] })
    )

    expect(photosService.replace).toHaveBeenCalledWith("property-id", {
      mediaIds: ["m1", "m2"],
    })
    expect(write.updateProperty).toHaveBeenCalledWith("property-id", {
      tagline: "Nouvelle accroche",
    })
    expect(result).toMatchObject({
      status: "updated",
      photosChanged: true,
      changes: ["tagline"],
    })
  })

  test("l'essai à blanc compare sans rien écrire", async () => {
    const result = await ImportsServicesImpl.property(
      dto({ tagline: "Nouvelle accroche" }, { dryRun: true })
    )

    expect(result).toMatchObject({
      status: "ready",
      action: "update",
      changes: ["tagline"],
    })
    expect(write.updateProperty).not.toHaveBeenCalled()
    expect(photosService.replace).not.toHaveBeenCalled()
  })

  test("deux biens au même nom : la date de création de la V1 désigne le bon", async () => {
    const other: PropertiesSqlInfer = {
      ...existing,
      id: "other-id",
      createdAt: new Date("2024-11-09T09:20:00.000Z"),
    }
    read.findPropertiesByName.mockResolvedValue([other, existing])

    const result = await ImportsServicesImpl.property(dto())

    expect(result.propertyId).toBe("property-id")
  })

  test("deux biens au même nom sans date qui corresponde : refus plutôt qu'un choix au hasard", async () => {
    read.findPropertiesByName.mockResolvedValue([
      { ...existing, id: "a", createdAt: new Date("2025-01-01T00:00:00.000Z") },
      { ...existing, id: "b", createdAt: new Date("2025-02-01T00:00:00.000Z") },
    ])

    await expect(ImportsServicesImpl.property(dto())).rejects.toThrow(
      /mise à jour ambiguë/
    )
    expect(write.updateProperty).not.toHaveBeenCalled()
  })
})

// Le journal d'audit : « Bien ajouté », de la session qui lance la reprise, à la date de création du bien (celle de la V1).
describe("journal d'audit du bien", () => {
  const journalWritten = () => write.upsertJournal.mock.calls[0]?.[0]

  test("un bien créé inscrit son ajout : la session en est l'auteur, la date de création du bien en est la date", async () => {
    const result = await ImportsServicesImpl.property(
      dto({}, { mediaIds: ["media-1", "media-2"] })
    )

    expect(result).toMatchObject({ status: "created", audit: "created" })
    expect(write.upsertJournal).toHaveBeenCalledTimes(1)
    expect(journalWritten()).toEqual({
      authorId: SESSION_EMPLOYEE,
      action: "property.created",
      resource: "property",
      category: "property",
      targetId: "property-id",
      targetLabel: "Appart Franklin Vide",
      searchText: "appart franklin vide",
      batchId: null,
      createdAt: new Date(createdAt),
      data: {
        v: 1,
        input: {
          name: "Appart Franklin Vide",
          categoryId: { id: "category-id", label: "Appartement" },
          tagline: "Appartement · Appart Franklin Vide",
          description: "Un appartement.",
          commercialMode: "both",
          rentalPrice: 60,
          salePrice: 25000,
          isFurnished: false,
          chestType: "onRequest",
          isOnline: true,
          isAvailable: true,
          photos: [
            { id: "media-1", name: "screenshot_2.jpeg" },
            { id: "media-2", name: "screenshot_1.jpeg" },
          ],
        },
      },
    })
  })

  test("l'adresse du bien est cherchable, son type est figé avec son nom", async () => {
    write.createProperty.mockResolvedValue({
      ...existing,
      typeId: "type-id",
      address: "Vinewood Blvd",
    })

    await ImportsServicesImpl.property(
      dto({ typeName: "Prestige" }, { mediaIds: ["a", "b"] })
    )

    expect(journalWritten()).toMatchObject({
      searchText: "appart franklin vide vinewood blvd",
      data: {
        input: {
          typeId: { id: "type-id", label: "Prestige" },
          address: "Vinewood Blvd",
        },
      },
    })
  })

  test("un compte sans fiche employé : la ligne n'a pas d'auteur", async () => {
    accounts.requirePermission.mockResolvedValue({ employeeId: null } as never)

    await ImportsServicesImpl.property(dto({}, { mediaIds: ["a", "b"] }))

    expect(journalWritten()).toMatchObject({ authorId: null })
  })

  test("sans médias, ou à blanc : rien n'est écrit, journal compris", async () => {
    expect(await ImportsServicesImpl.property(dto())).toMatchObject({
      status: "photos-required",
      audit: null,
    })
    expect(
      await ImportsServicesImpl.property(
        dto({}, { dryRun: true, mediaIds: ["a", "b"] })
      )
    ).toMatchObject({ status: "ready", audit: null })
    expect(write.upsertJournal).not.toHaveBeenCalled()
  })

  test("des photos qui ne se posent pas : le bien est retiré, aucune ligne du journal", async () => {
    photosService.attach.mockRejectedValue(
      new BadRequest("Fichier introuvable.")
    )

    await expect(
      ImportsServicesImpl.property(dto({}, { mediaIds: ["a", "b"] }))
    ).rejects.toThrow("Fichier introuvable.")

    expect(write.upsertJournal).not.toHaveBeenCalled()
  })

  test("un journal qui échoue lève, mais le bien reste : la relance le retrouve et pose sa ligne", async () => {
    write.upsertJournal.mockRejectedValue(new Error("base indisponible"))

    await expect(
      ImportsServicesImpl.property(dto({}, { mediaIds: ["a", "b"] }))
    ).rejects.toThrow("base indisponible")

    expect(write.removeProperty).not.toHaveBeenCalled()
  })

  describe("un bien déjà repris", () => {
    beforeEach(() => {
      read.findPropertiesByName.mockResolvedValue([existing])
    })

    test("à jour : il n'est pas réécrit, mais sa ligne du journal est posée (celles d'avant le journal manquent)", async () => {
      const result = await ImportsServicesImpl.property(dto())

      expect(result).toMatchObject({ status: "unchanged", audit: "created" })
      expect(write.updateProperty).not.toHaveBeenCalled()
      expect(photosService.uncheckedList).toHaveBeenCalledWith("property-id")
      expect(journalWritten()).toMatchObject({
        authorId: SESSION_EMPLOYEE,
        action: "property.created",
        targetId: "property-id",
        createdAt: new Date(createdAt),
        data: { input: { photos: [{ id: "media-1" }, { id: "media-2" }] } },
      })
    })

    test("sa ligne existante est mise à jour", async () => {
      write.upsertJournal.mockResolvedValue("updated")

      const result = await ImportsServicesImpl.property(dto())

      expect(result).toMatchObject({ status: "unchanged", audit: "updated" })
    })

    test("mis à jour : la ligne reprend le bien tel qu'il est maintenant", async () => {
      const result = await ImportsServicesImpl.property(
        dto({ tagline: "Appartement meublé", isFurnished: true })
      )

      expect(result).toMatchObject({ status: "updated", audit: "created" })
      expect(journalWritten()).toMatchObject({
        createdAt: new Date(createdAt),
        data: {
          input: { tagline: "Appartement meublé", isFurnished: true },
        },
      })
    })

    test("avec de nouvelles photos : la ligne porte la liste que le service des photos rend", async () => {
      read.findPropertyPhotos.mockResolvedValue([])
      photosService.replace.mockResolvedValue([
        { id: "m1", name: "a.jpg", position: 1 },
      ])

      await ImportsServicesImpl.property(dto({}, { mediaIds: ["m1", "m2"] }))

      expect(photosService.uncheckedList).not.toHaveBeenCalled()
      expect(journalWritten()).toMatchObject({
        data: { input: { photos: [{ id: "m1", name: "a.jpg" }] } },
      })
    })

    test("l'essai à blanc, ou des photos à envoyer : aucune écriture, journal compris", async () => {
      expect(
        await ImportsServicesImpl.property(dto({}, { dryRun: true }))
      ).toMatchObject({ status: "unchanged", audit: null })

      read.findPropertyPhotos.mockResolvedValue([])
      expect(await ImportsServicesImpl.property(dto())).toMatchObject({
        status: "photos-required",
        audit: null,
      })
      expect(write.upsertJournal).not.toHaveBeenCalled()
    })

    test("un bien du même nom créé dans l'application (autre date) n'est pas un bien repris : sa ligne et son auteur ne sont pas touchés", async () => {
      read.findPropertiesByName.mockResolvedValue([
        { ...existing, createdAt: new Date("2026-11-20T10:00:00.000Z") },
      ])

      const result = await ImportsServicesImpl.property(
        dto({ tagline: "Appartement meublé" })
      )

      expect(result).toMatchObject({ status: "updated", audit: null })
      expect(write.upsertJournal).not.toHaveBeenCalled()
    })
  })
})

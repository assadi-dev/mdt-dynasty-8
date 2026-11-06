// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { BadRequest } from "@/core/http/http-errors"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { PropertyCategoriesServicesImpl } from "@/features/property-categories/services"
import { PropertyPhotosServicesImpl } from "@/features/property-photos/services"
import { PropertyTypesServicesImpl } from "@/features/property-types/services"
import { ForbiddenError, ValidationError } from "@/lib/errors"

import { FeaturedPropertiesSchema } from "../dto/schema"
import type { FeaturedPropertyRow } from "../entities/repository"
import { FeaturedPropertiesReadRepositoriesImpl } from "../repositories/read"
import { FeaturedPropertiesWriteRepositoriesImpl } from "../repositories/write"
import { FeaturedPropertiesServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requirePermission: vi.fn() },
}))
vi.mock("@/features/property-photos/services", () => ({
  PropertyPhotosServicesImpl: { uncheckedCoverUrls: vi.fn() },
}))
vi.mock("@/features/property-categories/services", () => ({
  PropertyCategoriesServicesImpl: { visible: vi.fn() },
}))
vi.mock("@/features/property-types/services", () => ({
  PropertyTypesServicesImpl: { visible: vi.fn() },
}))
vi.mock("../repositories/read", () => ({
  FeaturedPropertiesReadRepositoriesImpl: {
    findPlaced: vi.fn(),
    findPlacedIds: vi.fn(),
    findOnlineProperties: vi.fn(),
    findCandidates: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  FeaturedPropertiesWriteRepositoriesImpl: { replace: vi.fn() },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const photos = vi.mocked(PropertyPhotosServicesImpl)
const categories = vi.mocked(PropertyCategoriesServicesImpl)
const types = vi.mocked(PropertyTypesServicesImpl)
const read = vi.mocked(FeaturedPropertiesReadRepositoriesImpl)
const write = vi.mocked(FeaturedPropertiesWriteRepositoriesImpl)

const property = (
  id: string,
  changes: Partial<FeaturedPropertyRow> = {}
): FeaturedPropertyRow => ({
  id,
  name: `Bien ${id}`,
  tagline: "Accroche.",
  address: "1 rue du Test, Secteur",
  isFurnished: true,
  chestType: "chest",
  chestCapacity: 350,
  isOnline: true,
  isAvailable: true,
  ...changes,
})

const coversOf = (...ids: string[]) =>
  Object.fromEntries(ids.map((id) => [id, `/api/v1/media?key=${id}`]))

beforeEach(() => {
  vi.resetAllMocks()
  accounts.requirePermission.mockResolvedValue({} as never)
  read.findPlaced.mockResolvedValue([])
  read.findPlacedIds.mockResolvedValue([])
  read.findOnlineProperties.mockResolvedValue([])
  read.findCandidates.mockImplementation(async (ids) =>
    ids.map((id) => ({ id, isOnline: true }))
  )
  photos.uncheckedCoverUrls.mockImplementation(async (ids) => coversOf(...ids))
  categories.visible.mockResolvedValue([])
  types.visible.mockResolvedValue([])
})

describe("collections (publique)", () => {
  test("ne demande ni session ni permission", async () => {
    await FeaturedPropertiesServicesImpl.collections()
    expect(accounts.requirePermission).not.toHaveBeenCalled()
  })

  test("le 2ᵉ devient le premier quand le 1ᵉʳ est hors ligne", async () => {
    read.findPlaced.mockResolvedValue([
      property("a", { isOnline: false }),
      property("b"),
      property("c"),
    ])

    const list = await FeaturedPropertiesServicesImpl.collections()

    expect(list.map(({ id }) => id)).toEqual(["b", "c"])
  })

  test("écarte un bien placé qui n'a plus de photo", async () => {
    read.findPlaced.mockResolvedValue([property("a"), property("b")])
    photos.uncheckedCoverUrls.mockResolvedValue(coversOf("b"))

    const list = await FeaturedPropertiesServicesImpl.collections()

    expect(list.map(({ id }) => id)).toEqual(["b"])
  })

  test("garde un bien indisponible, et ne laisse sortir que la projection publique", async () => {
    read.findPlaced.mockResolvedValue([
      property("a", { isAvailable: false, address: null }),
    ])

    const list = await FeaturedPropertiesServicesImpl.collections()

    expect(FeaturedPropertiesSchema.parse(list)).toEqual(list)
    expect(list).toEqual([
      {
        id: "a",
        name: "Bien a",
        tagline: "Accroche.",
        address: null,
        isFurnished: true,
        chestType: "chest",
        chestCapacity: 350,
        coverUrl: "/api/v1/media?key=a",
      },
    ])
  })
})

describe("manage", () => {
  test("exige manage-property-exceptions:read avant de lire", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("manage-property-exceptions:read")
    )

    await expect(
      FeaturedPropertiesServicesImpl.manage()
    ).rejects.toBeInstanceOf(ForbiddenError)
    expect(accounts.requirePermission).toHaveBeenCalledWith(
      "manage-property-exceptions:read"
    )
    expect(read.findPlaced).not.toHaveBeenCalled()
  })

  test("rend tout : bien hors ligne, indisponible et sans photo", async () => {
    read.findPlaced.mockResolvedValue([
      property("a", { isOnline: false, isAvailable: false }),
    ])
    photos.uncheckedCoverUrls.mockResolvedValue({})

    const [row] = await FeaturedPropertiesServicesImpl.manage()

    expect(row).toMatchObject({
      id: "a",
      isOnline: false,
      isAvailable: false,
      coverUrl: null,
    })
  })
})

describe("options", () => {
  test("exige manage-property-exceptions:read avant de lire", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("manage-property-exceptions:read")
    )

    await expect(
      FeaturedPropertiesServicesImpl.options()
    ).rejects.toBeInstanceOf(ForbiddenError)
    expect(read.findOnlineProperties).not.toHaveBeenCalled()
  })

  test("les filtres sont les catégories et les types visibles, et un bien sans photo reste listé", async () => {
    categories.visible.mockResolvedValue([{ id: "villas", name: "Villas" }])
    types.visible.mockResolvedValue([{ id: "maison", name: "Maison" }])
    read.findOnlineProperties.mockResolvedValue([
      {
        ...property("a"),
        typeId: "maison",
        categoryId: "villas",
      },
      {
        ...property("b"),
        typeId: null,
        categoryId: "villas",
      },
    ])
    photos.uncheckedCoverUrls.mockResolvedValue(coversOf("a"))

    const options = await FeaturedPropertiesServicesImpl.options()

    expect(options.categories).toEqual([{ id: "villas", name: "Villas" }])
    expect(options.types).toEqual([{ id: "maison", name: "Maison" }])
    expect(
      options.properties.map(({ id, typeId, coverUrl }) => ({
        id,
        typeId,
        coverUrl,
      }))
    ).toEqual([
      { id: "a", typeId: "maison", coverUrl: "/api/v1/media?key=a" },
      { id: "b", typeId: null, coverUrl: null },
    ])
  })
})

describe("publish", () => {
  test("refuse sans manage-property-exceptions:update, avant même de valider", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("manage-property-exceptions:update")
    )

    await expect(
      FeaturedPropertiesServicesImpl.publish({
        propertyIds: "invalide",
      } as never)
    ).rejects.toBeInstanceOf(ForbiddenError)
    expect(accounts.requirePermission).toHaveBeenCalledWith(
      "manage-property-exceptions:update"
    )
    expect(write.replace).not.toHaveBeenCalled()
  })

  test("refuse plus de cinq biens et les doublons sans écrire", async () => {
    await expect(
      FeaturedPropertiesServicesImpl.publish({
        propertyIds: ["a", "b", "c", "d", "e", "f"],
      })
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      FeaturedPropertiesServicesImpl.publish({ propertyIds: ["a", "a"] })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.replace).not.toHaveBeenCalled()
  })

  test("refuse un bien inconnu ou supprimé sans écrire", async () => {
    read.findCandidates.mockResolvedValue([{ id: "a", isOnline: true }])

    await expect(
      FeaturedPropertiesServicesImpl.publish({ propertyIds: ["a", "b"] })
    ).rejects.toEqual(new BadRequest("Un bien d'exception est introuvable."))
    expect(write.replace).not.toHaveBeenCalled()
  })

  test("refuse un nouveau bien hors ligne sans écrire", async () => {
    read.findCandidates.mockResolvedValue([{ id: "a", isOnline: false }])

    await expect(
      FeaturedPropertiesServicesImpl.publish({ propertyIds: ["a"] })
    ).rejects.toEqual(
      new BadRequest("Un bien hors ligne ne peut pas être ajouté.")
    )
    expect(write.replace).not.toHaveBeenCalled()
  })

  test("refuse un nouveau bien sans photo sans écrire", async () => {
    photos.uncheckedCoverUrls.mockResolvedValue({})

    await expect(
      FeaturedPropertiesServicesImpl.publish({ propertyIds: ["a"] })
    ).rejects.toEqual(
      new BadRequest("Un bien sans photo ne peut pas être ajouté.")
    )
    expect(write.replace).not.toHaveBeenCalled()
  })

  test("un bien déjà placé garde sa place, même hors ligne et sans photo", async () => {
    read.findPlacedIds.mockResolvedValue(["a"])
    read.findCandidates.mockResolvedValue([
      { id: "a", isOnline: false },
      { id: "b", isOnline: true },
    ])
    photos.uncheckedCoverUrls.mockResolvedValue(coversOf("b"))

    await FeaturedPropertiesServicesImpl.publish({ propertyIds: ["b", "a"] })

    expect(photos.uncheckedCoverUrls).toHaveBeenCalledWith(["b"])
    expect(write.replace).toHaveBeenCalledWith(["b", "a"])
  })

  test("écrit dans l'ordre reçu et relit la liste", async () => {
    read.findPlaced.mockResolvedValue([property("b"), property("a")])

    const list = await FeaturedPropertiesServicesImpl.publish({
      propertyIds: ["b", "a"],
    })

    expect(write.replace).toHaveBeenCalledWith(["b", "a"])
    expect(list.map(({ id }) => id)).toEqual(["b", "a"])
  })

  test("une liste vide vide la section", async () => {
    await FeaturedPropertiesServicesImpl.publish({ propertyIds: [] })
    expect(write.replace).toHaveBeenCalledWith([])
  })
})

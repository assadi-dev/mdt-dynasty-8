// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { BadRequest } from "@/core/http/http-errors"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { PropertyPhotosServicesImpl } from "@/features/property-photos/services"
import { ForbiddenError, ValidationError } from "@/lib/errors"

import { GALLERY_CATEGORIES_MAX } from "../dto/schema"
import type { GalleryPropertyRow } from "../entities/repository"
import { GalleryReadRepositoriesImpl } from "../repositories/read"
import { GalleryWriteRepositoriesImpl } from "../repositories/write"
import { GalleryServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requirePermission: vi.fn() },
}))
vi.mock("@/features/property-photos/services", () => ({
  PropertyPhotosServicesImpl: { uncheckedCoverUrls: vi.fn() },
}))
vi.mock("../repositories/read", () => ({
  GalleryReadRepositoriesImpl: {
    findCategories: vi.fn(),
    findProperties: vi.fn(),
    countAvailable: vi.fn(),
    findCategoryOptions: vi.fn(),
    findOnlineProperties: vi.fn(),
    findExistingCategoryIds: vi.fn(),
    findExistingPropertyIds: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  GalleryWriteRepositoriesImpl: { replace: vi.fn() },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const photos = vi.mocked(PropertyPhotosServicesImpl)
const read = vi.mocked(GalleryReadRepositoriesImpl)
const write = vi.mocked(GalleryWriteRepositoriesImpl)

const property = (
  id: string,
  categoryId = "villas",
  changes: Partial<GalleryPropertyRow> = {}
): GalleryPropertyRow => ({
  categoryId,
  id,
  name: `Bien ${id}`,
  isOnline: true,
  isAvailable: true,
  ...changes,
})

beforeEach(() => {
  vi.resetAllMocks()
  accounts.requirePermission.mockResolvedValue({} as never)
  read.findCategories.mockResolvedValue([])
  read.findProperties.mockResolvedValue([])
  read.countAvailable.mockResolvedValue([])
  read.findCategoryOptions.mockResolvedValue([])
  read.findOnlineProperties.mockResolvedValue([])
  read.findExistingCategoryIds.mockImplementation(async (ids) => ids)
  read.findExistingPropertyIds.mockImplementation(async (ids) => ids)
  photos.uncheckedCoverUrls.mockResolvedValue({})
})

describe("collections (publique)", () => {
  test("ne demande ni session ni permission", async () => {
    await GalleryServicesImpl.collections()
    expect(accounts.requirePermission).not.toHaveBeenCalled()
  })

  test("ne lit que les catégories visibles, dans l'ordre", async () => {
    read.findCategories.mockResolvedValue([
      { id: "villas", name: "Villas", isVisible: true },
      { id: "masquee", name: "Masquée", isVisible: false },
      { id: "lofts", name: "Lofts", isVisible: true },
    ])
    read.findProperties.mockResolvedValue([
      property("b", "lofts"),
      property("a", "villas"),
    ])

    const gallery = await GalleryServicesImpl.collections()

    expect(read.findProperties).toHaveBeenCalledWith(["villas", "lofts"])
    expect(gallery.map(({ id }) => id)).toEqual(["villas", "lofts"])
  })

  test("un bien hors ligne cède sa place, et seuls les 4 premiers sont montrés", async () => {
    read.findCategories.mockResolvedValue([
      { id: "villas", name: "Villas", isVisible: true },
    ])
    read.findProperties.mockResolvedValue([
      property("1"),
      property("hors-ligne", "villas", { isOnline: false }),
      property("2"),
      property("3"),
      property("4"),
      property("5"),
    ])

    const [category] = await GalleryServicesImpl.collections()

    expect(category.properties.map(({ id }) => id)).toEqual([
      "1",
      "2",
      "3",
      "4",
    ])
    expect(photos.uncheckedCoverUrls).toHaveBeenCalledWith(["1", "2", "3", "4"])
  })

  test("écarte une catégorie sans bien en ligne", async () => {
    read.findCategories.mockResolvedValue([
      { id: "vide", name: "Vide", isVisible: true },
      { id: "hors-ligne", name: "Hors ligne", isVisible: true },
    ])
    read.findProperties.mockResolvedValue([
      property("a", "hors-ligne", { isOnline: false }),
    ])

    expect(await GalleryServicesImpl.collections()).toEqual([])
  })

  test("rend une projection publique : statut, couverture et nombre de biens disponibles", async () => {
    read.findCategories.mockResolvedValue([
      { id: "villas", name: "Villas", isVisible: true },
      { id: "lofts", name: "Lofts", isVisible: true },
    ])
    read.findProperties.mockResolvedValue([
      property("a"),
      property("b", "villas", { isAvailable: false }),
      property("c", "lofts", { isAvailable: false }),
    ])
    photos.uncheckedCoverUrls.mockResolvedValue({ a: "/api/v1/media?key=a" })
    read.countAvailable.mockResolvedValue([{ categoryId: "villas", count: 24 }])

    expect(await GalleryServicesImpl.collections()).toEqual([
      {
        id: "villas",
        name: "Villas",
        availableCount: 24,
        properties: [
          {
            id: "a",
            name: "Bien a",
            status: "available",
            coverUrl: "/api/v1/media?key=a",
          },
          { id: "b", name: "Bien b", status: "unavailable", coverUrl: null },
        ],
      },
      {
        id: "lofts",
        name: "Lofts",
        availableCount: 0,
        properties: [
          { id: "c", name: "Bien c", status: "unavailable", coverUrl: null },
        ],
      },
    ])
  })
})

describe("manage", () => {
  test("exige manage-catalog:read avant de lire", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("manage-catalog:read")
    )

    await expect(GalleryServicesImpl.manage()).rejects.toBeInstanceOf(
      ForbiddenError
    )
    expect(accounts.requirePermission).toHaveBeenCalledWith(
      "manage-catalog:read"
    )
    expect(read.findCategories).not.toHaveBeenCalled()
  })

  test("rend tout : catégorie masquée, vide, et bien hors ligne", async () => {
    read.findCategories.mockResolvedValue([
      { id: "masquee", name: "Masquée", isVisible: false },
      { id: "vide", name: "Vide", isVisible: true },
    ])
    read.findProperties.mockResolvedValue([
      property("a", "masquee", { isOnline: false, isAvailable: false }),
    ])
    photos.uncheckedCoverUrls.mockResolvedValue({ a: "/api/v1/media?key=a" })

    expect(await GalleryServicesImpl.manage()).toEqual([
      {
        id: "masquee",
        name: "Masquée",
        isVisible: false,
        properties: [
          {
            id: "a",
            name: "Bien a",
            isOnline: false,
            isAvailable: false,
            coverUrl: "/api/v1/media?key=a",
          },
        ],
      },
      { id: "vide", name: "Vide", isVisible: true, properties: [] },
    ])
  })

  test("un bien présent dans deux catégories n'a qu'une demande de couverture", async () => {
    read.findCategories.mockResolvedValue([
      { id: "villas", name: "Villas", isVisible: true },
      { id: "lofts", name: "Lofts", isVisible: true },
    ])
    read.findProperties.mockResolvedValue([
      property("a", "villas"),
      property("a", "lofts"),
    ])

    const gallery = await GalleryServicesImpl.manage()

    expect(photos.uncheckedCoverUrls).toHaveBeenCalledWith(["a"])
    expect(gallery.map(({ properties }) => properties.length)).toEqual([1, 1])
  })
})

describe("options", () => {
  test("exige manage-catalog:read avant de lire", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("manage-catalog:read")
    )

    await expect(GalleryServicesImpl.options()).rejects.toBeInstanceOf(
      ForbiddenError
    )
    expect(accounts.requirePermission).toHaveBeenCalledWith(
      "manage-catalog:read"
    )
    expect(read.findCategoryOptions).not.toHaveBeenCalled()
  })

  test("rend les catégories et les biens en ligne avec leur couverture", async () => {
    read.findCategoryOptions.mockResolvedValue([
      { id: "villas", name: "Villas" },
    ])
    read.findOnlineProperties.mockResolvedValue([
      { id: "a", name: "Bien a", categoryId: "villas", isAvailable: true },
      { id: "b", name: "Bien b", categoryId: "villas", isAvailable: false },
    ])
    photos.uncheckedCoverUrls.mockResolvedValue({ a: "/api/v1/media?key=a" })

    expect(await GalleryServicesImpl.options()).toEqual({
      categories: [{ id: "villas", name: "Villas" }],
      properties: [
        {
          id: "a",
          name: "Bien a",
          categoryId: "villas",
          isAvailable: true,
          coverUrl: "/api/v1/media?key=a",
        },
        {
          id: "b",
          name: "Bien b",
          categoryId: "villas",
          isAvailable: false,
          coverUrl: null,
        },
      ],
    })
    expect(photos.uncheckedCoverUrls).toHaveBeenCalledWith(["a", "b"])
  })
})

describe("publish", () => {
  const dto = {
    categories: [
      { categoryId: "villas", propertyIds: ["a", "b"] },
      { categoryId: "lofts", isVisible: false, propertyIds: ["a"] },
    ],
  }

  test("refuse sans manage-catalog:update, avant même de valider", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("manage-catalog:read")
    )

    await expect(
      GalleryServicesImpl.publish({ categories: "invalide" } as never)
    ).rejects.toBeInstanceOf(ForbiddenError)
    expect(accounts.requirePermission).toHaveBeenCalledWith(
      "manage-catalog:update"
    )
    expect(write.replace).not.toHaveBeenCalled()
  })

  test("refuse une entrée invalide sans écrire", async () => {
    await expect(
      GalleryServicesImpl.publish({
        categories: Array.from(
          { length: GALLERY_CATEGORIES_MAX + 1 },
          (_, index) => ({
            categoryId: `cat-${index}`,
            propertyIds: [],
          })
        ),
      })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.replace).not.toHaveBeenCalled()
  })

  test("refuse une catégorie inconnue sans écrire", async () => {
    read.findExistingCategoryIds.mockResolvedValue(["villas"])

    await expect(GalleryServicesImpl.publish(dto)).rejects.toEqual(
      new BadRequest("Une catégorie de la galerie est introuvable.")
    )
    expect(write.replace).not.toHaveBeenCalled()
  })

  test("refuse un bien inconnu sans écrire", async () => {
    read.findExistingPropertyIds.mockResolvedValue(["a"])

    await expect(GalleryServicesImpl.publish(dto)).rejects.toEqual(
      new BadRequest("Un bien de la galerie est introuvable.")
    )
    expect(write.replace).not.toHaveBeenCalled()
  })

  test("vérifie une fois un bien placé dans deux catégories, écrit, et relit la galerie", async () => {
    read.findCategories.mockResolvedValue([
      { id: "villas", name: "Villas", isVisible: true },
    ])

    const gallery = await GalleryServicesImpl.publish(dto)

    expect(read.findExistingPropertyIds).toHaveBeenCalledWith(["a", "b"])
    expect(write.replace).toHaveBeenCalledWith([
      { categoryId: "villas", isVisible: true, propertyIds: ["a", "b"] },
      { categoryId: "lofts", isVisible: false, propertyIds: ["a"] },
    ])
    expect(gallery).toEqual([
      { id: "villas", name: "Villas", isVisible: true, properties: [] },
    ])
  })

  test("une liste vide vide la galerie", async () => {
    await GalleryServicesImpl.publish({ categories: [] })
    expect(write.replace).toHaveBeenCalledWith([])
  })
})

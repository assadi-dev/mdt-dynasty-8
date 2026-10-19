// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { BadRequest, Conflict, NotFound } from "@/core/http/http-errors"
import { AccountsServicesImpl } from "@/features/accounts/services"
import {
  ForbiddenError,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"

import { PROPERTY_PHOTOS_MAX } from "../dto/schema"
import type { PropertyPhotoRow, PropertyState } from "../entities/repository"
import { PropertyPhotosReadRepositoriesImpl } from "../repositories/read"
import { PropertyPhotosWriteRepositoriesImpl } from "../repositories/write"
import { PropertyPhotosServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requirePermission: vi.fn() },
}))
vi.mock("../repositories/read", () => ({
  PropertyPhotosReadRepositoriesImpl: {
    findProperty: vi.fn(),
    findActive: vi.fn(),
    findActiveMany: vi.fn(),
    findRemoved: vi.fn(),
    findExistingMediaIds: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  PropertyPhotosWriteRepositoriesImpl: {
    attach: vi.fn(),
    remove: vi.fn(),
    reorder: vi.fn(),
    setCover: vi.fn(),
    restore: vi.fn(),
    purgeBefore: vi.fn(),
  },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const read = vi.mocked(PropertyPhotosReadRepositoriesImpl)
const write = vi.mocked(PropertyPhotosWriteRepositoriesImpl)

const DAY_MS = 24 * 60 * 60 * 1000
const NOW = new Date("2026-10-19T12:00:00Z")

const property: PropertyState = {
  id: "property-id",
  isOnline: true,
  coverMediaId: "media-1",
}

// Trois photos, la couverture est la première.
const photo = (
  mediaId: string,
  position: number,
  isCover = false
): PropertyPhotoRow => ({
  propertyId: "property-id",
  mediaId,
  name: `${mediaId}.jpg`,
  position,
  isCover,
})
const rows = [
  photo("media-1", 1, true),
  photo("media-2", 2),
  photo("media-3", 3),
]

beforeEach(() => {
  vi.resetAllMocks()
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
  accounts.requirePermission.mockResolvedValue({} as never)
  read.findProperty.mockResolvedValue(property)
  read.findActive.mockResolvedValue(rows)
  read.findExistingMediaIds.mockImplementation(async (ids) => ids)
})

afterEach(() => {
  vi.useRealTimers()
})

// Chaque méthode refuse avant de lire, d'écrire ou même de valider l'entrée.
describe.each([
  [
    "list",
    "property:read",
    () => PropertyPhotosServicesImpl.list("property-id"),
  ],
  [
    "listMany",
    "property:read",
    () => PropertyPhotosServicesImpl.listMany(["property-id"]),
  ],
  [
    "attach",
    "property:update",
    () => PropertyPhotosServicesImpl.attach("property-id", { mediaIds: ["m"] }),
  ],
  [
    "remove",
    "property:update",
    () => PropertyPhotosServicesImpl.remove("property-id", "media-2"),
  ],
  [
    "reorder",
    "property:update",
    () =>
      PropertyPhotosServicesImpl.reorder("property-id", { ids: ["media-1"] }),
  ],
  [
    "setCover",
    "property:update",
    () => PropertyPhotosServicesImpl.setCover("property-id", "media-2"),
  ],
  [
    "restore",
    "property:update",
    () => PropertyPhotosServicesImpl.restore("property-id", "media-2"),
  ],
  [
    "purgeExpired",
    "property:delete",
    () => PropertyPhotosServicesImpl.purgeExpired(),
  ],
] as const)("%s : contrôle d'accès", (_name, permission, call) => {
  test(`exige ${permission}`, async () => {
    await call().catch(() => undefined)
    expect(accounts.requirePermission).toHaveBeenCalledWith(permission)
  })

  test("ForbiddenError sans la permission : ni lecture ni écriture", async () => {
    accounts.requirePermission.mockRejectedValue(new ForbiddenError(permission))
    await expect(call()).rejects.toBeInstanceOf(ForbiddenError)
    for (const method of [...Object.values(read), ...Object.values(write)]) {
      expect(method).not.toHaveBeenCalled()
    }
  })

  test("UnauthenticatedError sans session", async () => {
    accounts.requirePermission.mockRejectedValue(new UnauthenticatedError())
    await expect(call()).rejects.toBeInstanceOf(UnauthenticatedError)
  })
})

describe("list", () => {
  test("renvoie les photos : l'id d'une photo est celui de son média", async () => {
    expect(await PropertyPhotosServicesImpl.list("property-id")).toEqual([
      { id: "media-1", name: "media-1.jpg", position: 1, isCover: true },
      { id: "media-2", name: "media-2.jpg", position: 2, isCover: false },
      { id: "media-3", name: "media-3.jpg", position: 3, isCover: false },
    ])
  })

  test("NotFound si le bien n'existe pas ou est supprimé", async () => {
    read.findProperty.mockResolvedValue(null)
    await expect(
      PropertyPhotosServicesImpl.list("nope")
    ).rejects.toBeInstanceOf(NotFound)
    expect(read.findActive).not.toHaveBeenCalled()
  })

  test("ValidationError sur un identifiant vide : aucune lecture", async () => {
    await expect(PropertyPhotosServicesImpl.list(" ")).rejects.toBeInstanceOf(
      ValidationError
    )
    expect(read.findProperty).not.toHaveBeenCalled()
  })
})

describe("listMany", () => {
  test("groupe les photos par bien, chacun dans son ordre ; un bien sans photo n'y figure pas", async () => {
    read.findActiveMany.mockResolvedValue([
      photo("media-1", 1, true),
      photo("media-2", 2),
      { ...photo("media-9", 1, true), propertyId: "other-id" },
    ])

    const groups = await PropertyPhotosServicesImpl.listMany([
      "property-id",
      "other-id",
      "empty-id",
    ])

    expect(read.findActiveMany).toHaveBeenCalledWith([
      "property-id",
      "other-id",
      "empty-id",
    ])
    expect(Object.keys(groups)).toEqual(["property-id", "other-id"])
    expect(groups["property-id"].map((item) => item.id)).toEqual([
      "media-1",
      "media-2",
    ])
    expect(groups["other-id"]).toHaveLength(1)
  })
})

describe("attach", () => {
  test("ajoute les médias à la suite et renvoie la liste", async () => {
    read.findActive.mockResolvedValueOnce([rows[0]]).mockResolvedValueOnce(rows)

    const list = await PropertyPhotosServicesImpl.attach("property-id", {
      mediaIds: ["media-2", "media-3"],
    })

    expect(write.attach).toHaveBeenCalledWith({
      propertyId: "property-id",
      mediaIds: ["media-2", "media-3"],
      firstPosition: 2,
      // Le bien a déjà une couverture : elle ne bouge pas.
      coverMediaId: undefined,
    })
    expect(list).toHaveLength(3)
  })

  test("un bien sans couverture prend la première photo ajoutée", async () => {
    read.findProperty.mockResolvedValue({ ...property, coverMediaId: null })
    read.findActive.mockResolvedValue([])

    await PropertyPhotosServicesImpl.attach("property-id", {
      mediaIds: ["media-1", "media-2"],
    })

    expect(write.attach).toHaveBeenCalledWith(
      expect.objectContaining({ firstPosition: 1, coverMediaId: "media-1" })
    )
  })

  test("la couverture demandée l'emporte : une photo ajoutée, ou une photo déjà au bien", async () => {
    read.findActive.mockResolvedValue([rows[0]])

    await PropertyPhotosServicesImpl.attach("property-id", {
      mediaIds: ["media-2"],
      coverMediaId: "media-2",
    })
    expect(write.attach).toHaveBeenLastCalledWith(
      expect.objectContaining({ coverMediaId: "media-2" })
    )

    await PropertyPhotosServicesImpl.attach("property-id", {
      mediaIds: ["media-3"],
      coverMediaId: "media-1",
    })
    expect(write.attach).toHaveBeenLastCalledWith(
      expect.objectContaining({ coverMediaId: "media-1" })
    )
  })

  test("BadRequest si la couverture n'est pas une photo du bien : aucune écriture", async () => {
    read.findActive.mockResolvedValue([rows[0]])
    await expect(
      PropertyPhotosServicesImpl.attach("property-id", {
        mediaIds: ["media-2"],
        coverMediaId: "media-9",
      })
    ).rejects.toBeInstanceOf(BadRequest)
    expect(write.attach).not.toHaveBeenCalled()
  })

  test("Conflict si un média est déjà parmi les photos : aucune écriture", async () => {
    await expect(
      PropertyPhotosServicesImpl.attach("property-id", {
        mediaIds: ["media-2"],
      })
    ).rejects.toBeInstanceOf(Conflict)
    expect(write.attach).not.toHaveBeenCalled()
  })

  test("BadRequest si un média n'existe pas (ou plus) : aucune écriture", async () => {
    read.findActive.mockResolvedValue([])
    read.findExistingMediaIds.mockResolvedValue(["media-1"])
    await expect(
      PropertyPhotosServicesImpl.attach("property-id", {
        mediaIds: ["media-1", "media-9"],
      })
    ).rejects.toBeInstanceOf(BadRequest)
    expect(write.attach).not.toHaveBeenCalled()
  })

  test("BadRequest au-delà du plafond de photos par bien", async () => {
    read.findActive.mockResolvedValue(
      Array.from({ length: PROPERTY_PHOTOS_MAX }, (_, index) =>
        photo(`old-${index}`, index + 1)
      )
    )
    await expect(
      PropertyPhotosServicesImpl.attach("property-id", { mediaIds: ["new"] })
    ).rejects.toBeInstanceOf(BadRequest)
    expect(write.attach).not.toHaveBeenCalled()
  })

  test("un média répété dans la demande n'est ajouté qu'une fois", async () => {
    read.findActive.mockResolvedValue([])
    await PropertyPhotosServicesImpl.attach("property-id", {
      mediaIds: ["media-1", "media-1", "media-2"],
    })
    expect(write.attach).toHaveBeenCalledWith(
      expect.objectContaining({ mediaIds: ["media-1", "media-2"] })
    )
  })

  test("NotFound si le bien n'existe pas : aucune écriture", async () => {
    read.findProperty.mockResolvedValue(null)
    await expect(
      PropertyPhotosServicesImpl.attach("nope", { mediaIds: ["media-1"] })
    ).rejects.toBeInstanceOf(NotFound)
    expect(write.attach).not.toHaveBeenCalled()
  })

  test("ValidationError sur une liste vide ou un identifiant vide : ni lecture ni écriture", async () => {
    await expect(
      PropertyPhotosServicesImpl.attach("property-id", { mediaIds: [] })
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      PropertyPhotosServicesImpl.attach(" ", { mediaIds: ["media-1"] })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findProperty).not.toHaveBeenCalled()
    expect(write.attach).not.toHaveBeenCalled()
  })
})

describe("remove", () => {
  test("retire une photo qui n'est pas la couverture : la couverture ne bouge pas", async () => {
    write.remove.mockResolvedValue(true)

    await PropertyPhotosServicesImpl.remove("property-id", "media-2")

    expect(write.remove).toHaveBeenCalledWith({
      propertyId: "property-id",
      mediaId: "media-2",
      coverMediaId: undefined,
    })
  })

  test("retirer la couverture la donne à la photo qui suit par rang", async () => {
    await PropertyPhotosServicesImpl.remove("property-id", "media-1")

    expect(write.remove).toHaveBeenCalledWith({
      propertyId: "property-id",
      mediaId: "media-1",
      coverMediaId: "media-2",
    })
  })

  test("retirer la couverture quand c'est la dernière photo en rang : la précédente la devient", async () => {
    read.findProperty.mockResolvedValue({
      ...property,
      coverMediaId: "media-3",
    })

    await PropertyPhotosServicesImpl.remove("property-id", "media-3")

    expect(write.remove).toHaveBeenCalledWith(
      expect.objectContaining({ mediaId: "media-3", coverMediaId: "media-2" })
    )
  })

  test("retirer la couverture du milieu : la suivante, pas la première", async () => {
    read.findProperty.mockResolvedValue({
      ...property,
      coverMediaId: "media-2",
    })

    await PropertyPhotosServicesImpl.remove("property-id", "media-2")

    expect(write.remove).toHaveBeenCalledWith(
      expect.objectContaining({ coverMediaId: "media-3" })
    )
  })

  test("Conflict : un bien en ligne garde au moins une photo", async () => {
    read.findActive.mockResolvedValue([rows[0]])
    await expect(
      PropertyPhotosServicesImpl.remove("property-id", "media-1")
    ).rejects.toBeInstanceOf(Conflict)
    expect(write.remove).not.toHaveBeenCalled()
  })

  test("la dernière photo d'un bien hors ligne peut partir : plus de couverture", async () => {
    read.findProperty.mockResolvedValue({ ...property, isOnline: false })
    read.findActive.mockResolvedValue([rows[0]])

    await PropertyPhotosServicesImpl.remove("property-id", "media-1")

    expect(write.remove).toHaveBeenCalledWith({
      propertyId: "property-id",
      mediaId: "media-1",
      coverMediaId: null,
    })
  })

  test("NotFound si ce média n'est pas une photo du bien", async () => {
    await expect(
      PropertyPhotosServicesImpl.remove("property-id", "media-9")
    ).rejects.toBeInstanceOf(NotFound)
    expect(write.remove).not.toHaveBeenCalled()
  })

  test("NotFound si le bien n'existe pas", async () => {
    read.findProperty.mockResolvedValue(null)
    await expect(
      PropertyPhotosServicesImpl.remove("nope", "media-1")
    ).rejects.toBeInstanceOf(NotFound)
  })
})

describe("reorder", () => {
  test("pose l'ordre et renvoie la liste", async () => {
    await PropertyPhotosServicesImpl.reorder("property-id", {
      ids: ["media-3", "media-1", "media-2"],
    })
    expect(write.reorder).toHaveBeenCalledWith("property-id", [
      "media-3",
      "media-1",
      "media-2",
    ])
  })

  test("BadRequest si l'ordre oublie une photo, en ajoute une ou en répète une : aucune écriture", async () => {
    for (const ids of [
      ["media-1", "media-2"],
      ["media-1", "media-2", "media-3", "media-4"],
      ["media-1", "media-2", "media-9"],
      ["media-1", "media-1", "media-2"],
    ]) {
      await expect(
        PropertyPhotosServicesImpl.reorder("property-id", { ids })
      ).rejects.toBeInstanceOf(BadRequest)
    }
    expect(write.reorder).not.toHaveBeenCalled()
  })

  test("ValidationError sur une liste vide : aucune lecture", async () => {
    await expect(
      PropertyPhotosServicesImpl.reorder("property-id", { ids: [] })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findProperty).not.toHaveBeenCalled()
  })
})

describe("setCover", () => {
  test("choisit la couverture parmi les photos du bien", async () => {
    await PropertyPhotosServicesImpl.setCover("property-id", "media-3")
    expect(write.setCover).toHaveBeenCalledWith("property-id", "media-3")
  })

  test("NotFound si ce média n'est pas une photo du bien : la couverture ne bouge pas", async () => {
    await expect(
      PropertyPhotosServicesImpl.setCover("property-id", "media-9")
    ).rejects.toBeInstanceOf(NotFound)
    expect(write.setCover).not.toHaveBeenCalled()
  })

  test("NotFound si le bien n'existe pas", async () => {
    read.findProperty.mockResolvedValue(null)
    await expect(
      PropertyPhotosServicesImpl.setCover("nope", "media-1")
    ).rejects.toBeInstanceOf(NotFound)
  })
})

describe("restore", () => {
  const removed = (daysAgo: number) => ({
    id: "link-2",
    mediaId: "media-9",
    deletedAt: new Date(NOW.getTime() - daysAgo * DAY_MS),
  })

  test("remet la photo retirée depuis moins de 30 jours, en dernière position", async () => {
    read.findRemoved.mockResolvedValue(removed(29))

    await PropertyPhotosServicesImpl.restore("property-id", "media-9")

    expect(read.findRemoved).toHaveBeenCalledWith("property-id", "media-9")
    expect(write.restore).toHaveBeenCalledWith({
      propertyId: "property-id",
      photoId: "link-2",
      position: 4,
      // Le bien a sa couverture : elle ne bouge pas.
      coverMediaId: undefined,
    })
  })

  test("un bien sans couverture reprend la photo restaurée", async () => {
    read.findProperty.mockResolvedValue({ ...property, coverMediaId: null })
    read.findActive.mockResolvedValue([])
    read.findRemoved.mockResolvedValue(removed(1))

    await PropertyPhotosServicesImpl.restore("property-id", "media-9")

    expect(write.restore).toHaveBeenCalledWith(
      expect.objectContaining({ position: 1, coverMediaId: "media-9" })
    )
  })

  test("NotFound au-delà de 30 jours : la photo est perdue", async () => {
    read.findRemoved.mockResolvedValue(removed(31))
    await expect(
      PropertyPhotosServicesImpl.restore("property-id", "media-9")
    ).rejects.toBeInstanceOf(NotFound)
    expect(write.restore).not.toHaveBeenCalled()
  })

  test("NotFound si cette photo n'a jamais été retirée", async () => {
    read.findRemoved.mockResolvedValue(null)
    await expect(
      PropertyPhotosServicesImpl.restore("property-id", "media-9")
    ).rejects.toBeInstanceOf(NotFound)
  })

  test("Conflict si ce média est revenu entre-temps parmi les photos", async () => {
    read.findRemoved.mockResolvedValue({ ...removed(2), mediaId: "media-2" })
    await expect(
      PropertyPhotosServicesImpl.restore("property-id", "media-2")
    ).rejects.toBeInstanceOf(Conflict)
    expect(write.restore).not.toHaveBeenCalled()
  })

  test("BadRequest si le bien a déjà le maximum de photos", async () => {
    read.findRemoved.mockResolvedValue(removed(2))
    read.findActive.mockResolvedValue(
      Array.from({ length: PROPERTY_PHOTOS_MAX }, (_, index) =>
        photo(`old-${index}`, index + 1)
      )
    )
    await expect(
      PropertyPhotosServicesImpl.restore("property-id", "media-9")
    ).rejects.toBeInstanceOf(BadRequest)
  })

  test("NotFound si le fichier a disparu entre-temps : on ne remet pas une photo sans média", async () => {
    read.findRemoved.mockResolvedValue(removed(2))
    read.findExistingMediaIds.mockResolvedValue([])
    await expect(
      PropertyPhotosServicesImpl.restore("property-id", "media-9")
    ).rejects.toBeInstanceOf(NotFound)
    expect(write.restore).not.toHaveBeenCalled()
  })
})

describe("purgeExpired", () => {
  test("supprime pour de bon les photos retirées avant 30 jours et renvoie leurs médias", async () => {
    write.purgeBefore.mockResolvedValue(["media-7", "media-8"])

    expect(await PropertyPhotosServicesImpl.purgeExpired()).toEqual([
      "media-7",
      "media-8",
    ])
    expect(write.purgeBefore).toHaveBeenCalledWith(
      new Date(NOW.getTime() - 30 * DAY_MS)
    )
  })

  test("rien à purger : liste vide", async () => {
    write.purgeBefore.mockResolvedValue([])
    expect(await PropertyPhotosServicesImpl.purgeExpired()).toEqual([])
  })
})

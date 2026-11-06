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
    findCovers: vi.fn(),
    findRemoved: vi.fn(),
    findExistingMediaIds: vi.fn(),
    isPublished: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  PropertyPhotosWriteRepositoriesImpl: {
    attach: vi.fn(),
    remove: vi.fn(),
    replace: vi.fn(),
    reorder: vi.fn(),
    restore: vi.fn(),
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
}

// Trois photos, la couverture est la première.
const photo = (mediaId: string, position: number): PropertyPhotoRow => ({
  propertyId: "property-id",
  mediaId,
  name: `${mediaId}.jpg`,
  key: `photos/properties/${mediaId}.jpg`,
  position,
})

// L'adresse qu'on attend d'une photo : la route des médias, avec la clé du fichier.
const mediaUrl = (mediaId: string) =>
  `/api/v1/media?key=photos%2Fproperties%2F${mediaId}.jpg`
const rows = [photo("media-1", 1), photo("media-2", 2), photo("media-3", 3)]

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
    "coverUrls",
    "property:read",
    () => PropertyPhotosServicesImpl.coverUrls(["property-id"]),
  ],
  [
    "attach",
    "property:update",
    () => PropertyPhotosServicesImpl.attach("property-id", { mediaIds: ["m"] }),
  ],
  [
    "replace",
    "property:update",
    () =>
      PropertyPhotosServicesImpl.replace("property-id", { mediaIds: ["m"] }),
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
  test("renvoie les photos, avec leur adresse `/api/v1/media` : l'id d'une photo est celui de son média", async () => {
    expect(await PropertyPhotosServicesImpl.list("property-id")).toEqual([
      {
        id: "media-1",
        name: "media-1.jpg",
        position: 1,
        url: mediaUrl("media-1"),
      },
      {
        id: "media-2",
        name: "media-2.jpg",
        position: 2,
        url: mediaUrl("media-2"),
      },
      {
        id: "media-3",
        name: "media-3.jpg",
        position: 3,
        url: mediaUrl("media-3"),
      },
    ])
  })

  test("l'adresse d'une photo est celle de la route des médias, avec la clé du fichier encodée", async () => {
    const photos = await PropertyPhotosServicesImpl.list("property-id")

    expect(photos.map((item) => item.url)).toEqual([
      "/api/v1/media?key=photos%2Fproperties%2Fmedia-1.jpg",
      "/api/v1/media?key=photos%2Fproperties%2Fmedia-2.jpg",
      "/api/v1/media?key=photos%2Fproperties%2Fmedia-3.jpg",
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
      photo("media-1", 1),
      photo("media-2", 2),
      { ...photo("media-9", 1), propertyId: "other-id" },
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

  test("chaque photo d'une page de biens porte son adresse : la vignette de la liste a son image", async () => {
    read.findActiveMany.mockResolvedValue([
      photo("media-1", 1),
      { ...photo("media-9", 1), propertyId: "other-id" },
    ])
    const groups = await PropertyPhotosServicesImpl.listMany([
      "property-id",
      "other-id",
    ])

    expect(groups["property-id"][0].url).toBe(mediaUrl("media-1"))
    expect(groups["other-id"][0].url).toBe(mediaUrl("media-9"))
  })
})

describe("uncheckedCoverUrls", () => {
  test("rend les adresses sans demander de permission", async () => {
    read.findCovers.mockResolvedValue([
      {
        propertyId: "property-id",
        mediaId: "media-1",
        name: "photo.jpg",
        key: "photos/properties/1.jpg",
        position: 1,
      },
    ])

    expect(
      await PropertyPhotosServicesImpl.uncheckedCoverUrls(["property-id"])
    ).toEqual({
      "property-id": "/api/v1/media?key=photos%2Fproperties%2F1.jpg",
    })
    expect(accounts.requirePermission).not.toHaveBeenCalled()
  })
})

describe("uncheckedList", () => {
  test("rend les photos actives du bien, dans l'ordre, sans permission ni vérification du bien", async () => {
    read.findActive.mockResolvedValue([
      {
        propertyId: "property-id",
        mediaId: "media-1",
        name: "facade.jpg",
        key: "photos/properties/1.jpg",
        position: 1,
      },
      {
        propertyId: "property-id",
        mediaId: "media-2",
        name: "salon.jpg",
        key: "photos/properties/2.jpg",
        position: 2,
      },
    ])

    expect(
      await PropertyPhotosServicesImpl.uncheckedList("property-id")
    ).toEqual([
      {
        id: "media-1",
        name: "facade.jpg",
        position: 1,
        url: "/api/v1/media?key=photos%2Fproperties%2F1.jpg",
      },
      {
        id: "media-2",
        name: "salon.jpg",
        position: 2,
        url: "/api/v1/media?key=photos%2Fproperties%2F2.jpg",
      },
    ])
    expect(read.findActive).toHaveBeenCalledWith("property-id")
    expect(accounts.requirePermission).not.toHaveBeenCalled()
    expect(read.findProperty).not.toHaveBeenCalled()
  })
})

describe("coverUrls", () => {
  test("l'adresse de la couverture de chaque bien, par id de bien ; un bien sans photo n'y figure pas", async () => {
    read.findCovers.mockResolvedValue([
      photo("media-1", 1),
      { ...photo("media-9", 1), propertyId: "other-id" },
    ])

    const covers = await PropertyPhotosServicesImpl.coverUrls([
      "property-id",
      "other-id",
      "empty-id",
    ])

    expect(read.findCovers).toHaveBeenCalledWith([
      "property-id",
      "other-id",
      "empty-id",
    ])
    expect(covers).toEqual({
      "property-id": mediaUrl("media-1"),
      "other-id": mediaUrl("media-9"),
    })
  })

  test("aucun bien : une réponse vide", async () => {
    read.findCovers.mockResolvedValue([])

    expect(await PropertyPhotosServicesImpl.coverUrls([])).toEqual({})
  })
})

describe("isPublic", () => {
  test("vrai pour une photo active d'un bien en ligne, faux sinon : la réponse est celle du dépôt", async () => {
    read.isPublished.mockResolvedValueOnce(true).mockResolvedValueOnce(false)

    expect(await PropertyPhotosServicesImpl.isPublic("media-1")).toBe(true)
    expect(await PropertyPhotosServicesImpl.isPublic("media-2")).toBe(false)
    expect(read.isPublished).toHaveBeenNthCalledWith(1, "media-1")
    expect(read.isPublished).toHaveBeenNthCalledWith(2, "media-2")
  })

  test("public : ni session ni permission (le catalogue sans compte en dépend)", async () => {
    accounts.requirePermission.mockRejectedValue(new UnauthenticatedError())
    read.isPublished.mockResolvedValue(true)

    expect(await PropertyPhotosServicesImpl.isPublic("media-1")).toBe(true)
    expect(accounts.requirePermission).not.toHaveBeenCalled()
  })

  test("un identifiant vide est faux, sans lecture", async () => {
    expect(await PropertyPhotosServicesImpl.isPublic("  ")).toBe(false)
    expect(read.isPublished).not.toHaveBeenCalled()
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
    })
    expect(list).toHaveLength(3)
  })

  test("sur un bien sans photo, la première ajoutée prend le rang 1 : c'est la couverture", async () => {
    read.findActive.mockResolvedValue([])

    await PropertyPhotosServicesImpl.attach("property-id", {
      mediaIds: ["media-1", "media-2"],
    })

    expect(write.attach).toHaveBeenCalledWith(
      expect.objectContaining({ firstPosition: 1 })
    )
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

describe("replace", () => {
  test("pose la liste entière, dans l'ordre, et renvoie les photos avec leur adresse", async () => {
    // Le bien a media-1, media-2, media-3 : on garde media-3 en tête, on retire media-1 et media-2, on ajoute media-9.
    const result = await PropertyPhotosServicesImpl.replace("property-id", {
      mediaIds: ["media-3", "media-9"],
    })

    expect(write.replace).toHaveBeenCalledWith({
      propertyId: "property-id",
      mediaIds: ["media-3", "media-9"],
    })
    expect(result.map((p) => p.url)).toEqual(
      rows.map((r) => mediaUrl(r.mediaId))
    )
  })

  test("ne vérifie que les médias qui ne sont pas déjà des photos du bien", async () => {
    await PropertyPhotosServicesImpl.replace("property-id", {
      mediaIds: ["media-2", "media-9", "media-1"],
    })
    expect(read.findExistingMediaIds).toHaveBeenCalledWith(["media-9"])
  })

  test("aucun nouveau média : rien à vérifier, la liste est quand même posée (réordonner, retirer)", async () => {
    await PropertyPhotosServicesImpl.replace("property-id", {
      mediaIds: ["media-3", "media-1"],
    })
    expect(read.findExistingMediaIds).not.toHaveBeenCalled()
    expect(write.replace).toHaveBeenCalledTimes(1)
  })

  test("BadRequest si un nouveau média n'existe pas (ou plus) : aucune écriture", async () => {
    read.findExistingMediaIds.mockResolvedValue([])
    await expect(
      PropertyPhotosServicesImpl.replace("property-id", {
        mediaIds: ["media-1", "media-9"],
      })
    ).rejects.toBeInstanceOf(BadRequest)
    expect(write.replace).not.toHaveBeenCalled()
  })

  test("NotFound si le bien n'existe pas : ni lecture des photos ni écriture", async () => {
    read.findProperty.mockResolvedValue(null)
    await expect(
      PropertyPhotosServicesImpl.replace("nope", { mediaIds: ["media-1"] })
    ).rejects.toBeInstanceOf(NotFound)
    expect(read.findActive).not.toHaveBeenCalled()
    expect(write.replace).not.toHaveBeenCalled()
  })

  test("un média répété ne compte qu'une fois, le premier rang gagne", async () => {
    await PropertyPhotosServicesImpl.replace("property-id", {
      mediaIds: ["media-2", "media-1", "media-2"],
    })
    expect(write.replace).toHaveBeenCalledWith({
      propertyId: "property-id",
      mediaIds: ["media-2", "media-1"],
    })
  })

  test("ValidationError : aucune photo, un identifiant vide, ou plus que le plafond. Ni lecture ni écriture", async () => {
    for (const mediaIds of [
      [],
      [" "],
      Array.from({ length: PROPERTY_PHOTOS_MAX + 1 }, (_, i) => `m-${i}`),
    ]) {
      await expect(
        PropertyPhotosServicesImpl.replace("property-id", { mediaIds })
      ).rejects.toBeInstanceOf(ValidationError)
    }
    await expect(
      PropertyPhotosServicesImpl.replace(" ", { mediaIds: ["media-1"] })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findProperty).not.toHaveBeenCalled()
    expect(write.replace).not.toHaveBeenCalled()
  })
})

describe("remove", () => {
  test("retire la photo : les suivantes remontent, la couverture est celle du nouveau rang 1", async () => {
    write.remove.mockResolvedValue(true)

    await PropertyPhotosServicesImpl.remove("property-id", "media-1")

    expect(write.remove).toHaveBeenCalledWith("property-id", "media-1")
  })

  test("Conflict : un bien en ligne garde au moins une photo", async () => {
    read.findActive.mockResolvedValue([rows[0]])
    await expect(
      PropertyPhotosServicesImpl.remove("property-id", "media-1")
    ).rejects.toBeInstanceOf(Conflict)
    expect(write.remove).not.toHaveBeenCalled()
  })

  test("la dernière photo d'un bien hors ligne peut partir", async () => {
    read.findProperty.mockResolvedValue({ ...property, isOnline: false })
    read.findActive.mockResolvedValue([rows[0]])

    await PropertyPhotosServicesImpl.remove("property-id", "media-1")

    expect(write.remove).toHaveBeenCalledWith("property-id", "media-1")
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
  test("passe la photo choisie en tête, les autres gardent leur ordre", async () => {
    await PropertyPhotosServicesImpl.setCover("property-id", "media-3")
    expect(write.reorder).toHaveBeenCalledWith("property-id", [
      "media-3",
      "media-1",
      "media-2",
    ])
  })

  test("la photo déjà en tête : l'ordre est réécrit à l'identique", async () => {
    await PropertyPhotosServicesImpl.setCover("property-id", "media-1")
    expect(write.reorder).toHaveBeenCalledWith("property-id", [
      "media-1",
      "media-2",
      "media-3",
    ])
  })

  test("NotFound si ce média n'est pas une photo du bien : l'ordre ne bouge pas", async () => {
    await expect(
      PropertyPhotosServicesImpl.setCover("property-id", "media-9")
    ).rejects.toBeInstanceOf(NotFound)
    expect(write.reorder).not.toHaveBeenCalled()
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
    })
  })

  test("sur un bien sans photo, la photo restaurée prend le rang 1 : c'est la couverture", async () => {
    read.findActive.mockResolvedValue([])
    read.findRemoved.mockResolvedValue(removed(1))

    await PropertyPhotosServicesImpl.restore("property-id", "media-9")

    expect(write.restore).toHaveBeenCalledWith(
      expect.objectContaining({ position: 1 })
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

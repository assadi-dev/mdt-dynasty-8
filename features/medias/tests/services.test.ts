// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import {
  BadGateway,
  Conflict,
  NotFound,
  RangeNotSatisfiable,
  ServiceUnavailable,
} from "@/core/http/http-errors"
import type { MediasSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { DecoratorsServicesImpl } from "@/features/decorators/services"
import { PropertyPhotosServicesImpl } from "@/features/property-photos/services"
import { StorageServicesImpl } from "@/features/storage/services"
import { UnauthenticatedError, ValidationError } from "@/lib/errors"

import { MediasReadRepositoriesImpl } from "../repositories/read"
import { MediasWriteRepositoriesImpl } from "../repositories/write"
import { MediasServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: {
    requireUser: vi.fn(),
    getCurrentUser: vi.fn(),
    requirePermission: vi.fn(),
  },
}))
vi.mock("@/features/property-photos/services", () => ({
  PropertyPhotosServicesImpl: { isPublic: vi.fn() },
}))
vi.mock("@/features/decorators/services", () => ({
  DecoratorsServicesImpl: { isPublicPhoto: vi.fn(), isPublicWork: vi.fn() },
}))
vi.mock("@/features/storage/services", () => ({
  StorageServicesImpl: {
    remove: vi.fn(),
    removeMany: vi.fn(),
    exists: vi.fn(),
    existsMany: vi.fn(),
    read: vi.fn(),
  },
}))
vi.mock("../repositories/read", () => ({
  MediasReadRepositoriesImpl: {
    findById: vi.fn(),
    findByKey: vi.fn(),
    findByKeys: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  MediasWriteRepositoriesImpl: {
    create: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
    deleteByKey: vi.fn(),
    deleteManyByKeys: vi.fn(),
  },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const propertyPhotos = vi.mocked(PropertyPhotosServicesImpl)
const decorators = vi.mocked(DecoratorsServicesImpl)
const storage = vi.mocked(StorageServicesImpl)
const read = vi.mocked(MediasReadRepositoriesImpl)
const write = vi.mocked(MediasWriteRepositoriesImpl)

const row: MediasSqlInfer = {
  id: "media-id",
  originalName: "Mon Salon.JPG",
  size: 19,
  mimetype: "image/jpeg",
  extension: "jpg",
  key: "photos/1760875200000.jpg",
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T09:00:00Z"),
  deletedAt: null,
}

// Le média tel que l'app le voit : sans `deletedAt`.
const media = {
  id: "media-id",
  originalName: "Mon Salon.JPG",
  size: 19,
  mimetype: "image/jpeg",
  extension: "jpg",
  key: "photos/1760875200000.jpg",
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
}

const createDto = {
  originalName: "Mon Salon.JPG",
  size: 19,
  mimetype: "image/jpeg",
  extension: "jpg",
  key: "photos/1760875200000.jpg",
}

beforeEach(() => {
  vi.resetAllMocks()
  accounts.requireUser.mockResolvedValue({} as never)
  accounts.getCurrentUser.mockResolvedValue({} as never)
})

// Chaque méthode exige une session avant de valider, de lire, d'écrire ou de toucher au stockage — sauf
// `getFileByKey`, qui sert les médias publics sans compte (plus bas).
describe.each([
  ["create", () => MediasServicesImpl.create(createDto)],
  ["getById", () => MediasServicesImpl.getById("media-id")],
  ["getByKey", () => MediasServicesImpl.getByKey("photos/a.jpg")],
  ["delete", () => MediasServicesImpl.delete("media-id")],
  ["deleteMany", () => MediasServicesImpl.deleteMany({ ids: ["media-id"] })],
  ["deleteByKey", () => MediasServicesImpl.deleteByKey("photos/a.jpg")],
  [
    "deleteManyByKeys",
    () => MediasServicesImpl.deleteManyByKeys({ keys: ["photos/a.jpg"] }),
  ],
  [
    "deleteWithFileByKey",
    () => MediasServicesImpl.deleteWithFileByKey("photos/a.jpg"),
  ],
  [
    "deleteManyWithFilesByKeys",
    () =>
      MediasServicesImpl.deleteManyWithFilesByKeys({ keys: ["photos/a.jpg"] }),
  ],
] as const)("%s : contrôle d'accès", (_name, call) => {
  test("UnauthenticatedError sans session : ni lecture, ni écriture, ni stockage", async () => {
    accounts.requireUser.mockRejectedValue(new UnauthenticatedError())
    await expect(call()).rejects.toBeInstanceOf(UnauthenticatedError)
    for (const method of [
      ...Object.values(read),
      ...Object.values(write),
      ...Object.values(storage),
    ]) {
      expect(method).not.toHaveBeenCalled()
    }
  })

  test("n'exige aucune permission : la feature appelante contrôle les droits", async () => {
    await call().catch(() => undefined)
    expect(accounts.requireUser).toHaveBeenCalledOnce()
    expect(accounts.requirePermission).not.toHaveBeenCalled()
  })
})

describe("create", () => {
  test("enregistre le fichier et renvoie le média", async () => {
    write.create.mockResolvedValue(row)
    expect(await MediasServicesImpl.create(createDto)).toEqual(media)
    expect(write.create).toHaveBeenCalledWith(createDto)
  })

  test("range le type et l'extension en minuscules, sans espaces autour du nom", async () => {
    write.create.mockResolvedValue(row)
    await MediasServicesImpl.create({
      ...createDto,
      originalName: "  Mon Salon.JPG ",
      mimetype: "IMAGE/JPEG",
      extension: "JPG",
    })
    expect(write.create).toHaveBeenCalledWith(createDto)
  })

  test("Conflict si la clé est déjà prise (même par un média supprimé)", async () => {
    write.create.mockResolvedValue(null)
    await expect(MediasServicesImpl.create(createDto)).rejects.toBeInstanceOf(
      Conflict
    )
  })

  test("ValidationError : aucune écriture", async () => {
    await expect(
      MediasServicesImpl.create({ ...createDto, size: 0 })
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      MediasServicesImpl.create({ ...createDto, key: "/photos/a.jpg" })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.create).not.toHaveBeenCalled()
  })
})

describe("getById", () => {
  test("renvoie le média", async () => {
    read.findById.mockResolvedValue(row)
    expect(await MediasServicesImpl.getById("media-id")).toEqual(media)
    expect(read.findById).toHaveBeenCalledWith("media-id")
  })

  test("NotFound si le média n'existe pas ou est supprimé", async () => {
    read.findById.mockResolvedValue(null)
    await expect(MediasServicesImpl.getById("nope")).rejects.toBeInstanceOf(
      NotFound
    )
  })

  test("ValidationError sur un identifiant vide : aucune lecture", async () => {
    await expect(MediasServicesImpl.getById(" ")).rejects.toBeInstanceOf(
      ValidationError
    )
    expect(read.findById).not.toHaveBeenCalled()
  })
})

describe("getByKey", () => {
  test("renvoie le média de cette clé", async () => {
    read.findByKey.mockResolvedValue(row)
    expect(await MediasServicesImpl.getByKey(row.key)).toEqual(media)
    expect(read.findByKey).toHaveBeenCalledWith(row.key)
  })

  test("NotFound si aucun média n'a cette clé, ou s'il est supprimé", async () => {
    read.findByKey.mockResolvedValue(null)
    await expect(
      MediasServicesImpl.getByKey("photos/nope.jpg")
    ).rejects.toBeInstanceOf(NotFound)
  })

  test("ValidationError sur une clé vide ou hors règle du stockage : aucune lecture", async () => {
    for (const key of ["", "photos/../a.jpg", "/photos/a.jpg"]) {
      await expect(MediasServicesImpl.getByKey(key)).rejects.toBeInstanceOf(
        ValidationError
      )
    }
    expect(read.findByKey).not.toHaveBeenCalled()
  })
})

describe("getFileByKey", () => {
  const file = {
    body: new ReadableStream<Uint8Array>(),
    size: 19,
    contentRange: null,
    etag: "9e1f",
  }

  test("retrouve le média, lit son fichier en flux et rend les deux", async () => {
    read.findByKey.mockResolvedValue(row)
    storage.read.mockResolvedValue(file)

    expect(await MediasServicesImpl.getFileByKey({ key: row.key })).toEqual({
      media,
      file,
    })
    expect(read.findByKey).toHaveBeenCalledWith(row.key)
    expect(storage.read).toHaveBeenCalledWith(
      { key: row.key, range: undefined },
      undefined
    )
  })

  test("transmet la plage demandée et le signal d'annulation au stockage", async () => {
    read.findByKey.mockResolvedValue(row)
    storage.read.mockResolvedValue({
      ...file,
      size: 1024,
      contentRange: "bytes 0-1023/5242880",
    })
    const signal = new AbortController().signal

    await MediasServicesImpl.getFileByKey(
      { key: row.key, range: "bytes=0-1023" },
      signal
    )

    expect(storage.read).toHaveBeenCalledWith(
      { key: row.key, range: "bytes=0-1023" },
      signal
    )
  })

  test("un `Range` illisible est ignoré : le fichier part entier, rien n'est refusé", async () => {
    read.findByKey.mockResolvedValue(row)
    storage.read.mockResolvedValue(file)

    for (const range of [
      "items=0-10",
      "bytes=0-1,5-9",
      "bytes=10-5",
      "bytes=",
      "n'importe quoi",
      "",
      null,
    ]) {
      storage.read.mockClear()
      await MediasServicesImpl.getFileByKey({ key: row.key, range })
      expect(storage.read).toHaveBeenCalledWith(
        { key: row.key, range: undefined },
        undefined
      )
    }
  })

  test("NotFound si aucun média n'a cette clé : le stockage n'est pas lu", async () => {
    read.findByKey.mockResolvedValue(null)
    await expect(
      MediasServicesImpl.getFileByKey({ key: "photos/nope.jpg" })
    ).rejects.toBeInstanceOf(NotFound)
    expect(storage.read).not.toHaveBeenCalled()
  })

  describe("sans compte : seuls les médias publics se lisent", () => {
    beforeEach(() => {
      accounts.getCurrentUser.mockResolvedValue(null)
    })

    test("une photo d'un bien en ligne se lit : le fichier est rendu, comme pour un employé", async () => {
      read.findByKey.mockResolvedValue(row)
      propertyPhotos.isPublic.mockResolvedValue(true)
      storage.read.mockResolvedValue(file)

      expect(await MediasServicesImpl.getFileByKey({ key: row.key })).toEqual({
        media,
        file,
      })
      expect(propertyPhotos.isPublic).toHaveBeenCalledWith("media-id")
      expect(storage.read).toHaveBeenCalledOnce()
    })

    test("la photo d'un décorateur se lit : la liste des décorateurs est publique", async () => {
      read.findByKey.mockResolvedValue(row)
      propertyPhotos.isPublic.mockResolvedValue(false)
      decorators.isPublicPhoto.mockResolvedValue(true)
      storage.read.mockResolvedValue(file)

      expect(await MediasServicesImpl.getFileByKey({ key: row.key })).toEqual({
        media,
        file,
      })
      expect(decorators.isPublicPhoto).toHaveBeenCalledWith("media-id")
    })

    test("la réalisation d'un décorateur se lit : la page publique la montre", async () => {
      read.findByKey.mockResolvedValue(row)
      propertyPhotos.isPublic.mockResolvedValue(false)
      decorators.isPublicPhoto.mockResolvedValue(false)
      decorators.isPublicWork.mockResolvedValue(true)
      storage.read.mockResolvedValue(file)

      expect(await MediasServicesImpl.getFileByKey({ key: row.key })).toEqual({
        media,
        file,
      })
      expect(decorators.isPublicWork).toHaveBeenCalledWith("media-id")
    })

    test("un fichier qui n'est pas public (photo d'employé, bien hors ligne, document) : UnauthenticatedError, le stockage n'est pas lu", async () => {
      read.findByKey.mockResolvedValue(row)
      propertyPhotos.isPublic.mockResolvedValue(false)
      decorators.isPublicPhoto.mockResolvedValue(false)
      decorators.isPublicWork.mockResolvedValue(false)

      await expect(
        MediasServicesImpl.getFileByKey({ key: row.key })
      ).rejects.toBeInstanceOf(UnauthenticatedError)
      expect(storage.read).not.toHaveBeenCalled()
    })

    test("une clé inconnue reçoit la même réponse (UnauthenticatedError, jamais NotFound) : rien n'indique quelles clés existent", async () => {
      read.findByKey.mockResolvedValue(null)

      await expect(
        MediasServicesImpl.getFileByKey({ key: "photos/nope.jpg" })
      ).rejects.toBeInstanceOf(UnauthenticatedError)
      expect(propertyPhotos.isPublic).not.toHaveBeenCalled()
      expect(storage.read).not.toHaveBeenCalled()
    })

    test("la plage demandée passe aussi : une photo publique se lit par morceaux", async () => {
      read.findByKey.mockResolvedValue(row)
      propertyPhotos.isPublic.mockResolvedValue(true)
      storage.read.mockResolvedValue(file)

      await MediasServicesImpl.getFileByKey({
        key: row.key,
        range: "bytes=0-9",
      })
      expect(storage.read).toHaveBeenCalledWith(
        { key: row.key, range: "bytes=0-9" },
        undefined
      )
    })

    test("une clé invalide est refusée avant toute lecture (ValidationError)", async () => {
      await expect(
        MediasServicesImpl.getFileByKey({ key: "photos/../a.jpg" })
      ).rejects.toBeInstanceOf(ValidationError)
      expect(read.findByKey).not.toHaveBeenCalled()
    })
  })

  test("avec une session : tout média se lit, sans demander s'il est public ni exiger une permission", async () => {
    read.findByKey.mockResolvedValue(row)
    storage.read.mockResolvedValue(file)

    await MediasServicesImpl.getFileByKey({ key: row.key })

    expect(propertyPhotos.isPublic).not.toHaveBeenCalled()
    expect(accounts.requirePermission).not.toHaveBeenCalled()
  })

  test("les erreurs du stockage remontent telles quelles (fichier absent, plage hors du fichier, panne)", async () => {
    read.findByKey.mockResolvedValue(row)
    for (const error of [
      new NotFound("Fichier introuvable."),
      new RangeNotSatisfiable("La plage demandée est hors du fichier."),
      new ServiceUnavailable("Le stockage est injoignable."),
    ]) {
      storage.read.mockRejectedValueOnce(error)
      await expect(
        MediasServicesImpl.getFileByKey({ key: row.key, range: "bytes=9-" })
      ).rejects.toBe(error)
    }
  })

  test("ValidationError sur une clé vide, absente ou hors règle du stockage : aucune lecture", async () => {
    for (const key of ["", "photos/../a.jpg", "/photos/a.jpg", undefined]) {
      await expect(
        MediasServicesImpl.getFileByKey({ key: key as string })
      ).rejects.toBeInstanceOf(ValidationError)
    }
    expect(read.findByKey).not.toHaveBeenCalled()
    expect(storage.read).not.toHaveBeenCalled()
  })
})

describe("delete", () => {
  test("supprime la ligne", async () => {
    write.delete.mockResolvedValue(true)
    await expect(MediasServicesImpl.delete("media-id")).resolves.toBeUndefined()
    expect(write.delete).toHaveBeenCalledWith("media-id")
  })

  test("NotFound si le média n'existe pas ou est déjà supprimé", async () => {
    write.delete.mockResolvedValue(false)
    await expect(MediasServicesImpl.delete("nope")).rejects.toBeInstanceOf(
      NotFound
    )
  })

  test("ValidationError sur un identifiant vide : aucune écriture", async () => {
    await expect(MediasServicesImpl.delete("")).rejects.toBeInstanceOf(
      ValidationError
    )
    expect(write.delete).not.toHaveBeenCalled()
  })
})

describe("deleteMany", () => {
  test("résultat média par média : les supprimés en success, les autres en fail avec leur raison", async () => {
    write.deleteMany.mockResolvedValue(["a", "b"])
    expect(
      await MediasServicesImpl.deleteMany({ ids: ["a", "inconnu", "b"] })
    ).toEqual({
      success: ["a", "b"],
      fail: [{ id: "inconnu", reason: "Fichier introuvable." }],
    })
    expect(write.deleteMany).toHaveBeenCalledWith(["a", "inconnu", "b"])
  })

  test("tout supprimé : fail est vide", async () => {
    write.deleteMany.mockResolvedValue(["a", "b"])
    expect(await MediasServicesImpl.deleteMany({ ids: ["a", "b"] })).toEqual({
      success: ["a", "b"],
      fail: [],
    })
  })

  test("aucun média trouvé : tout en fail, sans erreur", async () => {
    write.deleteMany.mockResolvedValue([])
    expect(await MediasServicesImpl.deleteMany({ ids: ["a", "b"] })).toEqual({
      success: [],
      fail: [
        { id: "a", reason: "Fichier introuvable." },
        { id: "b", reason: "Fichier introuvable." },
      ],
    })
  })

  test("les deux listes gardent l'ordre de la demande, quel que soit l'ordre de la base", async () => {
    write.deleteMany.mockResolvedValue(["c", "a"])
    const result = await MediasServicesImpl.deleteMany({
      ids: ["a", "b", "c", "d"],
    })
    expect(result.success).toEqual(["a", "c"])
    expect(result.fail.map(({ id }) => id)).toEqual(["b", "d"])
  })

  test("un identifiant en double n'est transmis qu'une fois", async () => {
    write.deleteMany.mockResolvedValue(["a"])
    expect(await MediasServicesImpl.deleteMany({ ids: ["a", "a"] })).toEqual({
      success: ["a"],
      fail: [],
    })
    expect(write.deleteMany).toHaveBeenCalledWith(["a"])
  })

  test("ValidationError sur une sélection vide : aucune écriture", async () => {
    await expect(
      MediasServicesImpl.deleteMany({ ids: [] })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.deleteMany).not.toHaveBeenCalled()
  })
})

describe("deleteByKey", () => {
  test("supprime la ligne de cette clé", async () => {
    write.deleteByKey.mockResolvedValue(true)
    await expect(
      MediasServicesImpl.deleteByKey(row.key)
    ).resolves.toBeUndefined()
    expect(write.deleteByKey).toHaveBeenCalledWith(row.key)
  })

  test("NotFound si aucun média n'a cette clé, ou s'il est déjà supprimé", async () => {
    write.deleteByKey.mockResolvedValue(false)
    await expect(
      MediasServicesImpl.deleteByKey("photos/nope.jpg")
    ).rejects.toBeInstanceOf(NotFound)
  })

  test("ValidationError sur une clé vide ou hors règle du stockage : aucune écriture", async () => {
    for (const key of ["", "photos/../a.jpg", "/photos/a.jpg"]) {
      await expect(MediasServicesImpl.deleteByKey(key)).rejects.toBeInstanceOf(
        ValidationError
      )
    }
    expect(write.deleteByKey).not.toHaveBeenCalled()
  })
})

describe("deleteManyByKeys", () => {
  test("résultat média par média ; success et fail.id portent les clés", async () => {
    write.deleteManyByKeys.mockResolvedValue(["photos/a.jpg", "photos/b.jpg"])
    expect(
      await MediasServicesImpl.deleteManyByKeys({
        keys: ["photos/a.jpg", "photos/inconnue.jpg", "photos/b.jpg"],
      })
    ).toEqual({
      success: ["photos/a.jpg", "photos/b.jpg"],
      fail: [{ id: "photos/inconnue.jpg", reason: "Fichier introuvable." }],
    })
    expect(write.deleteManyByKeys).toHaveBeenCalledWith([
      "photos/a.jpg",
      "photos/inconnue.jpg",
      "photos/b.jpg",
    ])
  })

  test("aucune clé trouvée : tout en fail, sans erreur", async () => {
    write.deleteManyByKeys.mockResolvedValue([])
    expect(
      await MediasServicesImpl.deleteManyByKeys({
        keys: ["photos/a.jpg", "photos/b.jpg"],
      })
    ).toEqual({
      success: [],
      fail: [
        { id: "photos/a.jpg", reason: "Fichier introuvable." },
        { id: "photos/b.jpg", reason: "Fichier introuvable." },
      ],
    })
  })

  test("les deux listes gardent l'ordre de la demande, quel que soit l'ordre de la base", async () => {
    write.deleteManyByKeys.mockResolvedValue(["photos/c.jpg", "photos/a.jpg"])
    const result = await MediasServicesImpl.deleteManyByKeys({
      keys: ["photos/a.jpg", "photos/b.jpg", "photos/c.jpg", "photos/d.jpg"],
    })
    expect(result.success).toEqual(["photos/a.jpg", "photos/c.jpg"])
    expect(result.fail.map(({ id }) => id)).toEqual([
      "photos/b.jpg",
      "photos/d.jpg",
    ])
  })

  test("une clé en double n'est transmise qu'une fois", async () => {
    write.deleteManyByKeys.mockResolvedValue(["photos/a.jpg"])
    expect(
      await MediasServicesImpl.deleteManyByKeys({
        keys: ["photos/a.jpg", "photos/a.jpg"],
      })
    ).toEqual({ success: ["photos/a.jpg"], fail: [] })
    expect(write.deleteManyByKeys).toHaveBeenCalledWith(["photos/a.jpg"])
  })

  test("ValidationError sur une sélection vide ou une clé hors règle : aucune écriture", async () => {
    await expect(
      MediasServicesImpl.deleteManyByKeys({ keys: [] })
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      MediasServicesImpl.deleteManyByKeys({ keys: ["photos/../a.jpg"] })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.deleteManyByKeys).not.toHaveBeenCalled()
  })
})

// Les suppressions n'agissent que sur la table : le fichier du stockage est l'affaire de l'appelant.
describe.each([
  [
    "delete",
    () => {
      write.delete.mockResolvedValue(true)
      return MediasServicesImpl.delete("media-id")
    },
  ],
  [
    "deleteMany",
    () => {
      write.deleteMany.mockResolvedValue(["media-id"])
      return MediasServicesImpl.deleteMany({ ids: ["media-id"] })
    },
  ],
  [
    "deleteByKey",
    () => {
      write.deleteByKey.mockResolvedValue(true)
      return MediasServicesImpl.deleteByKey("photos/a.jpg")
    },
  ],
  [
    "deleteManyByKeys",
    () => {
      write.deleteManyByKeys.mockResolvedValue(["photos/a.jpg"])
      return MediasServicesImpl.deleteManyByKeys({ keys: ["photos/a.jpg"] })
    },
  ],
] as const)("%s : stockage", (_name, call) => {
  test("ne touche pas au stockage et ne lit pas la ligne avant de la supprimer", async () => {
    await call()
    expect(storage.remove).not.toHaveBeenCalled()
    expect(storage.removeMany).not.toHaveBeenCalled()
    for (const method of Object.values(read)) {
      expect(method).not.toHaveBeenCalled()
    }
  })
})

// Une ligne de la base pour une clé « photos/{id}.jpg ».
const rowOf = (id: string): MediasSqlInfer => ({
  ...row,
  id,
  key: `photos/${id}.jpg`,
})

describe("deleteWithFileByKey", () => {
  test("vérifie le fichier, le retire du stockage, puis supprime la ligne, dans cet ordre", async () => {
    const order: string[] = []
    read.findByKey.mockImplementation(async () => {
      order.push("lecture")
      return row
    })
    storage.exists.mockImplementation(async () => {
      order.push("exists")
      return true
    })
    storage.remove.mockImplementation(async () => void order.push("remove"))
    write.deleteByKey.mockImplementation(async () => {
      order.push("db")
      return true
    })

    await expect(
      MediasServicesImpl.deleteWithFileByKey(row.key)
    ).resolves.toBeUndefined()
    expect(storage.exists).toHaveBeenCalledWith(row.key)
    expect(storage.remove).toHaveBeenCalledWith(row.key)
    expect(write.deleteByKey).toHaveBeenCalledWith(row.key)
    expect(order).toEqual(["lecture", "exists", "remove", "db"])
  })

  test("NotFound si aucun média n'a cette clé : le stockage n'est pas touché (pas de suppression d'un objet quelconque)", async () => {
    read.findByKey.mockResolvedValue(null)
    await expect(
      MediasServicesImpl.deleteWithFileByKey("photos/nope.jpg")
    ).rejects.toBeInstanceOf(NotFound)
    expect(storage.exists).not.toHaveBeenCalled()
    expect(storage.remove).not.toHaveBeenCalled()
    expect(write.deleteByKey).not.toHaveBeenCalled()
  })

  test("NotFound si le fichier n'existe pas dans le stockage : rien n'est retiré, la ligne reste", async () => {
    read.findByKey.mockResolvedValue(row)
    storage.exists.mockResolvedValue(false)
    await expect(
      MediasServicesImpl.deleteWithFileByKey(row.key)
    ).rejects.toMatchObject({
      constructor: NotFound,
      message: "Le fichier est introuvable dans le stockage.",
    })
    expect(storage.remove).not.toHaveBeenCalled()
    expect(write.deleteByKey).not.toHaveBeenCalled()
  })

  test("le stockage ne répond pas à la vérification : l'erreur remonte, rien n'est retiré, la ligne reste", async () => {
    read.findByKey.mockResolvedValue(row)
    storage.exists.mockRejectedValue(new ServiceUnavailable("Injoignable."))
    await expect(
      MediasServicesImpl.deleteWithFileByKey(row.key)
    ).rejects.toBeInstanceOf(ServiceUnavailable)
    expect(storage.remove).not.toHaveBeenCalled()
    expect(write.deleteByKey).not.toHaveBeenCalled()
  })

  test("le stockage refuse de retirer le fichier : l'erreur remonte et la ligne reste", async () => {
    read.findByKey.mockResolvedValue(row)
    storage.exists.mockResolvedValue(true)
    storage.remove.mockRejectedValue(new BadGateway("Stockage en panne."))
    await expect(
      MediasServicesImpl.deleteWithFileByKey(row.key)
    ).rejects.toBeInstanceOf(BadGateway)
    expect(write.deleteByKey).not.toHaveBeenCalled()
  })

  test("NotFound si un autre appel a supprimé la ligne entre-temps", async () => {
    read.findByKey.mockResolvedValue(row)
    storage.exists.mockResolvedValue(true)
    write.deleteByKey.mockResolvedValue(false)
    await expect(
      MediasServicesImpl.deleteWithFileByKey(row.key)
    ).rejects.toBeInstanceOf(NotFound)
  })

  test("ValidationError sur une clé vide ou hors règle : ni lecture, ni stockage, ni écriture", async () => {
    for (const key of ["", "photos/../a.jpg", "/photos/a.jpg"]) {
      await expect(
        MediasServicesImpl.deleteWithFileByKey(key)
      ).rejects.toBeInstanceOf(ValidationError)
    }
    expect(read.findByKey).not.toHaveBeenCalled()
    expect(storage.exists).not.toHaveBeenCalled()
    expect(write.deleteByKey).not.toHaveBeenCalled()
  })
})

describe("deleteManyWithFilesByKeys", () => {
  const ab = ["photos/a.jpg", "photos/b.jpg"]

  test("vérifie les fichiers en un appel, les retire en un appel, puis supprime les lignes ; le résultat porte les clés", async () => {
    read.findByKeys.mockResolvedValue([rowOf("a"), rowOf("b")])
    storage.existsMany.mockResolvedValue({ found: ab, missing: [] })
    storage.removeMany.mockResolvedValue({ success: ab, fail: [] })
    write.deleteManyByKeys.mockResolvedValue(ab)

    expect(
      await MediasServicesImpl.deleteManyWithFilesByKeys({ keys: ab })
    ).toEqual({ success: ab, fail: [] })
    expect(read.findByKeys).toHaveBeenCalledWith(ab)
    expect(storage.existsMany).toHaveBeenCalledWith(ab)
    expect(storage.removeMany).toHaveBeenCalledWith(ab)
    expect(write.deleteManyByKeys).toHaveBeenCalledWith(ab)
  })

  test("une clé sans média est en fail et n'arrive jamais au stockage", async () => {
    read.findByKeys.mockResolvedValue([rowOf("a")])
    storage.existsMany.mockResolvedValue({
      found: ["photos/a.jpg"],
      missing: [],
    })
    storage.removeMany.mockResolvedValue({
      success: ["photos/a.jpg"],
      fail: [],
    })
    write.deleteManyByKeys.mockResolvedValue(["photos/a.jpg"])

    expect(
      await MediasServicesImpl.deleteManyWithFilesByKeys({
        keys: ["photos/a.jpg", "photos/inconnue.jpg"],
      })
    ).toEqual({
      success: ["photos/a.jpg"],
      fail: [{ id: "photos/inconnue.jpg", reason: "Fichier introuvable." }],
    })
    expect(storage.existsMany).toHaveBeenCalledWith(["photos/a.jpg"])
    expect(storage.removeMany).toHaveBeenCalledWith(["photos/a.jpg"])
  })

  test("un fichier absent du stockage est en fail, n'est pas retiré et garde sa ligne", async () => {
    read.findByKeys.mockResolvedValue([rowOf("a"), rowOf("b")])
    storage.existsMany.mockResolvedValue({
      found: ["photos/a.jpg"],
      missing: ["photos/b.jpg"],
    })
    storage.removeMany.mockResolvedValue({
      success: ["photos/a.jpg"],
      fail: [],
    })
    write.deleteManyByKeys.mockResolvedValue(["photos/a.jpg"])

    expect(
      await MediasServicesImpl.deleteManyWithFilesByKeys({ keys: ab })
    ).toEqual({
      success: ["photos/a.jpg"],
      fail: [
        {
          id: "photos/b.jpg",
          reason: "Le fichier est introuvable dans le stockage.",
        },
      ],
    })
    expect(storage.removeMany).toHaveBeenCalledWith(["photos/a.jpg"])
    expect(write.deleteManyByKeys).toHaveBeenCalledWith(["photos/a.jpg"])
  })

  test("un fichier que le stockage refuse de retirer garde sa ligne et est en fail avec la raison du stockage", async () => {
    read.findByKeys.mockResolvedValue([rowOf("a"), rowOf("b")])
    storage.existsMany.mockResolvedValue({ found: ab, missing: [] })
    storage.removeMany.mockResolvedValue({
      success: ["photos/a.jpg"],
      fail: [
        { id: "photos/b.jpg", reason: "Impossible de retirer le fichier." },
      ],
    })
    write.deleteManyByKeys.mockResolvedValue(["photos/a.jpg"])

    expect(
      await MediasServicesImpl.deleteManyWithFilesByKeys({ keys: ab })
    ).toEqual({
      success: ["photos/a.jpg"],
      fail: [
        { id: "photos/b.jpg", reason: "Impossible de retirer le fichier." },
      ],
    })
    expect(write.deleteManyByKeys).toHaveBeenCalledWith(["photos/a.jpg"])
  })

  test("aucun média enregistré : tout en fail, sans toucher au stockage ni à la base", async () => {
    read.findByKeys.mockResolvedValue([])
    expect(
      await MediasServicesImpl.deleteManyWithFilesByKeys({ keys: ab })
    ).toEqual({
      success: [],
      fail: ab.map((id) => ({ id, reason: "Fichier introuvable." })),
    })
    expect(storage.existsMany).not.toHaveBeenCalled()
    expect(storage.removeMany).not.toHaveBeenCalled()
    expect(write.deleteManyByKeys).not.toHaveBeenCalled()
  })

  test("aucun fichier dans le stockage : rien n'est retiré ni supprimé, tout en fail", async () => {
    read.findByKeys.mockResolvedValue([rowOf("a"), rowOf("b")])
    storage.existsMany.mockResolvedValue({ found: [], missing: ab })

    const result = await MediasServicesImpl.deleteManyWithFilesByKeys({
      keys: ab,
    })
    expect(result.success).toEqual([])
    expect(result.fail).toEqual(
      ab.map((id) => ({
        id,
        reason: "Le fichier est introuvable dans le stockage.",
      }))
    )
    expect(storage.removeMany).not.toHaveBeenCalled()
    expect(write.deleteManyByKeys).not.toHaveBeenCalled()
  })

  test("le stockage ne répond pas à la vérification : l'erreur remonte, rien n'est retiré ni supprimé", async () => {
    read.findByKeys.mockResolvedValue([rowOf("a")])
    storage.existsMany.mockRejectedValue(new BadGateway("Stockage en panne."))
    await expect(
      MediasServicesImpl.deleteManyWithFilesByKeys({ keys: ["photos/a.jpg"] })
    ).rejects.toBeInstanceOf(BadGateway)
    expect(storage.removeMany).not.toHaveBeenCalled()
    expect(write.deleteManyByKeys).not.toHaveBeenCalled()
  })

  test("une ligne supprimée entre-temps par un autre appel est en fail", async () => {
    read.findByKeys.mockResolvedValue([rowOf("a"), rowOf("b")])
    storage.existsMany.mockResolvedValue({ found: ab, missing: [] })
    storage.removeMany.mockResolvedValue({ success: ab, fail: [] })
    write.deleteManyByKeys.mockResolvedValue(["photos/a.jpg"])

    expect(
      await MediasServicesImpl.deleteManyWithFilesByKeys({ keys: ab })
    ).toEqual({
      success: ["photos/a.jpg"],
      fail: [{ id: "photos/b.jpg", reason: "Fichier introuvable." }],
    })
  })

  test("les deux listes gardent l'ordre de la demande, quel que soit l'ordre de la base", async () => {
    read.findByKeys.mockResolvedValue([rowOf("c"), rowOf("a")])
    storage.existsMany.mockResolvedValue({
      found: ["photos/c.jpg", "photos/a.jpg"],
      missing: [],
    })
    storage.removeMany.mockResolvedValue({
      success: ["photos/c.jpg", "photos/a.jpg"],
      fail: [],
    })
    write.deleteManyByKeys.mockResolvedValue(["photos/c.jpg", "photos/a.jpg"])

    const result = await MediasServicesImpl.deleteManyWithFilesByKeys({
      keys: ["photos/a.jpg", "photos/b.jpg", "photos/c.jpg", "photos/d.jpg"],
    })
    expect(result.success).toEqual(["photos/a.jpg", "photos/c.jpg"])
    expect(result.fail.map(({ id }) => id)).toEqual([
      "photos/b.jpg",
      "photos/d.jpg",
    ])
  })

  test("une clé en double n'est traitée qu'une fois", async () => {
    read.findByKeys.mockResolvedValue([rowOf("a")])
    storage.existsMany.mockResolvedValue({
      found: ["photos/a.jpg"],
      missing: [],
    })
    storage.removeMany.mockResolvedValue({
      success: ["photos/a.jpg"],
      fail: [],
    })
    write.deleteManyByKeys.mockResolvedValue(["photos/a.jpg"])

    expect(
      await MediasServicesImpl.deleteManyWithFilesByKeys({
        keys: ["photos/a.jpg", "photos/a.jpg"],
      })
    ).toEqual({ success: ["photos/a.jpg"], fail: [] })
    expect(read.findByKeys).toHaveBeenCalledWith(["photos/a.jpg"])
  })

  test("ValidationError sur une sélection vide ou une clé hors règle : ni lecture, ni stockage, ni écriture", async () => {
    await expect(
      MediasServicesImpl.deleteManyWithFilesByKeys({ keys: [] })
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      MediasServicesImpl.deleteManyWithFilesByKeys({
        keys: ["photos/../a.jpg"],
      })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findByKeys).not.toHaveBeenCalled()
    expect(storage.existsMany).not.toHaveBeenCalled()
    expect(write.deleteManyByKeys).not.toHaveBeenCalled()
  })
})

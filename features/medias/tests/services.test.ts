// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { Conflict, NotFound } from "@/core/http/http-errors"
import type { MediasSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { StorageServicesImpl } from "@/features/storage/services"
import { UnauthenticatedError, ValidationError } from "@/lib/errors"

import { MediasReadRepositoriesImpl } from "../repositories/read"
import { MediasWriteRepositoriesImpl } from "../repositories/write"
import { MediasServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requireUser: vi.fn(), requirePermission: vi.fn() },
}))
vi.mock("@/features/storage/services", () => ({
  StorageServicesImpl: { remove: vi.fn(), removeMany: vi.fn() },
}))
vi.mock("../repositories/read", () => ({
  MediasReadRepositoriesImpl: {
    findById: vi.fn(),
    findByKey: vi.fn(),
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
})

// Chaque méthode exige une session avant de valider, de lire, d'écrire ou de toucher au stockage.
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

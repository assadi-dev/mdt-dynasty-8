// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { BadGateway, Conflict, NotFound } from "@/core/http/http-errors"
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
    findByIds: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  MediasWriteRepositoriesImpl: {
    create: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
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

// Une ligne de la base pour un id donné, clé « photos/{id}.jpg ».
const rowOf = (id: string): MediasSqlInfer => ({
  ...row,
  id,
  key: `photos/${id}.jpg`,
})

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
  test("retire le fichier du stockage, puis supprime la ligne", async () => {
    read.findById.mockResolvedValue(row)
    write.delete.mockResolvedValue(true)
    const order: string[] = []
    storage.remove.mockImplementation(async () => void order.push("storage"))
    write.delete.mockImplementation(async () => {
      order.push("db")
      return true
    })

    await expect(MediasServicesImpl.delete("media-id")).resolves.toBeUndefined()
    expect(storage.remove).toHaveBeenCalledWith(row.key)
    expect(write.delete).toHaveBeenCalledWith("media-id")
    expect(order).toEqual(["storage", "db"])
  })

  test("NotFound si le média n'existe pas : le stockage n'est pas touché", async () => {
    read.findById.mockResolvedValue(null)
    await expect(MediasServicesImpl.delete("nope")).rejects.toBeInstanceOf(
      NotFound
    )
    expect(storage.remove).not.toHaveBeenCalled()
    expect(write.delete).not.toHaveBeenCalled()
  })

  test("le stockage refuse : l'erreur remonte et la ligne reste", async () => {
    read.findById.mockResolvedValue(row)
    storage.remove.mockRejectedValue(new BadGateway("Stockage en panne."))
    await expect(MediasServicesImpl.delete("media-id")).rejects.toBeInstanceOf(
      BadGateway
    )
    expect(write.delete).not.toHaveBeenCalled()
  })

  test("NotFound si un autre appel a supprimé la ligne entre-temps", async () => {
    read.findById.mockResolvedValue(row)
    write.delete.mockResolvedValue(false)
    await expect(MediasServicesImpl.delete("media-id")).rejects.toBeInstanceOf(
      NotFound
    )
  })

  test("ValidationError sur un identifiant vide : ni lecture, ni écriture", async () => {
    await expect(MediasServicesImpl.delete("")).rejects.toBeInstanceOf(
      ValidationError
    )
    expect(read.findById).not.toHaveBeenCalled()
    expect(storage.remove).not.toHaveBeenCalled()
    expect(write.delete).not.toHaveBeenCalled()
  })
})

describe("deleteMany", () => {
  test("retire les fichiers du stockage en un appel, puis supprime les lignes", async () => {
    read.findByIds.mockResolvedValue([rowOf("a"), rowOf("b")])
    storage.removeMany.mockResolvedValue({
      success: ["photos/a.jpg", "photos/b.jpg"],
      fail: [],
    })
    write.deleteMany.mockResolvedValue(["a", "b"])

    expect(await MediasServicesImpl.deleteMany({ ids: ["a", "b"] })).toEqual({
      success: ["a", "b"],
      fail: [],
    })
    expect(read.findByIds).toHaveBeenCalledWith(["a", "b"])
    expect(storage.removeMany).toHaveBeenCalledWith([
      "photos/a.jpg",
      "photos/b.jpg",
    ])
    expect(write.deleteMany).toHaveBeenCalledWith(["a", "b"])
  })

  test("un identifiant inconnu est en fail, les autres sont supprimés", async () => {
    read.findByIds.mockResolvedValue([rowOf("a"), rowOf("b")])
    storage.removeMany.mockResolvedValue({
      success: ["photos/a.jpg", "photos/b.jpg"],
      fail: [],
    })
    write.deleteMany.mockResolvedValue(["a", "b"])

    expect(
      await MediasServicesImpl.deleteMany({ ids: ["a", "inconnu", "b"] })
    ).toEqual({
      success: ["a", "b"],
      fail: [{ id: "inconnu", reason: "Fichier introuvable." }],
    })
    // Seuls les médias trouvés vont au stockage.
    expect(storage.removeMany).toHaveBeenCalledWith([
      "photos/a.jpg",
      "photos/b.jpg",
    ])
  })

  test("un fichier que le stockage refuse garde sa ligne et est en fail avec la raison du stockage", async () => {
    read.findByIds.mockResolvedValue([rowOf("a"), rowOf("b"), rowOf("c")])
    storage.removeMany.mockResolvedValue({
      success: ["photos/a.jpg", "photos/c.jpg"],
      fail: [
        { id: "photos/b.jpg", reason: "Impossible de retirer le fichier." },
      ],
    })
    write.deleteMany.mockResolvedValue(["a", "c"])

    expect(
      await MediasServicesImpl.deleteMany({ ids: ["a", "b", "c"] })
    ).toEqual({
      success: ["a", "c"],
      fail: [{ id: "b", reason: "Impossible de retirer le fichier." }],
    })
    // La ligne du fichier refusé n'est pas supprimée.
    expect(write.deleteMany).toHaveBeenCalledWith(["a", "c"])
  })

  test("aucun média trouvé : tout en fail, sans toucher au stockage ni à la base", async () => {
    read.findByIds.mockResolvedValue([])
    expect(await MediasServicesImpl.deleteMany({ ids: ["a", "b"] })).toEqual({
      success: [],
      fail: [
        { id: "a", reason: "Fichier introuvable." },
        { id: "b", reason: "Fichier introuvable." },
      ],
    })
    expect(storage.removeMany).not.toHaveBeenCalled()
    expect(write.deleteMany).not.toHaveBeenCalled()
  })

  test("le stockage refuse tout : aucune ligne supprimée, tout en fail", async () => {
    read.findByIds.mockResolvedValue([rowOf("a")])
    storage.removeMany.mockResolvedValue({
      success: [],
      fail: [{ id: "photos/a.jpg", reason: "Le stockage est injoignable." }],
    })
    expect(await MediasServicesImpl.deleteMany({ ids: ["a"] })).toEqual({
      success: [],
      fail: [{ id: "a", reason: "Le stockage est injoignable." }],
    })
    expect(write.deleteMany).not.toHaveBeenCalled()
  })

  test("une ligne supprimée entre-temps par un autre appel est en fail", async () => {
    read.findByIds.mockResolvedValue([rowOf("a"), rowOf("b")])
    storage.removeMany.mockResolvedValue({
      success: ["photos/a.jpg", "photos/b.jpg"],
      fail: [],
    })
    write.deleteMany.mockResolvedValue(["a"])
    expect(await MediasServicesImpl.deleteMany({ ids: ["a", "b"] })).toEqual({
      success: ["a"],
      fail: [{ id: "b", reason: "Fichier introuvable." }],
    })
  })

  test("les deux listes gardent l'ordre de la demande, quel que soit l'ordre de la base", async () => {
    read.findByIds.mockResolvedValue([rowOf("c"), rowOf("a")])
    storage.removeMany.mockResolvedValue({
      success: ["photos/c.jpg", "photos/a.jpg"],
      fail: [],
    })
    write.deleteMany.mockResolvedValue(["c", "a"])
    const result = await MediasServicesImpl.deleteMany({
      ids: ["a", "b", "c", "d"],
    })
    expect(result.success).toEqual(["a", "c"])
    expect(result.fail.map(({ id }) => id)).toEqual(["b", "d"])
  })

  test("un identifiant en double n'est traité qu'une fois", async () => {
    read.findByIds.mockResolvedValue([rowOf("a")])
    storage.removeMany.mockResolvedValue({
      success: ["photos/a.jpg"],
      fail: [],
    })
    write.deleteMany.mockResolvedValue(["a"])
    expect(await MediasServicesImpl.deleteMany({ ids: ["a", "a"] })).toEqual({
      success: ["a"],
      fail: [],
    })
    expect(read.findByIds).toHaveBeenCalledWith(["a"])
  })

  test("ValidationError sur une sélection vide : ni lecture, ni stockage, ni écriture", async () => {
    await expect(
      MediasServicesImpl.deleteMany({ ids: [] })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findByIds).not.toHaveBeenCalled()
    expect(storage.removeMany).not.toHaveBeenCalled()
    expect(write.deleteMany).not.toHaveBeenCalled()
  })
})

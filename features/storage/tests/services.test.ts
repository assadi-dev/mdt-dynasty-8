// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import {
  BadGateway,
  BadRequest,
  Conflict,
  NotFound,
  ServiceUnavailable,
} from "@/core/http/http-errors"
import { ValidationError } from "@/lib/errors"

import { STORAGE_DELETE_BATCH_SIZE } from "../dto/schema"
import { StorageReadRepositoriesImpl } from "../repositories/read"
import { StorageWriteRepositoriesImpl } from "../repositories/write"
import { StorageServicesImpl } from "../services"

vi.mock("@/core/env", () => ({ ENV: { S3_BUCKET: "dynasty8-test" } }))
vi.mock("../repositories/read", () => ({
  StorageReadRepositoriesImpl: { presignGet: vi.fn(), listKeys: vi.fn() },
}))
vi.mock("../repositories/write", () => ({
  StorageWriteRepositoriesImpl: {
    put: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
    deleteBucket: vi.fn(),
    presignPut: vi.fn(),
  },
}))

const read = vi.mocked(StorageReadRepositoriesImpl)
const write = vi.mocked(StorageWriteRepositoriesImpl)

const BUCKET = "dynasty8-test"
const NOW = new Date("2026-10-19T12:00:00Z")

// Une erreur du SDK : son nom dit ce que S3 a répondu ; une erreur réseau porte un code système.
const s3Error = (name: string) =>
  Object.assign(new Error(`SDK : ${name} sur https://interne:9000`), { name })
const networkError = (code: string) =>
  Object.assign(new TypeError("fetch failed"), { cause: { code } })

const everyRepositoryMethod = () => [
  ...Object.values(read),
  ...Object.values(write),
]

beforeEach(() => {
  vi.resetAllMocks()
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
})
afterEach(() => vi.useRealTimers())

describe("put", () => {
  test("écrit dans le bucket de l'application et rend de quoi remplir une ligne `medias`", async () => {
    write.put.mockResolvedValue({ etag: "9e1f" })

    const stored = await StorageServicesImpl.put({
      key: "properties/p1/photo.jpg",
      body: Buffer.from([1, 2, 3, 4]),
      contentType: "image/jpeg",
    })

    expect(write.put).toHaveBeenCalledWith({
      bucket: BUCKET,
      key: "properties/p1/photo.jpg",
      body: Buffer.from([1, 2, 3, 4]),
      contentType: "image/jpeg",
    })
    expect(stored).toEqual({
      bucket: BUCKET,
      key: "properties/p1/photo.jpg",
      size: 4,
      contentType: "image/jpeg",
      etag: "9e1f",
    })
  })

  test("sans type de contenu : un flux d'octets ; la taille d'un texte est celle de ses octets UTF-8", async () => {
    write.put.mockResolvedValue({ etag: null })

    const stored = await StorageServicesImpl.put({
      key: "a.txt",
      body: "bonjour é",
    })

    expect(write.put).toHaveBeenCalledWith(
      expect.objectContaining({ contentType: "application/octet-stream" })
    )
    expect(stored.size).toBe(10)
    expect(stored.etag).toBeNull()
  })

  test("ValidationError sur une clé, un corps ou un type invalides : S3 n'est pas appelé", async () => {
    for (const dto of [
      { key: "../a", body: "x" },
      { key: "a", body: 42 as never },
      { key: "a", body: "x", contentType: "n'importe quoi" },
    ]) {
      await expect(StorageServicesImpl.put(dto)).rejects.toBeInstanceOf(
        ValidationError
      )
    }
    expect(write.put).not.toHaveBeenCalled()
  })

  test("un refus de S3 devient une BadGateway sans détail du SDK", async () => {
    write.put.mockRejectedValue(s3Error("AccessDenied"))

    const error = await StorageServicesImpl.put({ key: "a", body: "x" }).catch(
      (e) => e
    )

    expect(error).toBeInstanceOf(BadGateway)
    expect(error.message).toBe("Impossible d'enregistrer le fichier.")
    expect(error.message).not.toMatch(/AccessDenied|interne|9000/)
  })

  test.each(["ECONNREFUSED", "ENOTFOUND", "ETIMEDOUT", "EAI_AGAIN"])(
    "un stockage injoignable (%s) devient un ServiceUnavailable",
    async (code) => {
      write.put.mockRejectedValue(networkError(code))
      await expect(
        StorageServicesImpl.put({ key: "a", body: "x" })
      ).rejects.toBeInstanceOf(ServiceUnavailable)
    }
  )

  test("un délai dépassé du SDK (TimeoutError) est aussi un ServiceUnavailable", async () => {
    write.put.mockRejectedValue(
      Object.assign(new Error("lent"), { name: "TimeoutError" })
    )
    await expect(
      StorageServicesImpl.put({ key: "a", body: "x" })
    ).rejects.toBeInstanceOf(ServiceUnavailable)
  })
})

describe("remove", () => {
  test("retire le fichier du bucket de l'application", async () => {
    write.delete.mockResolvedValue(undefined)

    await expect(StorageServicesImpl.remove("a/b.jpg")).resolves.toBeUndefined()

    expect(write.delete).toHaveBeenCalledWith({
      bucket: BUCKET,
      key: "a/b.jpg",
    })
  })

  test("est idempotent : retirer deux fois la même clé ne lève rien (S3 répond pareil)", async () => {
    write.delete.mockResolvedValue(undefined)

    await StorageServicesImpl.remove("a.jpg")
    await expect(StorageServicesImpl.remove("a.jpg")).resolves.toBeUndefined()
    expect(write.delete).toHaveBeenCalledTimes(2)
  })

  test("ValidationError sur une clé invalide : S3 n'est pas appelé", async () => {
    for (const key of ["", "/a", "a/../b", " a"]) {
      await expect(StorageServicesImpl.remove(key)).rejects.toBeInstanceOf(
        ValidationError
      )
    }
    expect(write.delete).not.toHaveBeenCalled()
  })

  test("un échec de S3 devient une BadGateway ; un stockage éteint un ServiceUnavailable", async () => {
    write.delete.mockRejectedValueOnce(s3Error("InternalError"))
    await expect(StorageServicesImpl.remove("a")).rejects.toBeInstanceOf(
      BadGateway
    )

    write.delete.mockRejectedValueOnce(networkError("ECONNREFUSED"))
    await expect(StorageServicesImpl.remove("a")).rejects.toBeInstanceOf(
      ServiceUnavailable
    )
  })
})

describe("removeMany", () => {
  // S3 range dans `deleted` toute clé qu'il a traitée, présente ou non.
  const deletedAll = (keys: string[]) => ({ deleted: keys, failed: [] })

  test("retire les fichiers dans le bucket de l'application, en une requête, et les rend en `success` dans l'ordre", async () => {
    write.deleteMany.mockImplementation(async ({ keys }) => deletedAll(keys))

    const result = await StorageServicesImpl.removeMany([
      "photos/b.jpg",
      "photos/a.jpg",
      "photos/c.jpg",
    ])

    expect(write.deleteMany).toHaveBeenCalledTimes(1)
    expect(write.deleteMany).toHaveBeenCalledWith({
      bucket: BUCKET,
      keys: ["photos/b.jpg", "photos/a.jpg", "photos/c.jpg"],
    })
    expect(result).toEqual({
      success: ["photos/b.jpg", "photos/a.jpg", "photos/c.jpg"],
      fail: [],
    })
  })

  test("une clé répétée n'est demandée qu'une fois et ne compte qu'une fois", async () => {
    write.deleteMany.mockImplementation(async ({ keys }) => deletedAll(keys))

    const result = await StorageServicesImpl.removeMany(["a", "b", "a"])

    expect(write.deleteMany).toHaveBeenCalledWith({
      bucket: BUCKET,
      keys: ["a", "b"],
    })
    expect(result).toEqual({ success: ["a", "b"], fail: [] })
  })

  test("est idempotent : une clé absente du bucket reste en `success` (S3 la range parmi les supprimées)", async () => {
    write.deleteMany.mockImplementation(async ({ keys }) => deletedAll(keys))

    await StorageServicesImpl.removeMany(["deja-retire.jpg"])
    const again = await StorageServicesImpl.removeMany(["deja-retire.jpg"])

    expect(again).toEqual({ success: ["deja-retire.jpg"], fail: [] })
  })

  test("plus de 1000 clés partent en lots de 1000, dans l'ordre, et toutes sont rendues", async () => {
    write.deleteMany.mockImplementation(async ({ keys }) => deletedAll(keys))
    const keys = Array.from({ length: 2500 }, (_, index) => `k/${index}.jpg`)

    const result = await StorageServicesImpl.removeMany(keys)

    expect(write.deleteMany).toHaveBeenCalledTimes(3)
    const sent = write.deleteMany.mock.calls.map(([input]) => input.keys)
    expect(sent.map((batch) => batch.length)).toEqual([
      STORAGE_DELETE_BATCH_SIZE,
      STORAGE_DELETE_BATCH_SIZE,
      500,
    ])
    expect(sent.flat()).toEqual(keys)
    expect(result.success).toEqual(keys)
    expect(result.fail).toEqual([])
  })

  test("pile 1000 clés : un seul lot", async () => {
    write.deleteMany.mockImplementation(async ({ keys }) => deletedAll(keys))
    const keys = Array.from(
      { length: STORAGE_DELETE_BATCH_SIZE },
      (_, index) => `k/${index}`
    )

    await StorageServicesImpl.removeMany(keys)

    expect(write.deleteMany).toHaveBeenCalledTimes(1)
  })

  test("un fichier que S3 refuse est en `fail` avec un motif générique (jamais le message du SDK), les autres passent", async () => {
    write.deleteMany.mockResolvedValue({
      deleted: ["a.jpg", "c.jpg"],
      failed: [
        {
          key: "b.jpg",
          message: "AccessDenied sur arn:aws:s3:::interne/b.jpg",
        },
      ],
    })

    const result = await StorageServicesImpl.removeMany([
      "a.jpg",
      "b.jpg",
      "c.jpg",
    ])

    expect(result).toEqual({
      success: ["a.jpg", "c.jpg"],
      fail: [{ id: "b.jpg", reason: "Impossible de retirer le fichier." }],
    })
    expect(JSON.stringify(result)).not.toContain("arn:aws")
  })

  test("une clé que S3 ne donne ni supprimée ni refusée est un échec, pas un succès", async () => {
    write.deleteMany.mockResolvedValue({ deleted: ["a.jpg"], failed: [] })

    const result = await StorageServicesImpl.removeMany(["a.jpg", "b.jpg"])

    expect(result.success).toEqual(["a.jpg"])
    expect(result.fail).toEqual([
      { id: "b.jpg", reason: "Impossible de retirer le fichier." },
    ])
  })

  test("les deux listes gardent l'ordre de la demande", async () => {
    write.deleteMany.mockResolvedValue({
      deleted: ["e", "a", "c"],
      failed: [
        { key: "d", message: "x" },
        { key: "b", message: "x" },
      ],
    })

    const result = await StorageServicesImpl.removeMany([
      "a",
      "b",
      "c",
      "d",
      "e",
    ])

    expect(result.success).toEqual(["a", "c", "e"])
    expect(result.fail.map((entry) => entry.id)).toEqual(["b", "d"])
  })

  test("un lot dont la requête échoue met ses clés en `fail` ; les lots suivants partent quand même", async () => {
    const keys = Array.from({ length: 2500 }, (_, index) => `k/${index}.jpg`)
    write.deleteMany
      .mockImplementationOnce(async ({ keys: batch }) => deletedAll(batch))
      .mockRejectedValueOnce(s3Error("InternalError"))
      .mockImplementationOnce(async ({ keys: batch }) => deletedAll(batch))

    const result = await StorageServicesImpl.removeMany(keys)

    expect(write.deleteMany).toHaveBeenCalledTimes(3)
    expect(result.success).toEqual([
      ...keys.slice(0, 1000),
      ...keys.slice(2000),
    ])
    expect(result.fail).toHaveLength(1000)
    expect(result.fail[0]).toEqual({
      id: "k/1000.jpg",
      reason: "Impossible de retirer le fichier.",
    })
    expect(result.fail.map((entry) => entry.id)).toEqual(keys.slice(1000, 2000))
    // Aucun détail du SDK ne remonte dans les motifs.
    expect(JSON.stringify(result)).not.toContain("interne:9000")
  })

  test("un stockage éteint met tout en `fail` avec « injoignable » et ne lève pas", async () => {
    write.deleteMany.mockRejectedValue(networkError("ECONNREFUSED"))

    const result = await StorageServicesImpl.removeMany(["a", "b"])

    expect(result.success).toEqual([])
    expect(result.fail).toEqual([
      { id: "a", reason: "Le stockage est injoignable." },
      { id: "b", reason: "Le stockage est injoignable." },
    ])
  })

  test("ValidationError : aucune clé, pas une liste, une clé invalide — S3 n'est pas appelé", async () => {
    for (const keys of [[], undefined, "a.jpg", ["a.jpg", "../b"], ["a", 1]]) {
      await expect(
        StorageServicesImpl.removeMany(keys as never)
      ).rejects.toBeInstanceOf(ValidationError)
    }
    expect(
      everyRepositoryMethod().every(
        (method) => !vi.mocked(method).mock.calls.length
      )
    ).toBe(true)
  })

  test("une clé invalide refuse toute la demande : même les clés valides ne sont pas supprimées", async () => {
    await expect(
      StorageServicesImpl.removeMany(["a.jpg", "b.jpg", "/c.jpg"])
    ).rejects.toBeInstanceOf(ValidationError)

    expect(write.deleteMany).not.toHaveBeenCalled()
  })
})

describe("presign", () => {
  test("un envoi : l'adresse PUT, les en-têtes à renvoyer, valable 15 minutes", async () => {
    write.presignPut.mockResolvedValue({
      url: "http://localhost:9000/b/a.png?X-Amz-Signature=s",
      headers: { "Content-Type": "image/png" },
    })

    const presigned = await StorageServicesImpl.presign({
      key: "a.png",
      operation: "upload",
      contentType: "image/png",
    })

    expect(write.presignPut).toHaveBeenCalledWith({
      bucket: BUCKET,
      key: "a.png",
      expiresIn: 900,
      contentType: "image/png",
    })
    expect(read.presignGet).not.toHaveBeenCalled()
    expect(presigned).toEqual({
      key: "a.png",
      method: "PUT",
      url: "http://localhost:9000/b/a.png?X-Amz-Signature=s",
      headers: { "Content-Type": "image/png" },
      expiresAt: new Date(NOW.getTime() + 900_000),
    })
  })

  test("une lecture : l'adresse GET, sans en-têtes", async () => {
    read.presignGet.mockResolvedValue(
      "http://localhost:9000/b/a.png?X-Amz-Signature=s"
    )

    const presigned = await StorageServicesImpl.presign({
      key: "a.png",
      operation: "download",
      expiresIn: 60,
    })

    expect(read.presignGet).toHaveBeenCalledWith({
      bucket: BUCKET,
      key: "a.png",
      expiresIn: 60,
    })
    expect(write.presignPut).not.toHaveBeenCalled()
    expect(presigned).toMatchObject({ method: "GET", headers: {} })
    expect(presigned.expiresAt).toEqual(new Date(NOW.getTime() + 60_000))
  })

  test("un envoi sans type de contenu ne signe aucun type", async () => {
    write.presignPut.mockResolvedValue({
      url: "http://localhost:9000/x",
      headers: {},
    })

    await StorageServicesImpl.presign({ key: "a.bin", operation: "upload" })

    expect(write.presignPut).toHaveBeenCalledWith(
      expect.objectContaining({ contentType: undefined })
    )
  })

  test("ValidationError : durée hors limites, opération inconnue, type signé pour une lecture", async () => {
    for (const dto of [
      { key: "a", operation: "download" as const, expiresIn: 0 },
      { key: "a", operation: "download" as const, expiresIn: 700_000 },
      { key: "a", operation: "put" as never },
      { key: "a", operation: "download" as const, contentType: "image/png" },
      { key: "../a", operation: "download" as const },
    ]) {
      await expect(StorageServicesImpl.presign(dto)).rejects.toBeInstanceOf(
        ValidationError
      )
    }
    expect(
      everyRepositoryMethod().every(
        (method) => !vi.mocked(method).mock.calls.length
      )
    ).toBe(true)
  })

  test("un échec de signature devient une BadGateway", async () => {
    read.presignGet.mockRejectedValue(s3Error("CredentialsProviderError"))
    write.presignPut.mockRejectedValue(s3Error("CredentialsProviderError"))

    await expect(
      StorageServicesImpl.presign({ key: "a", operation: "download" })
    ).rejects.toBeInstanceOf(BadGateway)
    await expect(
      StorageServicesImpl.presign({ key: "a", operation: "upload" })
    ).rejects.toBeInstanceOf(BadGateway)
  })
})

describe("clear", () => {
  const keys = (count: number, prefix = "k") =>
    Array.from({ length: count }, (_, index) => `${prefix}${index}`)

  test("lit la première page, supprime, et recommence jusqu'à ce que la liste soit vide", async () => {
    const first = keys(1000, "a")
    const second = keys(250, "b")
    read.listKeys
      .mockResolvedValueOnce(first)
      .mockResolvedValueOnce(second)
      .mockResolvedValueOnce([])
    write.deleteMany
      .mockResolvedValueOnce({ deleted: first, failed: [] })
      .mockResolvedValueOnce({ deleted: second, failed: [] })

    const result = await StorageServicesImpl.clear({ bucket: BUCKET })

    expect(result).toEqual({ bucket: BUCKET, deleted: 1250 })
    expect(read.listKeys).toHaveBeenCalledTimes(3)
    expect(read.listKeys).toHaveBeenCalledWith({
      bucket: BUCKET,
      limit: STORAGE_DELETE_BATCH_SIZE,
    })
    expect(write.deleteMany).toHaveBeenNthCalledWith(1, {
      bucket: BUCKET,
      keys: first,
    })
    expect(write.deleteMany).toHaveBeenNthCalledWith(2, {
      bucket: BUCKET,
      keys: second,
    })
  })

  test("un bucket déjà vide : 0, rien n'est supprimé", async () => {
    read.listKeys.mockResolvedValue([])

    await expect(
      StorageServicesImpl.clear({ bucket: BUCKET })
    ).resolves.toEqual({
      bucket: BUCKET,
      deleted: 0,
    })
    expect(write.deleteMany).not.toHaveBeenCalled()
  })

  test("ne vide que le bucket de l'application : tout autre nom est refusé sans rien lire", async () => {
    await expect(
      StorageServicesImpl.clear({ bucket: "un-autre-bucket" })
    ).rejects.toBeInstanceOf(BadRequest)
    expect(read.listKeys).not.toHaveBeenCalled()
    expect(write.deleteMany).not.toHaveBeenCalled()
  })

  test("ValidationError sans nom de bucket ou avec un nom invalide", async () => {
    for (const dto of [
      {},
      { bucket: "" },
      { bucket: "Majuscules" },
      undefined,
    ]) {
      await expect(
        StorageServicesImpl.clear(dto as never)
      ).rejects.toBeInstanceOf(ValidationError)
    }
    expect(read.listKeys).not.toHaveBeenCalled()
  })

  test("s'arrête sur un objet refusé au lieu de boucler (il reviendrait à chaque lecture)", async () => {
    read.listKeys.mockResolvedValue(["a", "b"])
    write.deleteMany.mockResolvedValue({
      deleted: ["a"],
      failed: [{ key: "b", message: "AccessDenied" }],
    })

    const error = await StorageServicesImpl.clear({ bucket: BUCKET }).catch(
      (e) => e
    )

    expect(error).toBeInstanceOf(BadGateway)
    expect(error.message).toBe("Impossible de vider le stockage.")
    expect(read.listKeys).toHaveBeenCalledTimes(1)
  })

  test("s'arrête si une suppression ne supprime rien (pas de boucle infinie)", async () => {
    read.listKeys.mockResolvedValue(["a"])
    write.deleteMany.mockResolvedValue({ deleted: [], failed: [] })

    await expect(
      StorageServicesImpl.clear({ bucket: BUCKET })
    ).rejects.toBeInstanceOf(BadGateway)
    expect(read.listKeys).toHaveBeenCalledTimes(1)
  })

  test("une panne de la liste ou de la suppression devient une erreur HTTP", async () => {
    read.listKeys.mockRejectedValueOnce(s3Error("InternalError"))
    await expect(
      StorageServicesImpl.clear({ bucket: BUCKET })
    ).rejects.toBeInstanceOf(BadGateway)

    read.listKeys.mockResolvedValueOnce(["a"])
    write.deleteMany.mockRejectedValueOnce(networkError("ECONNRESET"))
    await expect(
      StorageServicesImpl.clear({ bucket: BUCKET })
    ).rejects.toBeInstanceOf(ServiceUnavailable)
  })
})

describe("delete (le bucket)", () => {
  test("supprime le bucket de l'application", async () => {
    write.deleteBucket.mockResolvedValue(undefined)

    await expect(
      StorageServicesImpl.delete({ bucket: BUCKET })
    ).resolves.toBeUndefined()

    expect(write.deleteBucket).toHaveBeenCalledWith({ bucket: BUCKET })
  })

  test("ne supprime que le bucket de l'application", async () => {
    await expect(
      StorageServicesImpl.delete({ bucket: "un-autre-bucket" })
    ).rejects.toBeInstanceOf(BadRequest)
    expect(write.deleteBucket).not.toHaveBeenCalled()
  })

  test("Conflict si le bucket n'est pas vide : il faut le vider d'abord", async () => {
    write.deleteBucket.mockRejectedValue(s3Error("BucketNotEmpty"))

    const error = await StorageServicesImpl.delete({ bucket: BUCKET }).catch(
      (e) => e
    )

    expect(error).toBeInstanceOf(Conflict)
    expect(error.message).toBe("Le bucket n'est pas vide : videz-le d'abord.")
  })

  test("NotFound si le bucket n'existe pas", async () => {
    write.deleteBucket.mockRejectedValue(s3Error("NoSuchBucket"))

    await expect(
      StorageServicesImpl.delete({ bucket: BUCKET })
    ).rejects.toBeInstanceOf(NotFound)
  })

  test("tout autre échec : BadGateway ; stockage éteint : ServiceUnavailable", async () => {
    write.deleteBucket.mockRejectedValueOnce(s3Error("AccessDenied"))
    await expect(
      StorageServicesImpl.delete({ bucket: BUCKET })
    ).rejects.toBeInstanceOf(BadGateway)

    write.deleteBucket.mockRejectedValueOnce(networkError("ECONNREFUSED"))
    await expect(
      StorageServicesImpl.delete({ bucket: BUCKET })
    ).rejects.toBeInstanceOf(ServiceUnavailable)
  })

  test("ValidationError sans nom de bucket valide", async () => {
    await expect(
      StorageServicesImpl.delete({} as never)
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.deleteBucket).not.toHaveBeenCalled()
  })
})

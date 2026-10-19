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

// @vitest-environment node
import {
  DeleteBucketCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
} from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { S3_CLIENT } from "@/lib/s3-storage"

import { StorageReadRepositoriesImpl } from "../repositories/read"
import { StorageWriteRepositoriesImpl } from "../repositories/write"

vi.mock("@/lib/s3-storage", () => ({ S3_CLIENT: { send: vi.fn() } }))
vi.mock("@aws-sdk/s3-request-presigner", () => ({ getSignedUrl: vi.fn() }))

const send = vi.mocked(S3_CLIENT.send) as unknown as ReturnType<typeof vi.fn>
const sign = vi.mocked(getSignedUrl)

// La commande que le repository a envoyée au client S3.
const sentCommand = <T>(type: new (...args: never[]) => T) => {
  const command = send.mock.lastCall![0]
  expect(command).toBeInstanceOf(type)
  return command as T & { input: Record<string, unknown> }
}

beforeEach(() => {
  vi.resetAllMocks()
})

describe("StorageWriteRepositoriesImpl", () => {
  test("put : écrit le corps avec son type, rend l'empreinte sans guillemets", async () => {
    send.mockResolvedValue({ ETag: '"9e1f2b"' })
    const body = Buffer.from([1, 2, 3])

    const result = await StorageWriteRepositoriesImpl.put({
      bucket: "b",
      key: "a/b.png",
      body,
      contentType: "image/png",
    })

    expect(sentCommand(PutObjectCommand).input).toEqual({
      Bucket: "b",
      Key: "a/b.png",
      Body: body,
      ContentType: "image/png",
    })
    expect(result).toEqual({ etag: "9e1f2b" })
  })

  test("put : pas d'empreinte dans la réponse, `null`", async () => {
    send.mockResolvedValue({})
    await expect(
      StorageWriteRepositoriesImpl.put({
        bucket: "b",
        key: "a",
        body: "x",
        contentType: "text/plain",
      })
    ).resolves.toEqual({ etag: null })
  })

  test("delete : supprime l'objet nommé", async () => {
    send.mockResolvedValue({})

    await StorageWriteRepositoriesImpl.delete({ bucket: "b", key: "a/b.png" })

    expect(sentCommand(DeleteObjectCommand).input).toEqual({
      Bucket: "b",
      Key: "a/b.png",
    })
  })

  test("deleteMany : une requête pour toutes les clés, et ce qui est supprimé ou refusé", async () => {
    send.mockResolvedValue({
      Deleted: [{ Key: "a" }, { Key: "b" }],
      Errors: [
        { Key: "c", Code: "AccessDenied", Message: "Refusé" },
        { Key: "d", Code: "InternalError" },
      ],
    })

    const result = await StorageWriteRepositoriesImpl.deleteMany({
      bucket: "b",
      keys: ["a", "b", "c", "d"],
    })

    expect(send).toHaveBeenCalledTimes(1)
    expect(sentCommand(DeleteObjectsCommand).input).toEqual({
      Bucket: "b",
      Delete: {
        Objects: [{ Key: "a" }, { Key: "b" }, { Key: "c" }, { Key: "d" }],
        Quiet: false,
      },
    })
    expect(result).toEqual({
      deleted: ["a", "b"],
      failed: [
        { key: "c", message: "Refusé" },
        { key: "d", message: "InternalError" },
      ],
    })
  })

  test("deleteMany : une réponse sans `Deleted` ni `Errors` ne casse rien", async () => {
    send.mockResolvedValue({})
    await expect(
      StorageWriteRepositoriesImpl.deleteMany({ bucket: "b", keys: ["a"] })
    ).resolves.toEqual({ deleted: [], failed: [] })
  })

  test("deleteBucket : supprime le bucket", async () => {
    send.mockResolvedValue({})

    await StorageWriteRepositoriesImpl.deleteBucket({ bucket: "b" })

    expect(sentCommand(DeleteBucketCommand).input).toEqual({ Bucket: "b" })
  })

  describe("presignPut", () => {
    test("signe un PUT du type annoncé, le `Content-Type` signé, et rend les en-têtes à renvoyer", async () => {
      sign.mockResolvedValue("http://localhost:9000/b/a.png?sig")

      const result = await StorageWriteRepositoriesImpl.presignPut({
        bucket: "b",
        key: "a.png",
        expiresIn: 300,
        contentType: "image/png",
      })

      const [client, command, options] = sign.mock.lastCall!
      expect(client).toBe(S3_CLIENT)
      expect(command).toBeInstanceOf(PutObjectCommand)
      expect((command as PutObjectCommand).input).toEqual({
        Bucket: "b",
        Key: "a.png",
        ContentType: "image/png",
      })
      // Sans `signableHeaders`, le SDK ne signe pas `Content-Type` : le client enverrait le type qu'il veut.
      expect(options).toEqual({
        expiresIn: 300,
        signableHeaders: new Set(["content-type"]),
      })
      expect(result).toEqual({
        url: "http://localhost:9000/b/a.png?sig",
        headers: { "Content-Type": "image/png" },
      })
    })

    test("sans type annoncé : rien n'est signé en plus, aucun en-tête à renvoyer", async () => {
      sign.mockResolvedValue("http://localhost:9000/b/a.bin?sig")

      const result = await StorageWriteRepositoriesImpl.presignPut({
        bucket: "b",
        key: "a.bin",
        expiresIn: 900,
      })

      expect(sign.mock.lastCall![2]).toEqual({
        expiresIn: 900,
        signableHeaders: undefined,
      })
      expect(result.headers).toEqual({})
    })
  })
})

describe("StorageReadRepositoriesImpl", () => {
  test("presignGet : signe un GET de l'objet, pour la durée demandée", async () => {
    sign.mockResolvedValue("http://localhost:9000/b/a.png?sig")

    const url = await StorageReadRepositoriesImpl.presignGet({
      bucket: "b",
      key: "a.png",
      expiresIn: 60,
    })

    const [client, command, options] = sign.mock.lastCall!
    expect(client).toBe(S3_CLIENT)
    expect(command).toBeInstanceOf(GetObjectCommand)
    expect((command as GetObjectCommand).input).toEqual({
      Bucket: "b",
      Key: "a.png",
    })
    expect(options).toEqual({ expiresIn: 60 })
    expect(url).toBe("http://localhost:9000/b/a.png?sig")
  })

  describe("getObject", () => {
    // Le corps que le SDK rend : un flux Node, dont `transformToWebStream` tire un flux Web.
    const sdkBody = () => {
      const web = new ReadableStream<Uint8Array>()
      return { web, body: { transformToWebStream: () => web } }
    }

    test("lit tout l'objet en flux : taille, empreinte sans guillemets, pas de plage", async () => {
      const { web, body } = sdkBody()
      send.mockResolvedValue({
        Body: body,
        ContentLength: 5_242_880,
        ETag: '"9e1f2b"',
      })

      const file = await StorageReadRepositoriesImpl.getObject({
        bucket: "b",
        key: "photos/a.mp4",
      })

      const command = sentCommand(GetObjectCommand)
      expect(command.input).toEqual({ Bucket: "b", Key: "photos/a.mp4" })
      expect(file).toEqual({
        body: web,
        size: 5_242_880,
        contentRange: null,
        etag: "9e1f2b",
      })
    })

    test("une plage : elle part telle quelle à S3, et `ContentRange` dit ce qui est servi", async () => {
      const { web, body } = sdkBody()
      send.mockResolvedValue({
        Body: body,
        ContentLength: 1024,
        ContentRange: "bytes 0-1023/5242880",
      })

      const file = await StorageReadRepositoriesImpl.getObject({
        bucket: "b",
        key: "photos/a.mp4",
        range: "bytes=0-1023",
      })

      expect(sentCommand(GetObjectCommand).input).toMatchObject({
        Range: "bytes=0-1023",
      })
      expect(file).toEqual({
        body: web,
        size: 1024,
        contentRange: "bytes 0-1023/5242880",
        etag: null,
      })
    })

    test("le signal d'annulation est donné au client S3 : la lecture s'arrête quand le client s'en va", async () => {
      send.mockResolvedValue({ Body: sdkBody().body, ContentLength: 1 })
      const signal = new AbortController().signal

      await StorageReadRepositoriesImpl.getObject({
        bucket: "b",
        key: "a",
        signal,
      })

      expect(send.mock.lastCall![1]).toEqual({ abortSignal: signal })
    })

    test("`null` quand S3 répond « introuvable » (NoSuchKey, NotFound ou 404)", async () => {
      for (const error of [
        Object.assign(new Error("x"), { name: "NoSuchKey" }),
        Object.assign(new Error("x"), { name: "NotFound" }),
        Object.assign(new Error("x"), { $metadata: { httpStatusCode: 404 } }),
      ]) {
        send.mockRejectedValueOnce(error)
        await expect(
          StorageReadRepositoriesImpl.getObject({ bucket: "b", key: "nope" })
        ).resolves.toBeNull()
      }
    })

    test("toute autre erreur est relancée telle quelle (`InvalidRange` : c'est le service qui la traduit)", async () => {
      const invalidRange = Object.assign(new Error("x"), {
        name: "InvalidRange",
      })
      send.mockRejectedValue(invalidRange)
      await expect(
        StorageReadRepositoriesImpl.getObject({
          bucket: "b",
          key: "a",
          range: "bytes=9999999-",
        })
      ).rejects.toBe(invalidRange)
    })

    test("une réponse sans corps est une erreur, pas un fichier vide", async () => {
      send.mockResolvedValue({ ContentLength: 0 })
      await expect(
        StorageReadRepositoriesImpl.getObject({ bucket: "b", key: "a" })
      ).rejects.toThrow()
    })
  })

  test("listKeys : la première page, au plus `limit` clés", async () => {
    send.mockResolvedValue({
      Contents: [{ Key: "a" }, { Key: "b/c" }, { Size: 3 }],
    })

    const keys = await StorageReadRepositoriesImpl.listKeys({
      bucket: "b",
      limit: 1000,
    })

    expect(sentCommand(ListObjectsV2Command).input).toEqual({
      Bucket: "b",
      MaxKeys: 1000,
    })
    // Un élément sans clé est ignoré.
    expect(keys).toEqual(["a", "b/c"])
  })

  test("listKeys : un bucket vide (pas de `Contents`) rend une liste vide", async () => {
    send.mockResolvedValue({})
    await expect(
      StorageReadRepositoriesImpl.listKeys({ bucket: "b", limit: 10 })
    ).resolves.toEqual([])
  })

  test("exists : un HeadObject sur la clé, vrai si S3 répond", async () => {
    send.mockResolvedValue({ ContentLength: 3 })

    await expect(
      StorageReadRepositoriesImpl.exists({ bucket: "b", key: "a/b.png" })
    ).resolves.toBe(true)

    expect(sentCommand(HeadObjectCommand).input).toEqual({
      Bucket: "b",
      Key: "a/b.png",
    })
  })

  test("exists : faux quand S3 répond « introuvable » (NotFound, NoSuchKey ou 404)", async () => {
    for (const error of [
      Object.assign(new Error("x"), { name: "NotFound" }),
      Object.assign(new Error("x"), { name: "NoSuchKey" }),
      Object.assign(new Error("x"), {
        name: "UnknownError",
        $metadata: { httpStatusCode: 404 },
      }),
    ]) {
      send.mockRejectedValueOnce(error)
      await expect(
        StorageReadRepositoriesImpl.exists({ bucket: "b", key: "a" })
      ).resolves.toBe(false)
    }
  })

  test("exists : toute autre erreur est relancée, ce n'est pas « absent »", async () => {
    const denied = Object.assign(new Error("x"), {
      name: "AccessDenied",
      $metadata: { httpStatusCode: 403 },
    })
    send.mockRejectedValueOnce(denied)
    await expect(
      StorageReadRepositoriesImpl.exists({ bucket: "b", key: "a" })
    ).rejects.toBe(denied)

    const down = Object.assign(new TypeError("fetch failed"), {
      cause: { code: "ECONNREFUSED" },
    })
    send.mockRejectedValueOnce(down)
    await expect(
      StorageReadRepositoriesImpl.exists({ bucket: "b", key: "a" })
    ).rejects.toBe(down)
  })
})

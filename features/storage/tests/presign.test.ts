// @vitest-environment node
import { describe, expect, test, vi } from "vitest"

import { S3_CLIENT } from "@/lib/s3-storage"

import { StorageReadRepositoriesImpl } from "../repositories/read"
import { StorageWriteRepositoriesImpl } from "../repositories/write"

// Le vrai client S3 et le vrai signeur, sans réseau : signer une adresse se calcule avec la clé secrète.
// Ces tests gardent ce que la configuration de `lib/s3-storage.ts` et du repository garantissent à un
// navigateur qui enverra le fichier : l'URL qu'il reçoit doit pouvoir être utilisée telle quelle.
vi.mock("@/core/env", () => ({
  ENV: {
    S3_ENDPOINT: "http://localhost:9000",
    S3_REGION: "us-east-1",
    S3_ACCESS_KEY: "cle-publique",
    S3_SECRET_KEY: "cle-secrete",
    S3_BUCKET: "dynasty8-test",
  },
}))

const signedHeaders = (url: string) =>
  new URL(url).searchParams.get("X-Amz-SignedHeaders")
const paramNames = (url: string) => [...new URL(url).searchParams.keys()]

describe("le client S3", () => {
  test("ne calcule une somme de contrôle que quand l'opération l'exige", async () => {
    // Par défaut (WHEN_SUPPORTED), le SDK ajoute un CRC32 aux URL pré-signées : un navigateur, qui envoie un
    // autre corps que celui sur lequel il a été calculé, voit son envoi refusé par S3 et R2.
    await expect(S3_CLIENT.config.requestChecksumCalculation()).resolves.toBe(
      "WHEN_REQUIRED"
    )
    await expect(S3_CLIENT.config.responseChecksumValidation()).resolves.toBe(
      "WHEN_REQUIRED"
    )
  })

  test("adresse les objets par le chemin (`/bucket/clé`), comme MinIO l'exige", async () => {
    expect(S3_CLIENT.config.forcePathStyle).toBe(true)
    const { url } = await StorageWriteRepositoriesImpl.presignPut({
      bucket: "dynasty8-test",
      key: "properties/p1/photo.jpg",
      expiresIn: 60,
    })
    expect(
      url.startsWith(
        "http://localhost:9000/dynasty8-test/properties/p1/photo.jpg?"
      )
    ).toBe(true)
  })
})

describe("l'URL d'envoi (presignPut)", () => {
  test("ne réclame aucune somme de contrôle", async () => {
    const { url } = await StorageWriteRepositoriesImpl.presignPut({
      bucket: "dynasty8-test",
      key: "a.png",
      expiresIn: 60,
      contentType: "image/png",
    })

    expect(paramNames(url).filter((name) => /checksum/i.test(name))).toEqual([])
  })

  test("signe le Content-Type annoncé : un autre type que celui-là est refusé par le stockage", async () => {
    const { url, headers } = await StorageWriteRepositoriesImpl.presignPut({
      bucket: "dynasty8-test",
      key: "a.png",
      expiresIn: 60,
      contentType: "image/png",
    })

    expect(signedHeaders(url)).toBe("content-type;host")
    expect(headers).toEqual({ "Content-Type": "image/png" })
  })

  test("sans type annoncé, seul l'hôte est signé", async () => {
    const { url, headers } = await StorageWriteRepositoriesImpl.presignPut({
      bucket: "dynasty8-test",
      key: "a.bin",
      expiresIn: 60,
    })

    expect(signedHeaders(url)).toBe("host")
    expect(headers).toEqual({})
  })

  test("porte sa durée de validité", async () => {
    const { url } = await StorageWriteRepositoriesImpl.presignPut({
      bucket: "dynasty8-test",
      key: "a.png",
      expiresIn: 321,
    })
    expect(new URL(url).searchParams.get("X-Amz-Expires")).toBe("321")
  })
})

describe("l'URL de lecture (presignGet)", () => {
  test("ne réclame aucune somme de contrôle et ne signe que l'hôte", async () => {
    const url = await StorageReadRepositoriesImpl.presignGet({
      bucket: "dynasty8-test",
      key: "a.png",
      expiresIn: 60,
    })

    expect(paramNames(url).filter((name) => /checksum/i.test(name))).toEqual([])
    expect(signedHeaders(url)).toBe("host")
    expect(new URL(url).searchParams.get("X-Amz-Expires")).toBe("60")
  })
})

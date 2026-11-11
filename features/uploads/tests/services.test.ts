// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { S3_STORAGE_PREFIXES } from "@/core/storage"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { UnauthenticatedError, ValidationError } from "@/lib/errors"

import { UPLOAD_MAX_SIZE, UPLOAD_NAME_MAX_LENGTH } from "../dto/schema"
import { UploadsWriteRepositoriesImpl } from "../repositories/write"
import { UploadsServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requireUser: vi.fn() },
}))
vi.mock("../repositories/write", () => ({
  UploadsWriteRepositoriesImpl: { save: vi.fn() },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const write = vi.mocked(UploadsWriteRepositoriesImpl)

const NOW = new Date("2026-10-19T12:00:00Z")
const PICTURES = S3_STORAGE_PREFIXES.pictures

const file = (content: BlobPart, type: string, name: string) =>
  new File([content], name, { type })

// Ce que la route passe au service : le fichier et son dossier de destination.
const receive = (sent: File, prefix: string = PICTURES) =>
  UploadsServicesImpl.receive({ file: sent, prefix } as never)

beforeEach(() => {
  vi.resetAllMocks()
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
  accounts.requireUser.mockResolvedValue({} as never)
  write.save.mockImplementation(async ({ timestamp, extension }) => ({
    key: `${timestamp}.${extension}`,
    savedPath: `${timestamp}/${timestamp}.${extension}`,
  }))
})

afterEach(() => {
  vi.useRealTimers()
})

describe("receive", () => {
  test("pose le fichier avec la milliseconde de réception, ses octets et son extension, et rend sa clé de stockage", async () => {
    const uploaded = await receive(file("abc", "image/png", "salon.png"))

    expect(write.save).toHaveBeenCalledTimes(1)
    const input = write.save.mock.calls[0][0]
    expect(input.timestamp).toBe(NOW.getTime())
    expect(input.extension).toBe("png")
    expect(Buffer.from(input.bytes).toString()).toBe("abc")

    const stamp = NOW.getTime()
    expect(uploaded).toEqual({
      key: `photos/${stamp}.png`,
      originalName: "salon.png",
      size: 3,
      mimetype: "image/png",
      extension: "png",
      savedPath: `${stamp}/${stamp}.png`,
    })
  })

  test("la clé de stockage est « {dossier}/{timestamp}.{extension} », pour chaque dossier de S3_STORAGE_PREFIXES", async () => {
    const stamp = NOW.getTime()
    for (const prefix of Object.values(S3_STORAGE_PREFIXES)) {
      const uploaded = await receive(file("x", "image/jpeg", "a.jpg"), prefix)
      expect(uploaded.key).toBe(`${prefix}/${stamp}.jpg`)
    }
  })

  test("le dossier ne change rien au chemin sur le disque", async () => {
    const stamp = NOW.getTime()
    const uploaded = await receive(
      file("x", "image/jpeg", "a.jpg"),
      S3_STORAGE_PREFIXES.documents
    )

    expect(uploaded.savedPath).toBe(`${stamp}/${stamp}.jpg`)
    expect(write.save.mock.calls[0][0]).not.toHaveProperty("prefix")
  })

  test("un WebP est reçu : son extension est « webp », la clé aussi", async () => {
    const uploaded = await receive(file("abc", "image/webp", "salon.webp"))

    expect(write.save.mock.calls[0][0].extension).toBe("webp")
    expect(uploaded.key).toBe(`photos/${NOW.getTime()}.webp`)
    expect(uploaded.extension).toBe("webp")
    expect(uploaded.mimetype).toBe("image/webp")
  })

  test("l'extension vient du type vérifié, pas du nom : « evil.php » en image/jpeg s'écrit « .jpg »", async () => {
    const uploaded = await receive(file("x", "image/jpeg", "evil.php"))

    expect(write.save.mock.calls[0][0].extension).toBe("jpg")
    expect(uploaded.key).toMatch(/\.jpg$/)
    expect(uploaded.originalName).toBe("evil.php")
  })

  test("rend le nom d'origine sans dossier, sans espace au bord, borné", async () => {
    const names = [
      ["C:\\fakepath\\photo.jpg", "photo.jpg"],
      ["../../etc/photo.jpg", "photo.jpg"],
      ["  salon.jpg  ", "salon.jpg"],
      ["a".repeat(400) + ".jpg", "a".repeat(UPLOAD_NAME_MAX_LENGTH)],
    ] as const
    for (const [sent, expected] of names) {
      const uploaded = await receive(file("x", "image/jpeg", sent))
      expect(uploaded.originalName).toBe(expected)
    }
  })

  test("sans utilisateur connecté, lève UnauthenticatedError avant de lire ou de valider quoi que ce soit", async () => {
    accounts.requireUser.mockRejectedValue(new UnauthenticatedError())

    await expect(
      receive(file("x", "image/png", "a.png"))
    ).rejects.toBeInstanceOf(UnauthenticatedError)
    await expect(
      UploadsServicesImpl.receive({ file: "pas un fichier" } as never)
    ).rejects.toBeInstanceOf(UnauthenticatedError)
    expect(write.save).not.toHaveBeenCalled()
  })

  test("refuse un fichier ou un dossier invalide par une ValidationError, sans rien écrire", async () => {
    const png = file("x", "image/png", "a.png")
    const invalid = [
      {},
      { prefix: PICTURES },
      { file: "photo.jpg", prefix: PICTURES },
      { file: file("", "image/png", "a.png"), prefix: PICTURES },
      {
        file: file(new Uint8Array(UPLOAD_MAX_SIZE + 1), "image/png", "a.png"),
        prefix: PICTURES,
      },
      { file: file("x", "application/pdf", "a.pdf"), prefix: PICTURES },
      { file: png },
      { file: png, prefix: "inconnu" },
      { file: png, prefix: "../photos" },
    ]
    for (const dto of invalid) {
      await expect(
        UploadsServicesImpl.receive(dto as never)
      ).rejects.toBeInstanceOf(ValidationError)
    }
    expect(write.save).not.toHaveBeenCalled()
  })

  test("laisse remonter une panne du disque telle quelle (le gestionnaire d'API en fait une 500 sans détail)", async () => {
    const failure = Object.assign(new Error("EACCES: /srv/chunk"), {
      code: "EACCES",
    })
    write.save.mockRejectedValue(failure)

    await expect(receive(file("x", "image/png", "a.png"))).rejects.toBe(failure)
  })
})

// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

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

const file = (content: BlobPart, type: string, name: string) =>
  new File([content], name, { type })

beforeEach(() => {
  vi.resetAllMocks()
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
  accounts.requireUser.mockResolvedValue({} as never)
  write.save.mockImplementation(async ({ timestamp, extension }) => ({
    key: `${timestamp}/${timestamp}.${extension}`,
  }))
})

afterEach(() => {
  vi.useRealTimers()
})

describe("receive", () => {
  test("pose le fichier avec la milliseconde de réception, ses octets et son extension, et rend sa clé", async () => {
    const uploaded = await UploadsServicesImpl.receive({
      file: file("abc", "image/png", "salon.png"),
    })

    expect(write.save).toHaveBeenCalledTimes(1)
    const input = write.save.mock.calls[0][0]
    expect(input.timestamp).toBe(NOW.getTime())
    expect(input.extension).toBe("png")
    expect(Buffer.from(input.bytes).toString()).toBe("abc")

    const stamp = NOW.getTime()
    expect(uploaded).toEqual({
      key: `${stamp}/${stamp}.png`,
      originalName: "salon.png",
      size: 3,
      mimetype: "image/png",
      extension: "png",
    })
  })

  test("l'extension vient du type vérifié, pas du nom : « evil.php » en image/jpeg s'écrit « .jpg »", async () => {
    const uploaded = await UploadsServicesImpl.receive({
      file: file("x", "image/jpeg", "evil.php"),
    })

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
      const uploaded = await UploadsServicesImpl.receive({
        file: file("x", "image/jpeg", sent),
      })
      expect(uploaded.originalName).toBe(expected)
    }
  })

  test("sans utilisateur connecté, lève UnauthenticatedError avant de lire ou de valider quoi que ce soit", async () => {
    accounts.requireUser.mockRejectedValue(new UnauthenticatedError())

    await expect(
      UploadsServicesImpl.receive({ file: file("x", "image/png", "a.png") })
    ).rejects.toBeInstanceOf(UnauthenticatedError)
    await expect(
      UploadsServicesImpl.receive({ file: "pas un fichier" } as never)
    ).rejects.toBeInstanceOf(UnauthenticatedError)
    expect(write.save).not.toHaveBeenCalled()
  })

  test("refuse un fichier invalide par une ValidationError, sans rien écrire", async () => {
    const invalid = [
      {},
      { file: "photo.jpg" },
      { file: file("", "image/png", "a.png") },
      { file: file(new Uint8Array(UPLOAD_MAX_SIZE + 1), "image/png", "a.png") },
      { file: file("x", "application/pdf", "a.pdf") },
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

    await expect(
      UploadsServicesImpl.receive({ file: file("x", "image/png", "a.png") })
    ).rejects.toBe(failure)
  })
})

// @vitest-environment node
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { NextRequest } from "next/server"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { ENV } from "@/core/env"
import { S3_STORAGE_PREFIXES } from "@/core/storage"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { UnauthenticatedError } from "@/lib/errors"

import { POST } from "../upload/pictures/route"

// Le parcours complet d'un envoi, sans rien simuler de la réception : la route lit le multipart et le
// dossier de l'adresse, le vrai service valide, le vrai repository écrit sur le disque (un dossier
// temporaire). Seuls la session et le dossier d'attente sont remplacés.
vi.mock("@/core/env", () => ({ ENV: { UPLOAD_CHUNK_DIR: "" } }))
vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requireUser: vi.fn() },
}))

const accounts = vi.mocked(AccountsServicesImpl)

let sandbox: string
let chunk: string

const upload = (
  file: File | string,
  query = `?prefix=${S3_STORAGE_PREFIXES.pictures}`
) => {
  const form = new FormData()
  form.append("name", "photo")
  form.append("file", file)
  return new NextRequest(`http://localhost/api/v1/upload${query}`, {
    method: "POST",
    body: form,
  })
}

const png = () => new File(["x"], "a.png", { type: "image/png" })

beforeEach(async () => {
  vi.spyOn(console, "error").mockImplementation(() => {})
  accounts.requireUser.mockResolvedValue({} as never)
  sandbox = await mkdtemp(path.join(tmpdir(), "upload-flow-"))
  chunk = path.join(sandbox, "chunk")
  // Le dossier d'attente se résout depuis la racine du projet : ici, le dossier temporaire.
  vi.spyOn(process, "cwd").mockReturnValue(sandbox)
  ENV.UPLOAD_CHUNK_DIR = "chunk"
})

afterEach(async () => {
  vi.restoreAllMocks()
  await rm(sandbox, { recursive: true, force: true })
})

describe("POST /upload, de bout en bout", () => {
  test("écrit le fichier à chunk/{timestamp}/{timestamp}.jpg et rend la clé de stockage « photos/{timestamp}.jpg »", async () => {
    const response = await POST(
      upload(
        new File(["contenu de la photo"], "Mon Salon.JPG", {
          type: "image/jpeg",
        })
      )
    )

    expect(response.status).toBe(201)
    const body = await response.json()
    expect(body).toEqual({
      key: expect.stringMatching(/^photos\/\d{13}\.jpg$/),
      originalName: "Mon Salon.JPG",
      size: 19,
      mimetype: "image/jpeg",
      extension: "jpg",
    })
    // Le timestamp de la clé est celui du dossier et du fichier sur le disque.
    const stamp = /\/(\d+)\.jpg$/.exec(body.key)?.[1]
    expect(await readdir(chunk)).toEqual([stamp])
    expect(
      await readFile(path.join(chunk, `${stamp}/${stamp}.jpg`), "utf8")
    ).toBe("contenu de la photo")
  })

  test("chaque dossier de S3_STORAGE_PREFIXES se retrouve en tête de la clé", async () => {
    for (const prefix of Object.values(S3_STORAGE_PREFIXES)) {
      const response = await POST(upload(png(), `?prefix=${prefix}`))

      expect(response.status).toBe(201)
      expect((await response.json()).key).toMatch(
        new RegExp(`^${prefix}/\\d{13}\\.png$`)
      )
    }
  })

  test("trois fichiers envoyés d'un coup obtiennent trois clés différentes", async () => {
    const responses = await Promise.all(
      ["a", "b", "c"].map((name) =>
        POST(upload(new File([name], `${name}.png`, { type: "image/png" })))
      )
    )

    const keys = await Promise.all(
      responses.map(async (response) => (await response.json()).key)
    )
    expect(new Set(keys).size).toBe(3)
    expect(await readdir(chunk)).toHaveLength(3)
  })

  test("un dossier manquant ou inconnu répond 400 et n'écrit rien", async () => {
    for (const [query, message] of [
      ["", "Dossier de stockage manquant."],
      ["?prefix=", "Dossier de stockage inconnu."],
      ["?prefix=photo", "Dossier de stockage inconnu."],
      ["?prefix=../etc", "Dossier de stockage inconnu."],
      ["?prefix=photos/../documents", "Dossier de stockage inconnu."],
    ]) {
      const response = await POST(upload(png(), query))

      expect(response.status).toBe(400)
      expect((await response.json()).message).toBe(message)
    }
    await expect(readdir(chunk)).rejects.toThrow()
  })

  test("un format refusé répond 400 et n'écrit rien", async () => {
    const response = await POST(
      upload(new File(["GIF89a"], "anim.gif", { type: "image/gif" }))
    )

    expect(response.status).toBe(400)
    expect((await response.json()).message).toBe(
      "Format non accepté : JPG ou PNG uniquement."
    )
    await expect(readdir(chunk)).rejects.toThrow()
  })

  test("un champ « file » qui est du texte répond 400 : « Aucun fichier reçu. »", async () => {
    const response = await POST(upload("photo.jpg"))

    expect(response.status).toBe(400)
    expect((await response.json()).message).toBe("Aucun fichier reçu.")
  })

  test("sans session, répond 401 et n'écrit rien", async () => {
    accounts.requireUser.mockRejectedValue(new UnauthenticatedError())

    const response = await POST(upload(png()))

    expect(response.status).toBe(401)
    await expect(readdir(chunk)).rejects.toThrow()
  })
})

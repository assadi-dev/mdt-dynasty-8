// @vitest-environment node
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { NextRequest } from "next/server"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { ENV } from "@/core/env"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { UnauthenticatedError } from "@/lib/errors"

import { POST } from "../upload/route"

// Le parcours complet d'un envoi, sans rien simuler de la réception : la route lit le multipart, le vrai
// service valide, le vrai repository écrit sur le disque (un dossier temporaire). Seuls la session et le
// chemin du dossier d'attente sont remplacés.
vi.mock("@/core/env", () => ({ ENV: { UPLOAD_CHUNK_DIR: "" } }))
vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requireUser: vi.fn() },
}))

const accounts = vi.mocked(AccountsServicesImpl)

let sandbox: string

const upload = (file: File | string) => {
  const form = new FormData()
  form.append("name", "photo")
  form.append("file", file)
  return new NextRequest("http://localhost/api/v1/upload", {
    method: "POST",
    body: form,
  })
}

beforeEach(async () => {
  vi.spyOn(console, "error").mockImplementation(() => {})
  accounts.requireUser.mockResolvedValue({} as never)
  sandbox = await mkdtemp(path.join(tmpdir(), "upload-flow-"))
  ENV.UPLOAD_CHUNK_DIR = path.join(sandbox, "chunk")
})

afterEach(async () => {
  vi.restoreAllMocks()
  await rm(sandbox, { recursive: true, force: true })
})

describe("POST /upload, de bout en bout", () => {
  test("écrit le fichier à chunk/{timestamp}/{timestamp}.jpg et rend la clé", async () => {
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
      key: expect.stringMatching(/^(\d{13})\/\1\.jpg$/),
      originalName: "Mon Salon.JPG",
      size: 19,
      mimetype: "image/jpeg",
      extension: "jpg",
    })
    expect(
      await readFile(path.join(ENV.UPLOAD_CHUNK_DIR, body.key), "utf8")
    ).toBe("contenu de la photo")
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
    expect(await readdir(ENV.UPLOAD_CHUNK_DIR)).toHaveLength(3)
  })

  test("un format refusé répond 400 et n'écrit rien", async () => {
    const response = await POST(
      upload(new File(["GIF89a"], "anim.gif", { type: "image/gif" }))
    )

    expect(response.status).toBe(400)
    expect((await response.json()).message).toBe(
      "Format non accepté : JPG ou PNG uniquement."
    )
    await expect(readdir(ENV.UPLOAD_CHUNK_DIR)).rejects.toThrow()
  })

  test("un champ « file » qui est du texte répond 400 : « Aucun fichier reçu. »", async () => {
    const response = await POST(upload("photo.jpg"))

    expect(response.status).toBe(400)
    expect((await response.json()).message).toBe("Aucun fichier reçu.")
  })

  test("sans session, répond 401 et n'écrit rien", async () => {
    accounts.requireUser.mockRejectedValue(new UnauthenticatedError())

    const response = await POST(
      upload(new File(["x"], "a.png", { type: "image/png" }))
    )

    expect(response.status).toBe(401)
    await expect(readdir(ENV.UPLOAD_CHUNK_DIR)).rejects.toThrow()
  })
})

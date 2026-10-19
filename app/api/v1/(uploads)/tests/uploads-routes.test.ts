// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { S3_STORAGE_PREFIXES } from "@/core/storage"
import { UploadsServicesImpl } from "@/features/uploads/services"
import {
  ERROR_REASON,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"
import { z } from "zod"

import { POST } from "../upload/pictures/route"

vi.mock("@/features/uploads/services", () => ({
  UploadsServicesImpl: { receive: vi.fn() },
}))

const uploads = vi.mocked(UploadsServicesImpl)

// Ce que rend le service : la clé de stockage, et le chemin sur le disque que la route garde pour elle.
const uploaded = {
  key: "photos/1760875200000.jpg",
  originalName: "salon.jpg",
  size: 3,
  mimetype: "image/jpeg",
  extension: "jpg",
  savedPath: "1760875200000/1760875200000.jpg",
}
const { savedPath: _savedPath, ...published } = uploaded

const PICTURES = S3_STORAGE_PREFIXES.pictures

const upload = (
  body: BodyInit | null,
  {
    headers,
    query = `?prefix=${PICTURES}`,
  }: { headers?: HeadersInit; query?: string } = {}
) =>
  new NextRequest(`http://localhost/api/v1/upload${query}`, {
    method: "POST",
    body,
    headers,
  })

function formWith(entries: Record<string, string | File>) {
  const form = new FormData()
  for (const [name, value] of Object.entries(entries)) form.append(name, value)
  return form
}

const png = () => new File(["x"], "a.png", { type: "image/png" })

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("POST /upload", () => {
  test("passe le champ « file » et le dossier de l'adresse au service, et répond 201 avec la clé de stockage", async () => {
    uploads.receive.mockResolvedValue(uploaded)
    const photo = new File(["abc"], "salon.jpg", { type: "image/jpeg" })

    const response = await POST(
      upload(formWith({ name: "salon.jpg", type: "image/jpeg", file: photo }))
    )

    expect(response.status).toBe(201)
    expect(await response.json()).toEqual(published)
    const sent = uploads.receive.mock.calls[0][0] as unknown as {
      file: File
      name: string
      prefix: string
    }
    expect(sent.prefix).toBe("photos")
    expect(sent.name).toBe("salon.jpg")
    // Le fichier arrive au service comme un vrai `File` (c'est ce que le validator exige).
    expect(sent.file).toBeInstanceOf(File)
    expect(sent.file.name).toBe("salon.jpg")
    expect(sent.file.type).toBe("image/jpeg")
    expect(await sent.file.text()).toBe("abc")
  })

  test("ne rend pas le chemin du fichier sur le disque du serveur", async () => {
    uploads.receive.mockResolvedValue(uploaded)

    const response = await POST(upload(formWith({ file: png() })))

    const body = await response.json()
    expect(body).not.toHaveProperty("savedPath")
    expect(JSON.stringify(body)).not.toContain(uploaded.savedPath)
  })

  test("le dossier ne se donne que par l'adresse : un champ « prefix » du formulaire est ignoré", async () => {
    uploads.receive.mockResolvedValue(uploaded)

    await POST(upload(formWith({ file: png(), prefix: "documents" })))
    expect(uploads.receive.mock.calls[0][0]).toMatchObject({ prefix: "photos" })

    await POST(
      upload(formWith({ file: png(), prefix: "documents" }), { query: "" })
    )
    expect(uploads.receive.mock.calls[1][0]).toMatchObject({
      prefix: undefined,
    })
  })

  test("transmet tel quel un dossier inconnu : c'est le service qui le refuse", async () => {
    uploads.receive.mockResolvedValue(uploaded)

    await POST(upload(formWith({ file: png() }), { query: "?prefix=../etc" }))

    expect(uploads.receive.mock.calls[0][0]).toMatchObject({
      prefix: "../etc",
    })
  })

  test("un corps qui n'est pas un formulaire répond 400, sans appeler le service", async () => {
    for (const request of [
      upload(JSON.stringify({ file: "x" }), {
        headers: { "Content-Type": "application/json" },
      }),
      upload("pas un formulaire", {
        headers: { "Content-Type": "text/plain" },
      }),
      upload(null),
    ]) {
      const response = await POST(request)
      expect(response.status).toBe(400)
      expect(await response.json()).toEqual({
        message: "Corps de requête invalide.",
      })
    }
    expect(uploads.receive).not.toHaveBeenCalled()
  })

  test("un dossier manquant ou inconnu, refusé par le service, répond 400 avec son message et la raison de validation", async () => {
    uploads.receive.mockRejectedValue(
      new ValidationError(
        new z.ZodError([
          {
            code: "custom",
            path: ["prefix"],
            message: "Dossier de stockage inconnu.",
          },
        ])
      )
    )

    const response = await POST(
      upload(formWith({ file: png() }), { query: "?prefix=nimporte" })
    )

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({
      message: "Dossier de stockage inconnu.",
      reason: ERROR_REASON.validation,
    })
  })

  test("un fichier refusé par le service répond 400 avec son message et la raison de validation", async () => {
    uploads.receive.mockRejectedValue(
      new ValidationError(
        new z.ZodError([
          {
            code: "custom",
            path: ["file"],
            message: "Format non accepté : JPG ou PNG uniquement.",
          },
        ])
      )
    )

    const response = await POST(
      upload(
        formWith({ file: new File(["x"], "a.gif", { type: "image/gif" }) })
      )
    )

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({
      message: "Format non accepté : JPG ou PNG uniquement.",
      reason: ERROR_REASON.validation,
    })
  })

  test("sans session, répond 401", async () => {
    uploads.receive.mockRejectedValue(new UnauthenticatedError())

    const response = await POST(upload(formWith({ file: png() })))

    expect(response.status).toBe(401)
    expect((await response.json()).reason).toBe(ERROR_REASON.unauthenticated)
  })

  test("une panne du disque répond 500 sans le chemin ni le message de l'erreur", async () => {
    uploads.receive.mockRejectedValue(
      new Error("EACCES: /srv/chunk/1760875200000")
    )

    const response = await POST(upload(formWith({ file: png() })))

    expect(response.status).toBe(500)
    expect(JSON.stringify(await response.json())).not.toContain("/srv/chunk")
  })
})

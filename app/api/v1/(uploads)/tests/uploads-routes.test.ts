// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { UploadsServicesImpl } from "@/features/uploads/services"
import {
  ERROR_REASON,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"
import { z } from "zod"

import { POST } from "../upload/route"

vi.mock("@/features/uploads/services", () => ({
  UploadsServicesImpl: { receive: vi.fn() },
}))

const uploads = vi.mocked(UploadsServicesImpl)

const uploaded = {
  key: "1760875200000/1760875200000.jpg",
  originalName: "salon.jpg",
  size: 3,
  mimetype: "image/jpeg",
  extension: "jpg",
}

const upload = (body: BodyInit | null, headers?: HeadersInit) =>
  new NextRequest("http://localhost/api/v1/upload", {
    method: "POST",
    body,
    headers,
  })

function formWith(entries: Record<string, string | File>) {
  const form = new FormData()
  for (const [name, value] of Object.entries(entries)) form.append(name, value)
  return form
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("POST /upload", () => {
  test("passe le champ « file » au service (avec les autres champs d'Uppy) et répond 201 avec la clé", async () => {
    uploads.receive.mockResolvedValue(uploaded)
    const photo = new File(["abc"], "salon.jpg", { type: "image/jpeg" })

    const response = await POST(
      upload(formWith({ name: "salon.jpg", type: "image/jpeg", file: photo }))
    )

    expect(response.status).toBe(201)
    expect(await response.json()).toEqual(uploaded)
    const sent = uploads.receive.mock.calls[0][0] as unknown as {
      file: File
      name: string
    }
    expect(sent.name).toBe("salon.jpg")
    // Le fichier arrive au service comme un vrai `File` (c'est ce que le validator exige).
    expect(sent.file).toBeInstanceOf(File)
    expect(sent.file.name).toBe("salon.jpg")
    expect(sent.file.type).toBe("image/jpeg")
    expect(await sent.file.text()).toBe("abc")
  })

  test("un corps qui n'est pas un formulaire répond 400, sans appeler le service", async () => {
    for (const request of [
      upload(JSON.stringify({ file: "x" }), {
        "Content-Type": "application/json",
      }),
      upload("pas un formulaire", { "Content-Type": "text/plain" }),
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

    const response = await POST(
      upload(
        formWith({ file: new File(["x"], "a.png", { type: "image/png" }) })
      )
    )

    expect(response.status).toBe(401)
    expect((await response.json()).reason).toBe(ERROR_REASON.unauthenticated)
  })

  test("une panne du disque répond 500 sans le chemin ni le message de l'erreur", async () => {
    uploads.receive.mockRejectedValue(
      new Error("EACCES: /srv/chunk/1760875200000")
    )

    const response = await POST(
      upload(
        formWith({ file: new File(["x"], "a.png", { type: "image/png" }) })
      )
    )

    expect(response.status).toBe(500)
    expect(JSON.stringify(await response.json())).not.toContain("/srv/chunk")
  })
})

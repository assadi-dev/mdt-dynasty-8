// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"
import { z } from "zod"

import { NotFound, RangeNotSatisfiable } from "@/core/http/http-errors"
import type { MediaFile } from "@/features/medias/dto/schema"
import { MediasServicesImpl } from "@/features/medias/services"
import { UnauthenticatedError, ValidationError } from "@/lib/errors"

import { GET } from "../media/route"

vi.mock("@/features/medias/services", () => ({
  MediasServicesImpl: { getFileByKey: vi.fn() },
}))

const medias = vi.mocked(MediasServicesImpl)

const KEY = "photos/1761218400000.mp4"

const media = {
  id: "media-id",
  originalName: "Visite du loft.mp4",
  size: 8,
  mimetype: "video/mp4",
  extension: "mp4",
  key: KEY,
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-01T10:00:00Z"),
}

// Un flux de plusieurs morceaux, comme un fichier lu par S3 : la route le renvoie sans le rassembler.
const stream = (...chunks: string[]) =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(Buffer.from(chunk))
      controller.close()
    },
  })

const whole = (): MediaFile => ({
  media,
  file: {
    body: stream("abcd", "efgh"),
    size: 8,
    contentRange: null,
    etag: "9e1f2b",
  },
})

const part = (): MediaFile => ({
  media,
  file: {
    body: stream("cd"),
    size: 2,
    contentRange: "bytes 2-3/8",
    etag: "9e1f2b",
  },
})

const request = (query: string, headers: Record<string, string> = {}) =>
  new NextRequest(`http://localhost/api/v1/media${query}`, { headers })

const validationError = () =>
  new ValidationError(
    z.object({ key: z.string() }).safeParse({}).error as z.ZodError
  )

beforeEach(() => {
  vi.resetAllMocks()
})

describe("GET /media?key=", () => {
  test("rend le contenu du fichier en entier : 200, le type du média, sa taille, l'empreinte", async () => {
    medias.getFileByKey.mockResolvedValue(whole())

    const response = await GET(request(`?key=${encodeURIComponent(KEY)}`))

    expect(response.status).toBe(200)
    expect(response.headers.get("Content-Type")).toBe("video/mp4")
    expect(response.headers.get("Content-Length")).toBe("8")
    expect(response.headers.get("Content-Range")).toBeNull()
    expect(response.headers.get("ETag")).toBe('"9e1f2b"')
    // Le flux passe tel quel, morceau après morceau.
    expect(await response.text()).toBe("abcdefgh")
  })

  test("annonce qu'elle sait lire par morceaux, et sert le fichier sans jamais l'exécuter", async () => {
    medias.getFileByKey.mockResolvedValue(whole())

    const { headers } = await GET(request(`?key=${KEY}`))

    expect(headers.get("Accept-Ranges")).toBe("bytes")
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff")
    expect(headers.get("Content-Security-Policy")).toBe("sandbox")
    expect(headers.get("Cache-Control")).toBe("private, max-age=86400")
  })

  test("le nom du fichier est encodé (RFC 5987) : accents, espaces et caractères qui y ont un sens", async () => {
    medias.getFileByKey.mockResolvedValue({
      ...whole(),
      media: { ...media, originalName: "Salon (été) d'Éloïse*.mp4" },
    })

    const { headers } = await GET(request(`?key=${KEY}`))

    expect(headers.get("Content-Disposition")).toBe(
      "inline; filename*=UTF-8''Salon%20%28%C3%A9t%C3%A9%29%20d%27%C3%89lo%C3%AFse%2A.mp4"
    )
  })

  test("par morceaux : un `Range` donne un 206 de cette plage seule, avec son `Content-Range`", async () => {
    medias.getFileByKey.mockResolvedValue(part())

    const response = await GET(request(`?key=${KEY}`, { Range: "bytes=2-3" }))

    expect(medias.getFileByKey).toHaveBeenCalledWith(
      { key: KEY, range: "bytes=2-3" },
      expect.any(AbortSignal)
    )
    expect(response.status).toBe(206)
    expect(response.headers.get("Content-Range")).toBe("bytes 2-3/8")
    // La longueur est celle du morceau, pas du fichier : le navigateur sait combien d'octets arrivent.
    expect(response.headers.get("Content-Length")).toBe("2")
    expect(await response.text()).toBe("cd")
  })

  test("sans `Range`, le service reçoit `null` ; la requête et son signal d'annulation lui sont transmis", async () => {
    medias.getFileByKey.mockResolvedValue(whole())
    const abort = new AbortController()
    const withSignal = new NextRequest(
      `http://localhost/api/v1/media?key=${KEY}`,
      { signal: abort.signal }
    )

    await GET(withSignal)

    const [dto, signal] = medias.getFileByKey.mock.calls[0]
    expect(dto).toEqual({ key: KEY, range: null })
    // Un client qui se déconnecte (vidéo qu'on quitte) coupe la lecture du stockage.
    expect(signal).toBeInstanceOf(AbortSignal)
    abort.abort()
    expect(signal?.aborted).toBe(true)
  })

  test("la clé se lit dans la query, caractères spéciaux décodés", async () => {
    medias.getFileByKey.mockResolvedValue(whole())

    await GET(request(`?key=${encodeURIComponent("photos/é a.jpg")}`))

    expect(medias.getFileByKey.mock.calls[0][0]).toMatchObject({
      key: "photos/é a.jpg",
    })
  })

  test.each([
    ["une clé inconnue", new NotFound("Fichier introuvable."), 404],
    [
      "une plage hors du fichier",
      new RangeNotSatisfiable("La plage demandée est hors du fichier."),
      416,
    ],
    ["l'absence de session", new UnauthenticatedError(), 401],
    ["une clé refusée", validationError(), 400],
  ])(
    "%s : une réponse JSON d'erreur, le statut qui va avec",
    async (_name, error, status) => {
      medias.getFileByKey.mockRejectedValue(error)

      const response = await GET(request(`?key=${KEY}`, { Range: "bytes=99-" }))

      expect(response.status).toBe(status)
      expect(response.headers.get("Content-Type")).toMatch(/application\/json/)
      expect(await response.json()).toHaveProperty("message")
    }
  )

  test("sans clé dans la query, le service la refuse (400) : la route ne valide rien", async () => {
    medias.getFileByKey.mockRejectedValue(validationError())

    const response = await GET(request(""))

    expect(medias.getFileByKey.mock.calls[0][0]).toEqual({
      key: undefined,
      range: null,
    })
    expect(response.status).toBe(400)
  })
})

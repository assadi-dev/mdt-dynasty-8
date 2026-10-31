// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { uploadPictureApi } from "../upload-picture"

const fetchMock = vi.fn()

const stored = {
  id: "media-1",
  key: "photos/1760875200000.jpg",
  originalName: "portrait.jpg",
  size: 1234,
  contentType: "image/jpeg",
  extension: "jpg",
}

const respond = (body: unknown, status = 200) => Response.json(body, { status })
const photo = new File(["x"], "portrait.jpg", { type: "image/jpeg" })

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock)
})

afterEach(() => {
  fetchMock.mockReset()
  vi.unstubAllGlobals()
})

describe("uploadPictureApi", () => {
  test("envoie le fichier dans le champ `file` vers le dossier des photos et rend l'id du média", async () => {
    fetchMock.mockResolvedValue(respond({ success: [stored], fail: [] }, 201))

    await expect(uploadPictureApi(photo)).resolves.toEqual({ id: "media-1" })

    expect(fetchMock.mock.calls[0][0]).toBe(
      "/api/v1/upload/pictures?prefix=photos"
    )
    const init = fetchMock.mock.calls[0][1] as RequestInit
    expect(init.method).toBe("POST")
    expect((init.body as FormData).get("file")).toBeInstanceOf(File)
  })

  test("transmet le signal d'annulation", async () => {
    fetchMock.mockResolvedValue(respond({ success: [stored], fail: [] }, 201))
    const { signal } = new AbortController()
    await uploadPictureApi(photo, signal)
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ signal })
  })

  test("un fichier refusé par le stockage : BadRequest avec sa raison", async () => {
    fetchMock.mockResolvedValue(
      respond({
        success: [],
        fail: [
          { id: "k", reason: "Stockage indisponible.", originalName: "p" },
        ],
      })
    )
    await expect(uploadPictureApi(photo)).rejects.toMatchObject({
      code: 400,
      message: "Stockage indisponible.",
    })
  })

  test("une route qui refuse (format, taille) lève l'erreur HTTP avec son message", async () => {
    fetchMock.mockResolvedValue(
      respond(
        {
          message: "Format non accepté : JPG ou PNG uniquement.",
          reason: "BAD_REQUEST",
        },
        400
      )
    )
    await expect(uploadPictureApi(photo)).rejects.toMatchObject({
      code: 400,
      message: "Format non accepté : JPG ou PNG uniquement.",
    })
  })

  test("une réponse qui n'a pas la forme attendue lève", async () => {
    fetchMock.mockResolvedValue(respond({ success: "oops" }))
    await expect(uploadPictureApi(photo)).rejects.toThrow()
  })
})

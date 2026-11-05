// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { getHttpErrorReason } from "@/core/http/http-errors"
import { ERROR_REASON } from "@/lib/errors"

import {
  fetchGalleryOptionsApi,
  fetchManagedGalleryApi,
  publishGalleryApi,
} from "../services/gallery.api"

const fetchMock = vi.fn()

beforeEach(() => vi.stubGlobal("fetch", fetchMock))
afterEach(() => {
  fetchMock.mockReset()
  vi.unstubAllGlobals()
})

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  })

const GALLERY = [
  {
    id: "villas",
    name: "Villas",
    isVisible: true,
    properties: [
      {
        id: "a",
        name: "Villa Aurore",
        isOnline: true,
        isAvailable: true,
        coverUrl: "/api/v1/media?key=a",
      },
    ],
  },
]

describe("fetchManagedGalleryApi", () => {
  test("lit la galerie du back-office", async () => {
    fetchMock.mockResolvedValue(json(GALLERY))

    expect(await fetchManagedGalleryApi()).toEqual(GALLERY)
    expect(fetchMock).toHaveBeenCalledWith("/api/v1/gallery/manage", {
      signal: undefined,
    })
  })

  test("lève l'erreur de l'API, avec sa raison", async () => {
    fetchMock.mockResolvedValue(
      json(
        { message: "Permission manquante.", reason: ERROR_REASON.forbidden },
        403
      )
    )

    const error = await fetchManagedGalleryApi().catch((e) => e)

    expect(error.code).toBe(403)
    expect(getHttpErrorReason(error)).toBe(ERROR_REASON.forbidden)
  })

  test("refuse une réponse qui n'a pas la forme de la galerie", async () => {
    fetchMock.mockResolvedValue(json([{ id: "villas" }]))

    await expect(fetchManagedGalleryApi()).rejects.toThrow()
  })
})

describe("fetchGalleryOptionsApi", () => {
  test("lit les catégories de biens et les biens en ligne", async () => {
    const options = {
      categories: [{ id: "villas", name: "Villas" }],
      properties: [
        {
          id: "a",
          name: "Villa Aurore",
          categoryId: "villas",
          isAvailable: true,
          coverUrl: null,
        },
      ],
    }
    fetchMock.mockResolvedValue(json(options))

    expect(await fetchGalleryOptionsApi()).toEqual(options)
    expect(fetchMock).toHaveBeenCalledWith("/api/v1/gallery/options", {
      signal: undefined,
    })
  })
})

describe("publishGalleryApi", () => {
  test("envoie la galerie entière en PATCH et rend la galerie enregistrée", async () => {
    const dto = {
      categories: [
        { categoryId: "villas", isVisible: true, propertyIds: ["a"] },
      ],
    }
    fetchMock.mockResolvedValue(json(GALLERY))

    expect(await publishGalleryApi(dto)).toEqual(GALLERY)

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe("/api/v1/gallery")
    expect(init.method).toBe("PATCH")
    expect(init.headers).toEqual({ "Content-Type": "application/json" })
    expect(JSON.parse(init.body)).toEqual(dto)
  })

  test("lève l'erreur de l'API quand la publication est refusée", async () => {
    fetchMock.mockResolvedValue(
      json({ message: "Un bien de la galerie est introuvable." }, 400)
    )

    await expect(publishGalleryApi({ categories: [] })).rejects.toMatchObject({
      code: 400,
      message: "Un bien de la galerie est introuvable.",
    })
  })
})

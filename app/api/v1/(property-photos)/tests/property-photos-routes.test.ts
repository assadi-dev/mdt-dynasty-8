// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"
import { z } from "zod"

import { BadRequest, Conflict, NotFound } from "@/core/http/http-errors"
import { PropertyPhotosServicesImpl } from "@/features/property-photos/services"
import { ERROR_REASON, ForbiddenError, ValidationError } from "@/lib/errors"

import { POST as POST_ADD } from "../property/[id]/photos/add/route"
import { POST as POST_ORDER } from "../property/[id]/photos/order/route"
import { GET } from "../property/[id]/photos/route"
import { DELETE } from "../property/[id]/photo/[mediaId]/route"
import { POST as POST_COVER } from "../property/[id]/photo/[mediaId]/cover/route"

vi.mock("@/features/property-photos/services", () => ({
  PropertyPhotosServicesImpl: {
    list: vi.fn(),
    attach: vi.fn(),
    reorder: vi.fn(),
    setCover: vi.fn(),
    remove: vi.fn(),
  },
}))

const photosService = vi.mocked(PropertyPhotosServicesImpl)

const photos = [
  { id: "media-1", name: "facade.jpg", position: 1, isCover: true },
  { id: "media-2", name: "salon.jpg", position: 2, isCover: false },
]

const request = (
  path: string,
  init?: ConstructorParameters<typeof NextRequest>[1]
) => new NextRequest(`http://localhost/api/v1/${path}`, init)

const json = (method: string, body: string) => ({
  method,
  body,
  headers: { "Content-Type": "application/json" },
})

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const photoCtx = (id: string, mediaId: string) => ({
  params: Promise.resolve({ id, mediaId }),
})

const validationError = () =>
  new ValidationError(z.number().safeParse("x").error!)

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("GET /property/[id]/photos", () => {
  test("renvoie les photos du bien, dans l'ordre", async () => {
    photosService.list.mockResolvedValue(photos)
    const response = await GET(
      request("property/property-id/photos"),
      ctx("property-id")
    )
    expect(photosService.list).toHaveBeenCalledWith("property-id")
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(photos)
  })

  test("bien inconnu : 404", async () => {
    photosService.list.mockRejectedValue(new NotFound("Bien introuvable."))
    const response = await GET(request("property/nope/photos"), ctx("nope"))
    expect(response.status).toBe(404)
  })

  test("sans la permission : 403 avec sa reason", async () => {
    photosService.list.mockRejectedValue(new ForbiddenError("property:read"))
    const response = await GET(
      request("property/property-id/photos"),
      ctx("property-id")
    )
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.forbidden,
    })
  })
})

describe("POST /property/[id]/photos/add", () => {
  test("ajoute les photos du corps, avec la couverture marquée, et répond 201 avec la liste", async () => {
    photosService.attach.mockResolvedValue(photos)
    const response = await POST_ADD(
      request(
        "property/property-id/photos/add",
        json(
          "POST",
          '{"photos":[{"id":"media-1"},{"id":"media-2","isCover":true}]}'
        )
      ),
      ctx("property-id")
    )
    expect(photosService.attach).toHaveBeenCalledWith("property-id", {
      photos: [{ id: "media-1" }, { id: "media-2", isCover: true }],
    })
    expect(response.status).toBe(201)
    expect(await response.json()).toEqual(photos)
  })

  test("un média déjà parmi les photos répond 409", async () => {
    photosService.attach.mockRejectedValue(
      new Conflict("Cette photo est déjà parmi les photos du bien.")
    )
    const response = await POST_ADD(
      request(
        "property/property-id/photos/add",
        json("POST", '{"photos":[{"id":"media-1"}]}')
      ),
      ctx("property-id")
    )
    expect(response.status).toBe(409)
  })

  test("un média inconnu répond 400 avec le message du service", async () => {
    photosService.attach.mockRejectedValue(
      new BadRequest("Une photo envoyée est introuvable.")
    )
    const response = await POST_ADD(
      request(
        "property/property-id/photos/add",
        json("POST", '{"photos":[{"id":"media-9"}]}')
      ),
      ctx("property-id")
    )
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({
      message: "Une photo envoyée est introuvable.",
    })
  })

  test("un corps invalide répond 400, sans appeler le service", async () => {
    const response = await POST_ADD(
      request("property/property-id/photos/add", json("POST", "nope")),
      ctx("property-id")
    )
    expect(response.status).toBe(400)
    expect(photosService.attach).not.toHaveBeenCalled()
  })
})

describe("POST /property/[id]/photos/order", () => {
  test("pose l'ordre des ids du corps et renvoie la liste", async () => {
    photosService.reorder.mockResolvedValue(photos)
    const response = await POST_ORDER(
      request(
        "property/property-id/photos/order",
        json("POST", '{"ids":["media-2","media-1"]}')
      ),
      ctx("property-id")
    )
    expect(photosService.reorder).toHaveBeenCalledWith("property-id", {
      ids: ["media-2", "media-1"],
    })
    expect(response.status).toBe(200)
  })

  test("un ordre qui ne reprend pas les photos du bien répond 400", async () => {
    photosService.reorder.mockRejectedValue(new BadRequest("Ordre invalide."))
    const response = await POST_ORDER(
      request(
        "property/property-id/photos/order",
        json("POST", '{"ids":["media-2"]}')
      ),
      ctx("property-id")
    )
    expect(response.status).toBe(400)
  })

  test("une validation refusée répond 400", async () => {
    photosService.reorder.mockRejectedValue(validationError())
    const response = await POST_ORDER(
      request("property/property-id/photos/order", json("POST", '{"ids":[]}')),
      ctx("property-id")
    )
    expect(response.status).toBe(400)
  })
})

describe("DELETE /property/[id]/photo/[mediaId]", () => {
  test("retire la photo et répond 204, sans corps", async () => {
    photosService.remove.mockResolvedValue(undefined)
    const response = await DELETE(
      request("property/property-id/photo/media-2", { method: "DELETE" }),
      photoCtx("property-id", "media-2")
    )
    expect(photosService.remove).toHaveBeenCalledWith("property-id", "media-2")
    expect(response.status).toBe(204)
    expect(await response.text()).toBe("")
  })

  test("photo inconnue : 404", async () => {
    photosService.remove.mockRejectedValue(new NotFound("Photo introuvable."))
    const response = await DELETE(
      request("property/property-id/photo/nope", { method: "DELETE" }),
      photoCtx("property-id", "nope")
    )
    expect(response.status).toBe(404)
  })

  test("la dernière photo d'un bien en ligne : 409", async () => {
    photosService.remove.mockRejectedValue(
      new Conflict("Un bien en ligne garde au moins une photo.")
    )
    const response = await DELETE(
      request("property/property-id/photo/media-1", { method: "DELETE" }),
      photoCtx("property-id", "media-1")
    )
    expect(response.status).toBe(409)
  })

  test("sans la permission : 403 avec sa reason", async () => {
    photosService.remove.mockRejectedValue(
      new ForbiddenError("property:update")
    )
    const response = await DELETE(
      request("property/property-id/photo/media-2", { method: "DELETE" }),
      photoCtx("property-id", "media-2")
    )
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.forbidden,
    })
  })
})

describe("POST /property/[id]/photo/[mediaId]/cover", () => {
  test("choisit la couverture et renvoie la liste", async () => {
    photosService.setCover.mockResolvedValue(photos)
    const response = await POST_COVER(
      request("property/property-id/photo/media-2/cover", { method: "POST" }),
      photoCtx("property-id", "media-2")
    )
    expect(photosService.setCover).toHaveBeenCalledWith(
      "property-id",
      "media-2"
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(photos)
  })

  test("photo inconnue : 404", async () => {
    photosService.setCover.mockRejectedValue(new NotFound("Photo introuvable."))
    const response = await POST_COVER(
      request("property/property-id/photo/nope/cover", { method: "POST" }),
      photoCtx("property-id", "nope")
    )
    expect(response.status).toBe(404)
  })
})

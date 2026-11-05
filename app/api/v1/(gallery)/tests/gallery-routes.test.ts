// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { GalleryServicesImpl } from "@/features/gallery/services"
import { ForbiddenError } from "@/lib/errors"

import { GET as GET_MANAGE } from "../gallery/manage/route"
import { GET as GET_OPTIONS } from "../gallery/options/route"
import { GET, PATCH } from "../gallery/route"

vi.mock("@/features/gallery/services", () => ({
  GalleryServicesImpl: {
    collections: vi.fn(),
    manage: vi.fn(),
    options: vi.fn(),
    publish: vi.fn(),
  },
}))

const gallery = vi.mocked(GalleryServicesImpl)

const patch = (body: string) =>
  new NextRequest("http://localhost/api/v1/gallery", {
    method: "PATCH",
    body,
    headers: { "Content-Type": "application/json" },
  })

beforeEach(() => {
  vi.resetAllMocks()
})

describe("GET /api/v1/gallery", () => {
  test("rend la galerie publique", async () => {
    const data = [
      { id: "villas", name: "Villas", availableCount: 3, properties: [] },
    ]
    gallery.collections.mockResolvedValue(data)

    const response = await GET()

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(data)
  })
})

describe("GET /api/v1/gallery/manage", () => {
  test("rend la galerie du back-office", async () => {
    const data = [
      { id: "villas", name: "Villas", isVisible: false, properties: [] },
    ]
    gallery.manage.mockResolvedValue(data)

    const response = await GET_MANAGE()

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(data)
  })

  test("traduit un refus en 403", async () => {
    gallery.manage.mockRejectedValue(new ForbiddenError("manage-catalog:read"))

    expect((await GET_MANAGE()).status).toBe(403)
  })
})

describe("GET /api/v1/gallery/options", () => {
  test("rend les choix de la page", async () => {
    const data = {
      categories: [{ id: "villas", name: "Villas" }],
      properties: [],
    }
    gallery.options.mockResolvedValue(data)

    const response = await GET_OPTIONS()

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(data)
  })

  test("traduit un refus en 403", async () => {
    gallery.options.mockRejectedValue(new ForbiddenError("manage-catalog:read"))

    expect((await GET_OPTIONS()).status).toBe(403)
  })
})

describe("PATCH /api/v1/gallery", () => {
  test("transmet le corps au service et rend la galerie", async () => {
    const body = { categories: [{ categoryId: "villas", propertyIds: ["a"] }] }
    gallery.publish.mockResolvedValue([])

    const response = await PATCH(patch(JSON.stringify(body)))

    expect(gallery.publish).toHaveBeenCalledWith(body)
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual([])
  })

  test("un corps illisible répond 400 sans appeler le service", async () => {
    const response = await PATCH(patch("pas du json"))

    expect(response.status).toBe(400)
    expect(gallery.publish).not.toHaveBeenCalled()
  })
})

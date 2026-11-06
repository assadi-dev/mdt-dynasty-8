// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { FeaturedPropertiesServicesImpl } from "@/features/featured-properties/services"
import { ForbiddenError } from "@/lib/errors"

import { GET as GET_MANAGE } from "../featured-properties/manage/route"
import { GET as GET_OPTIONS } from "../featured-properties/options/route"
import { GET, PATCH } from "../featured-properties/route"

vi.mock("@/features/featured-properties/services", () => ({
  FeaturedPropertiesServicesImpl: {
    collections: vi.fn(),
    manage: vi.fn(),
    options: vi.fn(),
    publish: vi.fn(),
  },
}))

const service = vi.mocked(FeaturedPropertiesServicesImpl)

const patch = (body: string) =>
  new NextRequest("http://localhost/api/v1/featured-properties", {
    method: "PATCH",
    body,
    headers: { "Content-Type": "application/json" },
  })

beforeEach(() => {
  vi.resetAllMocks()
})

describe("GET /api/v1/featured-properties", () => {
  test("rend la liste publique", async () => {
    service.collections.mockResolvedValue([])

    const response = await GET()

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual([])
  })
})

describe("GET /api/v1/featured-properties/manage", () => {
  test("rend 403 sans la permission", async () => {
    service.manage.mockRejectedValue(
      new ForbiddenError("manage-property-exceptions:read")
    )

    expect((await GET_MANAGE()).status).toBe(403)
  })
})

describe("GET /api/v1/featured-properties/options", () => {
  test("rend les choix de la page", async () => {
    const options = { categories: [], types: [], properties: [] }
    service.options.mockResolvedValue(options)

    const response = await GET_OPTIONS()

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(options)
  })
})

describe("PATCH /api/v1/featured-properties", () => {
  test("relaie le corps au service et rend la liste", async () => {
    service.publish.mockResolvedValue([])

    const response = await PATCH(patch('{"propertyIds":["a","b"]}'))

    expect(response.status).toBe(200)
    expect(service.publish).toHaveBeenCalledWith({ propertyIds: ["a", "b"] })
  })

  test("rend 400 sur un corps qui n'est pas du JSON", async () => {
    const response = await PATCH(patch("pas du json"))

    expect(response.status).toBe(400)
    expect(service.publish).not.toHaveBeenCalled()
  })
})

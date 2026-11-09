// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"
import { z } from "zod"

import { ZonesServicesImpl } from "@/features/zones/services"
import {
  ERROR_REASON,
  ForbiddenError,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"

import { GET } from "../zones/route"

vi.mock("@/features/zones/services", () => ({
  ZonesServicesImpl: { collections: vi.fn() },
}))

const zones = vi.mocked(ZonesServicesImpl)

const zone = {
  id: "zone-id",
  name: "Nord",
  description: null,
  createdAt: new Date("2026-11-09T10:00:00Z"),
  updatedAt: new Date("2026-11-09T11:00:00Z"),
}

const request = (path: string) =>
  new NextRequest(`http://localhost/api/v1/${path}`)

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("GET /zones", () => {
  test("passe la query string au service, en texte, et renvoie la page", async () => {
    zones.collections.mockResolvedValue({
      items: [zone],
      total: 1,
      page: 1,
      pageSize: 100,
      pageCount: 1,
    } as never)

    const response = await GET(
      request("zones?orderBy=name&orderDirection=asc&pageSize=100&search=nord")
    )

    expect(zones.collections).toHaveBeenCalledWith({
      orderBy: "name",
      orderDirection: "asc",
      pageSize: "100",
      search: "nord",
    })
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body).toMatchObject({ total: 1, pageSize: 100 })
    expect(body.items[0]).toMatchObject({ id: "zone-id", name: "Nord" })
  })

  test("sans query string : appel sans paramètre", async () => {
    zones.collections.mockResolvedValue({} as never)
    await GET(request("zones"))
    expect(zones.collections).toHaveBeenCalledWith({})
  })

  test("un refus du service devient son statut et sa reason", async () => {
    zones.collections.mockRejectedValue(new ForbiddenError("zone:read"))
    const response = await GET(request("zones"))
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.forbidden,
    })
  })

  test("sans session : 401", async () => {
    zones.collections.mockRejectedValue(new UnauthenticatedError())
    expect((await GET(request("zones"))).status).toBe(401)
  })

  test("une validation refusée répond 400", async () => {
    zones.collections.mockRejectedValue(
      new ValidationError(z.number().safeParse("x").error!)
    )
    expect((await GET(request("zones?page=abc"))).status).toBe(400)
  })
})

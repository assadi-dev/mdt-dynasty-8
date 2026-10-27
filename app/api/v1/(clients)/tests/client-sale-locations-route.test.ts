// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"
import { z } from "zod"

import { SaleLocationsServicesImpl } from "@/features/sale-locations/services"
import { ERROR_REASON, ForbiddenError, ValidationError } from "@/lib/errors"

import { GET } from "../client/[id]/sale-locations/route"

vi.mock("@/features/sale-locations/services", () => ({
  SaleLocationsServicesImpl: { collectionsByClient: vi.fn() },
}))

const saleLocations = vi.mocked(SaleLocationsServicesImpl)

const request = (path: string) =>
  new NextRequest(`http://localhost/api/v1/${path}`)

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("GET /client/[id]/sale-locations", () => {
  test("passe l'id de l'URL et la query string (en texte) au service, et renvoie la page", async () => {
    saleLocations.collectionsByClient.mockResolvedValue({
      items: [{ id: "sale-id", total: 71 }],
      total: 7,
      page: 2,
      pageSize: 5,
      pageCount: 2,
    } as never)

    const response = await GET(
      request(
        "client/client-id/sale-locations?page=2&pageSize=5&search=eli&status=ongoing&orderBy=total&orderDirection=asc"
      ),
      ctx("client-id")
    )

    expect(saleLocations.collectionsByClient).toHaveBeenCalledWith(
      "client-id",
      {
        page: "2",
        pageSize: "5",
        search: "eli",
        status: "ongoing",
        orderBy: "total",
        orderDirection: "asc",
      }
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      items: [{ id: "sale-id", total: 71 }],
      total: 7,
      page: 2,
      pageSize: 5,
      pageCount: 2,
    })
  })

  test("sans query string : appel sans paramètre", async () => {
    saleLocations.collectionsByClient.mockResolvedValue({} as never)
    await GET(request("client/client-id/sale-locations"), ctx("client-id"))
    expect(saleLocations.collectionsByClient).toHaveBeenCalledWith(
      "client-id",
      {}
    )
  })

  test("un refus du service devient son statut et sa reason", async () => {
    saleLocations.collectionsByClient.mockRejectedValue(
      new ForbiddenError("sale-location:read")
    )
    const response = await GET(
      request("client/client-id/sale-locations"),
      ctx("client-id")
    )
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.forbidden,
    })
  })

  test("une validation refusée répond 400", async () => {
    saleLocations.collectionsByClient.mockRejectedValue(
      new ValidationError(z.number().safeParse("x").error!)
    )
    const response = await GET(
      request("client/client-id/sale-locations?page=abc"),
      ctx("client-id")
    )
    expect(response.status).toBe(400)
  })
})

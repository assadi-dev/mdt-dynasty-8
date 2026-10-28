// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"
import { z } from "zod"

import { BadRequest, NotFound } from "@/core/http/http-errors"
import { SaleLocationsServicesImpl } from "@/features/sale-locations/services"
import { ERROR_REASON, ForbiddenError, ValidationError } from "@/lib/errors"

import { POST } from "../sale-location/route"
import {
  DELETE as DELETE_ONE,
  GET as GET_ONE,
  PATCH,
} from "../sale-location/[id]/route"
import { DELETE, GET } from "../sale-locations/route"

vi.mock("@/features/sale-locations/services", () => ({
  SaleLocationsServicesImpl: {
    getById: vi.fn(),
    collections: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
}))

const saleLocations = vi.mocked(SaleLocationsServicesImpl)

const saleLocation = {
  id: "sale-id",
  status: "ongoing",
  keyNumber: "5049",
  basePrice: 60,
  margin: { name: "Location LS", value: 10, operator: "increase" },
  taxes: [{ name: "Taxe de vente", value: 7 }],
  total: 71,
  createdAt: new Date("2026-10-06T00:48:00Z"),
  updatedAt: new Date("2026-10-06T01:00:00Z"),
}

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

const validationError = () =>
  new ValidationError(z.number().safeParse("x").error!)

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("GET /sale-locations", () => {
  test("passe la query string au service, en texte, et renvoie la page", async () => {
    saleLocations.collections.mockResolvedValue({
      items: [saleLocation],
      total: 1,
      page: 1,
      pageSize: 25,
      pageCount: 1,
    } as never)

    const response = await GET(
      request(
        "sale-locations?orderBy=total&orderDirection=asc&status=ongoing&commercialMode=rental&search=crown"
      )
    )

    expect(saleLocations.collections).toHaveBeenCalledWith({
      orderBy: "total",
      orderDirection: "asc",
      status: "ongoing",
      commercialMode: "rental",
      search: "crown",
    })
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body).toMatchObject({ total: 1 })
    expect(body.items[0]).toMatchObject({ total: 71, status: "ongoing" })
  })

  test("sans query string : appel sans paramètre", async () => {
    saleLocations.collections.mockResolvedValue({} as never)
    await GET(request("sale-locations"))
    expect(saleLocations.collections).toHaveBeenCalledWith({})
  })

  test("un refus du service devient son statut et sa reason", async () => {
    saleLocations.collections.mockRejectedValue(
      new ForbiddenError("sale-location:read")
    )
    const response = await GET(request("sale-locations"))
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.forbidden,
    })
  })

  test("une validation refusée répond 400", async () => {
    saleLocations.collections.mockRejectedValue(validationError())
    expect((await GET(request("sale-locations?page=abc"))).status).toBe(400)
  })
})

describe("DELETE /sale-locations", () => {
  test("supprime les ids du corps et renvoie le résultat transaction par transaction", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Location ou vente introuvable." }],
    }
    saleLocations.deleteMany.mockResolvedValue(result)
    const response = await DELETE(
      request("sale-locations", json("DELETE", '{"ids":["a","b"]}'))
    )
    expect(saleLocations.deleteMany).toHaveBeenCalledWith({ ids: ["a", "b"] })
    // Un échec partiel reste un 200 : le détail est dans `fail`.
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(result)
  })

  test("une sélection vide refusée par le service répond 400", async () => {
    saleLocations.deleteMany.mockRejectedValue(validationError())
    const response = await DELETE(
      request("sale-locations", json("DELETE", '{"ids":[]}'))
    )
    expect(response.status).toBe(400)
  })

  test("un corps qui n'est pas un objet JSON répond 400, sans appeler le service", async () => {
    for (const body of ["pas du json", "[1]", ""]) {
      const response = await DELETE(
        request("sale-locations", json("DELETE", body))
      )
      expect(response.status).toBe(400)
    }
    expect(saleLocations.deleteMany).not.toHaveBeenCalled()
  })
})

describe("POST /sale-location", () => {
  const body =
    '{"clientId":"client-id","propertyId":"property-id","transactionTypeId":"type-id","taxIds":["tax-1"],"keyCount":2,"keyNumber":"5049"}'

  test("crée la transaction avec les choix de l'employé et répond 201", async () => {
    saleLocations.create.mockResolvedValue(saleLocation as never)
    const response = await POST(request("sale-location", json("POST", body)))
    expect(saleLocations.create).toHaveBeenCalledWith({
      clientId: "client-id",
      propertyId: "property-id",
      transactionTypeId: "type-id",
      taxIds: ["tax-1"],
      keyCount: 2,
      keyNumber: "5049",
    })
    expect(response.status).toBe(201)
    expect(await response.json()).toMatchObject({ id: "sale-id", total: 71 })
  })

  test("un bien indisponible ou un type incompatible répond 400 avec le message du service", async () => {
    saleLocations.create.mockRejectedValue(
      new BadRequest("Ce bien n'est pas disponible.")
    )
    const response = await POST(request("sale-location", json("POST", body)))
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({
      message: "Ce bien n'est pas disponible.",
    })
  })

  test("sans le droit de lire un client, un bien, un type ou une taxe : 403", async () => {
    saleLocations.create.mockRejectedValue(
      new ForbiddenError("transaction-type:read")
    )
    const response = await POST(request("sale-location", json("POST", body)))
    expect(response.status).toBe(403)
  })

  test("un corps invalide répond 400, sans appeler le service", async () => {
    const response = await POST(request("sale-location", json("POST", "nope")))
    expect(response.status).toBe(400)
    expect(saleLocations.create).not.toHaveBeenCalled()
  })
})

describe("GET /sale-location/[id]", () => {
  test("renvoie la transaction", async () => {
    saleLocations.getById.mockResolvedValue(saleLocation as never)
    const response = await GET_ONE(
      request("sale-location/sale-id"),
      ctx("sale-id")
    )
    expect(saleLocations.getById).toHaveBeenCalledWith("sale-id")
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ id: "sale-id" })
  })

  test("transaction inconnue : 404", async () => {
    saleLocations.getById.mockRejectedValue(
      new NotFound("Location ou vente introuvable.")
    )
    const response = await GET_ONE(request("sale-location/nope"), ctx("nope"))
    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({
      message: "Location ou vente introuvable.",
    })
  })
})

describe("PATCH /sale-location/[id]", () => {
  test("l'id vient de l'URL, le corps ne porte que les champs modifiés", async () => {
    saleLocations.update.mockResolvedValue({
      ...saleLocation,
      status: "terminated",
    } as never)
    const response = await PATCH(
      request(
        "sale-location/sale-id",
        json("PATCH", '{"status":"terminated"}')
      ),
      ctx("sale-id")
    )
    expect(saleLocations.update).toHaveBeenCalledWith("sale-id", {
      status: "terminated",
    })
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ status: "terminated" })
  })

  test("`invoiceNumber: null` traverse la route : c'est l'effacement de la facture", async () => {
    saleLocations.update.mockResolvedValue(saleLocation as never)
    await PATCH(
      request("sale-location/sale-id", json("PATCH", '{"invoiceNumber":null}')),
      ctx("sale-id")
    )
    expect(saleLocations.update).toHaveBeenCalledWith("sale-id", {
      invoiceNumber: null,
    })
  })

  test("transaction inconnue : 404", async () => {
    saleLocations.update.mockRejectedValue(
      new NotFound("Location ou vente introuvable.")
    )
    const response = await PATCH(
      request("sale-location/nope", json("PATCH", '{"keyCount":2}')),
      ctx("nope")
    )
    expect(response.status).toBe(404)
  })

  test("un corps invalide répond 400, sans appeler le service", async () => {
    const response = await PATCH(
      request("sale-location/sale-id", json("PATCH", "[]")),
      ctx("sale-id")
    )
    expect(response.status).toBe(400)
    expect(saleLocations.update).not.toHaveBeenCalled()
  })
})

describe("DELETE /sale-location/[id]", () => {
  test("supprime la transaction et répond 204, sans corps", async () => {
    saleLocations.delete.mockResolvedValue(undefined)
    const response = await DELETE_ONE(
      request("sale-location/sale-id", { method: "DELETE" }),
      ctx("sale-id")
    )
    expect(saleLocations.delete).toHaveBeenCalledWith("sale-id")
    expect(response.status).toBe(204)
    expect(await response.text()).toBe("")
  })

  test("transaction inconnue : 404", async () => {
    saleLocations.delete.mockRejectedValue(
      new NotFound("Location ou vente introuvable.")
    )
    const response = await DELETE_ONE(
      request("sale-location/nope", { method: "DELETE" }),
      ctx("nope")
    )
    expect(response.status).toBe(404)
  })
})

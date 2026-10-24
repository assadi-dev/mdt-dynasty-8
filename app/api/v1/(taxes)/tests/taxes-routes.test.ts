// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"
import { z } from "zod"

import { Conflict, NotFound } from "@/core/http/http-errors"
import { TaxesServicesImpl } from "@/features/taxes/services"
import { ERROR_REASON, ForbiddenError, ValidationError } from "@/lib/errors"

import { POST } from "../tax/route"
import { DELETE as DELETE_ONE, GET as GET_ONE, PATCH } from "../tax/[id]/route"
import { DELETE, GET } from "../taxes/route"

vi.mock("@/features/taxes/services", () => ({
  TaxesServicesImpl: {
    getById: vi.fn(),
    collections: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
}))

const taxes = vi.mocked(TaxesServicesImpl)

const tax = {
  id: "tax-id",
  name: "Taxe de vente",
  value: 7,
  description: "Sur chaque vente",
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T09:00:00Z"),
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

describe("GET /taxes", () => {
  test("passe la query string au service, en texte, et renvoie la page", async () => {
    taxes.collections.mockResolvedValue({
      items: [tax],
      total: 1,
      page: 1,
      pageSize: 25,
      pageCount: 1,
    } as never)

    const response = await GET(
      request("taxes?orderBy=value&orderDirection=asc&search=vente")
    )

    expect(taxes.collections).toHaveBeenCalledWith({
      orderBy: "value",
      orderDirection: "asc",
      search: "vente",
    })
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body).toMatchObject({ total: 1 })
    expect(body.items[0]).toMatchObject({
      value: 7,
      description: "Sur chaque vente",
    })
  })

  test("sans query string : appel sans paramètre", async () => {
    taxes.collections.mockResolvedValue({} as never)
    await GET(request("taxes"))
    expect(taxes.collections).toHaveBeenCalledWith({})
  })

  test("un refus du service devient son statut et sa reason", async () => {
    taxes.collections.mockRejectedValue(new ForbiddenError("tax:read"))
    const response = await GET(request("taxes"))
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.forbidden,
    })
  })

  test("une validation refusée répond 400", async () => {
    taxes.collections.mockRejectedValue(validationError())
    expect((await GET(request("taxes?page=abc"))).status).toBe(400)
  })
})

describe("DELETE /taxes", () => {
  test("supprime les ids du corps et renvoie le résultat taxe par taxe", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Taxe introuvable." }],
    }
    taxes.deleteMany.mockResolvedValue(result)
    const response = await DELETE(
      request("taxes", json("DELETE", '{"ids":["a","b"]}'))
    )
    expect(taxes.deleteMany).toHaveBeenCalledWith({ ids: ["a", "b"] })
    // Un échec partiel reste un 200 : le détail est dans `fail`.
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(result)
  })

  test("une sélection vide refusée par le service répond 400", async () => {
    taxes.deleteMany.mockRejectedValue(validationError())
    const response = await DELETE(
      request("taxes", json("DELETE", '{"ids":[]}'))
    )
    expect(response.status).toBe(400)
  })

  test("un corps qui n'est pas un objet JSON répond 400, sans appeler le service", async () => {
    for (const body of ["pas du json", "[1]", ""]) {
      const response = await DELETE(request("taxes", json("DELETE", body)))
      expect(response.status).toBe(400)
    }
    expect(taxes.deleteMany).not.toHaveBeenCalled()
  })
})

describe("POST /tax", () => {
  test("crée la taxe avec son taux entier et sa description, et répond 201", async () => {
    taxes.create.mockResolvedValue(tax as never)
    const response = await POST(
      request(
        "tax",
        json(
          "POST",
          '{"name":"Taxe de vente","value":7,"description":"Sur chaque vente"}'
        )
      )
    )
    expect(taxes.create).toHaveBeenCalledWith({
      name: "Taxe de vente",
      value: 7,
      description: "Sur chaque vente",
    })
    expect(response.status).toBe(201)
    expect(await response.json()).toMatchObject({ id: "tax-id", value: 7 })
  })

  test("un nom déjà pris répond 409 avec le message du service", async () => {
    taxes.create.mockRejectedValue(new Conflict("Une taxe porte déjà ce nom."))
    const response = await POST(
      request("tax", json("POST", '{"name":"Taxe de vente","value":1}'))
    )
    expect(response.status).toBe(409)
    expect(await response.json()).toEqual({
      message: "Une taxe porte déjà ce nom.",
    })
  })

  test("un corps invalide répond 400, sans appeler le service", async () => {
    const response = await POST(request("tax", json("POST", "nope")))
    expect(response.status).toBe(400)
    expect(taxes.create).not.toHaveBeenCalled()
  })
})

describe("GET /tax/[id]", () => {
  test("renvoie la taxe", async () => {
    taxes.getById.mockResolvedValue(tax as never)
    const response = await GET_ONE(request("tax/tax-id"), ctx("tax-id"))
    expect(taxes.getById).toHaveBeenCalledWith("tax-id")
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ id: "tax-id" })
  })

  test("taxe inconnue : 404", async () => {
    taxes.getById.mockRejectedValue(new NotFound("Taxe introuvable."))
    const response = await GET_ONE(request("tax/nope"), ctx("nope"))
    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ message: "Taxe introuvable." })
  })
})

describe("PATCH /tax/[id]", () => {
  test("l'id vient de l'URL, le corps ne porte que les champs modifiés", async () => {
    taxes.update.mockResolvedValue({ ...tax, value: 5 } as never)
    const response = await PATCH(
      request("tax/tax-id", json("PATCH", '{"value":5}')),
      ctx("tax-id")
    )
    expect(taxes.update).toHaveBeenCalledWith("tax-id", { value: 5 })
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ value: 5 })
  })

  test("`description: null` traverse la route : c'est l'effacement de la description", async () => {
    taxes.update.mockResolvedValue({ ...tax, description: null } as never)
    const response = await PATCH(
      request("tax/tax-id", json("PATCH", '{"description":null}')),
      ctx("tax-id")
    )
    expect(taxes.update).toHaveBeenCalledWith("tax-id", { description: null })
    expect((await response.json()).description).toBeNull()
  })

  test("un nom déjà pris répond 409", async () => {
    taxes.update.mockRejectedValue(new Conflict("Une taxe porte déjà ce nom."))
    const response = await PATCH(
      request("tax/tax-id", json("PATCH", '{"name":"Taxe de luxe"}')),
      ctx("tax-id")
    )
    expect(response.status).toBe(409)
  })

  test("taxe inconnue : 404", async () => {
    taxes.update.mockRejectedValue(new NotFound("Taxe introuvable."))
    const response = await PATCH(
      request("tax/nope", json("PATCH", '{"value":2}')),
      ctx("nope")
    )
    expect(response.status).toBe(404)
  })

  test("un corps invalide répond 400, sans appeler le service", async () => {
    const response = await PATCH(
      request("tax/tax-id", json("PATCH", "[]")),
      ctx("tax-id")
    )
    expect(response.status).toBe(400)
    expect(taxes.update).not.toHaveBeenCalled()
  })
})

describe("DELETE /tax/[id]", () => {
  test("supprime la taxe et répond 204, sans corps", async () => {
    taxes.delete.mockResolvedValue(undefined)
    const response = await DELETE_ONE(
      request("tax/tax-id", { method: "DELETE" }),
      ctx("tax-id")
    )
    expect(taxes.delete).toHaveBeenCalledWith("tax-id")
    expect(response.status).toBe(204)
    expect(await response.text()).toBe("")
  })

  test("taxe inconnue : 404", async () => {
    taxes.delete.mockRejectedValue(new NotFound("Taxe introuvable."))
    const response = await DELETE_ONE(
      request("tax/nope", { method: "DELETE" }),
      ctx("nope")
    )
    expect(response.status).toBe(404)
  })

  test("sans la permission : 403 avec sa reason", async () => {
    taxes.delete.mockRejectedValue(new ForbiddenError("tax:delete"))
    const response = await DELETE_ONE(
      request("tax/tax-id", { method: "DELETE" }),
      ctx("tax-id")
    )
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.forbidden,
    })
  })
})

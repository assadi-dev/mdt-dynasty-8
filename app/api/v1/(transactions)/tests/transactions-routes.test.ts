// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"
import { z } from "zod"

import { BadRequest, NotFound } from "@/core/http/http-errors"
import { TransactionsServicesImpl } from "@/features/transactions/services"
import { ERROR_REASON, ForbiddenError, ValidationError } from "@/lib/errors"

import { POST } from "../transaction/route"
import {
  DELETE as DELETE_ONE,
  GET as GET_ONE,
  PATCH,
} from "../transaction/[id]/route"
import { DELETE, GET } from "../transactions/route"
import { POST as SET_STATUS } from "../transactions/status/route"

vi.mock("@/features/transactions/services", () => ({
  TransactionsServicesImpl: {
    getById: vi.fn(),
    collections: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    setStatusMany: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
}))

const transactions = vi.mocked(TransactionsServicesImpl)

const transaction = {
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

describe("GET /transactions", () => {
  test("passe la query string au service, en texte, et renvoie la page", async () => {
    transactions.collections.mockResolvedValue({
      items: [transaction],
      total: 1,
      page: 1,
      pageSize: 25,
      pageCount: 1,
    } as never)

    const response = await GET(
      request(
        "transactions?orderBy=total&orderDirection=asc&status=ongoing&commercialMode=rental&search=crown"
      )
    )

    expect(transactions.collections).toHaveBeenCalledWith({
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
    transactions.collections.mockResolvedValue({} as never)
    await GET(request("transactions"))
    expect(transactions.collections).toHaveBeenCalledWith({})
  })

  test("un refus du service devient son statut et sa reason", async () => {
    transactions.collections.mockRejectedValue(
      new ForbiddenError("transaction:read")
    )
    const response = await GET(request("transactions"))
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.forbidden,
    })
  })

  test("une validation refusée répond 400", async () => {
    transactions.collections.mockRejectedValue(validationError())
    expect((await GET(request("transactions?page=abc"))).status).toBe(400)
  })
})

describe("DELETE /transactions", () => {
  test("supprime les ids du corps et renvoie le résultat transaction par transaction", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Location ou vente introuvable." }],
    }
    transactions.deleteMany.mockResolvedValue(result)
    const response = await DELETE(
      request("transactions", json("DELETE", '{"ids":["a","b"]}'))
    )
    expect(transactions.deleteMany).toHaveBeenCalledWith({ ids: ["a", "b"] })
    // Un échec partiel reste un 200 : le détail est dans `fail`.
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(result)
  })

  test("une sélection vide refusée par le service répond 400", async () => {
    transactions.deleteMany.mockRejectedValue(validationError())
    const response = await DELETE(
      request("transactions", json("DELETE", '{"ids":[]}'))
    )
    expect(response.status).toBe(400)
  })

  test("un corps qui n'est pas un objet JSON répond 400, sans appeler le service", async () => {
    for (const body of ["pas du json", "[1]", ""]) {
      const response = await DELETE(
        request("transactions", json("DELETE", body))
      )
      expect(response.status).toBe(400)
    }
    expect(transactions.deleteMany).not.toHaveBeenCalled()
  })
})

describe("POST /transaction", () => {
  const body =
    '{"clientId":"client-id","propertyId":"property-id","transactionTypeId":"type-id","taxIds":["tax-1"],"keyCount":2,"keyNumber":"5049"}'

  test("crée la transaction avec les choix de l'employé et répond 201", async () => {
    transactions.create.mockResolvedValue(transaction as never)
    const response = await POST(request("transaction", json("POST", body)))
    expect(transactions.create).toHaveBeenCalledWith({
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
    transactions.create.mockRejectedValue(
      new BadRequest("Ce bien n'est pas disponible.")
    )
    const response = await POST(request("transaction", json("POST", body)))
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({
      message: "Ce bien n'est pas disponible.",
    })
  })

  test("sans le droit de lire un client, un bien, un type ou une taxe : 403", async () => {
    transactions.create.mockRejectedValue(
      new ForbiddenError("transaction-type:read")
    )
    const response = await POST(request("transaction", json("POST", body)))
    expect(response.status).toBe(403)
  })

  test("un corps invalide répond 400, sans appeler le service", async () => {
    const response = await POST(request("transaction", json("POST", "nope")))
    expect(response.status).toBe(400)
    expect(transactions.create).not.toHaveBeenCalled()
  })
})

describe("GET /transaction/[id]", () => {
  test("renvoie la transaction", async () => {
    transactions.getById.mockResolvedValue(transaction as never)
    const response = await GET_ONE(
      request("transaction/sale-id"),
      ctx("sale-id")
    )
    expect(transactions.getById).toHaveBeenCalledWith("sale-id")
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ id: "sale-id" })
  })

  test("transaction inconnue : 404", async () => {
    transactions.getById.mockRejectedValue(
      new NotFound("Location ou vente introuvable.")
    )
    const response = await GET_ONE(request("transaction/nope"), ctx("nope"))
    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({
      message: "Location ou vente introuvable.",
    })
  })
})

describe("PATCH /transaction/[id]", () => {
  test("l'id vient de l'URL, le corps ne porte que les champs modifiés", async () => {
    transactions.update.mockResolvedValue({
      ...transaction,
      status: "terminated",
    } as never)
    const response = await PATCH(
      request("transaction/sale-id", json("PATCH", '{"status":"terminated"}')),
      ctx("sale-id")
    )
    expect(transactions.update).toHaveBeenCalledWith("sale-id", {
      status: "terminated",
    })
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ status: "terminated" })
  })

  test("`invoiceNumber: null` traverse la route : c'est l'effacement de la facture", async () => {
    transactions.update.mockResolvedValue(transaction as never)
    await PATCH(
      request("transaction/sale-id", json("PATCH", '{"invoiceNumber":null}')),
      ctx("sale-id")
    )
    expect(transactions.update).toHaveBeenCalledWith("sale-id", {
      invoiceNumber: null,
    })
  })

  test("transaction inconnue : 404", async () => {
    transactions.update.mockRejectedValue(
      new NotFound("Location ou vente introuvable.")
    )
    const response = await PATCH(
      request("transaction/nope", json("PATCH", '{"keyCount":2}')),
      ctx("nope")
    )
    expect(response.status).toBe(404)
  })

  test("un corps invalide répond 400, sans appeler le service", async () => {
    const response = await PATCH(
      request("transaction/sale-id", json("PATCH", "[]")),
      ctx("sale-id")
    )
    expect(response.status).toBe(400)
    expect(transactions.update).not.toHaveBeenCalled()
  })
})

describe("DELETE /transaction/[id]", () => {
  test("supprime la transaction et répond 204, sans corps", async () => {
    transactions.delete.mockResolvedValue(undefined)
    const response = await DELETE_ONE(
      request("transaction/sale-id", { method: "DELETE" }),
      ctx("sale-id")
    )
    expect(transactions.delete).toHaveBeenCalledWith("sale-id")
    expect(response.status).toBe(204)
    expect(await response.text()).toBe("")
  })

  test("transaction inconnue : 404", async () => {
    transactions.delete.mockRejectedValue(
      new NotFound("Location ou vente introuvable.")
    )
    const response = await DELETE_ONE(
      request("transaction/nope", { method: "DELETE" }),
      ctx("nope")
    )
    expect(response.status).toBe(404)
  })
})

describe("POST /transactions/status", () => {
  const post = (body: string) =>
    SET_STATUS(request("transactions/status", json("POST", body)))

  test("passe le corps au service et renvoie le résultat transaction par transaction", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Location ou vente introuvable." }],
    }
    transactions.setStatusMany.mockResolvedValue(result)
    const response = await post('{"ids":["a","b"],"status":"terminated"}')
    expect(transactions.setStatusMany).toHaveBeenCalledWith({
      ids: ["a", "b"],
      status: "terminated",
    })
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(result)
  })

  test("une entrée refusée par le service répond 400, un accès refusé 403", async () => {
    transactions.setStatusMany.mockRejectedValueOnce(validationError())
    expect((await post('{"ids":[]}')).status).toBe(400)
    transactions.setStatusMany.mockRejectedValueOnce(
      new ForbiddenError("transaction:update")
    )
    expect((await post('{"ids":["a"],"status":"ongoing"}')).status).toBe(403)
  })

  test("un corps qui n'est pas un objet JSON répond 400, sans appeler le service", async () => {
    expect((await post("[]")).status).toBe(400)
    expect(transactions.setStatusMany).not.toHaveBeenCalled()
  })
})

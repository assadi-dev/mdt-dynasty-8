// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"
import { z } from "zod"

import { Conflict, NotFound } from "@/core/http/http-errors"
import { TransactionTypesServicesImpl } from "@/features/transaction-types/services"
import { ERROR_REASON, ForbiddenError, ValidationError } from "@/lib/errors"

import { POST } from "../transaction-type/route"
import {
  DELETE as DELETE_ONE,
  GET as GET_ONE,
  PATCH,
} from "../transaction-type/[id]/route"
import { DELETE, GET } from "../transaction-types/route"
import { POST as POST_ZONE } from "../transaction-types/zone/route"

vi.mock("@/features/transaction-types/services", () => ({
  TransactionTypesServicesImpl: {
    getById: vi.fn(),
    collections: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
    setZoneMany: vi.fn(),
  },
}))

const transactionTypes = vi.mocked(TransactionTypesServicesImpl)

const transactionType = {
  id: "type-id",
  name: "Location LS",
  value: 20,
  operator: "decrease",
  commercialMode: "rental",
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

describe("GET /transaction-types", () => {
  test("passe la query string au service, en texte, et renvoie la page", async () => {
    transactionTypes.collections.mockResolvedValue({
      items: [transactionType],
      total: 1,
      page: 1,
      pageSize: 25,
      pageCount: 1,
    } as never)

    const response = await GET(
      request(
        "transaction-types?orderBy=createdAt&orderDirection=asc&search=ls"
      )
    )

    expect(transactionTypes.collections).toHaveBeenCalledWith({
      orderBy: "createdAt",
      orderDirection: "asc",
      search: "ls",
    })
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body).toMatchObject({ total: 1 })
    // La valeur négative décimale traverse le JSON telle quelle.
    expect(body.items[0]).toMatchObject({ value: 20, operator: "decrease" })
  })

  test("sans query string : appel sans paramètre", async () => {
    transactionTypes.collections.mockResolvedValue({} as never)
    await GET(request("transaction-types"))
    expect(transactionTypes.collections).toHaveBeenCalledWith({})
  })

  test("un refus du service devient son statut et sa reason", async () => {
    transactionTypes.collections.mockRejectedValue(
      new ForbiddenError("transaction-type:read")
    )
    const response = await GET(request("transaction-types"))
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.forbidden,
    })
  })

  test("une validation refusée répond 400", async () => {
    transactionTypes.collections.mockRejectedValue(validationError())
    expect((await GET(request("transaction-types?page=abc"))).status).toBe(400)
  })
})

describe("DELETE /transaction-types", () => {
  test("supprime les ids du corps et renvoie le résultat type par type", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Type de transaction introuvable." }],
    }
    transactionTypes.deleteMany.mockResolvedValue(result)
    const response = await DELETE(
      request("transaction-types", json("DELETE", '{"ids":["a","b"]}'))
    )
    expect(transactionTypes.deleteMany).toHaveBeenCalledWith({
      ids: ["a", "b"],
    })
    // Un échec partiel reste un 200 : le détail est dans `fail`.
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(result)
  })

  test("une sélection vide refusée par le service répond 400", async () => {
    transactionTypes.deleteMany.mockRejectedValue(validationError())
    const response = await DELETE(
      request("transaction-types", json("DELETE", '{"ids":[]}'))
    )
    expect(response.status).toBe(400)
  })

  test("un corps qui n'est pas un objet JSON répond 400, sans appeler le service", async () => {
    for (const body of ["pas du json", "[1]", ""]) {
      const response = await DELETE(
        request("transaction-types", json("DELETE", body))
      )
      expect(response.status).toBe(400)
    }
    expect(transactionTypes.deleteMany).not.toHaveBeenCalled()
  })
})

describe("POST /transaction-types/zone", () => {
  test("affecte les ids du corps au secteur et renvoie le résultat marge par marge", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Type de transaction introuvable." }],
    }
    transactionTypes.setZoneMany.mockResolvedValue(result)
    const response = await POST_ZONE(
      request(
        "transaction-types/zone",
        json("POST", '{"ids":["a","b"],"zoneId":"zone-id"}')
      )
    )
    expect(transactionTypes.setZoneMany).toHaveBeenCalledWith({
      ids: ["a", "b"],
      zoneId: "zone-id",
    })
    // Un échec partiel reste un 200 : le détail est dans `fail`.
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(result)
  })

  test("`zoneId: null` détache : le corps est transmis tel quel", async () => {
    transactionTypes.setZoneMany.mockResolvedValue({ success: ["a"], fail: [] })
    const response = await POST_ZONE(
      request(
        "transaction-types/zone",
        json("POST", '{"ids":["a"],"zoneId":null}')
      )
    )
    expect(transactionTypes.setZoneMany).toHaveBeenCalledWith({
      ids: ["a"],
      zoneId: null,
    })
    expect(response.status).toBe(200)
  })

  test("secteur inconnu : 404 avec le message du service", async () => {
    transactionTypes.setZoneMany.mockRejectedValue(
      new NotFound("Zone introuvable.")
    )
    const response = await POST_ZONE(
      request(
        "transaction-types/zone",
        json("POST", '{"ids":["a"],"zoneId":"nope"}')
      )
    )
    expect(response.status).toBe(404)
    expect((await response.json()).message).toBe("Zone introuvable.")
  })

  test("une demande invalide refusée par le service répond 400", async () => {
    transactionTypes.setZoneMany.mockRejectedValue(validationError())
    const response = await POST_ZONE(
      request("transaction-types/zone", json("POST", '{"ids":[]}'))
    )
    expect(response.status).toBe(400)
  })

  test("sans la permission : 403 avec sa reason", async () => {
    transactionTypes.setZoneMany.mockRejectedValue(
      new ForbiddenError("transaction-type:update")
    )
    const response = await POST_ZONE(
      request(
        "transaction-types/zone",
        json("POST", '{"ids":["a"],"zoneId":"z"}')
      )
    )
    expect(response.status).toBe(403)
    expect((await response.json()).reason).toBe(ERROR_REASON.forbidden)
  })

  test("un corps qui n'est pas un objet JSON répond 400, sans appeler le service", async () => {
    for (const body of ["pas du json", "[1]", ""]) {
      const response = await POST_ZONE(
        request("transaction-types/zone", json("POST", body))
      )
      expect(response.status).toBe(400)
    }
    expect(transactionTypes.setZoneMany).not.toHaveBeenCalled()
  })
})

describe("POST /transaction-type", () => {
  test("crée le type avec son pourcentage entier, son opérateur et son mode de commercialisation, et répond 201", async () => {
    transactionTypes.create.mockResolvedValue(transactionType as never)
    const response = await POST(
      request(
        "transaction-type",
        json(
          "POST",
          '{"name":"Location LS","value":20,"operator":"decrease","commercialMode":"rental"}'
        )
      )
    )
    expect(transactionTypes.create).toHaveBeenCalledWith({
      name: "Location LS",
      value: 20,
      operator: "decrease",
      commercialMode: "rental",
    })
    expect(response.status).toBe(201)
    expect(await response.json()).toMatchObject({
      id: "type-id",
      value: 20,
      operator: "decrease",
      commercialMode: "rental",
    })
  })

  test("un nom déjà pris répond 409 avec le message du service", async () => {
    transactionTypes.create.mockRejectedValue(
      new Conflict("Un type de transaction porte déjà ce nom.")
    )
    const response = await POST(
      request(
        "transaction-type",
        json("POST", '{"name":"Ventes LS","value":1,"operator":"increase"}')
      )
    )
    expect(response.status).toBe(409)
    expect(await response.json()).toEqual({
      message: "Un type de transaction porte déjà ce nom.",
    })
  })

  test("un corps invalide répond 400, sans appeler le service", async () => {
    const response = await POST(
      request("transaction-type", json("POST", "nope"))
    )
    expect(response.status).toBe(400)
    expect(transactionTypes.create).not.toHaveBeenCalled()
  })
})

describe("GET /transaction-type/[id]", () => {
  test("renvoie le type", async () => {
    transactionTypes.getById.mockResolvedValue(transactionType as never)
    const response = await GET_ONE(
      request("transaction-type/type-id"),
      ctx("type-id")
    )
    expect(transactionTypes.getById).toHaveBeenCalledWith("type-id")
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ id: "type-id" })
  })

  test("type inconnu : 404", async () => {
    transactionTypes.getById.mockRejectedValue(
      new NotFound("Type de transaction introuvable.")
    )
    const response = await GET_ONE(
      request("transaction-type/nope"),
      ctx("nope")
    )
    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({
      message: "Type de transaction introuvable.",
    })
  })
})

describe("PATCH /transaction-type/[id]", () => {
  test("l'id vient de l'URL, le corps ne porte que les champs modifiés", async () => {
    transactionTypes.update.mockResolvedValue({
      ...transactionType,
      value: 5,
      operator: "increase",
    } as never)
    const response = await PATCH(
      request(
        "transaction-type/type-id",
        json("PATCH", '{"value":5,"operator":"increase"}')
      ),
      ctx("type-id")
    )
    expect(transactionTypes.update).toHaveBeenCalledWith("type-id", {
      value: 5,
      operator: "increase",
    })
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      value: 5,
      operator: "increase",
    })
  })

  test("un nom déjà pris répond 409", async () => {
    transactionTypes.update.mockRejectedValue(
      new Conflict("Un type de transaction porte déjà ce nom.")
    )
    const response = await PATCH(
      request(
        "transaction-type/type-id",
        json("PATCH", '{"name":"Ventes LS"}')
      ),
      ctx("type-id")
    )
    expect(response.status).toBe(409)
  })

  test("type inconnu : 404", async () => {
    transactionTypes.update.mockRejectedValue(
      new NotFound("Type de transaction introuvable.")
    )
    const response = await PATCH(
      request("transaction-type/nope", json("PATCH", '{"value":2}')),
      ctx("nope")
    )
    expect(response.status).toBe(404)
  })

  test("un corps invalide répond 400, sans appeler le service", async () => {
    const response = await PATCH(
      request("transaction-type/type-id", json("PATCH", "[]")),
      ctx("type-id")
    )
    expect(response.status).toBe(400)
    expect(transactionTypes.update).not.toHaveBeenCalled()
  })
})

describe("DELETE /transaction-type/[id]", () => {
  test("supprime le type et répond 204, sans corps", async () => {
    transactionTypes.delete.mockResolvedValue(undefined)
    const response = await DELETE_ONE(
      request("transaction-type/type-id", { method: "DELETE" }),
      ctx("type-id")
    )
    expect(transactionTypes.delete).toHaveBeenCalledWith("type-id")
    expect(response.status).toBe(204)
    expect(await response.text()).toBe("")
  })

  test("type inconnu : 404", async () => {
    transactionTypes.delete.mockRejectedValue(
      new NotFound("Type de transaction introuvable.")
    )
    const response = await DELETE_ONE(
      request("transaction-type/nope", { method: "DELETE" }),
      ctx("nope")
    )
    expect(response.status).toBe(404)
  })

  test("sans la permission : 403 avec sa reason", async () => {
    transactionTypes.delete.mockRejectedValue(
      new ForbiddenError("transaction-type:delete")
    )
    const response = await DELETE_ONE(
      request("transaction-type/type-id", { method: "DELETE" }),
      ctx("type-id")
    )
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.forbidden,
    })
  })
})

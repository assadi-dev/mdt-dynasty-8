// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { NotFound } from "@/core/http/http-errors"
import { ClientsServicesImpl } from "@/features/clients/services"
import { ERROR_REASON, ForbiddenError, ValidationError } from "@/lib/errors"
import { z } from "zod"

import { POST } from "../client/route"
import {
  DELETE as DELETE_ONE,
  GET as GET_ONE,
  PATCH,
} from "../client/[id]/route"
import { POST as DECLARE_DEATH } from "../clients/death/route"
import { DELETE, GET } from "../clients/route"

vi.mock("@/features/clients/services", () => ({
  ClientsServicesImpl: {
    getById: vi.fn(),
    collections: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
    declareDeathMany: vi.fn(),
  },
}))

const clients = vi.mocked(ClientsServicesImpl)

const client = {
  id: "client-id",
  firstName: "Weston",
  lastName: "Dominic",
  phone: "",
  gender: "male",
  isDead: false,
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

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("GET /clients", () => {
  test("passe la query string au service, en texte, et renvoie la page", async () => {
    const page = {
      items: [client],
      total: 1,
      page: 2,
      pageSize: 10,
      pageCount: 1,
    }
    clients.collections.mockResolvedValue({ ...page, items: [client] } as never)

    const response = await GET(
      request("clients?page=2&pageSize=10&search=jean&isDead=false")
    )

    expect(clients.collections).toHaveBeenCalledWith({
      page: "2",
      pageSize: "10",
      search: "jean",
      isDead: "false",
    })
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ total: 1, page: 2 })
  })

  test("sans query string : appel sans paramètre", async () => {
    clients.collections.mockResolvedValue({} as never)
    await GET(request("clients"))
    expect(clients.collections).toHaveBeenCalledWith({})
  })

  test("un refus du service devient son statut et sa reason", async () => {
    clients.collections.mockRejectedValue(new ForbiddenError("client:read"))
    const response = await GET(request("clients"))
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.forbidden,
    })
  })

  test("une validation refusée répond 400", async () => {
    clients.collections.mockRejectedValue(
      new ValidationError(z.number().safeParse("x").error!)
    )
    expect((await GET(request("clients?page=abc"))).status).toBe(400)
  })
})

describe("DELETE /clients", () => {
  test("supprime les ids du corps et renvoie le résultat client par client", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Client introuvable." }],
    }
    clients.deleteMany.mockResolvedValue(result)
    const response = await DELETE(
      request("clients", json("DELETE", '{"ids":["a","b"]}'))
    )
    expect(clients.deleteMany).toHaveBeenCalledWith({ ids: ["a", "b"] })
    // Un échec partiel reste un 200 : le détail est dans `fail`.
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(result)
  })

  test("une sélection vide refusée par le service répond 400", async () => {
    clients.deleteMany.mockRejectedValue(
      new ValidationError(z.number().safeParse("x").error!)
    )
    const response = await DELETE(
      request("clients", json("DELETE", '{"ids":[]}'))
    )
    expect(response.status).toBe(400)
  })

  test("un corps qui n'est pas un objet JSON répond 400, sans appeler le service", async () => {
    for (const body of ["pas du json", "[1]", ""]) {
      const response = await DELETE(request("clients", json("DELETE", body)))
      expect(response.status).toBe(400)
    }
    expect(clients.deleteMany).not.toHaveBeenCalled()
  })
})

describe("POST /client", () => {
  test("crée le client et répond 201", async () => {
    clients.create.mockResolvedValue(client as never)
    const body = '{"firstName":"Weston","lastName":"Dominic","gender":"male"}'
    const response = await POST(request("client", json("POST", body)))
    expect(clients.create).toHaveBeenCalledWith({
      firstName: "Weston",
      lastName: "Dominic",
      gender: "male",
    })
    expect(response.status).toBe(201)
    expect(await response.json()).toMatchObject({ id: "client-id" })
  })

  test("un corps invalide répond 400, sans appeler le service", async () => {
    const response = await POST(request("client", json("POST", "nope")))
    expect(response.status).toBe(400)
    expect(clients.create).not.toHaveBeenCalled()
  })
})

describe("GET /client/[id]", () => {
  test("renvoie le client", async () => {
    clients.getById.mockResolvedValue(client as never)
    const response = await GET_ONE(
      request("client/client-id"),
      ctx("client-id")
    )
    expect(clients.getById).toHaveBeenCalledWith("client-id")
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ id: "client-id" })
  })

  test("client inconnu : 404", async () => {
    clients.getById.mockRejectedValue(new NotFound("Client introuvable."))
    const response = await GET_ONE(request("client/nope"), ctx("nope"))
    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ message: "Client introuvable." })
  })
})

describe("PATCH /client/[id]", () => {
  test("l'id vient de l'URL, le corps ne porte que les champs modifiés", async () => {
    clients.update.mockResolvedValue({ ...client, isDead: true } as never)
    const response = await PATCH(
      request("client/client-id", json("PATCH", '{"isDead":true}')),
      ctx("client-id")
    )
    expect(clients.update).toHaveBeenCalledWith("client-id", { isDead: true })
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ isDead: true })
  })

  test("client inconnu : 404", async () => {
    clients.update.mockRejectedValue(new NotFound("Client introuvable."))
    const response = await PATCH(
      request("client/nope", json("PATCH", '{"isDead":true}')),
      ctx("nope")
    )
    expect(response.status).toBe(404)
  })

  test("un corps invalide répond 400, sans appeler le service", async () => {
    const response = await PATCH(
      request("client/client-id", json("PATCH", "[]")),
      ctx("client-id")
    )
    expect(response.status).toBe(400)
    expect(clients.update).not.toHaveBeenCalled()
  })
})

describe("DELETE /client/[id]", () => {
  test("supprime le client et répond 204, sans corps", async () => {
    clients.delete.mockResolvedValue(undefined)
    const response = await DELETE_ONE(
      request("client/client-id", { method: "DELETE" }),
      ctx("client-id")
    )
    expect(clients.delete).toHaveBeenCalledWith("client-id")
    expect(response.status).toBe(204)
    expect(await response.text()).toBe("")
  })

  test("client inconnu : 404", async () => {
    clients.delete.mockRejectedValue(new NotFound("Client introuvable."))
    const response = await DELETE_ONE(
      request("client/nope", { method: "DELETE" }),
      ctx("nope")
    )
    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ message: "Client introuvable." })
  })

  test("sans la permission : 403 avec sa reason", async () => {
    clients.delete.mockRejectedValue(new ForbiddenError("client:delete"))
    const response = await DELETE_ONE(
      request("client/client-id", { method: "DELETE" }),
      ctx("client-id")
    )
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.forbidden,
    })
  })
})

describe("POST /clients/death", () => {
  test("transmet les ids et l'état du corps, renvoie le résultat client par client", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Client introuvable." }],
    }
    clients.declareDeathMany.mockResolvedValue(result)
    const response = await DECLARE_DEATH(
      request("clients/death", json("POST", '{"ids":["a","b"],"isDead":true}'))
    )
    expect(clients.declareDeathMany).toHaveBeenCalledWith({
      ids: ["a", "b"],
      isDead: true,
    })
    // Un échec partiel reste un 200 : le détail est dans `fail`.
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(result)
  })

  test("une entrée refusée par le service répond 400", async () => {
    clients.declareDeathMany.mockRejectedValue(
      new ValidationError(z.number().safeParse("x").error!)
    )
    const response = await DECLARE_DEATH(
      request("clients/death", json("POST", '{"ids":[],"isDead":true}'))
    )
    expect(response.status).toBe(400)
  })

  test("sans la permission : 403 avec sa reason", async () => {
    clients.declareDeathMany.mockRejectedValue(
      new ForbiddenError("client:update")
    )
    const response = await DECLARE_DEATH(
      request("clients/death", json("POST", '{"ids":["a"],"isDead":true}'))
    )
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.forbidden,
    })
  })

  test("un corps qui n'est pas un objet JSON répond 400, sans appeler le service", async () => {
    for (const body of ["pas du json", "[1]", ""]) {
      const response = await DECLARE_DEATH(
        request("clients/death", json("POST", body))
      )
      expect(response.status).toBe(400)
    }
    expect(clients.declareDeathMany).not.toHaveBeenCalled()
  })
})

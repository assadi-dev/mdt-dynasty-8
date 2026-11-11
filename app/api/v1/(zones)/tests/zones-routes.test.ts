// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"
import { z } from "zod"

import { Conflict, NotFound } from "@/core/http/http-errors"
import { ZonesServicesImpl } from "@/features/zones/services"
import {
  ERROR_REASON,
  ForbiddenError,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"

import { POST } from "../zone/route"
import { DELETE as DELETE_ONE, GET as GET_ONE, PATCH } from "../zone/[id]/route"
import { DELETE, GET } from "../zones/route"

vi.mock("@/features/zones/services", () => ({
  ZonesServicesImpl: {
    getById: vi.fn(),
    collections: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
}))

const zones = vi.mocked(ZonesServicesImpl)

const zone = {
  id: "zone-id",
  name: "Nord",
  description: null,
  createdAt: new Date("2026-11-09T10:00:00Z"),
  updatedAt: new Date("2026-11-09T11:00:00Z"),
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

describe("DELETE /zones", () => {
  test("supprime les ids du corps et renvoie le résultat zone par zone", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Zone introuvable." }],
    }
    zones.deleteMany.mockResolvedValue(result)
    const response = await DELETE(
      request("zones", json("DELETE", '{"ids":["a","b"]}'))
    )
    expect(zones.deleteMany).toHaveBeenCalledWith({ ids: ["a", "b"] })
    // Un échec partiel reste un 200 : le détail est dans `fail`.
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(result)
  })

  test("une sélection vide refusée par le service répond 400", async () => {
    zones.deleteMany.mockRejectedValue(validationError())
    const response = await DELETE(
      request("zones", json("DELETE", '{"ids":[]}'))
    )
    expect(response.status).toBe(400)
  })

  test("un corps qui n'est pas un objet JSON répond 400, sans appeler le service", async () => {
    for (const body of ["pas du json", "[1]", ""]) {
      const response = await DELETE(request("zones", json("DELETE", body)))
      expect(response.status).toBe(400)
    }
    expect(zones.deleteMany).not.toHaveBeenCalled()
  })

  test("sans la permission : 403 avec sa reason", async () => {
    zones.deleteMany.mockRejectedValue(new ForbiddenError("zone:delete"))
    const response = await DELETE(
      request("zones", json("DELETE", '{"ids":["a"]}'))
    )
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.forbidden,
    })
  })
})

describe("POST /zone", () => {
  test("crée la zone avec son nom et sa description, et répond 201", async () => {
    zones.create.mockResolvedValue(zone as never)
    const response = await POST(
      request(
        "zone",
        json("POST", '{"name":"Nord","description":"Blaine County"}')
      )
    )
    expect(zones.create).toHaveBeenCalledWith({
      name: "Nord",
      description: "Blaine County",
    })
    expect(response.status).toBe(201)
    expect(await response.json()).toMatchObject({ id: "zone-id", name: "Nord" })
  })

  test("un nom déjà pris répond 409 avec le message du service", async () => {
    zones.create.mockRejectedValue(new Conflict("Une zone porte déjà ce nom."))
    const response = await POST(
      request("zone", json("POST", '{"name":"Nord"}'))
    )
    expect(response.status).toBe(409)
    expect(await response.json()).toEqual({
      message: "Une zone porte déjà ce nom.",
    })
  })

  test("un corps invalide répond 400, sans appeler le service", async () => {
    const response = await POST(request("zone", json("POST", "nope")))
    expect(response.status).toBe(400)
    expect(zones.create).not.toHaveBeenCalled()
  })

  test("sans la permission : 403", async () => {
    zones.create.mockRejectedValue(new ForbiddenError("zone:create"))
    const response = await POST(
      request("zone", json("POST", '{"name":"Nord"}'))
    )
    expect(response.status).toBe(403)
  })
})

describe("GET /zone/[id]", () => {
  test("renvoie la zone", async () => {
    zones.getById.mockResolvedValue(zone as never)
    const response = await GET_ONE(request("zone/zone-id"), ctx("zone-id"))
    expect(zones.getById).toHaveBeenCalledWith("zone-id")
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ id: "zone-id" })
  })

  test("zone inconnue : 404", async () => {
    zones.getById.mockRejectedValue(new NotFound("Zone introuvable."))
    const response = await GET_ONE(request("zone/nope"), ctx("nope"))
    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ message: "Zone introuvable." })
  })
})

describe("PATCH /zone/[id]", () => {
  test("l'id vient de l'URL, le corps ne porte que les champs modifiés", async () => {
    zones.update.mockResolvedValue({ ...zone, name: "Sud" } as never)
    const response = await PATCH(
      request("zone/zone-id", json("PATCH", '{"name":"Sud"}')),
      ctx("zone-id")
    )
    expect(zones.update).toHaveBeenCalledWith("zone-id", { name: "Sud" })
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ name: "Sud" })
  })

  test("`description: null` traverse la route : c'est l'effacement de la description", async () => {
    zones.update.mockResolvedValue(zone as never)
    await PATCH(
      request("zone/zone-id", json("PATCH", '{"description":null}')),
      ctx("zone-id")
    )
    expect(zones.update).toHaveBeenCalledWith("zone-id", { description: null })
  })

  test("un nom déjà pris répond 409", async () => {
    zones.update.mockRejectedValue(new Conflict("Une zone porte déjà ce nom."))
    const response = await PATCH(
      request("zone/zone-id", json("PATCH", '{"name":"Sud"}')),
      ctx("zone-id")
    )
    expect(response.status).toBe(409)
  })

  test("zone inconnue : 404", async () => {
    zones.update.mockRejectedValue(new NotFound("Zone introuvable."))
    const response = await PATCH(
      request("zone/nope", json("PATCH", '{"name":"Sud"}')),
      ctx("nope")
    )
    expect(response.status).toBe(404)
  })

  test("un corps invalide répond 400, sans appeler le service", async () => {
    const response = await PATCH(
      request("zone/zone-id", json("PATCH", "[]")),
      ctx("zone-id")
    )
    expect(response.status).toBe(400)
    expect(zones.update).not.toHaveBeenCalled()
  })
})

describe("DELETE /zone/[id]", () => {
  test("supprime la zone et répond 204, sans corps", async () => {
    zones.delete.mockResolvedValue(undefined)
    const response = await DELETE_ONE(
      request("zone/zone-id", { method: "DELETE" }),
      ctx("zone-id")
    )
    expect(zones.delete).toHaveBeenCalledWith("zone-id")
    expect(response.status).toBe(204)
    expect(await response.text()).toBe("")
  })

  test("zone inconnue : 404", async () => {
    zones.delete.mockRejectedValue(new NotFound("Zone introuvable."))
    const response = await DELETE_ONE(
      request("zone/nope", { method: "DELETE" }),
      ctx("nope")
    )
    expect(response.status).toBe(404)
  })

  test("sans la permission : 403 avec sa reason", async () => {
    zones.delete.mockRejectedValue(new ForbiddenError("zone:delete"))
    const response = await DELETE_ONE(
      request("zone/zone-id", { method: "DELETE" }),
      ctx("zone-id")
    )
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.forbidden,
    })
  })
})

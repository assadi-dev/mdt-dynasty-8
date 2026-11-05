// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"
import { z } from "zod"

import { Conflict, NotFound } from "@/core/http/http-errors"
import { PropertyTypesServicesImpl } from "@/features/property-types/services"
import { ERROR_REASON, ForbiddenError, ValidationError } from "@/lib/errors"

import { POST } from "../property-type/route"
import {
  DELETE as DELETE_ONE,
  GET as GET_ONE,
  PATCH,
} from "../property-type/[id]/route"
import { DELETE, GET } from "../property-types/route"
import { POST as POST_VISIBILITY } from "../property-types/visibility/route"
import { GET as GET_VISIBLE } from "../property-types/visible/route"

vi.mock("@/features/property-types/services", () => ({
  PropertyTypesServicesImpl: {
    getById: vi.fn(),
    visible: vi.fn(),
    collections: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
    setVisibilityMany: vi.fn(),
  },
}))

const propertyTypes = vi.mocked(PropertyTypesServicesImpl)

const propertyType = {
  id: "type-id",
  name: "Prestige Sud",
  isVisible: true,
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

describe("GET /property-types", () => {
  test("passe la query string au service, en texte, et renvoie la page", async () => {
    propertyTypes.collections.mockResolvedValue({
      items: [propertyType],
      total: 1,
      page: 1,
      pageSize: 25,
      pageCount: 1,
    } as never)

    const response = await GET(
      request("property-types?orderBy=name&orderDirection=asc&isVisible=true")
    )

    expect(propertyTypes.collections).toHaveBeenCalledWith({
      orderBy: "name",
      orderDirection: "asc",
      isVisible: "true",
    })
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ total: 1 })
  })

  test("sans query string : appel sans paramètre", async () => {
    propertyTypes.collections.mockResolvedValue({} as never)
    await GET(request("property-types"))
    expect(propertyTypes.collections).toHaveBeenCalledWith({})
  })

  test("un refus du service devient son statut et sa reason", async () => {
    propertyTypes.collections.mockRejectedValue(
      new ForbiddenError("property-type:read")
    )
    const response = await GET(request("property-types"))
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.forbidden,
    })
  })

  test("une validation refusée répond 400", async () => {
    propertyTypes.collections.mockRejectedValue(validationError())
    expect((await GET(request("property-types?page=abc"))).status).toBe(400)
  })
})

describe("GET /property-types/visible", () => {
  test("publique : rend la liste des types visibles, sans page ni paramètre", async () => {
    propertyTypes.visible.mockResolvedValue([
      { id: "type-id", name: "Prestige Sud" },
    ])

    const response = await GET_VISIBLE()

    expect(propertyTypes.visible).toHaveBeenCalledWith()
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual([
      { id: "type-id", name: "Prestige Sud" },
    ])
  })

  test("une panne du service devient une réponse d'erreur", async () => {
    propertyTypes.visible.mockRejectedValue(new Error("base indisponible"))
    expect((await GET_VISIBLE()).status).toBe(500)
  })
})

describe("DELETE /property-types", () => {
  test("supprime les ids du corps et renvoie le résultat type par type", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Type de bien introuvable." }],
    }
    propertyTypes.deleteMany.mockResolvedValue(result)
    const response = await DELETE(
      request("property-types", json("DELETE", '{"ids":["a","b"]}'))
    )
    expect(propertyTypes.deleteMany).toHaveBeenCalledWith({ ids: ["a", "b"] })
    // Un échec partiel reste un 200 : le détail est dans `fail`.
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(result)
  })

  test("une sélection vide refusée par le service répond 400", async () => {
    propertyTypes.deleteMany.mockRejectedValue(validationError())
    const response = await DELETE(
      request("property-types", json("DELETE", '{"ids":[]}'))
    )
    expect(response.status).toBe(400)
  })

  test("un corps qui n'est pas un objet JSON répond 400, sans appeler le service", async () => {
    for (const body of ["pas du json", "[1]", ""]) {
      const response = await DELETE(
        request("property-types", json("DELETE", body))
      )
      expect(response.status).toBe(400)
    }
    expect(propertyTypes.deleteMany).not.toHaveBeenCalled()
  })
})

describe("POST /property-types/visibility", () => {
  test("applique la visibilité aux ids du corps et renvoie le résultat type par type", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Type de bien introuvable." }],
    }
    propertyTypes.setVisibilityMany.mockResolvedValue(result)
    const response = await POST_VISIBILITY(
      request(
        "property-types/visibility",
        json("POST", '{"ids":["a","b"],"isVisible":false}')
      )
    )
    expect(propertyTypes.setVisibilityMany).toHaveBeenCalledWith({
      ids: ["a", "b"],
      isVisible: false,
    })
    // Un échec partiel reste un 200 : le détail est dans `fail`.
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(result)
  })

  test("une demande invalide refusée par le service répond 400", async () => {
    propertyTypes.setVisibilityMany.mockRejectedValue(validationError())
    const response = await POST_VISIBILITY(
      request(
        "property-types/visibility",
        json("POST", '{"ids":[],"isVisible":true}')
      )
    )
    expect(response.status).toBe(400)
  })

  test("sans la permission : 403 avec la raison stable", async () => {
    propertyTypes.setVisibilityMany.mockRejectedValue(
      new ForbiddenError("property-type:update")
    )
    const response = await POST_VISIBILITY(
      request(
        "property-types/visibility",
        json("POST", '{"ids":["a"],"isVisible":true}')
      )
    )
    expect(response.status).toBe(403)
    expect((await response.json()).reason).toBe(ERROR_REASON.forbidden)
  })

  test("un corps qui n'est pas un objet JSON répond 400, sans appeler le service", async () => {
    const response = await POST_VISIBILITY(
      request("property-types/visibility", json("POST", "pas du json"))
    )
    expect(response.status).toBe(400)
    expect(propertyTypes.setVisibilityMany).not.toHaveBeenCalled()
  })
})

describe("POST /property-type", () => {
  test("crée le type et répond 201", async () => {
    propertyTypes.create.mockResolvedValue(propertyType as never)
    const response = await POST(
      request(
        "property-type",
        json("POST", '{"name":"Prestige Sud","isVisible":false}')
      )
    )
    expect(propertyTypes.create).toHaveBeenCalledWith({
      name: "Prestige Sud",
      isVisible: false,
    })
    expect(response.status).toBe(201)
    expect(await response.json()).toMatchObject({ id: "type-id" })
  })

  test("un nom déjà pris répond 409 avec le message du service", async () => {
    propertyTypes.create.mockRejectedValue(
      new Conflict("Un type de bien porte déjà ce nom.")
    )
    const response = await POST(
      request("property-type", json("POST", '{"name":"Garage"}'))
    )
    expect(response.status).toBe(409)
    expect(await response.json()).toEqual({
      message: "Un type de bien porte déjà ce nom.",
    })
  })

  test("un corps invalide répond 400, sans appeler le service", async () => {
    const response = await POST(request("property-type", json("POST", "nope")))
    expect(response.status).toBe(400)
    expect(propertyTypes.create).not.toHaveBeenCalled()
  })
})

describe("GET /property-type/[id]", () => {
  test("renvoie le type", async () => {
    propertyTypes.getById.mockResolvedValue(propertyType as never)
    const response = await GET_ONE(
      request("property-type/type-id"),
      ctx("type-id")
    )
    expect(propertyTypes.getById).toHaveBeenCalledWith("type-id")
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ id: "type-id" })
  })

  test("type inconnu : 404", async () => {
    propertyTypes.getById.mockRejectedValue(
      new NotFound("Type de bien introuvable.")
    )
    const response = await GET_ONE(request("property-type/nope"), ctx("nope"))
    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({
      message: "Type de bien introuvable.",
    })
  })
})

describe("PATCH /property-type/[id]", () => {
  test("l'id vient de l'URL, le corps ne porte que les champs modifiés", async () => {
    propertyTypes.update.mockResolvedValue({
      ...propertyType,
      isVisible: false,
    } as never)
    const response = await PATCH(
      request("property-type/type-id", json("PATCH", '{"isVisible":false}')),
      ctx("type-id")
    )
    expect(propertyTypes.update).toHaveBeenCalledWith("type-id", {
      isVisible: false,
    })
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ isVisible: false })
  })

  test("un nom déjà pris répond 409", async () => {
    propertyTypes.update.mockRejectedValue(
      new Conflict("Un type de bien porte déjà ce nom.")
    )
    const response = await PATCH(
      request("property-type/type-id", json("PATCH", '{"name":"Garage"}')),
      ctx("type-id")
    )
    expect(response.status).toBe(409)
  })

  test("type inconnu : 404", async () => {
    propertyTypes.update.mockRejectedValue(
      new NotFound("Type de bien introuvable.")
    )
    const response = await PATCH(
      request("property-type/nope", json("PATCH", '{"isVisible":false}')),
      ctx("nope")
    )
    expect(response.status).toBe(404)
  })

  test("un corps invalide répond 400, sans appeler le service", async () => {
    const response = await PATCH(
      request("property-type/type-id", json("PATCH", "[]")),
      ctx("type-id")
    )
    expect(response.status).toBe(400)
    expect(propertyTypes.update).not.toHaveBeenCalled()
  })
})

describe("DELETE /property-type/[id]", () => {
  test("supprime le type et répond 204, sans corps", async () => {
    propertyTypes.delete.mockResolvedValue(undefined)
    const response = await DELETE_ONE(
      request("property-type/type-id", { method: "DELETE" }),
      ctx("type-id")
    )
    expect(propertyTypes.delete).toHaveBeenCalledWith("type-id")
    expect(response.status).toBe(204)
    expect(await response.text()).toBe("")
  })

  test("type inconnu : 404", async () => {
    propertyTypes.delete.mockRejectedValue(
      new NotFound("Type de bien introuvable.")
    )
    const response = await DELETE_ONE(
      request("property-type/nope", { method: "DELETE" }),
      ctx("nope")
    )
    expect(response.status).toBe(404)
  })

  test("sans la permission : 403 avec sa reason", async () => {
    propertyTypes.delete.mockRejectedValue(
      new ForbiddenError("property-type:delete")
    )
    const response = await DELETE_ONE(
      request("property-type/type-id", { method: "DELETE" }),
      ctx("type-id")
    )
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.forbidden,
    })
  })
})

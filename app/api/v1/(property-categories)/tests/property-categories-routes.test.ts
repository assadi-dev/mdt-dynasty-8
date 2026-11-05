// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"
import { z } from "zod"

import { Conflict, NotFound } from "@/core/http/http-errors"
import { PropertyCategoriesServicesImpl } from "@/features/property-categories/services"
import { ERROR_REASON, ForbiddenError, ValidationError } from "@/lib/errors"

import { POST } from "../property-category/route"
import {
  DELETE as DELETE_ONE,
  GET as GET_ONE,
  PATCH,
} from "../property-category/[id]/route"
import { DELETE, GET } from "../property-categories/route"
import { POST as POST_VISIBILITY } from "../property-categories/visibility/route"
import { GET as GET_VISIBLE } from "../property-categories/visible/route"

vi.mock("@/features/property-categories/services", () => ({
  PropertyCategoriesServicesImpl: {
    getById: vi.fn(),
    collections: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
    setVisibilityMany: vi.fn(),
    visible: vi.fn(),
  },
}))

const categories = vi.mocked(PropertyCategoriesServicesImpl)

const category = {
  id: "cat-id",
  name: "Luxe",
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

describe("GET /property-categories", () => {
  test("passe la query string au service, en texte, et renvoie la page", async () => {
    categories.collections.mockResolvedValue({
      items: [category],
      total: 1,
      page: 2,
      pageSize: 10,
      pageCount: 1,
    } as never)

    const response = await GET(
      request("property-categories?page=2&pageSize=10&search=lux")
    )

    expect(categories.collections).toHaveBeenCalledWith({
      page: "2",
      pageSize: "10",
      search: "lux",
    })
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ total: 1, page: 2 })
  })

  test("sans query string : appel sans paramètre", async () => {
    categories.collections.mockResolvedValue({} as never)
    await GET(request("property-categories"))
    expect(categories.collections).toHaveBeenCalledWith({})
  })

  test("un refus du service devient son statut et sa reason", async () => {
    categories.collections.mockRejectedValue(
      new ForbiddenError("property-category:read")
    )
    const response = await GET(request("property-categories"))
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.forbidden,
    })
  })

  test("une validation refusée répond 400", async () => {
    categories.collections.mockRejectedValue(validationError())
    expect((await GET(request("property-categories?page=abc"))).status).toBe(
      400
    )
  })
})

describe("GET /property-categories/visible", () => {
  test("publique : rend la liste des catégories visibles, sans page ni paramètre", async () => {
    categories.visible.mockResolvedValue([{ id: "cat-id", name: "Luxe" }])

    const response = await GET_VISIBLE()

    expect(categories.visible).toHaveBeenCalledWith()
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual([{ id: "cat-id", name: "Luxe" }])
  })

  test("une panne du service devient une réponse d'erreur", async () => {
    categories.visible.mockRejectedValue(new Error("base indisponible"))
    expect((await GET_VISIBLE()).status).toBe(500)
  })
})

describe("DELETE /property-categories", () => {
  test("supprime les ids du corps et renvoie le résultat catégorie par catégorie", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Catégorie de bien introuvable." }],
    }
    categories.deleteMany.mockResolvedValue(result)
    const response = await DELETE(
      request("property-categories", json("DELETE", '{"ids":["a","b"]}'))
    )
    expect(categories.deleteMany).toHaveBeenCalledWith({ ids: ["a", "b"] })
    // Un échec partiel reste un 200 : le détail est dans `fail`.
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(result)
  })

  test("une sélection vide refusée par le service répond 400", async () => {
    categories.deleteMany.mockRejectedValue(validationError())
    const response = await DELETE(
      request("property-categories", json("DELETE", '{"ids":[]}'))
    )
    expect(response.status).toBe(400)
  })

  test("un corps qui n'est pas un objet JSON répond 400, sans appeler le service", async () => {
    for (const body of ["pas du json", "[1]", ""]) {
      const response = await DELETE(
        request("property-categories", json("DELETE", body))
      )
      expect(response.status).toBe(400)
    }
    expect(categories.deleteMany).not.toHaveBeenCalled()
  })
})

describe("POST /property-categories/visibility", () => {
  test("applique la visibilité aux ids du corps et renvoie le résultat catégorie par catégorie", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Catégorie de bien introuvable." }],
    }
    categories.setVisibilityMany.mockResolvedValue(result)
    const response = await POST_VISIBILITY(
      request(
        "property-categories/visibility",
        json("POST", '{"ids":["a","b"],"isVisible":false}')
      )
    )
    expect(categories.setVisibilityMany).toHaveBeenCalledWith({
      ids: ["a", "b"],
      isVisible: false,
    })
    // Un échec partiel reste un 200 : le détail est dans `fail`.
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(result)
  })

  test("une demande invalide refusée par le service répond 400", async () => {
    categories.setVisibilityMany.mockRejectedValue(validationError())
    const response = await POST_VISIBILITY(
      request(
        "property-categories/visibility",
        json("POST", '{"ids":[],"isVisible":true}')
      )
    )
    expect(response.status).toBe(400)
  })

  test("sans la permission : 403 avec la raison stable", async () => {
    categories.setVisibilityMany.mockRejectedValue(
      new ForbiddenError("property-category:update")
    )
    const response = await POST_VISIBILITY(
      request(
        "property-categories/visibility",
        json("POST", '{"ids":["a"],"isVisible":true}')
      )
    )
    expect(response.status).toBe(403)
    expect((await response.json()).reason).toBe(ERROR_REASON.forbidden)
  })

  test("un corps qui n'est pas un objet JSON répond 400, sans appeler le service", async () => {
    const response = await POST_VISIBILITY(
      request("property-categories/visibility", json("POST", "pas du json"))
    )
    expect(response.status).toBe(400)
    expect(categories.setVisibilityMany).not.toHaveBeenCalled()
  })
})

describe("POST /property-category", () => {
  test("crée la catégorie et répond 201", async () => {
    categories.create.mockResolvedValue(category as never)
    const response = await POST(
      request("property-category", json("POST", '{"name":"Luxe"}'))
    )
    expect(categories.create).toHaveBeenCalledWith({ name: "Luxe" })
    expect(response.status).toBe(201)
    expect(await response.json()).toMatchObject({ id: "cat-id" })
  })

  test("un nom déjà pris répond 409 avec le message du service", async () => {
    categories.create.mockRejectedValue(
      new Conflict("Une catégorie de bien porte déjà ce nom.")
    )
    const response = await POST(
      request("property-category", json("POST", '{"name":"Luxe"}'))
    )
    expect(response.status).toBe(409)
    expect(await response.json()).toEqual({
      message: "Une catégorie de bien porte déjà ce nom.",
    })
  })

  test("un corps invalide répond 400, sans appeler le service", async () => {
    const response = await POST(
      request("property-category", json("POST", "nope"))
    )
    expect(response.status).toBe(400)
    expect(categories.create).not.toHaveBeenCalled()
  })
})

describe("GET /property-category/[id]", () => {
  test("renvoie la catégorie", async () => {
    categories.getById.mockResolvedValue(category as never)
    const response = await GET_ONE(
      request("property-category/cat-id"),
      ctx("cat-id")
    )
    expect(categories.getById).toHaveBeenCalledWith("cat-id")
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ id: "cat-id" })
  })

  test("catégorie inconnue : 404", async () => {
    categories.getById.mockRejectedValue(
      new NotFound("Catégorie de bien introuvable.")
    )
    const response = await GET_ONE(
      request("property-category/nope"),
      ctx("nope")
    )
    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({
      message: "Catégorie de bien introuvable.",
    })
  })
})

describe("PATCH /property-category/[id]", () => {
  test("l'id vient de l'URL, le corps ne porte que les champs modifiés", async () => {
    categories.update.mockResolvedValue({
      ...category,
      name: "Standard",
    } as never)
    const response = await PATCH(
      request("property-category/cat-id", json("PATCH", '{"name":"Standard"}')),
      ctx("cat-id")
    )
    expect(categories.update).toHaveBeenCalledWith("cat-id", {
      name: "Standard",
    })
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ name: "Standard" })
  })

  test("un nom déjà pris répond 409", async () => {
    categories.update.mockRejectedValue(
      new Conflict("Une catégorie de bien porte déjà ce nom.")
    )
    const response = await PATCH(
      request("property-category/cat-id", json("PATCH", '{"name":"Luxe"}')),
      ctx("cat-id")
    )
    expect(response.status).toBe(409)
  })

  test("catégorie inconnue : 404", async () => {
    categories.update.mockRejectedValue(
      new NotFound("Catégorie de bien introuvable.")
    )
    const response = await PATCH(
      request("property-category/nope", json("PATCH", '{"name":"Luxe"}')),
      ctx("nope")
    )
    expect(response.status).toBe(404)
  })

  test("un corps invalide répond 400, sans appeler le service", async () => {
    const response = await PATCH(
      request("property-category/cat-id", json("PATCH", "[]")),
      ctx("cat-id")
    )
    expect(response.status).toBe(400)
    expect(categories.update).not.toHaveBeenCalled()
  })
})

describe("DELETE /property-category/[id]", () => {
  test("supprime la catégorie et répond 204, sans corps", async () => {
    categories.delete.mockResolvedValue(undefined)
    const response = await DELETE_ONE(
      request("property-category/cat-id", { method: "DELETE" }),
      ctx("cat-id")
    )
    expect(categories.delete).toHaveBeenCalledWith("cat-id")
    expect(response.status).toBe(204)
    expect(await response.text()).toBe("")
  })

  test("catégorie inconnue : 404", async () => {
    categories.delete.mockRejectedValue(
      new NotFound("Catégorie de bien introuvable.")
    )
    const response = await DELETE_ONE(
      request("property-category/nope", { method: "DELETE" }),
      ctx("nope")
    )
    expect(response.status).toBe(404)
  })

  test("sans la permission : 403 avec sa reason", async () => {
    categories.delete.mockRejectedValue(
      new ForbiddenError("property-category:delete")
    )
    const response = await DELETE_ONE(
      request("property-category/cat-id", { method: "DELETE" }),
      ctx("cat-id")
    )
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.forbidden,
    })
  })
})

// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"
import { z } from "zod"

import { BadRequest, Conflict, NotFound } from "@/core/http/http-errors"
import { PropertiesServicesImpl } from "@/features/properties/services"
import { ERROR_REASON, ForbiddenError, ValidationError } from "@/lib/errors"

import { POST } from "../property/route"
import {
  DELETE as DELETE_ONE,
  GET as GET_ONE,
  PATCH,
} from "../property/[id]/route"
import { GET as GET_AVAILABLE } from "../available-properties/route"
import { GET as GET_OPTIONS } from "../property-options/route"
import { POST as POST_AVAILABLE } from "../properties/available/route"
import { GET as GET_CATALOG } from "../properties/catalog/route"
import { GET as GET_CATALOG_DETAIL } from "../property/[id]/catalog/route"
import { GET as GET_CATALOG_SIMILAR } from "../property/[id]/catalog/similar/route"
import { POST as POST_ONLINE } from "../properties/online/route"
import { DELETE, GET } from "../properties/route"

vi.mock("@/features/properties/services", () => ({
  PropertiesServicesImpl: {
    getById: vi.fn(),
    collections: vi.fn(),
    availableCollections: vi.fn(),
    catalogCollections: vi.fn(),
    catalogDetail: vi.fn(),
    catalogSimilar: vi.fn(),
    options: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
    setAvailableMany: vi.fn(),
    setOnlineMany: vi.fn(),
  },
}))

const properties = vi.mocked(PropertiesServicesImpl)

const property = {
  id: "property-id",
  name: "Villa Vespucci Beach",
  commercialMode: "both",
  rentalPrice: 250,
  salePrice: 30000,
  mapView: {
    x: -1265.42,
    y: -812.77,
    center: [-1266.28861003861, -811.585365853658],
    zoom: 5,
  },
  photos: [{ id: "media-1", name: "facade.jpg", position: 1 }],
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

describe("GET /property-options", () => {
  test("renvoie les groupes de biens du service, sans paramètre", async () => {
    const groups = [
      {
        category: { id: "cat-houses", name: "Maisons" },
        properties: [
          {
            id: "property-id",
            name: "Villa Vespucci Beach",
            commercialMode: "both",
            rentalPrice: 250,
            salePrice: 30000,
            isAvailable: true,
            coverUrl: null,
          },
        ],
      },
    ]
    properties.options.mockResolvedValue(groups as never)

    const response = await GET_OPTIONS()

    expect(properties.options).toHaveBeenCalledWith()
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(groups)
  })

  test("403 sans la permission, avec sa raison", async () => {
    properties.options.mockRejectedValue(new ForbiddenError("property:read"))

    const response = await GET_OPTIONS()

    expect(response.status).toBe(403)
    expect((await response.json()).reason).toBe(ERROR_REASON.forbidden)
  })
})

describe("GET /available-properties", () => {
  test("passe la query string au service des biens disponibles et renvoie la page", async () => {
    const page = {
      items: [property],
      total: 1,
      page: 1,
      pageSize: 12,
      pageCount: 1,
    }
    properties.availableCollections.mockResolvedValue(page as never)

    const response = await GET_AVAILABLE(
      request("available-properties?search=vespucci&page=2")
    )

    expect(properties.availableCollections).toHaveBeenCalledWith({
      search: "vespucci",
      page: "2",
    })
    expect(properties.collections).not.toHaveBeenCalled()
    expect(response.status).toBe(200)
  })

  test("403 sans `available-properties:read`", async () => {
    properties.availableCollections.mockRejectedValue(
      new ForbiddenError("available-properties:read")
    )
    const response = await GET_AVAILABLE(request("available-properties"))
    expect(response.status).toBe(403)
  })
})

describe("GET /properties", () => {
  test("passe la query string au service, en texte, et renvoie la page", async () => {
    properties.collections.mockResolvedValue({
      items: [property],
      total: 1,
      page: 1,
      pageSize: 25,
      pageCount: 1,
    } as never)

    const response = await GET(
      request(
        "properties?search=vespucci&typeId=type-id&commercialMode=sale&isOnline=true&orderBy=salePrice&orderDirection=asc&page=2"
      )
    )

    expect(properties.collections).toHaveBeenCalledWith({
      search: "vespucci",
      typeId: "type-id",
      commercialMode: "sale",
      isOnline: "true",
      orderBy: "salePrice",
      orderDirection: "asc",
      page: "2",
    })
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ total: 1 })
  })

  test("sans query string : appel sans paramètre", async () => {
    properties.collections.mockResolvedValue({} as never)
    await GET(request("properties"))
    expect(properties.collections).toHaveBeenCalledWith({})
  })

  test("un refus du service devient son statut et sa reason", async () => {
    properties.collections.mockRejectedValue(
      new ForbiddenError("property:read")
    )
    const response = await GET(request("properties"))
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.forbidden,
    })
  })

  test("une validation refusée répond 400", async () => {
    properties.collections.mockRejectedValue(validationError())
    expect((await GET(request("properties?page=abc"))).status).toBe(400)
  })
})

describe("GET /properties/catalog", () => {
  test("publique : passe la query string au service, en texte, et renvoie la page du catalogue", async () => {
    const page = {
      items: [
        {
          id: "property-id",
          name: "Villa Vespucci Beach",
          status: "available",
          coverUrl: "/api/v1/media?key=photos%2Fproperties%2F1.jpg",
        },
      ],
      total: 1,
      page: 2,
      pageSize: 12,
      pageCount: 1,
      availableTotal: 1,
    }
    properties.catalogCollections.mockResolvedValue(page as never)

    const response = await GET_CATALOG(
      request(
        "properties/catalog?search=vespucci&typeId=type-id&categoryId=cat-id&isAvailable=true&orderBy=name&orderDirection=asc&page=2&pageSize=12"
      )
    )

    expect(properties.catalogCollections).toHaveBeenCalledWith({
      search: "vespucci",
      typeId: "type-id",
      categoryId: "cat-id",
      isAvailable: "true",
      orderBy: "name",
      orderDirection: "asc",
      page: "2",
      pageSize: "12",
    })
    // Aucune autre lecture : ni la liste du back-office, ni sa permission.
    expect(properties.collections).not.toHaveBeenCalled()
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(page)
  })

  test("sans query string : appel sans paramètre", async () => {
    properties.catalogCollections.mockResolvedValue({} as never)
    await GET_CATALOG(request("properties/catalog"))
    expect(properties.catalogCollections).toHaveBeenCalledWith({})
  })

  test("une validation refusée répond 400", async () => {
    properties.catalogCollections.mockRejectedValue(validationError())
    expect(
      (await GET_CATALOG(request("properties/catalog?orderBy=salePrice")))
        .status
    ).toBe(400)
  })
})

describe("GET /property/[id]/catalog", () => {
  const ID = "c2ae7c22-df4a-49df-b342-b634cd73f437"

  test("publique : l'id vient de l'URL, la réponse est la fiche publique du service", async () => {
    const detail = {
      id: ID,
      name: "Villa Vespucci Beach",
      tagline: "Villa pieds dans l'eau",
      description: "Grande terrasse.",
      status: "available",
      typeName: "Villa",
      categoryName: "Prestige",
      photos: [{ id: "media-1", url: "/api/v1/media?key=photos%2F1.jpg" }],
      mapView: null,
      prices: { rental: 250, sale: null },
    }
    properties.catalogDetail.mockResolvedValue(detail as never)

    const response = await GET_CATALOG_DETAIL(
      request(`property/${ID}/catalog`),
      ctx(ID)
    )

    expect(properties.catalogDetail).toHaveBeenCalledWith(ID)
    // Jamais la fiche du back-office ni sa permission.
    expect(properties.getById).not.toHaveBeenCalled()
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(detail)
  })

  // Le service lève la même NotFound pour ces quatre cas : la route rend la même réponse, rien ne les distingue.
  test.each([
    ["inexistant", ID],
    ["supprimé", ID],
    ["hors ligne", ID],
    ["sans photo active", ID],
    ["à l'id mal formé", "pas-un-uuid"],
  ])("un bien %s : 404, la même réponse", async (_label, id) => {
    properties.catalogDetail.mockRejectedValue(
      new NotFound("Bien introuvable.")
    )

    const response = await GET_CATALOG_DETAIL(
      request(`property/${id}/catalog`),
      ctx(id)
    )

    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ message: "Bien introuvable." })
  })
})

describe("GET /property/[id]/catalog/similar", () => {
  const ID = "c2ae7c22-df4a-49df-b342-b634cd73f437"

  test("publique : l'id vient de l'URL, la réponse est la liste des biens similaires du service", async () => {
    const similar = [
      {
        id: "a",
        name: "Villa Céleste",
        status: "available",
        coverUrl: "/api/v1/media?key=photos%2Fa.jpg",
      },
      { id: "b", name: "Villa Solaria", status: "unavailable", coverUrl: null },
    ]
    properties.catalogSimilar.mockResolvedValue(similar as never)

    const response = await GET_CATALOG_SIMILAR(
      request(`property/${ID}/catalog/similar`),
      ctx(ID)
    )

    expect(properties.catalogSimilar).toHaveBeenCalledWith(ID)
    // Jamais la fiche du back-office ni celle du catalogue.
    expect(properties.getById).not.toHaveBeenCalled()
    expect(properties.catalogDetail).not.toHaveBeenCalled()
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(similar)
  })

  test("aucun bien similaire : 200 et une liste vide (pas une erreur)", async () => {
    properties.catalogSimilar.mockResolvedValue([])

    const response = await GET_CATALOG_SIMILAR(
      request(`property/${ID}/catalog/similar`),
      ctx(ID)
    )

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual([])
  })

  // Le service lève la même NotFound que pour la fiche : la route rend la même réponse, rien ne distingue ces cas.
  test.each([
    ["inexistant", ID],
    ["supprimé", ID],
    ["hors ligne", ID],
    ["sans photo active", ID],
    ["à l'id mal formé", "pas-un-uuid"],
  ])("un bien %s : 404, la même réponse", async (_label, id) => {
    properties.catalogSimilar.mockRejectedValue(
      new NotFound("Bien introuvable.")
    )

    const response = await GET_CATALOG_SIMILAR(
      request(`property/${id}/catalog/similar`),
      ctx(id)
    )

    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ message: "Bien introuvable." })
  })
})

describe("DELETE /properties", () => {
  test("supprime les ids du corps et renvoie le résultat bien par bien", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Bien introuvable." }],
    }
    properties.deleteMany.mockResolvedValue(result)
    const response = await DELETE(
      request("properties", json("DELETE", '{"ids":["a","b"]}'))
    )
    expect(properties.deleteMany).toHaveBeenCalledWith({ ids: ["a", "b"] })
    // Un échec partiel reste un 200 : le détail est dans `fail`.
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(result)
  })

  test("une sélection vide refusée par le service répond 400", async () => {
    properties.deleteMany.mockRejectedValue(validationError())
    const response = await DELETE(
      request("properties", json("DELETE", '{"ids":[]}'))
    )
    expect(response.status).toBe(400)
  })

  test("un corps qui n'est pas un objet JSON répond 400, sans appeler le service", async () => {
    for (const body of ["pas du json", "[1]", ""]) {
      const response = await DELETE(request("properties", json("DELETE", body)))
      expect(response.status).toBe(400)
    }
    expect(properties.deleteMany).not.toHaveBeenCalled()
  })
})

describe("POST /properties/available", () => {
  test("transmet les ids et la valeur, et renvoie le résultat bien par bien", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Bien introuvable." }],
    }
    properties.setAvailableMany.mockResolvedValue(result)
    const response = await POST_AVAILABLE(
      request(
        "properties/available",
        json("POST", '{"ids":["a","b"],"isAvailable":false}')
      )
    )
    expect(properties.setAvailableMany).toHaveBeenCalledWith({
      ids: ["a", "b"],
      isAvailable: false,
    })
    // Un échec partiel reste un 200 : le détail est dans `fail`.
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(result)
  })

  test("sans permission, répond 403", async () => {
    properties.setAvailableMany.mockRejectedValue(
      new ForbiddenError("property:update")
    )
    const response = await POST_AVAILABLE(
      request(
        "properties/available",
        json("POST", '{"ids":["a"],"isAvailable":true}')
      )
    )
    expect(response.status).toBe(403)
  })

  test("une entrée refusée par le service répond 400 ; un corps qui n'est pas un objet JSON aussi, sans appeler le service", async () => {
    properties.setAvailableMany.mockRejectedValue(validationError())
    expect(
      (
        await POST_AVAILABLE(
          request("properties/available", json("POST", '{"ids":[]}'))
        )
      ).status
    ).toBe(400)

    properties.setAvailableMany.mockClear()
    for (const body of ["pas du json", "[1]", ""]) {
      const response = await POST_AVAILABLE(
        request("properties/available", json("POST", body))
      )
      expect(response.status).toBe(400)
    }
    expect(properties.setAvailableMany).not.toHaveBeenCalled()
  })
})

describe("POST /properties/online", () => {
  test("un bien sans photo refusé reste dans `fail` d'un 200, les autres sont mis en ligne", async () => {
    const result = {
      success: ["a"],
      fail: [
        {
          id: "b",
          reason:
            "Ajoutez au moins une photo avant de mettre le bien en ligne.",
        },
      ],
    }
    properties.setOnlineMany.mockResolvedValue(result)
    const response = await POST_ONLINE(
      request(
        "properties/online",
        json("POST", '{"ids":["a","b"],"isOnline":true}')
      )
    )
    expect(properties.setOnlineMany).toHaveBeenCalledWith({
      ids: ["a", "b"],
      isOnline: true,
    })
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(result)
  })

  test("sans permission, répond 403", async () => {
    properties.setOnlineMany.mockRejectedValue(
      new ForbiddenError("property:update")
    )
    const response = await POST_ONLINE(
      request(
        "properties/online",
        json("POST", '{"ids":["a"],"isOnline":false}')
      )
    )
    expect(response.status).toBe(403)
  })

  test("un corps qui n'est pas un objet JSON répond 400, sans appeler le service", async () => {
    for (const body of ["pas du json", "[1]", ""]) {
      const response = await POST_ONLINE(
        request("properties/online", json("POST", body))
      )
      expect(response.status).toBe(400)
    }
    expect(properties.setOnlineMany).not.toHaveBeenCalled()
  })
})

describe("POST /property", () => {
  const body = JSON.stringify({
    name: "Villa Vespucci Beach",
    typeId: "type-id",
    categoryId: "category-id",
    tagline: "Villa pieds dans l'eau",
    address: "4 Vespucci Boulevard",
    commercialMode: "both",
    rentalPrice: 250,
    salePrice: 30000,
    mapView: property.mapView,
    photos: [{ id: "media-1" }],
  })

  test("crée le bien et répond 201 ; le corps passe tel quel au service", async () => {
    properties.create.mockResolvedValue(property as never)

    const response = await POST(request("property", json("POST", body)))

    expect(properties.create).toHaveBeenCalledWith(JSON.parse(body))
    expect(response.status).toBe(201)
    expect(await response.json()).toMatchObject({
      id: "property-id",
      mapView: { zoom: 5 },
    })
  })

  test("un type, une catégorie ou un média inconnu répond 400 avec le message du service", async () => {
    properties.create.mockRejectedValue(
      new BadRequest("Type de propriété introuvable.")
    )
    const response = await POST(request("property", json("POST", body)))
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({
      message: "Type de propriété introuvable.",
    })
  })

  test("sans la permission : 403 avec sa reason", async () => {
    properties.create.mockRejectedValue(new ForbiddenError("property:create"))
    const response = await POST(request("property", json("POST", body)))
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.forbidden,
    })
  })

  test("un corps invalide répond 400, sans appeler le service", async () => {
    const response = await POST(request("property", json("POST", "nope")))
    expect(response.status).toBe(400)
    expect(properties.create).not.toHaveBeenCalled()
  })
})

describe("GET /property/[id]", () => {
  test("renvoie le bien avec ses photos", async () => {
    properties.getById.mockResolvedValue(property as never)
    const response = await GET_ONE(
      request("property/property-id"),
      ctx("property-id")
    )
    expect(properties.getById).toHaveBeenCalledWith("property-id")
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      id: "property-id",
      photos: [{ id: "media-1", position: 1 }],
    })
  })

  test("bien inconnu : 404", async () => {
    properties.getById.mockRejectedValue(new NotFound("Bien introuvable."))
    const response = await GET_ONE(request("property/nope"), ctx("nope"))
    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ message: "Bien introuvable." })
  })
})

describe("PATCH /property/[id]", () => {
  test("l'id vient de l'URL, le corps ne porte que les champs modifiés", async () => {
    properties.update.mockResolvedValue({
      ...property,
      isAvailable: false,
    } as never)
    const response = await PATCH(
      request("property/property-id", json("PATCH", '{"isAvailable":false}')),
      ctx("property-id")
    )
    expect(properties.update).toHaveBeenCalledWith("property-id", {
      isAvailable: false,
    })
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ isAvailable: false })
  })

  test("mettre en ligne un bien sans photo répond 409 avec le message du service", async () => {
    properties.update.mockRejectedValue(
      new Conflict(
        "Ajoutez au moins une photo avant de mettre le bien en ligne."
      )
    )
    const response = await PATCH(
      request("property/property-id", json("PATCH", '{"isOnline":true}')),
      ctx("property-id")
    )
    expect(response.status).toBe(409)
  })

  test("une validation refusée (prix manquant pour le mode) répond 400", async () => {
    properties.update.mockRejectedValue(validationError())
    const response = await PATCH(
      request(
        "property/property-id",
        json("PATCH", '{"commercialMode":"both"}')
      ),
      ctx("property-id")
    )
    expect(response.status).toBe(400)
  })

  test("bien inconnu : 404", async () => {
    properties.update.mockRejectedValue(new NotFound("Bien introuvable."))
    const response = await PATCH(
      request("property/nope", json("PATCH", '{"name":"X"}')),
      ctx("nope")
    )
    expect(response.status).toBe(404)
  })

  test("un corps invalide répond 400, sans appeler le service", async () => {
    const response = await PATCH(
      request("property/property-id", json("PATCH", "[]")),
      ctx("property-id")
    )
    expect(response.status).toBe(400)
    expect(properties.update).not.toHaveBeenCalled()
  })
})

describe("DELETE /property/[id]", () => {
  test("supprime le bien et répond 204, sans corps", async () => {
    properties.delete.mockResolvedValue(undefined)
    const response = await DELETE_ONE(
      request("property/property-id", { method: "DELETE" }),
      ctx("property-id")
    )
    expect(properties.delete).toHaveBeenCalledWith("property-id")
    expect(response.status).toBe(204)
    expect(await response.text()).toBe("")
  })

  test("bien inconnu : 404", async () => {
    properties.delete.mockRejectedValue(new NotFound("Bien introuvable."))
    const response = await DELETE_ONE(
      request("property/nope", { method: "DELETE" }),
      ctx("nope")
    )
    expect(response.status).toBe(404)
  })

  test("sans la permission : 403 avec sa reason", async () => {
    properties.delete.mockRejectedValue(new ForbiddenError("property:delete"))
    const response = await DELETE_ONE(
      request("property/property-id", { method: "DELETE" }),
      ctx("property-id")
    )
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.forbidden,
    })
  })
})

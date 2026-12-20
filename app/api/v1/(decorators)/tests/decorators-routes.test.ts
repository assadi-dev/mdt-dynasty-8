// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"
import { z } from "zod"

import { BadGateway, Conflict, NotFound } from "@/core/http/http-errors"
import { DecoratorsServicesImpl } from "@/features/decorators/services"
import { ERROR_REASON, ForbiddenError, ValidationError } from "@/lib/errors"

import { POST } from "../decorator/route"
import {
  DELETE as DELETE_ONE,
  GET as GET_ONE,
  PATCH,
} from "../decorator/[id]/route"
import { PATCH as PATCH_PHOTO } from "../decorator/[id]/photo/route"
import {
  GET as GET_WORKS,
  PATCH as PATCH_WORKS,
} from "../decorator/[id]/works/route"
import { DELETE, GET } from "../decorators/route"
import { GET as GET_CATALOG_DETAIL } from "../decorator/[id]/catalog/route"
import { GET as GET_CATALOG } from "../decorators/catalog/route"
import { GET as GET_LATEST } from "../decorators/latest/route"

vi.mock("@/features/decorators/services", () => ({
  DecoratorsServicesImpl: {
    latest: vi.fn(),
    catalogCollections: vi.fn(),
    catalogDetail: vi.fn(),
    collections: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updatePhoto: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
    listWorks: vi.fn(),
    replaceWorks: vi.fn(),
  },
}))

const decorators = vi.mocked(DecoratorsServicesImpl)

const decorator = {
  id: "decorator-id",
  firstName: "Rose",
  lastName: "De Bellombre",
  phone: "555-2901",
  email: "",
  experience: "amateur",
  averageCreationTime: "",
  decorationType: "",
  photoId: null,
  photoUrl: null,
  createdAt: new Date("2026-10-28T10:00:00Z"),
  updatedAt: new Date("2026-10-29T09:00:00Z"),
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

const invalid = () => new ValidationError(z.number().safeParse("x").error!)

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("GET /decorators/latest", () => {
  test("publique : rend la liste des derniers décorateurs, sans page ni paramètre", async () => {
    const latest = [
      {
        id: "decorator-id",
        firstName: "Rose",
        lastName: "De Bellombre",
        decorationType: "Classique revisité",
        photoUrl: null,
      },
    ]
    decorators.latest.mockResolvedValue(latest)

    const response = await GET_LATEST()

    expect(decorators.latest).toHaveBeenCalledWith()
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(latest)
  })

  test("une panne du service devient une réponse d'erreur", async () => {
    decorators.latest.mockRejectedValue(new Error("base indisponible"))
    expect((await GET_LATEST()).status).toBe(500)
  })
})

describe("GET /decorator/[id]/catalog", () => {
  const detail = {
    id: "decorator-id",
    firstName: "Rose",
    lastName: "De Bellombre",
    decorationType: "Classique revisité",
    photoUrl: null,
    phone: "555-2901",
    email: "rose@mail.fb",
    experience: "Amateur",
    averageCreationTime: "Quelques heures",
    works: [{ id: "work-id", url: "/api/v1/media?key=work.jpg" }],
  }
  const call = (id: string) =>
    GET_CATALOG_DETAIL(request(`decorator/${id}/catalog`), {
      params: Promise.resolve({ id }),
    } as never)

  test("publique : lit le décorateur de l'URL et renvoie sa fiche publique", async () => {
    decorators.catalogDetail.mockResolvedValue(detail)

    const response = await call("decorator-id")

    expect(decorators.catalogDetail).toHaveBeenCalledWith("decorator-id")
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(detail)
    // La route du back-office (`decorator:read`) n'est pas appelée.
    expect(decorators.getById).not.toHaveBeenCalled()
  })

  test("un décorateur introuvable répond 404", async () => {
    decorators.catalogDetail.mockRejectedValue(
      new NotFound("Décorateur introuvable.")
    )
    expect((await call("inconnu")).status).toBe(404)
  })

  test("une panne du service devient une réponse d'erreur", async () => {
    decorators.catalogDetail.mockRejectedValue(new Error("base indisponible"))
    expect((await call("decorator-id")).status).toBe(500)
  })
})

describe("GET /decorators/catalog", () => {
  test("publique : passe la query string au service, en texte, et renvoie la page", async () => {
    const page = {
      items: [
        {
          id: "decorator-id",
          firstName: "Rose",
          lastName: "De Bellombre",
          decorationType: "Classique revisité",
          photoUrl: null,
        },
      ],
      total: 13,
      page: 2,
      pageSize: 12,
      pageCount: 2,
    }
    decorators.catalogCollections.mockResolvedValue(page)

    const response = await GET_CATALOG(
      request("decorators/catalog?page=2&pageSize=12")
    )

    expect(decorators.catalogCollections).toHaveBeenCalledWith({
      page: "2",
      pageSize: "12",
    })
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(page)
    // La route publique du back-office n'est pas appelée.
    expect(decorators.collections).not.toHaveBeenCalled()
  })

  test("relaie la recherche et le tri tels quels, sans les filtrer", async () => {
    decorators.catalogCollections.mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      pageSize: 12,
      pageCount: 0,
    })

    await GET_CATALOG(
      request(
        "decorators/catalog?pageSize=12&search=perez&orderBy=createdAt&orderDirection=desc"
      )
    )

    expect(decorators.catalogCollections).toHaveBeenCalledWith({
      pageSize: "12",
      search: "perez",
      orderBy: "createdAt",
      orderDirection: "desc",
    })
  })

  test("une page invalide répond 400", async () => {
    decorators.catalogCollections.mockRejectedValue(invalid())
    const response = await GET_CATALOG(request("decorators/catalog?page=abc"))
    expect(response.status).toBe(400)
  })

  test("un tri invalide répond 400", async () => {
    decorators.catalogCollections.mockRejectedValue(invalid())
    const response = await GET_CATALOG(
      request("decorators/catalog?orderBy=phone")
    )
    expect(response.status).toBe(400)
  })

  test("une panne du service devient une réponse d'erreur", async () => {
    decorators.catalogCollections.mockRejectedValue(
      new Error("base indisponible")
    )
    const response = await GET_CATALOG(request("decorators/catalog"))
    expect(response.status).toBe(500)
  })
})

describe("GET /decorators", () => {
  test("passe la query string au service, en texte, et renvoie la page", async () => {
    decorators.collections.mockResolvedValue({
      items: [decorator],
      total: 1,
      page: 2,
      pageSize: 10,
      pageCount: 1,
    } as never)

    const response = await GET(
      request("decorators?page=2&pageSize=10&search=amateur")
    )

    expect(decorators.collections).toHaveBeenCalledWith({
      page: "2",
      pageSize: "10",
      search: "amateur",
    })
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ total: 1, page: 2 })
  })

  test("une validation refusée répond 400", async () => {
    decorators.collections.mockRejectedValue(invalid())
    expect((await GET(request("decorators?page=abc"))).status).toBe(400)
  })
})

describe("DELETE /decorators", () => {
  test("supprime les ids du corps et renvoie le résultat décorateur par décorateur", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Décorateur introuvable." }],
    }
    decorators.deleteMany.mockResolvedValue(result)
    const response = await DELETE(
      request("decorators", json("DELETE", '{"ids":["a","b"]}'))
    )
    expect(decorators.deleteMany).toHaveBeenCalledWith({ ids: ["a", "b"] })
    // Un échec partiel reste un 200 : le détail est dans `fail`.
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(result)
  })

  test("une permission manquante répond 403 avec sa reason", async () => {
    decorators.deleteMany.mockRejectedValue(
      new ForbiddenError("decorator:delete")
    )
    const response = await DELETE(
      request("decorators", json("DELETE", '{"ids":["a"]}'))
    )
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.forbidden,
    })
  })
})

describe("POST /decorator", () => {
  test("crée le décorateur et répond 201", async () => {
    decorators.create.mockResolvedValue(decorator as never)
    const body = '{"firstName":"Rose","lastName":"De Bellombre"}'
    const response = await POST(request("decorator", json("POST", body)))
    expect(decorators.create).toHaveBeenCalledWith({
      firstName: "Rose",
      lastName: "De Bellombre",
    })
    expect(response.status).toBe(201)
    expect(await response.json()).toMatchObject({ id: "decorator-id" })
  })

  test("un corps qui n'est pas un objet JSON répond 400, sans appeler le service", async () => {
    const response = await POST(request("decorator", json("POST", "nope")))
    expect(response.status).toBe(400)
    expect(decorators.create).not.toHaveBeenCalled()
  })
})

describe("GET /decorator/[id]", () => {
  test("renvoie le décorateur", async () => {
    decorators.getById.mockResolvedValue(decorator as never)
    const response = await GET_ONE(
      request("decorator/decorator-id"),
      ctx("decorator-id")
    )
    expect(decorators.getById).toHaveBeenCalledWith("decorator-id")
    expect(response.status).toBe(200)
  })

  test("décorateur inconnu : 404", async () => {
    decorators.getById.mockRejectedValue(
      new NotFound("Décorateur introuvable.")
    )
    const response = await GET_ONE(request("decorator/nope"), ctx("nope"))
    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({
      message: "Décorateur introuvable.",
    })
  })
})

describe("PATCH /decorator/[id]", () => {
  test("l'id vient de l'URL, le corps ne porte que les champs modifiés", async () => {
    decorators.update.mockResolvedValue({
      ...decorator,
      experience: "expert",
    } as never)
    const response = await PATCH(
      request(
        "decorator/decorator-id",
        json("PATCH", '{"experience":"expert"}')
      ),
      ctx("decorator-id")
    )
    expect(decorators.update).toHaveBeenCalledWith("decorator-id", {
      experience: "expert",
    })
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ experience: "expert" })
  })
})

describe("PATCH /decorator/[id]/photo", () => {
  test("pose ou retire la photo et renvoie le décorateur", async () => {
    decorators.updatePhoto.mockResolvedValue(decorator as never)
    const response = await PATCH_PHOTO(
      request(
        "decorator/decorator-id/photo",
        json("PATCH", '{"photoId":null}')
      ),
      ctx("decorator-id")
    )
    expect(decorators.updatePhoto).toHaveBeenCalledWith("decorator-id", {
      photoId: null,
    })
    expect(response.status).toBe(200)
  })
})

describe("DELETE /decorator/[id]", () => {
  test("répond 204 sans corps", async () => {
    decorators.delete.mockResolvedValue()
    const response = await DELETE_ONE(
      request("decorator/decorator-id", { method: "DELETE" }),
      ctx("decorator-id")
    )
    expect(decorators.delete).toHaveBeenCalledWith("decorator-id")
    expect(response.status).toBe(204)
    expect(await response.text()).toBe("")
  })

  test("décorateur inconnu : 404", async () => {
    decorators.delete.mockRejectedValue(new NotFound("Décorateur introuvable."))
    const response = await DELETE_ONE(
      request("decorator/nope", { method: "DELETE" }),
      ctx("nope")
    )
    expect(response.status).toBe(404)
  })
})

describe("GET /decorator/[id]/works", () => {
  const works = [
    { id: "media-a", name: "a.jpg", position: 1, url: "/api/v1/media?key=a" },
  ]

  test("renvoie les réalisations du décorateur", async () => {
    decorators.listWorks.mockResolvedValue(works)
    const response = await GET_WORKS(
      request("decorator/decorator-id/works"),
      ctx("decorator-id")
    )
    expect(decorators.listWorks).toHaveBeenCalledWith("decorator-id")
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(works)
  })

  test("une permission manquante répond 403, un décorateur inconnu 404", async () => {
    decorators.listWorks.mockRejectedValueOnce(
      new ForbiddenError("decorator:read")
    )
    decorators.listWorks.mockRejectedValueOnce(
      new NotFound("Décorateur introuvable.")
    )
    const call = () => GET_WORKS(request("decorator/nope/works"), ctx("nope"))
    expect((await call()).status).toBe(403)
    expect((await call()).status).toBe(404)
  })
})

describe("PATCH /decorator/[id]/works", () => {
  const patch = (body: string) =>
    PATCH_WORKS(
      request("decorator/decorator-id/works", json("PATCH", body)),
      ctx("decorator-id")
    )

  test("passe la liste au service, l'id venant de l'URL, et renvoie les réalisations", async () => {
    decorators.replaceWorks.mockResolvedValue([])
    const response = await patch('{"mediaIds":["b","a"]}')
    expect(decorators.replaceWorks).toHaveBeenCalledWith("decorator-id", {
      mediaIds: ["b", "a"],
    })
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual([])
  })

  test("un corps qui n'est pas un objet JSON répond 400, sans appeler le service", async () => {
    const response = await patch('["a"]')
    expect(response.status).toBe(400)
    expect(decorators.replaceWorks).not.toHaveBeenCalled()
  })

  test.each([
    ["une liste invalide", invalid, 400],
    ["une image d'un autre décorateur", () => new Conflict("Déjà prise."), 409],
    ["un effacement incomplet", () => new BadGateway("Réessayez."), 502],
  ])("%s : le statut du service est rendu", async (_label, error, status) => {
    decorators.replaceWorks.mockRejectedValue(error())
    expect((await patch('{"mediaIds":[]}')).status).toBe(status)
  })
})

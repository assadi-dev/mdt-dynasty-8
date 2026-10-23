// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { NotFound } from "@/core/http/http-errors"
import { LinksServicesImpl } from "@/features/links/services"
import { ERROR_REASON, ForbiddenError } from "@/lib/errors"

import { POST } from "../link/route"
import { DELETE, GET as GET_ONE, PATCH } from "../link/[id]/route"
import { GET as GET_FRAME } from "../link/[id]/frame/route"
import { DELETE as DELETE_MANY, GET } from "../links/route"

vi.mock("@/features/links/services", () => ({
  LinksServicesImpl: {
    getById: vi.fn(),
    collections: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
    frame: vi.fn(),
  },
}))

const links = vi.mocked(LinksServicesImpl)

const link = {
  id: "link-id",
  title: "Procédures de l'agence",
  description: "",
  url: "https://docs.dynasty8.fr/procedures",
  isPublic: true,
  isMine: false,
  createdAt: new Date("2026-10-23T10:00:00Z"),
  updatedAt: new Date("2026-10-23T10:00:00Z"),
}

const request = (
  path: string,
  init?: ConstructorParameters<typeof NextRequest>[1]
) => new NextRequest(`http://localhost/api/v1/${path}`, init)

const json = (method: string, body: unknown) => ({
  method,
  body: JSON.stringify(body),
  headers: { "Content-Type": "application/json" },
})

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("GET /links", () => {
  test("relaie la query string telle quelle", async () => {
    const page = {
      items: [link],
      total: 1,
      page: 2,
      pageSize: 15,
      pageCount: 1,
    }
    links.collections.mockResolvedValue(page)
    const response = await GET(
      request("links?page=2&search=proc&isPublic=false")
    )
    expect(links.collections).toHaveBeenCalledWith({
      page: "2",
      search: "proc",
      isPublic: "false",
    })
    expect(response.status).toBe(200)
  })
})

describe("DELETE /links", () => {
  test("supprime les ids du corps et renvoie le résultat lien par lien", async () => {
    const result = {
      success: ["a"],
      fail: [
        {
          id: "b",
          reason: "Un lien de l'agence ne se supprime pas avec la sélection.",
        },
      ],
    }
    links.deleteMany.mockResolvedValue(result)

    const response = await DELETE_MANY(
      request("links", json("DELETE", { ids: ["a", "b"] }))
    )

    expect(links.deleteMany).toHaveBeenCalledWith({ ids: ["a", "b"] })
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(result)
  })

  test("sans permission : 403", async () => {
    links.deleteMany.mockRejectedValue(new ForbiddenError("link:delete"))
    const response = await DELETE_MANY(
      request("links", json("DELETE", { ids: ["a"] }))
    )
    expect(response.status).toBe(403)
  })
})

describe("POST /link", () => {
  test("crée et répond 201", async () => {
    links.create.mockResolvedValue(link)
    const body = { title: link.title, url: link.url }
    const response = await POST(request("link", json("POST", body)))
    expect(links.create).toHaveBeenCalledWith(body)
    expect(response.status).toBe(201)
  })

  test("un refus de publier répond 403", async () => {
    links.create.mockRejectedValue(new ForbiddenError("link:publish"))
    const response = await POST(
      request(
        "link",
        json("POST", { title: "x", url: link.url, isPublic: true })
      )
    )
    expect(response.status).toBe(403)
    expect((await response.json()).reason).toBe(ERROR_REASON.forbidden)
  })
})

describe("/link/[id]", () => {
  test("GET rend le lien", async () => {
    links.getById.mockResolvedValue(link)
    const response = await GET_ONE(request("link/link-id"), ctx("link-id"))
    expect(response.status).toBe(200)
  })

  test("GET d'un lien invisible répond 404", async () => {
    links.getById.mockRejectedValue(new NotFound("Lien introuvable."))
    const response = await GET_ONE(request("link/autre"), ctx("autre"))
    expect(response.status).toBe(404)
  })

  test("PATCH ne passe que les champs envoyés", async () => {
    links.update.mockResolvedValue(link)
    await PATCH(
      request("link/link-id", json("PATCH", { title: "Règlement" })),
      ctx("link-id")
    )
    expect(links.update).toHaveBeenCalledWith("link-id", { title: "Règlement" })
  })

  test("DELETE répond 204 sans corps", async () => {
    links.delete.mockResolvedValue(undefined)
    const response = await DELETE(
      request("link/link-id", { method: "DELETE" }),
      ctx("link-id")
    )
    expect(response.status).toBe(204)
    expect(await response.text()).toBe("")
  })
})

describe("GET /link/[id]/frame", () => {
  test("rend le statut d'affichage", async () => {
    links.frame.mockResolvedValue({ status: "refused" })
    const response = await GET_FRAME(
      request("link/link-id/frame"),
      ctx("link-id")
    )
    expect(await response.json()).toEqual({ status: "refused" })
  })
})

// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { Forbidden, Unauthorized } from "@/core/http/http-errors"

import { fetchTeamMemberCollectionApi } from "../services/team-members.api"

const fetchMock = vi.fn()

const rawMember = {
  id: "employee-id",
  firstName: "Dominic",
  lastName: "Weston",
  phone: "555-1728",
  photoUrl: null,
  role: { id: "role-id", name: "Employé", level: 2, kind: "default" },
}

const page = {
  items: [rawMember],
  total: 1,
  page: 1,
  pageSize: 15,
  pageCount: 1,
}

const respond = (body: unknown, status = 200) => {
  fetchMock.mockResolvedValue(Response.json(body, { status }))
  return fetchMock
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
  fetchMock.mockReset()
})

describe("fetchTeamMemberCollectionApi", () => {
  test("lit la collection du trombinoscope, la query string écrite sans valeur vide", async () => {
    const fetchSpy = respond(page)

    const result = await fetchTeamMemberCollectionApi({
      page: 2,
      pageSize: 15,
      search: "",
      orderBy: "rank",
      orderDirection: "asc",
    })

    // La recherche vide est omise : l'API applique son défaut.
    expect(fetchSpy.mock.calls[0][0]).toBe(
      "/api/v1/employees/team?page=2&pageSize=15&orderBy=rank&orderDirection=asc"
    )
    expect(result.items[0]).toEqual(rawMember)
  })

  test("sans paramètre : la collection seule", async () => {
    const fetchSpy = respond(page)
    await fetchTeamMemberCollectionApi()
    expect(fetchSpy.mock.calls[0][0]).toBe("/api/v1/employees/team")
  })

  test("transmet le signal d'annulation de TanStack Query", async () => {
    const fetchSpy = respond(page)
    const { signal } = new AbortController()
    await fetchTeamMemberCollectionApi({}, signal)
    expect(fetchSpy.mock.calls[0][1]).toEqual({ signal })
  })

  test("une réponse qui n'a pas la forme d'un membre est refusée", async () => {
    respond({ ...page, items: [{ ...rawMember, phone: undefined }] })
    await expect(fetchTeamMemberCollectionApi()).rejects.toThrow()
  })

  test("un refus de l'API devient une erreur typée", async () => {
    respond({ message: "Connexion requise.", reason: "unauthenticated" }, 401)
    await expect(fetchTeamMemberCollectionApi()).rejects.toBeInstanceOf(
      Unauthorized
    )

    respond({ message: "Accès refusé.", reason: "forbidden" }, 403)
    await expect(fetchTeamMemberCollectionApi()).rejects.toBeInstanceOf(
      Forbidden
    )
  })
})

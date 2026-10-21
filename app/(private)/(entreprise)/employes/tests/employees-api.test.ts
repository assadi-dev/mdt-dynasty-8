import { afterEach, describe, expect, test, vi } from "vitest"

import { Forbidden } from "@/core/http/http-errors"

import { fetchEmployeeCollectionApi } from "../services/employees.api"

const page = {
  items: [
    {
      id: "e1",
      firstName: "Dominic",
      lastName: "Weston",
      gender: "male",
      birthDate: "",
      phone: "",
      iban: "",
      sectors: [],
      photoId: null,
      account: null,
      createdAt: "2026-10-01T10:00:00.000Z",
      updatedAt: "2026-10-02T10:00:00.000Z",
    },
  ],
  total: 1,
  page: 1,
  pageSize: 15,
  pageCount: 1,
}

const respond = (body: unknown, status = 200) =>
  vi.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    })
  )

afterEach(() => {
  vi.restoreAllMocks()
})

describe("fetchEmployeeCollectionApi", () => {
  test("envoie les paramètres en query string et relit les dates", async () => {
    const fetchSpy = respond(page)
    const result = await fetchEmployeeCollectionApi({
      page: 2,
      pageSize: 15,
      search: "",
      orderBy: "lastName",
      orderDirection: "asc",
    })
    const [url] = fetchSpy.mock.calls[0]
    // La recherche vide est omise : l'API applique son défaut.
    expect(url).toBe(
      "/api/v1/employees?page=2&pageSize=15&orderBy=lastName&orderDirection=asc"
    )
    expect(result.items[0].createdAt).toBeInstanceOf(Date)
  })

  test("sans paramètre : la collection seule", async () => {
    const fetchSpy = respond(page)
    await fetchEmployeeCollectionApi()
    expect(fetchSpy.mock.calls[0][0]).toBe("/api/v1/employees")
  })

  test("un refus de l'API devient une erreur typée", async () => {
    respond({ message: "Accès refusé.", reason: "forbidden" }, 403)
    await expect(fetchEmployeeCollectionApi()).rejects.toBeInstanceOf(Forbidden)
  })
})

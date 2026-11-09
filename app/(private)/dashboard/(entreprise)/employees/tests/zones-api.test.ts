import { afterEach, describe, expect, test, vi } from "vitest"

import { Forbidden } from "@/core/http/http-errors"

import { fetchZoneCollectionApi } from "../services/zones.api"

const page = {
  items: [
    {
      id: "zone-nord",
      name: "Nord",
      description: null,
      createdAt: "2026-11-09T10:00:00.000Z",
      updatedAt: "2026-11-09T11:00:00.000Z",
    },
  ],
  total: 1,
  page: 1,
  pageSize: 100,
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

describe("fetchZoneCollectionApi", () => {
  test("envoie les paramètres en query string et relit les dates", async () => {
    const fetchSpy = respond(page)
    const result = await fetchZoneCollectionApi({
      orderBy: "name",
      orderDirection: "asc",
      pageSize: 100,
    })

    const [url] = fetchSpy.mock.calls[0]
    expect(String(url)).toMatch(/^\/api\/v1\/zones\?/)
    const params = new URL(String(url), "http://localhost").searchParams
    expect(Object.fromEntries(params)).toEqual({
      orderBy: "name",
      orderDirection: "asc",
      pageSize: "100",
    })
    expect(result.items[0]).toMatchObject({
      id: "zone-nord",
      name: "Nord",
      description: null,
    })
    expect(result.items[0].createdAt).toBeInstanceOf(Date)
  })

  test("sans paramètre : l'URL de la collection, sans query string", async () => {
    const fetchSpy = respond(page)
    await fetchZoneCollectionApi()
    expect(fetchSpy.mock.calls[0][0]).toBe("/api/v1/zones")
  })

  test("transmet le signal d'annulation", async () => {
    const fetchSpy = respond(page)
    const controller = new AbortController()
    await fetchZoneCollectionApi({}, controller.signal)
    expect(fetchSpy.mock.calls[0][1]).toMatchObject({
      signal: controller.signal,
    })
  })

  test("un refus 403 lève Forbidden avec le message de l'API", async () => {
    respond({ message: "Accès refusé.", reason: "forbidden" }, 403)
    await expect(fetchZoneCollectionApi()).rejects.toBeInstanceOf(Forbidden)
  })

  test("une réponse qui n'a pas la forme d'une page est refusée", async () => {
    respond({ items: [{ id: 1 }] })
    await expect(fetchZoneCollectionApi()).rejects.toThrow()
  })
})

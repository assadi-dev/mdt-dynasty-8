import { afterEach, describe, expect, test, vi } from "vitest"

import { Conflict, Forbidden, NotFound } from "@/core/http/http-errors"

import {
  createTaxApi,
  fetchTaxCollectionApi,
  removeTaxApi,
  removeTaxesApi,
  updateTaxApi,
} from "../services/taxes.api"

const tax = {
  id: "t1",
  name: "Taxe de vente",
  type: "percent",
  value: 7,
  description: "Sur chaque vente",
  createdAt: "2026-10-01T10:00:00.000Z",
  updatedAt: "2026-10-02T10:00:00.000Z",
}

const page = { items: [tax], total: 1, page: 1, pageSize: 15, pageCount: 1 }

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

describe("fetchTaxCollectionApi", () => {
  test("envoie les paramètres en query string et relit les dates", async () => {
    const fetchSpy = respond(page)
    const result = await fetchTaxCollectionApi({
      page: 1,
      pageSize: 15,
      search: "vente",
      orderBy: "value",
      orderDirection: "desc",
    })
    expect(fetchSpy.mock.calls[0][0]).toBe(
      "/api/v1/taxes?page=1&pageSize=15&search=vente&orderBy=value&orderDirection=desc"
    )
    expect(result.items[0].createdAt).toBeInstanceOf(Date)
    expect(result.items[0].description).toBe("Sur chaque vente")
  })

  test("une taxe sans description arrive avec `description: null`", async () => {
    respond({ ...page, items: [{ ...tax, description: null }] })
    expect((await fetchTaxCollectionApi()).items[0].description).toBeNull()
  })

  test("sans paramètre : l'URL de la collection, sans « ? »", async () => {
    const fetchSpy = respond(page)
    await fetchTaxCollectionApi()
    expect(fetchSpy.mock.calls[0][0]).toBe("/api/v1/taxes")
  })

  test("une réponse en échec lève l'erreur typée de l'API", async () => {
    respond({ message: "Interdit." }, 403)
    await expect(fetchTaxCollectionApi()).rejects.toBeInstanceOf(Forbidden)
  })
})

describe("createTaxApi", () => {
  test("POST /tax avec le corps JSON, et relit la taxe créée", async () => {
    const fetchSpy = respond(tax, 201)
    const created = await createTaxApi({
      name: "Taxe de vente",
      type: "percent",
      value: 7,
      description: "Sur chaque vente",
    })
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/tax")
    expect(init).toMatchObject({ method: "POST" })
    expect(JSON.parse(init?.body as string)).toEqual({
      name: "Taxe de vente",
      type: "percent",
      value: 7,
      description: "Sur chaque vente",
    })
    expect(created.id).toBe("t1")
  })

  test("un nom déjà pris : Conflict", async () => {
    respond({ message: "Une taxe porte déjà ce nom." }, 409)
    await expect(
      createTaxApi({ name: "Taxe de vente", type: "percent", value: 7 })
    ).rejects.toBeInstanceOf(Conflict)
  })
})

describe("updateTaxApi", () => {
  test("PATCH /tax/[id] : l'id part dans l'URL, `description: null` efface la description", async () => {
    const fetchSpy = respond({ ...tax, description: null })
    await updateTaxApi("t 1", { description: null })
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/tax/t%201")
    expect(init).toMatchObject({ method: "PATCH" })
    expect(JSON.parse(init?.body as string)).toEqual({ description: null })
  })

  test("une taxe introuvable : NotFound", async () => {
    respond({ message: "Taxe introuvable." }, 404)
    await expect(updateTaxApi("nope", { value: 5 })).rejects.toBeInstanceOf(
      NotFound
    )
  })
})

describe("removeTaxApi", () => {
  test("DELETE /tax/[id], sans corps de réponse (204)", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(null, { status: 204 }))
    await expect(removeTaxApi("t1")).resolves.toBeUndefined()
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/tax/t1")
    expect(init).toMatchObject({ method: "DELETE" })
  })

  test("une taxe introuvable : NotFound", async () => {
    respond({ message: "Taxe introuvable." }, 404)
    await expect(removeTaxApi("nope")).rejects.toBeInstanceOf(NotFound)
  })
})

describe("removeTaxesApi", () => {
  test("DELETE /taxes avec les ids, résultat taxe par taxe", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Taxe introuvable." }],
    }
    const fetchSpy = respond(result)
    expect(await removeTaxesApi(["a", "b"])).toEqual(result)
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/taxes")
    expect(init).toMatchObject({ method: "DELETE" })
    expect(JSON.parse(init?.body as string)).toEqual({ ids: ["a", "b"] })
  })

  test("une demande refusée lève", async () => {
    respond({ message: "Interdit." }, 403)
    await expect(removeTaxesApi(["a"])).rejects.toBeInstanceOf(Forbidden)
  })
})

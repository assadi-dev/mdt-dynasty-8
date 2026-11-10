import { afterEach, describe, expect, test, vi } from "vitest"

import { Conflict, Forbidden, NotFound } from "@/core/http/http-errors"

import {
  createZoneApi,
  fetchZoneCollectionApi,
  removeZoneApi,
  removeZonesApi,
  updateZoneApi,
} from "../services/zones.api"

const zone = {
  id: "z1",
  name: "Nord",
  description: "Blaine County",
  transactionTypeCount: 2,
  createdAt: "2026-11-01T10:00:00.000Z",
  updatedAt: "2026-11-02T10:00:00.000Z",
}

const page = { items: [zone], total: 1, page: 1, pageSize: 15, pageCount: 1 }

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
      page: 1,
      pageSize: 15,
      search: "nord",
      orderBy: "name",
      orderDirection: "asc",
    })
    expect(fetchSpy.mock.calls[0][0]).toBe(
      "/api/v1/zones?page=1&pageSize=15&search=nord&orderBy=name&orderDirection=asc"
    )
    expect(result.items[0].createdAt).toBeInstanceOf(Date)
    expect(result.items[0].description).toBe("Blaine County")
  })

  test("une zone sans description arrive avec `description: null`", async () => {
    respond({ ...page, items: [{ ...zone, description: null }] })
    expect((await fetchZoneCollectionApi()).items[0].description).toBeNull()
  })

  test("sans paramètre : l'URL de la collection, sans « ? »", async () => {
    const fetchSpy = respond(page)
    await fetchZoneCollectionApi()
    expect(fetchSpy.mock.calls[0][0]).toBe("/api/v1/zones")
  })

  test("une réponse en échec lève l'erreur typée de l'API", async () => {
    respond({ message: "Interdit." }, 403)
    await expect(fetchZoneCollectionApi()).rejects.toBeInstanceOf(Forbidden)
  })
})

describe("createZoneApi", () => {
  test("POST /zone avec le corps JSON, et relit la zone créée", async () => {
    const fetchSpy = respond(zone, 201)
    const created = await createZoneApi({
      name: "Nord",
      description: "Blaine County",
    })
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/zone")
    expect(init).toMatchObject({ method: "POST" })
    expect(JSON.parse(init?.body as string)).toEqual({
      name: "Nord",
      description: "Blaine County",
    })
    expect(created.id).toBe("z1")
  })

  test("un nom déjà pris : Conflict", async () => {
    respond({ message: "Une zone porte déjà ce nom." }, 409)
    await expect(createZoneApi({ name: "Nord" })).rejects.toBeInstanceOf(
      Conflict
    )
  })
})

describe("updateZoneApi", () => {
  test("PATCH /zone/[id] : l'id part dans l'URL, `description: null` efface la description", async () => {
    const fetchSpy = respond({ ...zone, description: null })
    await updateZoneApi("z 1", { description: null })
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/zone/z%201")
    expect(init).toMatchObject({ method: "PATCH" })
    expect(JSON.parse(init?.body as string)).toEqual({ description: null })
  })

  test("une zone introuvable : NotFound", async () => {
    respond({ message: "Zone introuvable." }, 404)
    await expect(updateZoneApi("nope", { name: "Sud" })).rejects.toBeInstanceOf(
      NotFound
    )
  })
})

describe("removeZoneApi", () => {
  test("DELETE /zone/[id], sans corps de réponse (204)", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(null, { status: 204 }))
    await expect(removeZoneApi("z1")).resolves.toBeUndefined()
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/zone/z1")
    expect(init).toMatchObject({ method: "DELETE" })
  })

  test("une zone introuvable : NotFound", async () => {
    respond({ message: "Zone introuvable." }, 404)
    await expect(removeZoneApi("nope")).rejects.toBeInstanceOf(NotFound)
  })
})

describe("removeZonesApi", () => {
  test("DELETE /zones avec les ids, résultat zone par zone", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Zone introuvable." }],
    }
    const fetchSpy = respond(result)
    expect(await removeZonesApi(["a", "b"])).toEqual(result)
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/zones")
    expect(init).toMatchObject({ method: "DELETE" })
    expect(JSON.parse(init?.body as string)).toEqual({ ids: ["a", "b"] })
  })

  test("une demande refusée lève", async () => {
    respond({ message: "Interdit." }, 403)
    await expect(removeZonesApi(["a"])).rejects.toBeInstanceOf(Forbidden)
  })
})

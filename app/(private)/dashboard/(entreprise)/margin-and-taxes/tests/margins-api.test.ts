import { afterEach, describe, expect, test, vi } from "vitest"

import { Conflict, Forbidden, NotFound } from "@/core/http/http-errors"

import {
  createMarginApi,
  fetchMarginCollectionApi,
  removeMarginApi,
  removeMarginsApi,
  updateMarginApi,
} from "../services/margins.api"

const margin = {
  id: "m1",
  name: "Location LS",
  value: 20,
  operator: "decrease",
  commercialMode: "rental",
  zone: null,
  createdAt: "2026-10-01T10:00:00.000Z",
  updatedAt: "2026-10-02T10:00:00.000Z",
}

const page = { items: [margin], total: 1, page: 1, pageSize: 15, pageCount: 1 }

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

describe("fetchMarginCollectionApi", () => {
  test("envoie les paramètres en query string, sens compris, et relit les dates", async () => {
    const fetchSpy = respond(page)
    const result = await fetchMarginCollectionApi({
      page: 2,
      pageSize: 15,
      search: "",
      operator: "decrease",
      orderBy: "value",
      orderDirection: "asc",
    })
    const [url] = fetchSpy.mock.calls[0]
    // La recherche vide est omise : l'API applique son défaut.
    expect(url).toBe(
      "/api/v1/transaction-types?page=2&pageSize=15&operator=decrease&orderBy=value&orderDirection=asc"
    )
    expect(result.items[0].createdAt).toBeInstanceOf(Date)
    expect(result.items[0].operator).toBe("decrease")
  })

  test("le secteur : filtre dans la query string, et nom du secteur relu (`null` sans secteur)", async () => {
    const nord = { id: "z1", name: "Nord" }
    const fetchSpy = respond({
      ...page,
      items: [{ ...margin, zone: nord }, margin],
    })
    const result = await fetchMarginCollectionApi({ zoneIds: ["z1", "none"] })
    // Plusieurs secteurs (« sans secteur » compris) : une liste séparée par des virgules, comme les employés.
    expect(fetchSpy.mock.calls[0][0]).toBe(
      "/api/v1/transaction-types?zoneIds=z1%2Cnone"
    )
    expect(result.items.map((item) => item.zone)).toEqual([nord, null])
  })

  test("sans paramètre : l'URL de la collection, sans « ? »", async () => {
    const fetchSpy = respond(page)
    await fetchMarginCollectionApi()
    expect(fetchSpy.mock.calls[0][0]).toBe("/api/v1/transaction-types")
  })

  test("une réponse en échec lève l'erreur typée de l'API", async () => {
    respond({ message: "Interdit." }, 403)
    await expect(fetchMarginCollectionApi()).rejects.toBeInstanceOf(Forbidden)
  })

  test("une réponse qui n'a pas la forme attendue est refusée", async () => {
    respond({ items: [{ id: "m1" }] })
    await expect(fetchMarginCollectionApi()).rejects.toThrow()
  })
})

describe("createMarginApi", () => {
  test("POST /transaction-type avec le corps JSON, et relit la marge créée", async () => {
    const fetchSpy = respond(margin, 201)
    const created = await createMarginApi({
      name: "Location LS",
      value: 20,
      operator: "decrease",
      commercialMode: "rental",
    })
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/transaction-type")
    expect(init).toMatchObject({ method: "POST" })
    expect(JSON.parse(init?.body as string)).toEqual({
      name: "Location LS",
      value: 20,
      operator: "decrease",
      commercialMode: "rental",
    })
    expect(created.id).toBe("m1")
  })

  test("un nom déjà pris : Conflict, avec le message de l'API", async () => {
    respond({ message: "Un type de transaction porte déjà ce nom." }, 409)
    await expect(
      createMarginApi({
        name: "Location LS",
        value: 1,
        operator: "increase",
        commercialMode: "rental",
      })
    ).rejects.toBeInstanceOf(Conflict)
  })
})

describe("updateMarginApi", () => {
  test("PATCH /transaction-type/[id] : l'id part dans l'URL, jamais dans le corps", async () => {
    const fetchSpy = respond({ ...margin, value: 5 })
    await updateMarginApi("m 1", { value: 5 })
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/transaction-type/m%201")
    expect(init).toMatchObject({ method: "PATCH" })
    expect(JSON.parse(init?.body as string)).toEqual({ value: 5 })
  })

  test("une marge introuvable : NotFound", async () => {
    respond({ message: "Type de transaction introuvable." }, 404)
    await expect(updateMarginApi("nope", { value: 5 })).rejects.toBeInstanceOf(
      NotFound
    )
  })
})

describe("removeMarginApi", () => {
  test("DELETE /transaction-type/[id], sans corps de réponse (204)", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(null, { status: 204 }))
    await expect(removeMarginApi("m1")).resolves.toBeUndefined()
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/transaction-type/m1")
    expect(init).toMatchObject({ method: "DELETE" })
  })

  test("une marge introuvable : NotFound", async () => {
    respond({ message: "Type de transaction introuvable." }, 404)
    await expect(removeMarginApi("nope")).rejects.toBeInstanceOf(NotFound)
  })
})

describe("removeMarginsApi", () => {
  test("DELETE /transaction-types avec les ids, résultat marge par marge", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Type de transaction introuvable." }],
    }
    const fetchSpy = respond(result)
    expect(await removeMarginsApi(["a", "b"])).toEqual(result)
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/transaction-types")
    expect(init).toMatchObject({ method: "DELETE" })
    expect(JSON.parse(init?.body as string)).toEqual({ ids: ["a", "b"] })
  })

  test("un échec partiel ne lève pas", async () => {
    respond({ success: [], fail: [{ id: "a", reason: "Introuvable." }] })
    await expect(removeMarginsApi(["a"])).resolves.toMatchObject({
      success: [],
    })
  })

  test("une demande refusée lève", async () => {
    respond({ message: "Interdit." }, 403)
    await expect(removeMarginsApi(["a"])).rejects.toBeInstanceOf(Forbidden)
  })
})

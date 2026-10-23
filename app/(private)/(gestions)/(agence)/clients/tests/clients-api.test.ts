// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { getHttpErrorReason } from "@/core/http/http-errors"

import {
  createClientApi,
  declareClientsDeathApi,
  fetchClientApi,
  fetchClientCollectionApi,
  removeClientApi,
  removeClientsApi,
  updateClientApi,
} from "../services/clients.api"

// Ces tests visent la voie réseau : le mock est coupé (`delegates to the mock` ci-dessous le réactive).
const mock = vi.hoisted(() => ({
  enabled: false,
  list: vi.fn(),
  get: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  removeMany: vi.fn(),
  declareDeathMany: vi.fn(),
}))

vi.mock("../mocks/clients.mock", () => ({
  get USE_CLIENTS_MOCK() {
    return mock.enabled
  },
  ClientsMock: {
    list: mock.list,
    get: mock.get,
    create: mock.create,
    update: mock.update,
    remove: mock.remove,
    removeMany: mock.removeMany,
    declareDeathMany: mock.declareDeathMany,
  },
}))

const fetchMock = vi.fn()

const rawClient = {
  id: "client-id",
  firstName: "Weston",
  lastName: "Dominic",
  phone: "555-0142",
  gender: "male",
  isDead: false,
  createdAt: "2026-10-01T10:00:00.000Z",
  updatedAt: "2026-10-02T09:00:00.000Z",
}

const respond = (body: unknown, status = 200) => Response.json(body, { status })

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock)
})

afterEach(() => {
  mock.enabled = false
  fetchMock.mockReset()
  vi.unstubAllGlobals()
})

describe("fetchClientCollectionApi", () => {
  const rawPage = {
    items: [rawClient],
    total: 1,
    page: 1,
    pageSize: 25,
    pageCount: 1,
  }

  test("sans query : appelle la collection sans paramètre", async () => {
    fetchMock.mockResolvedValue(respond(rawPage))
    await fetchClientCollectionApi()
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/clients")
  })

  test("écrit la query en omettant les valeurs vides", async () => {
    fetchMock.mockResolvedValue(respond(rawPage))
    await fetchClientCollectionApi({
      page: 2,
      search: "",
      isDead: false,
      orderBy: "lastName",
    })
    expect(fetchMock.mock.calls[0][0]).toBe(
      "/api/v1/clients?page=2&isDead=false&orderBy=lastName"
    )
  })

  test("transmet le signal d'annulation", async () => {
    fetchMock.mockResolvedValue(respond(rawPage))
    const { signal } = new AbortController()
    await fetchClientCollectionApi({}, signal)
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ signal })
  })

  test("relit les dates en Date", async () => {
    fetchMock.mockResolvedValue(respond(rawPage))
    const page = await fetchClientCollectionApi()
    expect(page.items[0].createdAt).toEqual(new Date("2026-10-01T10:00:00Z"))
    expect(page).toMatchObject({ total: 1, pageCount: 1 })
  })

  test("une réponse qui n'a pas la forme attendue lève", async () => {
    fetchMock.mockResolvedValue(respond({ items: [{ id: 1 }] }))
    await expect(fetchClientCollectionApi()).rejects.toThrow()
  })

  test("une réponse en erreur lève l'erreur HTTP, avec son message et sa reason", async () => {
    fetchMock.mockResolvedValue(
      respond(
        { message: "Permission manquante : client:read.", reason: "FORBIDDEN" },
        403
      )
    )
    const error = await fetchClientCollectionApi().catch((e: unknown) => e)
    expect(error).toMatchObject({
      name: expect.any(String),
      code: 403,
      message: "Permission manquante : client:read.",
    })
    expect(getHttpErrorReason(error)).toBe("FORBIDDEN")
  })
})

describe("fetchClientApi", () => {
  test("lit le client au singulier, id encodé", async () => {
    fetchMock.mockResolvedValue(respond(rawClient))
    const client = await fetchClientApi("a/b")
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/client/a%2Fb")
    expect(client.createdAt).toBeInstanceOf(Date)
  })

  test("404 : lève une erreur HTTP 404", async () => {
    fetchMock.mockResolvedValue(
      respond({ message: "Client introuvable." }, 404)
    )
    await expect(fetchClientApi("nope")).rejects.toMatchObject({ code: 404 })
  })
})

describe("createClientApi", () => {
  test("POST sur /client avec le corps JSON", async () => {
    fetchMock.mockResolvedValue(respond(rawClient, 201))
    const input = {
      firstName: "Weston",
      lastName: "Dominic",
      gender: "male" as const,
    }
    const client = await createClientApi(input)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe("/api/v1/client")
    expect(init).toMatchObject({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    })
    expect(client.id).toBe("client-id")
  })

  test("400 : lève avec le message de validation", async () => {
    fetchMock.mockResolvedValue(
      respond({ message: "Saisissez le prénom." }, 400)
    )
    await expect(
      createClientApi({ firstName: "", lastName: "D", gender: "male" })
    ).rejects.toMatchObject({ code: 400, message: "Saisissez le prénom." })
  })
})

describe("updateClientApi", () => {
  test("PATCH sur /client/[id] : l'id est dans l'URL, pas dans le corps", async () => {
    fetchMock.mockResolvedValue(respond({ ...rawClient, isDead: true }))
    const client = await updateClientApi({ id: "client-id", isDead: true })
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe("/api/v1/client/client-id")
    expect(init).toMatchObject({ method: "PATCH", body: '{"isDead":true}' })
    expect(client.isDead).toBe(true)
  })
})

describe("removeClientApi", () => {
  test("DELETE sur /client/[id], id encodé, sans corps, et ne renvoie rien", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    await expect(removeClientApi("a/b")).resolves.toBeUndefined()
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe("/api/v1/client/a%2Fb")
    expect(init).toEqual({ method: "DELETE" })
  })

  test("404 : lève une erreur HTTP 404 avec son message", async () => {
    fetchMock.mockResolvedValue(
      respond({ message: "Client introuvable." }, 404)
    )
    await expect(removeClientApi("nope")).rejects.toMatchObject({
      code: 404,
      message: "Client introuvable.",
    })
  })
})

describe("removeClientsApi", () => {
  test("DELETE sur /clients avec la liste d'ids, et renvoie le résultat client par client", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Client introuvable." }],
    }
    fetchMock.mockResolvedValue(respond(result))
    expect(await removeClientsApi(["a", "b"])).toEqual(result)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe("/api/v1/clients")
    expect(init).toMatchObject({ method: "DELETE", body: '{"ids":["a","b"]}' })
  })

  test("un échec partiel ne lève pas", async () => {
    fetchMock.mockResolvedValue(
      respond({
        success: [],
        fail: [{ id: "a", reason: "Client introuvable." }],
      })
    )
    await expect(removeClientsApi(["a"])).resolves.toMatchObject({
      success: [],
    })
  })

  test("une réponse qui n'a pas la forme attendue lève", async () => {
    fetchMock.mockResolvedValue(respond({ deletedCount: 2 }))
    await expect(removeClientsApi(["a"])).rejects.toThrow()
  })

  test("403 : lève une erreur HTTP 403", async () => {
    fetchMock.mockResolvedValue(respond({ message: "Interdit." }, 403))
    await expect(removeClientsApi(["a"])).rejects.toMatchObject({ code: 403 })
  })
})

describe("declareClientsDeathApi", () => {
  test("POST sur /clients/death avec les ids et l'état, et renvoie le résultat client par client", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Client introuvable." }],
    }
    fetchMock.mockResolvedValue(respond(result))
    expect(
      await declareClientsDeathApi({ ids: ["a", "b"], isDead: true })
    ).toEqual(result)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe("/api/v1/clients/death")
    expect(init).toMatchObject({
      method: "POST",
      body: '{"ids":["a","b"],"isDead":true}',
    })
  })

  test("`isDead: false` s'envoie : retirer le décès", async () => {
    fetchMock.mockResolvedValue(respond({ success: ["a"], fail: [] }))
    await declareClientsDeathApi({ ids: ["a"], isDead: false })
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      body: '{"ids":["a"],"isDead":false}',
    })
  })

  test("un échec partiel ne lève pas", async () => {
    fetchMock.mockResolvedValue(
      respond({
        success: [],
        fail: [{ id: "a", reason: "Client introuvable." }],
      })
    )
    await expect(
      declareClientsDeathApi({ ids: ["a"], isDead: true })
    ).resolves.toMatchObject({ success: [] })
  })

  test("une réponse qui n'a pas la forme attendue lève", async () => {
    fetchMock.mockResolvedValue(respond({ updated: 2 }))
    await expect(
      declareClientsDeathApi({ ids: ["a"], isDead: true })
    ).rejects.toThrow()
  })

  test("403 : lève une erreur HTTP 403", async () => {
    fetchMock.mockResolvedValue(respond({ message: "Interdit." }, 403))
    await expect(
      declareClientsDeathApi({ ids: ["a"], isDead: true })
    ).rejects.toMatchObject({ code: 403 })
  })
})

describe("avec le mock activé", () => {
  test("chaque fonction délègue au mock et n'appelle jamais le réseau", async () => {
    mock.enabled = true
    mock.list.mockResolvedValue("liste")
    mock.get.mockResolvedValue("fiche")
    mock.create.mockResolvedValue("créé")
    mock.update.mockResolvedValue("modifié")
    mock.remove.mockResolvedValue(undefined)
    mock.removeMany.mockResolvedValue("résultat")
    mock.declareDeathMany.mockResolvedValue("décès")

    expect(await fetchClientCollectionApi({ page: 2 })).toBe("liste")
    expect(await fetchClientApi("a")).toBe("fiche")
    expect(
      await createClientApi({ firstName: "A", lastName: "B", gender: "male" })
    ).toBe("créé")
    expect(await updateClientApi({ id: "a", isDead: true })).toBe("modifié")
    await removeClientApi("a")
    expect(await removeClientsApi(["a", "b"])).toBe("résultat")
    expect(await declareClientsDeathApi({ ids: ["a"], isDead: true })).toBe(
      "décès"
    )

    expect(mock.list).toHaveBeenCalledWith({ page: 2 })
    expect(mock.get).toHaveBeenCalledWith("a")
    expect(mock.update).toHaveBeenCalledWith("a", { isDead: true })
    expect(mock.remove).toHaveBeenCalledWith("a")
    expect(mock.removeMany).toHaveBeenCalledWith({ ids: ["a", "b"] })
    expect(mock.declareDeathMany).toHaveBeenCalledWith({
      ids: ["a"],
      isDead: true,
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

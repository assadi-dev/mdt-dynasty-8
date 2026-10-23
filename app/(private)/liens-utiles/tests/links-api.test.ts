// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { NotFound } from "@/core/http/http-errors"

import {
  createLinkApi,
  fetchLinkApi,
  fetchLinkCollectionApi,
  fetchLinkFrameApi,
  removeLinkApi,
  removeLinksApi,
  updateLinkApi,
} from "../services/links.api"

const fetchMock = vi.fn()

const rawLink = {
  id: "link-id",
  title: "Procédures de l'agence",
  description: "",
  url: "https://docs.dynasty8.fr/procedures",
  isPublic: true,
  isMine: false,
  createdAt: "2026-10-23T10:00:00.000Z",
  updatedAt: "2026-10-23T10:00:00.000Z",
}

const respond = (body: unknown, status = 200) => Response.json(body, { status })

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock)
})

afterEach(() => {
  fetchMock.mockReset()
  vi.unstubAllGlobals()
})

describe("fetchLinkCollectionApi", () => {
  const rawPage = {
    items: [rawLink],
    total: 1,
    page: 1,
    pageSize: 15,
    pageCount: 1,
  }

  test("sans query : l'adresse de la collection seule, et le signal d'annulation", async () => {
    fetchMock.mockResolvedValue(respond(rawPage))
    const signal = new AbortController().signal
    await fetchLinkCollectionApi({}, signal)
    expect(fetchMock).toHaveBeenCalledWith("/api/v1/links", { signal })
  })

  test("écrit la query, sans les valeurs vides, et relit les dates", async () => {
    fetchMock.mockResolvedValue(respond(rawPage))
    const page = await fetchLinkCollectionApi({
      page: 2,
      search: "",
      orderBy: "title",
    })
    expect(fetchMock.mock.calls[0][0]).toBe(
      "/api/v1/links?page=2&orderBy=title"
    )
    expect(page.items[0].createdAt).toBeInstanceOf(Date)
  })

  test("un refus lève l'erreur typée de l'API", async () => {
    fetchMock.mockResolvedValue(
      respond({ message: "Permission manquante : link:read." }, 403)
    )
    await expect(fetchLinkCollectionApi()).rejects.toMatchObject({
      message: "Permission manquante : link:read.",
    })
  })
})

describe("fetchLinkApi", () => {
  test("l'id part dans l'URL, encodé", async () => {
    fetchMock.mockResolvedValue(respond(rawLink))
    await fetchLinkApi("a/b c")
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/link/a%2Fb%20c")
  })

  test("un lien introuvable lève NotFound", async () => {
    fetchMock.mockResolvedValue(respond({ message: "Lien introuvable." }, 404))
    await expect(fetchLinkApi("link-id")).rejects.toBeInstanceOf(NotFound)
  })
})

describe("fetchLinkFrameApi", () => {
  test("lit le statut d'affichage du lien", async () => {
    fetchMock.mockResolvedValue(respond({ status: "refused" }))
    expect(await fetchLinkFrameApi("link-id")).toEqual({ status: "refused" })
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/link/link-id/frame")
  })

  test("refuse un statut inconnu", async () => {
    fetchMock.mockResolvedValue(respond({ status: "autre" }))
    await expect(fetchLinkFrameApi("link-id")).rejects.toThrow()
  })
})

describe("createLinkApi", () => {
  test("envoie le corps en JSON et relit le lien créé", async () => {
    fetchMock.mockResolvedValue(respond(rawLink, 201))
    const body = { title: rawLink.title, url: rawLink.url, isPublic: true }
    const link = await createLinkApi(body)
    expect(fetchMock).toHaveBeenCalledWith("/api/v1/link", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
    expect(link.id).toBe("link-id")
  })
})

describe("updateLinkApi", () => {
  test("l'id est dans l'URL, le corps ne porte que les champs modifiés", async () => {
    fetchMock.mockResolvedValue(respond(rawLink))
    await updateLinkApi({ id: "link-id", title: "Règlement" })
    expect(fetchMock).toHaveBeenCalledWith("/api/v1/link/link-id", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Règlement" }),
    })
  })
})

describe("removeLinkApi", () => {
  test("répond 204 sans corps", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    await expect(removeLinkApi("link-id")).resolves.toBeUndefined()
    expect(fetchMock).toHaveBeenCalledWith("/api/v1/link/link-id", {
      method: "DELETE",
    })
  })

  test("un lien déjà supprimé lève NotFound", async () => {
    fetchMock.mockResolvedValue(respond({ message: "Lien introuvable." }, 404))
    await expect(removeLinkApi("link-id")).rejects.toBeInstanceOf(NotFound)
  })
})

describe("removeLinksApi", () => {
  test("envoie les ids en JSON sur la collection et relit le résultat lien par lien", async () => {
    const result = {
      success: ["a"],
      fail: [
        {
          id: "b",
          reason: "Un lien de l'agence ne se supprime pas avec la sélection.",
        },
      ],
    }
    fetchMock.mockResolvedValue(respond(result))

    expect(await removeLinksApi(["a", "b"])).toEqual(result)
    expect(fetchMock).toHaveBeenCalledWith("/api/v1/links", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: ["a", "b"] }),
    })
  })

  test("un échec partiel ne lève pas ; une demande refusée lève", async () => {
    fetchMock.mockResolvedValueOnce(
      respond({ success: [], fail: [{ id: "a", reason: "Lien introuvable." }] })
    )
    await expect(removeLinksApi(["a"])).resolves.toMatchObject({ success: [] })

    fetchMock.mockResolvedValueOnce(
      respond({ message: "Permission manquante : link:delete." }, 403)
    )
    await expect(removeLinksApi(["a"])).rejects.toMatchObject({
      message: "Permission manquante : link:delete.",
    })
  })
})

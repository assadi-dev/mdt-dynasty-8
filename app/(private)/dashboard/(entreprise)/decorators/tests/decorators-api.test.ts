// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { getHttpErrorReason } from "@/core/http/http-errors"

import {
  createDecoratorApi,
  fetchDecoratorApi,
  fetchDecoratorCollectionApi,
  fetchDecoratorWorksApi,
  removeDecoratorApi,
  removeDecoratorsApi,
  replaceDecoratorWorksApi,
  updateDecoratorApi,
  updateDecoratorPhotoApi,
  uploadDecoratorPhotoApi,
  uploadDecoratorWorksApi,
} from "../services/decorators.api"

// Ces tests visent la voie réseau : le mock est coupé (`avec le mock activé` ci-dessous le réactive).
const upload = vi.hoisted(() => vi.fn())
const mock = vi.hoisted(() => ({
  enabled: false,
  list: vi.fn(),
  get: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  updatePhoto: vi.fn(),
  uploadPhoto: vi.fn(),
  remove: vi.fn(),
  removeMany: vi.fn(),
  listWorks: vi.fn(),
  uploadWorks: vi.fn(),
  replaceWorks: vi.fn(),
}))

vi.mock("@/lib/upload-picture", () => ({ uploadPictureApi: upload }))

vi.mock("../mocks/decorators.mock", () => ({
  get USE_DECORATORS_MOCK() {
    return mock.enabled
  },
  DecoratorsMock: {
    list: mock.list,
    get: mock.get,
    create: mock.create,
    update: mock.update,
    updatePhoto: mock.updatePhoto,
    uploadPhoto: mock.uploadPhoto,
    remove: mock.remove,
    removeMany: mock.removeMany,
    listWorks: mock.listWorks,
    uploadWorks: mock.uploadWorks,
    replaceWorks: mock.replaceWorks,
  },
}))

const fetchMock = vi.fn()

const rawDecorator = {
  id: "decorator-id",
  firstName: "Rose",
  lastName: "De Bellombre",
  phone: "555-2901",
  email: "rosedebellombr@mail.fb",
  experience: "Amateur",
  averageCreationTime: "Quelques heures / Jours",
  decorationType: "Tout style",
  photoId: null,
  photoUrl: null,
  worksCount: 0,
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

describe("fetchDecoratorCollectionApi", () => {
  const rawPage = {
    items: [rawDecorator],
    total: 1,
    page: 1,
    pageSize: 25,
    pageCount: 1,
  }

  test("sans query : appelle la collection sans paramètre", async () => {
    fetchMock.mockResolvedValue(respond(rawPage))
    await fetchDecoratorCollectionApi()
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/decorators")
  })

  test("écrit la query en omettant les valeurs vides", async () => {
    fetchMock.mockResolvedValue(respond(rawPage))
    await fetchDecoratorCollectionApi({
      page: 2,
      search: "",
      orderBy: "lastName",
      orderDirection: "asc",
    })
    expect(fetchMock.mock.calls[0][0]).toBe(
      "/api/v1/decorators?page=2&orderBy=lastName&orderDirection=asc"
    )
  })

  test("transmet le signal d'annulation", async () => {
    fetchMock.mockResolvedValue(respond(rawPage))
    const { signal } = new AbortController()
    await fetchDecoratorCollectionApi({}, signal)
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ signal })
  })

  test("relit les dates en Date", async () => {
    fetchMock.mockResolvedValue(respond(rawPage))
    const page = await fetchDecoratorCollectionApi()
    expect(page.items[0].createdAt).toEqual(new Date("2026-10-01T10:00:00Z"))
    expect(page).toMatchObject({ total: 1, pageCount: 1 })
  })

  test("une réponse qui n'a pas la forme attendue lève", async () => {
    fetchMock.mockResolvedValue(respond({ items: [{ id: 1 }] }))
    await expect(fetchDecoratorCollectionApi()).rejects.toThrow()
  })

  test("une réponse en erreur lève l'erreur HTTP, avec son message et sa reason", async () => {
    fetchMock.mockResolvedValue(
      respond({ message: "Paramètre invalide.", reason: "BAD_REQUEST" }, 400)
    )
    const error = await fetchDecoratorCollectionApi().catch((e: unknown) => e)
    expect(error).toMatchObject({ code: 400, message: "Paramètre invalide." })
    expect(getHttpErrorReason(error)).toBe("BAD_REQUEST")
  })
})

describe("fetchDecoratorApi", () => {
  test("lit le décorateur au singulier, id encodé", async () => {
    fetchMock.mockResolvedValue(respond(rawDecorator))
    const decorator = await fetchDecoratorApi("a/b")
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/decorator/a%2Fb")
    expect(decorator.createdAt).toBeInstanceOf(Date)
  })

  test("404 : lève une erreur HTTP 404", async () => {
    fetchMock.mockResolvedValue(
      respond({ message: "Décorateur introuvable.", reason: "NOT_FOUND" }, 404)
    )
    await expect(fetchDecoratorApi("x")).rejects.toMatchObject({ code: 404 })
  })
})

describe("fetchDecoratorWorksApi", () => {
  const works = [
    { id: "m1", name: "a.jpg", position: 1, url: "/api/v1/media?key=a" },
  ]

  test("lit les réalisations du décorateur, l'id encodé dans l'URL", async () => {
    fetchMock.mockResolvedValue(respond(works))
    expect(await fetchDecoratorWorksApi("a/b")).toEqual(works)
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/decorator/a%2Fb/works")
  })

  test("un refus de l'API lève l'erreur typée, avec son message", async () => {
    fetchMock.mockResolvedValue(
      respond({ message: "Décorateur introuvable." }, 404)
    )
    await expect(fetchDecoratorWorksApi("x")).rejects.toThrow(
      "Décorateur introuvable."
    )
  })

  test("avec le mock activé : aucun réseau", async () => {
    mock.enabled = true
    mock.listWorks.mockResolvedValue(works)
    expect(await fetchDecoratorWorksApi("x")).toEqual(works)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe("createDecoratorApi", () => {
  test("POST sur /decorator avec le corps JSON", async () => {
    fetchMock.mockResolvedValue(respond(rawDecorator, 201))
    const input = { firstName: "Rose", lastName: "De Bellombre" }
    const decorator = await createDecoratorApi(input)

    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/decorator")
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    })
    expect(decorator.id).toBe("decorator-id")
  })

  test("400 : lève avec le message de validation", async () => {
    fetchMock.mockResolvedValue(
      respond(
        { message: "Adresse email invalide.", reason: "BAD_REQUEST" },
        400
      )
    )
    await expect(
      createDecoratorApi({ firstName: "Rose", lastName: "X", email: "x" })
    ).rejects.toMatchObject({ code: 400, message: "Adresse email invalide." })
  })
})

describe("updateDecoratorApi", () => {
  test("PATCH sur /decorator/[id] : l'id est dans l'URL, pas dans le corps", async () => {
    fetchMock.mockResolvedValue(respond(rawDecorator))
    await updateDecoratorApi("d/1", { experience: "Expert" })

    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/decorator/d%2F1")
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: "PATCH",
      body: JSON.stringify({ experience: "Expert" }),
    })
  })
})

describe("updateDecoratorPhotoApi", () => {
  test("PATCH sur /decorator/[id]/photo avec l'id du média", async () => {
    fetchMock.mockResolvedValue(respond(rawDecorator))
    await updateDecoratorPhotoApi("d1", { photoId: "media-1" })

    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/decorator/d1/photo")
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: "PATCH",
      body: JSON.stringify({ photoId: "media-1" }),
    })
  })

  test("`photoId: null` s'envoie : retirer la photo", async () => {
    fetchMock.mockResolvedValue(respond(rawDecorator))
    await updateDecoratorPhotoApi("d1", { photoId: null })
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      body: JSON.stringify({ photoId: null }),
    })
  })

  test("403 : lève une erreur HTTP 403", async () => {
    fetchMock.mockResolvedValue(
      respond({ message: "Permission manquante.", reason: "FORBIDDEN" }, 403)
    )
    await expect(
      updateDecoratorPhotoApi("d1", { photoId: null })
    ).rejects.toMatchObject({ code: 403 })
  })
})

describe("uploadDecoratorPhotoApi", () => {
  const portrait = new File(["jpeg"], "portrait.jpg", { type: "image/jpeg" })

  test("délègue à l'envoi des photos, dans le dossier « photos/decorators », et rend l'id du média", async () => {
    upload.mockResolvedValue({ id: "media-1" })
    const { signal } = new AbortController()

    await expect(uploadDecoratorPhotoApi(portrait, signal)).resolves.toEqual({
      id: "media-1",
    })
    expect(upload).toHaveBeenCalledWith(portrait, "photos/decorators", signal)
  })

  test("l'échec de l'envoi remonte tel quel", async () => {
    upload.mockRejectedValue(new Error("refusé"))
    await expect(uploadDecoratorPhotoApi(portrait)).rejects.toThrow("refusé")
  })
})

describe("removeDecoratorApi", () => {
  test("DELETE sur /decorator/[id], id encodé, sans corps, et ne renvoie rien", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    await expect(removeDecoratorApi("a/b")).resolves.toBeUndefined()

    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/decorator/a%2Fb")
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "DELETE" })
    expect(fetchMock.mock.calls[0][1]).not.toHaveProperty("body")
  })

  test("404 : lève une erreur HTTP 404 avec son message", async () => {
    fetchMock.mockResolvedValue(
      respond({ message: "Décorateur introuvable.", reason: "NOT_FOUND" }, 404)
    )
    await expect(removeDecoratorApi("x")).rejects.toMatchObject({
      code: 404,
      message: "Décorateur introuvable.",
    })
  })
})

describe("removeDecoratorsApi", () => {
  test("DELETE sur /decorators avec la liste d'ids, et renvoie le résultat décorateur par décorateur", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Introuvable." }],
    }
    fetchMock.mockResolvedValue(respond(result))

    await expect(removeDecoratorsApi(["a", "b"])).resolves.toEqual(result)
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/decorators")
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: ["a", "b"] }),
    })
  })

  test("une réponse qui n'a pas la forme attendue lève", async () => {
    fetchMock.mockResolvedValue(respond({ success: "oops" }))
    await expect(removeDecoratorsApi(["a"])).rejects.toThrow()
  })

  test("403 : lève une erreur HTTP 403", async () => {
    fetchMock.mockResolvedValue(
      respond({ message: "Permission manquante.", reason: "FORBIDDEN" }, 403)
    )
    await expect(removeDecoratorsApi(["a"])).rejects.toMatchObject({
      code: 403,
    })
  })
})

describe("avec le mock activé", () => {
  test("chaque fonction délègue au mock et n'appelle jamais le réseau", async () => {
    mock.enabled = true
    mock.list.mockResolvedValue("list")
    mock.get.mockResolvedValue("get")
    mock.create.mockResolvedValue("create")
    mock.update.mockResolvedValue("update")
    mock.updatePhoto.mockResolvedValue("photo")
    mock.uploadPhoto.mockResolvedValue({ id: "mock-upload-1" })
    mock.remove.mockResolvedValue(undefined)
    mock.removeMany.mockResolvedValue("removeMany")

    await expect(fetchDecoratorCollectionApi({ page: 2 })).resolves.toBe("list")
    await expect(fetchDecoratorApi("d1")).resolves.toBe("get")
    await expect(
      createDecoratorApi({ firstName: "A", lastName: "B" })
    ).resolves.toBe("create")
    await expect(updateDecoratorApi("d1", { phone: "1" })).resolves.toBe(
      "update"
    )
    await expect(
      updateDecoratorPhotoApi("d1", { photoId: null })
    ).resolves.toBe("photo")
    const portrait = new File(["x"], "p.jpg", { type: "image/jpeg" })
    await expect(uploadDecoratorPhotoApi(portrait)).resolves.toEqual({
      id: "mock-upload-1",
    })
    await removeDecoratorApi("d1")
    await expect(removeDecoratorsApi(["d1"])).resolves.toBe("removeMany")

    expect(mock.list).toHaveBeenCalledWith({ page: 2 })
    expect(mock.update).toHaveBeenCalledWith("d1", { phone: "1" })
    expect(mock.updatePhoto).toHaveBeenCalledWith("d1", { photoId: null })
    expect(mock.removeMany).toHaveBeenCalledWith({ ids: ["d1"] })
    expect(mock.uploadPhoto).toHaveBeenCalledWith(portrait)
    expect(upload).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe("uploadDecoratorWorksApi", () => {
  const UPLOAD = "/api/v1/upload/pictures?prefix=photos/decorators/works"
  const local = (name: string) => ({ name, url: `blob:test/${name}` })
  const stored = (name: string) => ({
    id: `media-${name}`,
    key: `photos/decorators/works/${name}`,
    originalName: name,
    size: 1,
    contentType: "image/png",
    extension: "png",
  })
  // Les aperçus se lisent ; chaque envoi réussit, sauf réponse donnée par `answer`.
  const sent: string[][] = []
  function serve(answer?: (names: string[]) => Response | undefined) {
    sent.length = 0
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url.startsWith("blob:")) {
        return new Response(new Blob([url], { type: "image/png" }))
      }
      expect(url).toBe(UPLOAD)
      const names = (init?.body as FormData)
        .getAll("file")
        .map((file) => (file as File).name)
      sent.push(names)
      return (
        answer?.(names) ??
        respond({ success: names.map(stored), fail: [] }, 201)
      )
    })
  }

  test("envoie par lots de deux, l'un après l'autre, et rend le sort de chaque image dans l'ordre", async () => {
    serve()
    const names = Array.from({ length: 5 }, (_, index) => `${index}.png`)

    const outcomes = await uploadDecoratorWorksApi(names.map(local))

    expect(sent).toEqual([names.slice(0, 2), names.slice(2, 4), names.slice(4)])
    expect(outcomes).toEqual(
      names.map((name) => ({ ok: true, mediaId: `media-${name}` }))
    )
  })

  test("des images de même nom partent sous des noms distincts, et se reconnaissent", async () => {
    serve((names) =>
      respond(
        {
          success: [stored(names[1])],
          fail: [{ id: "k", reason: "Refusée.", originalName: names[0] }],
        },
        201
      )
    )

    const outcomes = await uploadDecoratorWorksApi([
      local("image.png"),
      local("image.png"),
    ])

    expect(sent).toEqual([["image.png", "image (2).png"]])
    expect(outcomes).toEqual([
      { ok: false, reason: "Refusée." },
      { ok: true, mediaId: "media-image (2).png" },
    ])
  })

  test("un lot refusé ne lève pas : ce qui est déjà envoyé reste connu, le reste échoue", async () => {
    serve((names) =>
      names[0] === "2.png"
        ? respond({ message: "Trop lourd." }, 400)
        : undefined
    )
    const names = Array.from({ length: 5 }, (_, index) => `${index}.png`)

    const outcomes = await uploadDecoratorWorksApi(names.map(local))

    expect(sent).toHaveLength(2)
    expect(outcomes.slice(0, 2).every((outcome) => outcome.ok)).toBe(true)
    expect(outcomes.slice(2)).toEqual(
      Array.from({ length: 3 }, () => ({ ok: false, reason: "Trop lourd." }))
    )
  })
})

describe("replaceDecoratorWorksApi", () => {
  test("envoie la liste entière en PATCH et rend les réalisations", async () => {
    fetchMock.mockResolvedValue(
      respond([{ id: "m1", name: "1.png", position: 1, url: "/u" }])
    )

    const works = await replaceDecoratorWorksApi("d 1", { mediaIds: ["m1"] })

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/decorator/d%201/works",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ mediaIds: ["m1"] }),
      })
    )
    expect(works).toHaveLength(1)
  })
})

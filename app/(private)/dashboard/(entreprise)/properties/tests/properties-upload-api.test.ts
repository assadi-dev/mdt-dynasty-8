// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { PROPERTY } from "@/constants/property"

import { uploadPhotosApi } from "../services/properties.api"

// La voie réseau de l'envoi des photos (le mock est l'autre voie, celle des tests de page).
vi.mock("../mocks/properties.mock", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../mocks/properties.mock")>()),
  USE_PROPERTIES_MOCK: false,
}))

const T = PROPERTY.photosUpload

const photo = (
  id: string,
  extra: Partial<{ name: string; url: string }> = {}
) => ({
  id,
  name: `${id}.jpg`,
  url: `blob:http://localhost/${id}`,
  ...extra,
})

// Ce que renvoie la route d'envoi pour un fichier écrit.
const stored = (name: string, id = `media-${name}`) => ({
  success: [
    {
      id,
      key: `photos/properties/${id}.jpg`,
      originalName: name,
      size: 1,
      contentType: "image/jpeg",
      extension: "jpg",
    },
  ],
  fail: [],
})

const json = (body: unknown, status = 201) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  })

type UploadHandler = (file: File) => Promise<Response> | Response

// Un faux `fetch` : les aperçus `blob:` rendent un contenu, la route d'envoi appelle `onUpload` avec le
// fichier reçu.
function stubFetch(onUpload: UploadHandler) {
  const fetchMock = vi.fn(async (input: string | URL, init?: RequestInit) => {
    const url = String(input)
    if (url.startsWith("blob:")) {
      return new Response(new Blob(["contenu"], { type: "image/jpeg" }))
    }
    const file = (init?.body as FormData).get("file") as File
    return onUpload(file)
  })
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

beforeEach(() => vi.restoreAllMocks())
afterEach(() => vi.unstubAllGlobals())

describe("uploadPhotosApi (réseau)", () => {
  test("une requête par photo, vers la route des photos, avec le fichier relu depuis l'aperçu", async () => {
    const fetchMock = stubFetch((file) => json(stored(file.name)))

    await uploadPhotosApi([photo("a", { name: "Salon.jpg" })])

    const [previewCall, uploadCall] = fetchMock.mock.calls
    expect(previewCall[0]).toBe("blob:http://localhost/a")
    expect(uploadCall[0]).toBe(
      "/api/v1/upload/pictures?prefix=photos/properties"
    )
    expect(uploadCall[1]?.method).toBe("POST")
    const file = (uploadCall[1]?.body as FormData).get("file") as File
    expect(file.name).toBe("Salon.jpg")
    expect(file.type).toBe("image/jpeg")
    expect(await file.text()).toBe("contenu")
  })

  test("rend l'id du média de chaque photo, dans l'ordre reçu, même si les réponses arrivent dans le désordre", async () => {
    stubFetch(async (file) => {
      // La première photo répond la dernière.
      await new Promise((resolve) =>
        setTimeout(resolve, file.name === "a.jpg" ? 25 : 1)
      )
      return json(stored(file.name, `media-${file.name}`))
    })

    const outcomes = await uploadPhotosApi([photo("a"), photo("b"), photo("c")])

    expect(outcomes).toEqual([
      { ok: true, mediaId: "media-a.jpg" },
      { ok: true, mediaId: "media-b.jpg" },
      { ok: true, mediaId: "media-c.jpg" },
    ])
  })

  test("au plus trois photos partent en même temps", async () => {
    let running = 0
    let peak = 0
    stubFetch(async (file) => {
      running++
      peak = Math.max(peak, running)
      await new Promise((resolve) => setTimeout(resolve, 5))
      running--
      return json(stored(file.name))
    })

    const outcomes = await uploadPhotosApi(
      Array.from({ length: 8 }, (_, i) => photo(`p${i}`))
    )

    expect(outcomes.every((outcome) => outcome.ok)).toBe(true)
    expect(peak).toBe(3)
  })

  test("un refus ne touche que sa photo : les autres partent et réussissent", async () => {
    stubFetch((file) =>
      file.name === "b.jpg"
        ? json({ message: "Format non accepté.", reason: "BAD_REQUEST" }, 400)
        : json(stored(file.name))
    )

    expect(await uploadPhotosApi([photo("a"), photo("b"), photo("c")])).toEqual(
      [
        { ok: true, mediaId: "media-a.jpg" },
        { ok: false, reason: "Format non accepté." },
        { ok: true, mediaId: "media-c.jpg" },
      ]
    )
  })

  test("le serveur a écrit le fichier sans pouvoir créer son média (`fail` en 201) : la raison du serveur", async () => {
    stubFetch((file) =>
      json({
        success: [],
        fail: [
          {
            id: "photos/properties/1.jpg",
            reason: "Impossible d'enregistrer le fichier.",
            originalName: file.name,
          },
        ],
      })
    )

    expect(await uploadPhotosApi([photo("a")])).toEqual([
      { ok: false, reason: "Impossible d'enregistrer le fichier." },
    ])
  })

  test("une session expirée (401) dit sa raison", async () => {
    stubFetch(() =>
      json(
        { message: "Authentification requise.", reason: "UNAUTHENTICATED" },
        401
      )
    )
    expect(await uploadPhotosApi([photo("a")])).toEqual([
      { ok: false, reason: "Authentification requise." },
    ])
  })

  test("une panne serveur (5xx) ou réseau reste générique : aucun détail technique", async () => {
    stubFetch(() =>
      json({ message: "connect ECONNREFUSED 10.0.0.4:5432" }, 500)
    )
    expect(await uploadPhotosApi([photo("a")])).toEqual([
      { ok: false, reason: T.unknown },
    ])

    stubFetch(() => {
      throw new TypeError("Failed to fetch")
    })
    expect(await uploadPhotosApi([photo("a")])).toEqual([
      { ok: false, reason: T.unknown },
    ])
  })

  test("une réponse qui n'a pas la forme attendue est un échec générique, pas une exception", async () => {
    stubFetch(() => json({ ok: true }))
    expect(await uploadPhotosApi([photo("a")])).toEqual([
      { ok: false, reason: T.unknown },
    ])
  })

  test("une photo sans aperçu ou dont l'aperçu ne se lit plus : « illisible », sans requête d'envoi", async () => {
    const fetchMock = stubFetch(() => json(stored("x")))
    expect(await uploadPhotosApi([photo("a", { url: "" })])).toEqual([
      { ok: false, reason: T.unreadable },
    ])

    fetchMock.mockImplementationOnce(async () => {
      throw new TypeError("blob révoqué")
    })
    expect(await uploadPhotosApi([photo("b")])).toEqual([
      { ok: false, reason: T.unreadable },
    ])
    expect(
      fetchMock.mock.calls.some(([url]) => String(url).includes("/upload/"))
    ).toBe(false)
  })

  test("aucune photo : aucune requête", async () => {
    const fetchMock = stubFetch(() => json(stored("x")))
    expect(await uploadPhotosApi([])).toEqual([])
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

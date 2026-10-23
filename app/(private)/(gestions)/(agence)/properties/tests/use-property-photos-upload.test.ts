import { act, renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { PROPERTY } from "@/constants/property"

import { usePropertyPhotosUpload } from "../hooks/use-property-photos-upload"
import { uploadPhotosApi } from "../services/properties.api"
import { PhotosUploadError } from "../services/properties.utils"

vi.mock("../services/properties.api", () => ({ uploadPhotosApi: vi.fn() }))

const upload = vi.mocked(uploadPhotosApi)

const photo = (id: string) => ({
  id,
  name: `${id}.jpg`,
  url: `blob:http://localhost/${id}`,
})
const ok = (mediaId: string) => ({ ok: true as const, mediaId })
const refused = (reason: string) => ({ ok: false as const, reason })

beforeEach(() => vi.resetAllMocks())

describe("usePropertyPhotosUpload", () => {
  test("rend les photos avec l'id de leur média, dans le même ordre, sans l'aperçu local", async () => {
    upload.mockResolvedValue([ok("media-a"), ok("media-b")])
    const { result } = renderHook(() => usePropertyPhotosUpload())

    let photos
    await act(async () => {
      photos = await result.current.upload([photo("a"), photo("b")])
    })

    expect(upload).toHaveBeenCalledWith([photo("a"), photo("b")])
    expect(photos).toEqual([
      { id: "media-a", name: "a.jpg" },
      { id: "media-b", name: "b.jpg" },
    ])
  })

  test("`isUploading` est vrai pendant l'envoi, faux avant et après", async () => {
    let finish: (
      value: Awaited<ReturnType<typeof uploadPhotosApi>>
    ) => void = () => {}
    upload.mockReturnValue(new Promise((resolve) => (finish = resolve)))
    const { result } = renderHook(() => usePropertyPhotosUpload())
    expect(result.current.isUploading).toBe(false)

    let pending!: Promise<unknown>
    act(() => {
      pending = result.current.upload([photo("a")])
    })
    expect(result.current.isUploading).toBe(true)

    await act(async () => {
      finish([ok("media-a")])
      await pending
    })
    expect(result.current.isUploading).toBe(false)
  })

  test("une photo refusée : PhotosUploadError avec le compte et les raisons distinctes ; `isUploading` retombe", async () => {
    upload.mockResolvedValue([
      ok("media-a"),
      refused("Format non accepté."),
      refused("Format non accepté."),
    ])
    const { result } = renderHook(() => usePropertyPhotosUpload())

    let error: unknown
    await act(async () => {
      error = await result.current
        .upload([photo("a"), photo("b"), photo("c")])
        .catch((e) => e)
    })

    expect(error).toBeInstanceOf(PhotosUploadError)
    const failure = error as PhotosUploadError
    expect(failure.message).toBe(PROPERTY.photosUpload.failed(2, 3))
    expect(failure.reasons).toEqual(["Format non accepté."])
    expect(failure.description).toBe(
      `${PROPERTY.photosUpload.failed(2, 3)} Format non accepté.`
    )
    expect(result.current.isUploading).toBe(false)
  })

  test("le nouvel essai n'envoie que les photos qui manquent : celles déjà parties ne sont pas renvoyées", async () => {
    upload.mockResolvedValueOnce([
      ok("media-a"),
      refused("Panne."),
      ok("media-c"),
    ])
    const { result } = renderHook(() => usePropertyPhotosUpload())
    const photos = [photo("a"), photo("b"), photo("c")]

    await act(async () => {
      await result.current.upload(photos).catch(() => undefined)
    })

    upload.mockResolvedValueOnce([ok("media-b")])
    let sent
    await act(async () => {
      sent = await result.current.upload(photos)
    })

    // Seule la photo refusée repart.
    expect(upload).toHaveBeenLastCalledWith([photo("b")])
    expect(upload).toHaveBeenCalledTimes(2)
    expect(sent).toEqual([
      { id: "media-a", name: "a.jpg" },
      { id: "media-b", name: "b.jpg" },
      { id: "media-c", name: "c.jpg" },
    ])
  })

  test("tout est déjà parti (la création a échoué ensuite) : aucun envoi, les mêmes ids", async () => {
    upload.mockResolvedValueOnce([ok("media-a")])
    const { result } = renderHook(() => usePropertyPhotosUpload())

    await act(async () => {
      await result.current.upload([photo("a")])
    })
    let again
    await act(async () => {
      again = await result.current.upload([photo("a")])
    })

    expect(upload).toHaveBeenCalledTimes(1)
    expect(again).toEqual([{ id: "media-a", name: "a.jpg" }])
  })

  test("une photo ajoutée entre deux essais est envoyée, l'ordre suit la liste du formulaire", async () => {
    upload.mockResolvedValueOnce([ok("media-a")])
    const { result } = renderHook(() => usePropertyPhotosUpload())
    await act(async () => {
      await result.current.upload([photo("a")])
    })

    upload.mockResolvedValueOnce([ok("media-z")])
    let sent
    await act(async () => {
      // `z` passe en tête : elle devient la couverture.
      sent = await result.current.upload([photo("z"), photo("a")])
    })

    expect(upload).toHaveBeenLastCalledWith([photo("z")])
    expect(sent).toEqual([
      { id: "media-z", name: "z.jpg" },
      { id: "media-a", name: "a.jpg" },
    ])
  })

  describe("photos déjà enregistrées du bien (`storedIds`)", () => {
    test("elles ne partent pas : seules les photos locales sont envoyées, l'ordre du formulaire est gardé", async () => {
      upload.mockResolvedValue([ok("media-new")])
      const { result } = renderHook(() =>
        usePropertyPhotosUpload(["stored-1", "stored-2"])
      )

      let sent
      await act(async () => {
        sent = await result.current.upload([
          photo("stored-2"),
          photo("local-1"),
          photo("stored-1"),
        ])
      })

      expect(upload).toHaveBeenCalledWith([photo("local-1")])
      expect(sent).toEqual([
        { id: "stored-2", name: "stored-2.jpg" },
        { id: "media-new", name: "local-1.jpg" },
        { id: "stored-1", name: "stored-1.jpg" },
      ])
    })

    test("que des photos du bien : aucun envoi, mais `isUploading` retombe", async () => {
      const { result } = renderHook(() => usePropertyPhotosUpload(["stored-1"]))
      await act(async () => {
        await result.current.upload([photo("stored-1")])
      })
      expect(upload).not.toHaveBeenCalled()
      expect(result.current.isUploading).toBe(false)
    })

    test("`hasLocalPhotos` : vrai dès qu'une photo n'est pas celle du bien, même déjà envoyée", async () => {
      upload.mockResolvedValue([ok("media-new")])
      const { result } = renderHook(() => usePropertyPhotosUpload(["stored-1"]))
      expect(result.current.hasLocalPhotos([photo("stored-1")])).toBe(false)
      expect(
        result.current.hasLocalPhotos([photo("stored-1"), photo("local-1")])
      ).toBe(true)

      await act(async () => {
        await result.current.upload([photo("stored-1"), photo("local-1")])
      })
      // Envoyée, mais l'enregistrement reste à faire.
      expect(
        result.current.hasLocalPhotos([photo("stored-1"), photo("local-1")])
      ).toBe(true)
    })

    test("sans `storedIds` (un ajout), toute photo est locale", () => {
      const { result } = renderHook(() => usePropertyPhotosUpload())
      expect(result.current.hasLocalPhotos([photo("a")])).toBe(true)
      expect(result.current.hasLocalPhotos([])).toBe(false)
    })
  })
})

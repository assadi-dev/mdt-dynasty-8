import { act, renderHook } from "@testing-library/react"
import type { CropperRef } from "react-advanced-cropper"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { PHOTO_CROPPER } from "@/constants/photo-cropper"

import { toCroppedName, usePhotoCropper } from "../use-photo-cropper"

let counter = 0
const createObjectURL = vi.fn(() => `blob:photo-${++counter}`)
const revokeObjectURL = vi.fn()

beforeEach(() => {
  counter = 0
  vi.stubGlobal("URL", Object.assign(URL, { createObjectURL, revokeObjectURL }))
})

afterEach(() => {
  createObjectURL.mockClear()
  revokeObjectURL.mockClear()
})

const image = (name = "portrait.png", type = "image/png", size = 1000) =>
  new File([new Uint8Array(size)], name, { type })

// Un recadrage simulé : `getCanvas` rend un canevas dont `toBlob` rend le contenu demandé.
function fakeCropper(
  blob: Blob | null = new Blob(["jpeg"], { type: "image/jpeg" })
) {
  const cropper = {
    getCanvas: vi.fn(() => ({
      toBlob: (callback: (blob: Blob | null) => void) => callback(blob),
    })),
    rotateImage: vi.fn(),
    zoomImage: vi.fn(),
    reset: vi.fn(),
  }
  return cropper as unknown as CropperRef & typeof cropper
}

describe("toCroppedName", () => {
  test("remplace l'extension par .jpg, le fichier recadré est un JPEG", () => {
    expect(toCroppedName("portrait.png")).toBe("portrait.jpg")
    expect(toCroppedName("mon.portrait.final.webp")).toBe(
      "mon.portrait.final.jpg"
    )
  })

  test("un nom sans base donne « photo.jpg »", () => {
    expect(toCroppedName(".png")).toBe("photo.jpg")
    expect(toCroppedName("")).toBe("photo.jpg")
  })
})

describe("select", () => {
  test("accepte une image : elle devient la photo à recadrer, avec une adresse blob:", () => {
    const { result } = renderHook(() => usePhotoCropper())
    const file = image()

    let accepted = false
    act(() => {
      accepted = result.current.select(file)
    })

    expect(accepted).toBe(true)
    expect(result.current.source).toEqual({ file, url: "blob:photo-1" })
    expect(result.current.error).toBeNull()
  })

  test("refuse un format non accepté et garde la photo d'avant", () => {
    const { result } = renderHook(() => usePhotoCropper())
    const first = image("a.png")
    act(() => void result.current.select(first))

    let accepted = true
    act(() => {
      accepted = result.current.select(image("b.gif", "image/gif"))
    })

    expect(accepted).toBe(false)
    expect(result.current.error).toBe(PHOTO_CROPPER.error.type)
    expect(result.current.source?.file).toBe(first)
  })

  test("refuse un fichier trop lourd en disant la limite", () => {
    const { result } = renderHook(() =>
      usePhotoCropper({ maxSize: 2 * 1024 * 1024 })
    )

    act(
      () =>
        void result.current.select(
          image("big.png", "image/png", 3 * 1024 * 1024)
        )
    )

    expect(result.current.source).toBeNull()
    expect(result.current.error).toBe("L'image dépasse 2 Mo.")
  })

  test("un choix valide efface l'erreur précédente", () => {
    const { result } = renderHook(() => usePhotoCropper())
    act(() => void result.current.select(image("b.gif", "image/gif")))
    expect(result.current.error).not.toBeNull()

    act(() => void result.current.select(image()))
    expect(result.current.error).toBeNull()
  })

  test("sans fichier (sélecteur annulé) : rien ne change", () => {
    const { result } = renderHook(() => usePhotoCropper())
    let accepted = true
    act(() => {
      accepted = result.current.select(undefined)
    })
    expect(accepted).toBe(false)
    expect(result.current.source).toBeNull()
    expect(result.current.error).toBeNull()
  })
})

describe("adresses blob:", () => {
  test("l'adresse de la photo remplacée est libérée", () => {
    const { result } = renderHook(() => usePhotoCropper())
    act(() => void result.current.select(image("a.png")))
    act(() => void result.current.select(image("b.png")))

    expect(revokeObjectURL).toHaveBeenCalledWith("blob:photo-1")
    expect(revokeObjectURL).not.toHaveBeenCalledWith("blob:photo-2")
  })

  test("`clear` retire la photo et libère son adresse", () => {
    const { result } = renderHook(() => usePhotoCropper())
    act(() => void result.current.select(image()))
    act(() => result.current.clear())

    expect(result.current.source).toBeNull()
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:photo-1")
  })

  test("à la fermeture de l'écran, l'adresse est libérée", () => {
    const { result, unmount } = renderHook(() => usePhotoCropper())
    act(() => void result.current.select(image()))
    unmount()
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:photo-1")
  })
})

describe("crop", () => {
  test("sans photo choisie : rien à recadrer", async () => {
    const { result } = renderHook(() => usePhotoCropper())
    await expect(result.current.crop()).resolves.toBeNull()
  })

  test("rend un JPEG recadré, nommé d'après le fichier d'origine, dans les bornes d'envoi", async () => {
    const { result } = renderHook(() => usePhotoCropper())
    act(() => void result.current.select(image("portrait.png")))
    const cropper = fakeCropper()
    result.current.cropperRef.current = cropper

    const cropped = await result.current.crop()

    expect(cropped).toBeInstanceOf(File)
    expect(cropped).toMatchObject({ name: "portrait.jpg", type: "image/jpeg" })
    expect(cropper.getCanvas).toHaveBeenCalledWith(
      expect.objectContaining({ maxWidth: 1200, maxHeight: 1600 })
    )
  })

  test("un recadrage qui échoue (pas de canevas) : null et un message", async () => {
    const { result } = renderHook(() => usePhotoCropper())
    act(() => void result.current.select(image()))
    result.current.cropperRef.current = null

    let cropped: File | null | undefined
    await act(async () => {
      cropped = await result.current.crop()
    })

    expect(cropped).toBeNull()
    expect(result.current.error).toBe(PHOTO_CROPPER.error.crop)
  })

  test("un canevas qui ne rend pas de contenu : null et un message", async () => {
    const { result } = renderHook(() => usePhotoCropper())
    act(() => void result.current.select(image()))
    result.current.cropperRef.current = fakeCropper(null)

    let cropped: File | null | undefined
    await act(async () => {
      cropped = await result.current.crop()
    })

    expect(cropped).toBeNull()
    expect(result.current.error).toBe(PHOTO_CROPPER.error.crop)
  })
})

describe("outils", () => {
  test("pivoter de 90°, zoomer d'un pas, dézoomer du même pas, réinitialiser", () => {
    const { result } = renderHook(() => usePhotoCropper())
    const cropper = fakeCropper()
    result.current.cropperRef.current = cropper

    result.current.rotate()
    result.current.zoomIn()
    result.current.zoomOut()
    result.current.reset()

    expect(cropper.rotateImage).toHaveBeenCalledWith(90)
    expect(cropper.zoomImage).toHaveBeenNthCalledWith(1, 1.25)
    expect(cropper.zoomImage).toHaveBeenNthCalledWith(2, 1 / 1.25)
    expect(cropper.reset).toHaveBeenCalledTimes(1)
  })

  test("sans recadrage affiché, les outils ne font rien (et ne lèvent pas)", () => {
    const { result } = renderHook(() => usePhotoCropper())
    expect(() => {
      result.current.rotate()
      result.current.zoomIn()
      result.current.zoomOut()
      result.current.reset()
    }).not.toThrow()
  })

  test("le format du cadre est 3:4 par défaut, et se règle", () => {
    expect(renderHook(() => usePhotoCropper()).result.current.aspectRatio).toBe(
      0.75
    )
    expect(
      renderHook(() => usePhotoCropper({ aspectRatio: 1 })).result.current
        .aspectRatio
    ).toBe(1)
  })
})

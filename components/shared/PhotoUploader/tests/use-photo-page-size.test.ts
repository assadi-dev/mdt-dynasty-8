import { act, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, test, vi } from "vitest"

import { PHOTOS_PER_PAGE, usePhotoPageSize } from "../hooks/use-photo-page-size"

// Un `matchMedia` que le test pilote.
function stubViewport(isSm: boolean) {
  const listeners = new Set<() => void>()
  let matches = isSm
  const queries: string[] = []
  vi.stubGlobal("matchMedia", (query: string) => {
    queries.push(query)
    return {
      get matches() {
        return matches
      },
      addEventListener: (_: string, listener: () => void) =>
        listeners.add(listener),
      removeEventListener: (_: string, listener: () => void) =>
        listeners.delete(listener),
    }
  })
  return {
    queries,
    listeners,
    resize(next: boolean) {
      matches = next
      act(() => listeners.forEach((listener) => listener()))
    },
  }
}

afterEach(() => vi.unstubAllGlobals())

describe("usePhotoPageSize", () => {
  test("par défaut : 4 sous `sm`, 6 à partir de `sm`", () => {
    stubViewport(false)
    expect(renderHook(() => usePhotoPageSize()).result.current).toBe(4)

    stubViewport(true)
    expect(renderHook(() => usePhotoPageSize()).result.current).toBe(6)
    expect(PHOTOS_PER_PAGE).toEqual({ base: 4, sm: 6 })
  })

  test("suit la fenêtre dans les deux sens", () => {
    const viewport = stubViewport(false)
    const { result } = renderHook(() => usePhotoPageSize())
    expect(result.current).toBe(4)

    viewport.resize(true)
    expect(result.current).toBe(6)

    viewport.resize(false)
    expect(result.current).toBe(4)
  })

  test("lit le seuil `sm` de Tailwind (40rem), pour changer au même pixel que les colonnes", () => {
    const viewport = stubViewport(true)
    renderHook(() => usePhotoPageSize())
    expect(viewport.queries).toContain("(min-width: 40rem)")
  })

  test("une taille par écran personnalisée", () => {
    const viewport = stubViewport(false)
    const { result } = renderHook(() => usePhotoPageSize({ base: 2, sm: 9 }))
    expect(result.current).toBe(2)

    viewport.resize(true)
    expect(result.current).toBe(9)
  })

  test("un nombre fixe ne dépend pas de l'écran", () => {
    const viewport = stubViewport(false)
    const { result } = renderHook(() => usePhotoPageSize(5))
    expect(result.current).toBe(5)

    viewport.resize(true)
    expect(result.current).toBe(5)
  })

  test("se désabonne au démontage", () => {
    const viewport = stubViewport(false)
    const { unmount } = renderHook(() => usePhotoPageSize())
    expect(viewport.listeners.size).toBe(1)

    unmount()

    expect(viewport.listeners.size).toBe(0)
  })

  test("sans `matchMedia` (jsdom, vieux navigateur), la taille du petit écran", () => {
    expect(renderHook(() => usePhotoPageSize()).result.current).toBe(4)
  })
})

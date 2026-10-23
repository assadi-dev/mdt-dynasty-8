import { act, renderHook } from "@testing-library/react"
import { createElement } from "react"
import { renderToString } from "react-dom/server"
import { afterEach, describe, expect, test, vi } from "vitest"

import { useMediaQuery } from "../use-media-query"

function stubMedia(initial: boolean) {
  const listeners = new Set<() => void>()
  let matches = initial
  const requested: string[] = []
  vi.stubGlobal("matchMedia", (query: string) => {
    requested.push(query)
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
    listeners,
    requested,
    set(next: boolean) {
      matches = next
      act(() => listeners.forEach((listener) => listener()))
    },
  }
}

afterEach(() => vi.unstubAllGlobals())

describe("useMediaQuery", () => {
  test("rend si la requête correspond", () => {
    stubMedia(true)
    expect(
      renderHook(() => useMediaQuery("(min-width: 40rem)")).result.current
    ).toBe(true)

    stubMedia(false)
    expect(
      renderHook(() => useMediaQuery("(min-width: 40rem)")).result.current
    ).toBe(false)
  })

  test("interroge la requête demandée", () => {
    const media = stubMedia(true)
    renderHook(() => useMediaQuery("(min-width: 64rem)"))
    expect(media.requested).toContain("(min-width: 64rem)")
  })

  test("suit les changements, dans les deux sens", () => {
    const media = stubMedia(false)
    const { result } = renderHook(() => useMediaQuery("(min-width: 40rem)"))
    expect(result.current).toBe(false)

    media.set(true)
    expect(result.current).toBe(true)

    media.set(false)
    expect(result.current).toBe(false)
  })

  test("se désabonne au démontage", () => {
    const media = stubMedia(false)
    const { unmount } = renderHook(() => useMediaQuery("(min-width: 40rem)"))
    expect(media.listeners.size).toBe(1)

    unmount()

    expect(media.listeners.size).toBe(0)
  })

  test("sans `matchMedia`, rend la valeur par défaut (faux, ou celle qu'on donne)", () => {
    expect(
      renderHook(() => useMediaQuery("(min-width: 40rem)")).result.current
    ).toBe(false)
    expect(
      renderHook(() => useMediaQuery("(min-width: 40rem)", true)).result.current
    ).toBe(true)
  })

  test("côté serveur, rend la valeur par défaut même si le navigateur dirait autre chose", () => {
    stubMedia(true)
    function Probe({ fallback }: { fallback?: boolean }) {
      return createElement(
        "span",
        null,
        String(useMediaQuery("(min-width: 40rem)", fallback))
      )
    }

    expect(renderToString(createElement(Probe))).toContain("false")
    expect(renderToString(createElement(Probe, { fallback: true }))).toContain(
      "true"
    )
  })
})

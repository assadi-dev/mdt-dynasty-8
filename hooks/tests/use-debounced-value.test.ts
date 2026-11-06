import { act, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { useDebouncedValue } from "../use-debounced-value"

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

function renderDebounced(
  initial: string,
  delayMs: number,
  flushWhen?: (value: string) => boolean
) {
  return renderHook(
    ({ value }) => useDebouncedValue(value, delayMs, { flushWhen }),
    { initialProps: { value: initial } }
  )
}

describe("useDebouncedValue", () => {
  test("rend la valeur de départ tout de suite", () => {
    const { result } = renderDebounced("villa", 500)
    expect(result.current).toBe("villa")
  })

  test("ne suit la valeur qu'après le délai sans changement", () => {
    const { result, rerender } = renderDebounced("", 500)

    rerender({ value: "p" })
    act(() => vi.advanceTimersByTime(300))
    rerender({ value: "pe" })
    act(() => vi.advanceTimersByTime(499))
    expect(result.current).toBe("")

    act(() => vi.advanceTimersByTime(1))
    expect(result.current).toBe("pe")
  })

  test("sans `flushWhen`, une valeur vide attend aussi", () => {
    const { result, rerender } = renderDebounced("villa", 300)
    rerender({ value: "" })
    expect(result.current).toBe("villa")
    act(() => vi.advanceTimersByTime(300))
    expect(result.current).toBe("")
  })

  test("`flushWhen` : la valeur visée est reprise sans attendre, et la suivante repart du délai", () => {
    const isEmpty = (value: string) => value === ""
    const { result, rerender } = renderDebounced("villa", 500, isEmpty)

    rerender({ value: "" })
    expect(result.current).toBe("")

    // Une frappe juste après : pas de retour à l'ancienne valeur pendant l'attente.
    rerender({ value: "b" })
    expect(result.current).toBe("")
    act(() => vi.advanceTimersByTime(500))
    expect(result.current).toBe("b")
  })
})

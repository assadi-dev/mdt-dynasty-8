import { renderHook } from "@testing-library/react"
import { describe, expect, test } from "vitest"

import { useEnterStagger } from "../hooks/use-enter-stagger"

function render(initial: string[]) {
  return renderHook(({ ids }) => useEnterStagger(ids, 0.1), {
    initialProps: { ids: initial },
  })
}

const entries = (map: Map<string, number>) =>
  [...map].map(([id, delay]) => [id, Math.round(delay * 100) / 100])

describe("useEnterStagger", () => {
  test("au premier rendu, toutes les vignettes sont neuves : la première tout de suite, puis une de plus tous les 0,1 s", () => {
    const { result } = render(["a", "b", "c"])
    expect(entries(result.current)).toEqual([
      ["a", 0],
      ["b", 0.1],
      ["c", 0.2],
    ])
  })

  test("un lot ajouté s'échelonne depuis zéro : les photos déjà là n'ont pas de retard, donc pas d'entrée", () => {
    const { result, rerender } = render(["a", "b"])

    rerender({ ids: ["a", "b", "c", "d", "e"] })

    expect(entries(result.current)).toEqual([
      ["c", 0],
      ["d", 0.1],
      ["e", 0.2],
    ])
    expect(result.current.has("a")).toBe(false)
  })

  test("un changement d'ordre ne rejoue aucune entrée", () => {
    const { result, rerender } = render(["a", "b", "c"])

    rerender({ ids: ["c", "b", "a"] })

    expect(result.current.size).toBe(0)
  })

  test("un retrait ne rejoue pas les entrées, sauf la photo qui entre dans la page", () => {
    const { result, rerender } = render(["a", "b", "c"])

    rerender({ ids: ["a", "c"] })
    expect(result.current.size).toBe(0)

    rerender({ ids: ["a", "c", "d"] })
    expect(entries(result.current)).toEqual([["d", 0]])
  })

  test("une autre page : toutes ses vignettes arrivent, échelonnées", () => {
    const { result, rerender } = render(["a", "b", "c"])

    rerender({ ids: ["d", "e"] })

    expect(entries(result.current)).toEqual([
      ["d", 0],
      ["e", 0.1],
    ])
  })

  test("les retards restent les mêmes tant que la liste ne change pas", () => {
    const { result, rerender } = render(["a", "b"])
    const first = entries(result.current)

    rerender({ ids: ["a", "b"] })

    expect(entries(result.current)).toEqual(first)
  })
})

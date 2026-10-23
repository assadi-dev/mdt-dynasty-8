import { act, renderHook } from "@testing-library/react"
import { describe, expect, test } from "vitest"

import { useSelection } from "../use-selection"

const items = [{ id: "a" }, { id: "b" }, { id: "c" }]

describe("useSelection", () => {
  test("coche et décoche un élément", () => {
    const { result } = renderHook(() => useSelection(items))
    expect(result.current.selected).toEqual([])

    act(() => result.current.toggle("b"))
    expect(result.current.selected).toEqual([{ id: "b" }])
    expect(result.current.isSelected("b")).toBe(true)
    expect(result.current.isSelected("a")).toBe(false)

    act(() => result.current.toggle("b"))
    expect(result.current.selected).toEqual([])
  })

  test("garde l'ordre de la liste, pas celui des clics", () => {
    const { result } = renderHook(() => useSelection(items))
    act(() => {
      result.current.toggle("c")
      result.current.toggle("a")
    })
    expect(result.current.selected.map(({ id }) => id)).toEqual(["a", "c"])
  })

  test("clear vide la sélection", () => {
    const { result } = renderHook(() => useSelection(items))
    act(() => result.current.toggle("a"))
    act(() => result.current.clear())
    expect(result.current.selected).toEqual([])
  })

  test("selectAll coche toute la liste affichée ; allSelected le dit", () => {
    const { result } = renderHook(() => useSelection(items))
    expect(result.current.allSelected).toBe(false)

    act(() => result.current.toggle("a"))
    expect(result.current.allSelected).toBe(false)

    act(() => result.current.selectAll())
    expect(result.current.selected.map(({ id }) => id)).toEqual(["a", "b", "c"])
    expect(result.current.allSelected).toBe(true)

    // Décocher un élément : plus « tout ».
    act(() => result.current.toggle("b"))
    expect(result.current.allSelected).toBe(false)

    act(() => result.current.clear())
    expect(result.current.allSelected).toBe(false)
  })

  test("une liste vide n'est jamais « tout sélectionné »", () => {
    const { result } = renderHook(() => useSelection<{ id: string }>([]))
    expect(result.current.allSelected).toBe(false)
    act(() => result.current.selectAll())
    expect(result.current.selected).toEqual([])
    expect(result.current.allSelected).toBe(false)
  })

  test("selectAll ne garde que la liste affichée : les ids d'une autre page disparaissent", () => {
    const { result, rerender } = renderHook(({ list }) => useSelection(list), {
      initialProps: { list: items },
    })
    act(() => result.current.toggle("b"))

    rerender({ list: [{ id: "x" }, { id: "y" }] })
    act(() => result.current.selectAll())
    expect(result.current.selected.map(({ id }) => id)).toEqual(["x", "y"])

    // Revenir à la première page : « b » a été remplacé, il n'est plus coché.
    rerender({ list: items })
    expect(result.current.selected).toEqual([])
  })

  test("ne renvoie que des éléments de la liste affichée : un id d'une autre page est ignoré", () => {
    const { result, rerender } = renderHook(({ list }) => useSelection(list), {
      initialProps: { list: items },
    })
    act(() => result.current.toggle("b"))

    rerender({ list: [{ id: "x" }, { id: "y" }] })
    expect(result.current.selected).toEqual([])
  })
})

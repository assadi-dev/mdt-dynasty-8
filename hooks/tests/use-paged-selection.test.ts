import { act, renderHook } from "@testing-library/react"
import { describe, expect, test } from "vitest"

import { usePagedSelection } from "../use-paged-selection"

const a = { id: "a" }
const b = { id: "b" }
const c = { id: "c" }
const FIRST = [a, b]
const SECOND = [c]

const renderSelection = () =>
  renderHook(
    ({ items, scope }: { items: { id: string }[]; scope: string }) =>
      usePagedSelection(items, scope),
    { initialProps: { items: FIRST, scope: "" } }
  )

describe("usePagedSelection", () => {
  test("coche et décoche un élément", () => {
    const { result } = renderSelection()

    act(() => result.current.toggle("b"))
    expect(result.current.selected).toEqual([b])
    expect(result.current.isSelected("b")).toBe(true)

    act(() => result.current.toggle("b"))
    expect(result.current.selected).toEqual([])
  })

  test("garde la sélection d'une page à l'autre", () => {
    const { result, rerender } = renderSelection()
    act(() => result.current.toggle("b"))

    rerender({ items: SECOND, scope: "" })
    expect(result.current.selected).toEqual([b])
    expect(result.current.allSelected).toBe(false)

    act(() => result.current.toggle("c"))
    expect(result.current.selected).toEqual([b, c])

    rerender({ items: FIRST, scope: "" })
    expect(result.current.selected).toEqual([b, c])
    expect(result.current.isSelected("b")).toBe(true)
  })

  test("`selectPage` et `unselectPage` ne touchent que la page affichée", () => {
    const { result, rerender } = renderSelection()
    act(() => result.current.selectPage())
    expect(result.current.allSelected).toBe(true)

    rerender({ items: SECOND, scope: "" })
    act(() => result.current.selectPage())
    expect(result.current.selected).toEqual([a, b, c])

    act(() => result.current.unselectPage())
    expect(result.current.selected).toEqual([a, b])
    expect(result.current.allSelected).toBe(false)
  })

  test("`clear` vide toutes les pages", () => {
    const { result, rerender } = renderSelection()
    act(() => result.current.selectPage())
    rerender({ items: SECOND, scope: "" })

    act(() => result.current.clear())
    expect(result.current.selected).toEqual([])
  })

  test("une autre recherche ou un autre filtre l'efface, et revenir ne la rend pas", () => {
    const { result, rerender } = renderSelection()
    act(() => result.current.toggle("a"))

    rerender({ items: SECOND, scope: "drake" })
    expect(result.current.selected).toEqual([])

    rerender({ items: FIRST, scope: "" })
    expect(result.current.selected).toEqual([])
    expect(result.current.isSelected("a")).toBe(false)
  })

  test("une liste vide n'est jamais « tout sélectionné »", () => {
    const { result, rerender } = renderSelection()
    rerender({ items: [], scope: "" })
    act(() => result.current.selectPage())
    expect(result.current.allSelected).toBe(false)
    expect(result.current.selected).toEqual([])
  })
})

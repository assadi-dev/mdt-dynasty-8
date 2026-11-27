import { renderHook } from "@testing-library/react"
import { describe, expect, test } from "vitest"

import { useSelectedRows } from "../use-selected-rows"

type Item = { id: string; name: string }

const weston = { id: "a", name: "Weston" }
const crown = { id: "c", name: "Crown" }

describe("useSelectedRows", () => {
  const renderRows = () =>
    renderHook(
      ({ ids, rows }: { ids: string[]; rows: Item[] }) =>
        useSelectedRows(ids, rows),
      { initialProps: { ids: ["a"], rows: [weston] } }
    )

  test("la copie sert tant que la ligne est ailleurs, puis la ligne à jour la remplace", () => {
    const { result, rerender } = renderRows()
    expect(result.current).toEqual([weston])

    rerender({ ids: ["a"], rows: [crown] })
    expect(result.current).toEqual([weston])

    const renamed = { id: "a", name: "Weston-Crown" }
    rerender({ ids: ["a"], rows: [renamed] })
    expect(result.current).toEqual([renamed])

    rerender({ ids: ["a"], rows: [crown] })
    expect(result.current).toEqual([renamed])
  })

  test("une ligne décochée est oubliée", () => {
    const { result, rerender } = renderRows()
    rerender({ ids: [], rows: [crown] })
    rerender({ ids: ["a"], rows: [crown] })
    expect(result.current).toEqual([])
  })
})

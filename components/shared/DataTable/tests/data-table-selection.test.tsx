import {
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react"
import { parseAsString } from "nuqs"
import { NuqsTestingAdapter } from "nuqs/adapters/testing"
import { describe, expect, test } from "vitest"

import { LIST } from "@/constants/list"

import { DataTable } from "../data-table"
import { createDataTableColumnHelper } from "../data-table-features"
import { useDataTable } from "../hooks/use-data-table"
import { useSelectedRows } from "../hooks/use-selected-rows"

type Item = { id: string; name: string }

const weston = { id: "a", name: "Weston" }
const hunter = { id: "b", name: "Hunter" }
const crown = { id: "c", name: "Crown" }

const PAGES: Record<number, Item[]> = { 1: [weston, hunter], 2: [crown] }
const NO_ITEMS: Item[] = []

const helper = createDataTableColumnHelper<Item>()
const COLUMNS = helper.columns([
  helper.accessor("name", { header: "Nom", meta: { label: "Nom" } }),
])

const OPTIONS = {
  sortFields: ["name"] as const,
  defaultSort: { orderBy: "name", orderDirection: "asc" },
  pageSizes: [10, 20] as const,
  defaultPageSize: 10,
  filters: { city: parseAsString },
} as const

const getName = (item: Item) => item.name

// Un tableau dont la page 2 porte d'autres lignes que la page 1, comme une liste paginée par l'API.
function Harness() {
  const table = useDataTable(OPTIONS)
  const rows = PAGES[table.query.page] ?? NO_ITEMS
  const { selected, offPageCount } = useSelectedRows(table.selectedIds, rows)
  return (
    <>
      <output aria-label="Lignes cochées">
        {selected.map(getName).join(", ")}
      </output>
      <output aria-label="Hors de la page">{offPageCount}</output>
      <button onClick={() => table.setFilters({ city: "Paleto" })}>
        Filtrer
      </button>
      <button onClick={table.resetFilters}>Tout effacer</button>
      <button onClick={() => table.deselect("a")}>Retirer Weston</button>
      <button onClick={table.clearSelection}>Vider</button>
      <DataTable
        label="Liste"
        columns={COLUMNS}
        data={rows}
        controls={table.controls}
        total={3}
        pageCount={2}
        search={{ label: "Rechercher", placeholder: "Nom…" }}
        selectable
        getRowLabel={getName}
      />
    </>
  )
}

const renderTable = (searchParams = "") =>
  render(
    <NuqsTestingAdapter hasMemory searchParams={searchParams}>
      <Harness />
    </NuqsTestingAdapter>
  )

const box = (name: string) =>
  screen.getByRole("checkbox", { name: `${LIST.table.selectRow} ${name}` })
const pageBox = () =>
  screen.getByRole("checkbox", { name: LIST.table.selectPage })
const checked = () => screen.getByLabelText("Lignes cochées").textContent
const offPage = () => screen.getByLabelText("Hors de la page").textContent
const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }))

async function goTo(button: string, row: string) {
  click(button)
  await waitFor(() => box(row))
}
const nextPage = () => goTo(LIST.pagination.next, "Crown")
const previousPage = () => goTo(LIST.pagination.previous, "Weston")

describe("sélection d'un tableau sur plusieurs pages", () => {
  test("les lignes restent cochées d'une page à l'autre", async () => {
    renderTable()
    fireEvent.click(box("Weston"))

    await nextPage()
    expect(checked()).toBe("Weston")
    expect(offPage()).toBe("1")
    expect(box("Crown")).not.toBeChecked()

    fireEvent.click(box("Crown"))
    expect(checked()).toBe("Weston, Crown")
    expect(offPage()).toBe("1")

    await previousPage()
    expect(box("Weston")).toBeChecked()
    expect(box("Hunter")).not.toBeChecked()
    expect(checked()).toBe("Weston, Crown")
  })

  test("« tout cocher » ne touche que la page affichée", async () => {
    renderTable()
    fireEvent.click(pageBox())
    await nextPage()
    expect(pageBox()).not.toBeChecked()

    fireEvent.click(pageBox())
    expect(checked()).toBe("Weston, Hunter, Crown")

    fireEvent.click(pageBox())
    expect(checked()).toBe("Weston, Hunter")
  })

  test("un autre tri garde la sélection", async () => {
    renderTable()
    fireEvent.click(box("Hunter"))
    fireEvent.click(screen.getByRole("button", { name: /Nom/ }))
    await waitFor(() => expect(box("Hunter")).toBeChecked())
    expect(checked()).toBe("Hunter")
  })

  test("une recherche la vide, et l'effacer ne la fait pas revenir", async () => {
    renderTable()
    fireEvent.click(box("Weston"))
    const search = screen.getByRole("searchbox", { name: "Rechercher" })

    fireEvent.change(search, { target: { value: "wes" } })
    await waitFor(() => expect(checked()).toBe(""))

    fireEvent.change(search, { target: { value: "" } })
    await waitFor(() => expect(search).toHaveValue(""))
    expect(checked()).toBe("")
    expect(box("Weston")).not.toBeChecked()
  })

  test("un filtre la vide, et l'effacer ne la fait pas revenir", async () => {
    renderTable()
    fireEvent.click(box("Weston"))

    click("Filtrer")
    await waitFor(() => expect(checked()).toBe(""))

    click("Tout effacer")
    await waitFor(() => expect(box("Weston")).not.toBeChecked())
    expect(checked()).toBe("")
  })

  test("`deselect` retire une ligne, même d'une autre page", async () => {
    renderTable()
    fireEvent.click(pageBox())
    await nextPage()

    click("Retirer Weston")
    expect(checked()).toBe("Hunter")
    expect(offPage()).toBe("1")
  })

  test("`clearSelection` vide toutes les pages", async () => {
    renderTable()
    fireEvent.click(box("Weston"))
    await nextPage()
    fireEvent.click(box("Crown"))

    click("Vider")
    expect(checked()).toBe("")
    await previousPage()
    expect(box("Weston")).not.toBeChecked()
  })
})

describe("useSelectedRows", () => {
  const renderRows = () =>
    renderHook(
      ({ ids, rows }: { ids: string[]; rows: Item[] }) =>
        useSelectedRows(ids, rows),
      { initialProps: { ids: ["a"], rows: [weston] } }
    )

  test("la copie sert tant que la ligne est ailleurs, puis la ligne à jour la remplace", () => {
    const { result, rerender } = renderRows()
    expect(result.current).toEqual({ selected: [weston], offPageCount: 0 })

    rerender({ ids: ["a"], rows: [crown] })
    expect(result.current).toEqual({ selected: [weston], offPageCount: 1 })

    const renamed = { id: "a", name: "Weston-Crown" }
    rerender({ ids: ["a"], rows: [renamed] })
    expect(result.current).toEqual({ selected: [renamed], offPageCount: 0 })

    rerender({ ids: ["a"], rows: [crown] })
    expect(result.current.selected).toEqual([renamed])
  })

  test("une ligne décochée est oubliée", () => {
    const { result, rerender } = renderRows()
    rerender({ ids: [], rows: [crown] })
    rerender({ ids: ["a"], rows: [crown] })
    expect(result.current).toEqual({ selected: [], offPageCount: 0 })
  })
})

import { fireEvent, render, screen } from "@testing-library/react"
import { useState } from "react"
import { describe, expect, test, vi } from "vitest"

import { LIST } from "@/constants/list"

import { DataTableMultiSelectFilter } from "../data-table-multi-select-filter"

const OPTIONS = [
  { value: "admin", label: "Admin" },
  { value: "patron", label: "Patron" },
  { value: "agent", label: "Agent" },
]

function Harness({
  initial = [],
  onChange,
}: {
  initial?: string[]
  onChange?: (value: string[]) => void
}) {
  const [value, setValue] = useState(initial)
  return (
    <DataTableMultiSelectFilter
      label="Filtrer par grade"
      allLabel="Tous les grades"
      searchPlaceholder="Rechercher un grade…"
      emptyText="Aucun grade trouvé."
      options={OPTIONS}
      value={value}
      onValueChange={(next) => {
        setValue(next)
        onChange?.(next)
      }}
    />
  )
}

const trigger = () =>
  screen.getByRole("combobox", { name: "Filtrer par grade" })

describe("DataTableMultiSelectFilter", () => {
  test("sans choix : le libellé « tous »", () => {
    render(<Harness />)
    expect(trigger()).toHaveTextContent("Tous les grades")
  })

  test("coche plusieurs choix ; le bouton montre le premier, « +n » et le nombre", () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    fireEvent.click(trigger())
    fireEvent.click(screen.getByRole("option", { name: "Patron" }))
    expect(onChange).toHaveBeenLastCalledWith(["patron"])
    // La fenêtre reste ouverte : on coche un deuxième grade.
    fireEvent.click(screen.getByRole("option", { name: "Agent" }))
    expect(onChange).toHaveBeenLastCalledWith(["patron", "agent"])
    expect(trigger()).toHaveTextContent("Patron +1")
    expect(trigger()).toHaveTextContent("2")
  })

  test("décocher un choix le retire", () => {
    const onChange = vi.fn()
    render(<Harness initial={["patron", "agent"]} onChange={onChange} />)
    fireEvent.click(trigger())
    fireEvent.click(screen.getByRole("option", { name: "Patron" }))
    expect(onChange).toHaveBeenLastCalledWith(["agent"])
  })

  test("« Effacer » vide le choix", () => {
    const onChange = vi.fn()
    render(<Harness initial={["admin"]} onChange={onChange} />)
    fireEvent.click(trigger())
    fireEvent.click(
      screen.getByRole("button", { name: LIST.table.clearFilter })
    )
    expect(onChange).toHaveBeenLastCalledWith([])
    expect(trigger()).toHaveTextContent("Tous les grades")
  })

  test("la recherche filtre les choix", () => {
    render(<Harness />)
    fireEvent.click(trigger())
    fireEvent.change(
      screen.getByRole("combobox", { name: "Rechercher un grade…" }),
      { target: { value: "pat" } }
    )
    expect(screen.getByRole("option", { name: "Patron" })).toBeInTheDocument()
    expect(
      screen.queryByRole("option", { name: "Agent" })
    ).not.toBeInTheDocument()
  })

  test("une valeur qui n'est plus un choix n'est pas affichée", () => {
    render(<Harness initial={["supprime"]} />)
    expect(trigger()).toHaveTextContent("Tous les grades")
  })
})

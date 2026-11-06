import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { describe, expect, test, vi } from "vitest"

import { DecoratorsSearchPanel } from "../components/form/decorators-search-panel"

function renderPanel(search = "") {
  const onSearchChange = vi.fn()
  const onSortChange = vi.fn()
  render(
    <DecoratorsSearchPanel
      search={search}
      sort="alphabetical"
      onSearchChange={onSearchChange}
      onSortChange={onSortChange}
    />
  )
  return { onSearchChange, onSortChange }
}

// Les listes de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

describe("DecoratorsSearchPanel", () => {
  test("un formulaire de recherche nommé : un champ de recherche, une liste de tri, aucun bouton", () => {
    renderPanel("perez")

    const panel = screen.getByRole("search", {
      name: "Rechercher et trier les décorateurs",
    })
    expect(panel.tagName).toBe("FORM")
    const field = screen.getByRole("searchbox", {
      name: "Rechercher un décorateur",
    })
    expect(field).toHaveValue("perez")
    expect(field).toHaveAttribute("placeholder", "Rechercher un décorateur…")
    expect(
      screen.getByRole("combobox", { name: "Trier les décorateurs" })
    ).toHaveTextContent("Ordre alphabétique")
    expect(screen.queryByRole("button", { name: /valider/i })).toBeNull()
    expect(screen.getAllByRole("combobox")).toHaveLength(1)
  })

  test("rend chaque frappe telle quelle : c'est la liste qui temporise", () => {
    const { onSearchChange } = renderPanel()
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "s" } })
    expect(onSearchChange).toHaveBeenLastCalledWith("s")
  })

  test("propose les quatre tris, dans l'ordre, et rend le choix", async () => {
    const { onSortChange } = renderPanel()
    click(screen.getByRole("combobox", { name: "Trier les décorateurs" }))

    const options = await screen.findAllByRole("option")
    expect(options.map((option) => option.textContent)).toEqual([
      "Ordre alphabétique",
      "Ordre alphabétique inversé",
      "Plus récents",
      "Plus anciens",
    ])
    click(screen.getByRole("option", { name: "Plus anciens" }))
    await waitFor(() => expect(onSortChange).toHaveBeenCalledWith("oldest"))
  })
})

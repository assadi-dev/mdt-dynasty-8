import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, test, vi } from "vitest"

import { FilterMultiSelect } from "../filter-multi-select"

const ITEMS = [
  { value: "none", label: "Sans secteur" },
  { value: "z1", label: "Nord" },
  { value: "z2", label: "Sud" },
]

// Le Select de Base UI réagit au pointeur, pas au seul `click`.
function press(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

function renderSelect(
  props: Partial<React.ComponentProps<typeof FilterMultiSelect>> = {}
) {
  const onValueChange = vi.fn()
  render(
    <FilterMultiSelect
      label="Secteur"
      allLabel="Tous les secteurs"
      items={ITEMS}
      value={[]}
      onValueChange={onValueChange}
      {...props}
    />
  )
  return {
    onValueChange,
    trigger: screen.getByRole("combobox", { name: "Secteur" }),
  }
}

describe("FilterMultiSelect", () => {
  test("sans choix : « Tous… » ; un choix : son libellé ; plusieurs : le premier et « +n »", () => {
    const { trigger } = renderSelect()
    expect(trigger).toHaveTextContent("Tous les secteurs")
    cleanupAndRender({ value: ["z2"] }, "Sud")
    cleanupAndRender({ value: ["z2", "z1", "none"] }, "Sud +2")
  })

  test("une valeur qui n'est plus un choix (secteur supprimé) n'est pas affichée", () => {
    const { trigger } = renderSelect({ value: ["supprime"] })
    expect(trigger).toHaveTextContent("Tous les secteurs")
  })

  test("le menu liste les choix, sans « Tous… » ; cocher en ajoute un à la fin, sans fermer le menu", () => {
    const { trigger, onValueChange } = renderSelect({ value: ["z1"] })
    press(trigger)
    expect(
      screen.getAllByRole("option").map((option) => option.textContent)
    ).toEqual(["Sans secteur", "Nord", "Sud"])
    press(screen.getByRole("option", { name: "Sud" }))
    expect(onValueChange).toHaveBeenLastCalledWith(["z1", "z2"])
    expect(screen.getByRole("listbox")).toBeInTheDocument()
  })

  test("décocher un choix le retire sans toucher aux autres", () => {
    const { trigger, onValueChange } = renderSelect({ value: ["z1", "z2"] })
    press(trigger)
    press(screen.getByRole("option", { name: "Nord" }))
    expect(onValueChange).toHaveBeenLastCalledWith(["z2"])
  })

  test("`disabled` : le menu ne s'ouvre pas", () => {
    const { trigger } = renderSelect({ disabled: true })
    expect(trigger).toBeDisabled()
    press(trigger)
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  })
})

// Un nouveau rendu pour vérifier le texte du bouton avec une autre valeur.
function cleanupAndRender(
  props: Partial<React.ComponentProps<typeof FilterMultiSelect>>,
  text: string
) {
  cleanup()
  const { trigger } = renderSelect(props)
  expect(trigger).toHaveTextContent(text)
}

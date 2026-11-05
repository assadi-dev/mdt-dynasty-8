import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { SunIcon } from "lucide-react"
import { expect, test, vi } from "vitest"

import { MenuSelect } from "../menu-select"

const ITEMS = [
  { value: "all", label: "Tous" },
  { value: "alive", label: "Actif" },
  { value: "dead", label: "Décédé" },
]

// Les listes de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

function setup(
  props: Partial<Parameters<typeof MenuSelect>[0]> = {},
  value = "all"
) {
  const onValueChange = vi.fn()
  render(
    <MenuSelect
      label="Filtrer par état"
      icon={SunIcon}
      items={ITEMS}
      value={value}
      onValueChange={onValueChange}
      {...props}
    />
  )
  return { onValueChange }
}

test("un menu nommé qui affiche le choix courant", () => {
  setup({}, "dead")

  expect(
    screen.getByRole("combobox", { name: "Filtrer par état" })
  ).toHaveTextContent("Décédé")
})

test("la liste propose tous les choix, le choix est transmis", async () => {
  const { onValueChange } = setup()

  click(screen.getByRole("combobox", { name: "Filtrer par état" }))
  expect(
    (await screen.findAllByRole("option")).map((option) => option.textContent)
  ).toEqual(["Tous", "Actif", "Décédé"])
  click(screen.getByRole("option", { name: "Actif" }))

  await waitFor(() => expect(onValueChange).toHaveBeenCalledWith("alive"))
})

test("l'icône est facultative : sans elle, le menu n'a que sa valeur", () => {
  const { container } = render(
    <MenuSelect
      label="Filtrer par état"
      items={ITEMS}
      value="alive"
      onValueChange={() => {}}
    />
  )

  const trigger = screen.getByRole("combobox", { name: "Filtrer par état" })
  expect(trigger).toHaveTextContent("Actif")
  // Le seul dessin du menu est son chevron.
  expect(container.querySelectorAll("svg")).toHaveLength(1)
})

test("`renderValue` remplace le texte du menu fermé", () => {
  setup({ renderValue: () => "Date de création" })

  expect(
    screen.getByRole("combobox", { name: "Filtrer par état" })
  ).toHaveTextContent("Date de création")
})

test("`className` règle le menu (largeur sur mobile)", () => {
  setup({ className: "w-full sm:w-auto" })

  expect(
    screen.getByRole("combobox", { name: "Filtrer par état" })
  ).toHaveClass("w-full", "sm:w-auto")
})

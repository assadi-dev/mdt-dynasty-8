import { fireEvent, render, screen } from "@testing-library/react"
import { expect, test, vi } from "vitest"

import { SearchField } from "../search-field"

test("un champ de recherche nommé, avec son indice et sa valeur", () => {
  render(
    <SearchField
      value="drake"
      onChange={() => {}}
      label="Rechercher un client"
      placeholder="Rechercher un client..."
    />
  )

  const field = screen.getByRole("searchbox", { name: "Rechercher un client" })
  expect(field).toHaveValue("drake")
  expect(field).toHaveAttribute("placeholder", "Rechercher un client...")
})

test("la saisie est transmise en texte", () => {
  const onChange = vi.fn()
  render(
    <SearchField
      value=""
      onChange={onChange}
      label="Rechercher"
      placeholder="…"
    />
  )

  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "gates" },
  })

  expect(onChange).toHaveBeenCalledWith("gates")
})

test("la largeur se règle par className, pleine largeur sinon", () => {
  const { container, rerender } = render(
    <SearchField value="" onChange={() => {}} label="a" placeholder="a" />
  )
  expect(container.firstElementChild).toHaveClass("w-full")

  rerender(
    <SearchField
      value=""
      onChange={() => {}}
      label="a"
      placeholder="a"
      className="sm:w-[380px]"
    />
  )
  expect(container.firstElementChild).toHaveClass("sm:w-[380px]")
})

test("`inputClassName` règle le champ lui-même (hauteur, rayon), sans toucher à son conteneur", () => {
  render(
    <SearchField
      value=""
      onChange={() => {}}
      label="Rechercher"
      placeholder="…"
      inputClassName="h-11 rounded-md"
    />
  )

  const field = screen.getByRole("searchbox", { name: "Rechercher" })
  expect(field).toHaveClass("h-11", "rounded-md")
  // Les classes de base qui ne sont pas en conflit restent.
  expect(field).toHaveClass("bg-lux-surface-1")
  expect(field).not.toHaveClass("h-[38px]")
})

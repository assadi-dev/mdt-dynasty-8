import { fireEvent, render, screen, within } from "@testing-library/react"
import { describe, expect, test, vi } from "vitest"

import { PropertyStepper } from "../components/form/property-stepper"

function setup(current: number, reached = current) {
  const onSelect = vi.fn()
  render(
    <PropertyStepper current={current} reached={reached} onSelect={onSelect} />
  )
  return { onSelect }
}

const step = (name: string) => screen.getByRole("button", { name })

describe("PropertyStepper", () => {
  test("quatre étapes nommées dans une navigation", () => {
    setup(0)

    const nav = screen.getByRole("navigation", {
      name: "Étapes de l'éditeur de bien",
    })
    expect(
      within(nav)
        .getAllByRole("button")
        .map((button) => button.textContent)
    ).toEqual([
      "1Le bien",
      "2Adresse et localisation",
      "3Commercialisation",
      "4Photos",
    ])
  })

  test("l'étape courante est marquée, les autres non", () => {
    setup(1)

    expect(step("2Adresse et localisation")).toHaveAttribute(
      "aria-current",
      "step"
    )
    expect(step("3Commercialisation")).not.toHaveAttribute("aria-current")
  })

  test("une étape faite montre une coche à la place de son numéro", () => {
    setup(2)

    const done = step("Le bien")
    expect(done.querySelector("svg")).not.toBeNull()
    expect(done).not.toHaveTextContent("1")
    // L'étape courante et celles à venir gardent leur numéro.
    expect(step("3Commercialisation")).toHaveTextContent("3")
    expect(step("4Photos")).toHaveTextContent("4")
  })

  test("seules les étapes déjà atteintes sont cliquables, hors l'étape courante", () => {
    // Revenu à l'étape 2 après avoir atteint la 3.
    setup(1, 2)

    expect(step("Le bien")).toBeEnabled()
    expect(step("3Commercialisation")).toBeEnabled()
    expect(step("2Adresse et localisation")).toBeDisabled()
    expect(step("4Photos")).toBeDisabled()
  })

  test("cliquer une pastille atteinte transmet son index", () => {
    const { onSelect } = setup(2)

    fireEvent.click(step("Le bien"))
    fireEvent.click(step("Adresse et localisation"))

    expect(onSelect).toHaveBeenNthCalledWith(1, 0)
    expect(onSelect).toHaveBeenNthCalledWith(2, 1)
  })

  test("une étape pas encore atteinte ne se choisit pas", () => {
    const { onSelect } = setup(0)

    fireEvent.click(step("4Photos"))

    expect(onSelect).not.toHaveBeenCalled()
  })

  test("la première étape est courante, aucune n'est faite", () => {
    setup(0)

    expect(step("1Le bien")).toHaveAttribute("aria-current", "step")
    expect(
      screen.getAllByRole("button").some((b) => b.querySelector("svg"))
    ).toBe(false)
  })

  test("sous `md`, les noms des étapes sont masqués à l'écran mais restent lus", () => {
    setup(1)

    for (const label of [
      "Le bien",
      "Adresse et localisation",
      "Commercialisation",
      "Photos",
    ]) {
      expect(screen.getByText(label)).toHaveClass("sr-only", "md:not-sr-only")
    }
  })
})

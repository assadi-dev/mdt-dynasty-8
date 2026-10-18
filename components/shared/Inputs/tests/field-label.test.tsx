import { render, screen } from "@testing-library/react"
import { describe, expect, test } from "vitest"

import { FieldLabel } from "../field-label"

describe("FieldLabel", () => {
  test("avec `htmlFor`, un `<label>` relié au champ", () => {
    render(
      <>
        <FieldLabel htmlFor="nom">Nom du bien</FieldLabel>
        <input id="nom" />
      </>
    )

    expect(screen.getByLabelText("Nom du bien")).toBe(
      document.getElementById("nom")
    )
    expect(screen.getByText("Nom du bien").tagName).toBe("LABEL")
  })

  test("sans `htmlFor`, un simple texte (le libellé d'un groupe), avec son `id`", () => {
    render(<FieldLabel id="groupe">Coffre de stockage</FieldLabel>)

    const label = screen.getByText("Coffre de stockage")
    expect(label.tagName).toBe("SPAN")
    expect(label).toHaveAttribute("id", "groupe")
  })

  test("un champ obligatoire porte un astérisque décoratif, caché des lecteurs d'écran", () => {
    render(
      <>
        <FieldLabel htmlFor="nom" required requiredClassName="classe-etoile">
          Nom du bien
        </FieldLabel>
        <input id="nom" />
      </>
    )

    const star = screen.getByText("*")
    expect(star).toHaveAttribute("aria-hidden", "true")
    expect(star).toHaveClass("classe-etoile")
    // Le nom accessible du champ ne contient pas l'astérisque (un nœud `aria-hidden` n'en fait pas
    // partie).
    expect(screen.getByRole("textbox", { name: "Nom du bien" })).toBeDefined()
  })

  test("sans `required`, pas d'astérisque", () => {
    render(<FieldLabel htmlFor="nom">Nom du bien</FieldLabel>)

    expect(screen.queryByText("*")).not.toBeInTheDocument()
  })

  test("un complément se place à droite du libellé", () => {
    render(
      <FieldLabel htmlFor="accroche" addon={<span>39 / 50</span>}>
        Accroche
      </FieldLabel>
    )

    const addon = screen.getByText("39 / 50")
    const label = screen.getByText("Accroche")
    expect(label.parentElement).toBe(addon.parentElement)
    expect(label.compareDocumentPosition(addon)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    )
  })

  test("`className` règle le libellé", () => {
    render(
      <FieldLabel htmlFor="nom" className="classe-libelle">
        Nom
      </FieldLabel>
    )

    expect(screen.getByText("Nom")).toHaveClass("classe-libelle")
  })
})

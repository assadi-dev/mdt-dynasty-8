import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, test, vi } from "vitest"

import { FormStepper } from "../form-stepper"

const NAMES = ["Identité", "Profil", "Photo"] as const

function renderStepper(current: number, reached?: number) {
  const onSelect = vi.fn()
  render(
    <FormStepper
      label="Étapes"
      names={NAMES}
      current={current}
      reached={reached}
      onSelect={onSelect}
    />
  )
  return onSelect
}

const bullet = (name: string) => screen.getByRole("button", { name })

describe("FormStepper", () => {
  test("une pastille par étape, nommée pour un lecteur d'écran, l'étape courante marquée", () => {
    renderStepper(1)
    expect(
      screen.getByRole("navigation", { name: "Étapes" })
    ).toBeInTheDocument()
    expect(screen.getAllByRole("button")).toHaveLength(NAMES.length)
    expect(bullet("Profil")).toHaveAttribute("aria-current", "step")
    expect(bullet("Identité")).not.toHaveAttribute("aria-current")
  })

  test("par défaut on ne revient qu'en arrière : seules les étapes déjà faites sont des boutons actifs", () => {
    const onSelect = renderStepper(1)
    expect(bullet("Identité")).toBeEnabled()
    expect(bullet("Profil")).toBeDisabled()
    expect(bullet("Photo")).toBeDisabled()

    fireEvent.click(bullet("Identité"))
    expect(onSelect).toHaveBeenCalledWith(0)
  })

  test("`reached` ouvre aussi les étapes suivantes (la modification va directement à une étape)", () => {
    const onSelect = renderStepper(0, 2)
    expect(bullet("Profil")).toBeEnabled()
    expect(bullet("Photo")).toBeEnabled()

    fireEvent.click(bullet("Photo"))
    expect(onSelect).toHaveBeenCalledWith(2)
  })

  test("une étape faite montre une coche, pas son numéro", () => {
    renderStepper(2)
    expect(bullet("Identité").querySelector("svg")).not.toBeNull()
    expect(bullet("Photo")).toHaveTextContent("3")
  })
})

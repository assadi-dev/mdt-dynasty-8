import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, test, vi } from "vitest"

import { PropertyActionBar } from "../components/form/property-action-bar"

function setup(
  props: Partial<React.ComponentProps<typeof PropertyActionBar>> = {}
) {
  const onPrevious = vi.fn()
  const onNext = vi.fn()
  render(
    <PropertyActionBar
      step={0}
      isLast={false}
      isEditing={false}
      isPending={false}
      blockedCount={0}
      onPrevious={onPrevious}
      onNext={onNext}
      {...props}
    />
  )
  return { onPrevious, onNext }
}

const HINTS = [
  "Les champs marqués d'un astérisque sont nécessaires pour publier.",
  "Saisissez les coordonnées, ou placez le repère depuis la carte.",
  "Les champs marqués d'un astérisque sont nécessaires pour publier.",
  // Les photos : pas de rappel de règle.
  "",
]

describe("PropertyActionBar", () => {
  test.each(HINTS.map((hint, step) => [step, hint] as const))(
    "à l'étape %i, le rappel de règle de l'étape",
    (step, hint) => {
      setup({ step, isLast: step === 3 })

      if (hint === "") {
        expect(screen.queryByRole("status")).not.toBeInTheDocument()
        // Les boutons restent là.
        expect(
          screen.getByRole("button", { name: "Précédent" })
        ).toBeInTheDocument()
      } else {
        expect(screen.getByRole("status")).toHaveTextContent(hint)
      }
    }
  )

  test("à la première étape « Précédent » est désactivé, « Continuer » avance", () => {
    const { onPrevious, onNext } = setup()

    expect(screen.getByRole("button", { name: "Précédent" })).toBeDisabled()
    fireEvent.click(screen.getByRole("button", { name: "Continuer" }))

    expect(onNext).toHaveBeenCalledTimes(1)
    expect(onPrevious).not.toHaveBeenCalled()
  })

  test("ensuite « Précédent » revient en arrière", () => {
    const { onPrevious } = setup({ step: 1 })

    fireEvent.click(screen.getByRole("button", { name: "Précédent" }))

    expect(onPrevious).toHaveBeenCalledTimes(1)
  })

  test("« Continuer » n'envoie pas le formulaire, il fait avancer", () => {
    setup()

    expect(screen.getByRole("button", { name: "Continuer" })).toHaveAttribute(
      "type",
      "button"
    )
  })

  test("à la dernière étape, « Publier le bien » envoie le formulaire", () => {
    const { onNext } = setup({ step: 3, isLast: true })

    const publish = screen.getByRole("button", { name: "Publier le bien" })
    expect(publish).toHaveAttribute("type", "submit")
    fireEvent.click(publish)
    expect(onNext).not.toHaveBeenCalled()
    expect(
      screen.queryByRole("button", { name: "Continuer" })
    ).not.toBeInTheDocument()
  })

  test("en modification, la dernière étape dit « Enregistrer »", () => {
    setup({ step: 3, isLast: true, isEditing: true })

    expect(screen.getByRole("button", { name: "Enregistrer" })).toHaveAttribute(
      "type",
      "submit"
    )
  })

  test("pendant l'envoi : « Enregistrement… » et les deux boutons désactivés", () => {
    setup({ step: 3, isLast: true, isPending: true })

    expect(
      screen.getByRole("button", { name: "Enregistrement…" })
    ).toBeDisabled()
    expect(screen.getByRole("button", { name: "Précédent" })).toBeDisabled()
  })

  test("un « Continuer » refusé met le rappel en corail", () => {
    setup({ blockedCount: 1 })

    expect(screen.getByRole("status")).toHaveClass("text-danger-text")
  })

  test("sans refus, le rappel reste atténué", () => {
    setup({ blockedCount: 0 })

    expect(screen.getByRole("status")).toHaveClass("text-muted-foreground")
    expect(screen.getByRole("status")).not.toHaveClass("text-danger-text")
  })
})

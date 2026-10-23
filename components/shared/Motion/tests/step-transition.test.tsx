import { render, screen, waitFor } from "@testing-library/react"
import { describe, expect, test } from "vitest"

import { StepTransition } from "../step-transition"

describe("StepTransition", () => {
  test("montre le contenu de l'étape courante", () => {
    render(
      <StepTransition stepKey={0} direction={1}>
        <p>Première étape</p>
      </StepTransition>
    )

    expect(screen.getByText("Première étape")).toBeInTheDocument()
  })

  test("quand l'étape change, le nouveau contenu remplace l'ancien", async () => {
    const { rerender } = render(
      <StepTransition stepKey={0} direction={1}>
        <p>Première étape</p>
      </StepTransition>
    )

    rerender(
      <StepTransition stepKey={1} direction={1}>
        <p>Deuxième étape</p>
      </StepTransition>
    )

    expect(await screen.findByText("Deuxième étape")).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByText("Première étape")).not.toBeInTheDocument()
    )
  })

  test("fonctionne aussi en revenant en arrière", async () => {
    const { rerender } = render(
      <StepTransition stepKey={1} direction={1}>
        <p>Deuxième étape</p>
      </StepTransition>
    )

    rerender(
      <StepTransition stepKey={0} direction={-1}>
        <p>Première étape</p>
      </StepTransition>
    )

    expect(await screen.findByText("Première étape")).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByText("Deuxième étape")).not.toBeInTheDocument()
    )
  })

  test("`inset` laisse sa place au halo de focus sans décaler la mise en page", () => {
    const { container } = render(
      <StepTransition stepKey={0} direction={1} inset={6}>
        <p>Étape</p>
      </StepTransition>
    )

    const wrapper = container.firstElementChild as HTMLElement
    expect(wrapper.style.padding).toBe("6px")
    expect(wrapper.style.margin).toBe("-6px")
    expect(wrapper.style.overflow).toBe("hidden")
  })

  test("transmet `className` au conteneur", () => {
    const { container } = render(
      <StepTransition stepKey={0} direction={1} className="classe-conteneur">
        <p>Étape</p>
      </StepTransition>
    )

    expect(container.firstElementChild).toHaveClass("classe-conteneur")
  })
})

import { render, screen } from "@testing-library/react"
import { describe, expect, test } from "vitest"

import { DecoratorCard } from "../components/decorator-card"
import { DecoratorCardSkeleton } from "../components/decorator-card-skeleton"

const decorator = {
  id: "a",
  firstName: "Rose",
  lastName: "De Bellombre",
  decorationType: "Classique revisité",
  // Une image que `next/image` optimise : sur une adresse `/api/v1/media`, il ne pose pas `sizes` (`unoptimized`).
  photoUrl: "/mocks/decorators/a.jpg",
}

describe("DecoratorCard", () => {
  test("par défaut, la carte du carrousel : 250 px de large, portrait au ratio 250 × 340, `sizes` de 250 px", () => {
    render(<DecoratorCard decorator={decorator} />)

    const card = screen.getByRole("article")
    expect(card).toHaveClass("w-62.5")
    expect(card.firstElementChild).toHaveClass("aspect-250/340")
    expect(card.querySelector("img")).toHaveAttribute("sizes", "250px")
  })

  test("fluide dans une grille : largeur et `sizes` réglables, même ratio", () => {
    render(
      <DecoratorCard decorator={decorator} className="w-full" sizes="50vw" />
    )

    const card = screen.getByRole("article")
    expect(card).toHaveClass("w-full")
    expect(card).not.toHaveClass("w-62.5")
    expect(card.firstElementChild).toHaveClass("aspect-250/340")
    expect(card.querySelector("img")).toHaveAttribute("sizes", "50vw")
  })

  test("le nom se lit « Prénom Nom », avec le style ; aucune coordonnée", () => {
    render(<DecoratorCard decorator={decorator} />)

    expect(
      screen.getByRole("heading", { level: 3, name: "Rose De Bellombre" })
    ).toBeInTheDocument()
    expect(screen.getByText("Classique revisité")).toBeInTheDocument()
    expect(screen.getByRole("article").textContent).not.toMatch(/555|@/)
  })
})

describe("DecoratorCardSkeleton", () => {
  test("a la largeur et le ratio de la carte, sans spinner, caché des technologies d'assistance", () => {
    const { container } = render(<DecoratorCardSkeleton />)

    const skeleton = container.firstElementChild
    expect(skeleton).toHaveClass("w-62.5")
    expect(skeleton).toHaveAttribute("aria-hidden")
    expect(skeleton?.firstElementChild).toHaveClass("aspect-250/340")
    expect(container.querySelector(".animate-spin")).toBeNull()
  })
})

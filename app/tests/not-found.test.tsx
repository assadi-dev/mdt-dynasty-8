import { render, screen } from "@testing-library/react"
import { expect, test, vi } from "vitest"

import NotFound, { generateMetadata } from "../not-found"

vi.mock("@/core/env", () => ({ ENV: { APP_NAME: "Dynasty 8" } }))

test("la 404 du site est en français et ramène à l'accueil ou aux biens", () => {
  render(<NotFound />)

  expect(
    screen.getByRole("heading", { level: 1, name: "Page introuvable" })
  ).toBeInTheDocument()
  expect(
    screen.getByRole("link", { name: "Retour à l'accueil" })
  ).toHaveAttribute("href", "/")
  expect(screen.getByRole("link", { name: "Voir les biens" })).toHaveAttribute(
    "href",
    "/properties"
  )
  expect(generateMetadata().title).toBe("Dynasty 8 - Page introuvable")
})

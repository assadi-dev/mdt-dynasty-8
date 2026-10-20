import { render, screen } from "@testing-library/react"
import { describe, expect, test } from "vitest"

import { APP_PAGES } from "@/core/page-and-routes"

import { PropertiesPageClient } from "../components/properties-page-client"

const ALL = { canCreate: true, canUpdate: true, canDelete: true }

describe("PropertiesPageClient", () => {
  test("« Ajouter un bien » est un vrai lien vers l'éditeur, pas un bouton", () => {
    render(<PropertiesPageClient abilities={ALL} />)

    const link = screen.getByRole("link", { name: "Ajouter un bien" })
    expect(link).toHaveAttribute("href", APP_PAGES.propertiesEditor.path)
    expect(link).toHaveAttribute("href", "/properties/editor")
    // Il a l'aspect d'un bouton shadcn (`buttonVariants`) sans en prendre le rôle.
    expect(link).toHaveClass("bg-primary")
    expect(
      screen.queryByRole("button", { name: "Ajouter un bien" })
    ).not.toBeInTheDocument()
  })

  test("sans le droit de créer, le lien est masqué", () => {
    render(<PropertiesPageClient abilities={{ ...ALL, canCreate: false }} />)

    expect(
      screen.queryByRole("link", { name: "Ajouter un bien" })
    ).not.toBeInTheDocument()
  })

  test("la liste n'étant pas dessinée, un état vide l'annonce", () => {
    render(<PropertiesPageClient abilities={ALL} />)

    expect(
      screen.getByText("La liste des biens arrive bientôt")
    ).toBeInTheDocument()
  })
})

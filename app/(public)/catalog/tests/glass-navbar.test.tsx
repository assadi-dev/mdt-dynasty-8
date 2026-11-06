import { render, screen } from "@testing-library/react"
import { beforeEach, expect, test, vi } from "vitest"

import { GlassNavbar } from "../components/nav/glass-navbar"

// La navbar lit la page courante : on la règle par test, sans naviguer.
let pathname = "/"
vi.mock("next/navigation", () => ({ usePathname: () => pathname }))

beforeEach(() => {
  pathname = "/"
})

const link = (name: string) => screen.getByRole("link", { name })

test("chaque lien mène à sa page : « Biens » au catalogue, « Décorateurs » à leur page, « Accueil » à l'accueil", () => {
  render(<GlassNavbar />)

  expect(link("Biens")).toHaveAttribute("href", "/properties")
  expect(link("Accueil")).toHaveAttribute("href", "/")
  expect(link("Décorateurs")).toHaveAttribute("href", "/decorators")
})

test("sur l'accueil, seul « Accueil » est allumé", () => {
  render(<GlassNavbar />)

  expect(link("Accueil")).toHaveAttribute("aria-current", "page")
  expect(link("Biens")).not.toHaveAttribute("aria-current")
  expect(link("Décorateurs")).not.toHaveAttribute("aria-current")
})

test("sur /properties, « Biens » est allumé et « Accueil » ne l'est plus", () => {
  pathname = "/properties"
  render(<GlassNavbar />)

  expect(link("Biens")).toHaveAttribute("aria-current", "page")
  expect(link("Accueil")).not.toHaveAttribute("aria-current")
})

test("sur la fiche d'un bien, « Biens » reste allumé", () => {
  pathname = "/properties/gallery-villa-aurore"
  render(<GlassNavbar />)

  expect(link("Biens")).toHaveAttribute("aria-current", "page")
  expect(link("Accueil")).not.toHaveAttribute("aria-current")
})

test("sur /decorators, « Décorateurs » est allumé, et lui seul", () => {
  pathname = "/decorators"
  render(<GlassNavbar />)

  expect(link("Décorateurs")).toHaveAttribute("aria-current", "page")
  expect(link("Accueil")).not.toHaveAttribute("aria-current")
  expect(link("Biens")).not.toHaveAttribute("aria-current")
})

test("une page dont le chemin commence seulement par celui de « Biens » ne l'allume pas", () => {
  pathname = "/properties-archive"
  render(<GlassNavbar />)

  expect(link("Biens")).not.toHaveAttribute("aria-current")
})

test("un bouton à l'icône seule, nommé « Tableau de bord », mène au tableau de bord sous `sm`", () => {
  render(<GlassNavbar />)

  const dashboard = link("Tableau de bord")
  expect(dashboard).toHaveAttribute("href", "/dashboard")
  // Icône seule : aucun texte visible, le nom vient de `aria-label`.
  expect(dashboard).toHaveTextContent("")
  // Visible sous `sm` seulement : au-delà, « Espace membre » prend la place.
  expect(dashboard).toHaveClass("sm:hidden")
})

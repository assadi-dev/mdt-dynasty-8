import { render, screen } from "@testing-library/react"
import { act } from "react"
import { beforeEach, expect, test, vi } from "vitest"

import { MobileNavbar } from "../components/nav/mobile-navbar"
import { scrollTo } from "./scroll-to"

// La page courante se règle par test, sans naviguer : hors de l'accueil, la barre est visible dès le haut de page.
let pathname = "/properties"
vi.mock("next/navigation", () => ({ usePathname: () => pathname }))

beforeEach(() => {
  pathname = "/properties"
  scrollTo(0)
})

const bar = () => screen.getByRole("banner")

test("le logo mène à l'accueil", () => {
  render(<MobileNavbar />)

  expect(
    screen.getByRole("link", { name: "Dynasty 8 — Accueil" })
  ).toHaveAttribute("href", "/")
})

test("un bouton à l'icône seule, nommé « Tableau de bord », mène au tableau de bord", () => {
  render(<MobileNavbar />)

  const dashboard = screen.getByRole("link", { name: "Tableau de bord" })
  expect(dashboard).toHaveAttribute("href", "/dashboard")
  // Icône seule : aucun texte visible, le nom vient de `aria-label`.
  expect(dashboard).toHaveTextContent("")
})

test("elle ne porte aucun lien de navigation : ils sont dans la barre du bas", () => {
  render(<MobileNavbar />)

  expect(screen.getAllByRole("link")).toHaveLength(2)
  expect(screen.queryByRole("link", { name: "Biens" })).toBeNull()
  expect(screen.queryByRole("link", { name: "Décorateurs" })).toBeNull()
})

test("elle n'apparaît que sous `lg` : cachée dès 1024 px, où la navbar en verre prend le relais", () => {
  render(<MobileNavbar />)

  expect(bar()).toHaveClass("fixed", "top-0", "lg:hidden")
})

test("elle occupe toute la largeur : collée aux bords, sans marge, sans liseré, sans coins arrondis", () => {
  render(<MobileNavbar />)

  expect(bar()).toHaveClass("inset-x-0")
  // Ni la pilule du bureau (liseré or, rayon plein), ni les marges qui la décollaient des bords.
  expect(bar().className).not.toMatch(/\b(border|rounded|mx-|ml-|mr-)/)
})

test("le logo est plus petit que celui du bureau : 28 px de haut au lieu de 36", () => {
  const { container } = render(<MobileNavbar />)

  const logo = container.querySelector("img")
  expect(logo).toHaveClass("h-7")
  expect(logo).not.toHaveClass("h-9")
})

test("hors de l'accueil, elle est visible dès le haut de page", () => {
  render(<MobileNavbar />)

  expect(bar()).not.toHaveAttribute("inert")
  expect(bar()).not.toHaveClass("opacity-0")
})

test("sur le hero de l'accueil, elle est masquée : remontée hors de l'écran, en fondu, et inerte (ni clic ni focus)", () => {
  pathname = "/"
  render(<MobileNavbar />)

  expect(bar()).toHaveAttribute("inert")
  expect(bar()).toHaveClass("-translate-y-full", "opacity-0")
})

test("sur l'accueil, elle apparaît au-delà de 100 px de défilement", () => {
  pathname = "/"
  render(<MobileNavbar />)

  act(() => scrollTo(101))

  expect(bar()).not.toHaveAttribute("inert")
  expect(bar()).not.toHaveClass("-translate-y-full")
  expect(bar()).not.toHaveClass("opacity-0")
})

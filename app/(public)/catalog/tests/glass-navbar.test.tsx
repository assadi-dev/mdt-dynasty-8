import { render, screen } from "@testing-library/react"
import { beforeEach, expect, test, vi } from "vitest"

import { GlassNavbar } from "../components/nav/glass-navbar"
import { scrollTo } from "./scroll-to"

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

test("elle ne s'affiche que dès `lg` : sous `lg`, c'est la barre mobile qui la remplace", () => {
  const { container } = render(<GlassNavbar />)

  expect(container.firstElementChild).toHaveClass("hidden", "lg:flex")
})

test("« Espace membre » mène à la connexion, et le rond du mobile n'est plus ici", () => {
  render(<GlassNavbar />)

  expect(link("Espace membre")).toHaveAttribute("href", "/connexion")
  expect(screen.queryByRole("link", { name: "Tableau de bord" })).toBeNull()
})

test("la navbar du bureau n'est jamais masquée sur le hero : seules les barres mobiles le sont", () => {
  pathname = "/"
  scrollTo(0)
  const { container } = render(<GlassNavbar />)

  expect(container.firstElementChild).not.toHaveAttribute("inert")
  expect(container.firstElementChild).not.toHaveClass("opacity-0")
  expect(container.firstElementChild?.className).not.toMatch(/translate/)
})

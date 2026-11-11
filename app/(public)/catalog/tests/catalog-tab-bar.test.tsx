import { fireEvent, render, screen, within } from "@testing-library/react"
import { act } from "react"
import { beforeEach, expect, test, vi } from "vitest"

import { CatalogTabBar } from "../components/nav/catalog-tab-bar"
import { scrollTo } from "./scroll-to"

// La barre lit la page courante : on la règle par test, sans naviguer.
let pathname = "/"
vi.mock("next/navigation", () => ({ usePathname: () => pathname }))

beforeEach(() => {
  pathname = "/"
  // Sur l'accueil, la barre n'apparaît qu'après 100 px de défilement : ces tests la regardent déjà visible.
  scrollTo(200)
})

const bar = () => screen.getByRole("navigation", { name: "Navigation mobile" })
const link = (name: string) => within(bar()).getByRole("link", { name })

test("la barre porte trois entrées, dans l'ordre : Accueil, Biens, Décorateurs", () => {
  render(<CatalogTabBar />)

  expect(
    within(bar())
      .getAllByRole("link")
      .map((item) => item.textContent)
  ).toEqual(["Accueil", "Biens", "Décorateurs"])
})

test("chaque entrée mène à sa page", () => {
  render(<CatalogTabBar />)

  expect(link("Accueil")).toHaveAttribute("href", "/")
  expect(link("Biens")).toHaveAttribute("href", "/properties")
  expect(link("Décorateurs")).toHaveAttribute("href", "/decorators")
})

test("elle n'apparaît que sous `lg` : cachée dès 1024 px par une classe, pas par du code", () => {
  const { container } = render(<CatalogTabBar />)

  expect(container.firstElementChild).toHaveClass("fixed", "lg:hidden")
})

test("les icônes sont décoratives : le nom d'une entrée est son libellé", () => {
  render(<CatalogTabBar />)

  for (const item of within(bar()).getAllByRole("link")) {
    expect(item.querySelector("svg")).toHaveAttribute("aria-hidden", "true")
  }
})

test("sur l'accueil, seul « Accueil » est allumé", () => {
  render(<CatalogTabBar />)

  expect(link("Accueil")).toHaveAttribute("aria-current", "page")
  expect(link("Biens")).not.toHaveAttribute("aria-current")
  expect(link("Décorateurs")).not.toHaveAttribute("aria-current")
})

test("sur /properties, « Biens » est allumé et « Accueil » ne l'est plus", () => {
  pathname = "/properties"
  render(<CatalogTabBar />)

  expect(link("Biens")).toHaveAttribute("aria-current", "page")
  expect(link("Accueil")).not.toHaveAttribute("aria-current")
})

test("sur la fiche d'un bien, « Biens » reste allumé", () => {
  pathname = "/properties/gallery-villa-aurore"
  render(<CatalogTabBar />)

  expect(link("Biens")).toHaveAttribute("aria-current", "page")
  expect(link("Accueil")).not.toHaveAttribute("aria-current")
})

test("sur /decorators, « Décorateurs » est allumé, et lui seul", () => {
  pathname = "/decorators"
  render(<CatalogTabBar />)

  expect(link("Décorateurs")).toHaveAttribute("aria-current", "page")
  expect(link("Accueil")).not.toHaveAttribute("aria-current")
  expect(link("Biens")).not.toHaveAttribute("aria-current")
})

// --- Les pastilles qui suivent l'utilisateur ---

const lit = () =>
  within(bar())
    .getAllByRole("link")
    .filter((item) => item.hasAttribute("data-lit"))
    .map((item) => item.textContent)

// Un clic dans la barre ne doit pas naviguer dans jsdom : on annule l'ouverture du lien, `onClick` a déjà joué.
const click = (element: HTMLElement, init: MouseEventInit = {}) => {
  const event = new MouseEvent("click", {
    bubbles: true,
    cancelable: true,
    button: 0,
    ...init,
  })
  event.preventDefault()
  fireEvent(element, event)
}

test("la pastille or est sur la page courante", () => {
  pathname = "/properties"
  render(<CatalogTabBar />)

  expect(lit()).toEqual(["Biens"])
})

test("au clic, la pastille passe tout de suite sur l'entrée choisie, sans attendre la page", () => {
  render(<CatalogTabBar />)

  click(link("Décorateurs"))

  expect(lit()).toEqual(["Décorateurs"])
  // `aria-current` ne suit que l'URL : la page n'a pas encore changé.
  expect(link("Accueil")).toHaveAttribute("aria-current", "page")
  expect(link("Décorateurs")).not.toHaveAttribute("aria-current")
})

test("quand la page change, la pastille suit l'URL, pas le clic d'avant", () => {
  const { rerender } = render(<CatalogTabBar />)
  click(link("Biens"))

  pathname = "/decorators"
  rerender(<CatalogTabBar />)
  expect(lit()).toEqual(["Décorateurs"])

  // Retour à l'accueil (bouton retour) : la pastille n'y revient pas sur « Biens ».
  pathname = "/"
  rerender(<CatalogTabBar />)
  expect(lit()).toEqual(["Accueil"])
})

test("un clic avec Cmd, Ctrl, Maj ou Alt (nouvel onglet) ne déplace pas la pastille", () => {
  render(<CatalogTabBar />)

  for (const modifier of [
    { metaKey: true },
    { ctrlKey: true },
    { shiftKey: true },
    { altKey: true },
  ]) {
    click(link("Biens"), modifier)
    expect(lit()).toEqual(["Accueil"])
  }
})

test("un clic du bouton du milieu ne déplace pas la pastille non plus", () => {
  render(<CatalogTabBar />)

  click(link("Biens"), { button: 1 })

  expect(lit()).toEqual(["Accueil"])
})

const pill = (name: "lit" | "hover") =>
  bar().querySelector(`[data-pill="${name}"]`) as HTMLElement

// Où est la pastille de survol, et se voit-elle ? (`data-index` : l'entrée, `data-visible` : affichée ou effacée.)
const hovering = () => ({
  index: Number(pill("hover").dataset.index),
  visible: pill("hover").dataset.visible === "true",
})

test("la pastille or se pose sur l'entrée de la page courante, par sa position", () => {
  pathname = "/properties"
  render(<CatalogTabBar />)

  expect(pill("lit").dataset.index).toBe("1")
})

test("la pastille or suit le clic, puis l'URL", () => {
  const { rerender } = render(<CatalogTabBar />)
  expect(pill("lit").dataset.index).toBe("0")

  click(link("Décorateurs"))
  expect(pill("lit").dataset.index).toBe("2")

  pathname = "/decorators"
  rerender(<CatalogTabBar />)
  expect(pill("lit").dataset.index).toBe("2")
})

test("sur une page qu'aucune entrée ne porte, la pastille or est effacée, pas laissée sur Accueil", () => {
  pathname = "/connexion"
  render(<CatalogTabBar />)

  expect(pill("lit").dataset.index).toBe("-1")
  expect(lit()).toEqual([])
})

test("la souris fait suivre une pastille discrète, d'une entrée à l'autre, et elle s'efface à la sortie", () => {
  render(<CatalogTabBar />)
  expect(hovering().visible).toBe(false)

  fireEvent.pointerEnter(link("Biens"), { pointerType: "mouse" })
  expect(hovering()).toEqual({ index: 1, visible: true })

  fireEvent.pointerEnter(link("Décorateurs"), { pointerType: "mouse" })
  expect(hovering()).toEqual({ index: 2, visible: true })

  // Elle s'efface là où elle était : elle ne retourne pas à la première entrée en disparaissant.
  fireEvent.pointerLeave(bar())
  expect(hovering()).toEqual({ index: 2, visible: false })
})

test("le toucher ne survole rien : pas de pastille de survol", () => {
  render(<CatalogTabBar />)

  fireEvent.pointerEnter(link("Biens"), { pointerType: "touch" })

  expect(hovering().visible).toBe(false)
})

test("l'entrée de la page courante n'a pas de pastille de survol : elle a déjà la pastille or", () => {
  render(<CatalogTabBar />)

  fireEvent.pointerEnter(link("Accueil"), { pointerType: "mouse" })

  expect(hovering().visible).toBe(false)
  expect(lit()).toEqual(["Accueil"])
})

test("le focus clavier fait aussi suivre la pastille, et la perte du focus l'efface", () => {
  render(<CatalogTabBar />)

  fireEvent.focus(link("Décorateurs"))
  expect(hovering()).toEqual({ index: 2, visible: true })

  fireEvent.blur(link("Décorateurs"))
  expect(hovering().visible).toBe(false)
})

test("les pastilles sont décoratives et laissent passer les clics", () => {
  render(<CatalogTabBar />)

  for (const name of ["lit", "hover"] as const) {
    expect(pill(name)).toHaveAttribute("aria-hidden", "true")
    expect(pill(name)).toHaveClass("pointer-events-none")
  }
})

// --- Masquée sur le hero de l'accueil ---

const wrapper = () => bar().parentElement as HTMLElement

test("sur le hero de l'accueil, elle est masquée : descendue hors de l'écran, en fondu, et inerte (ni clic ni focus)", () => {
  scrollTo(0)
  render(<CatalogTabBar />)

  expect(wrapper()).toHaveAttribute("inert")
  expect(wrapper()).toHaveClass("translate-y-full", "opacity-0")
})

test("sur l'accueil, elle apparaît au-delà de 100 px de défilement, et se remasque en remontant", () => {
  scrollTo(0)
  render(<CatalogTabBar />)

  act(() => scrollTo(101))
  expect(wrapper()).not.toHaveAttribute("inert")
  expect(wrapper()).not.toHaveClass("translate-y-full")

  act(() => scrollTo(30))
  expect(wrapper()).toHaveAttribute("inert")
})

test("hors de l'accueil, elle est visible dès le haut de page", () => {
  pathname = "/properties"
  scrollTo(0)
  render(<CatalogTabBar />)

  expect(wrapper()).not.toHaveAttribute("inert")
  expect(wrapper()).not.toHaveClass("opacity-0")
})

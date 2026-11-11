import { act, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { OverflowText } from "../overflow-text"

// jsdom ne mesure rien (`scrollWidth` et `clientWidth` valent 0) : les largeurs sont posées par le test, celle du texte
// entier (`scrollWidth` du texte) et celle de sa place (`clientWidth` du conteneur). Les observateurs sont remplacés par
// des doubles que le test déclenche.
const widths = { text: 0, viewport: 0 }

let resizeCallbacks: (() => void)[] = []
let intersectionCallbacks: ((
  entries: { isIntersecting: boolean }[]
) => void)[] = []

class FakeResizeObserver {
  constructor(callback: () => void) {
    resizeCallbacks.push(callback)
  }
  observe() {}
  unobserve() {}
  disconnect() {}
}

class FakeIntersectionObserver {
  constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
    intersectionCallbacks.push(callback)
  }
  observe() {}
  unobserve() {}
  disconnect() {}
}

const NAME = "Résidence Les Hauts de Vinewood"
const viewport = () => screen.getByText(NAME).parentElement!

function renderText() {
  render(<OverflowText>{NAME}</OverflowText>)
}

beforeEach(() => {
  widths.text = 0
  widths.viewport = 0
  resizeCallbacks = []
  intersectionCallbacks = []
  vi.spyOn(Element.prototype, "scrollWidth", "get").mockImplementation(
    () => widths.text
  )
  vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(
    () => widths.viewport
  )
  vi.stubGlobal("ResizeObserver", FakeResizeObserver)
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe("OverflowText", () => {
  test("le texte entier est dans le DOM, qu'il déborde ou non", () => {
    widths.text = 300
    widths.viewport = 100
    renderText()

    expect(screen.getByText(NAME)).toBeInTheDocument()
  })

  test("un texte qui tient n'est pas animé : ni attribut, ni variable, aucun observateur de visibilité", () => {
    widths.text = 100
    widths.viewport = 120
    renderText()

    expect(viewport()).not.toHaveAttribute("data-overflowing")
    expect(viewport().style.getPropertyValue("--overflow-distance")).toBe("")
    expect(intersectionCallbacks).toHaveLength(0)
  })

  test("un débordement d'un pixel ou moins (arrondis de mise en page) ne compte pas", () => {
    widths.text = 101
    widths.viewport = 100
    renderText()

    expect(viewport()).not.toHaveAttribute("data-overflowing")
  })

  test("un texte qui déborde pose sa course (ce qui dépasse) et une durée à vitesse constante", () => {
    widths.text = 190
    widths.viewport = 100
    renderText()

    expect(viewport()).toHaveAttribute("data-overflowing")
    expect(viewport().style.getPropertyValue("--overflow-distance")).toBe(
      "90px"
    )
    // 90 px à 36 px/s = 2,5 s de course, qui font 35 % du cycle : 7,1 s.
    expect(viewport().style.getPropertyValue("--overflow-duration")).toBe(
      "7.1s"
    )
  })

  test("un cycle ne dure jamais moins de 4 s, même pour quelques pixels", () => {
    widths.text = 105
    widths.viewport = 100
    renderText()

    expect(viewport().style.getPropertyValue("--overflow-distance")).toBe("5px")
    expect(viewport().style.getPropertyValue("--overflow-duration")).toBe("4s")
  })

  test("elle se remesure quand la place change : un texte qui tient de nouveau cesse d'être animé", () => {
    widths.text = 190
    widths.viewport = 100
    renderText()
    expect(viewport()).toHaveAttribute("data-overflowing")

    widths.viewport = 200
    act(() => resizeCallbacks.forEach((callback) => callback()))

    expect(viewport()).not.toHaveAttribute("data-overflowing")
  })

  test("elle se remesure quand la place rétrécit : un texte qui tenait déborde", () => {
    widths.text = 150
    widths.viewport = 200
    renderText()
    expect(viewport()).not.toHaveAttribute("data-overflowing")

    widths.viewport = 120
    act(() => resizeCallbacks.forEach((callback) => callback()))

    expect(viewport()).toHaveAttribute("data-overflowing")
    expect(viewport().style.getPropertyValue("--overflow-distance")).toBe(
      "30px"
    )
  })

  test("`data-visible` suit la présence à l'écran du texte qui déborde", () => {
    widths.text = 190
    widths.viewport = 100
    renderText()
    expect(intersectionCallbacks).toHaveLength(1)
    expect(viewport()).not.toHaveAttribute("data-visible")

    act(() => intersectionCallbacks[0]([{ isIntersecting: true }]))
    expect(viewport()).toHaveAttribute("data-visible")

    act(() => intersectionCallbacks[0]([{ isIntersecting: false }]))
    expect(viewport()).not.toHaveAttribute("data-visible")
  })

  test("sans ResizeObserver (ancien navigateur), le texte est mesuré une fois et rendu normalement", () => {
    vi.stubGlobal("ResizeObserver", undefined)
    widths.text = 190
    widths.viewport = 100
    renderText()

    expect(screen.getByText(NAME)).toBeInTheDocument()
    expect(viewport()).toHaveAttribute("data-overflowing")
  })

  test("`className` se pose sur le conteneur, pas sur le texte", () => {
    render(<OverflowText className="font-bold">{NAME}</OverflowText>)

    expect(viewport()).toHaveClass("font-bold")
    expect(screen.getByText(NAME)).not.toHaveClass("font-bold")
  })
})

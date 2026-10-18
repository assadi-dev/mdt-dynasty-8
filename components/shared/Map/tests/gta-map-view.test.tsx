import { fireEvent, render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { GtaMapView } from "../gta-map-view"

// Les noms de rues se chargent en ligne : une rue suffit, et aucun appel ne sort du test.
const STREETS = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { name: "Vespucci Blvd" },
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [-1300, -850],
            [-1200, -850],
            [-1200, -780],
            [-1300, -780],
            [-1300, -850],
          ],
        ],
      },
    },
  ],
}
const fetchMock = vi.fn(async () => new Response(JSON.stringify(STREETS)))
beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock)
})

const markers = (container: HTMLElement) =>
  container.querySelectorAll(".leaflet-marker-icon")

describe("GtaMapView", () => {
  test("pose un repère par position", () => {
    const { container } = render(
      <div style={{ width: 600, height: 300 }}>
        <GtaMapView
          positions={[
            [-1265.42, -812.77],
            [501, 5604],
          ]}
        />
      </div>
    )

    expect(markers(container)).toHaveLength(2)
  })

  test("sans position : la carte, sans repère", () => {
    const { container } = render(<GtaMapView positions={[]} />)

    expect(container.querySelector(".leaflet-container")).toBeInTheDocument()
    expect(markers(container)).toHaveLength(0)
  })

  test("les repères suivent les positions reçues", () => {
    const { container, rerender } = render(<GtaMapView positions={[[0, 0]]} />)

    rerender(
      <GtaMapView
        positions={[
          [0, 0],
          [100, 100],
          [200, 200],
        ]}
      />
    )
    expect(markers(container)).toHaveLength(3)

    rerender(<GtaMapView positions={[]} />)
    expect(markers(container)).toHaveLength(0)
  })

  test("figée, la carte ne se glisse plus (par défaut, elle se glisse)", () => {
    const mapOf = (interactive?: boolean) =>
      render(
        <GtaMapView positions={[[0, 0]]} interactive={interactive} />
      ).container.querySelector(".leaflet-container")

    expect(mapOf()).toHaveClass("leaflet-grab")
    expect(mapOf(false)).not.toHaveClass("leaflet-grab")
  })
})

describe("GtaMapView : la fenêtre de saisie", () => {
  test("`onSelect` : un clic sur la carte renvoie une position du jeu", () => {
    const onSelect = vi.fn()
    const { container } = render(
      <GtaMapView positions={[[0, 0]]} onSelect={onSelect} />
    )

    fireEvent.click(container.querySelector(".leaflet-container")!, {
      clientX: 20,
      clientY: 30,
    })

    expect(onSelect).toHaveBeenCalledTimes(1)
    const [[position]] = onSelect.mock.calls
    expect(position).toHaveLength(2)
    expect(position.every(Number.isFinite)).toBe(true)
  })

  test("`controls` : les boutons de zoom, dont le clic ne place pas de repère", () => {
    const onSelect = vi.fn()
    render(<GtaMapView positions={[[0, 0]]} onSelect={onSelect} controls />)

    fireEvent.click(screen.getByRole("button", { name: "Zoomer" }))
    fireEvent.click(screen.getByRole("button", { name: "Dézoomer" }))

    expect(onSelect).not.toHaveBeenCalled()
  })

  test("« Centrer sur le repère » est grisé sans repère, actif avec", () => {
    const { rerender } = render(<GtaMapView positions={[]} controls />)
    const center = screen.getByRole("button", { name: "Centrer sur le repère" })
    expect(center).toHaveAttribute("aria-disabled", "true")

    rerender(<GtaMapView positions={[[-1265.42, -812.77]]} controls />)
    expect(center).not.toHaveAttribute("aria-disabled")
    // Le clic ne place pas de repère et ne lève rien.
    fireEvent.click(center)
  })

  test("sans `controls`, pas de boutons de zoom", () => {
    render(<GtaMapView positions={[[0, 0]]} />)

    expect(
      screen.queryByRole("button", { name: "Zoomer" })
    ).not.toBeInTheDocument()
  })
})

describe("GtaMapView : les noms des rues", () => {
  // Le fichier des rues n'est demandé qu'une fois par session (cache du module) : chaque test met
  // une carte au zoom d'un repère à côté de celle qu'il observe, pour savoir quand il est arrivé.
  test("au zoom d'un repère, les noms des rues s'affichent", async () => {
    render(<GtaMapView positions={[[-1265.42, -812.77]]} />)

    expect(await screen.findByText("Vespucci Blvd")).toBeInTheDocument()
  })

  test("en vue d'ensemble (zoom 2), pas de noms : ils encombreraient la carte", async () => {
    render(
      <>
        <GtaMapView positions={[]} />
        <GtaMapView positions={[[-1265.42, -812.77]]} />
      </>
    )

    await screen.findByText("Vespucci Blvd")
    expect(screen.getAllByText("Vespucci Blvd")).toHaveLength(1)
  })

  test("`streets={false}` : une carte sans noms de rues", async () => {
    render(
      <>
        <GtaMapView positions={[[-1265.42, -812.77]]} streets={false} />
        <GtaMapView positions={[[-1265.42, -812.77]]} />
      </>
    )

    await screen.findByText("Vespucci Blvd")
    expect(screen.getAllByText("Vespucci Blvd")).toHaveLength(1)
  })
})

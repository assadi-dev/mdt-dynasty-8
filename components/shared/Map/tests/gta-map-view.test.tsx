import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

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

  test("au zoom 6, les tuiles du zoom 5 sont agrandies : aucune n'est demandée au-delà", async () => {
    const { container } = render(
      <GtaMapView positions={[]} viewport={{ center: [0, 0], zoom: 6 }} />
    )

    const tiles = () => [
      ...container.querySelectorAll<HTMLImageElement>("img.leaflet-tile"),
    ]
    await waitFor(() => expect(tiles().length).toBeGreaterThan(0))
    expect(tiles().every((tile) => tile.src.includes("/atlas/5/"))).toBe(true)
  })

  test("Roxwood est posée sur les tuiles, sans prendre les clics", () => {
    const { container } = render(<GtaMapView positions={[]} />)

    const roxwood = container.querySelector("img.leaflet-image-layer")
    expect(roxwood).toHaveAttribute("src", "/maps/roxwood-atlas.webp")
    expect(roxwood).not.toHaveClass("leaflet-interactive")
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

describe('GtaMapView : `wheelZoom="modifier"`', () => {
  // Une molette qui atteint Leaflet lance un zoom différé (`_performZoom`). Sans horloge simulée, il
  // se déclencherait après le démontage de la carte et lèverait une erreur hors du test, qui fait
  // échouer toute la suite (« unhandled errors »).
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.clearAllTimers()
    vi.useRealTimers()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  // L'appareil se lit dans `navigator.platform` et la requête `(pointer: coarse)`.
  function asDevice(platform: string, coarse = false) {
    vi.spyOn(navigator, "platform", "get").mockReturnValue(platform)
    vi.stubGlobal(
      "matchMedia",
      vi.fn((query: string) => ({
        matches: coarse && query.includes("coarse"),
      }))
    )
  }

  // Ce qu'un écouteur posé sur le conteneur après Leaflet reçoit de la molette.
  function wheelReaches(container: HTMLElement, init: WheelEventInit) {
    const map = container.querySelector<HTMLElement>(".leaflet-container")!
    const received = vi.fn()
    map.addEventListener("wheel", received)
    map
      .querySelector(".leaflet-map-pane")!
      .dispatchEvent(new WheelEvent("wheel", { bubbles: true, ...init }))
    return received.mock.calls.length > 0
  }

  test.each([
    ["Win32", false, "Ctrl + molette pour zoomer"],
    ["MacIntel", false, "⌘ + molette pour zoomer"],
    ["MacIntel", true, "Pincez pour zoomer"],
  ])(
    "sur %s (tactile : %s), l'étiquette dit « %s »",
    (platform, coarse, text) => {
      asDevice(platform, coarse)
      render(<GtaMapView positions={[[0, 0]]} wheelZoom="modifier" />)

      // Masquée sous `md` : sur un téléphone, on pince sans qu'il faille le dire.
      expect(screen.getByText(text)).toHaveClass("hidden", "md:flex")
    }
  )

  test("la molette seule n'atteint pas la carte ; avec Ctrl ou ⌘, elle zoome", () => {
    asDevice("Win32")
    const { container } = render(
      <GtaMapView positions={[[0, 0]]} wheelZoom="modifier" />
    )

    expect(wheelReaches(container, { deltaY: 100 })).toBe(false)
    expect(wheelReaches(container, { deltaY: 100, ctrlKey: true })).toBe(true)
    expect(wheelReaches(container, { deltaY: 100, metaKey: true })).toBe(true)
  })

  test("sans l'option, pas d'étiquette et la molette passe", () => {
    asDevice("Win32")
    const { container } = render(<GtaMapView positions={[[0, 0]]} />)

    expect(screen.queryByText(/pour zoomer/)).not.toBeInTheDocument()
    expect(wheelReaches(container, { deltaY: 100 })).toBe(true)
  })
})

describe("GtaMapView : la vue (`viewport`, `onViewChange`)", () => {
  test("chaque zoom remonte la vue : centre et zoom", () => {
    const onViewChange = vi.fn()
    render(
      <GtaMapView
        positions={[[-1265.42, -812.77]]}
        viewport={{ center: [-1000, -950], zoom: 3 }}
        onViewChange={onViewChange}
        controls
      />
    )

    fireEvent.click(screen.getByRole("button", { name: "Zoomer" }))

    // La vue de départ est celle donnée (zoom 3, centre gardé), pas celle du repère (zoom 4).
    const { center, zoom } = onViewChange.mock.lastCall![0]
    expect(zoom).toBe(4)
    expect(center[0]).toBeCloseTo(-1000, 0)
    expect(center[1]).toBeCloseTo(-950, 0)
  })

  test("sans `viewport`, la vue part du repère (zoom 4)", () => {
    const onViewChange = vi.fn()
    render(
      <GtaMapView
        positions={[[-1265.42, -812.77]]}
        onViewChange={onViewChange}
        controls
      />
    )

    fireEvent.click(screen.getByRole("button", { name: "Zoomer" }))

    const { center, zoom } = onViewChange.mock.lastCall![0]
    expect(zoom).toBe(5)
    expect(center[0]).toBeCloseTo(-1265.42, 0)
    expect(center[1]).toBeCloseTo(-812.77, 0)
  })

  test("la vue est remontée dès le montage : le centrage de départ, sans rien toucher", () => {
    const onViewChange = vi.fn()
    render(
      <GtaMapView
        positions={[[-1265.42, -812.77]]}
        onViewChange={onViewChange}
      />
    )

    expect(onViewChange).toHaveBeenCalled()
    const { center, zoom } = onViewChange.mock.calls[0][0]
    expect(zoom).toBe(4)
    expect(center[0]).toBeCloseTo(-1265.42, 0)
    expect(center[1]).toBeCloseTo(-812.77, 0)
  })

  test("avec une vue de départ, c'est elle qui est remontée au montage", () => {
    const onViewChange = vi.fn()
    render(
      <GtaMapView
        positions={[[-1265.42, -812.77]]}
        viewport={{ center: [-1000, -950], zoom: 3 }}
        onViewChange={onViewChange}
      />
    )

    const { center, zoom } = onViewChange.mock.calls[0][0]
    expect(zoom).toBe(3)
    expect(center[0]).toBeCloseTo(-1000, 0)
    expect(center[1]).toBeCloseTo(-950, 0)
  })

  test("« Centrer sur le repère » remonte la vue : le centre redevient le repère", () => {
    const onViewChange = vi.fn()
    render(
      <GtaMapView
        positions={[[-1265.42, -812.77]]}
        viewport={{ center: [-1000, -950], zoom: 3 }}
        onViewChange={onViewChange}
        controls
      />
    )
    onViewChange.mockClear()

    fireEvent.click(
      screen.getByRole("button", { name: "Centrer sur le repère" })
    )

    const { center, zoom } = onViewChange.mock.lastCall![0]
    expect(zoom).toBe(3)
    expect(center[0]).toBeCloseTo(-1265.42, 0)
    expect(center[1]).toBeCloseTo(-812.77, 0)
  })
})

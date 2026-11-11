import { act, render, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, test, vi } from "vitest"

import { useChangeVersion } from "@/app/(public)/catalog/hooks/use-change-version"
import { useEntranceObserver } from "@/app/(public)/catalog/hooks/use-entrance-observer"
import {
  cardDelay,
  enterDelay,
} from "@/app/(public)/catalog/lib/catalog-entrance"
import type { CatalogProperty } from "@/features/properties/dto/schema"

import { CatalogPropertyGrid } from "../components/card/catalog-property-grid"

// Un `IntersectionObserver` que le test pilote : il retient les éléments observés et rend, à la demande, ceux qui
// arrivent à l'écran.
let instances: FakeObserver[] = []

class FakeObserver {
  observed = new Set<Element>()
  constructor(readonly callback: IntersectionObserverCallback) {
    instances.push(this)
  }
  observe(node: Element) {
    this.observed.add(node)
  }
  unobserve(node: Element) {
    this.observed.delete(node)
  }
  disconnect() {
    this.observed.clear()
  }
  takeRecords() {
    return []
  }
  enter(nodes: Element[]) {
    this.callback(
      nodes.map(
        (target) =>
          ({ target, isIntersecting: true }) as IntersectionObserverEntry
      ),
      this as unknown as IntersectionObserver
    )
  }
}

function property(id: string): CatalogProperty {
  return { id, name: `Bien ${id}`, status: "available", coverUrl: null }
}

const cards = () =>
  Array.from(document.querySelectorAll<HTMLElement>("[data-catalog-card]"))

// Les observateurs qui surveillent des cartes (le parallax des photos a les siens).
const cardObservers = () =>
  instances.filter((instance) =>
    [...instance.observed].some((node) => node.matches("[data-catalog-card]"))
  )

afterEach(() => {
  instances = []
  vi.unstubAllGlobals()
})

describe("calendrier", () => {
  test("le décalage d'une carte est borné : jamais plus de 0,24 s", () => {
    expect([0, 1, 2, 3, 4, 5, 11].map(cardDelay)).toEqual([
      0, 0.06, 0.12, 0.18, 0.24, 0.24, 0.24,
    ])
  })

  test("le délai part en variable CSS, arrondi au centième", () => {
    expect(enterDelay(0.48 + 0.18)).toEqual({ "--enter-delay": "0.66s" })
  })
})

describe("useChangeVersion", () => {
  test("0 au premier rendu, puis +1 à chaque changement, rien sinon", () => {
    const { result, rerender } = renderHook(
      ({ value }) => useChangeVersion(value),
      { initialProps: { value: "12 sur 41" } }
    )
    expect(result.current).toBe(0)
    rerender({ value: "12 sur 41" })
    expect(result.current).toBe(0)
    rerender({ value: "24 sur 41" })
    expect(result.current).toBe(1)
    rerender({ value: "12 sur 41" })
    expect(result.current).toBe(2)
  })
})

describe("useEntranceObserver", () => {
  test("un seul observateur ; un lot reçoit les rangs 0, 1, 2… ; chaque élément n'entre qu'une fois", () => {
    vi.stubGlobal("IntersectionObserver", FakeObserver)
    const { result } = renderHook(() => useEntranceObserver())
    const [a, b, c] = ["a", "b", "c"].map(() => document.createElement("li"))
    const onEnter = vi.fn()

    for (const node of [a, b, c]) result.current.observe(node, onEnter)
    expect(instances).toHaveLength(1)

    instances[0].enter([a, b])
    expect(onEnter.mock.calls).toEqual([[0], [1]])
    expect([...instances[0].observed]).toEqual([c])

    // Un second lot repart de zéro ; un élément déjà entré n'est plus rappelé.
    instances[0].enter([a, c])
    expect(onEnter.mock.calls).toEqual([[0], [1], [0]])
  })

  test("sans IntersectionObserver, l'élément entre tout de suite", () => {
    vi.stubGlobal("IntersectionObserver", undefined)
    const { result } = renderHook(() => useEntranceObserver())
    const onEnter = vi.fn()
    result.current.observe(document.createElement("li"), onEnter)
    expect(onEnter).toHaveBeenCalledWith(0)
  })
})

describe("entrée des cartes", () => {
  test("cascade de la page : les cartes du premier rendu entrent avec leur délai, sans attendre l'écran", () => {
    vi.stubGlobal("IntersectionObserver", FakeObserver)
    render(
      <CatalogPropertyGrid
        properties={["p1", "p2"].map(property)}
        entrance="page"
        isRefetching={false}
        isBusy={false}
      />
    )
    expect(cards().map((card) => card.dataset.enter)).toEqual(["page", "page"])
    expect(cards()[1].style.getPropertyValue("--enter-delay")).toBe("0.54s")
    expect(cardObservers()).toHaveLength(0)
  })

  test("une page ajoutée : seules les nouvelles cartes attendent l'écran, les autres ne bougent pas", () => {
    vi.stubGlobal("IntersectionObserver", FakeObserver)
    const { rerender } = render(
      <CatalogPropertyGrid
        properties={["p1", "p2"].map(property)}
        entrance="page"
        isRefetching={false}
        isBusy={false}
      />
    )
    rerender(
      <CatalogPropertyGrid
        properties={["p1", "p2", "p3", "p4"].map(property)}
        entrance="page"
        isRefetching={false}
        isBusy={false}
      />
    )
    expect(cards().map((card) => card.dataset.enter)).toEqual([
      "page",
      "page",
      "wait",
      "wait",
    ])

    // Un seul observateur pour toute la grille, qui ne surveille que les nouvelles.
    expect(cardObservers()).toHaveLength(1)
    const [observer] = cardObservers()
    expect([...observer.observed]).toEqual([cards()[2], cards()[3]])

    act(() => observer.enter([cards()[2], cards()[3]]))
    expect(cards().map((card) => card.dataset.enter)).toEqual([
      "page",
      "page",
      "play",
      "play",
    ])
    expect(cards()[3].style.getPropertyValue("--enter-delay")).toBe("0.06s")
  })
})

import { act, render, screen } from "@testing-library/react"
import { useState } from "react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { PhotoUploader } from "../photo-uploader"
import type { PhotoItem, PhotoUploaderLabels } from "../types"

// Swapy lit les positions de la page (absentes de jsdom) : un faux suffit, ces tests ne glissent rien.
vi.mock("swapy", () => ({
  createSwapy: vi.fn(() => ({
    onSwapStart: vi.fn(),
    onSwap: vi.fn(),
    onSwapEnd: vi.fn(),
    enable: vi.fn(),
    update: vi.fn(),
    destroy: vi.fn(),
  })),
}))

const LABELS: PhotoUploaderLabels = {
  dropTitle: "Cliquez ou glissez vos photos ici",
  dropPaste: "Vous pouvez aussi coller vos photos dans la zone",
  dropFormats: "JPG · PNG · 500 Ko maximum par photo",
  dropFull: "Maximum atteint",
  title: "Photos du bien",
  count: (count) => `${count} photo${count > 1 ? "s" : ""}`,
  reorderHint: "· glissez pour réordonner",
  previousPage: "Photos précédentes",
  nextPage: "Photos suivantes",
  cover: "Couverture",
  remove: (name) => `Retirer ${name}`,
  photo: (name, position, total) => `Photo ${position} sur ${total} : ${name}`,
  moved: (name, position, total) =>
    `${name} en position ${position} sur ${total}`,
  rejected: {
    type: (name) => `${name} : format refusé`,
    size: (name) => `${name} : trop lourde`,
    count: (name) => `${name} : maximum atteint`,
    duplicate: (name) => `${name} : déjà ajoutée`,
    other: (name) => `${name} : refusé`,
  },
  rejectedMore: (count) => `et ${count} autres`,
}

const RULES = {
  accept: ["image/jpeg", "image/png"],
  maxFileSize: 500 * 1024,
  maxFiles: 30,
}

const photos = (count: number): PhotoItem[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `p${index + 1}`,
    name: `p${index + 1}.jpg`,
    url: `blob:test/${index + 1}`,
  }))

function Harness({
  count,
  pageRows,
  pageSize,
}: {
  count: number
  pageRows?: number
  pageSize?: number
}) {
  const [value, setValue] = useState<PhotoItem[]>(photos(count))
  return (
    <PhotoUploader
      {...RULES}
      value={value}
      onChange={setValue}
      labels={LABELS}
      pageRows={pageRows}
      pageSize={pageSize}
    />
  )
}

// La grille, telle que le navigateur la mesure (jsdom ne calcule aucune mise en page) : `tracks` colonnes de 176 px dans une
// grille de `width` px. Seule la grille (le groupe nommé par le titre) est truquée ; le reste lit le vrai style.
let layout = { tracks: 3, width: 686 }
function stubGridLayout() {
  const real = window.getComputedStyle.bind(window)
  vi.spyOn(window, "getComputedStyle").mockImplementation((element, pseudo) => {
    const style = real(element, pseudo)
    const isGrid =
      element instanceof HTMLElement &&
      element.getAttribute("role") === "group" &&
      element.hasAttribute("aria-labelledby")
    if (!isGrid) return style
    return new Proxy(style, {
      get(target, property) {
        if (property === "gridTemplateColumns") {
          return Array.from({ length: layout.tracks }, () => "176px").join(" ")
        }
        const value = Reflect.get(target, property)
        return typeof value === "function" ? value.bind(target) : value
      },
    })
  })
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    configurable: true,
    get(this: HTMLElement) {
      return this.hasAttribute("aria-labelledby") ? layout.width : 0
    },
  })
}

// jsdom n'a pas `ResizeObserver` : un faux qui garde ses rappels, qu'un test déclenche pour simuler un changement de taille.
const observers: Array<() => void> = []
class FakeResizeObserver {
  constructor(private readonly callback: () => void) {}
  observe() {
    observers.push(this.callback)
  }
  unobserve() {}
  disconnect() {
    const index = observers.indexOf(this.callback)
    if (index !== -1) observers.splice(index, 1)
  }
}

const originalClientWidth = Object.getOwnPropertyDescriptor(
  HTMLElement.prototype,
  "clientWidth"
)

beforeEach(() => {
  layout = { tracks: 3, width: 686 }
  observers.length = 0
  vi.stubGlobal("ResizeObserver", FakeResizeObserver)
  vi.stubGlobal(
    "URL",
    Object.assign(URL, {
      createObjectURL: vi.fn(() => "blob:test"),
      revokeObjectURL: vi.fn(),
    })
  )
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  if (originalClientWidth) {
    Object.defineProperty(
      HTMLElement.prototype,
      "clientWidth",
      originalClientWidth
    )
  }
})

const shown = () => screen.getAllByRole("group", { name: /^Photo \d+ sur/ })
const grid = () =>
  screen.getByRole("group", { name: LABELS.title, hidden: true })
const next = () => screen.getByRole("button", { name: LABELS.nextPage })
const previous = () => screen.getByRole("button", { name: LABELS.previousPage })

describe("pageRows : la page suit les colonnes que la grille trace", () => {
  test("quatre colonnes, deux rangées : 8 photos par page, la 9ᵉ passe sur la page suivante", () => {
    stubGridLayout()
    layout = { tracks: 4, width: 806 }

    render(<Harness count={9} pageRows={2} pageSize={6} />)

    expect(shown()).toHaveLength(8)
    expect(next()).toBeEnabled()
    expect(previous()).toBeDisabled()
  })

  test("7 photos dans quatre colonnes : toutes tiennent sur la page, rien à feuilleter (la carte en plus)", () => {
    stubGridLayout()
    layout = { tracks: 4, width: 806 }

    render(<Harness count={7} pageRows={2} pageSize={6} />)

    expect(shown()).toHaveLength(7)
    expect(next()).toBeDisabled()
    expect(previous()).toBeDisabled()
  })

  test.each([
    [2, 4],
    [3, 6],
    [5, 10],
    [7, 14],
  ])("%i colonnes : %i photos par page", (tracks, perPage) => {
    stubGridLayout()
    layout = { tracks, width: 900 }

    render(<Harness count={20} pageRows={2} pageSize={6} />)

    expect(shown()).toHaveLength(perPage)
  })

  test("sans mise en page mesurable (jsdom, rendu serveur) : les colonnes de départ, tirées de `pageSize`", () => {
    // Aucune grille truquée : `gridTemplateColumns` est vide, la mesure échoue.
    render(<Harness count={9} pageRows={2} pageSize={6} />)

    // 6 photos par page, 2 rangées : 3 colonnes.
    expect(shown()).toHaveLength(6)
  })

  test("sans `pageRows`, la taille de page reste celle donnée, quelle que soit la grille", () => {
    stubGridLayout()
    layout = { tracks: 5, width: 974 }

    render(<Harness count={20} pageSize={6} />)

    expect(shown()).toHaveLength(6)
    expect(grid().style.getPropertyValue("--photo-gap")).toBe("")
  })

  test("quand la largeur change, la page est recalculée : de 5 à 3 colonnes, 10 photos puis 6", () => {
    stubGridLayout()
    layout = { tracks: 5, width: 974 }
    render(<Harness count={20} pageRows={2} pageSize={6} />)
    expect(shown()).toHaveLength(10)

    layout = { tracks: 3, width: 526 }
    act(() => {
      for (const callback of [...observers]) callback()
    })

    expect(shown()).toHaveLength(6)
  })
})

describe("--photo-gap : l'écart mesuré entre deux colonnes, repris entre les rangées", () => {
  test("la largeur restante est répartie : (806 − 4 × 176) / 3 = 34 px", () => {
    stubGridLayout()
    layout = { tracks: 4, width: 806 }

    render(<Harness count={7} pageRows={2} pageSize={6} />)

    expect(grid().style.getPropertyValue("--photo-gap")).toBe("34px")
  })

  test("trois colonnes dans 686 px : 79 px (c'est à l'habillage de le plafonner entre les rangées)", () => {
    stubGridLayout()
    layout = { tracks: 3, width: 686 }

    render(<Harness count={7} pageRows={2} pageSize={6} />)

    expect(grid().style.getPropertyValue("--photo-gap")).toBe("79px")
  })

  test("une seule colonne : pas d'écart à répartir, la variable n'est pas posée", () => {
    stubGridLayout()
    layout = { tracks: 1, width: 270 }

    render(<Harness count={3} pageRows={2} pageSize={6} />)

    expect(grid().style.getPropertyValue("--photo-gap")).toBe("")
  })
})

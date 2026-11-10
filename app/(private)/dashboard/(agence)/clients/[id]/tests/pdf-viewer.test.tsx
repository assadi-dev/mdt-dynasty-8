import { act, fireEvent, render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

// PDF.js (worker, canevas) ne tourne pas dans jsdom : `react-pdf` est simulé. `Document` « charge » le PDF (ou
// échoue, selon `pdf`) ; `Page` dit sa largeur, ce qui suffit à vérifier le zoom et l'ajustement.
const pdf = vi.hoisted(() => ({ numPages: 3, fails: false }))
vi.mock("react-pdf", () => ({
  pdfjs: { GlobalWorkerOptions: {} },
  Document: ({
    children,
    error,
    onLoadSuccess,
  }: {
    children: React.ReactNode
    error: React.ReactNode
    onLoadSuccess: (document: { numPages: number }) => void
  }) => {
    if (pdf.fails) return <>{error}</>
    // Le chargement aboutit après le premier rendu, comme avec le vrai.
    queueMicrotask(() => onLoadSuccess({ numPages: pdf.numPages }))
    return <div>{children}</div>
  },
  Page: ({
    pageNumber,
    width,
    onLoadSuccess,
  }: {
    pageNumber: number
    width: number
    onLoadSuccess?: (page: {
      originalWidth: number
      originalHeight: number
    }) => void
  }) => {
    onLoadSuccess?.({ originalWidth: 595, originalHeight: 842 })
    return <canvas data-testid={`page-${pageNumber}`} data-width={width} />
  },
}))

import { PdfViewer } from "../components/viewer/pdf-viewer"

// La zone qui défile fait 600 px : une page « ajustée » en prend 576 (12 px de marge de chaque côté).
const AREA_WIDTH = 600
const FIT = AREA_WIDTH - 24

beforeEach(() => {
  pdf.numPages = 3
  pdf.fails = false
  // jsdom ne défile pas (pas d'`Element.scrollTo`), ne mesure rien : la zone « mesure » 600 px, et chaque page est
  // « à l'écran » (donc dessinée).
  Element.prototype.scrollTo = vi.fn()
  globalThis.ResizeObserver = class {
    constructor(private callback: ResizeObserverCallback) {}
    observe() {
      this.callback(
        [{ contentRect: { width: AREA_WIDTH } } as ResizeObserverEntry],
        this as unknown as ResizeObserver
      )
    }
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
  globalThis.IntersectionObserver = class {
    constructor(private callback: IntersectionObserverCallback) {}
    observe() {
      this.callback(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        this as unknown as IntersectionObserver
      )
    }
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return []
    }
  } as unknown as typeof IntersectionObserver
})

async function renderViewer() {
  const view = render(
    <PdfViewer url="/api/v1/media?key=a.pdf" title="Mandat" />
  )
  await screen.findByText("Page 1 / 3")
  return view
}

const level = () => screen.getByRole("status").textContent
const pageWidth = (n: number) =>
  Number(screen.getByTestId(`page-${n}`).getAttribute("data-width"))
const area = () =>
  screen.getByRole("region", { name: "Aperçu du document Mandat" })
const button = (name: string) => screen.getByRole("button", { name })

describe("le lecteur PDF", () => {
  test("les pages se suivent, ajustées à la largeur de la zone, avec la page courante et le zoom dans la barre", async () => {
    await renderViewer()

    expect(
      screen.getByRole("toolbar", { name: "Outils du lecteur PDF" })
    ).toBeInTheDocument()
    expect(level()).toBe("100 %")
    for (const n of [1, 2, 3]) expect(pageWidth(n)).toBe(FIT)
    expect(screen.queryByTestId("page-4")).not.toBeInTheDocument()
  })

  test("« Zoomer » et « Dézoomer » avancent de 25 % et agrandissent toutes les pages", async () => {
    await renderViewer()

    fireEvent.click(button("Zoomer"))
    expect(level()).toBe("125 %")
    expect(pageWidth(1)).toBe(Math.round(FIT * 1.25))
    expect(pageWidth(3)).toBe(Math.round(FIT * 1.25))

    fireEvent.click(button("Dézoomer"))
    fireEvent.click(button("Dézoomer"))
    expect(level()).toBe("75 %")
    expect(pageWidth(1)).toBe(Math.round(FIT * 0.75))
  })

  test("« Ajuster à la largeur » revient à 100 %", async () => {
    await renderViewer()
    fireEvent.click(button("Zoomer"))
    fireEvent.click(button("Zoomer"))

    fireEvent.click(button("Ajuster à la largeur"))

    expect(level()).toBe("100 %")
    expect(pageWidth(1)).toBe(FIT)
  })

  test("le zoom a des bornes : 50 % et 300 %, les boutons se désactivent", async () => {
    await renderViewer()

    for (let i = 0; i < 10; i++) fireEvent.click(button("Zoomer"))
    expect(level()).toBe("300 %")
    expect(button("Zoomer")).toBeDisabled()
    expect(button("Dézoomer")).toBeEnabled()

    for (let i = 0; i < 20; i++) fireEvent.click(button("Dézoomer"))
    expect(level()).toBe("50 %")
    expect(button("Dézoomer")).toBeDisabled()
    expect(button("Zoomer")).toBeEnabled()
  })

  test("au clavier, sur la zone : + zoome, − dézoome, 0 ajuste", async () => {
    await renderViewer()

    fireEvent.keyDown(area(), { key: "+" })
    fireEvent.keyDown(area(), { key: "+" })
    expect(level()).toBe("150 %")
    fireEvent.keyDown(area(), { key: "-" })
    expect(level()).toBe("125 %")
    fireEvent.keyDown(area(), { key: "0" })
    expect(level()).toBe("100 %")
    // Une autre touche ne change rien (les flèches défilent, nativement).
    fireEvent.keyDown(area(), { key: "ArrowDown" })
    expect(level()).toBe("100 %")
  })

  test("Ctrl + molette zoome (le pincement du pavé tactile arrive ainsi) ; la molette seule défile", async () => {
    await renderViewer()

    fireEvent.wheel(area(), { deltaY: -100 })
    expect(level()).toBe("100 %")

    fireEvent.wheel(area(), { deltaY: -100, ctrlKey: true })
    expect(level()).toBe("128 %")
    fireEvent.wheel(area(), { deltaY: 100, ctrlKey: true })
    expect(level()).toBe("100 %")
  })

  test("un PDF qui ne s'ouvre pas : un message, et la barre est désactivée", async () => {
    pdf.fails = true
    render(<PdfViewer url="/api/v1/media?key=a.pdf" title="Mandat" />)

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Impossible d'afficher ce PDF."
    )
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Ouvrez-le dans un onglet pour le lire."
    )
    expect(button("Zoomer")).toBeDisabled()
    expect(button("Dézoomer")).toBeDisabled()
    expect(button("Ajuster à la largeur")).toBeDisabled()
  })

  test("un PDF d'une seule page", async () => {
    pdf.numPages = 1
    render(<PdfViewer url="/api/v1/media?key=a.pdf" title="Mandat" />)

    expect(await screen.findByText("Page 1 / 1")).toBeInTheDocument()
    expect(screen.queryByTestId("page-2")).not.toBeInTheDocument()
  })

  test("la zone a un intitulé et se focalise (clavier)", async () => {
    await renderViewer()
    await act(async () => area().focus())
    expect(area()).toHaveFocus()
  })
})

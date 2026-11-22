"use client"

import "react-pdf/dist/Page/AnnotationLayer.css"
import "react-pdf/dist/Page/TextLayer.css"

import { TriangleAlertIcon } from "lucide-react"
import { useEffect, useState, type KeyboardEvent } from "react"
import { Document, Page, pdfjs } from "react-pdf"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { CLIENT_DOCUMENT } from "@/constants/client-document"

import { useElementWidth } from "../../hooks/use-element-width"
import { usePdfZoom } from "../../hooks/use-pdf-zoom"
import { toPdfPixelRatio } from "../../services/client-documents.utils"
import { PdfToolbar } from "./pdf-toolbar"

// Le worker de PDF.js, qui lit le PDF hors du fil principal. Il se règle **dans ce module**, celui qui rend `Document`
// et `Page` (la doc de react-pdf insiste : un autre fichier risque de se faire écraser par la valeur par défaut). Le
// chemin vient de `pdfjs-dist`, dépendance **directe** du projet (à la version exacte de celle de `react-pdf`) : sans
// elle, pnpm ne le rend pas visible depuis le code de l'app et le build de production échoue. Next en fait un fichier
// servi par l'app elle-même : aucun CDN.
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString()

const TEXTS = CLIENT_DOCUMENT.preview.pdf

// La marge autour des pages dans la zone qui défile (`p-3`, en px) : la largeur d'une page « ajustée » la retire.
const CONTENT_PADDING = 12
// Avant de connaître la première page : la hauteur d'une page A4 pour sa largeur (297 / 210).
const A4_RATIO = 297 / 210

// Un message à la place des pages : le chargement, ou l'échec (annoncé aux technologies d'assistance).
function PdfMessage({
  children,
  isError = false,
}: {
  children: React.ReactNode
  isError?: boolean
}) {
  return (
    <div
      role={isError ? "alert" : "status"}
      className="flex min-h-[40vh] w-full flex-col items-center justify-center gap-2 px-4 text-center text-sm text-muted-foreground"
    >
      {isError ? (
        <TriangleAlertIcon
          aria-hidden="true"
          className="size-6 text-danger-text"
        />
      ) : (
        <LoaderSpinner />
      )}
      {children}
    </div>
  )
}

// Un emplacement de page : sa taille est réservée d'avance (la largeur du zoom, la hauteur de la première page), si
// bien que le défilement ne saute pas ; la page ne se dessine que lorsqu'elle approche de l'écran (une
// longueur d'écran avant et après) et se libère en s'en éloignant, pour qu'un long PDF ne garde pas tous ses
// canevas en mémoire.
function PdfPageSlot({
  pageNumber,
  width,
  ratio,
  root,
  onRatio,
}: {
  pageNumber: number
  width: number
  ratio: number
  root: HTMLElement | null
  onRatio: (ratio: number) => void
}) {
  const [slot, setSlot] = useState<HTMLDivElement | null>(null)
  const [isNear, setIsNear] = useState(pageNumber === 1)

  useEffect(() => {
    if (!slot || !root) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry) setIsNear(entry.isIntersecting)
      },
      { root, rootMargin: "100% 0px" }
    )
    observer.observe(slot)
    return () => observer.disconnect()
  }, [slot, root])

  const height = Math.round(width * ratio)

  return (
    <div
      ref={setSlot}
      data-pdf-page={pageNumber}
      style={{ width, height }}
      className="shrink-0 bg-white shadow-lux-nav"
    >
      {isNear ? (
        <Page
          pageNumber={pageNumber}
          width={width}
          devicePixelRatio={toPdfPixelRatio(
            width,
            height,
            window.devicePixelRatio || 1
          )}
          loading={null}
          onLoadSuccess={
            pageNumber === 1
              ? (page) => onRatio(page.originalHeight / page.originalWidth)
              : undefined
          }
        />
      ) : null}
    </div>
  )
}

// Le lecteur PDF de l'aperçu d'un document : les pages à la suite dans une zone qui défile, et une barre avec la page
// courante et le zoom. **Responsive** : une page « ajustée » prend la largeur de la zone (mesurée en continu : la
// fenêtre se redimensionne, l'écran pivote) ; zoomer l'agrandit à partir de là et la zone défile dans les deux sens.
// Zoom : boutons, « + », « − » et « 0 » quand la zone a le focus, Ctrl / ⌘ + molette (pavé tactile compris), pincement
// à deux doigts (`usePdfZoom`). Le texte reste sélectionnable (couche de texte de PDF.js).
//
// Ce module charge PDF.js, qui ne tourne que dans le navigateur : l'aperçu l'importe par `next/dynamic` sans rendu
// serveur. Le fichier vient de la route des médias (session exigée), lu par morceaux (`Range`).
export function PdfViewer({ url, title }: { url: string; title: string }) {
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null)
  const [content, setContent] = useState<HTMLDivElement | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [ratio, setRatio] = useState(A4_RATIO)
  const [currentPage, setCurrentPage] = useState(1)

  const available = useElementWidth(scroller)
  const zoom = usePdfZoom(scroller, content)

  const fitWidth = Math.max(0, available - CONTENT_PADDING * 2)
  const pageWidth = Math.round(fitWidth * zoom.zoom)
  // Pas de pages avant la première mesure : elles se dessineraient à 0 px, puis encore à la bonne largeur.
  const shownPages = fitWidth > 0 ? pageCount : 0

  // La page courante : la dernière dont le haut a passé le tiers supérieur de la zone.
  function trackPage() {
    if (!scroller) return
    const line =
      scroller.getBoundingClientRect().top + scroller.clientHeight / 3
    let current = 1
    for (const page of scroller.querySelectorAll<HTMLElement>(
      "[data-pdf-page]"
    )) {
      if (page.getBoundingClientRect().top > line) break
      current = Number(page.dataset.pdfPage)
    }
    setCurrentPage(current)
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (event.key === "+" || event.key === "=") zoom.zoomIn()
    else if (event.key === "-") zoom.zoomOut()
    else if (event.key === "0") zoom.fit()
    else return
    event.preventDefault()
  }

  return (
    <div className="flex max-w-full min-w-0 flex-col">
      <PdfToolbar
        page={currentPage}
        pageCount={shownPages}
        zoom={zoom.zoom}
        canZoomIn={zoom.canZoomIn}
        canZoomOut={zoom.canZoomOut}
        onZoomIn={zoom.zoomIn}
        onZoomOut={zoom.zoomOut}
        onFit={zoom.fit}
      />
      {/* `w-0 min-w-full` : la zone prend la largeur de la fenêtre, **sans** que ses pages en fassent partie. La fenêtre est
          une grille CSS, dont les cellules grandissent avec leur contenu : sans ceci, zoomer élargissait la zone, donc
          la largeur « à ajuster » mesurée, donc les pages, en boucle (la page sortait de la fenêtre).
          `touch-action: pan-x pan-y` : un doigt fait défiler, mais le navigateur ne zoome pas toute la page au pincement
          (c'est `usePdfZoom` qui le gère). */}
      <div
        ref={setScroller}
        role="region"
        aria-label={CLIENT_DOCUMENT.preview.pdfTitle(title)}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onScroll={trackPage}
        className="relative h-[60vh] w-0 min-w-full touch-pan-x touch-pan-y overflow-auto overscroll-contain focus-visible:shadow-lux-focus focus-visible:outline-none"
      >
        <div
          ref={setContent}
          className="flex w-max min-w-full flex-col items-center p-3"
        >
          <Document
            file={url}
            suspense={false}
            loading={<PdfMessage>{TEXTS.loading}</PdfMessage>}
            error={
              <PdfMessage isError>
                {TEXTS.error}
                <span className="text-xs">{TEXTS.errorHint}</span>
              </PdfMessage>
            }
            noData={<PdfMessage isError>{TEXTS.error}</PdfMessage>}
            onLoadSuccess={({ numPages }) => setPageCount(numPages)}
            externalLinkTarget="_blank"
            externalLinkRel="noopener noreferrer nofollow"
            className="flex w-full flex-col items-center gap-3"
          >
            {Array.from({ length: shownPages }, (_, index) => (
              <PdfPageSlot
                key={index + 1}
                pageNumber={index + 1}
                width={pageWidth}
                ratio={ratio}
                root={scroller}
                onRatio={setRatio}
              />
            ))}
          </Document>
        </div>
      </div>
    </div>
  )
}

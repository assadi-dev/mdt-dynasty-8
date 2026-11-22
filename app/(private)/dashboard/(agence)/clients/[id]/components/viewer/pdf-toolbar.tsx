"use client"

import { MaximizeIcon, ZoomInIcon, ZoomOutIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { CLIENT_DOCUMENT } from "@/constants/client-document"

const TEXTS = CLIENT_DOCUMENT.preview.pdf

// Les boutons de la barre : discrets, aux couleurs lux, 28 px (une cible de toucher raisonnable sur mobile, la barre
// ne passe pas à la ligne).
const TOOL =
  "text-muted-foreground hover:bg-foreground/8 hover:text-foreground disabled:opacity-40 dark:hover:bg-foreground/8"

// La barre du lecteur PDF : à gauche la page où l'on est (« Page 2 / 5 »), à droite le zoom — « − », le niveau
// (« 125 % », annoncé à chaque changement), « + » et « Ajuster à la largeur ». Elle ne sait rien du PDF : le lecteur
// lui donne l'état et les actions. Tout est désactivé tant que le document n'est pas chargé.
export function PdfToolbar({
  page,
  pageCount,
  zoom,
  canZoomIn,
  canZoomOut,
  onZoomIn,
  onZoomOut,
  onFit,
}: {
  page: number
  pageCount: number
  zoom: number
  canZoomIn: boolean
  canZoomOut: boolean
  onZoomIn: () => void
  onZoomOut: () => void
  onFit: () => void
}) {
  const disabled = pageCount === 0

  return (
    <div
      role="toolbar"
      aria-label={TEXTS.toolbar}
      className="flex items-center justify-between gap-2 border-b border-foreground/12 px-3 py-1.5"
    >
      <span className="text-xs text-muted-foreground tabular-nums">
        {pageCount > 0 ? TEXTS.page(page, pageCount) : null}
      </span>

      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={TEXTS.zoomOut}
          title={TEXTS.zoomOut}
          disabled={disabled || !canZoomOut}
          onClick={onZoomOut}
          className={TOOL}
        >
          <ZoomOutIcon />
        </Button>
        <output
          aria-live="polite"
          className="min-w-[3.25rem] text-center text-xs font-semibold text-foreground tabular-nums"
        >
          {TEXTS.zoomLevel(Math.round(zoom * 100))}
        </output>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={TEXTS.zoomIn}
          title={TEXTS.zoomIn}
          disabled={disabled || !canZoomIn}
          onClick={onZoomIn}
          className={TOOL}
        >
          <ZoomInIcon />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={TEXTS.fit}
          title={TEXTS.fit}
          disabled={disabled}
          onClick={onFit}
          className={TOOL}
        >
          <MaximizeIcon />
        </Button>
      </div>
    </div>
  )
}

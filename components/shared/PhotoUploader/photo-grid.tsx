"use client"

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import {
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { useEnterStagger } from "./hooks/use-enter-stagger"
import { usePhotoGridMetrics } from "./hooks/use-photo-grid-metrics"
import { usePhotoPages } from "./hooks/use-photo-pages"
import { useSwapySort } from "./hooks/use-swapy-sort"
import { mergePageOrder, slotId } from "./photo-rules"
import { PhotoTile } from "./photo-tile"
import type {
  PhotoItem,
  PhotoUploaderClassNames,
  PhotoUploaderLabels,
} from "./types"

// L'écart entre deux vignettes d'un même lot à leur arrivée, en secondes.
const ENTER_STAGGER = 0.06

// La galerie : en tête le décompte et le rappel du glisser (à gauche) et les boutons « précédent » /
// « suivant » (à droite) ; dessous les vignettes d'une page, en grille. Les boutons sont là dès la première
// photo et se grisent selon la page : « précédent » sur la première, « suivant » sur la dernière (les deux
// quand tout tient sur une page).
//
// Chaque vignette est posée dans un emplacement (`data-swapy-slot`) : Swapy échange les photos entre
// emplacements. Il ne voit que la page affichée : `onReorder` rend l'ordre de toute la liste, le reste
// n'ayant pas bougé. D'une page à l'autre, on déplace une photo au clavier (flèches), qui la suit.
//
// Les vignettes qui arrivent (un lot déposé, une page) grandissent l'une après l'autre ; une photo qui
// part rétrécit avant de sortir de la liste (cf. `PhotoTile`).
//
// Au clavier, une vignette décalée d'un cran change de composant (React la déplace d'un emplacement à
// l'autre) : la galerie lui rend le focus, et annonce sa nouvelle position aux lecteurs d'écran.
//
// **Avec `pageRows`**, la page suit la place réellement disponible : la galerie mesure sa grille (cf.
// `usePhotoGridMetrics`) et montre autant de photos que de colonnes tracées × `pageRows` rangées, au lieu d'un nombre fixe.
// Une colonne de plus tient-elle dans la largeur ? Elle est ajoutée, avec ses photos. La largeur restante est partagée
// entre les colonnes (`justify-content: space-between` dans l'habillage, `BO_PHOTOS.grid`) ; l'écart qui en résulte est posé sur
// la grille (`--photo-gap`), et l'habillage le reprend entre les rangées, plafonné.
export function PhotoGrid({
  photos,
  pageSize,
  pageRows,
  labels,
  classNames,
  disabled = false,
  onReorder,
  onRemove,
  onMove,
}: {
  photos: PhotoItem[]
  // Le nombre de photos par page : au-delà, une page de plus. Avec `pageRows`, c'est celui d'avant la mesure (et sans mise
  // en page : jsdom, rendu serveur), dont on tire le nombre de colonnes de départ.
  pageSize: number
  // Le nombre de rangées par page : la page compte alors `colonnes mesurées × pageRows` photos.
  pageRows?: number
  labels: PhotoUploaderLabels
  classNames?: PhotoUploaderClassNames
  disabled?: boolean
  onReorder: (order: string[]) => void
  onRemove: (id: string) => void
  // Rend la nouvelle position (à partir de 0), ou `null` si la photo est déjà au bout.
  onMove: (id: string, offset: -1 | 1) => number | null
}) {
  const uid = useId()
  const titleId = `${uid}-title`
  const ids = photos.map((photo) => photo.id)
  // La grille mesurée : l'élément arrive par le ref de la grille (plus bas), qui fait rendre une seconde fois, avec la mesure.
  const [gridElement, setGridElement] = useState<HTMLDivElement | null>(null)
  const metrics = usePhotoGridMetrics(gridElement, {
    enabled: pageRows !== undefined,
    fallbackColumns:
      pageRows === undefined ? 1 : Math.max(1, Math.round(pageSize / pageRows)),
  })
  const photosPerPage =
    pageRows === undefined ? pageSize : metrics.columns * pageRows
  const pages = usePhotoPages({ ids, pageSize: photosPerPage })
  const start = pages.page * photosPerPage
  const pagePhotos = photos.slice(start, start + photosPerPage)
  const delays = useEnterStagger(
    pagePhotos.map((photo) => photo.id),
    ENTER_STAGGER
  )

  const { containerRef } = useSwapySort({
    ids: pagePhotos.map((photo) => photo.id),
    onReorder: (pageOrder) =>
      onReorder(mergePageOrder(ids, start, photosPerPage, pageOrder)),
    enabled: !disabled && pagePhotos.length > 1,
  })

  // Le ref de la grille : Swapy la saisit (`containerRef`) et la galerie la mesure.
  const gridRef = useCallback(
    (node: HTMLDivElement | null) => {
      containerRef.current = node
      setGridElement(node)
    },
    [containerRef]
  )

  const canReorder = !disabled && photos.length > 1
  const [announcement, setAnnouncement] = useState("")
  const focusRequest = useRef<string | null>(null)
  const tileId = (id: string) => `${uid}-photo-${id}`

  useLayoutEffect(() => {
    if (focusRequest.current === null) return
    document.getElementById(tileId(focusRequest.current))?.focus()
    focusRequest.current = null
  })

  function move(photo: PhotoItem, offset: -1 | 1) {
    if (!canReorder) return
    const position = onMove(photo.id, offset)
    if (position === null) return
    focusRequest.current = photo.id
    // Décalée au bord d'une page, la photo passe sur l'autre : la galerie la suit.
    pages.show(position)
    setAnnouncement(
      labels.moved(photo.name ?? photo.id, position + 1, photos.length)
    )
  }

  return (
    // `@container` : la largeur de la galerie, pas celle de la fenêtre, décide du nombre de colonnes (`BO_PHOTOS.grid`).
    <section className="@container flex flex-col gap-[18px]">
      <div
        className={cn(
          "flex items-center justify-between gap-3",
          classNames?.header
        )}
      >
        {/* Le titre ne se voit plus (le décompte le remplace) mais nomme toujours le groupe. */}
        <h3 id={titleId} className="sr-only">
          {labels.title}
        </h3>
        <p
          className={cn(
            "flex flex-wrap gap-x-2.5 text-[11.5px] text-muted-foreground",
            classNames?.meta
          )}
        >
          <span>{labels.count(photos.length)}</span>
          {canReorder ? <span>{labels.reorderHint}</span> : null}
        </p>
        {/* Marges négatives : les boutons, plus hauts que le texte, ne changent pas la hauteur de
            l'en-tête. */}
        <div className="-my-1 flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            aria-label={labels.previousPage}
            title={labels.previousPage}
            disabled={!pages.hasPrevious}
            onClick={pages.previous}
            className={cn(
              "size-[22px] rounded-[7px] p-0",
              classNames?.pagerButton
            )}
          >
            <ChevronLeftIcon aria-hidden="true" className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            aria-label={labels.nextPage}
            title={labels.nextPage}
            disabled={!pages.hasNext}
            onClick={pages.next}
            className={cn(
              "size-[22px] rounded-[7px] p-0",
              classNames?.pagerButton
            )}
          >
            <ChevronRightIcon aria-hidden="true" className="size-3.5" />
          </Button>
        </div>
      </div>

      <div
        ref={gridRef}
        role="group"
        aria-labelledby={titleId}
        // L'écart mesuré entre deux colonnes, que l'habillage reprend entre les rangées (`--photo-gap`).
        style={
          metrics.gap === null
            ? undefined
            : ({ "--photo-gap": `${metrics.gap}px` } as CSSProperties)
        }
        className={cn(
          "grid grid-cols-2 gap-3 sm:grid-cols-3",
          classNames?.grid
        )}
      >
        {pagePhotos.map((photo, index) => (
          <div
            key={slotId(index)}
            data-swapy-slot={slotId(index)}
            className={cn(
              "aspect-square rounded-[10px] transition-shadow data-[swapy-highlighted]:ring-2 data-[swapy-highlighted]:ring-ring/60",
              classNames?.slot
            )}
          >
            <PhotoTile
              key={photo.id}
              domId={tileId(photo.id)}
              photo={photo}
              position={start + index + 1}
              total={photos.length}
              enterDelay={delays.get(photo.id)}
              labels={labels}
              classNames={classNames}
              onRemove={() => onRemove(photo.id)}
              onMove={(offset) => move(photo, offset)}
            />
          </div>
        ))}
      </div>

      <p aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </p>
    </section>
  )
}

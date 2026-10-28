"use client"

import { ImageIcon, StarIcon, XIcon } from "lucide-react"
import { motion } from "motion/react"
import { useRef, useState, type KeyboardEvent } from "react"

import { Button } from "@/components/ui/button"
import { EASE_OUT } from "@/lib/animation"
import { cn } from "@/lib/utils"

import type {
  PhotoItem,
  PhotoUploaderClassNames,
  PhotoUploaderLabels,
} from "./types"

// L'entrée d'une vignette : elle grandit de 0 à 1. Son retard (`enterDelay`) échelonne l'arrivée d'un lot.
const ENTER = { duration: 0.35, ease: EASE_OUT } as const
// Son retrait : elle rétrécit jusqu'à 0, puis seulement la photo sort de la liste.
const LEAVE = { duration: 0.25, ease: EASE_OUT } as const

// Une vignette de la galerie : l'image, la pastille « Couverture » sur la première, la croix de retrait.
//
// Deux éléments imbriqués, parce que deux bibliothèques y touchent :
// - l'extérieur (`data-swapy-item`) est celui que Swapy déplace et transforme pendant un glissement ;
// - l'intérieur est la vignette elle-même, que Motion fait grandir à l'entrée et rétrécir au retrait. Il
//   porte aussi le cadre, le focus et le nom accessible : c'est lui qui s'agrandit, bordure comprise.
//
// La croix est exclue du glissement (`data-swapy-no-drag`), sinon le clic dessus commencerait à glisser
// la photo. Elle ne retire pas la photo d'un coup : la vignette rétrécit d'abord (`isRemoving`), la
// photo sort de la liste à la fin de l'animation. La vignette reste en place pendant ce temps, si bien
// que Swapy ne voit pas sa structure changer en plein retrait.
//
// Sa structure ne dépend ni de sa position ni de la présence d'une image : Swapy anime les éléments de
// chaque vignette en les associant par rang avant / après l'échange, et plante si une vignette n'a plus
// les mêmes éléments (la pastille « Couverture » est donc toujours là, masquée hors de la première).
//
// Au clavier, la vignette prend le focus et les flèches gauche / droite la décalent d'un cran : le
// glisser-déposer ne doit pas être le seul moyen de réordonner.
export function PhotoTile({
  domId,
  photo,
  position,
  total,
  enterDelay,
  labels,
  classNames,
  onRemove,
  onMove,
}: {
  domId: string
  photo: PhotoItem
  // À partir de 1 dans toute la liste (pas dans la page) ; la première est la couverture.
  position: number
  total: number
  // Présent : la vignette vient d'arriver et entre avec ce retard (en secondes). Absent : elle était déjà
  // là (déplacée d'un emplacement à l'autre), elle s'affiche sans animation.
  enterDelay?: number
  labels: PhotoUploaderLabels
  classNames?: PhotoUploaderClassNames
  onRemove: () => void
  onMove: (offset: -1 | 1) => void
}) {
  const name = photo.name ?? photo.id
  const isCover = position === 1
  const [isRemoving, setIsRemoving] = useState(false)
  const removed = useRef(false)

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    // Seulement quand la vignette elle-même a le focus : pas depuis la croix.
    if (event.target !== event.currentTarget) return
    if (event.key === "ArrowLeft") onMove(-1)
    else if (event.key === "ArrowRight") onMove(1)
    else return
    event.preventDefault()
  }

  // La fin de l'animation de retrait fait sortir la photo, une seule fois.
  function onAnimationComplete() {
    if (!isRemoving || removed.current) return
    removed.current = true
    onRemove()
  }

  return (
    <div data-swapy-item={photo.id} className="group/item size-full">
      <motion.div
        id={domId}
        data-cover={isCover || undefined}
        role="group"
        tabIndex={0}
        aria-label={labels.photo(name, position, total)}
        onKeyDown={onKeyDown}
        initial={enterDelay === undefined ? false : { scale: 0 }}
        animate={{ scale: isRemoving ? 0 : 1 }}
        transition={isRemoving ? LEAVE : { ...ENTER, delay: enterDelay ?? 0 }}
        onAnimationComplete={onAnimationComplete}
        className={cn(
          "relative size-full cursor-grab touch-manipulation overflow-hidden rounded-[10px] border border-border bg-muted outline-none select-none group-data-[swapy-dragging]/item:opacity-60 group-data-[swapy-dragging]/item:shadow-lg focus-visible:ring-3 focus-visible:ring-ring/50 active:cursor-grabbing",
          isRemoving && "pointer-events-none",
          classNames?.tile,
          isCover && classNames?.tileCover
        )}
      >
        {photo.url ? (
          // Image du navigateur (aperçu local ou `/api/v1/media?key=`) : `next/image` n'a rien à optimiser ici.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo.url}
            alt=""
            draggable={false}
            className="absolute inset-0 size-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center">
            <ImageIcon
              aria-hidden="true"
              className="size-6 text-muted-foreground"
            />
          </div>
        )}

        <div className="relative flex items-start justify-between gap-1.5 p-[7px]">
          <span
            className={cn(
              isCover ? "inline-flex" : "hidden",
              "items-center gap-1 rounded-full bg-primary px-2 py-[3px] text-[10px] leading-3 font-semibold text-primary-foreground",
              classNames?.coverPill
            )}
          >
            <StarIcon aria-hidden="true" className="size-[11px]" />
            {labels.cover}
          </span>
          <Button
            type="button"
            variant="ghost"
            data-swapy-no-drag
            aria-label={labels.remove(name)}
            disabled={isRemoving}
            onClick={() => setIsRemoving(true)}
            className={cn(
              "ml-auto size-[26px] rounded-full border border-border bg-background/85 p-0 text-foreground hover:bg-background",
              classNames?.remove
            )}
          >
            <XIcon aria-hidden="true" className="size-3.5" />
          </Button>
        </div>
      </motion.div>
    </div>
  )
}

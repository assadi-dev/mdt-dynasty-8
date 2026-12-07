"use client"

import { cn } from "cn"

import { PropertyPhoto } from "@/app/(public)/catalog/components/property-photo"
import { CATALOG } from "@/constants/catalog"
import type { CatalogPropertyPhoto } from "@/features/properties/dto/schema"

const TEXTS = CATALOG.property.gallery

// Le rail de vignettes de la galerie : **vertical** à droite de la photo principale à partir de `md` (cinq cases de même
// hauteur, qui remplissent la hauteur de la photo), **horizontal** sous elle sur mobile (cinq cases sur la largeur ; la
// rangée défile au doigt si elle déborde, avec aimantation). Chaque vignette affiche sa photo en grand (`aria-pressed` :
// celle qui est affichée). Quand le bien a plus de photos que le rail, la dernière vignette porte « +N » (N = les photos
// au-delà des quatre vignettes pleines) et ouvre la visionneuse, où l'on fait défiler toutes les photos.
//
// Clé = id du média : une vignette garde son élément d'un rendu à l'autre (`data-catalog-thumb`).
export function PropertyPhotoRail({
  name,
  photos,
  total,
  hidden,
  selected,
  onSelect,
  onMore,
}: {
  name: string
  // Les photos du rail (les premières du bien, `PHOTO_RAIL_SIZE` au plus).
  photos: CatalogPropertyPhoto[]
  total: number
  // Le N de « +N » sur la dernière vignette, 0 sans indicateur.
  hidden: number
  selected: number
  onSelect: (index: number) => void
  // La dernière vignette « +N » : ouvre la visionneuse sur sa photo.
  onMore: (index: number) => void
}) {
  return (
    <ul
      aria-label={TEXTS.thumbnails}
      className="flex snap-x snap-mandatory [scrollbar-width:none] gap-2 overflow-x-auto md:grid md:snap-none md:grid-rows-5 md:gap-3 md:overflow-visible"
    >
      {photos.map((photo, index) => {
        const isMore = hidden > 0 && index === photos.length - 1
        const isSelected = !isMore && index === selected
        return (
          <li
            key={photo.id}
            data-catalog-thumb
            className="relative aspect-[4/3] w-[calc((100%-2rem)/5)] shrink-0 snap-start md:aspect-auto md:min-h-0 md:w-full"
          >
            <button
              type="button"
              onClick={() => (isMore ? onMore(index) : onSelect(index))}
              aria-label={
                isMore ? TEXTS.moreLabel(total) : TEXTS.show(index + 1, total)
              }
              aria-pressed={isMore ? undefined : isSelected}
              className={cn(
                "group absolute inset-0 overflow-hidden rounded-md border bg-secondary transition-colors focus-visible:shadow-lux-focus focus-visible:outline-none motion-reduce:transition-none",
                isSelected
                  ? "border-tint"
                  : "border-foreground/12 hover:border-line"
              )}
            >
              <PropertyPhoto
                src={photo.url}
                alt={TEXTS.alt(name, index + 1, total)}
                sizes="(min-width: 1024px) 160px, (min-width: 768px) 136px, 20vw"
                className={cn(
                  "transition-opacity motion-reduce:transition-none",
                  !isSelected && !isMore && "opacity-70 group-hover:opacity-100"
                )}
              />
              {isMore && (
                <span
                  aria-hidden
                  className="dark absolute inset-0 grid place-items-center bg-background/65 font-lux text-2xl font-light text-foreground sm:text-[28px]"
                >
                  {TEXTS.more(hidden)}
                </span>
              )}
            </button>
          </li>
        )
      })}
    </ul>
  )
}

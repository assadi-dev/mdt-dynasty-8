import { cn } from "cn"

import { VISIBLE_WITHOUT_JS } from "@/app/(public)/catalog/lib/visible-without-js"
import { RevealItem } from "@/components/shared/Motion/reveal"
import type { FeaturedProperty } from "@/features/featured-properties/dto/schema"

import { FeaturedPropertyCard } from "./featured-property-card"
import { PropertyThumbnailCard } from "./property-thumbnail-card"

// Hauteur d'une vignette dès `sm` : une colonne a une grande (330) et une petite (266), l'autre l'inverse.
// Écrites en entier : Tailwind ne lit que des classes complètes.
const TALL = "sm:flex-[330_1_0%]"
const SHORT = "sm:flex-[266_1_0%]"
const COLUMN_HEIGHTS = [
  [TALL, SHORT],
  [SHORT, TALL],
] as const

// Chaque carte entière (bordure, photo, pied, pastilles) arrive un peu plus bas et un peu plus petite, en plus du
// fondu, puis se pose à `translate 0` et à l'échelle 1. 0.95 se lit sans que la grande carte (656 px) ne rétrécisse
// de plus d'une trentaine de pixels : en dessous, l'arrivée devient un « pop ». Sans JavaScript,
// `VISIBLE_WITHOUT_JS` (`transform-none!`) retire aussi l'échelle ; en mouvement réduit, `MotionConfig` ne garde que
// le fondu.
//
// La grande carte monte de 24 px. Les quatre vignettes, deux fois plus petites, partent moins bas : 16 px, un
// translate léger mais qui se voit (à 1 px, essayé d'abord, il était imperceptible et seuls l'échelle et le fondu
// restaient). Pour qu'elles montent comme la grande, passer `THUMBNAIL_FROM.y` à 24.
const HERO_FROM = { y: 24, scale: 0.95 }
const THUMBNAIL_FROM = { y: 16, scale: 0.95 }
const ENTER = VISIBLE_WITHOUT_JS

// La mosaïque (maquette `M7QSV4`) : la grande carte, puis deux colonnes de vignettes décalées. L'ordre est celui
// du back-office : 1ᵉʳ = grande carte, 2ᵉ et 3ᵉ = colonne de gauche, 4ᵉ et 5ᵉ = colonne de droite. **La mosaïque s'affiche
// dès `sm`** (11/11/2026 ; la section est masquée en dessous) : la grande carte à gauche, les deux colonnes de vignettes à
// droite, sur une hauteur fixe de 620 px.
//
// Moins de cinq biens ne cassent pas la mise en page : sans vignettes, la grande carte prend toute la largeur ;
// une colonne vide n'est pas dessinée.
export function FeaturedMosaic({
  properties,
}: {
  properties: FeaturedProperty[]
}) {
  const [hero, ...thumbnails] = properties
  if (!hero) return null

  const columns = [thumbnails.slice(0, 2), thumbnails.slice(2, 4)].filter(
    (column) => column.length > 0
  )

  return (
    <div className="flex flex-col gap-6 sm:h-155 sm:flex-row">
      <RevealItem
        staggered
        from={HERO_FROM}
        className={cn(
          ENTER,
          "h-120 rounded-lg has-focus-visible:shadow-lux-focus sm:h-full",
          columns.length > 0 ? "sm:w-1/2 sm:shrink-0" : "w-full"
        )}
      >
        <FeaturedPropertyCard property={hero} className="h-full" />
      </RevealItem>

      {columns.length > 0 && (
        <div
          className={cn(
            "grid gap-6 sm:h-full sm:flex-1",
            columns.length > 1 && "sm:grid-cols-2"
          )}
        >
          {columns.map((column, columnIndex) => (
            <div key={column[0].id} className="flex flex-col gap-6 sm:h-full">
              {column.map((property, rowIndex) => (
                <RevealItem
                  key={property.id}
                  staggered
                  from={THUMBNAIL_FROM}
                  className={cn(
                    ENTER,
                    "h-70 sm:h-auto sm:min-h-0",
                    COLUMN_HEIGHTS[columnIndex][rowIndex]
                  )}
                >
                  <PropertyThumbnailCard
                    property={property}
                    className="h-full"
                  />
                </RevealItem>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

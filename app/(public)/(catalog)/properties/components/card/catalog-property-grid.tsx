"use client"

import { CatalogEntranceGrid } from "@/app/(public)/catalog/components/catalog-entrance-grid"
import type { CardEntrance } from "@/app/(public)/catalog/components/catalog-entrance-item"
import { PropertyGalleryCard } from "@/app/(public)/catalog/components/property-gallery-card"
import { CATALOG } from "@/constants/catalog"
import type { CatalogProperty } from "@/features/properties/dto/schema"

// Quatre colonnes sur grand écran (313 px à 1440 de large, maquette `cD4Ck`), trois, puis **deux jusque sur smartphone**
// (11/11/2026 : plus de bien à l'écran ; les cartes y sont étroites, leur nom est tronqué — cf. `PropertyGalleryCard`) avec
// un écart resserré sous `sm`. Une rangée incomplète garde des cartes de la même taille : la grille ne les étire pas, la
// fin de la rangée reste vide. `CatalogLoadingRow` reprend la même grille.
export const CATALOG_GRID =
  "grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4"

// Le gabarit d'une carte (et de son squelette) : sous `sm`, deux colonnes étroites gardent **le rapport du grand écran**
// (313 × 400, maquette `cD4Ck`) au lieu d'une hauteur fixe de 400 px qui les étirerait ; dès `sm`, la hauteur fixe de la
// carte (`h-100`) reprend. `h-auto` / `sm:h-100` écrasent celle de `PropertyGalleryCard` et de son squelette.
export const CARD_FRAME = "h-auto aspect-313/400 sm:aspect-auto sm:h-100"

// La largeur d'une carte selon l'écran (`sizes` de sa photo), celle de `CATALOG_GRID` : deux colonnes (la moitié de l'écran)
// sous `lg`, trois (un tiers) puis 313 px dès `xl`.
const CARD_SIZES = "(min-width: 1280px) 313px, (min-width: 1024px) 33vw, 50vw"

// Les résultats (`lqBKR`) : une liste de cartes de la Galerie (`PropertyGalleryCard`, sans prix ni surface), chacune un
// lien vers la fiche du bien. L'entrée des cartes et l'atténuation pendant un chargement sont celles de
// `CatalogEntranceGrid`.
export function CatalogPropertyGrid({
  properties,
  entrance,
  isRefetching,
  isBusy,
}: {
  properties: CatalogProperty[]
  entrance: CardEntrance
  isRefetching: boolean
  isBusy: boolean
}) {
  return (
    <CatalogEntranceGrid
      items={properties}
      entrance={entrance}
      label={CATALOG.properties.results}
      className={CATALOG_GRID}
      isRefetching={isRefetching}
      isBusy={isBusy}
      renderItem={(property) => (
        <PropertyGalleryCard
          property={property}
          sizes={CARD_SIZES}
          className={CARD_FRAME}
        />
      )}
    />
  )
}

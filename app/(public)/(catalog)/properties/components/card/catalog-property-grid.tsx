"use client"

import { CatalogEntranceGrid } from "@/app/(public)/catalog/components/catalog-entrance-grid"
import type { CardEntrance } from "@/app/(public)/catalog/components/catalog-entrance-item"
import { PropertyGalleryCard } from "@/app/(public)/catalog/components/property-gallery-card"
import {
  CARD_FRAME,
  CARD_GRID,
  CARD_SIZES,
} from "@/app/(public)/catalog/lib/property-card-grid"
import { CATALOG } from "@/constants/catalog"
import type { CatalogProperty } from "@/features/properties/dto/schema"

// Quatre colonnes dès `xl` (313 px à 1440 de large, maquette `cD4Ck`), **trois dès `sm`, deux dessous** (11/11/2026 : plus de
// biens à l'écran ; les cartes y sont étroites, leur nom est tronqué — cf. `PropertyGalleryCard`). La grille, le gabarit des
// cartes et la largeur de leur photo (`CARD_GRID`, `CARD_FRAME`, `CARD_SIZES`) sont ceux de la Galerie de l'accueil :
// `app/(public)/catalog/lib/property-card-grid.ts`. `CatalogLoadingRow` reprend la même grille.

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
      className={CARD_GRID}
      isRefetching={isRefetching}
      isBusy={isBusy}
      renderItem={(property, photoLoading) => (
        <PropertyGalleryCard
          property={property}
          photoLoading={photoLoading}
          sizes={CARD_SIZES}
          className={CARD_FRAME}
        />
      )}
    />
  )
}

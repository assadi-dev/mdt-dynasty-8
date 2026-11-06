"use client"

import { CatalogEntranceGrid } from "@/app/(public)/catalog/components/catalog-entrance-grid"
import type { CardEntrance } from "@/app/(public)/catalog/components/catalog-entrance-item"
import { PropertyGalleryCard } from "@/app/(public)/catalog/components/property-gallery-card"
import { CATALOG } from "@/constants/catalog"
import type { CatalogProperty } from "@/features/properties/dto/schema"

// Quatre colonnes sur grand écran (313 px à 1440 de large, maquette `cD4Ck`), trois, deux, puis une seule sur
// smartphone. Une rangée incomplète garde des cartes de la même taille : la grille ne les étire pas, la fin de la rangée
// reste vide. `CatalogLoadingRow` reprend la même grille.
export const CATALOG_GRID =
  "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"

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
      renderItem={(property) => <PropertyGalleryCard property={property} />}
    />
  )
}

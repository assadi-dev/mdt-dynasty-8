"use client"

import { CatalogEntranceGrid } from "@/app/(public)/catalog/components/catalog-entrance-grid"
import type { CardEntrance } from "@/app/(public)/catalog/components/catalog-entrance-item"
import { DecoratorCard } from "@/app/(public)/catalog/components/decorator-card"
import { CATALOG } from "@/constants/catalog"
import type { PublicDecorator } from "@/features/decorators/dto/schema"

// Deux colonnes sur smartphone (des portraits se parcourent mieux côte à côte : une seule colonne ferait 490 px de haut par
// carte), trois sur tablette, quatre sur grand écran (310 px à 1440 de large). Une page de 12 remplit toujours des rangées
// entières. `CatalogDecoratorLoadingRow` reprend la même grille.
export const CATALOG_DECORATOR_GRID =
  "grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-5 md:grid-cols-3 md:gap-x-6 md:gap-y-10 xl:grid-cols-4"

// La largeur des portraits selon les colonnes ci-dessus.
const CARD_SIZES = "(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"

// La grille des décorateurs : `DecoratorCard`, fluide, dans `CatalogEntranceGrid` (entrée des cartes au calendrier de
// `/properties`, après le panneau ; cartes d'avant atténuées pendant le chargement d'une autre recherche).
export function CatalogDecoratorGrid({
  decorators,
  entrance,
  isRefetching,
  isBusy,
  onOpen,
}: {
  decorators: PublicDecorator[]
  entrance: CardEntrance
  isRefetching: boolean
  isBusy: boolean
  // Ouvre la fenêtre du décorateur dont on clique la carte.
  onOpen: (decorator: PublicDecorator) => void
}) {
  return (
    <CatalogEntranceGrid
      items={decorators}
      entrance={entrance}
      label={CATALOG.decoratorsPage.results}
      className={CATALOG_DECORATOR_GRID}
      isRefetching={isRefetching}
      isBusy={isBusy}
      renderItem={(decorator, photoLoading) => (
        <DecoratorCard
          decorator={decorator}
          photoLoading={photoLoading}
          className="w-full"
          sizes={CARD_SIZES}
          onOpen={onOpen}
        />
      )}
    />
  )
}

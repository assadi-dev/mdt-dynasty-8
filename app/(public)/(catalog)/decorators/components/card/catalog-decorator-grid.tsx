"use client"

import { CatalogEntranceGrid } from "@/app/(public)/catalog/components/catalog-entrance-grid"
import type { CardEntrance } from "@/app/(public)/catalog/components/catalog-entrance-item"
import { DecoratorCard } from "@/app/(public)/catalog/components/decorator-card"
import { CATALOG_ENTRANCE } from "@/app/(public)/catalog/lib/catalog-entrance"
import { CATALOG } from "@/constants/catalog"
import type { PublicDecorator } from "@/features/decorators/dto/schema"

// Deux colonnes sur smartphone (des portraits se parcourent mieux côte à côte : une seule colonne ferait 490 px de haut par
// carte), trois sur tablette, quatre sur grand écran (310 px à 1440 de large). Une page de 12 remplit toujours des rangées
// entières. `CatalogDecoratorLoadingRow` reprend la même grille.
export const CATALOG_DECORATOR_GRID =
  "grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-5 md:grid-cols-3 md:gap-x-6 md:gap-y-10 xl:grid-cols-4"

// La largeur des portraits selon les colonnes ci-dessus.
const CARD_SIZES = "(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"

// La grille des décorateurs : `DecoratorCard`, fluide, dans `CatalogEntranceGrid` (entrée des cartes, comme `/properties`).
// Pas de panneau de filtres entre le compteur et les cartes : la cascade enchaîne au pas de 0,1 s
// (`CATALOG_ENTRANCE.cardsWithoutPanel`, 0,4 s) au lieu d'attendre le départ des cartes de `/properties` (0,48 s).
export function CatalogDecoratorGrid({
  decorators,
  entrance,
  isBusy,
}: {
  decorators: PublicDecorator[]
  entrance: CardEntrance
  isBusy: boolean
}) {
  return (
    <CatalogEntranceGrid
      items={decorators}
      entrance={entrance}
      cardsAt={CATALOG_ENTRANCE.cardsWithoutPanel}
      label={CATALOG.decoratorsPage.results}
      className={CATALOG_DECORATOR_GRID}
      isBusy={isBusy}
      renderItem={(decorator) => (
        <DecoratorCard
          decorator={decorator}
          className="w-full"
          sizes={CARD_SIZES}
        />
      )}
    />
  )
}

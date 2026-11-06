"use client"

import {
  CatalogCount,
  CatalogHeader,
} from "@/app/(public)/catalog/components/catalog-header"
import { CATALOG } from "@/constants/catalog"

import { useCatalogDecoratorsList } from "../hooks/use-catalog-decorators-list"
import { DecoratorsResults } from "./decorators-results"

const TEXTS = CATALOG.decoratorsPage

// La page publique des décorateurs : l'en-tête et son compteur, puis la grille à défilement infini et son pied de liste. Le
// langage de `/properties`, sans panneau de filtres. **Aucune trame de maquette relue** (cf. decisions/decorateurs.md). La
// navbar (lien « Décorateurs » allumé) et le pied de page viennent du layout du groupe `(catalog)`.
//
// Toute la logique est dans `useCatalogDecoratorsList` ; `page.tsx` a préchargé la première page : le premier rendu a déjà
// ses cartes et son total.
//
// **Mouvement** : la cascade d'entrée de `/properties`, en CSS (`CatalogHeader`, puis les cartes), au calendrier de
// `CATALOG_ENTRANCE` ; sans panneau, les cartes suivent le compteur à 0,4 s (`cardsWithoutPanel`). Cf.
// decisions/decorateurs.md, « Mouvement ».
export function DecoratorsPageClient() {
  const list = useCatalogDecoratorsList()

  return (
    <main className="min-h-svh bg-lux-ink pt-36 pb-24 lg:pt-44 lg:pb-32">
      <div className="mx-auto flex w-full max-w-360 flex-col gap-10 px-4 sm:px-6 md:px-10 lg:gap-12 xl:px-16">
        <CatalogHeader
          eyebrow={TEXTS.eyebrow}
          title={TEXTS.title}
          accent={TEXTS.accent}
          count={
            <CatalogCount
              total={list.total}
              unit={TEXTS.countUnit(list.total)}
              ready={list.hasData}
            />
          }
        />
        <DecoratorsResults
          decorators={list.decorators}
          total={list.total}
          hasData={list.hasData}
          isError={list.isError}
          isNextPageError={list.isNextPageError}
          hasNextPage={list.hasNextPage}
          isFetchingNextPage={list.isFetchingNextPage}
          onLoadMore={list.loadMore}
          onRetry={list.retry}
        />
      </div>
    </main>
  )
}

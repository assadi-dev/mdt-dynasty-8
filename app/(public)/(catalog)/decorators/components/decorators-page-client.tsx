"use client"

import {
  CatalogCount,
  CatalogHeader,
} from "@/app/(public)/catalog/components/catalog-header"
import styles from "@/app/(public)/catalog/components/catalog-motion.module.css"
import {
  CATALOG_ENTRANCE,
  enterDelay,
} from "@/app/(public)/catalog/lib/catalog-entrance"
import { CATALOG } from "@/constants/catalog"

import { useCatalogDecoratorsList } from "../hooks/use-catalog-decorators-list"
import { useDecoratorDetailModal } from "../hooks/use-decorator-detail-modal"
import { DecoratorsResults } from "./decorators-results"
import { DecoratorsSearchPanel } from "./form/decorators-search-panel"

const TEXTS = CATALOG.decoratorsPage

// La page publique des décorateurs : l'en-tête et son compteur, le panneau de recherche et de tri, puis la grille à
// défilement infini et son pied de liste. Le langage de `/properties`. La navbar (lien « Décorateurs » allumé) et le pied de
// page viennent du layout du groupe `(catalog)`.
//
// Toute la logique est dans `useCatalogDecoratorsList` (état d'URL, recherche temporisée, requête infinie) ; `page.tsx` a
// préchargé la première page de la requête de l'URL : le premier rendu a déjà ses cartes et son total. Un clic sur une carte
// ouvre la fenêtre du décorateur (`useDecoratorDetailModal`), qui lit sa fiche à la demande.
//
// **Mouvement** : la cascade d'entrée de `/properties`, en CSS, au calendrier de `CATALOG_ENTRANCE` — l'en-tête
// (`CatalogHeader`), le panneau (enveloppé ici, rang `panel`), puis les cartes (`cards`). Cf. decisions/decorateurs.md,
// « Mouvement ».
export function DecoratorsPageClient() {
  const list = useCatalogDecoratorsList()
  const openDecorator = useDecoratorDetailModal()

  return (
    <main className="min-h-svh bg-background pt-36 pb-24 lg:pt-44 lg:pb-32">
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
        <div className={styles.rise} style={enterDelay(CATALOG_ENTRANCE.panel)}>
          <DecoratorsSearchPanel
            search={list.search}
            sort={list.sort}
            onSearchChange={list.setSearch}
            onSortChange={list.setSort}
          />
        </div>
        <DecoratorsResults
          resultsKey={list.resultsKey}
          decorators={list.decorators}
          total={list.total}
          hasData={list.hasData}
          isError={list.isError}
          isNextPageError={list.isNextPageError}
          isRefetching={list.isRefetching}
          hasNextPage={list.hasNextPage}
          isFetchingNextPage={list.isFetchingNextPage}
          isSearching={list.isSearching}
          onLoadMore={list.loadMore}
          onRetry={list.retry}
          onClearSearch={list.clearSearch}
          onOpen={openDecorator}
        />
      </div>
    </main>
  )
}

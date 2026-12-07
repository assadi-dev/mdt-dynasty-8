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

import { useFetchVisiblePropertyCategories } from "../../hooks/use-fetch-visible-property-categories"
import { useFetchVisiblePropertyTypes } from "../../hooks/use-fetch-visible-property-types"
import { useCatalogPropertiesList } from "../hooks/use-catalog-properties-list"
import { CatalogResults } from "./catalog-results"
import { CatalogFiltersPanel } from "./form/catalog-filters-panel"

const TEXTS = CATALOG.properties

// Le catalogue complet (`/properties`, maquette `cD4Ck`) : l'en-tête et son compteur, le panneau de filtres, puis la
// grille à défilement infini et son pied de liste. La navbar (lien « Biens » allumé) et le pied de page viennent du
// layout du groupe `(catalog)`.
//
// Toute la logique est dans `useCatalogPropertiesList` (état d'URL, requête infinie) ; les choix des listes « Type de
// bien » et « Catégorie » viennent des hooks publics de l'accueil. `page.tsx` a préchargé les trois lectures : le premier
// rendu a déjà ses cartes, ses totaux et ses choix.
//
// **Mouvement** (cf. decisions/catalogue-des-biens.md, « Mouvement ») : une seule cascade d'entrée, en CSS, dans l'ordre
// de lecture — l'en-tête (`CatalogHeader`), le panneau de filtres (enveloppé ici), puis les cartes (`CatalogResults`) —,
// au calendrier de `CATALOG_ENTRANCE`.
export function PropertiesPageClient() {
  const list = useCatalogPropertiesList()
  const { data: types = [] } = useFetchVisiblePropertyTypes()
  const { data: categories = [] } = useFetchVisiblePropertyCategories()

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
              unit={TEXTS.count.unit(list.total)}
              detail={TEXTS.count.available(list.availableTotal)}
              ready={list.hasData}
            />
          }
        />
        <div className={styles.rise} style={enterDelay(CATALOG_ENTRANCE.panel)}>
          <CatalogFiltersPanel
            initial={list.draft}
            syncKey={list.filtersKey}
            types={types}
            categories={categories}
            onApply={list.apply}
          />
        </div>
        <CatalogResults
          resultsKey={`${list.filtersKey}:${list.startPage}`}
          startPage={list.startPage}
          linkedPages={list.linkedPages}
          properties={list.properties}
          total={list.total}
          hasData={list.hasData}
          isError={list.isError}
          isNextPageError={list.isNextPageError}
          isRefetching={list.isRefetching}
          hasNextPage={list.hasNextPage}
          isFetchingNextPage={list.isFetchingNextPage}
          isFiltered={list.isFiltered}
          onLoadMore={list.loadMore}
          onRetry={list.retry}
          onReset={list.reset}
        />
      </div>
    </main>
  )
}

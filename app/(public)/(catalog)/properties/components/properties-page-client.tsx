"use client"

import { useFetchVisiblePropertyCategories } from "../../hooks/use-fetch-visible-property-categories"
import { useFetchVisiblePropertyTypes } from "../../hooks/use-fetch-visible-property-types"
import { useCatalogPropertiesList } from "../hooks/use-catalog-properties-list"
import { CatalogCount, CatalogHeader } from "./catalog-header"
import { CatalogResults } from "./catalog-results"
import { CatalogFiltersPanel } from "./form/catalog-filters-panel"

// Le catalogue complet (`/properties`, maquette `cD4Ck`) : l'en-tête et son compteur, le panneau de filtres, puis la
// grille à défilement infini et son pied de liste. La navbar (lien « Biens » allumé) et le pied de page viennent du
// layout du groupe `(catalog)`.
//
// Toute la logique est dans `useCatalogPropertiesList` (état d'URL, requête infinie) ; les choix des listes « Type de
// bien » et « Catégorie » viennent des hooks publics de l'accueil. `page.tsx` a préchargé les trois lectures : le premier
// rendu a déjà ses cartes, ses totaux et ses choix.
//
// **Structure laissée à `animation-expert`** : `CatalogHeader` (eyebrow, titre, compteur `data-catalog-count`),
// `CatalogFiltersPanel`, la grille (`li[data-catalog-card]`, clé = id du bien), la rangée de chargement
// (`data-catalog-loading`) et le pied de liste (`data-catalog-status`) sont des blocs séparés, sans mouvement ajouté ici.
export function PropertiesPageClient() {
  const list = useCatalogPropertiesList()
  const { data: types = [] } = useFetchVisiblePropertyTypes()
  const { data: categories = [] } = useFetchVisiblePropertyCategories()

  return (
    <main className="min-h-svh bg-lux-ink pt-36 pb-24 lg:pt-44 lg:pb-32">
      <div className="mx-auto flex w-full max-w-360 flex-col gap-10 px-4 sm:px-6 md:px-10 lg:gap-12 xl:px-16">
        <CatalogHeader
          count={
            <CatalogCount
              total={list.total}
              availableTotal={list.availableTotal}
              ready={list.hasData}
            />
          }
        />
        <CatalogFiltersPanel
          initial={list.draft}
          syncKey={list.filtersKey}
          types={types}
          categories={categories}
          onApply={list.apply}
        />
        <CatalogResults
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

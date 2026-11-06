"use client"

import { ListError } from "@/components/shared/ListStates/list-states"
import { CATALOG } from "@/constants/catalog"
import type { CatalogProperty } from "@/features/properties/dto/schema"

import { CatalogEmpty } from "./card/catalog-empty"
import { CatalogLoadingRow } from "./card/catalog-loading-row"
import { CatalogPropertyGrid } from "./card/catalog-property-grid"
import { CatalogScrollStatus } from "./card/catalog-scroll-status"

const RESULTS_HEADING_ID = "catalogue-resultats"

// La zone des résultats (`lqBKR`, puis `s7jwdZ` et `GUmzs`) et ses états :
//
// - **premier chargement** (rare : `page.tsx` précharge la première page côté serveur) : deux rangées de squelettes ;
// - **erreur** sans rien à montrer : le message et « Réessayer » ;
// - **aucun résultat** : `CatalogEmpty` (catalogue vide, ou filtres trop étroits avec « Effacer les filtres ») ;
// - **résultats** : la grille, la rangée de chargement pendant que la page suivante arrive, puis le pied de liste, repère
//   du défilement infini.
//
// Un titre `h2` pour les seules technologies d'assistance : il range les noms des cartes (`h3`) sous le titre de la page.
export function CatalogResults({
  properties,
  total,
  hasData,
  isError,
  isNextPageError,
  isRefetching,
  hasNextPage,
  isFetchingNextPage,
  isFiltered,
  onLoadMore,
  onRetry,
  onReset,
}: {
  properties: CatalogProperty[]
  total: number
  hasData: boolean
  isError: boolean
  isNextPageError: boolean
  isRefetching: boolean
  hasNextPage: boolean
  isFetchingNextPage: boolean
  isFiltered: boolean
  onLoadMore: () => void
  onRetry: () => void
  onReset: () => void
}) {
  return (
    <section
      aria-labelledby={RESULTS_HEADING_ID}
      aria-busy={!hasData && !isError}
      className="flex flex-col gap-5"
    >
      <h2 id={RESULTS_HEADING_ID} className="sr-only">
        {CATALOG.properties.results}
      </h2>
      {hasData ? (
        properties.length === 0 ? (
          <CatalogEmpty isFiltered={isFiltered} onReset={onReset} />
        ) : (
          <>
            <CatalogPropertyGrid
              properties={properties}
              isRefetching={isRefetching}
              isBusy={isRefetching || isFetchingNextPage}
            />
            {isFetchingNextPage && <CatalogLoadingRow />}
            <CatalogScrollStatus
              loaded={properties.length}
              total={total}
              hasNextPage={hasNextPage}
              isFetchingNextPage={isFetchingNextPage}
              isNextPageError={isNextPageError}
              onLoadMore={onLoadMore}
            />
          </>
        )
      ) : isError ? (
        <ListError onRetry={onRetry} />
      ) : (
        <CatalogLoadingRow rows={2} />
      )}
    </section>
  )
}

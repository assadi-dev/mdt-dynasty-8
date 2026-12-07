"use client"

import { useState } from "react"

import styles from "@/app/(public)/catalog/components/catalog-motion.module.css"
import { CatalogScrollStatus } from "@/app/(public)/catalog/components/catalog-scroll-status"
import { ListError } from "@/components/shared/ListStates/list-states"
import { CATALOG } from "@/constants/catalog"
import type { CatalogProperty } from "@/features/properties/dto/schema"

import { CATALOG_PAGE_SIZE } from "../services/catalog-properties.utils"
import { CatalogEmpty } from "./card/catalog-empty"
import { CatalogLoadingRow } from "./card/catalog-loading-row"
import { CatalogPropertyGrid } from "./card/catalog-property-grid"
import { CatalogPagination } from "./catalog-pagination"

const RESULTS_HEADING_ID = "catalogue-resultats"

// Les textes du pied de liste selon la page de départ.
function statusTexts(startPage: number) {
  const { status, statusFrom } = CATALOG.properties
  if (startPage === 1) return status
  const first = (startPage - 1) * CATALOG_PAGE_SIZE + 1
  return {
    ...status,
    loaded: (loaded: number, total: number) =>
      statusFrom.loaded(first, loaded, total),
    all: (total: number) => statusFrom.all(first, total),
  }
}

// La zone des résultats (`lqBKR`, puis `s7jwdZ` et `GUmzs`) et ses états :
//
// - **premier chargement** (rare : `page.tsx` précharge la première page côté serveur) : deux rangées de squelettes ;
// - **erreur** sans rien à montrer : le message et « Réessayer » ;
// - **aucun résultat** : `CatalogEmpty` (catalogue vide, ou filtres trop étroits avec « Effacer les filtres ») ;
// - **résultats** : la grille, la rangée de chargement pendant que la page suivante arrive, puis le pied de liste, repère
//   du défilement infini, et les liens vers chaque page (`CatalogPagination`).
//
// Un titre `h2` pour les seules technologies d'assistance : il range les noms des cartes (`h3`) sous le titre de la page.
//
// **Mouvement** (cf. decisions/catalogue-des-biens.md, « Mouvement ») : la grille garde ses cartes d'un rendu à l'autre
// (seules les nouvelles entrent). Elle n'est remontée, avec une nouvelle entrée de toutes ses cartes, que lorsque des
// **résultats d'autres filtres** s'affichent : `generation` augmente quand `resultsKey` (les filtres appliqués) a changé
// **et** que leurs données sont là (`isRefetching` faux) ; pendant le chargement, ce sont les cartes d'avant, atténuées.
// La première grille entre avec la cascade de la page si elle était là dès le premier affichage (préchargement
// serveur), sinon à son arrivée à l'écran. Vide et erreur entrent en fondu.
export function CatalogResults({
  resultsKey,
  startPage,
  linkedPages,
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
  // Change avec les filtres appliqués et la page de départ.
  resultsKey: string
  startPage: number
  linkedPages: number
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
  // Des cartes dès le premier rendu (le HTML du serveur) : elles entrent avec la cascade de la page.
  const [hadDataAtMount] = useState(hasData)
  const [shown, setShown] = useState({ key: resultsKey, generation: 0 })
  // Réglé pendant le rendu, sans effet : les nouveaux résultats remontent la grille dans le même rendu.
  if (hasData && !isRefetching && shown.key !== resultsKey) {
    setShown({ key: resultsKey, generation: shown.generation + 1 })
  }
  const entrance = shown.generation === 0 && hadDataAtMount ? "page" : "view"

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
          <CatalogEmpty
            isFiltered={isFiltered}
            onReset={onReset}
            className={styles.settle}
          />
        ) : (
          <>
            <CatalogPropertyGrid
              key={shown.generation}
              entrance={entrance}
              properties={properties}
              isRefetching={isRefetching}
              isBusy={isRefetching || isFetchingNextPage}
            />
            {isFetchingNextPage && (
              <CatalogLoadingRow className={styles.fadeIn} />
            )}
            <CatalogScrollStatus
              texts={statusTexts(startPage)}
              loaded={properties.length}
              total={total}
              hasNextPage={hasNextPage}
              isFetchingNextPage={isFetchingNextPage}
              isNextPageError={isNextPageError}
              onLoadMore={onLoadMore}
            />
            {linkedPages > 1 && (
              <CatalogPagination current={startPage} pageCount={linkedPages} />
            )}
          </>
        )
      ) : isError ? (
        <div className={styles.settle}>
          <ListError onRetry={onRetry} />
        </div>
      ) : (
        <CatalogLoadingRow rows={2} />
      )}
    </section>
  )
}

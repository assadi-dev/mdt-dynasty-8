"use client"

import { useState } from "react"

import styles from "@/app/(public)/catalog/components/catalog-motion.module.css"
import { CatalogScrollStatus } from "@/app/(public)/catalog/components/catalog-scroll-status"
import { ListError } from "@/components/shared/ListStates/list-states"
import { CATALOG } from "@/constants/catalog"
import type { PublicDecorator } from "@/features/decorators/dto/schema"

import { CatalogDecoratorGrid } from "./card/catalog-decorator-grid"
import { CatalogDecoratorLoadingRow } from "./card/catalog-decorator-loading-row"
import { CatalogDecoratorsEmpty } from "./card/catalog-decorators-empty"

const RESULTS_HEADING_ID = "decorateurs-resultats"

// La zone des résultats et ses états :
//
// - **premier chargement** (rare : `page.tsx` précharge la première page côté serveur) : deux rangées de squelettes ;
// - **erreur** sans rien à montrer : le message et « Réessayer » ;
// - **aucun décorateur** : `CatalogDecoratorsEmpty` ;
// - **résultats** : la grille, la rangée de chargement pendant que la page suivante arrive, puis le pied de liste, repère du
//   défilement infini. Si la page suivante échoue, les cartes restent et le pied de liste propose de la redemander.
//
// Un titre `h2` pour les seules technologies d'assistance : il range les noms des cartes (`h3`) sous le titre de la page.
export function DecoratorsResults({
  decorators,
  total,
  hasData,
  isError,
  isNextPageError,
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
  onRetry,
}: {
  decorators: PublicDecorator[]
  total: number
  hasData: boolean
  isError: boolean
  isNextPageError: boolean
  hasNextPage: boolean
  isFetchingNextPage: boolean
  onLoadMore: () => void
  onRetry: () => void
}) {
  // Des cartes dès le premier rendu (le HTML du serveur) : elles entrent avec la cascade de la page, sinon à leur arrivée à
  // l'écran.
  const [hadDataAtMount] = useState(hasData)

  return (
    <section
      aria-labelledby={RESULTS_HEADING_ID}
      aria-busy={!hasData && !isError}
      className="flex flex-col gap-5"
    >
      <h2 id={RESULTS_HEADING_ID} className="sr-only">
        {CATALOG.decoratorsPage.results}
      </h2>
      {hasData ? (
        decorators.length === 0 ? (
          <CatalogDecoratorsEmpty className={styles.settle} />
        ) : (
          <>
            <CatalogDecoratorGrid
              decorators={decorators}
              entrance={hadDataAtMount ? "page" : "view"}
              isBusy={isFetchingNextPage}
            />
            {isFetchingNextPage && (
              <CatalogDecoratorLoadingRow className={styles.fadeIn} />
            )}
            <CatalogScrollStatus
              texts={CATALOG.decoratorsPage.status}
              loaded={decorators.length}
              total={total}
              hasNextPage={hasNextPage}
              isFetchingNextPage={isFetchingNextPage}
              isNextPageError={isNextPageError}
              onLoadMore={onLoadMore}
            />
          </>
        )
      ) : isError ? (
        <div className={styles.settle}>
          <ListError onRetry={onRetry} />
        </div>
      ) : (
        <CatalogDecoratorLoadingRow rows={2} />
      )}
    </section>
  )
}

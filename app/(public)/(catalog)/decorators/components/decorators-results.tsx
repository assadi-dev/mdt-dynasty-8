"use client"

import { cn } from "cn"
import { useState } from "react"

import styles from "@/app/(public)/catalog/components/catalog-motion.module.css"
import { CatalogScrollStatus } from "@/app/(public)/catalog/components/catalog-scroll-status"
import { ListError } from "@/components/shared/ListStates/list-states"
import { CATALOG } from "@/constants/catalog"
import type { PublicDecorator } from "@/features/decorators/dto/schema"

import { CatalogDecoratorGrid } from "./card/catalog-decorator-grid"
import { CatalogDecoratorLoadingRow } from "./card/catalog-decorator-loading-row"
import { CatalogDecoratorsEmpty } from "./card/catalog-decorators-empty"
import { CATALOG_DECORATORS_PAGE_SIZE } from "../services/catalog-decorators.utils"

const RESULTS_HEADING_ID = "decorateurs-resultats"

// Les squelettes sous la grille se posent **là où arrivera la première rangée de la page suivante** : la section
// espace ses enfants de 20 px (`gap-5`), la grille ses rangées de 32 px puis 40 px dès `md` (`gap-y-8 md:gap-y-10`) ; il
// manque 12 px puis 20 px. Sans eux, les cartes apparaissaient 20 px plus bas que les squelettes qu'elles remplacent
// (mesuré à 1440 px : squelettes à 1878 px du haut de la page, première nouvelle carte à 1898 px).
const NEXT_PAGE_ROW_OFFSET = "mt-3 md:mt-5"

// La zone des résultats et ses états :
//
// - **premier chargement** (rare : `page.tsx` précharge la première page côté serveur) : deux rangées de squelettes ;
// - **erreur** sans rien à montrer : le message et « Réessayer » ;
// - **aucun décorateur** : `CatalogDecoratorsEmpty` (aucun inscrit, ou aucun pour la recherche, avec « Effacer la
//   recherche ») ;
// - **résultats** : la grille, les squelettes de la page suivante pendant qu'elle arrive (un par décorateur attendu), puis le pied de liste, repère du
//   défilement infini. Si la page suivante échoue, les cartes restent et le pied de liste propose de la redemander.
//
// Un titre `h2` pour les seules technologies d'assistance : il range les noms des cartes (`h3`) sous le titre de la page.
//
// **Mouvement** (comme `CatalogResults` de `/properties`) : la grille garde ses cartes d'un rendu à l'autre (seules les
// nouvelles entrent). Elle n'est remontée, avec une nouvelle entrée de toutes ses cartes, que lorsque des **résultats d'une
// autre recherche ou d'un autre tri** s'affichent : `generation` augmente quand `resultsKey` (la requête envoyée) a changé
// **et** que ses données sont là (`isRefetching` faux) ; pendant le chargement, ce sont les cartes d'avant, atténuées.
export function DecoratorsResults({
  resultsKey,
  decorators,
  total,
  hasData,
  isError,
  isNextPageError,
  isRefetching,
  hasNextPage,
  isFetchingNextPage,
  isSearching,
  onLoadMore,
  onRetry,
  onClearSearch,
  onOpen,
}: {
  // Change avec la recherche envoyée et le tri.
  resultsKey: string
  decorators: PublicDecorator[]
  total: number
  hasData: boolean
  isError: boolean
  isNextPageError: boolean
  isRefetching: boolean
  hasNextPage: boolean
  isFetchingNextPage: boolean
  isSearching: boolean
  onLoadMore: () => void
  onRetry: () => void
  onClearSearch: () => void
  // Ouvre la fenêtre du décorateur dont on clique la carte.
  onOpen: (decorator: PublicDecorator) => void
}) {
  // Des cartes dès le premier rendu (le HTML du serveur) : elles entrent avec la cascade de la page, sinon à leur arrivée à
  // l'écran.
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
        {CATALOG.decoratorsPage.results}
      </h2>
      {hasData ? (
        decorators.length === 0 ? (
          <CatalogDecoratorsEmpty
            isSearching={isSearching}
            onClearSearch={onClearSearch}
            className={styles.settle}
          />
        ) : (
          <>
            <CatalogDecoratorGrid
              key={shown.generation}
              decorators={decorators}
              entrance={entrance}
              isRefetching={isRefetching}
              isBusy={isRefetching || isFetchingNextPage}
              onOpen={onOpen}
            />
            {isFetchingNextPage && (
              <CatalogDecoratorLoadingRow
                count={Math.min(
                  CATALOG_DECORATORS_PAGE_SIZE,
                  Math.max(total - decorators.length, 1)
                )}
                className={cn(styles.fadeIn, NEXT_PAGE_ROW_OFFSET)}
              />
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

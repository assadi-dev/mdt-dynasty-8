"use client"

import { ListError } from "@/components/shared/ListStates/list-states"
import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { LIST } from "@/constants/list"
import { PROPERTY } from "@/constants/property"
import type { Property } from "@/features/properties/dto/schema"
import { useInfiniteSentinel } from "@/hooks/use-infinite-sentinel"
import { cn } from "@/lib/utils"

// Quatre cartes par ligne sur grand écran (maquette `dx49z`), moins quand l'écran se resserre, mais **jamais moins
// de deux** : sur smartphone la grille reste à deux colonnes (cartes plus étroites, `PropertyCard` se compacte).
const GRID = "grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4"

// Au premier chargement, deux rangées de squelettes ; pendant la page suivante, une rangée (maquette : une rangée
// de quatre cartes squelettes sous la grille).
const FIRST_SKELETONS = 8
const NEXT_SKELETONS = 4

// Une carte en attente : la photo, puis trois barres de texte.
function CardSkeleton() {
  return (
    <li
      aria-hidden="true"
      className="flex flex-col overflow-hidden rounded-[14px] border border-lux-cream/12 bg-lux-surface-1"
    >
      <Skeleton className="h-32 rounded-none bg-lux-cream/8 sm:h-40" />
      <div className="flex flex-col gap-2.5 px-2.5 py-3 sm:px-3.5 sm:py-4">
        <Skeleton className="h-3.5 w-3/5 bg-lux-cream/8" />
        <Skeleton className="h-3 w-4/5 bg-lux-cream/8" />
        <Skeleton className="h-3 w-2/5 bg-lux-cream/8" />
      </div>
    </li>
  )
}

// La grille de cartes et ses états : chargement (cartes squelettes), erreur (avec « Réessayer »), liste vide
// (`empty`, qui porte son cadre), ou les cartes que `renderCard` dessine.
//
// Défilement infini : un repère sous la grille charge la page suivante (`onLoadMore`) quand il approche de l'écran,
// pendant qu'une rangée de squelettes s'affiche. Dessous, « 12 sur 41 biens chargés » (avec l'indicateur tant qu'il
// reste des pages), puis « 41 biens » quand tout est là. Pendant un rechargement (recherche, filtre, modification),
// les cartes affichées restent, atténuées.
export function PropertyCardGrid({
  properties,
  total,
  renderCard,
  label = PROPERTY.card.list,
  isPending,
  isRefetching,
  isError,
  onRetry,
  empty,
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
}: {
  properties: Property[]
  total: number
  renderCard: (property: Property) => React.ReactNode
  // Le nom de la liste pour les technologies d'assistance.
  label?: string
  isPending: boolean
  isRefetching: boolean
  isError: boolean
  onRetry: () => void
  empty: React.ReactNode
  hasNextPage: boolean
  isFetchingNextPage: boolean
  onLoadMore: () => void
}) {
  const sentinel = useInfiniteSentinel({
    // Pas de nouvelle demande pendant qu'une page arrive, ni quand il n'y en a plus.
    enabled: hasNextPage && !isFetchingNextPage && !isError,
    onReach: onLoadMore,
    watch: properties.length,
  })

  if (isError && properties.length === 0) return <ListError onRetry={onRetry} />
  if (!isPending && properties.length === 0) return empty

  return (
    <div className="flex flex-col gap-5">
      <ul
        aria-label={label}
        aria-busy={isPending || isRefetching || isFetchingNextPage}
        className={cn(GRID, "transition-opacity", isRefetching && "opacity-60")}
      >
        {isPending
          ? Array.from({ length: FIRST_SKELETONS }, (_, index) => (
              <CardSkeleton key={index} />
            ))
          : properties.map(renderCard)}
        {isFetchingNextPage
          ? Array.from({ length: NEXT_SKELETONS }, (_, index) => (
              <CardSkeleton key={`next-${index}`} />
            ))
          : null}
      </ul>

      {!isPending ? (
        <div
          ref={sentinel}
          role="status"
          className="flex items-center justify-center gap-2 py-1 text-[12.5px] text-lux-muted"
        >
          {isError ? (
            // La page suivante n'a pas pu se charger : les cartes déjà là restent, on la redemande ici.
            <>
              {LIST.error.title}
              <Button
                type="button"
                variant="link"
                onClick={onLoadMore}
                className="h-auto p-0 text-[12.5px] text-lux-gold"
              >
                {LIST.error.retry}
              </Button>
            </>
          ) : null}
          {!isError && hasNextPage ? (
            <LoaderSpinner
              aria-hidden="true"
              className="size-3.5 text-lux-gold"
            />
          ) : null}
          {isError
            ? null
            : hasNextPage
              ? PROPERTY.card.loaded(properties.length, total)
              : PROPERTY.card.all(total)}
        </div>
      ) : null}
    </div>
  )
}

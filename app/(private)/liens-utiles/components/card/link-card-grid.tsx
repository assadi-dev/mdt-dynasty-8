"use client"

import { ListError } from "@/components/shared/ListStates/list-states"
import { Skeleton } from "@/components/ui/skeleton"
import { LINK } from "@/constants/link"
import type { Link } from "@/features/links/dto/schema"
import { cn } from "@/lib/utils"

const SKELETON_CARDS = 9

// Trois cartes par ligne sur grand écran, comme la maquette ; deux sur tablette, une sur mobile.
const GRID = "grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3"

function CardSkeleton() {
  return (
    <li className="flex flex-col gap-3 rounded-[12px] border border-lux-cream/12 bg-lux-surface-1 p-4">
      <div className="flex items-center gap-3">
        <Skeleton className="size-9 shrink-0 rounded-[9px] bg-lux-cream/8" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-3.5 w-3/5 bg-lux-cream/8" />
          <Skeleton className="h-3 w-4/5 bg-lux-cream/8" />
        </div>
      </div>
      <Skeleton className="h-3 w-full bg-lux-cream/8" />
      <Skeleton className="h-5 w-20 rounded-full bg-lux-cream/8" />
    </li>
  )
}

// La grille de cartes et ses états : chargement (cartes squelettes), erreur (avec « Réessayer »),
// liste vide (`empty`, qui porte son cadre), ou les cartes que `renderCard` dessine. Pendant le
// chargement d'une autre page, les cartes affichées restent, atténuées.
export function LinkCardGrid({
  links,
  renderCard,
  isPending,
  isRefetching,
  isError,
  onRetry,
  empty,
}: {
  links: Link[]
  renderCard: (link: Link, index: number) => React.ReactNode
  isPending: boolean
  isRefetching: boolean
  isError: boolean
  onRetry: () => void
  empty: React.ReactNode
}) {
  if (isError) return <ListError onRetry={onRetry} />

  if (!isPending && links.length === 0) return empty

  return (
    <ul
      aria-label={LINK.card.list}
      aria-busy={isPending || isRefetching}
      className={cn(GRID, "transition-opacity", isRefetching && "opacity-60")}
    >
      {isPending
        ? Array.from({ length: SKELETON_CARDS }, (_, index) => (
            <CardSkeleton key={index} />
          ))
        : links.map(renderCard)}
    </ul>
  )
}

"use client"

import { ListError } from "@/components/shared/ListStates/list-states"
import { Skeleton } from "@/components/ui/skeleton"
import { CLIENT } from "@/constants/client"
import type { Client } from "@/features/clients/dto/schema"
import { cn } from "@/lib/utils"

const SKELETON_CARDS = 9

// Trois cartes par ligne sur grand écran, comme la maquette ; deux dès le mobile, où le contenu de la
// carte s'empile et se centre jusqu'à `sm` (cf. `client-card.tsx`).
const GRID = "grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3"

function CardSkeleton() {
  return (
    <li className="flex flex-col items-center gap-3 rounded-[14px] border border-lux-cream/12 bg-lux-surface-1 p-4 sm:flex-row sm:gap-3.5">
      <Skeleton className="size-[52px] shrink-0 rounded-full bg-lux-cream/8" />
      <div className="flex w-full flex-col items-center gap-2.5 sm:flex-1 sm:items-stretch">
        <Skeleton className="h-4 w-3/5 bg-lux-cream/8 sm:w-3/5" />
        <Skeleton className="h-3 w-4/5 bg-lux-cream/8" />
      </div>
    </li>
  )
}

// La grille de cartes et ses états : chargement (cartes squelettes), erreur (avec « Réessayer »),
// liste vide (`empty`, qui porte son cadre), ou les cartes que `renderCard` dessine. Pendant le chargement d'une autre
// page, les cartes affichées restent, atténuées.
export function ClientCardGrid({
  clients,
  renderCard,
  isPending,
  isRefetching,
  isError,
  onRetry,
  empty,
}: {
  clients: Client[]
  renderCard: (client: Client, index: number) => React.ReactNode
  isPending: boolean
  isRefetching: boolean
  isError: boolean
  onRetry: () => void
  empty: React.ReactNode
}) {
  if (isError) return <ListError onRetry={onRetry} />

  if (!isPending && clients.length === 0) return empty

  return (
    <ul
      aria-label={CLIENT.card.list}
      aria-busy={isPending || isRefetching}
      className={cn(GRID, "transition-opacity", isRefetching && "opacity-60")}
    >
      {isPending
        ? Array.from({ length: SKELETON_CARDS }, (_, index) => (
            <CardSkeleton key={index} />
          ))
        : clients.map(renderCard)}
    </ul>
  )
}

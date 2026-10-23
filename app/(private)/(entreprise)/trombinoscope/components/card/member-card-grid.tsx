"use client"

import { ListError } from "@/components/shared/ListStates/list-states"
import { Skeleton } from "@/components/ui/skeleton"
import { TEAM_MEMBER } from "@/constants/team-member"
import type { TeamMember } from "@/features/employees/dto/schema"
import { cn } from "@/lib/utils"

const SKELETON_CARDS = 10

// Deux cartes par ligne sur mobile ; dès `sm`, autant de colonnes de 190 px minimum que la largeur en
// contient : cinq sur la colonne de 1128 px de la maquette (1440 px d'écran), quatre quand la
// sidebar est dépliée sur un écran plus étroit.
const GRID =
  "grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(190px,1fr))] sm:gap-4"

function CardSkeleton() {
  return (
    <li>
      <Skeleton className="h-[300px] rounded-[18px] border border-lux-cream/12 bg-lux-surface-1" />
    </li>
  )
}

// La grille de cartes et ses états : chargement (cartes squelettes), erreur (avec « Réessayer »), liste
// vide (`empty`, qui porte son cadre), ou les cartes que `renderCard` dessine. Pendant le chargement
// d'une autre page, les cartes affichées restent, atténuées.
export function MemberCardGrid({
  members,
  renderCard,
  isPending,
  isRefetching,
  isError,
  onRetry,
  empty,
}: {
  members: TeamMember[]
  renderCard: (member: TeamMember, index: number) => React.ReactNode
  isPending: boolean
  isRefetching: boolean
  isError: boolean
  onRetry: () => void
  empty: React.ReactNode
}) {
  if (isError) return <ListError onRetry={onRetry} />

  if (!isPending && members.length === 0) return empty

  return (
    <ul
      aria-label={TEAM_MEMBER.card.list}
      aria-busy={isPending || isRefetching}
      className={cn(GRID, "transition-opacity", isRefetching && "opacity-60")}
    >
      {isPending
        ? Array.from({ length: SKELETON_CARDS }, (_, index) => (
            <CardSkeleton key={index} />
          ))
        : members.map(renderCard)}
    </ul>
  )
}

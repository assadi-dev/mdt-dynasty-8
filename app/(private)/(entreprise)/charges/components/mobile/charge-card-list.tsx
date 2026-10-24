"use client"

import { ListError } from "@/components/shared/ListStates/list-states"
import { Skeleton } from "@/components/ui/skeleton"
import { CHARGES } from "@/constants/charges"
import { cn } from "@/lib/utils"

const SKELETON_CARDS = 5

function CardSkeleton() {
  return (
    <li className="flex items-center gap-3 rounded-[14px] border border-lux-cream/12 bg-lux-surface-1 p-3.5">
      <Skeleton className="size-10 shrink-0 rounded-[11px] bg-lux-cream/8" />
      <div className="flex flex-1 flex-col gap-2">
        <Skeleton className="h-4 w-3/5 bg-lux-cream/8" />
        <Skeleton className="h-3 w-2/5 bg-lux-cream/8" />
      </div>
      <Skeleton className="h-5 w-14 bg-lux-cream/8" />
    </li>
  )
}

// La liste de cartes et ses états : chargement (cartes squelettes), erreur (avec « Réessayer »), liste
// vide (`empty`, qui porte son cadre), ou les cartes de `children`. Pendant le chargement d'une autre
// page, les cartes affichées restent, atténuées.
export function ChargeCardList({
  label,
  isEmpty,
  isPending,
  isRefetching,
  isError,
  onRetry,
  empty,
  children,
}: {
  label: string
  isEmpty: boolean
  isPending: boolean
  isRefetching: boolean
  isError: boolean
  onRetry: () => void
  empty: React.ReactNode
  children: React.ReactNode
}) {
  if (isError) return <ListError onRetry={onRetry} />
  if (!isPending && isEmpty) return empty

  return (
    <ul
      aria-label={`${CHARGES.mobile.list} · ${label}`}
      aria-busy={isPending || isRefetching}
      className={cn(
        "flex flex-col gap-2.5 transition-opacity",
        isRefetching && "opacity-60"
      )}
    >
      {isPending
        ? Array.from({ length: SKELETON_CARDS }, (_, index) => (
            <CardSkeleton key={index} />
          ))
        : children}
    </ul>
  )
}

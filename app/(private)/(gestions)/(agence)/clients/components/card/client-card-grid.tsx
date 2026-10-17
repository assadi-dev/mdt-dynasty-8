"use client"

import { TriangleAlertIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { CLIENT } from "@/constants/client"
import { LIST } from "@/constants/list"
import type { Client } from "@/features/clients/dto/schema"
import { cn } from "@/lib/utils"

const SKELETON_CARDS = 9

// Trois cartes par ligne sur grand écran, comme la maquette.
const GRID = "grid gap-4 md:grid-cols-2 xl:grid-cols-3"

function CardSkeleton() {
  return (
    <li className="flex items-center gap-3.5 rounded-[14px] border border-lux-cream/12 bg-lux-surface-1 p-4">
      <Skeleton className="size-[52px] shrink-0 rounded-full bg-lux-cream/8" />
      <div className="flex flex-1 flex-col gap-2.5">
        <Skeleton className="h-4 w-3/5 bg-lux-cream/8" />
        <Skeleton className="h-3 w-4/5 bg-lux-cream/8" />
      </div>
    </li>
  )
}

// La grille de cartes et ses états : chargement (cartes squelettes), erreur (avec « Réessayer »),
// liste vide (`empty`), ou les cartes que `renderCard` dessine. Pendant le chargement d'une autre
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
  if (isError) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center gap-3 rounded-2xl border border-lux-cream/12 bg-lux-surface-1 px-4 py-14 text-center"
      >
        <TriangleAlertIcon
          aria-hidden="true"
          className="size-6 text-lux-alert-soft"
        />
        <p className="text-sm text-lux-text-soft">{LIST.error.title}</p>
        <Button
          type="button"
          variant="outline"
          onClick={onRetry}
          className="h-9 rounded-md border-lux-gold/50 bg-transparent px-4 text-lux-gold hover:bg-lux-gold/12 hover:text-lux-gold-soft dark:border-lux-gold/50 dark:bg-transparent dark:hover:bg-lux-gold/12"
        >
          {LIST.error.retry}
        </Button>
      </div>
    )
  }

  if (!isPending && clients.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-lux-cream/20 bg-lux-surface-1 px-4 py-14">
        {empty}
      </div>
    )
  }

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

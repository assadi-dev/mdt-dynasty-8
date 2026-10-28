"use client"

import { ListError } from "@/components/shared/ListStates/list-states"
import { Skeleton } from "@/components/ui/skeleton"
import type { SaleLocation } from "@/features/sale-locations/dto/schema"
import { cn } from "@/lib/utils"

import { ContractCard } from "./contract-card"

const SKELETON_CARDS = 4

// La grille bento de la maquette : trois colonnes (`280px · 1fr · 280px`) sur grand écran, où la
// carte large occupe deux colonnes et la carte étroite une. Les rangées alternent : `[large,
// étroite]`, puis `[étroite, large]`, et ainsi de suite. Une seule `ul`, donc une vraie liste.
// Plus bas : deux colonnes égales (`md`), puis une.
const GRID =
  "grid gap-4 md:grid-cols-2 xl:grid-cols-[280px_minmax(0,1fr)_280px]"

function bentoPlacement(index: number) {
  const isFirstOfRow = index % 2 === 0
  const isEvenRow = Math.floor(index / 2) % 2 === 0
  if (isEvenRow) {
    return isFirstOfRow ? "xl:col-span-2 xl:col-start-1" : "xl:col-start-3"
  }
  return isFirstOfRow ? "xl:col-start-1" : "xl:col-span-2 xl:col-start-2"
}

function CardSkeleton({ className }: { className: string }) {
  return (
    <li
      className={cn(
        "flex flex-col gap-3 rounded-[14px] border border-lux-cream/12 bg-lux-surface-1 p-[18px]",
        className
      )}
    >
      <div className="flex items-center justify-between">
        <Skeleton className="size-[34px] rounded-[9px] bg-lux-cream/8" />
        <Skeleton className="h-5 w-16 rounded-full bg-lux-cream/8" />
      </div>
      <Skeleton className="h-4 w-3/4 bg-lux-cream/8" />
      <Skeleton className="h-3 w-1/2 bg-lux-cream/8" />
      <Skeleton className="h-6 w-1/4 bg-lux-cream/8" />
    </li>
  )
}

// La grille de contrats et ses états : chargement (cartes squelettes), erreur (« Réessayer »), vide
// (`empty`, qui porte son cadre), ou les cartes. Pendant le chargement d'une autre page, les cartes
// affichées restent, atténuées.
export function ContractBento({
  contracts,
  label,
  isPending,
  isRefetching,
  isError,
  onRetry,
  empty,
}: {
  contracts: SaleLocation[]
  label: string
  isPending: boolean
  isRefetching: boolean
  isError: boolean
  onRetry: () => void
  empty: React.ReactNode
}) {
  if (isError) return <ListError onRetry={onRetry} />
  if (!isPending && contracts.length === 0) return empty

  return (
    <ul
      aria-label={label}
      aria-busy={isPending || isRefetching}
      className={cn(GRID, "transition-opacity", isRefetching && "opacity-60")}
    >
      {isPending
        ? Array.from({ length: SKELETON_CARDS }, (_, index) => (
            <CardSkeleton key={index} className={bentoPlacement(index)} />
          ))
        : contracts.map((contract, index) => (
            <ContractCard
              key={contract.id}
              contract={contract}
              index={index}
              className={bentoPlacement(index)}
            />
          ))}
    </ul>
  )
}

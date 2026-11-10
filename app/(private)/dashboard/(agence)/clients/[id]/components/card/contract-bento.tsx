"use client"

import { ListError } from "@/components/shared/ListStates/list-states"
import type { Transaction } from "@/features/transactions/dto/schema"
import { cn } from "@/lib/utils"

import { BENTO_GRID, BentoCardSkeleton, bentoPlacement } from "./bento-grid"
import { ContractCard } from "./contract-card"

const SKELETON_CARDS = 4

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
  contracts: Transaction[]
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
      className={cn(
        BENTO_GRID,
        "transition-opacity",
        isRefetching && "opacity-60"
      )}
    >
      {isPending
        ? Array.from({ length: SKELETON_CARDS }, (_, index) => (
            <BentoCardSkeleton key={index} className={bentoPlacement(index)} />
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

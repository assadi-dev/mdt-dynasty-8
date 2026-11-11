"use client"

import { ListError } from "@/components/shared/ListStates/list-states"
import { CLIENT_DOCUMENT } from "@/constants/client-document"
import type { ClientDocument } from "@/features/client-documents/dto/schema"
import { cn } from "@/lib/utils"

import { BENTO_GRID, BentoCardSkeleton, bentoPlacement } from "./bento-grid"
import { DocumentCard } from "./document-card"

const SKELETON_CARDS = 4

// La grille de documents et ses états : chargement (cartes squelettes), erreur (« Réessayer »), vide (`empty`,
// qui porte son cadre), ou les cartes, dans la grille bento des contrats. Pendant le chargement d'une autre page,
// les cartes affichées restent, atténuées.
export function DocumentBento({
  documents,
  isPending,
  isRefetching,
  isError,
  onRetry,
  onOpen,
  empty,
}: {
  documents: ClientDocument[]
  isPending: boolean
  isRefetching: boolean
  isError: boolean
  onRetry: () => void
  onOpen: (document: ClientDocument) => void
  empty: React.ReactNode
}) {
  if (isError) return <ListError onRetry={onRetry} />
  if (!isPending && documents.length === 0) return empty

  return (
    <ul
      aria-label={CLIENT_DOCUMENT.list.label}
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
        : documents.map((document, index) => (
            <DocumentCard
              key={document.id}
              document={document}
              index={index}
              className={bentoPlacement(index)}
              onOpen={onOpen}
            />
          ))}
    </ul>
  )
}

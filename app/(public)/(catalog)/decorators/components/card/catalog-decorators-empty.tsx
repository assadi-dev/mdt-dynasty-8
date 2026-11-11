"use client"

import { Palette, SearchX } from "lucide-react"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { CATALOG } from "@/constants/catalog"

const TEXTS = CATALOG.decoratorsPage.empty

// Aucun décorateur à montrer. Deux cas : la recherche ne trouve personne (« Aucun décorateur ne correspond », avec
// « Effacer la recherche »), ou aucun décorateur n'est inscrit (son propre texte, sans bouton). C'est `ListEmpty` des
// listes, déjà aux couleurs lux, comme l'état vide de `/properties`. Un `status` : une technologie d'assistance l'annonce.
export function CatalogDecoratorsEmpty({
  isSearching,
  onClearSearch,
  className,
}: {
  isSearching: boolean
  onClearSearch: () => void
  className?: string
}) {
  return (
    <div role="status" data-catalog-empty className={className}>
      {isSearching ? (
        <ListEmpty
          icon={SearchX}
          title={TEXTS.searchTitle}
          description={TEXTS.searchDescription}
          actionLabel={TEXTS.clearSearch}
          onAction={onClearSearch}
        />
      ) : (
        <ListEmpty
          icon={Palette}
          title={TEXTS.title}
          description={TEXTS.description}
        />
      )}
    </div>
  )
}

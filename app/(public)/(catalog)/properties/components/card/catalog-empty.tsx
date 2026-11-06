"use client"

import { Building2, SearchX } from "lucide-react"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { CATALOG } from "@/constants/catalog"

const TEXTS = CATALOG.properties.empty

// Aucun bien à montrer, que la maquette ne dessine pas. Deux cas : les filtres posés ne laissent rien (« Aucun bien ne
// correspond », avec « Effacer les filtres »), ou le catalogue lui-même est vide (« Le catalogue se prépare »). C'est
// `ListEmpty` des listes (cadre en pointillés, icône, titre, description), déjà aux couleurs lux, comme l'état vide de
// la Galerie. Un `status` : une technologie d'assistance l'annonce.
export function CatalogEmpty({
  isFiltered,
  onReset,
  className,
}: {
  isFiltered: boolean
  onReset: () => void
  className?: string
}) {
  return (
    <div role="status" data-catalog-empty className={className}>
      {isFiltered ? (
        <ListEmpty
          icon={SearchX}
          title={TEXTS.filteredTitle}
          description={TEXTS.filteredDescription}
          actionLabel={TEXTS.reset}
          onAction={onReset}
        />
      ) : (
        <ListEmpty
          icon={Building2}
          title={TEXTS.title}
          description={TEXTS.description}
        />
      )}
    </div>
  )
}

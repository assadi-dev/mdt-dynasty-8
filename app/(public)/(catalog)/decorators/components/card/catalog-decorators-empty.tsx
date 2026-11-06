"use client"

import { Palette } from "lucide-react"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { CATALOG } from "@/constants/catalog"

const TEXTS = CATALOG.decoratorsPage.empty

// Aucun décorateur inscrit : `ListEmpty` des listes, déjà aux couleurs lux, sans bouton (il n'y a pas de filtre à effacer). Un
// `status` : une technologie d'assistance l'annonce.
export function CatalogDecoratorsEmpty({ className }: { className?: string }) {
  return (
    <div role="status" data-catalog-empty className={className}>
      <ListEmpty
        icon={Palette}
        title={TEXTS.title}
        description={TEXTS.description}
      />
    </div>
  )
}

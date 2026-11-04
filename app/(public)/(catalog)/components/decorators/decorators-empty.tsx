"use client"

import { Palette } from "lucide-react"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { CATALOG } from "@/constants/catalog"

// L'état vide du carrousel, que la maquette ne dessine pas : aucun décorateur inscrit. La section garde son titre, son
// texte et son bouton (qui mène à la page des décorateurs), et dit que les signatures arrivent. Un `status` : une
// technologie d'assistance l'annonce. C'est `ListEmpty` des listes du back-office, déjà aux couleurs lux.
export function DecoratorsEmpty() {
  return (
    <div role="status">
      <ListEmpty
        icon={Palette}
        title={CATALOG.decorators.empty.title}
        description={CATALOG.decorators.empty.description}
      />
    </div>
  )
}

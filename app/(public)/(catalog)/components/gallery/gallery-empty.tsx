"use client"

import { Images } from "lucide-react"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { CATALOG } from "@/constants/catalog"

// L'état vide de la Galerie, que la maquette ne dessine pas : aucune catégorie à montrer. La section garde son en-tête
// et sa barre de filtres (qui mène au catalogue complet, utile même sans catégorie) et dit que la galerie se prépare.
// Contrairement à la Sélection, qui disparaît sans bien d'exception, la Galerie est un repère de la navigation du
// catalogue. Un `status` : une technologie d'assistance l'annonce. C'est `ListEmpty` des listes du back-office (cadre en
// pointillés, icône, titre, description), déjà aux couleurs lux.
export function GalleryEmpty() {
  return (
    <div role="status">
      <ListEmpty
        icon={Images}
        title={CATALOG.gallery.empty.title}
        description={CATALOG.gallery.empty.description}
      />
    </div>
  )
}

"use client"

import { Images, SearchX } from "lucide-react"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { CATALOG } from "@/constants/catalog"

// L'état vide de la Galerie, que la maquette ne dessine pas. Deux cas, deux textes :
//
// - **Rien à montrer** (`filtered` faux) : aucune catégorie en ligne. La section reste, avec son en-tête, et dit que la
//   galerie se prépare — contrairement à la Sélection, qui disparaît sans bien d'exception, la Galerie est un repère de
//   la navigation du catalogue ;
// - **Aucun bien ne correspond** (`filtered` vrai) : la recherche ou les filtres posés ne retrouvent rien. Le bouton
//   les remet à zéro, sans quoi le visiteur reste devant une barre qu'il doit défaire champ par champ.
//
// Un `status` : le résultat arrive après « Valider », une technologie d'assistance doit l'annoncer. C'est
// `ListEmpty` des listes du back-office (cadre en pointillés, icône, titre, description, bouton), déjà aux couleurs lux.
export function GalleryEmpty({
  filtered,
  onReset,
}: {
  filtered: boolean
  onReset: () => void
}) {
  const texts = filtered ? CATALOG.gallery.emptyFiltered : CATALOG.gallery.empty

  return (
    <div role="status">
      <ListEmpty
        icon={filtered ? SearchX : Images}
        title={texts.title}
        description={texts.description}
        actionLabel={filtered ? CATALOG.gallery.emptyFiltered.reset : undefined}
        onAction={filtered ? onReset : undefined}
      />
    </div>
  )
}

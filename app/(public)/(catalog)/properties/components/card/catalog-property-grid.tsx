import { cn } from "cn"

import { PropertyGalleryCard } from "@/app/(public)/catalog/components/property-gallery-card"
import { CATALOG } from "@/constants/catalog"
import type { CatalogProperty } from "@/features/properties/dto/schema"

// Quatre colonnes sur grand écran (313 px à 1440 de large, maquette `cD4Ck`), trois, deux, puis une seule sur
// smartphone. Une rangée incomplète garde des cartes de la même taille : la grille ne les étire pas, la fin de la rangée
// reste vide. `CatalogLoadingRow` reprend la même grille.
export const CATALOG_GRID =
  "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"

// Les résultats (`lqBKR`) : une liste de cartes de la Galerie (`PropertyGalleryCard`, sans prix ni surface), chacune un
// lien vers la fiche du bien. **Chaque `li` a pour clé l'id du bien** : une page qui arrive ajoute ses cartes à la suite
// sans remonter celles déjà là (c'est sur ces nouvelles cartes que l'entrée échelonnée viendra se poser,
// `data-catalog-card`). Pendant le chargement d'autres filtres, les cartes d'avant restent, atténuées
// (`isRefetching`).
export function CatalogPropertyGrid({
  properties,
  isRefetching,
  isBusy,
}: {
  properties: CatalogProperty[]
  isRefetching: boolean
  isBusy: boolean
}) {
  return (
    <ul
      aria-label={CATALOG.properties.results}
      aria-busy={isBusy}
      className={cn(
        CATALOG_GRID,
        "transition-opacity duration-300 motion-reduce:transition-none",
        isRefetching && "opacity-50"
      )}
    >
      {properties.map((property) => (
        <li key={property.id} data-catalog-card>
          <PropertyGalleryCard property={property} />
        </li>
      ))}
    </ul>
  )
}

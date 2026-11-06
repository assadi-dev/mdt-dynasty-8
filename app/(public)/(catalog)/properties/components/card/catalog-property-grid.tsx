"use client"

import { cn } from "cn"
import { useState } from "react"

import { CATALOG } from "@/constants/catalog"
import type { CatalogProperty } from "@/features/properties/dto/schema"

import { useEntranceObserver } from "../../hooks/use-entrance-observer"
import { CatalogPropertyCard, type CardEntrance } from "./catalog-property-card"

// Quatre colonnes sur grand écran (313 px à 1440 de large, maquette `cD4Ck`), trois, deux, puis une seule sur
// smartphone. Une rangée incomplète garde des cartes de la même taille : la grille ne les étire pas, la fin de la rangée
// reste vide. `CatalogLoadingRow` reprend la même grille.
export const CATALOG_GRID =
  "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"

// Les résultats (`lqBKR`) : une liste de cartes de la Galerie (`PropertyGalleryCard`, sans prix ni surface), chacune un
// lien vers la fiche du bien. **Chaque `li` a pour clé l'id du bien** : une page qui arrive ajoute ses cartes à la suite
// sans remonter celles déjà là, et seules les nouvelles entrent (`CatalogPropertyCard`).
//
// `entrance` : comment entrent les cartes présentes au montage de la grille (`page` : avec la cascade de la page ;
// `view` : à leur arrivée à l'écran). Celles qui s'ajoutent ensuite entrent toujours à leur arrivée à l'écran, par un
// seul observateur pour toute la grille (`useEntranceObserver`).
//
// Pendant le chargement d'autres filtres (`isRefetching`), les cartes d'avant restent, atténuées en douceur : l'opacité
// descend à 45 % en 0,3 s, mais seulement après 0,15 s (une réponse rapide ne fait pas clignoter la grille) ; elle
// remonte sans attendre. Pas de recul (`scale`) : la grille peut porter des dizaines de cartes au panneau flouté, la
// redessiner à chaque image coûterait cher pour un signal que l'opacité donne déjà. En mouvement réduit, le fondu
// reste (il ne déplace rien), raccourci.
export function CatalogPropertyGrid({
  properties,
  entrance,
  isRefetching,
  isBusy,
}: {
  properties: CatalogProperty[]
  entrance: CardEntrance
  isRefetching: boolean
  isBusy: boolean
}) {
  const observer = useEntranceObserver()
  // Les biens présents au montage de la grille : eux seuls suivent `entrance`.
  const [initialIds] = useState(
    () => new Set(properties.map((property) => property.id))
  )

  return (
    <ul
      aria-label={CATALOG.properties.results}
      aria-busy={isBusy}
      className={cn(
        CATALOG_GRID,
        "transition-opacity duration-300 ease-out motion-reduce:duration-150",
        isRefetching && "opacity-45 delay-150"
      )}
    >
      {properties.map((property, index) => (
        <CatalogPropertyCard
          key={property.id}
          property={property}
          index={index}
          entrance={
            entrance === "page" && initialIds.has(property.id) ? "page" : "view"
          }
          observer={observer}
        />
      ))}
    </ul>
  )
}

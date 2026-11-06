"use client"

import { cn } from "cn"
import { useState, type ReactNode } from "react"

import { useEntranceObserver } from "../hooks/use-entrance-observer"
import { CATALOG_ENTRANCE } from "../lib/catalog-entrance"
import { CatalogEntranceItem, type CardEntrance } from "./catalog-entrance-item"

// La grille d'une page à défilement infini du catalogue public : `/properties` et `/decorators` n'ont de différent que
// leurs colonnes (`className`) et leur carte (`renderItem`). **Chaque `li` a pour clé l'id de l'élément** : une page qui
// arrive ajoute ses cartes à la suite sans remonter celles déjà là, et seules les nouvelles entrent
// (`CatalogEntranceItem`).
//
// `entrance` : comment entrent les cartes présentes au montage de la grille (`page` : avec la cascade de la page ;
// `view` : à leur arrivée à l'écran). Celles qui s'ajoutent ensuite entrent toujours à leur arrivée à l'écran, par un
// seul observateur pour toute la grille (`useEntranceObserver`).
//
// `cardsAt` : le départ de la première carte dans la cascade de la page. Par défaut `CATALOG_ENTRANCE.cards` (après le
// panneau de filtres de `/properties`) ; une page sans panneau passe `CATALOG_ENTRANCE.cardsWithoutPanel`.
//
// Pendant le chargement d'autres filtres (`isRefetching`), les cartes d'avant restent, atténuées en douceur : l'opacité
// descend à 45 % en 0,3 s, mais seulement après 0,15 s (une réponse rapide ne fait pas clignoter la grille) ; elle
// remonte sans attendre. Pas de recul (`scale`) : la grille peut porter des dizaines de cartes au panneau flouté, la
// redessiner à chaque image coûterait cher pour un signal que l'opacité donne déjà. En mouvement réduit, le fondu
// reste (il ne déplace rien), raccourci.
export function CatalogEntranceGrid<TItem extends { id: string }>({
  items,
  entrance,
  cardsAt = CATALOG_ENTRANCE.cards,
  label,
  className,
  isRefetching = false,
  isBusy = false,
  renderItem,
}: {
  items: TItem[]
  entrance: CardEntrance
  cardsAt?: number
  label: string
  // Les colonnes de la grille.
  className: string
  isRefetching?: boolean
  isBusy?: boolean
  renderItem: (item: TItem) => ReactNode
}) {
  const observer = useEntranceObserver()
  // Les éléments présents au montage de la grille : eux seuls suivent `entrance`.
  const [initialIds] = useState(() => new Set(items.map((item) => item.id)))

  return (
    <ul
      aria-label={label}
      aria-busy={isBusy}
      className={cn(
        className,
        "transition-opacity duration-300 ease-out motion-reduce:duration-150",
        isRefetching && "opacity-45 delay-150"
      )}
    >
      {items.map((item, index) => (
        <CatalogEntranceItem
          key={item.id}
          index={index}
          entrance={
            entrance === "page" && initialIds.has(item.id) ? "page" : "view"
          }
          cardsAt={cardsAt}
          observer={observer}
        >
          {renderItem(item)}
        </CatalogEntranceItem>
      ))}
    </ul>
  )
}

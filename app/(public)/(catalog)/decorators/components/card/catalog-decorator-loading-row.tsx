import { cn } from "cn"

import { DecoratorCardSkeleton } from "@/app/(public)/catalog/components/decorator-card-skeleton"

import { CATALOG_DECORATOR_GRID } from "./catalog-decorator-grid"

// Une case par colonne : deux dès le smartphone, la 3ᵉ à trois colonnes (`md`), la 4ᵉ à quatre (`xl`). La rangée fait donc
// toujours exactement une rangée de la grille.
const CELLS = ["", "", "hidden md:flex", "hidden xl:flex"]

// La rangée de chargement : des squelettes **aux dimensions des cartes**, sur la grille des résultats, jamais de spinner. Sous
// la grille pendant que la page suivante arrive ; deux rangées (`rows`) au premier chargement, quand le préchargement serveur
// n'a rien donné. Décorative (`aria-hidden`) : le pied de liste annonce le chargement.
export function CatalogDecoratorLoadingRow({
  rows = 1,
  className,
}: {
  rows?: number
  className?: string
}) {
  return (
    <div
      aria-hidden
      data-catalog-loading
      className={cn("flex flex-col gap-8 md:gap-10", className)}
    >
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} className={CATALOG_DECORATOR_GRID}>
          {CELLS.map((cell, index) => (
            <DecoratorCardSkeleton key={index} className={cn("w-full", cell)} />
          ))}
        </div>
      ))}
    </div>
  )
}

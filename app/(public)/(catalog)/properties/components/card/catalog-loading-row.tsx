import { cn } from "cn"

import { PropertyGalleryCardSkeleton } from "@/app/(public)/catalog/components/property-gallery-card-skeleton"
import { CARD_FRAME } from "@/app/(public)/catalog/lib/card-frame"

import { CATALOG_GRID } from "./catalog-property-grid"

// Une case par colonne : deux dès le mobile, la 3ᵉ à trois colonnes (`lg`), la 4ᵉ à quatre (`xl`). La rangée fait donc
// toujours exactement une rangée de la grille.
const CELLS = ["", "", "hidden lg:block", "hidden xl:block"]

// La rangée de chargement (`s7jwdZ` « Loading Row », maquette `cD4Ck`) : des squelettes **aux dimensions exactes des
// cartes**, sur la grille des résultats, jamais de spinner. Sous la grille pendant que la page suivante arrive ; deux
// rangées (`rows`) au premier chargement, quand le préchargement serveur n'a rien donné. Décorative (`aria-hidden`) : le
// pied de liste annonce le chargement.
export function CatalogLoadingRow({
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
      className={cn("flex flex-col gap-5", className)}
    >
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} className={CATALOG_GRID}>
          {CELLS.map((cell, index) => (
            <PropertyGalleryCardSkeleton
              key={index}
              className={cn(CARD_FRAME, cell)}
            />
          ))}
        </div>
      ))}
    </div>
  )
}

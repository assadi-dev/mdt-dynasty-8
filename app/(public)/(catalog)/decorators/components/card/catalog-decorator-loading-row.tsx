import { cn } from "cn"

import { DecoratorCardSkeleton } from "@/app/(public)/catalog/components/decorator-card-skeleton"

import { CATALOG_DECORATOR_GRID } from "./catalog-decorator-grid"

// Une case par colonne : deux dès le smartphone, la 3ᵉ à trois colonnes (`md`), la 4ᵉ à quatre (`xl`). La rangée fait donc
// toujours exactement une rangée de la grille.
const CELLS = ["", "", "hidden md:flex", "hidden xl:flex"]

// Les squelettes : **aux dimensions des cartes**, sur la grille des résultats, jamais de spinner. Décoratifs (`aria-hidden`) :
// le pied de liste annonce le chargement.
//
// - `rows` (premier chargement, quand le préchargement serveur n'a rien donné) : des rangées pleines, quelle que soit la
//   largeur ;
// - `count` (page suivante) : **une case par décorateur attendu** (12, ou ce qui reste), dans la même grille que les cartes.
//   Chaque carte qui arrive prend la place exacte d'un squelette : rien ne bouge en dessous. Avec une seule rangée, les
//   rangées suivantes poussaient d'un coup le pied de liste et le pied de page vers le bas, à l'écran s'ils y étaient (CLS
//   mesuré à 390 px : 1,44 sur deux pages ; 0 après, cf. decisions/decorateurs.md, « Mouvement »). La place se prend au
//   début du chargement, quand le pied de liste est encore à 400 px sous l'écran (`useInfiniteSentinel`).
export function CatalogDecoratorLoadingRow({
  rows = 1,
  count,
  className,
}: {
  rows?: number
  count?: number
  className?: string
}) {
  return (
    <div
      aria-hidden
      data-catalog-loading
      className={cn("flex flex-col gap-8 md:gap-10", className)}
    >
      {count === undefined ? (
        Array.from({ length: rows }, (_, row) => (
          <div key={row} className={CATALOG_DECORATOR_GRID}>
            {CELLS.map((cell, index) => (
              <DecoratorCardSkeleton
                key={index}
                className={cn("w-full", cell)}
              />
            ))}
          </div>
        ))
      ) : (
        <div className={CATALOG_DECORATOR_GRID}>
          {Array.from({ length: count }, (_, index) => (
            <DecoratorCardSkeleton key={index} className="w-full" />
          ))}
        </div>
      )}
    </div>
  )
}

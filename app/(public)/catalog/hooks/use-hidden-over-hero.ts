"use client"

import { usePathname } from "next/navigation"

import { APP_PAGES } from "@/core/page-and-routes"

import { useScrolled } from "./use-scrolled"

// Le défilement, en pixels, à partir duquel les barres mobiles apparaissent sur l'accueil.
export const HERO_REVEAL_SCROLL = 100

// Les barres mobiles du catalogue (`MobileNavbar` en haut, `CatalogTabBar` en bas) sont **masquées sur le hero de l'accueil**,
// plein écran, tant que la page n'a pas défilé de `HERO_REVEAL_SCROLL` px : elles apparaissent ensuite ; en remontant sous ce seuil, elles se
// masquent de nouveau (on est revenu sur le hero). Seul
// l'accueil a ce hero : sur `/properties`, `/decorators` et la fiche d'un bien, elles sont visibles dès le haut de page (on
// n'y arriverait sinon sans aucune navigation). Faux côté serveur et au premier rendu, comme `useScrolled` : l'accueil est
// donc rendu barres masquées, sans éclair, puis elles arrivent si la page est déjà défilée (rechargement en milieu de page).
//
// Ne concerne pas la navbar en verre du bureau (`GlassNavbar`), qui reste visible sur le hero.
export function useHiddenOverHero() {
  const pathname = usePathname()
  const scrolled = useScrolled(HERO_REVEAL_SCROLL)
  return pathname === APP_PAGES.catalog.path && !scrolled
}

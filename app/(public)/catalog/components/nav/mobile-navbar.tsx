"use client"

import { User } from "lucide-react"
import Link from "next/link"
import { cn } from "cn"

import { ThemeSelect } from "@/components/shared/ThemeSelect/theme-select"
import { APP_PAGES } from "@/core/page-and-routes"

import { useHiddenOverHero } from "../../hooks/use-hidden-over-hero"
import { useScrolled } from "../../hooks/use-scrolled"
import { CatalogLogo } from "./catalog-logo"

// La barre du haut du catalogue public **sous `lg`** (`GlassNavbar` prend le relais dès `lg`, avec ses liens) : pas la pilule en verre du
// bureau, mais une bande **sur toute la largeur de l'écran**, collée en haut — ni marge autour, ni liseré, ni coins
// arrondis. Verre conservé (`lux-ink` à 65 % flouté, à 85 % une fois la page défilée) et la même ombre que la pilule ; une
// seule gouttière de 16 px de chaque côté, celle des sections. Le logo est plus petit que sur le bureau (28 px au lieu de
// 36) et la barre plus basse (64 px, 56 une fois défilée : la même réduction qu'au bureau).
//
// Elle ne porte aucun lien de navigation : ceux-ci sont dans la barre du bas (`CatalogTabBar`). Reste le logo (vers
// l'accueil) et, tout à droite, un rond à l'icône seule vers le tableau de bord (`proxy.ts` renvoie vers la connexion,
// puis ici, un visiteur sans session) ; le style du bouton rond or.
//
// **Sur le hero de l'accueil, elle est masquée** (remontée hors de l'écran, en fondu) jusqu'à 100 px de défilement
// (`useHiddenOverHero`) ; masquée, elle est `inert` : ni clic ni focus clavier sur ce qu'on ne voit pas.
export function MobileNavbar() {
  const scrolled = useScrolled()
  const hidden = useHiddenOverHero()

  return (
    <header
      inert={hidden}
      className={cn(
        "dark isle fixed inset-x-0 top-0 z-50 flex items-center justify-between bg-background/94 px-4 shadow-lux-nav backdrop-blur-lux-lg transition-all duration-300 motion-reduce:transition-none lg:hidden dynasty:bg-isle dynasty:backdrop-blur-none",
        scrolled ? "h-14 bg-background/85" : "h-16",
        hidden && "-translate-y-full opacity-0"
      )}
    >
      <CatalogLogo className="h-7" />
      <div className="flex items-center gap-2">
        <ThemeSelect className="size-10 border-tint/40 bg-tint/8 text-gold-soft hover:bg-tint/16" />
        <Link
          href={APP_PAGES.dashboard.path}
          aria-label={APP_PAGES.dashboard.label}
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-tint/40 bg-tint/8 text-gold-soft transition-colors hover:bg-tint/16 focus-visible:shadow-lux-focus focus-visible:outline-none"
        >
          <User aria-hidden className="size-4.5" />
        </Link>
      </div>
    </header>
  )
}

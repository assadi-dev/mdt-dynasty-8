"use client"

import { User } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "cn"

import { ThemeSelect } from "@/components/shared/ThemeSelect/theme-select"
import { APP_PAGES } from "@/core/page-and-routes"

import { useScrolled } from "../../hooks/use-scrolled"
import { CATALOG_NAV_LINKS, isCatalogNavLinkActive } from "../../lib/nav-links"
import { CatalogLogo } from "./catalog-logo"
import { UtilityLine } from "./utility-line"

// Barre flottante en verre (option B retenue, cf. maquette/decisions/accueil-catalogue.md
// §3) : ligne utilitaire visible en haut de page, qui disparaît et se réduit au scroll.
// Partagée par `/`, `/properties` et la fiche bien (`app/(public)/(catalog)/layout.tsx`) :
// elle ne se remonte pas à la navigation entre ces pages. **Dès `lg` seulement** : en dessous, c'est `MobileNavbar`
// (une bande sur toute la largeur, sans liseré) qui la remplace, et `CatalogTabBar`, la barre du bas, qui porte les liens
// (`CATALOG_NAV_LINKS`).
export function GlassNavbar() {
  const pathname = usePathname()
  const scrolled = useScrolled()
  // Le verre encre/65 est pensé pour flotter sur la photo du hero ; posé sur du papier ivoire il donne un gris brun
  // terne (liens à 3,59:1). Hors de l'accueil, la pastille est presque opaque.
  const overHero = pathname === APP_PAGES.catalog.path

  return (
    <div className="fixed inset-x-0 top-0 z-50 mx-auto hidden max-w-[90%] flex-col items-center gap-2 pt-3 lg:flex">
      <nav
        aria-label="Navigation principale"
        className={cn(
          "dark isle flex w-full items-center justify-between rounded-full border border-tint/20 px-6 shadow-lux-nav backdrop-blur-lux-lg transition-all duration-300 dynasty:border-isle-border dynasty:bg-isle dynasty:pr-4 dynasty:backdrop-blur-none",
          scrolled
            ? "mx-6 h-14 bg-background/85"
            : overHero
              ? "mx-12 h-18 bg-background/65"
              : "mx-12 h-18 bg-background/94"
        )}
      >
        <CatalogLogo />

        <ul className="flex items-center gap-1">
          {CATALOG_NAV_LINKS.map((link) => {
            const active = isCatalogNavLinkActive(link.href, pathname)
            return (
              <li key={link.label}>
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-full px-4 py-2 font-lux-body text-[13px] text-subtle transition-colors hover:text-foreground dynasty:inline-flex dynasty:items-center dynasty:gap-2",
                    active &&
                      "bg-tint/14 font-medium text-foreground dynasty:bg-isle-deep dynasty:before:size-1.5 dynasty:before:rounded-full dynasty:before:bg-primary dynasty:before:content-['']"
                  )}
                >
                  {link.label}
                </Link>
              </li>
            )
          })}
        </ul>

        <div className="flex items-center gap-4">
          <ThemeSelect className="size-9 border-tint/40 bg-tint/8 text-gold-soft hover:bg-tint/16" />
          <Link
            href={APP_PAGES.signIn.path}
            className="flex items-center gap-1.5 font-lux-body text-[12.5px] text-subtle transition-colors hover:text-foreground dynasty:h-10 dynasty:gap-2 dynasty:rounded-full dynasty:bg-primary dynasty:px-4.5 dynasty:font-semibold dynasty:text-primary-foreground dynasty:hover:bg-primary-soft dynasty:hover:text-primary-foreground"
          >
            <User className="size-4" />
            Espace membre
          </Link>
        </div>
      </nav>
    </div>
  )
}

"use client"

import { User } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "cn"

import { APP_PAGES } from "@/core/page-and-routes"

import { useScrolled } from "../../hooks/use-scrolled"
import { UtilityLine } from "./utility-line"

// « Biens » et « Décorateurs » pointent vers des repères de l'accueil tant que `/properties`
// et la page publique des décorateurs n'existent pas (cf.
// maquette/decisions/catalogue-biens.md) — à remplacer par leurs vraies routes une fois ces
// pages construites, sans toucher au reste de ce composant.
const NAV_LINKS = [
  { label: "Accueil", href: APP_PAGES.catalog.path },
  { label: "Biens", href: "#selection" },
  { label: "Décorateurs", href: "#decorateurs" },
] as const

// Barre flottante en verre (option B retenue, cf. maquette/decisions/accueil-catalogue.md
// §3) : ligne utilitaire visible en haut de page, qui disparaît et se réduit au scroll.
// Partagée par `/`, `/properties` et la fiche bien (`app/(public)/(catalog)/layout.tsx`) :
// elle ne se remonte pas à la navigation entre ces pages.
export function GlassNavbar() {
  const pathname = usePathname()
  const scrolled = useScrolled()

  return (
    <div className="fixed inset-x-0 top-0 z-50 mx-auto flex flex-col items-center gap-2 pt-3 sm:max-w-[90%]">
      {!scrolled && <UtilityLine className="w-full px-6" />}

      <nav
        aria-label="Navigation principale"
        className={cn(
          "flex w-full items-center justify-between rounded-full border border-lux-gold/20 bg-lux-ink/65 px-6 shadow-lux-nav backdrop-blur-lux-lg transition-all duration-300",
          scrolled ? "mx-6 h-14 bg-lux-ink/85" : "mx-12 h-18"
        )}
      >
        <Link
          href={APP_PAGES.catalog.path}
          aria-label="Dynasty 8 — Accueil"
          className="flex items-center"
        >
          {/* `public/logo.png` : blanc et or sur fond transparent, 755×390. La hauteur fixe, la
              largeur suit le ratio. */}
          <Image
            src="/logo.png"
            alt=""
            width={755}
            height={390}
            priority
            className="h-9 w-auto"
          />
        </Link>

        <ul className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => {
            const active = link.href === pathname
            return (
              <li key={link.label}>
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-full px-4 py-2 font-lux-body text-[13px] text-lux-text-nav transition-colors hover:text-lux-cream",
                    active && "bg-lux-gold/14 font-medium text-lux-cream"
                  )}
                >
                  {link.label}
                </Link>
              </li>
            )
          })}
        </ul>

        <Link
          href={APP_PAGES.signIn.path}
          className="hidden items-center gap-1.5 font-lux-body text-[12.5px] text-lux-text-nav transition-colors hover:text-lux-cream sm:flex"
        >
          <User className="size-4" />
          Espace membre
        </Link>
      </nav>
    </div>
  )
}

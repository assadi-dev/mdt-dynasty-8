"use client"

import { ArrowUp } from "lucide-react"
import Image from "next/image"
import { cn } from "cn"

import { ArrowButton } from "../arrow-button"
import { Eyebrow } from "../eyebrow"
import { AGENCY_HOURS } from "../../lib/agency-hours"
import { TAB_BAR_CLEARANCE } from "../../lib/nav-links"

// Liens légaux : pages pas encore créées (cf. maquette/decisions/accueil-catalogue.md §9) —
// texte seul pour l'instant, pas de lien mort.
const LEGAL_LABELS = ["Mentions légales", "Confidentialité", "CGU", "Cookies"] as const

// Pied de page, copie unique partagée par `/`, `/properties` et la fiche bien (note Footer
// V4, `OFMGQ`) : bloc horaires, bloc marque, barre légale. `id="footer"` : cible du CTA
// « Prendre rendez-vous » de la navbar.
export function CatalogFooter() {
  return (
    <footer
      id="footer"
      className={cn(
        "dark isle border-t border-tint/20 bg-deep dynasty:border-t-0 dynasty:bg-ink",
        TAB_BAR_CLEARANCE
      )}
    >
      <div className="flex flex-col items-center gap-11 px-6 py-16 text-center sm:px-16 sm:py-19 dynasty:bg-isle">
        <div className="flex flex-col items-center gap-3">
          <Eyebrow rule="both">Horaires</Eyebrow>
          <p className="flex flex-wrap items-baseline justify-center gap-2 font-lux text-foreground">
            <span className="text-[32px] font-normal sm:text-[42px]">{AGENCY_HOURS.days}</span>
            <span className="text-[34px] font-medium text-gold italic sm:text-[44px] dynasty:text-gold-display">
              {AGENCY_HOURS.range}
            </span>
          </p>
        </div>

        <div aria-hidden className="h-px w-full max-w-5xl bg-foreground/8 dynasty:bg-isle-line" />

        <div className="flex flex-col items-center gap-4">
          <Image
            src="/logo.png"
            alt="Dynasty 8"
            width={755}
            height={390}
            className="h-auto w-[150px]"
          />
          <p className="max-w-[520px] font-lux-body text-[12.5px] leading-[1.7] text-muted-foreground">
            Agence de location d&apos;adresses d&apos;exception sur la Côte d&apos;Azur. Chaque bien
            visité, vérifié et mis en scène.
          </p>
        </div>
      </div>

      <div className="flex flex-col items-center gap-4 border-t border-foreground/8 px-6 py-5 font-lux-body text-[11.5px] text-meta sm:flex-row sm:justify-between sm:px-16 dynasty:border-t-0">
        <span>© {new Date().getFullYear()} Dynasty 8 — Tous droits réservés</span>
        <ul className="flex flex-wrap items-center justify-center gap-6">
          {LEGAL_LABELS.map((label) => (
            <li key={label}>{label}</li>
          ))}
        </ul>
        <div className="flex items-center gap-3">
          <span className="text-[10px] tracking-[0.18em] uppercase">Haut de page</span>
          <ArrowButton
            icon={ArrowUp}
            label="Haut de page"
            onClick={() => {
              const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
              window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" })
            }}
          />
        </div>
      </div>
    </footer>
  )
}

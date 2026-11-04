"use client"

import { ArrowDown } from "lucide-react"

import { Eyebrow } from "@/app/(public)/catalog/components/eyebrow"

// Fond attendu : vidéo en boucle (villa ensoleillée, cf.
// maquette/decisions/accueil-catalogue.md §10 « Assets ») — pas encore d'asset réel, un
// dégradé lux fait l'affaire en attendant. Les voiles (`bg-scrim-hero-*`, déjà en
// utilitaires) restent les mêmes une fois la vidéo branchée.
function HeroBackground() {
  return (
    <div aria-hidden className="absolute inset-0">
      <div className="absolute inset-0 bg-gradient-to-br from-lux-surface-3 via-lux-ink to-lux-ink" />
      <div className="absolute inset-0 bg-scrim-hero-vignette" />
      <div className="absolute inset-0 bg-scrim-hero-bottom" />
    </div>
  )
}

// Hero plein écran (frame `AzNTe`, note `jSpjw`) : pas de recherche ni de filtre ici (la
// recherche est dans l'en-tête de la Galerie, cf. §10 point ouvert #21 de la note système).
// Le CTA de défilement avance d'un écran plutôt que de viser un repère nommé : rien
// n'existe encore sous le Hero, la section Sélection prendra naturellement sa place.
export function HeroSection() {
  return (
    <section className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden px-6 text-center">
      <HeroBackground />

      <div className="relative z-10 flex max-w-[640px] flex-col items-center gap-6">
        <Eyebrow rule="both">Agence immobilière &amp; décoration</Eyebrow>

        <h1 className="flex flex-col font-lux text-lux-cream">
          <span className="text-[44px] leading-[1.18] font-light sm:text-[62px]">
            Bienvenue dans
          </span>
          <span className="text-[56px] leading-[1.1] font-medium sm:text-[86px]">
            l&apos;Art de l&apos;Adresse
          </span>
        </h1>

        <p className="max-w-[460px] font-lux-body text-[15px] leading-[1.7] text-lux-text-soft">
          Des biens d&apos;exception, des intérieurs signés par nos décorateurs.
          <br />
          Chaque adresse devient une expérience.
        </p>

        {/* Compteur statique en attendant la lecture publique des biens (cf.
            maquette/decisions/accueil-catalogue.md §6/§7) */}
        <div className="mt-2 flex items-center gap-3 rounded-full border border-lux-gold/12 bg-lux-ink/65 px-4 py-2 backdrop-blur-lux-sm">
          <span className="relative flex size-2.5 items-center justify-center">
            <span
              aria-hidden
              className="absolute inline-flex size-full animate-lux-pulse-dot rounded-full bg-lux-gold/50"
            />
            <span className="relative inline-flex size-1.5 rounded-full bg-lux-gold" />
          </span>
          <span className="font-lux-body text-[12.5px] font-medium text-lux-cream">
            312 biens disponibles
          </span>
          <span aria-hidden className="h-3 w-px bg-lux-cream/20" />
          <span className="font-lux-body text-[11.5px] text-lux-muted">Mis à jour aujourd&apos;hui</span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
          window.scrollBy({ top: window.innerHeight * 0.9, behavior: reduced ? "auto" : "smooth" })
        }}
        aria-label="Découvrir nos biens"
        className="absolute bottom-16 flex flex-col items-center gap-3"
      >
        <span className="font-lux-body text-[10.5px] tracking-[0.18em] text-lux-text-nav uppercase">
          Découvrir nos biens
        </span>
        <span className="relative flex size-14 items-center justify-center">
          <span
            aria-hidden
            className="absolute inset-0 animate-lux-wave rounded-full border border-lux-gold/40"
          />
          <span
            aria-hidden
            className="absolute inset-0 animate-lux-wave rounded-full border border-lux-gold/40 [animation-delay:0.4s]"
          />
          <span
            aria-hidden
            className="absolute inset-0 animate-lux-wave rounded-full border border-lux-gold/40 [animation-delay:0.8s]"
          />
          <span className="relative inline-flex size-14 animate-lux-bounce-y items-center justify-center rounded-full border border-lux-gold/40 bg-lux-gold/8 text-lux-gold-soft shadow-lux-gold">
            <ArrowDown className="size-5" />
          </span>
        </span>
      </button>
    </section>
  )
}

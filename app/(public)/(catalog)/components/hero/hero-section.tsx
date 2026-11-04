"use client"

import { cn } from "cn"
import { ArrowDown } from "lucide-react"

import { Reveal } from "@/components/shared/Motion/reveal"

import { HERO_ENTRANCE, VISIBLE_WITHOUT_JS } from "./hero-entrance"
import { HeroEyebrow } from "./hero-eyebrow"
import { MaskedWords } from "./masked-words"

// Le sous-titre, le badge et le libellé du CTA entrent sobrement, après le titre.
const SUBTITLE_OFFSET = { y: 12 }
const FOOTER_OFFSET = { y: 8 }

// Fond attendu : vidéo en boucle (villa ensoleillée, cf.
// note `wCrk0` de la maquette, §10 « Assets ») — pas encore d'asset réel, un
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
// recherche est dans l'en-tête de la Galerie).
// Le CTA de défilement avance d'un écran plutôt que de viser un repère nommé : rien
// n'existe encore sous le Hero, la section Sélection prendra naturellement sa place.
export function HeroSection() {
  return (
    <section className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden px-6 text-center">
      <HeroBackground />

      <div className="relative z-10 flex max-w-[640px] flex-col items-center gap-6">
        <HeroEyebrow>Agence immobilière &amp; décoration</HeroEyebrow>

        <h1 className="flex flex-col font-lux text-lux-cream">
          <span className="text-[44px] leading-[1.18] font-light sm:text-[62px]">
            <MaskedWords
              text="Bienvenue dans"
              delay={HERO_ENTRANCE.firstLine}
            />
          </span>{" "}
          <span className="text-[56px] leading-[1.1] font-medium sm:text-[86px]">
            <MaskedWords
              text="l'Art de l'Adresse"
              delay={HERO_ENTRANCE.secondLine}
            />
          </span>
        </h1>

        <p className="max-w-[460px] font-lux-body text-[15px] leading-[1.7] text-lux-text-soft">
          <Reveal
            as="span"
            className={cn("block", VISIBLE_WITHOUT_JS)}
            delay={HERO_ENTRANCE.subtitleFirst}
            from={SUBTITLE_OFFSET}
          >
            Des biens d&apos;exception, des intérieurs signés par nos
            décorateurs.
          </Reveal>{" "}
          <Reveal
            as="span"
            className={cn("block", VISIBLE_WITHOUT_JS)}
            delay={HERO_ENTRANCE.subtitleSecond}
            from={SUBTITLE_OFFSET}
          >
            Chaque adresse devient une expérience.
          </Reveal>
        </p>

        {/* Compteur statique en attendant la lecture publique des biens (cf.
            maquette/decisions/accueil-catalogue.md §6/§7) */}
        <Reveal
          className={cn(
            "mt-2 flex items-center gap-3 rounded-full border border-lux-gold/12 bg-lux-ink/65 px-4 py-2 backdrop-blur-lux-sm",
            VISIBLE_WITHOUT_JS
          )}
          delay={HERO_ENTRANCE.badge}
          from={FOOTER_OFFSET}
        >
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
          <span className="font-lux-body text-[11.5px] text-lux-muted">
            Mis à jour aujourd&apos;hui
          </span>
        </Reveal>
      </div>

      <button
        type="button"
        onClick={() => {
          const reduced = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
          ).matches
          window.scrollBy({
            top: window.innerHeight * 0.9,
            behavior: reduced ? "auto" : "smooth",
          })
        }}
        aria-label="Découvrir nos biens"
        className="absolute bottom-16 flex flex-col items-center gap-3"
      >
        <Reveal
          as="span"
          className={cn(
            "font-lux-body text-[10.5px] tracking-[0.18em] text-lux-text-nav uppercase",
            VISIBLE_WITHOUT_JS
          )}
          delay={HERO_ENTRANCE.scrollLabel}
          from={FOOTER_OFFSET}
        >
          Découvrir nos biens
        </Reveal>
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

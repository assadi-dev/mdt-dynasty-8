"use client"

import { cn } from "cn"
import { ArrowLeft, ArrowRight } from "lucide-react"
import Link from "next/link"

import { ArrowButton } from "@/app/(public)/catalog/components/arrow-button"
import { Eyebrow } from "@/app/(public)/catalog/components/eyebrow"
import { RevealOnView } from "@/app/(public)/catalog/components/reveal-on-view"
import { VISIBLE_WITHOUT_JS } from "@/app/(public)/catalog/lib/visible-without-js"
import { RevealItem } from "@/components/shared/Motion/reveal"
import { useCarousel } from "@/components/ui/carousel"
import { CATALOG } from "@/constants/catalog"
import { APP_PAGES } from "@/core/page-and-routes"

// Chaque élément de l'intro monte **depuis le bas** (48 px) en fondu, l'un après l'autre, à 0,1 s d'écart : l'eyebrow,
// les trois lignes du titre, le texte, le bouton, les flèches. Sous `prefers-reduced-motion`, `MotionConfig` ne garde que
// le fondu ; sans JavaScript, `VISIBLE_WITHOUT_JS` les laisse lisibles.
const RISE = { y: 48 }
const CASCADE_STAGGER = 0.1
// La cascade part quand le haut de l'intro franchit les trois quarts de l'écran : le texte entier est alors déjà dedans.
const TRIGGER_AT = 0.75

// Les deux flèches du carrousel (maquette : ronds de 46 px, la flèche active cerclée d'or). Elles lisent le carrousel
// shadcn qui les contient (`useCarousel`) : désactivées au début et à la fin de la piste, ou tant qu'elle n'a pas de
// quoi défiler.
function DecoratorsArrows() {
  const { scrollPrev, scrollNext, canScrollPrev, canScrollNext } = useCarousel()

  return (
    <div className="flex gap-3">
      <ArrowButton
        icon={ArrowLeft}
        size="md"
        label={CATALOG.decorators.previous}
        disabled={!canScrollPrev}
        onClick={scrollPrev}
      />
      <ArrowButton
        icon={ArrowRight}
        size="md"
        label={CATALOG.decorators.next}
        disabled={!canScrollNext}
        onClick={scrollNext}
      />
    </div>
  )
}

// La colonne de gauche de la section « Les signatures » (maquette `hSAsy`, 360 de large) : eyebrow, titre sur trois lignes
// (« Ceux qui », « habillent » en or italique, « nos murs »), texte, bouton « Voir les décorateurs » vers `/decorators`, et
// les flèches du carrousel, sur la même rangée que le bouton. À lire dans un `Carousel` : c'est lui que les flèches pilotent.
export function DecoratorsIntro() {
  return (
    <div className="pr-6 md:pr-10 lg:w-90 lg:shrink-0 lg:pr-0">
      <RevealOnView
        stagger={CASCADE_STAGGER}
        triggerAt={TRIGGER_AT}
        className="flex flex-col items-start gap-6.5 pt-1.5"
      >
        <RevealItem staggered from={RISE} className={VISIBLE_WITHOUT_JS}>
          <Eyebrow>{CATALOG.decorators.eyebrow}</Eyebrow>
        </RevealItem>

        {/* Le titre est un `h2` lu d'un trait ; ses trois lignes sont des `span` qui entrent chacune à son tour. */}
        <h2 className="flex flex-col font-lux text-foreground">
          <RevealItem
            as="span"
            staggered
            from={RISE}
            className={cn(
              "block text-[40px] leading-[1.08] font-normal sm:text-[52px]",
              VISIBLE_WITHOUT_JS
            )}
          >
            {CATALOG.decorators.titleStart}
          </RevealItem>{" "}
          <RevealItem
            as="span"
            staggered
            from={RISE}
            className={cn(
              "block text-[42px] leading-[1.08] font-medium text-gold italic sm:text-[54px]",
              VISIBLE_WITHOUT_JS
            )}
          >
            {CATALOG.decorators.titleAccent}
          </RevealItem>{" "}
          <RevealItem
            as="span"
            staggered
            from={RISE}
            className={cn(
              "block text-[40px] leading-[1.08] font-normal sm:text-[52px]",
              VISIBLE_WITHOUT_JS
            )}
          >
            {CATALOG.decorators.titleEnd}
          </RevealItem>
        </h2>

        <RevealItem staggered from={RISE} className={VISIBLE_WITHOUT_JS}>
          <p className="max-w-90 font-lux-body text-[13.5px] leading-[23px] text-muted-foreground">
            {CATALOG.decorators.description}
          </p>
        </RevealItem>

        {/* Une seule rangée : le bouton à gauche, les flèches à droite. Sous 380 px le bouton ne tient pas à côté
            d'elles : il est retiré (la page reste accessible par la navbar) et les flèches passent à gauche. */}
        <div className="flex w-full items-center justify-between gap-4">
          <RevealItem
            staggered
            from={RISE}
            className={cn("max-[380px]:hidden", VISIBLE_WITHOUT_JS)}
          >
            <Link
              href={APP_PAGES.catalogDecorators.path}
              className="inline-flex items-center gap-2.5 rounded-full bg-primary px-7.5 py-4 font-lux-body text-[13px] font-semibold whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary-soft focus-visible:shadow-lux-focus focus-visible:outline-none"
            >
              {CATALOG.decorators.cta}
              <ArrowRight aria-hidden className="size-3.5" />
            </Link>
          </RevealItem>

          <RevealItem staggered from={RISE} className={VISIBLE_WITHOUT_JS}>
            <DecoratorsArrows />
          </RevealItem>
        </div>
      </RevealOnView>
    </div>
  )
}

import { cn } from "cn"
import { ArrowRight } from "lucide-react"
import Link from "next/link"

import { RevealOnView } from "@/app/(public)/catalog/components/reveal-on-view"
import { PropertyGalleryCard } from "@/app/(public)/catalog/components/property-gallery-card"
import { CARD_FRAME } from "@/app/(public)/catalog/lib/card-frame"
import { VISIBLE_WITHOUT_JS } from "@/app/(public)/catalog/lib/visible-without-js"
import { RevealItem } from "@/components/shared/Motion/reveal"
import { CATALOG } from "@/constants/catalog"
import { APP_PAGES } from "@/core/page-and-routes"
import type { GalleryCategory } from "@/features/gallery/dto/schema"

// Chaque catégorie a sa propre cascade, qui part quand elle arrive à l'écran : la section est longue (trois catégories
// de plus de 450 px), une seule cascade jouerait les cartes du bas avant qu'on les voie. L'en-tête de la catégorie entre
// d'abord, les quatre cartes la suivent à 0,1 s l'une de l'autre. 75 % : le haut de l'en-tête a franchi les trois
// quarts de l'écran, les cartes, 64 px plus bas, sont déjà dedans.
const CASCADE_STAGGER = 0.1
const TRIGGER_AT = 0.75
const CARD_FROM = { y: 24, scale: 0.95 }
const HEADER_FROM = { y: 12 }

// La largeur d'une carte selon l'écran (`sizes` de sa photo), celle de la grille : deux colonnes (la moitié de l'écran)
// jusqu'à `xl`, quatre de 313 px au-delà.
const CARD_SIZES = "(min-width: 1280px) 313px, 50vw"

// Une catégorie de la Galerie (maquette `WMevK`) : son rang (« 01 »), son nom, le nombre de biens disponibles, un
// filet, « Tout voir » vers le catalogue complet, puis ses cartes en grille (quatre sur grand écran, **deux dessous, dès
// le mobile** : les cartes y gardent le rapport du grand écran, `CARD_FRAME`, et leur nom trop long est tronqué). Une
// catégorie qui a moins de quatre biens (des filtres posés) garde des cartes de la même taille : la grille ne les étire
// pas.
export function GalleryCategoryBlock({
  category,
  rank,
}: {
  category: GalleryCategory
  rank: number
}) {
  return (
    <RevealOnView
      stagger={CASCADE_STAGGER}
      triggerAt={TRIGGER_AT}
      className="flex flex-col gap-6"
    >
      <RevealItem
        staggered
        from={HEADER_FROM}
        className={cn(
          "flex flex-wrap items-center gap-x-4 gap-y-1",
          VISIBLE_WITHOUT_JS
        )}
      >
        <span
          aria-hidden
          className="font-lux text-[20px] leading-none font-normal text-lux-gold"
        >
          {String(rank).padStart(2, "0")}
        </span>
        <h3 className="font-lux text-[24px] leading-none font-medium text-lux-cream sm:text-[28px]">
          {category.name}
        </h3>
        <p className="order-last basis-full font-lux-body text-[11px] tracking-[1.4px] text-lux-text-dim sm:order-none sm:basis-auto">
          {CATALOG.gallery.count(category.availableCount)}
        </p>
        <span
          aria-hidden
          className="hidden h-px min-w-6 flex-1 bg-lux-cream/8 sm:block"
        />
        <Link
          href={APP_PAGES.catalogProperties.path}
          aria-label={CATALOG.gallery.seeAllLabel(category.name)}
          className="group/link ml-auto inline-flex items-center gap-2 rounded-xs font-lux-body text-xs text-lux-text-nav transition-colors hover:text-lux-cream focus-visible:shadow-lux-focus focus-visible:outline-none sm:ml-0"
        >
          {CATALOG.gallery.seeAll}
          <ArrowRight
            aria-hidden
            className="size-3.25 text-lux-gold transition-transform group-hover/link:translate-x-0.5 motion-reduce:transition-none"
          />
        </Link>
      </RevealItem>

      <ul className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
        {category.properties.map((property) => (
          <li key={property.id}>
            <RevealItem
              staggered
              from={CARD_FROM}
              className={VISIBLE_WITHOUT_JS}
            >
              <PropertyGalleryCard
                property={property}
                heading="h4"
                sizes={CARD_SIZES}
                className={CARD_FRAME}
              />
            </RevealItem>
          </li>
        ))}
      </ul>
    </RevealOnView>
  )
}

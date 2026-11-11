"use client"

import { cn } from "cn"
import { ArrowLeft, ArrowRight } from "lucide-react"

import { ArrowButton } from "@/app/(public)/catalog/components/arrow-button"
import { PropertyGalleryCard } from "@/app/(public)/catalog/components/property-gallery-card"
import { CARD_FRAME } from "@/app/(public)/catalog/lib/property-card-grid"
import { CATALOG } from "@/constants/catalog"

import { useFetchSimilarProperties } from "../hooks/use-fetch-similar-properties"
import { useScrollRail } from "../hooks/use-scroll-rail"
import {
  pickSimilarProperties,
  SIMILAR_PROPERTIES_ON_MOBILE,
  SIMILAR_PROPERTIES_VISIBLE_ON_MOBILE,
} from "../services/similar-properties.utils"
import { PropertySectionHeading } from "./property-section-heading"

const TEXTS = CATALOG.property.similar
const HEADING_ID = "fiche-bien-similaires"

// La largeur de la carte selon l'écran (`sizes` de la photo) : la moitié de l'écran dans le carousel mobile (deux cartes
// à la fois), puis les colonnes de la grille.
const CARD_SIZES = "(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, 50vw"

// La section « Biens similaires » : les cartes du catalogue (`PropertyGalleryCard`, réutilisée telle quelle). La route en
// rend 5 au plus, la section **en montre 4**, sans le bien courant ni doublon (`pickSimilarProperties`).
//
// - **Jusqu'à `sm` (mobile) : un carousel de 3 cartes, swipable.** Les cartes ont **les dimensions de celles du catalogue**
//   (`/properties`, deux par rangée sous `sm`) : la moitié de la largeur moins la moitié de l'écart de 12 px, et le rapport
//   313:400 du grand écran (`CARD_FRAME`, le gabarit commun du catalogue et de la Galerie de l'accueil), pas une hauteur
//   fixe. Deux cartes tiennent donc dans la largeur et la troisième attend à droite. La rangée défile au doigt et
//   s'aimante sur chaque carte (`snap-x`, comme le rail de vignettes de la galerie : du CSS), de bord à bord de l'écran
//   (la marge de la page est reprise en `px-4`). La 4ᵉ carte n'y existe pas (`max-sm:hidden`). **Deux flèches, des
//   icônes seules** (précédent / suivant), à droite du titre : elles font défiler d'une carte (`useScrollRail`),
//   s'éteignent au début et à la fin, et n'existent que s'il y a les 3 cartes (avec 2 ou moins, tout tient : rien à faire
//   défiler ; la liste le dit, même résultat sur le serveur et dans le navigateur, pas de saut de mise en page).
// - **Dès `sm` : la grille** de 4 cartes (deux colonnes, trois dès `lg`, quatre dès `xl`), rien ne défile.
//
// Un seul jeu de cartes dans le HTML (pas une version mobile et une version bureau) : le serveur rend la bonne mise en page
// sans connaître l'écran. Au clavier, le focus d'un lien fait défiler la rangée jusqu'à sa carte.
//
// **Masquée quand il n'y a aucun bien** (après ce filtre) : `page.tsx` a préchargé la liste, la section est donc présente (ou
// absente) dès le HTML du serveur ; pendant un chargement ou après un échec, rien (une section secondaire ne montre ni
// squelette ni erreur). Elle ne reçoit que l'id du bien : elle lit ses propres données, se retire seule.
//
// Chaque `li` a pour clé l'id du bien (`data-catalog-card`), comme la grille du catalogue.
export function SimilarProperties({ propertyId }: { propertyId: string }) {
  const { data } = useFetchSimilarProperties(propertyId)
  const properties = pickSimilarProperties(data ?? [], propertyId)
  const { attach, previous, next, canPrevious, canNext } =
    useScrollRail<HTMLUListElement>()
  if (properties.length === 0) return null

  // Les flèches du carousel mobile : seulement s'il y a de quoi défiler (plus de cartes que n'en montre la largeur), et
  // jamais dès `sm` (la grille ne défile pas).
  const hasArrows =
    Math.min(properties.length, SIMILAR_PROPERTIES_ON_MOBILE) >
    SIMILAR_PROPERTIES_VISIBLE_ON_MOBILE

  return (
    <section
      data-catalog-section="similar"
      aria-labelledby={HEADING_ID}
      className="flex flex-col gap-8"
    >
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <PropertySectionHeading
            id={HEADING_ID}
            eyebrow={TEXTS.eyebrow}
            title={TEXTS.title}
            accent={TEXTS.accent}
          />
        </div>
        {hasArrows && (
          <div className="flex shrink-0 gap-2 sm:hidden">
            <ArrowButton
              icon={ArrowLeft}
              size="md"
              label={TEXTS.previous}
              disabled={!canPrevious}
              onClick={previous}
            />
            <ArrowButton
              icon={ArrowRight}
              size="md"
              label={TEXTS.next}
              disabled={!canNext}
              onClick={next}
            />
          </div>
        )}
      </div>
      <ul
        ref={attach}
        className={cn(
          // Mobile : le carousel aimanté, qui sort des marges de la page jusqu'aux bords de l'écran. `overscroll-x-contain` :
          // arriver au bout de la rangée ne déclenche pas le « retour » du navigateur.
          "-mx-4 flex snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-3 overflow-x-auto overscroll-x-contain px-4",
          // Dès `sm` : la grille, sans défilement.
          "sm:mx-0 sm:grid sm:snap-none sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 lg:grid-cols-3 xl:grid-cols-4"
        )}
      >
        {properties.map((property, index) => (
          <li
            key={property.id}
            data-catalog-card
            className={cn(
              // Mobile : deux cartes dans la largeur (la moitié, moins la moitié de l'écart de 12 px), comme le catalogue.
              "w-[calc((100%-0.75rem)/2)] shrink-0 snap-start sm:w-auto",
              index >= SIMILAR_PROPERTIES_ON_MOBILE && "max-sm:hidden"
            )}
          >
            <PropertyGalleryCard
              property={property}
              sizes={CARD_SIZES}
              className={CARD_FRAME}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}

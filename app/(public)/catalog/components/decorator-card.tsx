import { cn } from "cn"

import { CATALOG } from "@/constants/catalog"
import type { PublicDecorator } from "@/features/decorators/dto/schema"
import { toFullName, toInitials } from "@/lib/full-name"

import type { PhotoLoading } from "../lib/photo-loading"
import { ParallaxPhoto } from "./parallax-photo"

// La carte d'un décorateur (maquette `hSAsy`) : son portrait au ratio 250 × 340 (rayon 6, liseré or), puis son nom « Prénom
// Nom » (Cormorant 22) et son style en italique or (Cormorant 14) **sous** la photo, pas en surimpression comme les cartes de
// biens. Pas de lien : il n'y a pas de page pour un décorateur. Avec `onOpen` (la grille de `/decorators`), un bouton couvre
// la carte et ouvre sa fenêtre ; au survol, le liseré et le nom passent à l'or. Sans `onOpen` (le carrousel de l'accueil), la
// carte reste une simple présentation.
//
// **Largeur réglable** : par défaut 250 px (`w-62.5`, le portrait fait alors 250 × 340), ce que garde le carrousel de
// l'accueil ; la grille de `/decorators` passe `w-full` et ses `sizes`. Le portrait suit la largeur par son ratio. Sous
// 224 px de large (`@container`, deux colonnes sur smartphone), le nom passe à 19 px et revient à la ligne plutôt que d'être
// coupé ; à 250 px, il reste à 22 px sur une ligne.
//
// La photo est une `ParallaxPhoto`, comme celles des biens (elle avance moins vite que sa carte au défilement, sans
// jamais être agrandie). Elle est facultative sur la fiche d'un décorateur, et peut ne pas charger : ses initiales sont
// posées **derrière** le cadre, et `fallback={null}` empêche l'image de repli d'un bien de les recouvrir.
export function DecoratorCard({
  decorator,
  className = "w-62.5",
  sizes = "250px",
  photoLoading,
  onOpen,
}: {
  decorator: PublicDecorator
  className?: string
  sizes?: string
  // Comment charger la photo : différée par défaut.
  photoLoading?: PhotoLoading
  // Ouvre la fenêtre du décorateur ; absent, la carte n'est pas cliquable.
  onOpen?: (decorator: PublicDecorator) => void
}) {
  return (
    <article
      className={cn("group @container relative flex flex-col gap-4", className)}
    >
      {onOpen && (
        <button
          type="button"
          onClick={() => onOpen(decorator)}
          aria-label={`${CATALOG.decoratorsPage.detail.open} ${toFullName(decorator)}`}
          className="absolute inset-0 z-10 cursor-pointer rounded-md outline-none focus-visible:shadow-lux-focus"
        />
      )}
      <div
        className={cn(
          "relative aspect-250/340 w-full overflow-hidden rounded-md border border-tint/35 bg-secondary",
          onOpen &&
            "transition-[border-color,box-shadow] duration-250 ease-out group-focus-within:border-ring group-focus-within:shadow-lux-gold group-hover:border-tint group-hover:shadow-lux-gold motion-reduce:transition-none"
        )}
      >
        <span
          aria-hidden
          className="absolute inset-0 grid place-items-center font-lux text-[56px] font-light text-gold/60"
        >
          {toInitials(decorator)}
        </span>
        {decorator.photoUrl && (
          <ParallaxPhoto
            {...photoLoading}
            src={decorator.photoUrl}
            fallback={null}
            sizes={sizes}
          />
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <h3
          className={cn(
            "font-lux text-[19px] leading-6.25 font-medium wrap-break-word text-foreground @[14rem]:truncate @[14rem]:text-[22px]",
            onOpen &&
              "transition-colors duration-250 ease-out group-focus-within:text-gold group-hover:text-gold motion-reduce:transition-none"
          )}
        >
          {toFullName(decorator)}
        </h3>
        {decorator.decorationType && (
          <p className="truncate font-lux text-[14px] leading-4.5 text-gold-soft italic">
            {decorator.decorationType}
          </p>
        )}
      </div>
    </article>
  )
}

import { ParallaxPhoto } from "@/app/(public)/catalog/components/parallax-photo"
import type { PublicDecorator } from "@/features/decorators/dto/schema"
import { toFullName, toInitials } from "@/lib/full-name"

// La carte d'un décorateur (maquette `hSAsy`, 250 de large) : son portrait de 250 × 340 (rayon 6, liseré or), puis son nom
// « Prénom Nom » (Cormorant 22) et son style en italique or (Cormorant 14) **sous** la photo, pas en surimpression
// comme les cartes de biens. Pas de lien : il n'y a pas de fiche publique d'un décorateur.
//
// La photo est une `ParallaxPhoto`, comme celles des biens (elle avance moins vite que sa carte au défilement, sans
// jamais être agrandie). Elle est facultative sur la fiche d'un décorateur, et peut ne pas charger : ses initiales sont
// posées **derrière** le cadre, et `fallback={null}` empêche l'image de repli d'un bien de les recouvrir.
export function DecoratorCard({ decorator }: { decorator: PublicDecorator }) {
  return (
    <article className="flex w-62.5 flex-col gap-4">
      <div className="relative h-85 overflow-hidden rounded-md border border-lux-gold/35 bg-lux-surface-2">
        <span
          aria-hidden
          className="absolute inset-0 grid place-items-center font-lux text-[56px] font-light text-lux-gold/60"
        >
          {toInitials(decorator)}
        </span>
        {decorator.photoUrl && (
          <ParallaxPhoto
            src={decorator.photoUrl}
            fallback={null}
            sizes="250px"
          />
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <h3 className="truncate font-lux text-[22px] leading-6.25 font-medium text-lux-cream">
          {toFullName(decorator)}
        </h3>
        {decorator.decorationType && (
          <p className="truncate font-lux text-[14px] leading-4.5 text-lux-gold-soft italic">
            {decorator.decorationType}
          </p>
        )}
      </div>
    </article>
  )
}

import { cn } from "cn"

import { ParallaxPhoto } from "@/app/(public)/catalog/components/parallax-photo"
import type { FeaturedProperty } from "@/features/featured-properties/dto/schema"

// Une vignette de la mosaïque : la photo qui remplit la carte, puis un pied avec le nom seul (Cormorant 21).
// Une colonne a une vignette de 330 et une de 266 de haut : la hauteur vient du parent (`className`), la photo
// prend ce qu'il reste au-dessus du pied. Pas encore de lien vers la fiche, comme `FeaturedPropertyCard`.
export function PropertyThumbnailCard({
  property,
  className,
}: {
  property: FeaturedProperty
  className?: string
}) {
  return (
    <article
      className={cn(
        "flex flex-col overflow-hidden rounded-lg border border-lux-gold/20 bg-lux-surface-2",
        className
      )}
    >
      <div className="relative min-h-0 flex-1">
        <ParallaxPhoto
          src={property.coverUrl}
          sizes="(min-width: 1024px) 316px, (min-width: 768px) 50vw, 100vw"
        />
      </div>
      <h3 className="truncate border-t border-lux-gold/16 px-5 py-4 font-lux text-[21px] leading-6 font-medium text-lux-cream">
        {property.name}
      </h3>
    </article>
  )
}

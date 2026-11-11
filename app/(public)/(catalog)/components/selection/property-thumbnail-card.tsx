import { cn } from "cn"

import { ParallaxPhoto } from "@/app/(public)/catalog/components/parallax-photo"
import type { FeaturedProperty } from "@/features/featured-properties/dto/schema"

// Une vignette de la mosaïque : la photo qui remplit la carte, puis un pied avec le nom seul (Cormorant 21 dès `lg`, 18
// et moins de marge dessous : la vignette n'y fait que 124 à 212 px de large, le nom trop long est tronqué).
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
          sizes="(min-width: 1440px) 316px, 25vw"
        />
      </div>
      <h3 className="truncate border-t border-lux-gold/16 px-3.5 py-4 font-lux text-[18px] leading-6 font-medium text-lux-cream lg:px-5 lg:text-[21px]">
        {property.name}
      </h3>
    </article>
  )
}

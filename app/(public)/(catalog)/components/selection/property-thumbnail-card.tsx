import { cn } from "cn"
import Link from "next/link"

import { ParallaxPhoto } from "@/app/(public)/catalog/components/parallax-photo"
import { CATALOG } from "@/constants/catalog"
import { APP_PAGES } from "@/core/page-and-routes"
import type { FeaturedProperty } from "@/features/featured-properties/dto/schema"

// Une vignette de la mosaïque : la photo qui remplit la carte, puis un pied avec le nom seul (Cormorant 21 dès `lg`, 18
// et moins de marge dessous : la vignette n'y fait que 124 à 212 px de large, le nom trop long est tronqué).
// Une colonne a une vignette de 330 et une de 266 de haut : la hauteur vient du parent (`className`), la photo
// prend ce qu'il reste au-dessus du pied. La carte entière mène à la fiche, comme `FeaturedPropertyCard`.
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
        "relative flex flex-col overflow-hidden rounded-lg border border-tint/20 bg-secondary has-focus-visible:shadow-lux-focus",
        className
      )}
    >
      <Link
        href={APP_PAGES.catalogProperty(property.id).path}
        aria-label={CATALOG.property.open(property.name)}
        className="absolute inset-0 z-10 rounded-lg outline-none"
      />
      <div className="relative min-h-0 flex-1">
        <ParallaxPhoto
          src={property.coverUrl}
          sizes="(min-width: 1440px) 316px, 25vw"
        />
      </div>
      <h3 className="truncate border-t border-tint/16 px-3.5 py-4 font-lux text-[18px] leading-6 font-medium text-foreground lg:px-5 lg:text-[21px]">
        {property.name}
      </h3>
    </article>
  )
}

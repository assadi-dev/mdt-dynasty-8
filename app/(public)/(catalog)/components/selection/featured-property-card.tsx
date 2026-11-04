import { cn } from "cn"
import { Sofa, Vault } from "lucide-react"

import { AttributePill } from "@/app/(public)/catalog/components/attribute-pill"
import { PropertyPhoto } from "@/app/(public)/catalog/components/property-photo"
import { CATALOG } from "@/constants/catalog"
import type { FeaturedProperty } from "@/features/featured-properties/dto/schema"
import { toSector } from "@/lib/property-format"

const CHEST_CAPACITY_FORMAT = new Intl.NumberFormat("fr-FR")

// La pastille du coffre : sa capacité, « sur demande », ou rien sans coffre (la seule pastille masquée, cf.
// maquette/decisions/accueil-catalogue.md §5).
function ChestPill({ property }: { property: FeaturedProperty }) {
  if (property.chestType === "none") return null
  const label =
    property.chestType === "chest"
      ? CATALOG.selection.chest(
          CHEST_CAPACITY_FORMAT.format(property.chestCapacity)
        )
      : CATALOG.selection.chestOnRequest
  return <AttributePill icon={Vault}>{label}</AttributePill>
}

// La grande carte de la mosaïque (656 × 620, rayon 8) : photo plein cadre sous le voile du Hero, étiquette
// d'exclusivité en haut à gauche, puis secteur, nom, pastilles et accroche en bas. Pas encore de lien : la fiche
// publique d'un bien (`/properties/[id]`) n'existe pas (cf. maquette/decisions/fiche-bien-catalogue.md).
export function FeaturedPropertyCard({
  property,
  className,
}: {
  property: FeaturedProperty
  className?: string
}) {
  return (
    <article
      className={cn(
        "relative flex flex-col justify-end overflow-hidden rounded-lg border border-lux-gold/30 bg-lux-surface-2 p-6 sm:p-9",
        className
      )}
    >
      <PropertyPhoto
        src={property.coverUrl}
        sizes="(min-width: 1024px) 656px, 100vw"
      />
      <div aria-hidden className="absolute inset-0 bg-scrim-hero-card" />

      <p className="absolute top-6.5 left-6.5 rounded-xs border border-lux-gold/40 bg-lux-ink/65 px-4 py-2 font-lux-body text-[10px] tracking-[0.2em] text-lux-gold-soft uppercase backdrop-blur-[5px]">
        {CATALOG.selection.exclusive}
      </p>

      <div className="relative flex flex-col items-start gap-3.5">
        <p className="font-lux-body text-[10.5px] tracking-[0.27em] text-lux-gold-soft uppercase">
          {toSector(property.address)}
        </p>
        <h3 className="font-lux text-[34px] leading-[1.05] font-medium text-lux-cream sm:text-[46px]">
          {property.name}
        </h3>
        <div className="flex flex-wrap gap-2.5">
          <AttributePill icon={Sofa} muted={!property.isFurnished}>
            {property.isFurnished
              ? CATALOG.selection.furnished
              : CATALOG.selection.unfurnished}
          </AttributePill>
          <ChestPill property={property} />
        </div>
        <div aria-hidden className="h-px w-full bg-lux-gold/20" />
        <p className="max-w-[460px] font-lux-body text-[13px] leading-[1.6] text-lux-text-soft">
          {property.tagline}
        </p>
      </div>
    </article>
  )
}

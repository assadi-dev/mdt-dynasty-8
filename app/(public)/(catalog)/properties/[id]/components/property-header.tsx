import { cn } from "cn"
import { MapPin } from "lucide-react"

import { CATALOG } from "@/constants/catalog"
import type { CatalogPropertyDetail } from "@/features/properties/dto/schema"

const TEXTS = CATALOG.property

export const PROPERTY_TITLE_ID = "fiche-bien-titre"

// L'en-tête de la fiche (maquette `HJoQI`) : le nom du bien (le seul `h1` de la page) et son état sur la même ligne, puis
// son adresse sous un repère. Sans adresse, un texte le dit plutôt que de laisser un trou.
//
// Le badge n'est pas le `StatusBadge` des cartes, en verre et fait pour être posé sur une photo : plus grand, sans point,
// il repose sur le fond de la page. Immobile : chaque élément est un enfant direct, pour la cascade d'entrée
// d'`animation-expert` (`data-catalog-header`).
export function PropertyHeader({
  property,
}: {
  property: Pick<CatalogPropertyDetail, "name" | "address" | "status">
}) {
  const available = property.status === "available"

  return (
    <header data-catalog-header className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <h1
          id={PROPERTY_TITLE_ID}
          className="min-w-0 font-lux text-[40px] leading-[1.05] font-normal break-words text-lux-cream sm:text-[52px]"
        >
          {property.name}
        </h1>
        <span
          className={cn(
            "inline-flex items-center rounded-full border px-4 py-1.5 font-lux-body text-[11px] font-semibold tracking-[1.6px] uppercase",
            available
              ? "border-lux-gold/40 bg-lux-gold/12 text-lux-gold-soft"
              : "border-lux-alert-soft/30 bg-lux-alert-strong/20 text-lux-alert-soft"
          )}
        >
          {TEXTS.availability[property.status]}
        </span>
      </div>
      <p className="flex items-center gap-2.5 font-lux-body text-[15px] text-lux-muted italic">
        <MapPin aria-hidden className="size-4 shrink-0" />
        {property.address ?? TEXTS.noAddress}
      </p>
    </header>
  )
}

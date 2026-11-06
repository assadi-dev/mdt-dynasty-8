import { Building2, LayoutGrid } from "lucide-react"

import { AttributePill } from "@/app/(public)/catalog/components/attribute-pill"
import { Eyebrow } from "@/app/(public)/catalog/components/eyebrow"
import { StatusBadge } from "@/app/(public)/catalog/components/status-badge"
import { CATALOG } from "@/constants/catalog"
import type { CatalogPropertyDetail } from "@/features/properties/dto/schema"

const TEXTS = CATALOG.property

export const PROPERTY_TITLE_ID = "fiche-bien-titre"

// L'en-tête de la fiche : l'eyebrow, le nom du bien (le seul `h1` de la page, Cormorant comme les titres lux), son
// accroche, puis une rangée avec son état (`StatusBadge`, celui des cartes) et les pastilles de son type et de sa
// catégorie (`AttributePill`) — une pastille manque quand le type ou la catégorie sont masqués (`null`). `aside` : ce qui
// se pose à droite sur grand écran, sous le nom sur mobile (les prix, `PropertyPrices`, isolés pour pouvoir être retirés
// sans toucher à l'en-tête).
//
// **À vérifier sur la maquette `HJoQI`** : la place de chaque élément, la taille du nom, l'eyebrow. Immobile : chaque
// élément est un enfant direct, pour la cascade d'entrée d'`animation-expert` (`data-catalog-header`).
export function PropertyHeader({
  property,
  aside,
}: {
  property: Pick<
    CatalogPropertyDetail,
    "name" | "tagline" | "status" | "typeName" | "categoryName"
  >
  aside?: React.ReactNode
}) {
  return (
    <header
      data-catalog-header
      className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between"
    >
      <div className="flex min-w-0 flex-col items-start gap-4.5">
        <Eyebrow rule="left">{TEXTS.eyebrow}</Eyebrow>
        <h1
          id={PROPERTY_TITLE_ID}
          className="font-lux text-[40px] leading-[1.05] font-light break-words text-lux-cream sm:text-[56px]"
        >
          {property.name}
        </h1>
        <p className="max-w-[580px] font-lux-body text-[15px] leading-[1.7] text-lux-muted">
          {property.tagline}
        </p>
        <ul className="flex flex-wrap items-center gap-2.5">
          <li>
            <StatusBadge status={property.status} />
          </li>
          {property.typeName && (
            <li>
              <AttributePill icon={Building2}>
                <span className="sr-only">{TEXTS.type} : </span>
                {property.typeName}
              </AttributePill>
            </li>
          )}
          {property.categoryName && (
            <li>
              <AttributePill icon={LayoutGrid}>
                <span className="sr-only">{TEXTS.category} : </span>
                {property.categoryName}
              </AttributePill>
            </li>
          )}
        </ul>
      </div>
      {aside}
    </header>
  )
}

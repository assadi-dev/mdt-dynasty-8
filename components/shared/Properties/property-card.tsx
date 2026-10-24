"use client"

import { PROPERTY } from "@/constants/property"
import type { Property } from "@/features/properties/dto/schema"
import { formatPrice, toSector } from "@/lib/property-format"
import { cn } from "@/lib/utils"

import { PropertyCover } from "./property-cover"

// Un prix à 0 : le mode de commercialisation du bien ne le comprend pas, « — » en `lux-text-disabled`.
function Price({ label, amount }: { label: string; amount: number }) {
  return (
    <div className="flex min-w-0 flex-col gap-[3px]">
      <span className="truncate text-[9px] leading-[1.25] font-semibold tracking-[0.3px] text-lux-muted uppercase sm:text-[10.5px] sm:tracking-[0.4px]">
        {label}
      </span>
      {amount > 0 ? (
        <span className="truncate text-xs leading-[1.2] font-semibold tabular-nums sm:text-sm">
          {formatPrice(amount)}
        </span>
      ) : (
        <span className="text-xs leading-[1.2] font-semibold text-lux-text-disabled sm:text-sm">
          {PROPERTY.noValue}
        </span>
      )}
    </div>
  )
}

// « Type · Catégorie · Quartier » : la ligne sous le nom. Sans catégorie, le texte « Sans catégorie » ; le type et
// la catégorie se lisent par leur id dans les listes de choix de la page (absents tant qu'elles chargent).
export function toPropertyMeta({
  property,
  typeName,
  categoryName,
}: {
  property: Pick<Property, "address" | "categoryId">
  typeName: string | undefined
  categoryName: string | undefined
}) {
  return [
    typeName,
    property.categoryId ? categoryName : PROPERTY.card.noCategory,
    toSector(property.address),
  ]
    .filter(Boolean)
    .join(" · ")
}

// La carte d'un bien (maquette `dx49z`, ≈ 270 px), **présentielle** : elle n'a ni droit, ni action, ni requête,
// ce que la page y met passe par des emplacements. La photo de couverture de 160 px (l'image de secours sans
// photo) ; le nom, « Type · Catégorie · Quartier » ; le loyer et le prix de vente.
//  - `badge` : posé en haut à gauche de la photo (la pastille d'état) ;
//  - `menu` : posé en haut à droite (le « ⋮ » rond) ;
//  - `footer` : sous un filet, en pied de carte (les interrupteurs). Sans lui, pas de pied ;
//  - `dimOffline` : un bien hors ligne a sa photo assombrie d'un voile. À éteindre quand l'état « en ligne »
//    n'est pas montré.
// Une page qui montre moins que la page Biens (les biens disponibles : ni état, ni « ⋮ », un seul interrupteur)
// n'a qu'à ne pas remplir les emplacements.
//
// Sur smartphone la grille garde deux colonnes (`PropertyCardGrid`) : la carte se compacte sous `sm` (photo de 128 px,
// marges et textes réduits, loyer et prix de vente l'un sous l'autre, pied sur une ligne, libellés des interrupteurs masqués) et retrouve ses
// dimensions de la maquette dès `sm`.
export function PropertyCard({
  property,
  typeName,
  categoryName,
  badge,
  menu,
  footer,
  dimOffline = false,
  className,
}: {
  property: Property
  typeName: string | undefined
  categoryName: string | undefined
  badge?: React.ReactNode
  menu?: React.ReactNode
  footer?: React.ReactNode
  dimOffline?: boolean
  className?: string
}) {
  const meta = toPropertyMeta({ property, typeName, categoryName })

  return (
    <li
      className={cn(
        "flex flex-col overflow-hidden rounded-[14px] border border-lux-cream/12 bg-lux-surface-1 text-lux-cream",
        className
      )}
    >
      <div className="relative h-32 sm:h-40">
        <PropertyCover
          url={property.photos[0]?.url}
          className="size-full rounded-none border-0"
        />
        {dimOffline && !property.isOnline ? (
          <div aria-hidden="true" className="absolute inset-0 bg-lux-ink/65" />
        ) : null}
        {badge || menu ? (
          <div className="absolute inset-x-2 top-2 flex items-start justify-between gap-1 sm:inset-x-2.5 sm:top-2.5">
            <div>{badge}</div>
            {menu}
          </div>
        ) : null}
      </div>

      <div className="flex flex-col gap-2.5 px-2.5 pt-2.5 pb-2.5 sm:gap-3 sm:px-3.5 sm:pt-3.5 sm:pb-3">
        <div className="flex flex-col gap-[3px]">
          <span
            title={property.name}
            className="truncate text-xs leading-[1.2] font-semibold sm:text-[14.5px]"
          >
            {property.name}
          </span>
          <span className="truncate text-[11px] leading-[1.25] text-lux-muted sm:text-xs">
            {meta}
          </span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 sm:gap-2.5">
          <Price
            label={PROPERTY.card.rentalPrice}
            amount={property.rentalPrice}
          />
          <Price label={PROPERTY.card.salePrice} amount={property.salePrice} />
        </div>
      </div>

      {footer ? (
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-lux-cream/12 px-2.5 py-2 sm:px-3.5 sm:py-2.5">
          {footer}
        </div>
      ) : null}
    </li>
  )
}

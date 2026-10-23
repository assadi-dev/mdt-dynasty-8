"use client"

import { DataTableRowActions } from "@/components/shared/DataTable/data-table-row-actions"
import { LIST } from "@/constants/list"
import { PROPERTY } from "@/constants/property"
import type { Property } from "@/features/properties/dto/schema"

import type { PropertyRowActions } from "../../hooks/use-property-row-actions"
import { formatPrice, toSector } from "../../services/properties.utils"
import type { PropertyAbilities } from "../../types/property"
import { PropertyCover } from "../property-cover"
import { PropertyToggle } from "../property-toggle"
import { DeletePropertyAction } from "../table/delete-property-action"
import { EditPropertyAction } from "../table/edit-property-action"
import { PropertyStatusBadge } from "./property-status-badge"

// Un prix à 0 : le mode de commercialisation du bien ne le comprend pas, « — » en `lux-text-disabled`.
function Price({ label, amount }: { label: string; amount: number }) {
  return (
    <div className="flex min-w-0 flex-col gap-[3px]">
      <span className="text-[10.5px] leading-[1.25] font-semibold tracking-[0.4px] text-lux-muted uppercase">
        {label}
      </span>
      {amount > 0 ? (
        <span className="text-sm leading-[1.2] font-semibold tabular-nums">
          {formatPrice(amount)}
        </span>
      ) : (
        <span className="text-sm leading-[1.2] font-semibold text-lux-text-disabled">
          {PROPERTY.noValue}
        </span>
      )}
    </div>
  )
}

// Un interrupteur du pied de la carte, avec son libellé.
function FooterToggle({
  property,
  field,
  canUpdate,
}: {
  property: Property
  field: "isAvailable" | "isOnline"
  canUpdate: boolean
}) {
  const label =
    PROPERTY.toggle[field === "isOnline" ? "online" : "available"].label

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-medium text-lux-muted">{label}</span>
      <PropertyToggle property={property} field={field} canUpdate={canUpdate} />
    </div>
  )
}

// La carte d'un bien (maquette `dx49z`, ≈ 270 px) : la photo de couverture de 160 px (l'image de secours sans
// photo), la pastille d'état en haut à gauche et le « ⋮ » rond en haut à droite ; le nom, « Type · Catégorie ·
// Quartier » ; le loyer et le prix de vente ; sous un filet, « Disponible » et « En ligne » avec leurs interrupteurs
// (les mêmes que ceux du tableau, avec leur bulle). Hors ligne, la photo est assombrie d'un voile. Le menu « ⋮ »
// (« Modifier », puis « Supprimer » en dernier) n'existe que si un droit le permet.
export function PropertyCard({
  property,
  typeName,
  categoryName,
  abilities,
  actions,
}: {
  property: Property
  // Le type et la catégorie se lisent par leur id dans les listes de choix de la page (la liste ne rend que les ids) ;
  // absents tant qu'elles chargent.
  typeName: string | undefined
  categoryName: string | undefined
  abilities: PropertyAbilities
  actions: PropertyRowActions
}) {
  const meta = [
    typeName,
    property.categoryId ? categoryName : PROPERTY.card.noCategory,
    toSector(property.address),
  ]
    .filter(Boolean)
    .join(" · ")
  const menu = [
    abilities.canUpdate && (
      <EditPropertyAction
        key="edit"
        property={property}
        onRequest={actions.edit}
      />
    ),
    abilities.canDelete && (
      <DeletePropertyAction
        key="delete"
        property={property}
        onRequest={(target) => actions.remove(target)}
      />
    ),
  ]

  return (
    <li className="flex flex-col overflow-hidden rounded-[14px] border border-lux-cream/12 bg-lux-surface-1 text-lux-cream">
      <div className="relative h-40">
        <PropertyCover
          url={property.photos[0]?.url}
          className="size-full rounded-none border-0"
        />
        {!property.isOnline ? (
          <div aria-hidden="true" className="absolute inset-0 bg-lux-ink/65" />
        ) : null}
        <div className="absolute inset-x-2.5 top-2.5 flex items-start justify-between">
          <PropertyStatusBadge property={property} />
          <DataTableRowActions
            label={`${LIST.table.actionsFor} ${property.name}`}
            actions={menu}
            triggerClassName="size-7 rounded-full bg-lux-ink/85 text-lux-cream hover:bg-lux-ink dark:hover:bg-lux-ink data-popup-open:bg-lux-ink"
          />
        </div>
      </div>

      <div className="flex flex-col gap-3 px-3.5 pt-3.5 pb-3">
        <div className="flex flex-col gap-[3px]">
          <span
            title={property.name}
            className="truncate text-[14.5px] leading-[1.2] font-semibold"
          >
            {property.name}
          </span>
          <span className="truncate text-xs leading-[1.25] text-lux-muted">
            {meta}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <Price
            label={PROPERTY.card.rentalPrice}
            amount={property.rentalPrice}
          />
          <Price label={PROPERTY.card.salePrice} amount={property.salePrice} />
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between border-t border-lux-cream/12 px-3.5 py-2.5">
        <FooterToggle
          property={property}
          field="isAvailable"
          canUpdate={abilities.canUpdate}
        />
        <FooterToggle
          property={property}
          field="isOnline"
          canUpdate={abilities.canUpdate}
        />
      </div>
    </li>
  )
}

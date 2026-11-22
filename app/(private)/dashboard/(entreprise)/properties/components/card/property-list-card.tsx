"use client"

import { PropertyCard } from "@/components/shared/Properties/property-card"
import { PropertyStatusBadge } from "@/components/shared/Properties/property-status-badge"
import { DataTableRowActions } from "@/components/shared/DataTable/data-table-row-actions"
import { LIST } from "@/constants/list"
import { PROPERTY } from "@/constants/property"
import type { Property } from "@/features/properties/dto/schema"

import type { PropertyRowActions } from "../../hooks/use-property-row-actions"
import type { PropertyAbilities, PropertyScope } from "../../types/property"
import { PropertyToggle } from "../property-toggle"
import { DeletePropertyAction } from "../table/delete-property-action"
import { EditPropertyAction } from "../table/edit-property-action"

// L'interrupteur d'un pied de carte sur smartphone : 26 × 16 px au lieu de 34 × 20 (rond de 12 px), à la taille de la
// maquette dès `sm`.
const COMPACT_SWITCH =
  "max-sm:data-[size=default]:h-4 max-sm:data-[size=default]:w-[26px] max-sm:*:size-3!"

// Un interrupteur du pied de la carte, avec son libellé. Sous `sm`, le libellé est masqué (il n'y a pas la place) :
// l'interrupteur garde son nom accessible (`aria-label`) et sa bulle au survol et au focus.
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
      <span className="hidden text-xs font-medium text-muted-foreground sm:inline">
        {label}
      </span>
      <PropertyToggle
        property={property}
        field={field}
        canUpdate={canUpdate}
        className={COMPACT_SWITCH}
      />
    </div>
  )
}

// La carte d'un bien d'une liste des biens : la carte partagée (`components/shared/Properties/property-card`,
// qui ne sait rien des droits) avec les emplacements remplis selon la page.
//  - page Biens (`scope` `"all"`) : la pastille d'état en haut à gauche, le « ⋮ » rond en haut à droite (« Modifier »,
//    puis « Supprimer » en dernier, seulement si un droit le permet), « Disponible » et « En ligne » en pied, la
//    photo assombrie hors ligne ;
//  - page « Biens disponibles » (`"available"`) : ni pastille, ni « ⋮ », ni « En ligne » ; « Disponible » en pied
//    seulement pour qui peut changer la disponibilité, sans pied pour les autres.
export function PropertyListCard({
  property,
  typeName,
  categoryName,
  abilities,
  actions,
  scope = "all",
}: {
  property: Property
  typeName: string | undefined
  categoryName: string | undefined
  abilities: PropertyAbilities
  actions: PropertyRowActions
  scope?: PropertyScope
}) {
  if (scope === "available") {
    return (
      <PropertyCard
        property={property}
        typeName={typeName}
        categoryName={categoryName}
        footer={
          abilities.canUpdateAvailability ? (
            <FooterToggle
              property={property}
              field="isAvailable"
              canUpdate={abilities.canUpdateAvailability}
            />
          ) : undefined
        }
      />
    )
  }

  const items = [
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
    <PropertyCard
      property={property}
      typeName={typeName}
      categoryName={categoryName}
      dimOffline
      badge={<PropertyStatusBadge property={property} />}
      menu={
        <DataTableRowActions
          label={`${LIST.table.actionsFor} ${property.name}`}
          actions={items}
          triggerClassName="size-7 rounded-full bg-background/85 text-foreground hover:bg-background dark:hover:bg-background data-popup-open:bg-background"
        />
      }
      footer={
        <>
          <FooterToggle
            property={property}
            field="isAvailable"
            canUpdate={abilities.canUpdateAvailability}
          />
          <FooterToggle
            property={property}
            field="isOnline"
            canUpdate={abilities.canUpdate}
          />
        </>
      }
    />
  )
}

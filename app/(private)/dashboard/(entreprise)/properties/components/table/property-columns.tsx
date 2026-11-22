import { createDataTableColumnHelper } from "@/components/shared/DataTable/data-table-features"
import { createActionsColumn } from "@/components/shared/DataTable/data-table-row-actions"
import { PROPERTY } from "@/constants/property"
import type { Property } from "@/features/properties/dto/schema"

import type { PropertyRowActions } from "../../hooks/use-property-row-actions"
import { formatPrice } from "../../services/properties.utils"
import type { PropertyAbilities, PropertyScope } from "../../types/property"
import { PropertyCover } from "@/components/shared/Properties/property-cover"
import { PropertyToggle } from "../property-toggle"
import { DeletePropertyAction } from "./delete-property-action"
import { EditPropertyAction } from "./edit-property-action"

const helper = createDataTableColumnHelper<Property>()

const T = PROPERTY.column

// La largeur d'une colonne (maquette `ohrcM`) : elle se pose sur l'en-tête et sur la cellule.
const width = (className: string) => ({
  headerClassName: className,
  cellClassName: className,
})

// Une cellule sans valeur : « — » en `lux-text-disabled`.
const NoValue = () => (
  <span className="font-normal text-disabled">{PROPERTY.noValue}</span>
)

// Un prix à 0 : le mode de commercialisation du bien ne le comprend pas.
const Price = ({ amount }: { amount: number }) =>
  amount > 0 ? formatPrice(amount) : <NoValue />

// Les colonnes de la maquette `ohrcM`, dans son ordre. L'id d'une colonne triable est un champ de
// `PROPERTY_SORT_FIELDS` (« Bien » se trie par nom) ; les autres déclarent `enableSorting: false`. « Bien »
// est verrouillée (jamais masquée) ; « Adresse » est masquée au premier affichage.
//
// « Bien » : la vignette de couverture (la première photo, atténuée hors ligne), le nom et, dessous, le nombre
// de photos (« 3 photos »). « Catégorie » :
// une pastille. « Disponible » et « En ligne » : des interrupteurs, grisés sans le droit de modifier. Le type
// et la catégorie se lisent par leur id dans les listes de choix de la page (la liste ne rend que les ids).
//
// Puis la colonne d'actions : « Modifier », et « Supprimer » toujours en dernier ; une action refusée est
// omise, et sans aucun droit la colonne n'existe pas. Les colonnes se construisent une fois par jeu de
// listes et de droits (`useMemo`) : une référence stable à TanStack Table.
//
// `scope` `"available"` (page « Biens disponibles ») : les mêmes colonnes **sans « En ligne » ni actions**, et
// « Disponible » seulement pour qui peut changer la disponibilité (`canUpdateAvailability`). Le tableau y est
// en lecture : la vignette n'est pas atténuée hors ligne (l'état n'y est pas montré).
export function createPropertyColumns({
  typeNames,
  categoryNames,
  abilities,
  actions,
  scope = "all",
}: {
  typeNames: ReadonlyMap<string, string>
  categoryNames: ReadonlyMap<string, string>
  abilities: PropertyAbilities
  actions: PropertyRowActions
  scope?: PropertyScope
}) {
  const full = scope === "all"
  const columns = helper.columns([
    helper.accessor("name", {
      header: T.property,
      enableHiding: false,
      meta: { label: T.property, locked: true, cellClassName: "min-w-[300px]" },
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <PropertyCover
            url={row.original.photos[0]?.url}
            offline={full && !row.original.isOnline}
          />
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-[13.5px] font-semibold">
              {row.original.name}
            </span>
            <span className="text-xs font-normal text-muted-foreground">
              {PROPERTY.photos.count(row.original.photos.length)}
            </span>
          </div>
        </div>
      ),
    }),
    helper.accessor("address", {
      header: T.address,
      enableSorting: false,
      meta: {
        label: T.address,
        cellClassName: "text-[12.5px] text-muted-foreground",
      },
    }),
    helper.display({
      id: "type",
      header: T.type,
      enableSorting: false,
      meta: {
        label: T.type,
        ...width("w-[140px]"),
        cellClassName: "w-[140px] text-[13.5px] font-medium",
      },
      // Le type est facultatif : sans type, le tiret.
      cell: ({ row }) =>
        (row.original.typeId && typeNames.get(row.original.typeId)) || (
          <NoValue />
        ),
    }),
    helper.display({
      id: "category",
      header: T.category,
      enableSorting: false,
      meta: { label: T.category, ...width("w-[140px]") },
      cell: ({ row }) => {
        const name =
          row.original.categoryId && categoryNames.get(row.original.categoryId)
        return name ? (
          <span className="inline-flex rounded-full border border-foreground/12 px-2.5 py-1 text-xs font-medium">
            {name}
          </span>
        ) : (
          <NoValue />
        )
      },
    }),
    helper.accessor("rentalPrice", {
      header: T.rentalPrice,
      meta: {
        label: T.rentalPrice,
        headerClassName: "w-[130px]",
        cellClassName: "w-[130px] text-[13.5px] font-semibold tabular-nums",
      },
      cell: ({ getValue }) => <Price amount={getValue()} />,
    }),
    helper.accessor("salePrice", {
      header: T.salePrice,
      meta: {
        label: T.salePrice,
        headerClassName: "w-[140px]",
        cellClassName: "w-[140px] text-[13.5px] font-semibold tabular-nums",
      },
      cell: ({ getValue }) => <Price amount={getValue()} />,
    }),
    ...(full || abilities.canUpdateAvailability
      ? [
          helper.display({
            id: "isAvailable",
            header: T.available,
            enableSorting: false,
            meta: { label: T.available, ...width("w-[92px]") },
            cell: ({ row }) => (
              <PropertyToggle
                property={row.original}
                field="isAvailable"
                canUpdate={abilities.canUpdateAvailability}
              />
            ),
          }),
        ]
      : []),
    ...(full
      ? [
          helper.display({
            id: "isOnline",
            header: T.online,
            enableSorting: false,
            meta: { label: T.online, ...width("w-[86px]") },
            cell: ({ row }) => (
              <PropertyToggle
                property={row.original}
                field="isOnline"
                canUpdate={abilities.canUpdate}
              />
            ),
          }),
        ]
      : []),
  ])
  if (!full || (!abilities.canUpdate && !abilities.canDelete)) return columns

  return [
    ...columns,
    createActionsColumn<Property>({
      getLabel: (property) => property.name,
      // L'ordre du menu : « Modifier », et **la suppression toujours en dernier**
      // (`convention-requetes.md`, « Actions de ligne »).
      getActions: (property) => [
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
      ],
    }),
  ]
}

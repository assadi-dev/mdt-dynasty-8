import { createDataTableColumnHelper } from "@/components/shared/DataTable/data-table-features"
import { createActionsColumn } from "@/components/shared/DataTable/data-table-row-actions"
import { PROPERTY_TYPE } from "@/constants/property-type"
import type { PropertyType } from "@/features/property-types/dto/schema"

import type { PropertyTypeRowActions } from "../../hooks/use-property-type-row-actions"
import { formatClassificationDate } from "../../services/classification.utils"
import type { ResourceAbilities } from "../../types/classification"
import { DeletePropertyTypeAction } from "./delete-property-type-action"
import { EditPropertyTypeAction } from "./edit-property-type-action"
import { PropertyTypeIdentityCell } from "./property-type-cells"
import { PropertyTypeVisibilityToggle } from "./property-type-visibility-toggle"

const helper = createDataTableColumnHelper<PropertyType>()

// Sous `sm`, seuls « Type » et « Visibilité » restent : le tableau tient sans défilement latéral. Les
// autres colonnes se masquent.
const FROM_SM = "max-sm:hidden"

// Les colonnes : Type, Visibilité et « Créé le » (la date de création). L'id d'une colonne triable est un champ de `PROPERTY_TYPE_SORT_FIELDS` (« Type » se trie par nom, « Créé le » par
// `createdAt`) ; « Visibilité » n'est pas triable par l'API.
export function createPropertyTypeColumns({
  abilities,
  actions,
}: {
  abilities: ResourceAbilities
  actions: PropertyTypeRowActions
}) {
  const columns = helper.columns([
    helper.accessor("name", {
      header: PROPERTY_TYPE.column.name,
      meta: {
        label: PROPERTY_TYPE.column.name,
        cellClassName: "min-w-[200px]",
      },
      cell: ({ row }) => <PropertyTypeIdentityCell type={row.original} />,
    }),
    helper.accessor("isVisible", {
      header: PROPERTY_TYPE.column.isVisible,
      enableSorting: false,
      // L'intitulé et l'interrupteur sont centrés dans la colonne.
      meta: {
        label: PROPERTY_TYPE.column.isVisible,
        headerClassName: "text-center",
        cellClassName: "text-center",
      },
      cell: ({ row }) => (
        <PropertyTypeVisibilityToggle
          type={row.original}
          canUpdate={abilities.canUpdate}
        />
      ),
    }),
    helper.accessor("createdAt", {
      header: PROPERTY_TYPE.column.createdAt,
      meta: {
        label: PROPERTY_TYPE.column.createdAt,
        headerClassName: FROM_SM,
        cellClassName: `${FROM_SM} text-lux-text-soft`,
      },
      cell: ({ getValue }) => formatClassificationDate(getValue()),
    }),
  ])
  if (!abilities.canUpdate && !abilities.canDelete) return columns

  // Le menu « ⋮ » de la ligne : « Modifier », puis « Supprimer » **toujours en dernier**. Une action refusée
  // par les droits est omise ; sans aucun droit d'action, la colonne n'existe pas.
  return [
    ...columns,
    createActionsColumn<PropertyType>({
      getLabel: (type) => type.name,
      getActions: (type) => [
        abilities.canUpdate && (
          <EditPropertyTypeAction
            key="edit"
            type={type}
            onRequest={actions.edit}
          />
        ),
        abilities.canDelete && (
          <DeletePropertyTypeAction
            key="delete"
            type={type}
            onRequest={actions.remove}
          />
        ),
      ],
    }),
  ]
}

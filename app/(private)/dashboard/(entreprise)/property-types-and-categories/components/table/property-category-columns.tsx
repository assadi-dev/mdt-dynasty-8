import { createDataTableColumnHelper } from "@/components/shared/DataTable/data-table-features"
import { createActionsColumn } from "@/components/shared/DataTable/data-table-row-actions"
import { PROPERTY_CATEGORY } from "@/constants/property-category"
import type { PropertyCategory } from "@/features/property-categories/dto/schema"

import type { PropertyCategoryRowActions } from "../../hooks/use-property-category-row-actions"
import { formatClassificationDate } from "../../services/classification.utils"
import type { ResourceAbilities } from "../../types/classification"
import { DeletePropertyCategoryAction } from "./delete-property-category-action"
import { EditPropertyCategoryAction } from "./edit-property-category-action"
import { PropertyCategoryIdentityCell } from "./property-category-cells"
import { PropertyCategoryVisibilityToggle } from "./property-category-visibility-toggle"

const helper = createDataTableColumnHelper<PropertyCategory>()

// Sous `sm`, seules « Catégorie » et « Visibilité » restent : le tableau tient sans défilement latéral.
const FROM_SM = "max-sm:hidden"

// Les colonnes : Catégorie, Visibilité et « Créée le » (la date de création). L'id d'une colonne triable est un
// champ de `PROPERTY_CATEGORY_SORT_FIELDS` (« Catégorie » se trie par nom, « Créée le » par `createdAt`) ;
// « Visibilité » n'est pas triable par l'API.
export function createPropertyCategoryColumns({
  abilities,
  actions,
}: {
  abilities: ResourceAbilities
  actions: PropertyCategoryRowActions
}) {
  const columns = helper.columns([
    helper.accessor("name", {
      header: PROPERTY_CATEGORY.column.name,
      meta: {
        label: PROPERTY_CATEGORY.column.name,
        cellClassName: "min-w-[200px]",
      },
      cell: ({ row }) => (
        <PropertyCategoryIdentityCell category={row.original} />
      ),
    }),
    helper.accessor("isVisible", {
      header: PROPERTY_CATEGORY.column.isVisible,
      enableSorting: false,
      // L'intitulé et l'interrupteur sont centrés dans la colonne.
      meta: {
        label: PROPERTY_CATEGORY.column.isVisible,
        headerClassName: "text-center",
        cellClassName: "text-center",
      },
      cell: ({ row }) => (
        <PropertyCategoryVisibilityToggle
          category={row.original}
          canUpdate={abilities.canUpdate}
        />
      ),
    }),
    helper.accessor("createdAt", {
      header: PROPERTY_CATEGORY.column.createdAt,
      meta: {
        label: PROPERTY_CATEGORY.column.createdAt,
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
    createActionsColumn<PropertyCategory>({
      getLabel: (category) => category.name,
      getActions: (category) => [
        abilities.canUpdate && (
          <EditPropertyCategoryAction
            key="edit"
            category={category}
            onRequest={actions.edit}
          />
        ),
        abilities.canDelete && (
          <DeletePropertyCategoryAction
            key="delete"
            category={category}
            onRequest={actions.remove}
          />
        ),
      ],
    }),
  ]
}

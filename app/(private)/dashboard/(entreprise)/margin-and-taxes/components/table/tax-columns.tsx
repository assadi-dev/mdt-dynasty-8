import { createDataTableColumnHelper } from "@/components/shared/DataTable/data-table-features"
import { createActionsColumn } from "@/components/shared/DataTable/data-table-row-actions"
import { TAX } from "@/constants/tax"
import type { Tax } from "@/features/taxes/dto/schema"

import type { TaxRowActions } from "../../hooks/use-tax-row-actions"
import { formatChargeDate } from "../../services/charges.utils"
import type { ResourceAbilities } from "../../types/charges"
import { DeleteTaxAction } from "./delete-tax-action"
import { EditTaxAction } from "./edit-tax-action"
import { TaxIdentityCell, TaxRateCell, TaxTypeCell } from "./tax-cells"

const helper = createDataTableColumnHelper<Tax>()

// En vue mobile, seules « Taxe » (avec sa description) et « Valeur » restent : le tableau tient sans
// défilement latéral. Les autres colonnes se masquent sous `sm`.
const FROM_SM = "max-sm:hidden"

// Les colonnes de la maquette `R1eX4n` (Taxe, Valeur, Modifiée le) avec « Type » entre la taxe et sa valeur,
// puis « Ajoutée le », masquée au premier affichage. L'id d'une colonne triable est un champ de `TAX_SORT_FIELDS` (« Taxe » se trie par nom).
// Les colonnes se construisent une fois par page
// (`useMemo`) : une référence stable à TanStack Table.
const baseColumns = () =>
  helper.columns([
    helper.accessor("name", {
      header: TAX.column.name,
      meta: { label: TAX.column.name, cellClassName: "min-w-[170px]" },
      cell: ({ row }) => <TaxIdentityCell tax={row.original} />,
    }),
    helper.accessor("type", {
      header: TAX.column.type,
      meta: {
        label: TAX.column.type,
        headerClassName: FROM_SM,
        cellClassName: FROM_SM,
      },
      cell: ({ row }) => <TaxTypeCell tax={row.original} />,
    }),
    helper.accessor("value", {
      header: TAX.column.value,
      meta: { label: TAX.column.value },
      cell: ({ row }) => <TaxRateCell tax={row.original} />,
    }),
    helper.accessor("createdAt", {
      header: TAX.column.createdAt,
      meta: {
        label: TAX.column.createdAt,
        headerClassName: FROM_SM,
        cellClassName: `${FROM_SM} text-lux-text-soft`,
      },
      cell: ({ getValue }) => formatChargeDate(getValue()),
    }),
    helper.accessor("updatedAt", {
      header: TAX.column.updatedAt,
      meta: {
        label: TAX.column.updatedAt,
        headerClassName: FROM_SM,
        cellClassName: `${FROM_SM} text-lux-text-soft`,
      },
      cell: ({ getValue }) => formatChargeDate(getValue()),
    }),
  ])

// Les colonnes de la page : celles du tableau, puis la colonne d'actions (un seul composant, le menu
// « ⋮ » de la ligne) : « Modifier », puis « Supprimer » **toujours en dernier**. Une action refusée par
// les droits est omise ; sans aucun droit d'action, la colonne n'existe pas. Les droits ne changent
// pas en cours de page : à construire une fois (`useMemo`) pour garder une référence stable.
export function createTaxColumns({
  abilities,
  actions,
}: {
  abilities: ResourceAbilities
  actions: TaxRowActions
}) {
  const columns = baseColumns()
  if (!abilities.canUpdate && !abilities.canDelete) return columns

  return [
    ...columns,
    createActionsColumn<Tax>({
      getLabel: (tax) => tax.name,
      getActions: (tax) => [
        abilities.canUpdate && (
          <EditTaxAction key="edit" tax={tax} onRequest={actions.edit} />
        ),
        abilities.canDelete && (
          <DeleteTaxAction key="delete" tax={tax} onRequest={actions.remove} />
        ),
      ],
    }),
  ]
}

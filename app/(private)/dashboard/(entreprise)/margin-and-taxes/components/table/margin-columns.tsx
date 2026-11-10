import { createDataTableColumnHelper } from "@/components/shared/DataTable/data-table-features"
import { createActionsColumn } from "@/components/shared/DataTable/data-table-row-actions"
import { MARGIN } from "@/constants/margin"
import type { TransactionType } from "@/features/transaction-types/dto/schema"

import type { MarginRowActions } from "../../hooks/use-margin-row-actions"
import { formatChargeDate } from "../../services/charges.utils"
import type { MarginAbilities } from "../../types/charges"
import { AssignMarginZoneAction } from "./assign-margin-zone-action"
import { DeleteMarginAction } from "./delete-margin-action"
import { EditMarginAction } from "./edit-margin-action"
import {
  CommercialModeBadge,
  MarginIdentityCell,
  OperatorBadge,
  PercentCell,
  ZoneBadge,
} from "./margin-cells"

const helper = createDataTableColumnHelper<TransactionType>()

// En vue mobile, seules « Marge » (avec son sens en mot) et « Pourcentage » restent : le tableau tient
// sans défilement latéral. Les autres colonnes se masquent sous `sm`.
const FROM_SM = "max-sm:hidden"

// Les colonnes de la maquette `s1MplV` (Marge, Sens, Pourcentage), la commercialisation (location ou
// vente) et le secteur (ajoutés après la maquette), puis les dates, masquées au
// premier affichage. L'id d'une colonne triable est un champ de `TRANSACTION_TYPE_SORT_FIELDS` (« Marge »
// se trie par nom) ; les autres déclarent `enableSorting: false`. Les colonnes se construisent une fois
// par page (`useMemo`) : une référence stable à TanStack Table.
const baseColumns = () =>
  helper.columns([
    helper.accessor("name", {
      header: MARGIN.column.name,
      meta: { label: MARGIN.column.name, cellClassName: "min-w-[170px]" },
      cell: ({ row }) => <MarginIdentityCell margin={row.original} />,
    }),
    helper.display({
      id: "commercialMode",
      header: MARGIN.column.commercialMode,
      enableSorting: false,
      meta: {
        label: MARGIN.column.commercialMode,
        headerClassName: FROM_SM,
        cellClassName: FROM_SM,
      },
      cell: ({ row }) => (
        <CommercialModeBadge commercialMode={row.original.commercialMode} />
      ),
    }),
    // Le secteur pour lequel la marge est définie, facultatif. L'API ne trie pas par secteur : on le filtre.
    helper.display({
      id: "zone",
      header: MARGIN.column.zone,
      enableSorting: false,
      meta: {
        label: MARGIN.column.zone,
        headerClassName: FROM_SM,
        cellClassName: FROM_SM,
      },
      cell: ({ row }) => <ZoneBadge zone={row.original.zone} />,
    }),
    helper.display({
      id: "operator",
      header: MARGIN.column.operator,
      enableSorting: false,
      meta: {
        label: MARGIN.column.operator,
        headerClassName: FROM_SM,
        cellClassName: FROM_SM,
      },
      cell: ({ row }) => <OperatorBadge operator={row.original.operator} />,
    }),
    helper.accessor("value", {
      header: MARGIN.column.value,
      meta: { label: MARGIN.column.value },
      cell: ({ row }) => <PercentCell margin={row.original} />,
    }),
    helper.accessor("createdAt", {
      header: MARGIN.column.createdAt,
      meta: {
        label: MARGIN.column.createdAt,
        headerClassName: FROM_SM,
        cellClassName: `${FROM_SM} text-lux-text-soft`,
      },
      cell: ({ getValue }) => formatChargeDate(getValue()),
    }),
    helper.accessor("updatedAt", {
      header: MARGIN.column.updatedAt,
      meta: {
        label: MARGIN.column.updatedAt,
        headerClassName: FROM_SM,
        cellClassName: `${FROM_SM} text-lux-text-soft`,
      },
      cell: ({ getValue }) => formatChargeDate(getValue()),
    }),
  ])

// Les colonnes de la page : celles du tableau, puis la colonne d'actions (un seul composant, le menu
// « ⋮ » de la ligne) : « Affecter à un secteur » (l'action propre à la marge), « Modifier », puis « Supprimer »
// **toujours en dernier**. Une action refusée par les droits est omise ; sans aucun droit d'action, la colonne
// n'existe pas. Les droits ne changent
// pas en cours de page : à construire une fois (`useMemo`) pour garder une référence stable.
export function createMarginColumns({
  abilities,
  actions,
}: {
  abilities: MarginAbilities
  actions: MarginRowActions
}) {
  const columns = baseColumns()
  if (
    !abilities.canAssignZone &&
    !abilities.canUpdate &&
    !abilities.canDelete
  ) {
    return columns
  }

  return [
    ...columns,
    createActionsColumn<TransactionType>({
      getLabel: (margin) => margin.name,
      getActions: (margin) => [
        abilities.canAssignZone && (
          <AssignMarginZoneAction
            key="assign-zone"
            margin={margin}
            onRequest={actions.assignZone}
          />
        ),
        abilities.canUpdate && (
          <EditMarginAction
            key="edit"
            margin={margin}
            onRequest={actions.edit}
          />
        ),
        abilities.canDelete && (
          <DeleteMarginAction
            key="delete"
            margin={margin}
            onRequest={actions.remove}
          />
        ),
      ],
    }),
  ]
}

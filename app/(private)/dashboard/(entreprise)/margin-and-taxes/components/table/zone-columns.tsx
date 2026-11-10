import { createDataTableColumnHelper } from "@/components/shared/DataTable/data-table-features"
import { createActionsColumn } from "@/components/shared/DataTable/data-table-row-actions"
import { ZONE } from "@/constants/zone"
import type { ZoneWithUsage } from "@/features/zones/dto/schema"

import type { ZoneRowActions } from "../../hooks/use-zone-row-actions"
import { formatChargeDate } from "../../services/charges.utils"
import type { ResourceAbilities } from "../../types/charges"
import { DeleteZoneAction } from "./delete-zone-action"
import { EditZoneAction } from "./edit-zone-action"
import { ZoneIdentityCell, ZoneMarginsCell } from "./zone-cells"

const helper = createDataTableColumnHelper<ZoneWithUsage>()

// Les colonnes du tableau : « Secteur » (nom et description) et « Ajouté le ». Ce sont les deux colonnes
// que l'API sait trier ; leur id est un champ de `ZONE_SORT_FIELDS` (« Secteur » se trie par nom). Les
// colonnes se construisent une fois par page (`useMemo`) : une référence stable à TanStack Table.
const baseColumns = () =>
  helper.columns([
    helper.accessor("name", {
      header: ZONE.column.name,
      // Le tableau trie côté serveur : TanStack ne voit aucune valeur et partirait toujours en
      // décroissant. Un premier clic range de A à Z.
      sortDescFirst: false,
      meta: { label: ZONE.column.name, cellClassName: "min-w-[170px]" },
      cell: ({ row }) => <ZoneIdentityCell zone={row.original} />,
    }),
    // Le nombre de marges du secteur, en lien vers l'onglet Marges filtré. L'API ne le trie pas.
    helper.accessor("transactionTypeCount", {
      header: ZONE.column.margins,
      enableSorting: false,
      meta: { label: ZONE.column.margins },
      cell: ({ row }) => <ZoneMarginsCell zone={row.original} />,
    }),
    helper.accessor("createdAt", {
      header: ZONE.column.createdAt,
      // Un premier clic sur une date range les plus récents d'abord.
      sortDescFirst: true,
      meta: {
        label: ZONE.column.createdAt,
        cellClassName: "text-lux-text-soft",
      },
      cell: ({ getValue }) => formatChargeDate(getValue()),
    }),
  ])

// Les colonnes de la page : celles du tableau, puis la colonne d'actions (un seul composant, le menu
// « ⋮ » de la ligne) : « Modifier », puis « Supprimer » **toujours en dernier**. Une action refusée par
// les droits est omise ; sans aucun droit d'action, la colonne n'existe pas. Les droits ne changent
// pas en cours de page : à construire une fois (`useMemo`) pour garder une référence stable.
export function createZoneColumns({
  abilities,
  actions,
}: {
  abilities: ResourceAbilities
  actions: ZoneRowActions
}) {
  const columns = baseColumns()
  if (!abilities.canUpdate && !abilities.canDelete) return columns

  return [
    ...columns,
    createActionsColumn<ZoneWithUsage>({
      getLabel: (zone) => zone.name,
      getActions: (zone) => [
        abilities.canUpdate && (
          <EditZoneAction key="edit" zone={zone} onRequest={actions.edit} />
        ),
        abilities.canDelete && (
          <DeleteZoneAction
            key="delete"
            zone={zone}
            onRequest={actions.remove}
          />
        ),
      ],
    }),
  ]
}

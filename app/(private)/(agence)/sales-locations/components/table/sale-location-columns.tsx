import { createDataTableColumnHelper } from "@/components/shared/DataTable/data-table-features"
import { createActionsColumn } from "@/components/shared/DataTable/data-table-row-actions"
import { SALE_LOCATION } from "@/constants/sale-location"
import type { SaleLocation } from "@/features/sale-locations/dto/schema"
import { toFullName } from "@/lib/full-name"

import type { SaleLocationRowActions } from "../../hooks/use-sale-location-row-actions"
import type { SaleLocationAbilities } from "../../types/sale-location"
import { DeleteSaleLocationAction } from "./delete-sale-location-action"
import { EditSaleLocationAction } from "./edit-sale-location-action"
import {
  ClientCell,
  DateCell,
  InvoiceCell,
  KeyNumberCell,
  PriceCell,
  PropertyCell,
  SellerCell,
  StatusBadge,
} from "./sale-location-cells"

const helper = createDataTableColumnHelper<SaleLocation>()

const T = SALE_LOCATION.column

// Les colonnes de la maquette `QJktN`, dans son ordre : Bien (avec sa catégorie), Prix · Type, Client (avec son
// téléphone), Vendeur, N° clé, N° facture, Date (avec l'heure) et Statut. L'id d'une colonne triable est un
// champ de `SALE_LOCATION_SORT_FIELDS` : « Bien », « Client » et « Vendeur » se trient par nom, « Prix · Type »
// par total, « Date » par date de création. « N° facture » n'a pas de flèche de tri dans la maquette. « Bien »
// est verrouillée (jamais masquée).
//
// Puis la colonne d'actions : « Modifier » (statut, clés, facture) puis « Supprimer », toujours la dernière ;
// une action refusée est omise, et sans aucune des deux, la colonne n'existe pas. Les colonnes se construisent une fois par jeu de droits (`useMemo`) :
// une référence stable à TanStack Table.
export function createSaleLocationColumns({
  abilities,
  actions,
}: {
  abilities: SaleLocationAbilities
  actions: SaleLocationRowActions
}) {
  const columns = helper.columns([
    helper.accessor((row) => row.property.name, {
      id: "property",
      header: T.property,
      enableHiding: false,
      meta: { label: T.property, locked: true, cellClassName: "min-w-[200px]" },
      cell: ({ row }) => <PropertyCell saleLocation={row.original} />,
    }),
    helper.accessor("total", {
      header: T.price,
      meta: { label: T.price, cellClassName: "min-w-[150px]" },
      cell: ({ row }) => <PriceCell saleLocation={row.original} />,
    }),
    helper.accessor((row) => row.client.lastName, {
      id: "client",
      header: T.client,
      meta: { label: T.client, cellClassName: "min-w-[150px]" },
      cell: ({ row }) => <ClientCell saleLocation={row.original} />,
    }),
    helper.accessor((row) => row.seller.lastName, {
      id: "seller",
      header: T.seller,
      meta: { label: T.seller, cellClassName: "min-w-[150px]" },
      cell: ({ row }) => <SellerCell saleLocation={row.original} />,
    }),
    helper.accessor("keyNumber", {
      header: T.keyNumber,
      meta: { label: T.keyNumber },
      cell: ({ row }) => <KeyNumberCell saleLocation={row.original} />,
    }),
    helper.accessor("invoiceNumber", {
      header: T.invoiceNumber,
      enableSorting: false,
      meta: { label: T.invoiceNumber },
      cell: ({ row }) => <InvoiceCell saleLocation={row.original} />,
    }),
    helper.accessor("createdAt", {
      header: T.date,
      meta: { label: T.date },
      cell: ({ row }) => <DateCell saleLocation={row.original} />,
    }),
    helper.accessor("status", {
      header: T.status,
      meta: { label: T.status },
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    }),
  ])
  if (!abilities.canUpdate && !abilities.canDelete) return columns

  return [
    ...columns,
    createActionsColumn<SaleLocation>({
      getLabel: (saleLocation) =>
        `${saleLocation.property.name} — ${toFullName(saleLocation.client)}`,
      getActions: (saleLocation) => [
        abilities.canUpdate && (
          <EditSaleLocationAction
            key="edit"
            saleLocation={saleLocation}
            onRequest={actions.edit}
          />
        ),
        abilities.canDelete && (
          <DeleteSaleLocationAction
            key="delete"
            saleLocation={saleLocation}
            onRequest={actions.remove}
          />
        ),
      ],
    }),
  ]
}

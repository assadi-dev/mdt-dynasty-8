import { createDataTableColumnHelper } from "@/components/shared/DataTable/data-table-features"
import { createActionsColumn } from "@/components/shared/DataTable/data-table-row-actions"
import { TRANSACTION } from "@/constants/transaction"
import type { Transaction } from "@/features/transactions/dto/schema"
import { toFullName } from "@/lib/full-name"

import type { TransactionRowActions } from "../../hooks/use-transaction-row-actions"
import type { TransactionAbilities } from "../../types/transaction"
import { DeleteTransactionAction } from "./delete-transaction-action"
import { EditTransactionAction } from "./edit-transaction-action"
import {
  ClientCell,
  DateCell,
  InvoiceCell,
  KeyNumberCell,
  PriceCell,
  PropertyCell,
  SellerCell,
  StatusBadge,
} from "./transaction-cells"
import { TransactionStatusButton } from "./transaction-status-button"

const helper = createDataTableColumnHelper<Transaction>()

const T = TRANSACTION.column

// Les colonnes de la maquette `QJktN`, dans son ordre : Bien (avec sa catégorie), Prix · Mode (avec « Location » ou
// « Vente »), Client (avec son téléphone), Vendeur, N° clé, N° facture, Date (avec l'heure) et Statut. L'id d'une
// colonne triable est un champ de `TRANSACTION_SORT_FIELDS` : « Bien », « Client » et « Vendeur » se trient par nom, « Prix · Mode »
// par total, « Date » par date de création. « N° facture » n'a pas de flèche de tri dans la maquette. « Bien »
// est verrouillée (jamais masquée).
//
// Avec le droit de modifier, la pastille de « Statut » est un bouton : elle ouvre la fenêtre de choix du statut.
//
// Puis la colonne d'actions : « Modifier » (statut, clés, facture) puis « Supprimer », toujours la dernière ;
// une action refusée est omise, et sans aucune des deux, la colonne n'existe pas. Les colonnes se construisent une fois par jeu de droits (`useMemo`) :
// une référence stable à TanStack Table.
export function createTransactionColumns({
  abilities,
  actions,
}: {
  abilities: TransactionAbilities
  actions: TransactionRowActions
}) {
  const columns = helper.columns([
    helper.accessor((row) => row.property.name, {
      id: "property",
      header: T.property,
      enableHiding: false,
      meta: { label: T.property, locked: true, cellClassName: "min-w-[200px]" },
      cell: ({ row }) => <PropertyCell transaction={row.original} />,
    }),
    helper.accessor("total", {
      header: T.price,
      meta: { label: T.price, cellClassName: "min-w-[150px]" },
      cell: ({ row }) => <PriceCell transaction={row.original} />,
    }),
    helper.accessor((row) => row.client.lastName, {
      id: "client",
      header: T.client,
      meta: { label: T.client, cellClassName: "min-w-[150px]" },
      cell: ({ row }) => <ClientCell transaction={row.original} />,
    }),
    helper.accessor((row) => row.seller.lastName, {
      id: "seller",
      header: T.seller,
      meta: { label: T.seller, cellClassName: "min-w-[150px]" },
      cell: ({ row }) => <SellerCell transaction={row.original} />,
    }),
    helper.accessor("keyNumber", {
      header: T.keyNumber,
      meta: { label: T.keyNumber },
      cell: ({ row }) => <KeyNumberCell transaction={row.original} />,
    }),
    helper.accessor("invoiceNumber", {
      header: T.invoiceNumber,
      enableSorting: false,
      meta: { label: T.invoiceNumber },
      cell: ({ row }) => <InvoiceCell transaction={row.original} />,
    }),
    helper.accessor("createdAt", {
      header: T.date,
      meta: { label: T.date },
      cell: ({ row }) => <DateCell transaction={row.original} />,
    }),
    helper.accessor("status", {
      header: T.status,
      meta: { label: T.status },
      cell: ({ row }) =>
        abilities.canUpdate ? (
          <TransactionStatusButton
            transaction={row.original}
            onRequest={actions.setStatus}
          />
        ) : (
          <StatusBadge status={row.original.status} />
        ),
    }),
  ])
  if (!abilities.canUpdate && !abilities.canDelete) return columns

  return [
    ...columns,
    createActionsColumn<Transaction>({
      getLabel: (transaction) =>
        `${transaction.property.name} — ${toFullName(transaction.client)}`,
      getActions: (transaction) => [
        abilities.canUpdate && (
          <EditTransactionAction
            key="edit"
            transaction={transaction}
            onRequest={actions.edit}
          />
        ),
        abilities.canDelete && (
          <DeleteTransactionAction
            key="delete"
            transaction={transaction}
            onRequest={actions.remove}
          />
        ),
      ],
    }),
  ]
}

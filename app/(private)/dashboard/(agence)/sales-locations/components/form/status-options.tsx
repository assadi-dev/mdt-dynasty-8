import { TRANSACTION } from "@/constants/transaction"
import { TRANSACTION_STATUSES } from "@/features/transactions/dto/schema"

import { StatusBadge } from "../table/transaction-cells"
import type { RichSelectOption } from "./rich-select-field"

// Les cinq statuts, dans l'ordre de la V1, chacun sous sa pastille (maquette `MZ9EF`) : le choix de la liste
// « Statut » de la fenêtre d'ajout comme de celle de modification.
export const STATUS_OPTIONS: RichSelectOption[] = TRANSACTION_STATUSES.map(
  (status) => ({
    value: status,
    label: TRANSACTION.status[status],
    content: <StatusBadge status={status} />,
  })
)

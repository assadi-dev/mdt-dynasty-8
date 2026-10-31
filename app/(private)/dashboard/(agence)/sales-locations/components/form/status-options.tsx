import { SALE_LOCATION } from "@/constants/sale-location"
import { SALE_LOCATION_STATUSES } from "@/features/sale-locations/dto/schema"

import { StatusBadge } from "../table/sale-location-cells"
import type { RichSelectOption } from "./rich-select-field"

// Les cinq statuts, dans l'ordre de la V1, chacun sous sa pastille (maquette `MZ9EF`) : le choix de la liste
// « Statut » de la fenêtre d'ajout comme de celle de modification.
export const STATUS_OPTIONS: RichSelectOption[] = SALE_LOCATION_STATUSES.map(
  (status) => ({
    value: status,
    label: SALE_LOCATION.status[status],
    content: <StatusBadge status={status} />,
  })
)

import { KeyRoundIcon, SearchXIcon } from "lucide-react"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { SALE_LOCATION } from "@/constants/sale-location"

// Le tableau n'a aucune ligne : soit aucune location ni vente n'existe encore, soit la recherche ou un
// filtre n'en laisse aucune (avec de quoi tout effacer).
export function SaleLocationsEmpty({
  isFiltered,
  onReset,
}: {
  isFiltered: boolean
  onReset: () => void
}) {
  return isFiltered ? (
    <ListEmpty
      icon={SearchXIcon}
      title={SALE_LOCATION.empty.searchTitle}
      description={SALE_LOCATION.empty.searchDescription}
      actionLabel={SALE_LOCATION.empty.resetFilters}
      onAction={onReset}
    />
  ) : (
    <ListEmpty
      icon={KeyRoundIcon}
      title={SALE_LOCATION.empty.title}
      description={SALE_LOCATION.empty.description}
    />
  )
}

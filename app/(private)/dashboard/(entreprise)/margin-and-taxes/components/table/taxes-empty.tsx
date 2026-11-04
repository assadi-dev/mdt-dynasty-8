import { ReceiptIcon, SearchXIcon } from "lucide-react"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { TAX } from "@/constants/tax"

// Le tableau n'a aucune ligne : soit aucune taxe n'existe encore, soit la recherche n'en laisse aucune
// (avec de quoi l'effacer).
export function TaxesEmpty({
  isFiltered,
  onReset,
}: {
  isFiltered: boolean
  onReset: () => void
}) {
  return isFiltered ? (
    <ListEmpty
      icon={SearchXIcon}
      title={TAX.empty.searchTitle}
      description={TAX.empty.searchDescription}
      actionLabel={TAX.filter.reset}
      onAction={onReset}
    />
  ) : (
    <ListEmpty
      icon={ReceiptIcon}
      title={TAX.empty.title}
      description={TAX.empty.description}
    />
  )
}

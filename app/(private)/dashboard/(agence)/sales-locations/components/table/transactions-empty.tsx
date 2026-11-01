import { KeyRoundIcon, SearchXIcon } from "lucide-react"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { TRANSACTION } from "@/constants/transaction"

// Le tableau n'a aucune ligne : soit aucune location ni vente n'existe encore, soit la recherche ou un
// filtre n'en laisse aucune (avec de quoi tout effacer).
export function TransactionsEmpty({
  isFiltered,
  onReset,
}: {
  isFiltered: boolean
  onReset: () => void
}) {
  return isFiltered ? (
    <ListEmpty
      icon={SearchXIcon}
      title={TRANSACTION.empty.searchTitle}
      description={TRANSACTION.empty.searchDescription}
      actionLabel={TRANSACTION.empty.resetFilters}
      onAction={onReset}
    />
  ) : (
    <ListEmpty
      icon={KeyRoundIcon}
      title={TRANSACTION.empty.title}
      description={TRANSACTION.empty.description}
    />
  )
}

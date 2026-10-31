import { SearchXIcon, UserRoundKeyIcon } from "lucide-react"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { ACCOUNT } from "@/constants/account"

// Le tableau n'a aucune ligne : soit aucun compte n'existe encore, soit la recherche ou un filtre
// n'en laisse aucun (avec de quoi tout effacer).
export function AccountsEmpty({
  isFiltered,
  onReset,
}: {
  isFiltered: boolean
  onReset: () => void
}) {
  return isFiltered ? (
    <ListEmpty
      icon={SearchXIcon}
      title={ACCOUNT.empty.searchTitle}
      description={ACCOUNT.empty.searchDescription}
      actionLabel={ACCOUNT.filter.reset}
      onAction={onReset}
    />
  ) : (
    <ListEmpty
      icon={UserRoundKeyIcon}
      title={ACCOUNT.empty.title}
      description={ACCOUNT.empty.description}
    />
  )
}

import { SearchXIcon, UsersIcon } from "lucide-react"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { CLIENT } from "@/constants/client"

// La liste n'a aucune carte : soit aucun client n'existe encore, soit la recherche ou le filtre
// d'état n'en laisse aucun (avec de quoi les effacer).
export function ClientsEmpty({
  isFiltered,
  onReset,
}: {
  isFiltered: boolean
  onReset: () => void
}) {
  return isFiltered ? (
    <ListEmpty
      icon={SearchXIcon}
      title={CLIENT.empty.searchTitle}
      description={CLIENT.empty.searchDescription}
      actionLabel={CLIENT.search.reset}
      onAction={onReset}
    />
  ) : (
    <ListEmpty
      icon={UsersIcon}
      title={CLIENT.empty.title}
      description={CLIENT.empty.description}
    />
  )
}

import { BookmarkIcon, SearchXIcon } from "lucide-react"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { LINK } from "@/constants/link"

// La liste n'a aucune carte : soit aucun lien n'existe encore, soit la recherche n'en laisse aucun
// (avec de quoi l'effacer).
export function LinksEmpty({
  isFiltered,
  onReset,
}: {
  isFiltered: boolean
  onReset: () => void
}) {
  return isFiltered ? (
    <ListEmpty
      icon={SearchXIcon}
      title={LINK.empty.searchTitle}
      description={LINK.empty.searchDescription}
      actionLabel={LINK.search.reset}
      onAction={onReset}
    />
  ) : (
    <ListEmpty
      icon={BookmarkIcon}
      title={LINK.empty.title}
      description={LINK.empty.description}
    />
  )
}

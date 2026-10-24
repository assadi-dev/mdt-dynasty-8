import { PercentIcon, SearchXIcon } from "lucide-react"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { MARGIN } from "@/constants/margin"

// Le tableau n'a aucune ligne : soit aucune marge n'existe encore, soit la recherche ou un filtre n'en
// laisse aucune (avec de quoi tout effacer).
export function MarginsEmpty({
  isFiltered,
  onReset,
}: {
  isFiltered: boolean
  onReset: () => void
}) {
  return isFiltered ? (
    <ListEmpty
      icon={SearchXIcon}
      title={MARGIN.empty.searchTitle}
      description={MARGIN.empty.searchDescription}
      actionLabel={MARGIN.filter.reset}
      onAction={onReset}
    />
  ) : (
    <ListEmpty
      icon={PercentIcon}
      title={MARGIN.empty.title}
      description={MARGIN.empty.description}
    />
  )
}

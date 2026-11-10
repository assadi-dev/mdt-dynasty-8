import { MapPinIcon, SearchXIcon } from "lucide-react"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { ZONE } from "@/constants/zone"

// Le tableau n'a aucune ligne : soit aucun secteur n'existe encore, soit la recherche n'en laisse aucun
// (avec de quoi l'effacer).
export function ZonesEmpty({
  isFiltered,
  onReset,
}: {
  isFiltered: boolean
  onReset: () => void
}) {
  return isFiltered ? (
    <ListEmpty
      icon={SearchXIcon}
      title={ZONE.empty.searchTitle}
      description={ZONE.empty.searchDescription}
      actionLabel={ZONE.filter.reset}
      onAction={onReset}
    />
  ) : (
    <ListEmpty
      icon={MapPinIcon}
      title={ZONE.empty.title}
      description={ZONE.empty.description}
    />
  )
}

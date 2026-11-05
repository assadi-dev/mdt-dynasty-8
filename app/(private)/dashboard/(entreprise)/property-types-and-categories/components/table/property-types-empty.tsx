import { Building2Icon, SearchXIcon } from "lucide-react"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { PROPERTY_TYPE } from "@/constants/property-type"

// Le tableau n'a aucune ligne : soit aucun type n'existe encore, soit la recherche ou le filtre n'en laisse
// aucun (avec de quoi les effacer).
export function PropertyTypesEmpty({
  isFiltered,
  onReset,
}: {
  isFiltered: boolean
  onReset: () => void
}) {
  return isFiltered ? (
    <ListEmpty
      icon={SearchXIcon}
      title={PROPERTY_TYPE.empty.searchTitle}
      description={PROPERTY_TYPE.empty.searchDescription}
      actionLabel={PROPERTY_TYPE.filter.reset}
      onAction={onReset}
    />
  ) : (
    <ListEmpty
      icon={Building2Icon}
      title={PROPERTY_TYPE.empty.title}
      description={PROPERTY_TYPE.empty.description}
    />
  )
}

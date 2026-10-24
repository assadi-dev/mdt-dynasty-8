import { HomeIcon, SearchXIcon } from "lucide-react"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { PROPERTY } from "@/constants/property"

// Le tableau n'a aucune ligne : soit aucun bien n'existe encore, soit la recherche ou un filtre n'en
// laisse aucun (avec de quoi tout effacer). `title` et `description` remplacent les textes de « aucun bien »
// pour une autre liste de biens (la page « Biens disponibles »).
export function PropertiesEmpty({
  isFiltered,
  onReset,
  title = PROPERTY.list.emptyTitle,
  description = PROPERTY.list.emptyDescription,
}: {
  isFiltered: boolean
  onReset: () => void
  title?: string
  description?: string
}) {
  return isFiltered ? (
    <ListEmpty
      icon={SearchXIcon}
      title={PROPERTY.list.searchTitle}
      description={PROPERTY.list.searchDescription}
      actionLabel={PROPERTY.list.resetFilters}
      onAction={onReset}
    />
  ) : (
    <ListEmpty icon={HomeIcon} title={title} description={description} />
  )
}

import { SearchXIcon, TagsIcon } from "lucide-react"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { PROPERTY_CATEGORY } from "@/constants/property-category"

// Le tableau n'a aucune ligne : soit aucune catégorie n'existe encore, soit la recherche n'en laisse aucune
// (avec de quoi l'effacer).
export function PropertyCategoriesEmpty({
  isFiltered,
  onReset,
}: {
  isFiltered: boolean
  onReset: () => void
}) {
  return isFiltered ? (
    <ListEmpty
      icon={SearchXIcon}
      title={PROPERTY_CATEGORY.empty.searchTitle}
      description={PROPERTY_CATEGORY.empty.searchDescription}
      actionLabel={PROPERTY_CATEGORY.filter.reset}
      onAction={onReset}
    />
  ) : (
    <ListEmpty
      icon={TagsIcon}
      title={PROPERTY_CATEGORY.empty.title}
      description={PROPERTY_CATEGORY.empty.description}
    />
  )
}

import { PaintbrushIcon, SearchXIcon } from "lucide-react"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { DECORATOR } from "@/constants/decorator"

// Le tableau n'a aucune ligne : soit aucun décorateur n'existe encore, soit la recherche n'en trouve aucun
// (avec de quoi l'effacer).
export function DecoratorsEmpty({
  isFiltered,
  onReset,
}: {
  isFiltered: boolean
  onReset: () => void
}) {
  return isFiltered ? (
    <ListEmpty
      icon={SearchXIcon}
      title={DECORATOR.empty.searchTitle}
      description={DECORATOR.empty.searchDescription}
      actionLabel={DECORATOR.filter.reset}
      onAction={onReset}
    />
  ) : (
    <ListEmpty
      icon={PaintbrushIcon}
      title={DECORATOR.empty.title}
      description={DECORATOR.empty.description}
    />
  )
}

import { SearchXIcon, UsersIcon } from "lucide-react"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { TEAM_MEMBER } from "@/constants/team-member"

// La grille n'a aucune carte : soit aucun employé n'existe encore, soit la recherche n'en laisse
// aucun (avec de quoi l'effacer).
export function MembersEmpty({
  isFiltered,
  onReset,
}: {
  isFiltered: boolean
  onReset: () => void
}) {
  return isFiltered ? (
    <ListEmpty
      icon={SearchXIcon}
      title={TEAM_MEMBER.empty.searchTitle}
      description={TEAM_MEMBER.empty.searchDescription}
      actionLabel={TEAM_MEMBER.search.reset}
      onAction={onReset}
    />
  ) : (
    <ListEmpty
      icon={UsersIcon}
      title={TEAM_MEMBER.empty.title}
      description={TEAM_MEMBER.empty.description}
    />
  )
}

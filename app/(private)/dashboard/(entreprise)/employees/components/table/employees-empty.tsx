import { SearchXIcon, UsersIcon } from "lucide-react"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { EMPLOYEE } from "@/constants/employee"

// Le tableau n'a aucune ligne : soit aucun employé n'existe encore, soit la recherche ou un filtre
// n'en laisse aucun (avec de quoi tout effacer).
export function EmployeesEmpty({
  isFiltered,
  onReset,
}: {
  isFiltered: boolean
  onReset: () => void
}) {
  return isFiltered ? (
    <ListEmpty
      icon={SearchXIcon}
      title={EMPLOYEE.empty.searchTitle}
      description={EMPLOYEE.empty.searchDescription}
      actionLabel={EMPLOYEE.filter.reset}
      onAction={onReset}
    />
  ) : (
    <ListEmpty
      icon={UsersIcon}
      title={EMPLOYEE.empty.title}
      description={EMPLOYEE.empty.description}
    />
  )
}

import { HistoryIcon, SearchXIcon } from "lucide-react"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { AUDIT_LOG } from "@/constants/audit-log"

// Aucune ligne : soit rien n'a été fait sur la période, soit la recherche ou un filtre n'en laisse aucune (avec de quoi tout
// effacer).
export function AuditLogsEmpty({
  isFiltered,
  onReset,
}: {
  isFiltered: boolean
  onReset: () => void
}) {
  return isFiltered ? (
    <ListEmpty
      icon={SearchXIcon}
      title={AUDIT_LOG.empty.searchTitle}
      description={AUDIT_LOG.empty.searchDescription}
      actionLabel={AUDIT_LOG.filter.reset}
      onAction={onReset}
    />
  ) : (
    <ListEmpty
      icon={HistoryIcon}
      title={AUDIT_LOG.empty.title}
      description={AUDIT_LOG.empty.description}
    />
  )
}

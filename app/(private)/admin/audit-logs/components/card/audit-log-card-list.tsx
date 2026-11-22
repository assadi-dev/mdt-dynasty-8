import { AuditLogFeed } from "@/components/shared/AuditLog/audit-log-feed"
import {
  ListEmpty,
  ListError,
} from "@/components/shared/ListStates/list-states"
import { Skeleton } from "@/components/ui/skeleton"
import { AUDIT_LOG } from "@/constants/audit-log"
import type { AuditLog } from "@/features/audit/dto/schema"
import { cn } from "@/lib/utils"

import { HistoryIcon, SearchXIcon } from "lucide-react"

const SKELETON_ROWS = 6

// Le chargement du premier affichage : des lignes grises à la place du fil.
function AuditLogCardsSkeleton() {
  return (
    <div
      role="status"
      aria-label={AUDIT_LOG.table.label}
      className="flex flex-col gap-3"
    >
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <Skeleton
          key={index}
          className="h-14 w-full rounded-lg bg-foreground/8"
        />
      ))}
    </div>
  )
}

// La liste du journal sous `md` : le tableau devient un **fil de cartes regroupées par jour** (« Aujourd'hui », « Hier »…), le gabarit de
// « Mes activités » avec l'auteur en plus. Un appui ouvre le détail. Ses états sont ceux des listes du back-office : squelettes au premier
// chargement, erreur avec « Réessayer », liste vide ; pendant le chargement d'une autre page, le fil reste, atténué.
export function AuditLogCardList({
  logs,
  isLoading,
  isRefetching,
  isError,
  isFiltered,
  onRetry,
  onReset,
  onSelect,
}: {
  logs: AuditLog[]
  isLoading: boolean
  isRefetching: boolean
  isError: boolean
  isFiltered: boolean
  onRetry: () => void
  onReset: () => void
  onSelect: (log: AuditLog) => void
}) {
  if (isError) return <ListError onRetry={onRetry} />
  if (isLoading) return <AuditLogCardsSkeleton />
  if (logs.length === 0) {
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

  return (
    <div
      aria-busy={isRefetching}
      className={cn(
        "flex flex-col gap-5 transition-opacity",
        isRefetching && "opacity-60"
      )}
    >
      <AuditLogFeed items={logs} showAuthor onSelect={onSelect} />
    </div>
  )
}

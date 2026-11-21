import type { AuditLogsSqlInsert } from "@/db/schemas"

// Le journal s'écrit et ne se réécrit jamais : pas de `update`. La lecture (liste, détail) viendra avec la page.
export interface IAuditWriteRepository {
  // Une seule requête pour toutes les lignes d'une action (groupée ou non). Lève si la base refuse : c'est le service qui décide
  // quoi en faire (le journal ne fait jamais échouer l'action).
  createMany(data: AuditLogsSqlInsert[]): Promise<void>
}

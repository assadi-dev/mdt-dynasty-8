// Préparer une ligne du journal d'audit (relire l'avant, comparer, figer un instantané) ne fait **jamais** échouer l'action : elle est
// déjà écrite. Une panne est consignée et rend `null` (la ligne manque). Partagé par les features qui écrivent dans le journal ; le
// service d'écriture (`AuditServicesImpl.record`) attrape lui-même ses propres pannes. Cf. `decisions/historique-des-actions.md`.
export async function auditSafely<T>(
  prepare: () => Promise<T> | T
): Promise<T | null> {
  try {
    return await prepare()
  } catch (error) {
    console.error("[audit] Action non journalisée (préparation).", error)
    return null
  }
}

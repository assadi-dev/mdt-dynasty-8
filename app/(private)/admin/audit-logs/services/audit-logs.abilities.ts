import { AccountsServicesImpl } from "@/features/accounts/services"
import { RolesServicesImpl } from "@/features/roles/services"

import type { AuditLogAbilities } from "../types/audit-log"

// Ce que l'utilisateur connecté peut faire sur le journal. Serveur seulement (session et rôle) : seul `page.tsx` l'importe,
// jamais un composant client.
export async function getAuditLogAbilities(): Promise<AuditLogAbilities> {
  const { role } = await AccountsServicesImpl.requireUser()
  const granted = role?.permissions ?? []

  return {
    canRestore: RolesServicesImpl.hasPermission(granted, "audit-log:restore"),
    canViewPrivate: role?.kind === "system",
  }
}

import { AccountsServicesImpl } from "@/features/accounts/services"
import { RolesServicesImpl } from "@/features/roles/services"

import type { TeamMemberAbilities } from "../types/team-member"

// Ce que l'utilisateur connecté peut lire dans la fenêtre d'un membre. Serveur seulement (session et
// rôle) : seul `page.tsx` l'importe, jamais un composant client. C'est `GET /api/v1/employee/[id]` qui
// refuse vraiment : la page n'évite que d'appeler une route qui répondrait 403.
export async function getTeamMemberAbilities(): Promise<TeamMemberAbilities> {
  const { role } = await AccountsServicesImpl.requireUser()
  const granted = role?.permissions ?? []

  return {
    canReadEmployee: RolesServicesImpl.hasPermission(granted, "employee:read"),
  }
}

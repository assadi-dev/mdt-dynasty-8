import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { AuthShell } from "@/components/auth-shell"
import { CONSENT } from "@/constants/consent"
import { APP_PAGES } from "@/core/page-and-routes"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { McpServicesImpl } from "@/features/mcp/services"
import { RolesServicesImpl } from "@/features/roles/services"
import { NO_INDEX_METADATA } from "@/lib/no-index-metadata"
import { generateTitleMetadata, type PageProps } from "@/lib/page-metadata"
import { ROUTES } from "@/lib/routes"

import { AutorisationPageClient } from "./components/autorisation-page-client"

export function generateMetadata(): Metadata {
  return {
    ...generateTitleMetadata({
      title: APP_PAGES.consent.label,
      description: APP_PAGES.consent.description,
    }),
    ...NO_INDEX_METADATA,
  }
}

// Atteinte par la redirection du serveur d'autorisation, une fois l'employé connecté : l'adresse porte
// `client_id`, `scope` et la requête signée que le client de Better Auth rejoue à la réponse.
export default async function AutorisationPage({ searchParams }: PageProps) {
  const { client_id: clientId, scope } = await searchParams
  // Sans compte actif, la demande ne peut pas aboutir : retour à la connexion.
  const currentUser = await AccountsServicesImpl.getCurrentUser()
  if (!currentUser) redirect(ROUTES.signIn)
  // Sans `mcp:read` (le rôle système l'a d'office), la page ne propose que de revenir à l'application. La vraie
  // barrière est `POST /api/mcp`, qui revérifie le droit à chaque requête.
  const permissions = currentUser.role?.permissions ?? []
  const canAllow = RolesServicesImpl.hasPermission(permissions, "mcp:read")
  // Ce que la page annonce : le seul outil qui écrit demande les deux droits.
  const canWrite =
    RolesServicesImpl.hasPermission(permissions, "mcp:write") &&
    RolesServicesImpl.hasPermission(permissions, "transaction:update")

  const client =
    typeof clientId === "string"
      ? await McpServicesImpl.describeClient(clientId)
      : { name: null }

  return (
    <AuthShell
      title={CONSENT.title}
      description={CONSENT.description(client.name ?? CONSENT.unknownClient)}
    >
      <AutorisationPageClient
        scope={typeof scope === "string" ? scope : undefined}
        canAllow={canAllow}
        canWrite={canWrite}
      />
    </AuthShell>
  )
}

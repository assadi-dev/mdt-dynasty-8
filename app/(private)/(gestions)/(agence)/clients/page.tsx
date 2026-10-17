import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { RolesServicesImpl } from "@/features/roles/services"
import { generateTitleMetadata } from "@/lib/page-metadata"

import { ClientsPageClient } from "./components/clients-page-client"
import type { ClientAbilities } from "./types/client"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.clients.label,
    description: APP_PAGES.clients.description,
  })
}

// Le titre et le fil d'Ariane sont affichés par la topbar du shell (cf. layout). Les données
// se chargent côté navigateur (routes API + TanStack Query) : la page ne calcule que ce que
// l'utilisateur peut faire, pour masquer les boutons refusés. L'API les refuse vraiment.
export default async function ClientsPage() {
  const { role } = await AccountsServicesImpl.requireUser()
  const granted = role?.permissions ?? []
  const abilities: ClientAbilities = {
    canCreate: RolesServicesImpl.hasPermission(granted, "client:create"),
    canUpdate: RolesServicesImpl.hasPermission(granted, "client:update"),
    canDelete: RolesServicesImpl.hasPermission(granted, "client:delete"),
  }

  return <ClientsPageClient abilities={abilities} />
}

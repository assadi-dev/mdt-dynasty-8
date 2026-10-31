import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

import { ClientsPageClient } from "./components/clients-page-client"
import { getClientAbilities } from "./services/clients.abilities"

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
  return <ClientsPageClient abilities={await getClientAbilities()} />
}

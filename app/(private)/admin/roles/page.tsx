import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

import { RolesPageClient } from "./components/roles-page-client"
import { getRoleAbilities } from "./services/roles.abilities"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.roles.label,
    description: APP_PAGES.roles.description,
  })
}

// Le titre et le fil d'Ariane sont affichés par la topbar du shell (cf. layout). Les données se
// chargent côté navigateur (routes API + TanStack Query) ; l'API vérifie `role:read`. La page ne
// calcule que ce que l'utilisateur peut faire, pour masquer les actions refusées.
export default async function RolesPage() {
  return <RolesPageClient abilities={await getRoleAbilities()} />
}

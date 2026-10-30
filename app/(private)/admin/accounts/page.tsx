import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

import { AccountsPageClient } from "./components/accounts-page-client"
import { getAccountAbilities } from "./services/accounts.abilities"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.accounts.label,
    description: APP_PAGES.accounts.description,
  })
}

// Le titre et le fil d'Ariane sont affichés par la topbar du shell (cf. layout). Les données se
// chargent côté navigateur (route API + TanStack Query) ; l'API vérifie `account:read`. La page ne
// calcule que ce que l'utilisateur peut faire, pour masquer les actions refusées.
export default async function AccountsPage() {
  return <AccountsPageClient abilities={await getAccountAbilities()} />
}

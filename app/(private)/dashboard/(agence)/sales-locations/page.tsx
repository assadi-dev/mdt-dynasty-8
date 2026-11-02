import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

import { TransactionsPageClient } from "./components/transactions-page-client"
import { getTransactionAbilities } from "./services/transactions.abilities"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.transactions.label,
    description: APP_PAGES.transactions.description,
  })
}

// La liste des locations et ventes (maquette `QJktN`). Le titre et le fil d'Ariane sont affichés par la topbar
// du shell (cf. layout). Les données se chargent côté navigateur (routes API + TanStack Query) ; l'API vérifie
// `transaction:read`. La page ne calcule que ce que l'utilisateur peut faire, pour masquer les actions
// refusées.
export default async function SalesLocationsPage() {
  return <TransactionsPageClient abilities={await getTransactionAbilities()} />
}

import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

import { ChargesPageClient } from "./components/charges-page-client"
import { getChargesAbilities } from "./services/charges.abilities"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.marginAndTaxes.label,
    description: APP_PAGES.marginAndTaxes.description,
  })
}

// Le titre et le fil d'Ariane sont affichés par la topbar du shell (cf. layout). Les données se
// chargent côté navigateur (routes API + TanStack Query) ; l'API vérifie `transaction-type:read`,
// `tax:read` et `zone:read`. La page ne calcule que ce que l'utilisateur peut faire, pour masquer les actions refusées.
export default async function ChargesPage() {
  return <ChargesPageClient abilities={await getChargesAbilities()} />
}

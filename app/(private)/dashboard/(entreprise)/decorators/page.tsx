import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

import { DecoratorsPageClient } from "./components/decorators-page-client"
import { getDecoratorAbilities } from "./services/decorators.abilities"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.manageDecorators.label,
    description: APP_PAGES.manageDecorators.description,
  })
}

// Le titre et le fil d'Ariane sont affichés par la topbar du shell (cf. layout). Les données se chargent côté
// navigateur (route API + TanStack Query) ; la fiche d'un décorateur exige `decorator:read`. La page ne calcule
// que ce que l'utilisateur peut faire, pour masquer les actions refusées.
export default async function ManageDecoratorsPage() {
  return <DecoratorsPageClient abilities={await getDecoratorAbilities()} />
}

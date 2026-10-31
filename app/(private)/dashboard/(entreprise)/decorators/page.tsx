import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

import { DecoratorsPageClient } from "./components/decorators-page-client"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.manageDecorators.label,
    description: APP_PAGES.manageDecorators.description,
  })
}

// Le titre et le fil d'Ariane sont affichés par la topbar du shell (cf. layout). Les données se chargent côté
// navigateur (TanStack Query). Les droits de l'utilisateur (pour masquer les actions refusées) viendront avec
// les actions.
export default function ManageDecoratorsPage() {
  return <DecoratorsPageClient />
}

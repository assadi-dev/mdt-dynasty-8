import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

import { TrombinoscopePageClient } from "./components/trombinoscope-page-client"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.trombinoscope.label,
    description: APP_PAGES.trombinoscope.description,
  })
}

// Le titre et le fil d'Ariane sont affichés par la topbar du shell (cf. layout). Les membres se
// chargent côté navigateur (route API + TanStack Query) ; l'API exige une session, pas de permission,
// donc la page n'a aucun droit à calculer.
export default function TrombinoscopePage() {
  return <TrombinoscopePageClient />
}

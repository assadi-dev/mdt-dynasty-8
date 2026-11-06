import { dehydrate, HydrationBoundary } from "@tanstack/react-query"

import { getQueryClient } from "@/lib/query-client"

import { isCatalogSectionEnabled } from "../../services/catalog-sections.utils"
import { FEATURED_PROPERTIES } from "../../services/featured-properties.queries"
import { loadFeaturedProperties } from "../../services/featured-properties.server"
import { SelectionContent } from "./selection-content"

// La section « Nos Biens d'Exception » **en un seul composant** : c'est tout ce que `page.tsx` connaît d'elle.
// Pour l'activer ou la désactiver, on la laisse ou on la retire du JSX de la page (ou on change son réglage dans
// `CATALOG_SECTIONS`) : rien d'autre ne parle d'elle, ni préchargement de données, ni lien, ni requête.
//
// - **Désactivée** : elle ne rend rien et ne lit aucun bien (ni HTML, ni lecture de données) ;
// - **Activée** : elle précharge les biens côté serveur (`prefetchQuery` + `HydrationBoundary`) : le HTML reçu contient
//   déjà la mosaïque (référencement, aucun squelette, aucun saut de mise en page) et le hook client les relit dans
//   le cache sans nouvelle requête (`staleTime` du client de requêtes). `prefetchQuery` n'échoue jamais : si la
//   lecture rate ici, `SelectionContent` réessaie dans le navigateur.
export async function SelectionSection() {
  if (!(await isCatalogSectionEnabled("selection"))) return null

  const queryClient = getQueryClient()
  await queryClient.prefetchQuery({
    queryKey: FEATURED_PROPERTIES.collection,
    queryFn: () => loadFeaturedProperties(),
  })

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <SelectionContent />
    </HydrationBoundary>
  )
}

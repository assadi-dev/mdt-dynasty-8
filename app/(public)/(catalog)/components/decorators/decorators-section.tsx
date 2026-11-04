import { dehydrate, HydrationBoundary } from "@tanstack/react-query"

import { getQueryClient } from "@/lib/query-client"

import { isCatalogSectionEnabled } from "../../services/catalog-sections.utils"
import { LATEST_DECORATORS } from "../../services/decorators.queries"
import { loadLatestDecorators } from "../../services/decorators.server"
import { DecoratorsContent } from "./decorators-content"

// La section « Les signatures » **en un seul composant** : c'est tout ce que `page.tsx` connaît d'elle, comme
// `SelectionSection` et `GallerySection`. Pour l'activer ou la désactiver, on la laisse ou on la retire du JSX de la page
// (ou on change son réglage dans `CATALOG_SECTIONS`) : rien d'autre ne parle d'elle, ni préchargement de données, ni requête.
//
// - **Désactivée** : elle ne rend rien et ne lit aucun décorateur (ni HTML, ni lecture de données) ;
// - **Activée** : elle précharge côté serveur (`prefetchQuery` + `HydrationBoundary`) les 8 derniers décorateurs, **lus en base**
//   par le service public `DecoratorsServicesImpl.latest()` (`decorators.server.ts` : une URL relative ne se résout pas côté
//   serveur) : le HTML reçu contient déjà les cartes (référencement, aucun squelette, aucun saut de mise en page) et le hook
//   client les relit dans le cache sans nouvelle requête (le navigateur appelle sinon `GET /api/v1/decorators/latest`).
//   `prefetchQuery` n'échoue jamais : si la lecture rate ici, `DecoratorsContent` réessaie dans le navigateur.
export async function DecoratorsSection() {
  if (!(await isCatalogSectionEnabled("decorators"))) return null

  const queryClient = getQueryClient()
  await queryClient.prefetchQuery({
    queryKey: LATEST_DECORATORS.collection,
    queryFn: () => loadLatestDecorators(),
  })

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <DecoratorsContent />
    </HydrationBoundary>
  )
}

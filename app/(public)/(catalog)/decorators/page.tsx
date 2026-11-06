import { dehydrate, HydrationBoundary } from "@tanstack/react-query"
import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { getQueryClient } from "@/lib/query-client"
import { generateTitleMetadata } from "@/lib/page-metadata"

import { DecoratorsPageClient } from "./components/decorators-page-client"
import { CATALOG_DECORATORS } from "./services/catalog-decorators.queries"
import { loadCatalogDecorators } from "./services/catalog-decorators.server"
import { CATALOG_DECORATORS_QUERY } from "./services/catalog-decorators.utils"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.catalogDecorators.label,
    description: APP_PAGES.catalogDecorators.description,
  })
}

// La page publique des décorateurs (`/decorators`, cf. decisions/decorateurs.md) : tous les décorateurs en défilement infini,
// du plus récent au plus ancien. La navbar et le pied de page viennent du layout du groupe `(catalog)`.
//
// **Préchargement côté serveur** (`prefetchInfiniteQuery` + `HydrationBoundary`), comme `/properties` : le HTML reçu contient
// déjà les cartes de la première page (référencement, aucun squelette), sous la clé de cache que le hook relit ensuite sans
// nouvelle requête. Le navigateur charge les pages suivantes par la route. Un préchargement n'échoue jamais : si la lecture
// rate ici, le navigateur réessaie.
//
// La lecture passe **directement par le service public** (une URL relative ne se résout pas côté serveur). La page est rendue
// à chaque requête : le layout `(public)` sort tout le groupe du prérendu (`connection()`, `redirectIfNoAdminAccount`).
export default async function Page() {
  const queryClient = getQueryClient()
  await queryClient.prefetchInfiniteQuery({
    queryKey: CATALOG_DECORATORS.collectionInfinite(CATALOG_DECORATORS_QUERY),
    queryFn: ({ pageParam }) =>
      loadCatalogDecorators({ ...CATALOG_DECORATORS_QUERY, page: pageParam }),
    initialPageParam: 1,
  })

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <DecoratorsPageClient />
    </HydrationBoundary>
  )
}
